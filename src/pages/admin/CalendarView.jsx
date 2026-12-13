import { useEffect, useState } from 'react'
import { de } from 'date-fns/locale'
import { CalendarDays, ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import ApptSheet from './ApptSheet'
import NewApptDialog from './NewApptDialog'
import DayGrid from './DayGrid'
import WeekGrid from './WeekGrid'
import MonthGrid from './MonthGrid'
import { PageHeader, Segmented, StatStrip, StylistChips } from './ui'
import { addMonths, monthDays, weekDays } from './calendarUtils'
import { STYLISTS, getService, getStylist } from '@/data/mock'
import { addDays, fmtDate, fmtFull, fmtTime, fromKey, nowMinutes, relDay, toKey, todayKey, fmtEuro, WEEKDAYS_SHORT } from '@/lib/date'
import { isActive, workingMinutes } from '@/lib/slots'
import { cn } from '@/lib/utils'

const VIEWS = [
  ['day', 'Tag'],
  ['week', 'Woche'],
  ['month', 'Monat'],
]

export default function CalendarView() {
  const { state } = useStore()
  const [view, setView] = useState('day')
  const [date, setDate] = useState(todayKey())
  const [filter, setFilter] = useState('all')
  const [showCancelled, setShowCancelled] = useState(false)
  const [selected, setSelected] = useState(null)
  const [now, setNow] = useState(nowMinutes())
  const [pickerOpen, setPickerOpen] = useState(false)
  const [creating, setCreating] = useState(null) // { date, start?, stylistId? }

  useEffect(() => {
    const t = setInterval(() => setNow(nowMinutes()), 60_000)
    return () => clearInterval(t)
  }, [])

  const today = todayKey()
  const cols = filter === 'all' ? STYLISTS : STYLISTS.filter((s) => s.id === filter)
  const colIds = cols.map((c) => c.id)
  const week = weekDays(date)
  const range = view === 'day' ? [date] : view === 'week' ? week : monthDays(date).filter((k) => k.slice(0, 7) === date.slice(0, 7))
  const inRange = new Set(range)
  const visible = view === 'month' ? monthDays(date) : range

  const rangeAppts = state.appointments.filter((a) => inRange.has(a.date) && colIds.includes(a.stylistId))
  const shownAppts = state.appointments.filter(
    (a) => visible.includes(a.date) && colIds.includes(a.stylistId) && (showCancelled || isActive(a)),
  )
  const active = rangeAppts.filter(isActive)
  const cancelledCount = rangeAppts.length - active.length

  // Kennzahlen für den sichtbaren Zeitraum
  const revenue = active.reduce((s, a) => s + getService(a.serviceId).price, 0)
  const capacity = range.reduce((sum, k) => {
    const wd = fromKey(k).getDay()
    return sum + cols.reduce((s, c) => s + workingMinutes(state.hours[c.id][wd]), 0)
  }, 0)
  const booked = active.reduce((s, a) => s + a.duration, 0)
  const util = capacity ? Math.round((booked / capacity) * 100) : 0
  const isToday = date === today
  const next = [...active].sort((a, b) => a.start - b.start).find((a) => !isToday || a.start >= now)

  const step = (dir) => {
    if (view === 'day') setDate(addDays(date, dir))
    else if (view === 'week') setDate(addDays(date, dir * 7))
    else setDate(addMonths(date, dir))
  }

  const openDay = (k) => {
    setDate(k)
    setView('day')
  }

  const title =
    view === 'day'
      ? fmtFull(date)
      : view === 'week'
        ? week[0].slice(5, 7) === week[6].slice(5, 7)
          ? `${fromKey(week[0]).getDate()}.–${fmtDate(week[6], { day: 'numeric', month: 'long', year: 'numeric' })}`
          : `${fmtDate(week[0], { day: 'numeric', month: 'short' })} – ${fmtDate(week[6], { day: 'numeric', month: 'short', year: 'numeric' })}`
        : fmtDate(date, { month: 'long', year: 'numeric' })
  const kicker = view === 'day' ? relDay(date) || 'Tagesansicht' : view === 'week' ? 'Wochenansicht' : 'Monatsansicht'
  const containsToday = view === 'day' ? isToday : visible.includes(today) && (view !== 'month' || today.slice(0, 7) === date.slice(0, 7))

  return (
    <div className="space-y-8">
      <PageHeader kicker={kicker} title={title}>
        <Segmented value={view} onChange={setView} options={VIEWS} />
        <div className="flex items-center gap-1 rounded-full border p-0.5">
          <Button variant="ghost" size="icon" className="size-8 rounded-full" onClick={() => step(-1)} aria-label="Zurück">
            <ChevronLeft />
          </Button>
          <Button variant="ghost" size="sm" className="h-8 rounded-full px-3" onClick={() => setDate(today)} disabled={containsToday}>
            Heute
          </Button>
          <Button variant="ghost" size="icon" className="size-8 rounded-full" onClick={() => step(1)} aria-label="Weiter">
            <ChevronRight />
          </Button>
        </div>
        <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
          <PopoverTrigger asChild>
            <Button variant="outline" size="icon" className="size-9 rounded-full" aria-label="Datum wählen">
              <CalendarDays />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-auto p-3">
            <Calendar
              mode="single"
              locale={de}
              weekStartsOn={1}
              selected={fromKey(date)}
              defaultMonth={fromKey(date)}
              onSelect={(d) => {
                if (!d) return
                setDate(toKey(d))
                setPickerOpen(false)
              }}
              className="p-0 [--cell-size:--spacing(9)]"
            />
          </PopoverContent>
        </Popover>
        <Button
          className="h-9 rounded-full"
          onClick={() => setCreating({ date, stylistId: filter !== 'all' ? filter : undefined })}
        >
          <Plus /> Termin hinzufügen
        </Button>
      </PageHeader>

      {view === 'day' && <DayStrip days={week} date={date} onPick={setDate} appts={state.appointments} colIds={colIds} />}

      <StatStrip
        items={[
          { label: 'Termine', value: active.length },
          { label: 'Umsatz (geplant)', value: fmtEuro(revenue) },
          { label: 'Auslastung', value: `${util} %`, bar: util },
          view === 'day'
            ? {
                label: isToday ? 'Als Nächstes' : 'Erster Termin',
                value: next ? fmtTime(next.start) : '–',
                sub: next ? `${next.customer.name.split(' ')[0]} · ${getStylist(next.stylistId).short}` : undefined,
              }
            : { label: 'Storniert', value: cancelledCount },
        ]}
      />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <StylistChips value={filter} onChange={setFilter} />
        <div className="flex items-center gap-2">
          <Switch id="cancelled" checked={showCancelled} onCheckedChange={setShowCancelled} />
          <Label htmlFor="cancelled" className="font-normal text-muted-foreground">
            Stornierte anzeigen
          </Label>
        </div>
      </div>

      <div key={view} className="animate-in fade-in slide-in-from-bottom-1 duration-300">
        {view === 'day' && <DayGrid date={date} cols={cols} appts={shownAppts} now={now} onSelect={setSelected} onCreate={setCreating} />}
        {view === 'week' && <WeekGrid days={week} cols={cols} appts={shownAppts} now={now} onSelect={setSelected} onOpenDay={openDay} onCreate={setCreating} />}
        {view === 'month' && <MonthGrid days={visible} anchor={date} cols={cols} appts={shownAppts} onOpenDay={openDay} />}
      </div>

      <p className="text-xs text-muted-foreground">
        {view === 'day'
          ? 'Klick auf eine freie Stelle legt einen Termin an. Termine lassen sich per Drag & Drop verschieben, auch zwischen Mitarbeitenden.'
          : view === 'week'
            ? 'Klick auf eine freie Stelle legt einen Termin an, ein Klick auf den Tageskopf öffnet die Tagesansicht.'
            : 'Ein Klick auf einen Tag öffnet die Tagesansicht.'}
      </p>

      <ApptSheet apptId={selected} onClose={() => setSelected(null)} />
      <NewApptDialog preset={creating} onClose={() => setCreating(null)} />
    </div>
  )
}

/** Moderne Tagesauswahl: die aktuelle Woche als Leiste, mit Anzahl der Termine pro Tag. */
function DayStrip({ days, date, onPick, appts, colIds }) {
  const today = todayKey()
  return (
    <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
      {days.map((k) => {
        const d = fromKey(k)
        const count = appts.filter((a) => a.date === k && isActive(a) && colIds.includes(a.stylistId)).length
        const active = k === date
        return (
          <button
            key={k}
            type="button"
            onClick={() => onPick(k)}
            aria-pressed={active}
            className={cn(
              'flex flex-col items-center gap-1 rounded-xl border px-1 py-2 transition-colors duration-200',
              active ? 'border-foreground bg-foreground text-background' : 'hover:border-foreground',
            )}
          >
            <span className={cn('text-xs', active ? 'text-background/70' : k === today ? 'font-medium text-foreground' : 'text-muted-foreground')}>
              {k === today ? 'Heute' : WEEKDAYS_SHORT[d.getDay()]}
            </span>
            <span className="text-lg leading-none font-semibold tabular-nums">{d.getDate()}</span>
            <span className="flex h-1.5 items-center gap-0.5">
              {Array.from({ length: Math.min(count, 5) }, (_, i) => (
                <span key={i} className={cn('size-1 rounded-full', active ? 'bg-background/70' : 'bg-foreground/60')} />
              ))}
              {count === 0 && <span className={cn('h-px w-2', active ? 'bg-background/40' : 'bg-border')} />}
            </span>
          </button>
        )
      })}
    </div>
  )
}
