import { createFileRoute, Link } from '@tanstack/react-router'
export const Route = createFileRoute('/_app/aml')({
  component: () => (
    <section className="space-y-5 max-w-2xl">
      <h1 className="text-3xl font-semibold">Manual checks</h1>
      <p>
        Review submitted documents, check your organization's blocklist, and
        record a decision with supporting notes. Automated document processing
        and AML screening are deferred for this phase.
      </p>
      <div className="flex gap-4">
        <Link className="underline" to="/verifications">
          Review verifications
        </Link>
        <Link className="underline" to="/blocklist">
          Manage blocklist
        </Link>
        <Link className="underline" to="/backgroundsearch">
          Background search
        </Link>
      </div>
    </section>
  ),
})
