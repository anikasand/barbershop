import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { StoreProvider } from '@/lib/store'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import DemoBar from '@/components/DemoBar'
import Landing from '@/pages/Landing'

const Booking = lazy(() => import('@/pages/Booking'))
const Manage = lazy(() => import('@/pages/Manage'))
const Admin = lazy(() => import('@/pages/admin/Admin'))

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export default function App() {
  return (
    <StoreProvider>
      <TooltipProvider>
        <ScrollToTop />
        <Suspense fallback={<div className="min-h-screen" />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/buchen" element={<Booking />} />
          <Route path="/termin" element={<Manage />} />
          <Route path="/admin/*" element={<Admin />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </Suspense>
        <DemoBar />
        <Toaster position="top-right" richColors={false} closeButton />
      </TooltipProvider>
    </StoreProvider>
  )
}
