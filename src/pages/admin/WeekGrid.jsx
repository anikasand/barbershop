import { useStore } from '@/lib/store'
import { getService, getStylist } from '@/data/mock'
import { fmtTime, fromKey, todayKey, WEEKDAYS_SHORT } from '@/lib/date'
import { isActive } from '@/lib/slots'
import { OFF_BG, layoutLanes } from './calendarUtils'
import { cn } from '@/lib/utils'

const PPM = 1.1

/** Wochenansicht: sieben Tagesspalten, überlappende Termine nebeneinander. Klick auf den Tageskopf öffnet die Tagesansicht. */
export default function WeekGrid({ days, cols, appts, now, onSelect, onOpenDay, onCreate }) {
  const { state } = useStore()
  const today = todayKey()
  const colIds = cols.map((c) => c.id)

  const working = days.map((k) => {
    const wd = fromKey(k).getDay()
    const on = colIds.map((id) => state.hours[id][wd]).filter((d) => d.on)
    return on.length ? { start: Math.min(...on.map((d) => d.start)), end: Math.max(...on.map((d) => d.end)) } : null
  })
  const starts = [...working.filter(Boolean).map((w) => w.start), ...appts.map((a) => a.start)]
  const ends = [...working.filter(Boolean).map((w) => w.end), ...appts.map((a) => a.start + a.duration)]
  const from = starts.length ? Math.floor(Math.min(...starts) / 60) * 60 : 8 * 60
  const to = ends.length ? Math.ceil(Math.max(...ends) / 60) * 60 : 19 * 60
  const hours = []
  for (let m = from; m < to; m += 60) hours.push(m)
  const height = (to - from) * PPM

  return (
    <div className="overflow-x-auto rounded-2xl border bg-card">
      <div className="grid min-w-[880px]" style={{ gridTemplateColumns: '56px repeat(7, minmax(0, 1fr))' }}>
        <div className="border-b" />
        {days.map((k) => {
          const d = fromKey(k)
          const count = appts.filter((a) => a.date === k && isActive(a)).length
          const isToday = k === today
          return (
            <button
              key={k}
              type="button"
              onClick={() => onOpenDay(k)}
              className="group flex h-16 items-center justify-between gap-2 border-b border-l px-3 text-left transition-colors hover:bg-muted/50"
            >
              <span className="flex items-center gap-2">
                <span
                  className={cn(
                    'grid size-8 place-items-center rounded-full text-sm font-semibold tabular-nums transition-colors',
                    isToday ? 'bg-foreground text-background' : 'group-hover:bg-muted',
                  )}
                >
                  {d.getDate()}
                </span>
                <span className="text-sm text-muted-foreground">{WEEKDAYS_SHORT[d.getDay()]}</span>
              </span>
              {count > 0 && <span className="text-xs text-muted-foreground tabular-nums">{count}</span>}
            </button>
          )
        })}

        <div className="relative" style={{ height }}>
          {hours.map((m, i) => (
            <span
              key={m}
              className={cn('absolute right-2.5 text-[11px] text-muted-foreground tabular-nums', i > 0 && '-translate-y-1/2')}
              style={{ top: (m - from) * PPM + (i === 0 ? 4 : 0) }}
            >
              {fmtTime(m)}
            </span>
          ))}
        </div>

        {days.map((k, di) => {
          const w = working[di]
          const dayAppts = appts.filter((a) => a.date === k)
          // Ein:e Mitarbeiter:in → normale Überlappung; ganzes Team → feste Spur pro Person (Farbe bleibt in der Spalte)
          const laneIds = colIds.filter((id) => state.hours[id][fromKey(k).getDay()].on || dayAppts.some((a) => a.stylistId === id))
          const items =
            cols.length === 1
              ? layoutLanes(dayAppts)
              : dayAppts.map((a) => ({ appt: a, lane: laneIds.indexOf(a.stylistId), lanes: laneIds.length }))
          return (
            <div
              key={k}
              className="relative cursor-pointer border-l"
              style={{ height }}
              title="Klicken, um hier einen Termin hinzuzufügen"
              onClick={(e) => {
                if (e.target.closest('button')) return
                const r = e.currentTarget.getBoundingClientRect()
                const wd = fromKey(k).getDay()
                const sid = cols.length === 1 ? cols[0].id : (cols.find((c) => state.hours[c.id][wd].on) ?? cols[0]).id
                onCreate?.({ date: k, stylistId: sid, start: from + (e.clientY - r.top) / PPM })
              }}
            >
              {hours.map((m) => (
                <div key={m} className="absolute inset-x-0 border-t" style={{ top: (m - from) * PPM }} />
              ))}
              {!w ? (
                <div className={cn('absolute inset-0 grid place-items-center', OFF_BG)}>
                  <span className="rounded-full bg-background px-2.5 py-1 text-xs text-muted-foreground">geschlossen</span>
                </div>
              ) : (
                <>
                  {w.start > from && <div className={cn('absolute inset-x-0 top-0', OFF_BG)} style={{ height: (w.start - from) * PPM }} />}
                  {w.end < to && <div className={cn('absolute inset-x-0', OFF_BG)} style={{ top: (w.end - from) * PPM, height: (to - w.end) * PPM }} />}
                </>
              )}
              {items.map(({ appt, lane, lanes }) => {
                const st = getStylist(appt.stylistId)
                const cancelled = !isActive(appt)
                const tall = appt.duration * PPM >= 44
                const narrow = lanes > 3
                return (
                  <button
                    key={appt.id}
                    type="button"
                    onClick={() => onSelect(appt.id)}
                    title={`${fmtTime(appt.start)} ${appt.customer.name} · ${getService(appt.serviceId).name} · ${st.short}`}
                    className={cn(
                      'absolute z-[2] overflow-hidden rounded-md border border-l-[3px] border-black/5 px-1.5 py-1 text-left transition-shadow duration-200 hover:z-10 hover:shadow-[0_8px_20px_-10px_rgba(0,0,0,.35)]',
                      cancelled && 'border-l-muted-foreground bg-muted opacity-60',
                    )}
                    style={{
                      top: (appt.start - from) * PPM + 1,
                      height: appt.duration * PPM - 2,
                      left: `calc(${(lane / lanes) * 100}% + 2px)`,
                      width: `calc(${100 / lanes}% - 4px)`,
                      borderLeftColor: cancelled ? undefined : st.color,
                      background: cancelled ? undefined : `color-mix(in oklab, ${st.color} 10%, white)`,
                    }}
                  >
                    {!narrow && (
                      <>
                        <span className={cn('block truncate text-[12px] leading-tight font-medium', cancelled && 'line-through')}>
                          {appt.customer.name.split(' ')[0]}
                        </span>
                        {tall && <span className="block truncate text-[11px] text-muted-foreground tabular-nums">{fmtTime(appt.start)}</span>}
                      </>
                    )}
                  </button>
                )
              })}
              {k === today && now > from && now < to && (
                <div className="pointer-events-none absolute inset-x-0 z-[4] border-t border-foreground" style={{ top: (now - from) * PPM }}>
                  <span className="absolute -top-[4px] -left-1 size-2 rounded-full bg-foreground" />
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
