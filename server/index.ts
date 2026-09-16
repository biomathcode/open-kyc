import express from 'express'
import helmet from 'helmet'
import { randomUUID, createHash } from 'node:crypto'
import path from 'node:path'
import { fileTypeFromBuffer } from 'file-type'
import { and, eq } from 'drizzle-orm'
import { toNodeHandler } from 'better-auth/node'
import { auth } from './auth.js'
import { config } from './config.js'
import { db, pool } from './db/index.js'
import { files, entities } from './db/schema.js'
import { redis, notify } from './redis.js'
import { identity } from './access.js'
import { operation } from './operations.js'
import { HttpError, present } from './repository.js'
import {
  storageLocation,
  putObject,
  getObject,
  deleteObject,
} from './storage.js'
import { startDeliveryLoop } from './webhooks.js'
export const app = express()
app.disable('x-powered-by')
if (process.env.TRUST_PROXY === '1') app.set('trust proxy', 1)
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        'img-src': ["'self'", 'https:', 'data:', 'blob:'],
        'connect-src': ["'self'"],
        'script-src': ["'self'"],
        'upgrade-insecure-requests': config.APP_URL.startsWith('https:')
          ? []
          : null,
      },
    },
  }),
)
app.use('/api', async (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store')
  if (
    !['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
    req.headers.origin &&
    req.headers.origin !== new URL(config.APP_URL).origin
  )
    return res.status(403).json({ error: 'Origin not allowed' })
  try {
    const key = `limit:${req.ip}:${Math.floor(Date.now() / 60000)}`
    const count = (await redis.eval(
      "local n=redis.call('INCR',KEYS[1]);if n==1 then redis.call('EXPIRE',KEYS[1],60) end;return n",
      1,
      key,
    )) as number
    if (count > 300) return res.status(429).json({ error: 'Too many requests' })
    next()
  } catch {
    res.status(503).json({ error: 'Service temporarily unavailable' })
  }
})
app.use('/api/auth', (req, _res, next) => {
  req.headers['x-openkyc-client-ip'] = req.ip
  next()
})
app.all('/api/auth/*splat', toNodeHandler(auth))
app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1')
    await redis.ping()
    res.json({ status: 'ok', storage: process.env.STORAGE_PROVIDER || 'local' })
  } catch {
    res.status(503).json({ status: 'unavailable' })
  }
})
app.post(
  '/api/uploads/:ticket',
  express.raw({ type: () => true, limit: '20mb' }),
  async (req, res) => {
    const ticket = await redis.getdel(`upload:${req.params.ticket}`)
    if (!ticket)
      throw new HttpError(410, 'Upload ticket expired or already used')
    const { ownerId, sessionId } = JSON.parse(ticket) as {
      ownerId: string
      sessionId?: string
    }
    const data = req.body as Buffer
    if (!Buffer.isBuffer(data) || !data.length)
      throw new HttpError(400, 'Empty upload')
    const type = await fileTypeFromBuffer(data)
    if (
      !type ||
      !['application/pdf', 'image/jpeg', 'image/png', 'image/webp'].includes(
        type.mime,
      )
    )
      throw new HttpError(415, 'Upload a PDF, JPEG, PNG, or WebP document')
    const id = randomUUID(),
      ref = storageLocation(ownerId, id)
    await putObject(ref, data, type.mime)
    try {
      await db.transaction(async (tx) => {
        if (sessionId) {
          const [session] = await tx
            .select()
            .from(entities)
            .where(
              and(eq(entities.id, sessionId), eq(entities.ownerId, ownerId)),
            )
            .for('update')
          if (
            !session ||
            session.data.expiresAt < Date.now() ||
            !['initiated', 'in_progress'].includes(session.data.status)
          )
            throw new HttpError(409, 'Session is closed')
          const uploaded = await tx
            .select()
            .from(files)
            .where(eq(files.sessionId, sessionId))
          if (uploaded.length >= 20)
            throw new HttpError(400, 'Maximum 20 files per session')
        }
        let name = String(
          req.headers['x-file-name'] || `Document.${type.ext}`,
        ).slice(0, 600)
        try {
          name = decodeURIComponent(name).slice(0, 200)
        } catch {
          throw new HttpError(400, 'Invalid filename')
        }
        await tx
          .insert(files)
          .values({
            id,
            ownerId,
            sessionId,
            ...ref,
            mime: type.mime,
            size: data.length,
            sha256: createHash('sha256').update(data).digest('hex'),
          })
        await tx
          .insert(entities)
          .values({
            id: randomUUID(),
            ownerId,
            kind: 'documents',
            parentId: sessionId,
            data: {
              name,
              fileId: id,
              mime: type.mime,
              size: data.length,
              processingStatus: 'collected',
            },
          })
      })
    } catch (error) {
      await deleteObject(ref).catch(() => {})
      throw error
    }
    await notify(ownerId)
    res.status(201).json({ storageId: id })
  },
)
app.get('/api/files/:id', async (req, res) => {
  const who = await identity(req)
  if (!who) throw new HttpError(401, 'Sign in required')
  const [file] = await db
    .select()
    .from(files)
    .where(
      and(eq(files.id, String(req.params.id)), eq(files.ownerId, who.ownerId)),
    )
  if (!file) throw new HttpError(404, 'File not found')
  const content = await getObject(file)
  res.setHeader('Content-Type', file.mime)
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="document-${file.id}.${file.mime === 'application/pdf' ? 'pdf' : file.mime.split('/')[1]}"`,
  )
  res.send(content)
})
app.use(express.json({ limit: '1mb' }))
app.post('/api/rpc/:operation', async (req, res) => {
  if (!req.body || Array.isArray(req.body) || typeof req.body !== 'object')
    throw new HttpError(400, 'Expected JSON object')
  res.json(await operation(req, String(req.params.operation), req.body))
})
app.get('/api/events', async (req, res) => {
  const who = await identity(req)
  if (!who) throw new HttpError(401, 'Sign in required')
  res.setHeader('Content-Type', 'text/event-stream')
  res.setHeader('Connection', 'keep-alive')
  res.setHeader('X-Accel-Buffering', 'no')
  res.flushHeaders()
  const subscriber = redis.duplicate()
  subscriber.on('error', () => res.end())
  subscriber.on('message', () => res.write('data: changed\n\n'))
  await subscriber.subscribe(`updates:${who.ownerId}`)
  res.write('data: connected\n\n')
  const interval = setInterval(() => res.write(': heartbeat\n\n'), 25000)
  req.on('close', () => {
    clearInterval(interval)
    subscriber.disconnect()
  })
})
app.get('/api/public/questionnaires/:token', async (req, res) => {
  const rows = await pool.query(
    "SELECT * FROM entities WHERE kind='questionnaires' AND data->>'publicToken'=$1 AND data->>'isPublished'='true'",
    [req.params.token],
  )
  const q = rows.rows[0]
  if (!q) throw new HttpError(404, 'Questionnaire not found')
  const questions = await db
    .select()
    .from(entities)
    .where(
      and(
        eq(entities.ownerId, q.owner_id),
        eq(entities.parentId, q.id),
        eq(entities.kind, 'questions'),
      ),
    )
  res.json({
    id: q.id,
    title: q.data.title,
    description: q.data.description,
    questions: questions.map(present).sort((a, b) => a.order - b.order),
  })
})
app.post('/api/public/questionnaires/:token', async (req, res) => {
  await db.transaction(async (tx) => {
    const rows = await pool.query(
      "SELECT * FROM entities WHERE kind='questionnaires' AND data->>'publicToken'=$1 AND data->>'isPublished'='true'",
      [req.params.token],
    )
    const q = rows.rows[0]
    if (!q) throw new HttpError(404, 'Questionnaire not found')
    const questions = await tx
      .select()
      .from(entities)
      .where(
        and(
          eq(entities.ownerId, q.owner_id),
          eq(entities.parentId, q.id),
          eq(entities.kind, 'questions'),
        ),
      )
    const answers = req.body.answers
    if (!answers || typeof answers !== 'object' || Array.isArray(answers))
      throw new HttpError(400, 'Answers required')
    const clean: Record<string, string> = {}
    for (const question of questions) {
      const value = answers[question.id]
      if (
        typeof value !== 'string' ||
        value.length > 4000 ||
        (question.data.required && !value.trim())
      )
        throw new HttpError(400, `Answer required: ${question.data.text}`)
      clean[question.id] = value
    }
    await tx
      .insert(entities)
      .values({
        id: randomUUID(),
        ownerId: q.owner_id,
        kind: 'responses',
        parentId: q.id,
        data: { answers: clean },
      })
  })
  res.status(201).json({ success: true })
})
app.get('/api/v1/sessions', async (req, res) =>
  res.json(await operation(req, 'sessions.list', req.query)),
)
app.post('/api/v1/sessions', async (req, res) =>
  res.status(201).json(await operation(req, 'sessions.create', req.body)),
)
app.get('/api/v1/sessions/:id', async (req, res) =>
  res.json(await operation(req, 'sessions.get', { sessionId: req.params.id })),
)
app.post('/api/v1/sessions/:id/review', async (req, res) =>
  res.json(
    await operation(req, 'sessions.review', {
      ...req.body,
      sessionId: req.params.id,
    }),
  ),
)
app.get('/api/v1/documents', async (req, res) =>
  res.json(await operation(req, 'documents.list', req.query)),
)
app.post('/api/v1/uploads', async (req, res) =>
  res.json({ url: await operation(req, 'documents.uploadUrl', req.body) }),
)
app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }))
app.use(express.static(path.resolve('build'), { index: false }))
app.get('/{*path}', (_req, res) =>
  res.sendFile(path.resolve('build/index.html')),
)
app.use(
  (
    error: any,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    if (res.headersSent) return res.end()
    const status =
      error instanceof HttpError
        ? error.status
        : error.name === 'ZodError'
          ? 400
          : error.status === 413
            ? 413
            : 500
    if (status === 500) console.error('Request failed', error.name)
    res
      .status(status)
      .json({
        error:
          status === 500
            ? 'Internal server error'
            : status === 400
              ? 'Invalid request: ' + error.message
              : error.message,
      })
  },
)
const server = app.listen(config.PORT, '0.0.0.0', () =>
  console.log(`OpenKYC listening on port ${config.PORT}`),
)
const stopDeliveries = startDeliveryLoop()
async function shutdown() {
  stopDeliveries()
  server.close()
  server.closeAllConnections()
  await redis.quit()
  await pool.end()
  process.exit(0)
}
process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)
