import { useStore } from '@/lib/store'
import { getStylist } from '@/data/mock'
import { fmtTime, fromKey, todayKey, WEEKDAYS_SHORT, WEEK_ORDER } from '@/lib/date'
import { isActive, workingMinutes } from '@/lib/slots'
import { sameMonth } from './calendarUtils'
import { cn } from '@/lib/utils'

const MAX = 3

/** Monatsansicht: pro Tag die ersten Termine, Auslastungsbalken und Klick in die Tagesansicht. */
export default function MonthGrid({ days, anchor, cols, appts, onOpenDay }) {
  const { state } = useStore()
  const today = todayKey()

  return (
    <div className="overflow-x-auto rounded-2xl border bg-card">
      <div className="min-w-[760px]">
        <div className="grid grid-cols-7 border-b">
          {WEEK_ORDER.map((wd) => (
            <div key={wd} className="px-3 py-2.5 text-xs text-muted-foreground">
              {WEEKDAYS_SHORT[wd]}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {days.map((k, i) => {
            const d = fromKey(k)
            const wd = d.getDay()
            const list = appts.filter((a) => a.date === k && isActive(a)).sort((a, b) => a.start - b.start)
            const capacity = cols.reduce((s, c) => s + workingMinutes(state.hours[c.id][wd]), 0)
            const booked = list.reduce((s, a) => s + a.duration, 0)
            const util = capacity ? Math.min(100, Math.round((booked / capacity) * 100)) : 0
            const inMonth = sameMonth(k, anchor)
            const isToday = k === today
            const closed = capacity === 0
            return (
              <button
                key={k}
                type="button"
                onClick={() => onOpenDay(k)}
                className={cn(
                  'group relative flex min-h-32 flex-col gap-1.5 p-2.5 text-left transition-colors hover:bg-muted/50',
                  i % 7 !== 0 && 'border-l',
                  i >= 7 && 'border-t',
                  !inMonth && 'bg-muted/30',
                )}
              >
                <span className="flex items-center justify-between">
                  <span
                    className={cn(
                      'grid size-7 place-items-center rounded-full text-sm tabular-nums transition-colors',
                      isToday ? 'bg-foreground font-semibold text-background' : inMonth ? 'font-medium group-hover:bg-muted' : 'text-muted-foreground',
                    )}
                  >
                    {d.getDate()}
                  </span>
                  {list.length > 0 && <span className="text-xs text-muted-foreground tabular-nums">{list.length}</span>}
                </span>

                {closed ? (
                  <span className="text-xs text-muted-foreground/70">geschlossen</span>
                ) : (
                  <ul className="space-y-0.5">
                    {list.slice(0, MAX).map((a) => (
                      <li key={a.id} className="flex items-center gap-1.5 truncate text-xs">
                        <span className="size-1.5 shrink-0 rounded-full" style={{ background: getStylist(a.stylistId).color }} />
                        <span className="text-muted-foreground tabular-nums">{fmtTime(a.start)}</span>
                        <span className="truncate">{a.customer.name.split(' ')[0]}</span>
                      </li>
                    ))}
                    {list.length > MAX && <li className="text-xs text-muted-foreground">+ {list.length - MAX} weitere</li>}
                  </ul>
                )}

                {!closed && (
                  <span className="mt-auto block h-0.5 overflow-hidden rounded-full bg-muted" title={`Auslastung ${util} %`}>
                    <span className="block h-full rounded-full bg-foreground/70" style={{ width: `${util}%` }} />
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
