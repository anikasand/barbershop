import { useEffect, useMemo, useState } from 'react'
import { de } from 'date-fns/locale'
import { Calendar } from '@/components/ui/calendar'
import { Button } from '@/components/ui/button'
import { useStore } from '@/lib/store'
import { availableSlots } from '@/lib/slots'
import { addDays, fmtTime, fromKey, toKey, todayKey, fmtDate } from '@/lib/date'
import { getStylist } from '@/data/mock'
import { AvatarStack } from './StylistAvatar'
import { cn } from '@/lib/utils'

const HORIZON = 60

/**
 * Kalender + freie Uhrzeiten (Layout wie bei gängigen Buchungstools).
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
    <div className={cn('grid gap-8 md:grid-cols-[auto_minmax(0,220px)] md:justify-start lg:gap-12', className)}>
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
        modifiersClassNames={{ available: '[&>button]:font-semibold [&>button]:bg-muted/70' }}
        className="mx-auto rounded-lg p-0 [--cell-size:--spacing(10)] md:mx-0"
      />
      <div className="flex min-w-0 flex-col">
        <div className="mb-3 flex items-baseline justify-between gap-2">
          <p className="text-sm font-medium">{fmtDate(date, { weekday: 'short', day: 'numeric', month: 'long' })}</p>
          <span className="text-xs text-muted-foreground">{slots.length} frei</span>
        </div>
        {slots.length === 0 ? (
          <p className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">Keine freien Zeiten an diesem Tag.</p>
        ) : (
          <div className="grid max-h-[340px] grid-cols-3 gap-2 overflow-y-auto pr-1 md:grid-cols-1">
            {slots.map((s) => {
              const active = value?.date === date && value?.time === s.time
              return (
                <Button
                  key={s.time}
                  type="button"
                  variant={active ? 'default' : 'outline'}
                  className="justify-between tabular-nums"
                  onClick={() => onChange({ date, time: s.time, stylists: s.stylists })}
                >
                  {fmtTime(s.time)}
                  {stylistId === 'any' && (
                    <AvatarStack stylists={s.stylists.map(getStylist)} size="size-5" className="hidden md:flex" />
                  )}
                </Button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
