import { createFileRoute } from '@tanstack/react-router'
import { api, useQuery } from '~/lib/api-client'
export const Route = createFileRoute('/_app/billing')({ component: Billing })
function Billing() {
  const usage = useQuery(api.analytics.get, {})
  return (
    <section className="space-y-5 max-w-2xl">
      <h1 className="text-3xl font-semibold">Self-hosted usage</h1>
      <p>
        This installation has no application subscription or metered
        verification fees. Infrastructure, storage, email, and optional search
        providers are billed by your chosen providers.
      </p>
      <p>
        {usage?.total || 0} verification sessions · {usage?.documents || 0}{' '}
        collected documents
      </p>
    </section>
  )
}
