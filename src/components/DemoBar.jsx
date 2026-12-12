import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { loginAdmin } from '@/lib/admin'

/** Schwebende Leiste zum Wechseln zwischen Kunden- und Owner-Sicht (nur im Prototyp). */
export default function DemoBar() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const inAdmin = pathname.startsWith('/admin')
  return (
    <div className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full border border-white/10 bg-neutral-900/95 py-1.5 pr-1.5 pl-4 text-sm text-neutral-300 shadow-lg backdrop-blur">
      <span className="hidden sm:inline">Prototyp mit Demo-Daten</span>
      <button
        onClick={() => {
          if (inAdmin) return navigate('/')
          loginAdmin()
          navigate('/admin')
        }}
        className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 font-medium whitespace-nowrap text-neutral-900 transition-colors hover:bg-neutral-200"
      >
        {inAdmin ? 'Zur Kundensicht' : 'Hier einloggen als Shop Owner'}
        <ArrowRight className="size-3.5" />
      </button>
    </div>
  )
}
