import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { api, useQuery, useMutation } from '~/lib/api-client'
export const Route = createFileRoute('/_app/blocklist')({
  component: Blocklist,
})
function Blocklist() {
  const entries = useQuery(api.blocklist.list, {}),
    add = useMutation(api.blocklist.add),
    remove = useMutation(api.blocklist.remove)
  const [value, setValue] = useState(''),
    [reason, setReason] = useState(''),
    [kind, setKind] = useState('email')
  return (
    <section className="space-y-6 max-w-4xl">
      <h1 className="text-3xl font-semibold">Blocklist</h1>
      <p>
        Matches appear during manual review. A match is a review signal, not an
        automated decision.
      </p>
      <form
        className="flex flex-wrap gap-3"
        onSubmit={async (e) => {
          e.preventDefault()
          await add({ value, reason, kind })
          setValue('')
          setReason('')
        }}
      >
        <select
          aria-label="Match field"
          value={kind}
          onChange={(e) => setKind(e.target.value)}
          className="border p-2"
        >
          <option value="email">Email</option>
          <option value="name">Name</option>
          <option value="document_number">Document number</option>
        </select>
        <input
          aria-label="Blocked value"
          required
          className="border p-2"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Value"
        />
        <input
          aria-label="Reason"
          required
          className="border p-2"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Reason"
        />
        <button className="bg-black text-white px-4 rounded">Add entry</button>
      </form>
      {entries?.map((entry) => (
        <div
          className="border rounded p-4 flex justify-between"
          key={entry._id}
        >
          <p>
            <strong>{entry.value}</strong> · {entry.kind}
            <br />
            {entry.reason}
          </p>
          <button onClick={() => void remove({ id: entry._id })}>Remove</button>
        </div>
      ))}
      {entries?.length === 0 && <p>No blocklist entries.</p>}
    </section>
  )
}
