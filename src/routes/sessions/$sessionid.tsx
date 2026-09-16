import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQuery, api } from '~/lib/api-client'
export const Route = createFileRoute('/sessions/$sessionid')({
  component: CollectDocuments,
})
function CollectDocuments() {
  const { sessionid } = Route.useParams(),
    session = useQuery(api.sessions.getSessionById, {
      sessionId: sessionid,
    }) as any
  const uploadUrl = useMutation(api.documents.generateUploadUrl),
    update = useMutation(api.sessions.updateSession)
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [consent, setConsent] = useState(false)
  const [uploaded, setUploaded] = useState<Array<{ name: string }>>([])
  async function upload(file: File) {
    setBusy(true)
    setError('')
    try {
      const url = await uploadUrl({ sessionId: sessionid })
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': file.type,
          'X-File-Name': encodeURIComponent(file.name),
        },
        body: file,
      })
      const result = await res.json()
      if (!res.ok) throw new Error(result.error)
      setUploaded((v) => [...v, { name: file.name }])
      await update({
        sessionId: sessionid,
        updates: { status: 'in_progress', step: 'document' },
      })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed')
    } finally {
      setBusy(false)
    }
  }
  if (!session) return <p className="p-8">Loading session…</p>
  const branding = session.branding || {},
    docs = session.uploaded || uploaded
  const closed = ['completed', 'failed', 'expired'].includes(session.status)
  return (
    <main className="min-h-screen bg-neutral-50 px-4 py-12">
      <div className="mx-auto max-w-xl rounded-2xl border bg-white p-8 space-y-6">
        {branding.logoUrl && (
          <img
            className="h-12 max-w-48 object-contain"
            alt="Organization logo"
            src={branding.logoUrl}
          />
        )}
        <p className="text-sm text-neutral-500">
          {branding.publicName || 'OpenKYC'}
        </p>
        <h1 className="text-3xl font-semibold">
          {closed ? 'Documents submitted' : 'Submit your documents'}
        </h1>
        {closed ? (
          <p>
            Your documents have been collected. The reviewing organization will
            complete the verification.
          </p>
        ) : (
          <>
            <p>
              Upload PDF documents or clear photos. Each file can be up to 20
              MB, with a maximum of 20 files per session.
            </p>
            <p className="text-sm text-neutral-500">
              Expires {new Date(session.expiresAt).toLocaleString()}
            </p>
            <label className="flex gap-3">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
              />
              <span>
                I agree to provide these documents for verification.
                {branding.privacyPolicyUrl && (
                  <>
                    {' '}
                    <a
                      className="underline"
                      href={branding.privacyPolicyUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Privacy policy
                    </a>
                  </>
                )}
              </span>
            </label>
            <label className="block border-2 border-dashed rounded-xl p-6">
              Choose a document
              <input
                className="block mt-3 w-full"
                type="file"
                accept="application/pdf,image/jpeg,image/png,image/webp"
                disabled={!consent || busy}
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) void upload(file)
                  e.target.value = ''
                }}
              />
            </label>
            {busy && <p role="status">Uploading document…</p>}
            <ul className="space-y-2">
              {docs.map((d: any, i: number) => (
                <li key={d.id || i} className="border rounded p-3">
                  {d.name} <span className="text-green-700">Collected</span>
                </li>
              ))}
            </ul>
            <button
              className="bg-black text-white rounded px-5 py-3 disabled:opacity-40"
              style={
                branding.accentColor
                  ? { backgroundColor: branding.accentColor }
                  : undefined
              }
              disabled={busy || !consent || !docs.length}
              onClick={async () => {
                setBusy(true)
                try {
                  await update({
                    sessionId: sessionid,
                    updates: { status: 'completed', step: 'success' },
                  })
                } catch (e) {
                  setError(e instanceof Error ? e.message : 'Submission failed')
                } finally {
                  setBusy(false)
                }
              }}
            >
              Submit for review
            </button>
          </>
        )}
        {error && (
          <p role="alert" className="text-red-700">
            {error}
          </p>
        )}
      </div>
    </main>
  )
}
