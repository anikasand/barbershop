import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { TriangleAlert } from 'lucide-react'
import { useStore } from '@/lib/store'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import StylistAvatar from '@/components/StylistAvatar'
import { STYLISTS, getStylist } from '@/data/mock'
import { WEEK_ORDER, WEEKDAYS_LONG, fmtTime, fromKey, todayKey, addDays, fmtShort } from '@/lib/date'
import { isActive, withinHours, workingMinutes } from '@/lib/slots'
import { cn } from '@/lib/utils'

const TIMES = Array.from({ length: (22 - 6) * 2 + 1 }, (_, i) => 6 * 60 + i * 30)
const hoursLabel = (min) => `${(min / 60).toLocaleString('de-DE')} Std.`

function TimeSelect({ value, onChange, min = 0, max = 24 * 60, disabled }) {
  return (
    <Select value={String(value)} onValueChange={(v) => onChange(Number(v))} disabled={disabled}>
      <SelectTrigger size="sm" className="w-[88px] tabular-nums">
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

export default function HoursView() {
  const { state, setDayHours, copyDayToWeek } = useStore()
  const [sid, setSid] = useState('sabine')
  const stylist = getStylist(sid)
  const week = state.hours[sid]
  const total = week.reduce((s, d) => s + workingMinutes(d), 0)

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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Arbeitszeiten</h1>
        <p className="mt-1 text-sm text-muted-foreground">Änderungen gelten sofort für die freien Zeiten in der Online-Buchung.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
        <div className="grid content-start gap-1" role="tablist">
          {STYLISTS.map((s) => {
            const mins = state.hours[s.id].reduce((m, d) => m + workingMinutes(d), 0)
            return (
              <button
                key={s.id}
                role="tab"
                aria-selected={sid === s.id}
                onClick={() => setSid(s.id)}
                className={cn(
                  'flex items-center gap-3 rounded-lg border px-3 py-2 text-left text-sm transition-colors',
                  sid === s.id ? 'border-border bg-card shadow-xs' : 'border-transparent text-muted-foreground hover:bg-muted',
                )}
              >
                <StylistAvatar stylist={s} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-foreground">{s.name}</span>
                  <span className="block text-xs">{hoursLabel(mins)} / Woche</span>
                </span>
              </button>
            )
          })}
        </div>

        <div className="min-w-0 space-y-4">
          <div className="overflow-hidden rounded-xl border bg-card">
            <div className="flex items-center justify-between gap-4 border-b px-5 py-4">
              <div className="flex items-center gap-3">
                <StylistAvatar stylist={stylist} className="size-10" />
                <div>
                  <p className="font-medium">{stylist.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {stylist.role} · {hoursLabel(total)} pro Woche
                  </p>
                </div>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
                  <tr>
                    <th className="px-5 py-2.5 font-medium">Tag</th>
                    <th className="px-3 py-2.5 font-medium">Arbeitet</th>
                    <th className="px-3 py-2.5 font-medium">Von – bis</th>
                    <th className="px-3 py-2.5 font-medium">Pause</th>
                    <th className="px-5 py-2.5" />
                  </tr>
                </thead>
                <tbody>
                  {WEEK_ORDER.map((wd) => {
                    const d = week[wd]
                    const hasPause = d.pauseStart != null
                    return (
                      <tr key={wd} className="border-t">
                        <td className={cn('px-5 py-3 font-medium', !d.on && 'text-muted-foreground')}>{WEEKDAYS_LONG[wd]}</td>
                        <td className="px-3 py-3">
                          <Switch checked={d.on} onCheckedChange={(on) => set(wd, { on })} aria-label={`${WEEKDAYS_LONG[wd]} arbeitet`} />
                        </td>
                        <td className="px-3 py-3">
                          {d.on ? (
                            <div className="flex items-center gap-2">
                              <TimeSelect value={d.start} max={d.end - 30} onChange={(v) => set(wd, { start: v })} />
                              <span className="text-muted-foreground">–</span>
                              <TimeSelect value={d.end} min={d.start + 30} onChange={(v) => set(wd, { end: v })} />
                            </div>
                          ) : (
                            <span className="text-muted-foreground">frei</span>
                          )}
                        </td>
                        <td className="px-3 py-3">
                          {d.on && (
                            <div className="flex items-center gap-2">
                              <Switch
                                checked={hasPause}
                                aria-label="Pause"
                                onCheckedChange={(on) => {
                                  if (!on) return set(wd, { pauseStart: null, pauseEnd: null })
                                  const mid = Math.round((d.start + d.end) / 2 / 30) * 30
                                  set(wd, { pauseStart: mid, pauseEnd: mid + 30 })
                                }}
                              />
                              {hasPause && (
                                <>
                                  <TimeSelect value={d.pauseStart} min={d.start + 30} max={d.pauseEnd - 30} onChange={(v) => set(wd, { pauseStart: v })} />
                                  <span className="text-muted-foreground">–</span>
                                  <TimeSelect value={d.pauseEnd} min={d.pauseStart + 30} max={d.end - 30} onChange={(v) => set(wd, { pauseEnd: v })} />
                                </>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="px-5 py-3 text-right">
                          {d.on && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-muted-foreground"
                              onClick={() => {
                                copyDayToWeek(sid, wd)
                                toast.success('Auf alle Arbeitstage übertragen')
                              }}
                            >
                              Für alle Tage
                            </Button>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {conflicts.length > 0 && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
              <p className="flex items-center gap-2 font-medium">
                <TriangleAlert className="size-4" />
                {conflicts.length} {conflicts.length === 1 ? 'Termin liegt' : 'Termine liegen'} außerhalb der Arbeitszeiten
              </p>
              <p className="mt-1 text-amber-900/80">In den nächsten 4 Wochen. Bitte im Kalender verschieben oder stornieren.</p>
              <ul className="mt-3 space-y-1">
                {conflicts.slice(0, 6).map((a) => (
                  <li key={a.id} className="tabular-nums">
                    {fmtShort(a.date)} · {fmtTime(a.start)} · {a.customer.name}
                  </li>
                ))}
                {conflicts.length > 6 && <li>… und {conflicts.length - 6} weitere</li>}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
