import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'

export default function Logo({ to = '/', className }) {
  return (
    <Link to={to} className={cn('flex items-baseline gap-1.5 font-semibold tracking-tight', className)} aria-label="Berger Friseure – Startseite">
      <span className="text-lg">Berger</span>
      <span className="text-sm font-normal text-muted-foreground">Friseure</span>
    </Link>
  )
}
