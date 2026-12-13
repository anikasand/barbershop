import { useEffect, useMemo, useState } from 'react'
import { de } from 'date-fns/locale'
import { Calendar } from '@/components/ui/calendar'
import { useStore } from '@/lib/store'
import { availableSlots } from '@/lib/slots'
import { addDays, fmtTime, fromKey, toKey, todayKey, fmtDate } from '@/lib/date'
import { cn } from '@/lib/utils'

const HORIZON = 60
const PARTS = [
  ['Vormittag', 0, 12 * 60],
  ['Nachmittag', 12 * 60, 17 * 60],
  ['Abend', 17 * 60, 24 * 60],
]

/**
 * Kalender + freie Uhrzeiten, nach Tageszeit gruppiert.
 * value: { date, time, stylists } | null
 */
export default function SlotChooser({ serviceId, stylistId, excludeId, value, onChange, className }) {
  const { state } = useStore()
  const today = todayKey()

  const counts = useMemo(() => {
    const m = new Map()
    for (let i = 0; i < HORIZON; i++) {
      const d = addDays(today, i)
      m.set(d, availableSlots(state, { date: d, stylistId, serviceId, excludeId }).length)
    }
    return m
  }, [state, stylistId, serviceId, excludeId, today])

  const firstFree = useMemo(() => [...counts.entries()].find(([, c]) => c > 0)?.[0] ?? today, [counts, today])
  const [date, setDate] = useState(value?.date ?? firstFree)
  const [month, setMonth] = useState(fromKey(value?.date ?? firstFree))

  useEffect(() => {
    if (!counts.get(date)) {
      setDate(firstFree)
      setMonth(fromKey(firstFree))
    }
  }, [counts]) // eslint-disable-line react-hooks/exhaustive-deps

  const slots = useMemo(
    () => availableSlots(state, { date, stylistId, serviceId, excludeId }),
    [state, date, stylistId, serviceId, excludeId],
  )

  return (
    <div className={cn('grid gap-8 md:grid-cols-[auto_minmax(0,1fr)] lg:gap-10', className)}>
      <Calendar
        mode="single"
        locale={de}
        weekStartsOn={1}
        month={month}
        onMonthChange={setMonth}
        selected={fromKey(date)}
        onSelect={(d) => d && setDate(toKey(d))}
        startMonth={fromKey(today)}
        endMonth={fromKey(addDays(today, HORIZON))}
        disabled={(d) => !counts.get(toKey(d))}
        modifiers={{ available: (d) => (counts.get(toKey(d)) ?? 0) > 0 }}
        modifiersClassNames={{
          available:
            '[&>button]:relative [&>button]:font-semibold [&>button]:after:absolute [&>button]:after:bottom-1.5 [&>button]:after:left-1/2 [&>button]:after:size-1 [&>button]:after:-translate-x-1/2 [&>button]:after:rounded-full [&>button]:after:bg-foreground/60 [&>button[data-selected-single=true]]:after:bg-background',
        }}
        className="mx-auto rounded-lg p-0 [--cell-size:--spacing(10)] md:mx-0"
      />

      <div className="min-w-0">
        <div className="mb-4 flex items-baseline justify-between gap-2 border-b pb-3">
          <p className="font-medium">{fmtDate(date, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <span className="text-xs text-muted-foreground">
            {slots.length} {slots.length === 1 ? 'freie Zeit' : 'freie Zeiten'}
          </span>
        </div>

        {slots.length === 0 ? (
          <p className="text-sm text-muted-foreground">Keine freien Zeiten an diesem Tag.</p>
        ) : (
          <div key={`${date}-${stylistId}`} className="space-y-5 animate-in fade-in slide-in-from-bottom-1 duration-300">
            {PARTS.map(([label, from, to]) => {
              const list = slots.filter((s) => s.time >= from && s.time < to)
              if (!list.length) return null
              return (
                <div key={label}>
                  <p className="mb-2 text-xs text-muted-foreground">{label}</p>
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-5 lg:grid-cols-4 xl:grid-cols-5">
                    {list.map((s) => {
                      const active = value?.date === date && value?.time === s.time
                      return (
                        <button
                          key={s.time}
                          type="button"
                          aria-pressed={active}
                          onClick={() => onChange({ date, time: s.time, stylists: s.stylists })}
                          className={cn(
                            'h-10 rounded-md border text-sm font-medium tabular-nums transition-all duration-200 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                            active ? 'border-foreground bg-foreground text-background' : 'bg-background hover:border-foreground',
                          )}
                        >
                          {fmtTime(s.time)}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
