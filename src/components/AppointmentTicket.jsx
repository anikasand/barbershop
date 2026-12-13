import { useState } from 'react'
import { Check, Copy, MapPin } from 'lucide-react'
import { toast } from 'sonner'
import { getService, getStylist, SALON } from '@/data/mock'
import { fmtDate, fmtDuration, fmtTime, fromKey, isPast, todayKey } from '@/lib/date'
import StylistAvatar from './StylistAvatar'
import { cn } from '@/lib/utils'

function relative(date) {
  const days = Math.round((fromKey(date) - fromKey(todayKey())) / 864e5)
  if (days === 0) return 'heute'
  if (days === 1) return 'morgen'
  if (days > 1) return `in ${days} Tagen`
  if (days === -1) return 'gestern'
  return `vor ${-days} Tagen`
}

const STATUS = {
  confirmed: ['Bestätigt', 'bg-emerald-500'],
  cancelled: ['Abgesagt', 'bg-red-500'],
  past: ['Vergangen', 'bg-neutral-400'],
}

function CopyCode({ code }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      toast.success('Buchungscode kopiert')
      setTimeout(() => setCopied(false), 1600)
    } catch {
      toast.error('Kopieren nicht möglich')
    }
  }
  return (
    <button
      type="button"
      onClick={copy}
      className="flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors hover:border-foreground"
    >
      {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      {copied ? 'Kopiert' : 'Kopieren'}
    </button>
  )
}

/** Termin als kompakte Karte: Datum, Leistung, Friseur:in, Buchungscode. Aktionen kommen als children. */
export default function AppointmentTicket({ appt, children, className }) {
  const service = getService(appt.serviceId)
  const stylist = getStylist(appt.stylistId)
  const duration = appt.duration ?? service.duration
  const status = appt.status === 'cancelled' ? 'cancelled' : isPast(appt.date, appt.start) ? 'past' : 'confirmed'
  const [label, dot] = STATUS[status]
  const d = fromKey(appt.date)

  return (
    <div className={cn('overflow-hidden rounded-2xl border bg-card', className)}>
      <div className="flex gap-5 p-5 sm:p-6">
        <div
          className={cn(
            'flex w-16 shrink-0 flex-col items-center justify-center self-start rounded-xl py-2.5 leading-none',
            status === 'confirmed' ? 'bg-foreground text-background' : 'bg-muted text-muted-foreground',
          )}
        >
          <span className="text-xs">{d.toLocaleDateString('de-DE', { weekday: 'short' }).replace('.', '')}</span>
          <span className="my-1 text-2xl font-semibold tabular-nums">{d.getDate()}</span>
          <span className="text-xs">{d.toLocaleDateString('de-DE', { month: 'short' }).replace('.', '')}</span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              {fmtDate(appt.date, { weekday: 'long', day: 'numeric', month: 'long' })} · {relative(appt.date)}
            </p>
            <span className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
              <span className={cn('size-1.5 rounded-full', dot)} />
              {label}
            </span>
          </div>
          <p className={cn('mt-1 text-lg leading-snug font-medium', status === 'cancelled' && 'line-through decoration-1')}>{service.name}</p>
          <p className="text-sm text-muted-foreground tabular-nums">
            {fmtTime(appt.start)} – {fmtTime(appt.start + duration)} Uhr · {fmtDuration(duration)}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            <span className="flex items-center gap-2">
              <StylistAvatar stylist={stylist} className="size-6" /> {stylist.name}
            </span>
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <MapPin className="size-3.5" /> {SALON.street}
            </span>
          </div>
        </div>
      </div>

      <div className="mx-5 border-t border-dashed sm:mx-6" />

      <div className="flex items-center justify-between gap-4 px-5 py-4 sm:px-6">
        <div>
          <p className="text-xs text-muted-foreground">Buchungscode</p>
          <p className="font-mono text-xl font-medium tracking-[0.2em]">{appt.code}</p>
        </div>
        <CopyCode code={appt.code} />
      </div>

      {children && <div className="flex flex-wrap gap-2 border-t bg-muted/40 px-5 py-4 sm:px-6">{children}</div>}
    </div>
  )
}
