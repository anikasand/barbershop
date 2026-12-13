import { useEffect, useMemo, useState } from 'react'
import { de } from 'date-fns/locale'
import { CalendarDays } from 'lucide-react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Calendar } from '@/components/ui/calendar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import StylistAvatar from '@/components/StylistAvatar'
import { useStore } from '@/lib/store'
import { SERVICES, STYLISTS, getService, getStylist } from '@/data/mock'
import { fmtDate, fmtDuration, fmtTime, fromKey, toKey } from '@/lib/date'
import { isFree, withinHours } from '@/lib/slots'
import { Field } from '../Booking'
import { cn } from '@/lib/utils'

const TIMES = Array.from({ length: (21 - 7) * 4 + 1 }, (_, i) => 7 * 60 + i * 15)
const empty = { name: '', phone: '', email: '', note: '' }

/**
 * Termin im Salon eintragen (z. B. nach einem Anruf).
 * `preset`: { date, start?, stylistId? } – kommt vom Button oder vom Klick in den Kalender.
 */
export default function NewApptDialog({ preset, onClose, onCreated }) {
  const { state, book } = useStore()
  const open = !!preset
  const [serviceId, setServiceId] = useState(SERVICES[0].id)
  const [stylistId, setStylistId] = useState(STYLISTS[0].id)
  const [date, setDate] = useState(preset?.date)
  const [start, setStart] = useState(10 * 60)
  const [form, setForm] = useState(empty)
  const [errors, setErrors] = useState({})
  const [pickerOpen, setPickerOpen] = useState(false)

  // Beim Öffnen mit den Werten aus dem Kalender vorbelegen
  useEffect(() => {
    if (!preset) return
    const sid = preset.stylistId ?? STYLISTS[0].id
    const svc = SERVICES.find((s) => s.stylists.includes(sid)) ?? SERVICES[0]
    setStylistId(sid)
    setServiceId(svc.id)
    setDate(preset.date)
    setStart(preset.start != null ? Math.min(Math.max(Math.floor(preset.start / 15) * 15, TIMES[0]), TIMES.at(-1)) : 10 * 60)
    setForm(empty)
    setErrors({})
  }, [preset])

  const service = getService(serviceId)
  const offered = STYLISTS.filter((s) => service.stylists.includes(s.id))

  const chooseService = (id) => {
    setServiceId(id)
    const svc = getService(id)
    if (!svc.stylists.includes(stylistId)) setStylistId(svc.stylists[0])
  }

  // Live-Prüfung: frei, belegt oder außerhalb der Arbeitszeit?
  const check = useMemo(() => {
    if (!date) return null
    const wd = fromKey(date).getDay()
    if (!isFree(state.appointments, stylistId, date, start, service.duration)) return { ok: false, text: 'Zeitfenster ist bereits belegt' }
    if (!withinHours(state.hours[stylistId][wd], start, service.duration))
      return { ok: false, text: `Außerhalb der Arbeitszeit von ${getStylist(stylistId).short}` }
    return { ok: true, text: `Frei · ${fmtTime(start)}–${fmtTime(start + service.duration)} Uhr` }
  }, [state, date, stylistId, start, service])

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = (e) => {
    e.preventDefault()
    const err = {}
    if (form.name.trim().length < 2) err.name = 'Bitte Namen angeben.'
    if (form.phone.replace(/[^\d]/g, '').length < 6) err.phone = 'Bitte Telefonnummer angeben.'
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) err.email = 'E-Mail-Adresse prüfen.'
    setErrors(err)
    if (Object.keys(err).length) return
    const res = book({
      serviceId,
      stylistId,
      date,
      start,
      customer: { name: form.name.trim(), phone: form.phone.trim(), email: form.email.trim().toLowerCase() },
      note: form.note.trim(),
      source: 'telefon',
    })
    if (res.error) return toast.error(check && !check.ok ? check.text : res.error)
    toast.success(`${res.appt.customer.name} eingetragen`, {
      description: `${fmtDate(date, { weekday: 'short', day: 'numeric', month: 'short' })}, ${fmtTime(start)} Uhr bei ${getStylist(stylistId).short}`,
    })
    onCreated?.(res.appt)
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-display text-3xl font-medium">Termin hinzufügen</DialogTitle>
          <DialogDescription>Für Anrufe oder Kund:innen vor Ort. Die Zeit wird sofort aus der Online-Buchung genommen.</DialogDescription>
        </DialogHeader>

        {date && (
          <form id="new-appt" onSubmit={submit} noValidate className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="n-service" label="Leistung" className="sm:col-span-2">
                <Select value={serviceId} onValueChange={chooseService}>
                  <SelectTrigger id="n-service" className="h-10 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SERVICES.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name} <span className="text-muted-foreground">· {fmtDuration(s.duration)}</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <div className="grid gap-2 sm:col-span-2">
                <span className="text-sm font-medium">Bei</span>
                <div role="radiogroup" className="flex flex-wrap gap-2">
                  {offered.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      role="radio"
                      aria-checked={stylistId === s.id}
                      onClick={() => setStylistId(s.id)}
                      className={cn(
                        'flex items-center gap-2 rounded-full border py-1 pr-3.5 pl-1 text-sm transition-colors',
                        stylistId === s.id ? 'border-foreground bg-foreground text-background' : 'hover:border-foreground',
                      )}
                    >
                      <StylistAvatar stylist={s} className="size-6" /> {s.short}
                    </button>
                  ))}
                </div>
              </div>

              <Field id="n-date" label="Datum">
                <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
                  <PopoverTrigger asChild>
                    <Button id="n-date" type="button" variant="outline" className="h-10 justify-start font-normal">
                      <CalendarDays className="text-muted-foreground" />
                      {fmtDate(date, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent align="start" className="w-auto p-3">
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
              </Field>

              <Field id="n-time" label="Uhrzeit">
                <Select value={String(start)} onValueChange={(v) => setStart(Number(v))}>
                  <SelectTrigger id="n-time" className="h-10 w-full tabular-nums">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="max-h-64">
                    {TIMES.map((t) => (
                      <SelectItem key={t} value={String(t)} className="tabular-nums">
                        {fmtTime(t)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              {check && (
                <p className="flex items-center gap-2 text-sm sm:col-span-2">
                  <span className={cn('size-1.5 rounded-full', check.ok ? 'bg-emerald-500' : 'bg-amber-500')} />
                  <span className={check.ok ? 'text-muted-foreground' : ''}>{check.text}</span>
                </p>
              )}
            </div>

            <div className="grid gap-4 border-t pt-6 sm:grid-cols-2">
              <Field id="n-name" label="Name" error={errors.name} className="sm:col-span-2">
                <Input id="n-name" autoComplete="off" value={form.name} onChange={set('name')} aria-invalid={!!errors.name} className="h-10" />
              </Field>
              <Field id="n-phone" label="Telefon" error={errors.phone}>
                <Input id="n-phone" type="tel" value={form.phone} onChange={set('phone')} aria-invalid={!!errors.phone} className="h-10" />
              </Field>
              <Field id="n-email" label="E-Mail" hint="optional" error={errors.email}>
                <Input id="n-email" type="email" value={form.email} onChange={set('email')} aria-invalid={!!errors.email} className="h-10" />
              </Field>
              <Field id="n-note" label="Notiz" hint="optional" className="sm:col-span-2">
                <Textarea id="n-note" rows={2} value={form.note} onChange={set('note')} placeholder="z. B. Wünsche, Haarlänge" />
              </Field>
            </div>
          </form>
        )}

        <DialogFooter className="gap-2">
          <Button variant="ghost" className="rounded-full" onClick={onClose}>
            Abbrechen
          </Button>
          <Button type="submit" form="new-appt" className="rounded-full" disabled={!check?.ok}>
            Hinzufügen
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
