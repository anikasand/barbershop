import { salonOpening } from '@/lib/slots'
import { fmtTime, WEEK_ORDER, WEEKDAYS_SHORT } from '@/lib/date'
import { cn } from '@/lib/utils'

/** Schlanke Öffnungszeiten-Liste, heute hervorgehoben. */
export default function OpeningHours({ hours, status, className }) {
  const opening = salonOpening(hours)
  const todayWd = new Date().getDay()

  return (
    <div className={className}>
      <p className="text-sm text-muted-foreground">Öffnungszeiten</p>
      <div>
        <span className="mt-0.5 flex items-center gap-1.5 text-sm font-medium">
          <span className="relative flex size-1.5">
            {status.open && <span className="absolute inset-0 animate-ping rounded-full bg-emerald-500/60" />}
            <span className={cn('relative size-1.5 rounded-full', status.open ? 'bg-emerald-500' : 'bg-neutral-400')} />
          </span>
          {status.label}
        </span>
      </div>
      <ul className="mt-3 space-y-1.5 text-sm tabular-nums">
        {WEEK_ORDER.map((wd) => {
          const o = opening[wd]
          const isToday = wd === todayWd
          return (
            <li key={wd} className={cn('flex justify-between gap-4', isToday && 'font-semibold', !o && !isToday && 'text-muted-foreground')}>
              <span className="flex items-center gap-2">
                {WEEKDAYS_SHORT[wd]}
                {isToday && <span className="text-[11px] font-normal text-muted-foreground">heute</span>}
              </span>
              <span>{o ? `${fmtTime(o.start)} – ${fmtTime(o.end)}` : 'geschlossen'}</span>
            </li>
          )
        })}
      </ul>
      <p className="mt-3 text-xs text-muted-foreground">Montags nur Barber-Termine bei Tim.</p>
    </div>
  )
}
