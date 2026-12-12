import { lazy, Suspense } from 'react'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router'
import { AppShell } from './app/AppShell'
import Home from './screens/Home'
import { ToastProvider } from './ui/Toast'

const Save = lazy(() => import('./screens/Save'))
const Detail = lazy(() => import('./screens/Detail'))
const Edit = lazy(() => import('./screens/Edit'))
const Cook = lazy(() => import('./screens/Cook'))
const Settings = lazy(() => import('./screens/Settings'))
const Help = lazy(() => import('./screens/Help'))
const ShareTarget = lazy(() => import('./screens/ShareTarget'))
const DesignCatalog = lazy(() => import('./screens/DesignCatalog'))

const withSuspense = (el: React.ReactNode) => <Suspense fallback={null}>{el}</Suspense>

function createAppRouter(basename = import.meta.env.BASE_URL) {
  return createBrowserRouter(
    [
      {
        element: <AppShell />,
        children: [
          { index: true, element: <Home /> },
          { path: 'guardar', element: withSuspense(<Save />) },
          { path: 'compartir', element: withSuspense(<ShareTarget />) },
          { path: 'receta/:id', element: withSuspense(<Detail />) },
          { path: 'receta/:id/editar', element: withSuspense(<Edit />) },
          { path: 'receta/:id/cocinar', element: withSuspense(<Cook />) },
          { path: 'ajustes', element: withSuspense(<Settings />) },
          { path: 'ajustes/ayuda', element: withSuspense(<Help />) },
          { path: 'diseno', element: withSuspense(<DesignCatalog />) },
          { path: '*', element: <Navigate to="/" replace /> },
        ],
      },
    ],
    { basename: basename.replace(/\/$/, '') || '/' },
  )
}

const router = createAppRouter()

export function App() {
  return (
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>
  )
}
