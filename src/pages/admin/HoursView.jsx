import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Copy, TriangleAlert } from 'lucide-react'
import { useStore } from '@/lib/store'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import StylistAvatar from '@/components/StylistAvatar'
import { PageHeader, StylistChips } from './ui'
import { getStylist } from '@/data/mock'
import { WEEK_ORDER, WEEKDAYS_LONG, fmtTime, fromKey, todayKey, addDays, fmtShort } from '@/lib/date'
import { isActive, withinHours, workingMinutes } from '@/lib/slots'
import { cn } from '@/lib/utils'

const TIMES = Array.from({ length: (22 - 6) * 2 + 1 }, (_, i) => 6 * 60 + i * 30)
const AXIS_FROM = 6 * 60
const AXIS_TO = 22 * 60
const pct = (m) => `${((m - AXIS_FROM) / (AXIS_TO - AXIS_FROM)) * 100}%`
const hoursLabel = (min) => `${(min / 60).toLocaleString('de-DE')} Std.`

function TimeSelect({ value, onChange, min = 0, max = 24 * 60, disabled, label }) {
  return (
    <Select value={String(value)} onValueChange={(v) => onChange(Number(v))} disabled={disabled}>
      <SelectTrigger size="sm" className="w-[96px] rounded-full tabular-nums" aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="max-h-64">
        {TIMES.filter((t) => t >= min && t <= max).map((t) => (
          <SelectItem key={t} value={String(t)} className="tabular-nums">
            {fmtTime(t)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/** Arbeitszeit eines Tages als Balken auf der Achse 06–22 Uhr, Pause ausgespart. */
function DayBar({ d }) {
  return (
    <div className="relative h-2 rounded-full bg-muted">
      {[8, 10, 12, 14, 16, 18, 20].map((h) => (
        <span key={h} className="absolute inset-y-0 w-px bg-background" style={{ left: pct(h * 60) }} />
      ))}
      {d.on && (
        <>
          <span
            className="absolute inset-y-0 rounded-full bg-foreground transition-all duration-500 ease-[cubic-bezier(.2,.8,.2,1)]"
            style={{ left: pct(d.start), width: `calc(${pct(d.end)} - ${pct(d.start)})` }}
          />
          {d.pauseStart != null && (
            <span
              className="absolute inset-y-0 bg-[repeating-linear-gradient(-45deg,var(--background)_0_2px,transparent_2px_4px)] transition-all duration-500"
              style={{ left: pct(d.pauseStart), width: `calc(${pct(d.pauseEnd)} - ${pct(d.pauseStart)})` }}
            />
          )}
        </>
      )}
    </div>
  )
}

export default function HoursView() {
  const { state, setDayHours, copyDayToWeek } = useStore()
  const [sid, setSid] = useState('sabine')
  const stylist = getStylist(sid)
  const week = state.hours[sid]
  const total = week.reduce((s, d) => s + workingMinutes(d), 0)
  const workdays = week.filter((d) => d.on).length

  const set = (wd, patch) => {
    setDayHours(sid, wd, patch)
    toast.success(`${stylist.short}: ${WEEKDAYS_LONG[wd]} gespeichert`, { duration: 1500 })
  }

  const conflicts = useMemo(() => {
    const t = todayKey()
    const end = addDays(t, 28)
    return state.appointments
      .filter((a) => a.stylistId === sid && isActive(a) && a.date >= t && a.date <= end)
      .filter((a) => !withinHours(state.hours[sid][fromKey(a.date).getDay()], a.start, a.duration))
      .sort((a, b) => (a.date + String(a.start).padStart(4, '0')).localeCompare(b.date + String(b.start).padStart(4, '0')))
  }, [state, sid])

  return (
    <div className="space-y-8">
      <PageHeader title="Arbeitszeiten" sub="Änderungen gelten sofort für die freien Zeiten in der Online-Buchung." />

      <StylistChips
        value={sid}
        onChange={setSid}
        withAll={false}
        meta={(s) => hoursLabel(state.hours[s.id].reduce((m, d) => m + workingMinutes(d), 0))}
      />

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-foreground pb-5">
        <div className="flex items-center gap-4">
          <StylistAvatar stylist={stylist} className="size-12" />
          <div>
            <p className="text-lg font-medium">{stylist.name}</p>
            <p className="text-sm text-muted-foreground">{stylist.role}</p>
          </div>
        </div>
        <div className="flex gap-8 text-right">
          <div>
            <p className="text-xs text-muted-foreground">Pro Woche</p>
            <p className="text-xl font-semibold tabular-nums">{hoursLabel(total)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Arbeitstage</p>
            <p className="text-xl font-semibold tabular-nums">{workdays}</p>
          </div>
        </div>
      </div>

      <div>
        <div className="mb-1 hidden grid-cols-[180px_minmax(0,1fr)_150px] gap-6 md:grid">
          <span />
          <div className="relative h-4 text-[11px] text-muted-foreground tabular-nums">
            {[6, 8, 10, 12, 14, 16, 18, 20, 22].map((h) => (
              <span key={h} className="absolute -translate-x-1/2 first:translate-x-0 last:-translate-x-full" style={{ left: pct(h * 60) }}>
                {h}
              </span>
            ))}
          </div>
          <span />
        </div>

        <ul>
          {WEEK_ORDER.map((wd) => {
            const d = week[wd]
            const hasPause = d.pauseStart != null
            return (
              <li key={wd} className="border-b py-4">
                <div className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-3 md:grid-cols-[180px_minmax(0,1fr)_150px]">
                  <label className="flex items-center gap-3">
                    <Switch checked={d.on} onCheckedChange={(on) => set(wd, { on })} aria-label={`${WEEKDAYS_LONG[wd]} arbeitet`} />
                    <span className={cn('font-medium', !d.on && 'text-muted-foreground')}>{WEEKDAYS_LONG[wd]}</span>
                  </label>
                  <div className="col-span-2 row-start-2 md:col-span-1 md:row-start-auto">
                    <DayBar d={d} />
                  </div>
                  <span className={cn('text-right text-sm tabular-nums', !d.on && 'text-muted-foreground')}>
                    {d.on ? `${fmtTime(d.start)}–${fmtTime(d.end)} · ${hoursLabel(workingMinutes(d))}` : 'frei'}
                  </span>
                </div>

                {d.on && (
                  <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-3 md:pl-[204px]">
                    <span className="flex items-center gap-2 text-sm">
                      <span className="text-muted-foreground">Von</span>
                      <TimeSelect label="Beginn" value={d.start} max={d.end - 30} onChange={(v) => set(wd, { start: v })} />
                      <span className="text-muted-foreground">bis</span>
                      <TimeSelect label="Ende" value={d.end} min={d.start + 30} onChange={(v) => set(wd, { end: v })} />
                    </span>
                    <span className="flex items-center gap-2 text-sm">
                      <Switch
                        checked={hasPause}
                        aria-label="Pause"
                        onCheckedChange={(on) => {
                          if (!on) return set(wd, { pauseStart: null, pauseEnd: null })
                          const mid = Math.round((d.start + d.end) / 2 / 30) * 30
                          set(wd, { pauseStart: mid, pauseEnd: mid + 30 })
                        }}
                      />
                      <span className="text-muted-foreground">Pause</span>
                      {hasPause && (
                        <>
                          <TimeSelect label="Pause Beginn" value={d.pauseStart} min={d.start + 30} max={d.pauseEnd - 30} onChange={(v) => set(wd, { pauseStart: v })} />
                          <span className="text-muted-foreground">–</span>
                          <TimeSelect label="Pause Ende" value={d.pauseEnd} min={d.pauseStart + 30} max={d.end - 30} onChange={(v) => set(wd, { pauseEnd: v })} />
                        </>
                      )}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="rounded-full text-muted-foreground md:ml-auto"
                      onClick={() => {
                        copyDayToWeek(sid, wd)
                        toast.success('Auf alle Arbeitstage übertragen')
                      }}
                    >
                      <Copy /> Für alle Arbeitstage
                    </Button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </div>

      {conflicts.length > 0 && (
        <div className="rounded-2xl border p-5 text-sm">
          <p className="flex items-center gap-2 font-medium">
            <TriangleAlert className="size-4 text-amber-600" />
            {conflicts.length} {conflicts.length === 1 ? 'Termin liegt' : 'Termine liegen'} außerhalb der Arbeitszeiten
          </p>
          <p className="mt-1 text-muted-foreground">In den nächsten 4 Wochen. Bitte im Kalender verschieben oder stornieren.</p>
          <ul className="mt-3 divide-y border-t">
            {conflicts.slice(0, 6).map((a) => (
              <li key={a.id} className="flex justify-between gap-4 py-2 tabular-nums">
                <span>{a.customer.name}</span>
                <span className="text-muted-foreground">
                  {fmtShort(a.date)} · {fmtTime(a.start)}
                </span>
              </li>
            ))}
            {conflicts.length > 6 && <li className="py-2 text-muted-foreground">… und {conflicts.length - 6} weitere</li>}
          </ul>
        </div>
      )}
    </div>
  )
}
