import { useEffect, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { api, useQuery, useMutation } from '~/lib/api-client'
export const Route = createFileRoute('/_app/settings')({ component: Settings })
function Settings() {
  const prefs = useQuery(api.settings.get, {}),
    keys = useQuery(api.developer.keys, {}),
    deliveries = useQuery(api.developer.webhooks, {})
  const save = useMutation(api.settings.update),
    create = useMutation(api.developer.createKey),
    revoke = useMutation(api.developer.revokeKey),
    rotate = useMutation(api.developer.rotateWebhookSecret)
  const [hours, setHours] = useState(168),
    [webhook, setWebhook] = useState(''),
    [emails, setEmails] = useState(false),
    [keyName, setKeyName] = useState(''),
    [secret, setSecret] = useState(''),
    [message, setMessage] = useState('')
  useEffect(() => {
    if (prefs) {
      setHours(prefs.sessionExpiryHours || 168)
      setWebhook(prefs.webhookUrl || '')
      setEmails(!!prefs.emailNotifications)
    }
  }, [prefs])
  return (
    <section className="max-w-3xl space-y-8">
      <h1 className="text-3xl font-semibold">Settings & developer access</h1>
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault()
          await save({
            sessionExpiryHours: hours,
            webhookUrl: webhook,
            emailNotifications: emails,
          })
          setMessage('Settings saved')
        }}
      >
        <label className="block">
          Session lifetime (hours)
          <input
            className="border rounded p-2 block"
            type="number"
            min="1"
            max="8760"
            value={hours}
            onChange={(e) => setHours(Number(e.target.value))}
          />
        </label>
        <label className="block">
          Webhook URL
          <input
            className="border rounded p-2 block w-full"
            type="url"
            placeholder="https://your-server.example/webhook"
            value={webhook}
            onChange={(e) => setWebhook(e.target.value)}
          />
        </label>
        <p className="text-sm text-neutral-500">
          Your administrator must allow the webhook hostname in
          WEBHOOK_ALLOWED_HOSTS.
        </p>
        <label className="flex gap-3">
          <input
            type="checkbox"
            checked={emails}
            onChange={(e) => setEmails(e.target.checked)}
          />
          Email verification updates (requires SMTP)
        </label>
        <button className="bg-black text-white px-4 py-2 rounded">
          Save settings
        </button>
        <p role="status">{message}</p>
      </form>
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">API keys</h2>
        <form
          className="flex gap-3"
          onSubmit={async (e) => {
            e.preventDefault()
            setSecret((await create({ name: keyName })).key)
            setKeyName('')
          }}
        >
          <input
            aria-label="API key name"
            className="border p-2"
            required
            value={keyName}
            onChange={(e) => setKeyName(e.target.value)}
            placeholder="Integration name"
          />
          <button className="border px-3 rounded">Create API key</button>
        </form>
        {secret && (
          <div className="border p-4 break-all">
            <p>Copy this secret now. It is shown only once.</p>
            <code>{secret}</code>
            <button
              className="block mt-2 underline"
              onClick={() => {
                void navigator.clipboard.writeText(secret)
              }}
            >
              Copy
            </button>
          </div>
        )}
        {keys?.map((k) => (
          <div className="flex justify-between border-b p-2" key={k.id}>
            <span>
              {k.name} · {k.prefix}…
            </span>
            <button onClick={() => void revoke({ id: k.id })}>Revoke</button>
          </div>
        ))}
        <button
          className="border p-2 rounded"
          onClick={async () => setSecret((await rotate({})).secret)}
        >
          Create / rotate webhook signing secret
        </button>
      </div>
      <div>
        <h2 className="text-xl font-semibold mb-4">Notification deliveries</h2>
        {deliveries?.map((d) => (
          <div className="border-b py-3" key={d.id}>
            <p>
              {d.status} · {d.attempts} attempts ·{' '}
              {new Date(d.created_at).toLocaleString()}
            </p>
            {d.last_error && <p className="text-red-700">{d.last_error}</p>}
          </div>
        ))}
        {deliveries?.length === 0 && <p>No notification deliveries yet.</p>}
      </div>
    </section>
  )
}
