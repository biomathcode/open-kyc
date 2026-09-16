import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { api, useQuery, useMutation } from '~/lib/api-client'
import type { Workflow } from '@open-kyc/contracts'
export const Route = createFileRoute('/_app/workflow')({ component: Workflows })
const blank = {
  name: '',
  description: '',
  type: 'kyc',
  status: 'active' as Workflow['status'],
  steps: [] as Workflow['steps'],
}
function Workflows() {
  const rows = useQuery(api.functions.workflows.getWorkflows, {}),
    create = useMutation(api.functions.workflows.createWorkflow),
    update = useMutation(api.functions.workflows.updateWorkflow),
    remove = useMutation(api.functions.workflows.deleteWorkflow)
  const [form, setForm] = useState(blank),
    [editing, setEditing] = useState<string | null>(null),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState('')
  return (
    <section className="space-y-6 max-w-4xl">
      <h1 className="text-3xl font-semibold">Workflows</h1>
      <p>
        Define your collection and manual review checklist. Existing sessions
        keep a snapshot of the workflow they were created with.
      </p>
      <form
        className="border rounded-xl p-5 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault()
          setBusy(true)
          try {
            if (editing) await update({ ...form, id: editing })
            else await create(form)
            setForm(blank)
            setEditing(null)
            setMessage('Workflow saved')
          } finally {
            setBusy(false)
          }
        }}
      >
        <h2 className="text-xl">
          {editing ? 'Edit workflow' : 'Create workflow'}
        </h2>
        <label className="block">
          Name
          <input
            required
            className="border rounded p-2 w-full mt-1"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </label>
        <label className="block">
          Description
          <textarea
            className="border rounded p-2 w-full mt-1"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </label>
        <label className="block">
          Status
          <select
            className="border rounded p-2 block"
            value={form.status}
            onChange={(e) =>
              setForm({ ...form, status: e.target.value as Workflow['status'] })
            }
          >
            <option value="active">Active</option>
            <option value="pending">Pending</option>
            <option value="archived">Archived</option>
          </select>
        </label>
        <h3 className="font-semibold">Manual review checklist</h3>
        {form.steps.map((step, i) => (
          <div className="flex flex-wrap gap-3" key={step.id}>
            <input
              aria-label="Step label"
              required
              placeholder="Step label"
              className="border rounded p-2"
              value={step.label}
              onChange={(e) =>
                setForm({
                  ...form,
                  steps: form.steps.map((s, n) =>
                    n === i ? { ...s, label: e.target.value } : s,
                  ),
                })
              }
            />
            <select
              aria-label="Step type"
              className="border rounded p-2"
              value={step.type}
              onChange={(e) =>
                setForm({
                  ...form,
                  steps: form.steps.map((s, n) =>
                    n === i ? { ...s, type: e.target.value } : s,
                  ),
                })
              }
            >
              {[
                'id_verification',
                'face_match',
                'ip_analysis',
                'address_check',
                'document_validation',
              ].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            <label className="flex gap-2 items-center">
              <input
                type="checkbox"
                checked={step.enabled}
                onChange={(e) =>
                  setForm({
                    ...form,
                    steps: form.steps.map((s, n) =>
                      n === i ? { ...s, enabled: e.target.checked } : s,
                    ),
                  })
                }
              />
              Enabled
            </label>
            <button
              type="button"
              onClick={() =>
                setForm({
                  ...form,
                  steps: form.steps.filter((_, n) => n !== i),
                })
              }
            >
              Remove
            </button>
          </div>
        ))}
        <div className="flex gap-3">
          <button
            className="border rounded px-3 py-2"
            type="button"
            onClick={() =>
              setForm({
                ...form,
                steps: [
                  ...form.steps,
                  {
                    id: crypto.randomUUID(),
                    label: 'Document review',
                    type: 'document_validation',
                    enabled: true,
                  },
                ],
              })
            }
          >
            Add checklist step
          </button>
          <button
            className="bg-black text-white px-4 py-2 rounded"
            disabled={busy}
          >
            {busy ? 'Saving…' : 'Save workflow'}
          </button>
          {editing && (
            <button
              type="button"
              onClick={() => {
                setEditing(null)
                setForm(blank)
              }}
            >
              Cancel
            </button>
          )}
        </div>
        <p role="status">{message}</p>
      </form>
      {rows?.map((row) => (
        <article
          className="border rounded p-5 flex justify-between gap-3"
          key={row._id}
        >
          <div>
            <h2 className="font-semibold">{row.name}</h2>
            <p>{row.description}</p>
            <p className="text-sm text-neutral-500">
              {row.status} · {row.steps.filter((s) => s.enabled).length}{' '}
              checklist steps
            </p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => {
                setEditing(row._id)
                setForm({
                  name: row.name,
                  description: row.description || '',
                  type: row.type,
                  status: row.status,
                  steps: row.steps,
                })
              }}
            >
              Edit
            </button>
            <button
              onClick={() =>
                void update({
                  id: row._id,
                  status: row.status === 'active' ? 'archived' : 'active',
                })
              }
            >
              {row.status === 'active' ? 'Archive' : 'Activate'}
            </button>
            <button
              onClick={() => {
                if (confirm('Delete this unused workflow?'))
                  void remove({ id: row._id })
              }}
            >
              Delete
            </button>
          </div>
        </article>
      ))}
    </section>
  )
}
