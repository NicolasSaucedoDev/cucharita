import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router'
import { ToastProvider } from './ui/Toast'

const DesignCatalog = lazy(() => import('./screens/DesignCatalog'))

export function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <ToastProvider>
        <Suspense fallback={null}>
          <Routes>
            <Route path="/diseno" element={<DesignCatalog />} />
            <Route path="*" element={<DesignCatalog />} />
          </Routes>
        </Suspense>
      </ToastProvider>
    </BrowserRouter>
  )
}
