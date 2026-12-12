import { useLayoutEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, CalendarDays, CheckCircle2, ChevronRight, Clock, MapPin, Scissors } from 'lucide-react'
import { toast } from 'sonner'
import { gsap } from '@/lib/gsap'
import { SERVICES, STYLISTS, getService, getStylist, SALON } from '@/data/mock'
import { useStore, downloadIcs } from '@/lib/store'
import { fmtDuration, fmtFull, fmtTime } from '@/lib/date'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Separator } from '@/components/ui/separator'
import SiteHeader from '@/components/SiteHeader'
import SlotChooser from '@/components/SlotChooser'
import StylistAvatar, { AvatarStack } from '@/components/StylistAvatar'
import { cn } from '@/lib/utils'

const CATS = [...new Set(SERVICES.map((s) => s.category))]

export default function Booking() {
  const [params] = useSearchParams()
  const { book } = useStore()

  const pre = getService(params.get('leistung'))
  const preStylist = getStylist(params.get('friseur'))

  const [serviceId, setServiceId] = useState(pre?.id ?? null)
  const [stylistId, setStylistId] = useState(preStylist?.id ?? 'any')
  const [slot, setSlot] = useState(null)
  const [step, setStep] = useState(pre ? 'time' : 'service') // service | time | details | done
  const [done, setDone] = useState(null)
  const panel = useRef(null)

  useLayoutEffect(() => {
    if (!panel.current) return
    gsap.fromTo(panel.current, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.45, ease: 'power2.out' })
  }, [step])

  const service = getService(serviceId)
  const stylist = getStylist(stylistId)

  const chooseService = (id) => {
    const svc = getService(id)
    setServiceId(id)
    if (stylistId !== 'any' && !svc.stylists.includes(stylistId)) setStylistId('any')
    setSlot(null)
    setStep('time')
    window.scrollTo({ top: 0 })
  }

  const submit = (customer, note) => {
    const res = book({ serviceId, stylistId, date: slot.date, start: slot.time, customer, note })
    if (res.error) {
      toast.error(res.error)
      setSlot(null)
      setStep('time')
      return
    }
    setDone(res.appt)
    setStep('done')
    window.scrollTo({ top: 0 })
  }

  return (
    <div className="min-h-screen bg-muted/40">
      <SiteHeader />
      <main className="container-page py-8 pb-28 md:py-12">
        {step === 'service' && (
          <div ref={panel} className="mx-auto max-w-3xl">
            <h1 className="text-3xl font-semibold tracking-tight">Termin buchen</h1>
            <p className="mt-2 text-muted-foreground">Wähle zuerst eine Leistung. Danach siehst du alle freien Zeiten.</p>
            {preStylist && (
              <div className="mt-6 flex items-center gap-3 rounded-lg border bg-card p-3 text-sm">
                <StylistAvatar stylist={preStylist} className="size-9" />
                <span>
                  Termin bei <strong className="font-medium">{preStylist.name}</strong>. Es werden nur Leistungen angezeigt, die{' '}
                  {preStylist.short} anbietet.
                </span>
              </div>
            )}
            <div className="mt-8 space-y-8">
              {CATS.map((cat) => {
                const list = SERVICES.filter((s) => s.category === cat && (!preStylist || s.stylists.includes(preStylist.id)))
                if (!list.length) return null
                return (
                  <div key={cat}>
                    <h2 className="mb-2 text-sm font-medium text-muted-foreground">{cat}</h2>
                    <div className="overflow-hidden rounded-xl border bg-card">
                      {list.map((s, i) => (
                        <button
                          key={s.id}
                          onClick={() => chooseService(s.id)}
                          className={cn(
                            'flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:outline-none',
                            i > 0 && 'border-t',
                          )}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="font-medium">{s.name}</p>
                            <p className="text-sm text-muted-foreground">{s.desc}</p>
                          </div>
                          <span className="hidden text-sm text-muted-foreground sm:block">{fmtDuration(s.duration)}</span>
                          <span className="w-16 text-right font-medium tabular-nums">{s.price} €</span>
                          <ChevronRight className="size-4 text-muted-foreground" />
                        </button>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {(step === 'time' || step === 'details') && service && (
          <div className="mx-auto max-w-5xl overflow-hidden rounded-xl border bg-card shadow-sm">
            <div className="grid lg:grid-cols-[300px_minmax(0,1fr)]">
              {/* Zusammenfassung */}
              <aside className="border-b p-6 lg:border-r lg:border-b-0">
                <Button
                  variant="ghost"
                  size="sm"
                  className="-ml-2 mb-4 text-muted-foreground"
                  onClick={() => (step === 'details' ? setStep('time') : setStep('service'))}
                >
                  <ArrowLeft /> {step === 'details' ? 'Andere Zeit' : 'Andere Leistung'}
                </Button>
                <p className="text-sm text-muted-foreground">{SALON.fullName}</p>
                <h1 className="mt-1 text-xl font-semibold tracking-tight">{service.name}</h1>
                <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
                  <li className="flex items-center gap-2.5">
                    <Clock className="size-4" /> {fmtDuration(service.duration)}
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Scissors className="size-4" /> ab {service.price} €
                  </li>
                  <li className="flex items-center gap-2.5">
                    <MapPin className="size-4" /> {SALON.street}, {SALON.city}
                  </li>
                  {slot && step === 'details' && (
                    <li className="flex items-start gap-2.5 font-medium text-foreground">
                      <CalendarDays className="mt-0.5 size-4" />
                      <span>
                        {fmtFull(slot.date)}
                        <br />
                        {fmtTime(slot.time)} – {fmtTime(slot.time + service.duration)} Uhr
                      </span>
                    </li>
                  )}
                </ul>

                <Separator className="my-6" />

                <p className="mb-3 text-sm font-medium">Friseur:in</p>
                <div className="space-y-1" role="radiogroup">
                  <PersonOption
                    active={stylistId === 'any'}
                    disabled={step === 'details'}
                    onClick={() => (setStylistId('any'), setSlot(null))}
                    avatar={<AvatarStack stylists={service.stylists.slice(0, 3).map(getStylist)} size="size-7" />}
                    title="Egal"
                    sub="Erste:r freie:r im Team"
                  />
                  {service.stylists.map((id) => {
                    const p = getStylist(id)
                    return (
                      <PersonOption
                        key={id}
                        active={stylistId === id}
                        disabled={step === 'details' && stylistId !== id}
                        onClick={() => (setStylistId(id), setSlot(null))}
                        avatar={<StylistAvatar stylist={p} className="size-7" />}
                        title={p.name}
                        sub={p.role}
                      />
                    )
                  })}
                </div>
                {STYLISTS.length > service.stylists.length && (
                  <p className="mt-3 text-xs text-muted-foreground">
                    Nicht alle im Team bieten „{service.name}“ an.
                  </p>
                )}
              </aside>

              {/* Kalender / Formular */}
              <div ref={panel} className="min-w-0 p-6" key={step}>
                {step === 'time' ? (
                  <>
                    <h2 className="mb-1 font-semibold">Datum & Uhrzeit</h2>
                    <p className="mb-6 text-sm text-muted-foreground">
                      {stylistId === 'any'
                        ? 'Freie Zeiten im ganzen Team. Die Fotos zeigen, wer zu der Uhrzeit frei ist.'
                        : `Freie Zeiten bei ${stylist.name}.`}
                    </p>
                    <SlotChooser
                      serviceId={serviceId}
                      stylistId={stylistId}
                      value={slot}
                      onChange={(s) => {
                        setSlot(s)
                        setStep('details')
                      }}
                    />
                  </>
                ) : (
                  <DetailsForm slot={slot} stylistId={stylistId} onSubmit={submit} />
                )}
              </div>
            </div>
          </div>
        )}

        {step === 'done' && done && <Confirmation appt={done} panelRef={panel} />}
      </main>
    </div>
  )
}

function PersonOption({ active, disabled, onClick, avatar, title, sub }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-3 rounded-lg border px-2.5 py-2 text-left text-sm transition-colors disabled:opacity-40',
        active ? 'border-foreground bg-muted/60' : 'border-transparent hover:bg-muted/60',
      )}
    >
      {avatar}
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{title}</span>
        <span className="block truncate text-xs text-muted-foreground">{sub}</span>
      </span>
      <span className={cn('size-4 rounded-full border', active && 'border-[5px] border-foreground')} />
    </button>
  )
}

function DetailsForm({ slot, stylistId, onSubmit }) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', note: '' })
  const [errors, setErrors] = useState({})
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = (e) => {
    e.preventDefault()
    const err = {}
    if (form.name.trim().length < 2) err.name = 'Bitte gib deinen Namen an.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) err.email = 'Bitte gib eine gültige E-Mail-Adresse an.'
    if (form.phone.replace(/[^\d]/g, '').length < 6) err.phone = 'Bitte gib eine Telefonnummer an.'
    setErrors(err)
    if (Object.keys(err).length) return
    onSubmit({ name: form.name.trim(), email: form.email.trim().toLowerCase(), phone: form.phone.trim() }, form.note.trim())
  }

  return (
    <form onSubmit={submit} noValidate className="max-w-lg space-y-5">
      <div>
        <h2 className="font-semibold">Deine Angaben</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {stylistId === 'any' && slot.stylists.length > 1
            ? `Zu dieser Zeit sind ${slot.stylists.map((id) => getStylist(id).short).join(', ')} frei. Wir teilen dich passend ein.`
            : 'Wir schicken dir eine Bestätigung per E-Mail.'}
        </p>
      </div>
      <Field id="name" label="Name" error={errors.name}>
        <Input id="name" autoComplete="name" value={form.name} onChange={set('name')} aria-invalid={!!errors.name} />
      </Field>
      <Field id="email" label="E-Mail" error={errors.email}>
        <Input id="email" type="email" autoComplete="email" value={form.email} onChange={set('email')} aria-invalid={!!errors.email} />
      </Field>
      <Field id="phone" label="Telefon" error={errors.phone}>
        <Input id="phone" type="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} aria-invalid={!!errors.phone} />
      </Field>
      <Field id="note" label="Anmerkung" hint="optional">
        <Textarea id="note" rows={3} value={form.note} onChange={set('note')} placeholder="z. B. Haarlänge, Wünsche, Allergien" />
      </Field>
      <p className="text-xs text-muted-foreground">Kostenlos stornierbar bis 24 Stunden vorher.</p>
      <Button type="submit" size="lg">
        Termin bestätigen
      </Button>
    </form>
  )
}

export function Field({ id, label, hint, error, children }) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>
        {label} {hint && <span className="font-normal text-muted-foreground">({hint})</span>}
      </Label>
      {children}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  )
}

function Confirmation({ appt, panelRef }) {
  const service = getService(appt.serviceId)
  const stylist = getStylist(appt.stylistId)
  return (
    <div ref={panelRef} className="mx-auto max-w-lg rounded-xl border bg-card p-8 shadow-sm">
      <CheckCircle2 className="size-10 text-emerald-600" strokeWidth={1.5} />
      <h1 className="mt-4 text-2xl font-semibold tracking-tight">Dein Termin ist gebucht</h1>
      <p className="mt-2 text-muted-foreground">
        Wir haben eine Bestätigung an {appt.customer.email} geschickt (im Prototyp nur simuliert).
      </p>
      <dl className="mt-6 divide-y border-y text-sm">
        <Row k="Was" v={service.name} />
        <Row k="Wann" v={`${fmtFull(appt.date)}, ${fmtTime(appt.start)} Uhr`} />
        <Row
          k="Bei"
          v={
            <span className="flex items-center gap-2">
              <StylistAvatar stylist={stylist} className="size-6" /> {stylist.name}
            </span>
          }
        />
        <Row k="Wo" v={`${SALON.street}, ${SALON.city}`} />
        <Row k="Buchungscode" v={<span className="font-mono tracking-wider">{appt.code}</span>} />
      </dl>
      <div className="mt-6 flex flex-wrap gap-2">
        <Button asChild>
          <Link to={`/termin?code=${appt.code}&email=${encodeURIComponent(appt.customer.email)}`}>Termin verwalten</Link>
        </Button>
        <Button variant="outline" onClick={() => downloadIcs(appt)}>
          <CalendarDays /> Zum Kalender
        </Button>
        <Button variant="ghost" asChild>
          <Link to="/">Zur Startseite</Link>
        </Button>
      </div>
    </div>
  )
}

export function Row({ k, v }) {
  return (
    <div className="grid grid-cols-[120px_1fr] gap-4 py-3">
      <dt className="text-muted-foreground">{k}</dt>
      <dd className="min-w-0">{v}</dd>
    </div>
  )
}

