import { createFileRoute } from '@tanstack/react-router'
import { api, useQuery } from '~/lib/api-client'
export const Route = createFileRoute('/_app/analytics')({
  component: Analytics,
})
export function Analytics() {
  const data = useQuery(api.analytics.get, {})
  if (!data) return <p>Loading analytics…</p>
  return (
    <section className="space-y-6">
      <h1 className="text-3xl font-semibold">Analytics</h1>
      <div className="grid sm:grid-cols-3 gap-4">
        {[
          ['Sessions', data.total],
          ['Submitted', data.completed],
          ['Awaiting submission', data.pending],
          ['Approved', data.approved],
          ['Failed / rejected', data.failed],
          ['Documents collected', data.documents],
        ].map(([label, value]) => (
          <div className="border rounded-xl p-6" key={label}>
            <p className="text-neutral-500">{label}</p>
            <p className="text-3xl font-semibold mt-2">{value}</p>
          </div>
        ))}
      </div>
      <h2 className="text-xl">Sessions by day</h2>
      <table className="w-full text-left">
        <thead>
          <tr>
            <th>Date</th>
            <th>Sessions</th>
          </tr>
        </thead>
        <tbody>
          {data.daily.map((day) => (
            <tr key={day.date} className="border-t">
              <td className="py-3">{day.date}</td>
              <td>{day.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!data.daily.length && (
        <p>Create a session to start collecting analytics.</p>
      )}
    </section>
  )
}
