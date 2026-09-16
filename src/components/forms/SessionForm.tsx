import { useState } from 'react'
import { api, useMutation, useQuery } from '~/lib/api-client'
export function SessionForm() {
  const workflows = useQuery(api.functions.workflows.getWorkflows, {
      status: 'active',
    }),
    create = useMutation(api.sessions.createSession)
  const [workflowId, setWorkflow] = useState(''),
    [username, setUsername] = useState(''),
    [email, setEmail] = useState(''),
    [url, setUrl] = useState(''),
    [busy, setBusy] = useState(false)
  return (
    <form
      className="space-y-5"
      onSubmit={async (e) => {
        e.preventDefault()
        setBusy(true)
        try {
          const created = await create({
            workflowId,
            username,
            email: email || undefined,
          })
          setUrl(
            `${location.origin}/sessions/${created.sessionId}?token=${created.publicToken}`,
          )
        } finally {
          setBusy(false)
        }
      }}
    >
      <h2 className="text-xl font-semibold">Create verification session</h2>
      <label className="block">
        Workflow
        <select
          required
          className="border rounded p-2 block w-full"
          value={workflowId}
          onChange={(e) => setWorkflow(e.target.value)}
        >
          <option value="">Select an active workflow</option>
          {workflows?.map((w) => (
            <option key={w._id} value={w._id}>
              {w.name}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        Name
        <input
          className="border rounded p-2 block w-full"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />
      </label>
      <label className="block">
        Email
        <input
          className="border rounded p-2 block w-full"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </label>
      <button
        className="bg-black text-white rounded px-4 py-2"
        disabled={busy || !workflows?.length}
      >
        {busy ? 'Creating…' : 'Create session'}
      </button>
      {workflows?.length === 0 && <p>Create an active workflow first.</p>}
      {url && (
        <div className="border rounded p-3 space-y-2">
          <p>Share this private collection link with the subject:</p>
          <a
            className="break-all underline"
            href={url}
            target="_blank"
            rel="noreferrer"
          >
            {url}
          </a>
          <button
            type="button"
            className="block underline"
            onClick={() => void navigator.clipboard.writeText(url)}
          >
            Copy link
          </button>
        </div>
      )}
    </form>
  )
}
