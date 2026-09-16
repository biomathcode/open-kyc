import { useState } from 'react'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { api, useQuery, useMutation } from '~/lib/api-client'
export const Route = createFileRoute('/_app/questionnaires/')({
  component: Questionnaires,
})
function Questionnaires() {
  const list = useQuery(api.questionnaires.list, {}),
    create = useMutation(api.questionnaires.create),
    remove = useMutation(api.questionnaires.remove),
    navigate = useNavigate()
  const [title, setTitle] = useState('')
  return (
    <section className="space-y-6 max-w-3xl">
      <h1 className="text-3xl font-semibold">Questionnaires</h1>
      <form
        className="flex gap-3"
        onSubmit={async (e) => {
          e.preventDefault()
          const id = await create({ title })
          await navigate({ to: '/questionnaires/$id', params: { id } })
        }}
      >
        <input
          aria-label="Questionnaire title"
          className="border rounded p-2 flex-1"
          required
          placeholder="Questionnaire title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <button className="bg-black text-white px-4 rounded">
          Create questionnaire
        </button>
      </form>
      {list?.map((q) => (
        <div className="border rounded p-4 flex justify-between" key={q._id}>
          <div>
            <Link
              className="font-medium underline"
              to="/questionnaires/$id"
              params={{ id: q._id }}
            >
              {q.title}
            </Link>
            <p>{q.isPublished ? 'Published' : 'Draft'}</p>
          </div>
          <button
            onClick={() => {
              if (confirm('Delete this questionnaire and responses?'))
                void remove({ id: q._id })
            }}
          >
            Delete
          </button>
        </div>
      ))}
      {list?.length === 0 && <p>No questionnaires yet.</p>}
    </section>
  )
}
