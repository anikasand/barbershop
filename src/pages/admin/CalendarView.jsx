import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { ChevronLeft, ChevronRight, TriangleAlert } from 'lucide-react'
import { useStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import StylistAvatar from '@/components/StylistAvatar'
import ApptSheet from './ApptSheet'
import { STYLISTS, getService, getStylist } from '@/data/mock'
import { addDays, fmtFull, fmtTime, fromKey, nowMinutes, relDay, todayKey, fmtEuro } from '@/lib/date'
import { isActive, isFree, withinHours, workingMinutes } from '@/lib/slots'
import { cn } from '@/lib/utils'

const PPM = 1.4 // Pixel pro Minute
const SNAP = 15
const OFF_BG = 'bg-[repeating-linear-gradient(-45deg,transparent_0_6px,oklch(0.92_0.004_75)_6px_7px)] bg-muted/60'

export default function CalendarView() {
  const { state, reschedule } = useStore()
  const [date, setDate] = useState(todayKey())
  const [filter, setFilter] = useState('all')
  const [showCancelled, setShowCancelled] = useState(false)
  const [selected, setSelected] = useState(null)
  const [now, setNow] = useState(nowMinutes())
  const colRefs = useRef({})

  useEffect(() => {
    const t = setInterval(() => setNow(nowMinutes()), 60_000)
    return () => clearInterval(t)
  }, [])

  const wd = fromKey(date).getDay()
  const cols = filter === 'all' ? STYLISTS : STYLISTS.filter((s) => s.id === filter)
  const colIds = cols.map((c) => c.id)
  const dayAppts = state.appointments.filter((a) => a.date === date && colIds.includes(a.stylistId) && (showCancelled || isActive(a)))
  const active = dayAppts.filter(isActive)

  const days = cols.map((c) => state.hours[c.id][wd]).filter((d) => d.on)
  const starts = [...days.map((d) => d.start), ...dayAppts.map((a) => a.start)]
  const ends = [...days.map((d) => d.end), ...dayAppts.map((a) => a.start + a.duration)]
  const from = Math.max(6 * 60, starts.length ? Math.floor(Math.min(...starts) / 60) * 60 - 60 : 8 * 60)
  const to = Math.min(23 * 60, ends.length ? Math.ceil(Math.max(...ends) / 60) * 60 + 60 : 19 * 60)
  const hours = []
  for (let m = from; m < to; m += 60) hours.push(m)

  const revenue = active.reduce((s, a) => s + getService(a.serviceId).price, 0)
  const capacity = cols.reduce((s, c) => s + workingMinutes(state.hours[c.id][wd]), 0)
  const booked = active.reduce((s, a) => s + a.duration, 0)
  const util = capacity ? Math.round((booked / capacity) * 100) : 0
  const isToday = date === todayKey()
  const next = [...active].sort((a, b) => a.start - b.start).find((a) => !isToday || a.start >= now)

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
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">{relDay(date) || 'Tagesansicht'}</p>
          <h1 className="text-2xl font-semibold tracking-tight">{fmtFull(date)}</h1>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => setDate(addDays(date, -1))} aria-label="Vorheriger Tag">
            <ChevronLeft />
          </Button>
          <Button variant="outline" onClick={() => setDate(todayKey())} disabled={isToday}>
            Heute
          </Button>
          <Button variant="outline" size="icon" onClick={() => setDate(addDays(date, 1))} aria-label="Nächster Tag">
            <ChevronRight />
          </Button>
          <input
            type="date"
            value={date}
            onChange={(e) => e.target.value && setDate(e.target.value)}
            className="h-9 rounded-md border bg-background px-3 text-sm shadow-xs"
            aria-label="Datum wählen"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Termine" value={active.length} />
        <Kpi label="Umsatz (geplant)" value={fmtEuro(revenue)} />
        <Kpi label="Auslastung" value={`${util} %`}>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-foreground transition-all" style={{ width: `${Math.min(util, 100)}%` }} />
          </div>
        </Kpi>
        <Kpi
          label={isToday ? 'Als Nächstes' : 'Erster Termin'}
          value={next ? fmtTime(next.start) : '–'}
          sub={next ? `${next.customer.name} · ${getStylist(next.stylistId).short}` : undefined}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <ToggleGroup type="single" variant="outline" value={filter} onValueChange={(v) => v && setFilter(v)} className="flex-wrap">
          <ToggleGroupItem value="all" className="px-3">
            Alle
          </ToggleGroupItem>
          {STYLISTS.map((s) => (
            <ToggleGroupItem key={s.id} value={s.id} className="gap-2 px-3">
              <StylistAvatar stylist={s} className="size-5" />
              {s.short}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <div className="flex items-center gap-2">
          <Switch id="cancelled" checked={showCancelled} onCheckedChange={setShowCancelled} />
          <Label htmlFor="cancelled" className="font-normal text-muted-foreground">
            Stornierte anzeigen
          </Label>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-card">
        <div className="grid" style={{ gridTemplateColumns: `56px repeat(${cols.length}, minmax(170px, 1fr))`, minWidth: 56 + cols.length * 170 }}>
          <div className="border-b bg-card" />
          {cols.map((c) => {
            const d = state.hours[c.id][wd]
            const count = active.filter((a) => a.stylistId === c.id).length
            return (
              <div key={c.id} className="flex h-14 items-center gap-2.5 border-b border-l bg-card px-3">
                <StylistAvatar stylist={c} />
                <div className="min-w-0 leading-tight">
                  <p className="truncate text-sm font-medium">{c.short}</p>
                  <p className="truncate text-xs text-muted-foreground">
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
                className={cn('absolute right-2 text-[11px] text-muted-foreground tabular-nums', i > 0 && '-translate-y-1/2')}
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
                className="relative border-l"
                style={{ height: (to - from) * PPM }}
              >
                {hours.map((m) => (
                  <div key={m} className="absolute inset-x-0 border-t" style={{ top: (m - from) * PPM }}>
                    <div className="absolute inset-x-0 border-t border-dashed border-border/60" style={{ top: 30 * PPM }} />
                  </div>
                ))}
                {!d.on ? (
                  <div className={cn('absolute inset-0 grid place-items-center', OFF_BG)}>
                    <span className="text-xs text-muted-foreground">Nicht im Dienst</span>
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
                {dayAppts
                  .filter((a) => a.stylistId === c.id)
                  .map((a) => (
                    <Block key={a.id} appt={a} from={from} hoursDay={d} columnAt={columnAt} onSelect={() => setSelected(a.id)} onDrop={handleDrop} />
                  ))}
                {isToday && now > from && now < to && (
                  <div className="pointer-events-none absolute inset-x-0 z-[4] border-t-2 border-red-500" style={{ top: (now - from) * PPM }}>
                    <span className="absolute -top-[5px] -left-1 size-2 rounded-full bg-red-500" />
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        Termine lassen sich per Drag & Drop verschieben, auch zwischen Mitarbeitenden. Ein Klick öffnet die Details.
      </p>

      <ApptSheet apptId={selected} onClose={() => setSelected(null)} />
    </div>
  )
}

function Kpi({ label, value, sub, children }) {
  return (
    <div className="min-w-0 rounded-xl border bg-card p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 truncate text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
      {sub && <p className="truncate text-xs text-muted-foreground">{sub}</p>}
      {children}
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
        background: cancelled ? undefined : `color-mix(in oklab, ${stylist.color} 10%, white)`,
      }}
      className={cn(
        'absolute inset-x-1 z-[3] flex touch-none flex-col items-start overflow-hidden rounded-md border border-l-[3px] px-2 py-1 text-left select-none',
        'cursor-grab transition-shadow hover:shadow-md',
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
