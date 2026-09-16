import { Outlet, createRootRouteWithContext } from '@tanstack/react-router'
import type { QueryClient } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import { authClient } from '~/lib/auth-client'
import '~/styles/app.css'
export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()(
  {
    beforeLoad: async () => {
      const { data } = await authClient.getSession()
      return { userId: data?.user.id }
    },
    component: () => (
      <>
        <Toaster position="top-right" richColors />
        <Outlet />
      </>
    ),
    notFoundComponent: () => <div className="p-8">Page not found</div>,
  },
)
