import { STYLISTS } from '@/data/mock'
import StylistAvatar from '@/components/StylistAvatar'
import { cn } from '@/lib/utils'

/** Seitenkopf der Verwaltung: große Überschrift, Unterzeile, Aktionen rechts. */
export function PageHeader({ kicker, title, sub, children }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
      <div className="min-w-0">
        {kicker && <p className="mb-2 text-sm text-muted-foreground">{kicker}</p>}
        <h1 className="font-display text-3xl leading-none md:text-5xl">{title}</h1>
        {sub && <p className="mt-3 text-sm text-muted-foreground">{sub}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  )
}

/** Mitarbeitende als einzelne, voneinander abgesetzte Chips. */
export function StylistChips({ value, onChange, withAll = true, meta }) {
  const items = [...(withAll ? [{ id: 'all' }] : []), ...STYLISTS]
  return (
    <div role="radiogroup" className="flex flex-wrap gap-2">
      {items.map((s) => {
        const active = value === s.id
        const all = s.id === 'all'
        return (
          <button
            key={s.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(s.id)}
            className={cn(
              'flex items-center gap-2 rounded-full border py-1 text-sm transition-colors duration-200',
              all ? 'px-4' : 'pr-4 pl-1',
              active ? 'border-foreground bg-foreground text-background' : 'bg-background hover:border-foreground',
            )}
          >
            {!all && <StylistAvatar stylist={s} className="size-6" />}
            <span>{all ? 'Alle' : s.short}</span>
            {meta && !all && <span className={cn('text-xs', active ? 'text-background/60' : 'text-muted-foreground')}>{meta(s)}</span>}
          </button>
        )
      })}
    </div>
  )
}

/** Segment-Umschalter (z. B. Tag / Woche / Monat). */
export function Segmented({ value, onChange, options, className }) {
  return (
    <div role="tablist" className={cn('inline-flex rounded-full border bg-background p-0.5', className)}>
      {options.map(([v, label]) => (
        <button
          key={v}
          type="button"
          role="tab"
          aria-selected={value === v}
          onClick={() => onChange(v)}
          className={cn(
            'rounded-full px-3.5 py-1 text-sm transition-colors duration-200',
            value === v ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

/** Kennzahlen als schlanke Leiste statt großer Karten. */
export function StatStrip({ items }) {
  return (
    <dl className="grid grid-cols-2 overflow-hidden rounded-xl border sm:grid-cols-4">
      {items.map((it, i) => (
        <div
          key={it.label}
          className={cn('min-w-0 px-4 py-3', i % 2 === 1 && 'border-l', i > 1 && 'border-t sm:border-t-0', i === 2 && 'sm:border-l')}
        >
          <dt className="text-xs text-muted-foreground">{it.label}</dt>
          <dd className="mt-0.5 flex items-baseline gap-2">
            <span className="text-lg font-semibold tracking-tight tabular-nums">{it.value}</span>
            {it.sub && <span className="truncate text-xs text-muted-foreground">{it.sub}</span>}
          </dd>
          {it.bar != null && (
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-foreground transition-all duration-500" style={{ width: `${Math.min(it.bar, 100)}%` }} />
            </div>
          )}
        </div>
      ))}
    </dl>
  )
}

const DOTS = { confirmed: 'bg-emerald-500', cancelled: 'bg-red-500', past: 'bg-neutral-400' }
export function StatusDot({ status, label, className }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-xs text-muted-foreground', className)}>
      <span className={cn('size-1.5 rounded-full', DOTS[status])} />
      {label}
    </span>
  )
}
