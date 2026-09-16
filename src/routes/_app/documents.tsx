import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { api, useMutation, useQuery } from '~/lib/api-client'
export const Route = createFileRoute('/_app/documents')({
  component: Documents,
})
function Documents() {
  const [term, setTerm] = useState(''),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('')
  const documents = useQuery(api.documents.listDocuments, { term }),
    ticket = useMutation(api.documents.generateUploadUrl),
    save = useMutation(api.documents.saveDocument),
    remove = useMutation(api.documents.deleteDocument)
  async function upload(file: File) {
    setBusy(true)
    setError('')
    try {
      const url = await ticket({})
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': file.type },
        body: file,
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error)
      await save({ fileId: result.storageId, name: file.name })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed')
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="space-y-6 max-w-5xl">
      <h1 className="text-3xl font-semibold">Documents</h1>
      <p className="text-neutral-500">
        Collect and manage PDFs and images. Documents are stored privately with
        your configured storage provider.
      </p>
      <div className="flex flex-wrap gap-4">
        <input
          aria-label="Search documents"
          className="border rounded px-3 py-2"
          placeholder="Search by filename"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
        />
        <label className="border rounded p-2">
          Upload document{' '}
          <input
            aria-label="Upload document"
            type="file"
            accept="application/pdf,image/jpeg,image/png,image/webp"
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) void upload(file)
              e.target.value = ''
            }}
          />
        </label>
      </div>
      {busy && <p>Uploading…</p>}
      {error && <p role="alert">{error}</p>}
      <div className="divide-y border rounded-xl">
        {documents?.map((d) => (
          <article
            className="p-4 flex justify-between items-center gap-4"
            key={d._id}
          >
            <div>
              <a href={d.url} className="font-medium underline">
                {d.name}
              </a>
              <p className="text-xs text-neutral-500">
                Collected · {new Date(d.createdAt).toLocaleString()}
              </p>
            </div>
            <button
              className="text-red-700"
              onClick={() => {
                if (confirm(`Delete ${d.name}?`)) void remove({ id: d._id })
              }}
            >
              Delete
            </button>
          </article>
        ))}
        {documents?.length === 0 && (
          <p className="p-8 text-neutral-500">No documents found.</p>
        )}
      </div>
    </section>
  )
}
