import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { TriangleAlert } from 'lucide-react'
import { useStore } from '@/lib/store'
import StylistAvatar from '@/components/StylistAvatar'
import { getService, getStylist } from '@/data/mock'
import { fmtTime, fromKey, todayKey } from '@/lib/date'
import { isActive, isFree, withinHours } from '@/lib/slots'
import { OFF_BG } from './calendarUtils'
import { cn } from '@/lib/utils'

const PPM = 1.4 // Pixel pro Minute
const SNAP = 15

/** Tagesansicht: eine Spalte pro Mitarbeiter:in, Termine per Drag & Drop verschiebbar. */
export default function DayGrid({ date, cols, appts, now, onSelect, onCreate }) {
  const { state, reschedule } = useStore()
  const colRefs = useRef({})
  const wd = fromKey(date).getDay()
  const colIds = cols.map((c) => c.id)
  const isToday = date === todayKey()

  const days = cols.map((c) => state.hours[c.id][wd]).filter((d) => d.on)
  const starts = [...days.map((d) => d.start), ...appts.map((a) => a.start)]
  const ends = [...days.map((d) => d.end), ...appts.map((a) => a.start + a.duration)]
  const from = Math.max(6 * 60, starts.length ? Math.floor(Math.min(...starts) / 60) * 60 - 60 : 8 * 60)
  const to = Math.min(23 * 60, ends.length ? Math.ceil(Math.max(...ends) / 60) * 60 + 60 : 19 * 60)
  const hours = []
  for (let m = from; m < to; m += 60) hours.push(m)

  const columnAt = (clientX) => {
    for (const id of colIds) {
      const r = colRefs.current[id]?.getBoundingClientRect()
      if (r && clientX >= r.left && clientX <= r.right) return id
    }
    return null
  }

  const handleDrop = (appt, newStart, newStylist) => {
    if (newStart === appt.start && newStylist === appt.stylistId) return
    if (newStart < from || newStart + appt.duration > to) return toast.error('Außerhalb des Kalenders')
    const service = getService(appt.serviceId)
    const st = getStylist(newStylist)
    if (!service.stylists.includes(newStylist)) return toast.error(`${st.short} bietet „${service.name}“ nicht an`)
    if (!isFree(state.appointments, newStylist, date, newStart, appt.duration, appt.id))
      return toast.error('Zeitfenster ist bereits belegt')
    const res = reschedule(appt.id, { date, start: newStart, stylistId: newStylist }, 'Salon')
    if (res.error) return toast.error(res.error)
    const outside = !withinHours(state.hours[newStylist][wd], newStart, appt.duration)
    const t = outside ? toast.warning : toast.success
    t(`${appt.customer.name} → ${fmtTime(newStart)} Uhr bei ${st.short}`, {
      description: outside ? 'Liegt außerhalb der Arbeitszeit.' : undefined,
      action: {
        label: 'Rückgängig',
        onClick: () => reschedule(appt.id, { date: res.previous.date, start: res.previous.start, stylistId: res.previous.stylistId }, 'Salon'),
      },
    })
  }

  return (
    <div className="overflow-x-auto rounded-2xl border bg-card">
      <div className="grid" style={{ gridTemplateColumns: `56px repeat(${cols.length}, minmax(170px, 1fr))`, minWidth: 56 + cols.length * 170 }}>
        <div className="sticky top-0 border-b bg-card" />
        {cols.map((c) => {
          const d = state.hours[c.id][wd]
          const count = appts.filter((a) => a.stylistId === c.id && isActive(a)).length
          return (
            <div key={c.id} className="flex h-16 items-center gap-3 border-b border-l bg-card px-4">
              <StylistAvatar stylist={c} className="size-8" />
              <div className="min-w-0 leading-tight">
                <p className="truncate text-sm font-medium">{c.short}</p>
                <p className="truncate text-xs text-muted-foreground tabular-nums">
                  {d.on ? `${fmtTime(d.start)}–${fmtTime(d.end)} · ${count} Termin${count === 1 ? '' : 'e'}` : 'frei'}
                </p>
              </div>
            </div>
          )
        })}

        <div className="relative" style={{ height: (to - from) * PPM }}>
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

        {cols.map((c) => {
          const d = state.hours[c.id][wd]
          return (
            <div
              key={c.id}
              ref={(el) => {
                colRefs.current[c.id] = el
              }}
              className="relative cursor-pointer border-l"
              style={{ height: (to - from) * PPM }}
              title="Klicken, um hier einen Termin hinzuzufügen"
              onClick={(e) => {
                if (e.target.closest('button')) return
                const r = e.currentTarget.getBoundingClientRect()
                onCreate?.({ date, stylistId: c.id, start: from + (e.clientY - r.top) / PPM })
              }}
            >
              {hours.map((m) => (
                <div key={m} className="absolute inset-x-0 border-t" style={{ top: (m - from) * PPM }}>
                  <div className="absolute inset-x-0 border-t border-dashed border-border/50" style={{ top: 30 * PPM }} />
                </div>
              ))}
              {!d.on ? (
                <div className={cn('absolute inset-0 grid place-items-center', OFF_BG)}>
                  <span className="rounded-full bg-background px-2.5 py-1 text-xs text-muted-foreground">Nicht im Dienst</span>
                </div>
              ) : (
                <>
                  {d.start > from && <div className={cn('absolute inset-x-0 top-0', OFF_BG)} style={{ height: (d.start - from) * PPM }} />}
                  {d.end < to && <div className={cn('absolute inset-x-0', OFF_BG)} style={{ top: (d.end - from) * PPM, height: (to - d.end) * PPM }} />}
                  {d.pauseStart != null && (
                    <div
                      className={cn('absolute inset-x-0 flex items-center justify-center', OFF_BG)}
                      style={{ top: (d.pauseStart - from) * PPM, height: (d.pauseEnd - d.pauseStart) * PPM }}
                    >
                      <span className="text-[11px] text-muted-foreground">Pause</span>
                    </div>
                  )}
                </>
              )}
              {appts
                .filter((a) => a.stylistId === c.id)
                .map((a) => (
                  <Block key={a.id} appt={a} from={from} hoursDay={d} columnAt={columnAt} onSelect={() => onSelect(a.id)} onDrop={handleDrop} />
                ))}
              {isToday && now > from && now < to && (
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

function Block({ appt, from, hoursDay, columnAt, onSelect, onDrop }) {
  const service = getService(appt.serviceId)
  const stylist = getStylist(appt.stylistId)
  const drag = useRef(null)
  const [preview, setPreview] = useState(null)
  const cancelled = appt.status === 'cancelled'
  const outside = !cancelled && !withinHours(hoursDay, appt.start, appt.duration)
  const height = appt.duration * PPM
  const short = height < 56
  const start = preview ? preview.start : appt.start

  const down = (e) => {
    if (e.button !== 0 || cancelled) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX, y: e.clientY, moved: false }
  }
  const move = (e) => {
    const d = drag.current
    if (!d) return
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    if (!d.moved && Math.hypot(dx, dy) < 5) return
    d.moved = true
    const delta = Math.round(dy / PPM / SNAP) * SNAP
    setPreview({ dx, dy: delta * PPM, start: appt.start + delta, target: columnAt(e.clientX) || appt.stylistId })
  }
  const up = () => {
    const d = drag.current
    drag.current = null
    if (!d) return
    if (!d.moved) return onSelect()
    const p = preview
    setPreview(null)
    if (p) onDrop(appt, p.start, p.target)
  }

  return (
    <button
      type="button"
      onClick={cancelled ? onSelect : undefined}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={() => ((drag.current = null), setPreview(null))}
      onKeyDown={(e) => e.key === 'Enter' && !cancelled && onSelect()}
      style={{
        top: (appt.start - from) * PPM + 1,
        height: height - 2,
        transform: preview ? `translate(${preview.dx}px, ${preview.dy}px)` : undefined,
        borderLeftColor: cancelled ? undefined : stylist.color,
        background: cancelled ? undefined : `color-mix(in oklab, ${stylist.color} 9%, white)`,
      }}
      className={cn(
        'absolute inset-x-1.5 z-[3] flex touch-none flex-col items-start overflow-hidden rounded-lg border border-l-[3px] border-black/5 px-2.5 py-1.5 text-left select-none',
        'cursor-grab transition-shadow duration-200 hover:shadow-[0_8px_20px_-10px_rgba(0,0,0,.35)]',
        short && 'flex-row items-center gap-2 py-0',
        preview && 'z-20 cursor-grabbing shadow-xl transition-none',
        cancelled && 'cursor-pointer border-l-muted-foreground bg-muted opacity-60',
        outside && 'outline-2 -outline-offset-2 outline-amber-500 outline-dashed',
      )}
    >
      <span className={cn('max-w-full truncate text-[13px] font-medium', cancelled && 'line-through')}>{appt.customer.name}</span>
      <span className="flex items-center gap-1 text-[11px] whitespace-nowrap text-muted-foreground tabular-nums">
        {fmtTime(start)}–{fmtTime(start + appt.duration)}
        {preview && preview.target !== appt.stylistId && ` → ${getStylist(preview.target).short}`}
        {outside && <TriangleAlert className="size-3 text-amber-600" />}
      </span>
      {!short && height > 70 && <span className="max-w-full truncate text-[11px] text-muted-foreground">{service.name}</span>}
    </button>
  )
}
