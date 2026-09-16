import { createFileRoute, Link } from '@tanstack/react-router'
import { Analytics } from './analytics'
export const Route = createFileRoute('/_app/dashboard')({
  component: () => (
    <div className="space-y-8">
      <div className="flex gap-4">
        <Link className="underline" to="/workflow">
          Manage workflows
        </Link>
        <Link className="underline" to="/verifications">
          Create verification
        </Link>
        <Link className="underline" to="/documents">
          Collect documents
        </Link>
      </div>
      <Analytics />
    </div>
  ),
})
