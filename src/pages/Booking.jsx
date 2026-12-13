import { useLayoutEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, CalendarDays, Check } from 'lucide-react'
import { toast } from 'sonner'
import { gsap, prefersReducedMotion } from '@/lib/gsap'
import { SERVICES, STYLISTS, getService, getStylist, SALON } from '@/data/mock'
import { useStore, downloadIcs } from '@/lib/store'
import { fmtDate, fmtDuration, fmtFull, fmtTime } from '@/lib/date'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import SiteHeader from '@/components/SiteHeader'
import SlotChooser from '@/components/SlotChooser'
import AppointmentTicket from '@/components/AppointmentTicket'
import StylistAvatar, { AvatarStack } from '@/components/StylistAvatar'
import { cn } from '@/lib/utils'

const CATS = [...new Set(SERVICES.map((s) => s.category))]
const STEPS = [
  ['service', 'Leistung'],
  ['time', 'Termin'],
  ['details', 'Angaben'],
]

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
    if (!panel.current || prefersReducedMotion()) return
    gsap.fromTo(panel.current, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out' })
  }, [step])

  const service = getService(serviceId)
  const reachable = { service: true, time: !!service, details: !!service && !!slot }

  const go = (s) => {
    if (!reachable[s]) return
    setStep(s)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const chooseService = (id) => {
    const svc = getService(id)
    setServiceId(id)
    if (stylistId !== 'any' && !svc.stylists.includes(stylistId)) setStylistId('any')
    setSlot(null)
    setStep('time')
    window.scrollTo({ top: 0 })
  }

  const chooseStylist = (id) => {
    setStylistId(id)
    setSlot(null)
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

  if (step === 'done' && done) {
    return (
      <div className="min-h-screen bg-background">
        <SiteHeader />
        <main className="container-page py-12 pb-28 md:py-20">
          <Confirmation appt={done} />
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="container-page py-10 pb-28 md:py-14">
        <header className="mb-10 flex flex-wrap items-end justify-between gap-x-10 gap-y-6 md:mb-14">
          <h1 className="font-display text-4xl leading-none md:text-6xl">Termin buchen</h1>
          <Stepper step={step} reachable={reachable} onGo={go} />
        </header>

        <MobileSummary service={service} stylistId={stylistId} slot={slot} />

        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-14">
          <div ref={panel} key={step} className="min-w-0">
            {step === 'service' && <ServiceStep preStylist={preStylist} selected={serviceId} onSelect={chooseService} />}
            {step === 'time' && service && (
              <TimeStep
                service={service}
                stylistId={stylistId}
                onStylist={chooseStylist}
                slot={slot}
                onSlot={(s) => {
                  setSlot(s)
                  setStep('details')
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                }}
              />
            )}
            {step === 'details' && slot && (
              <DetailsForm slot={slot} stylistId={stylistId} onBack={() => go('time')} onSubmit={submit} />
            )}
          </div>

          <Summary service={service} stylistId={stylistId} slot={slot} />
        </div>
      </main>
    </div>
  )
}

/* ---------- Schritt-Anzeige ---------- */

function Stepper({ step, reachable, onGo }) {
  const current = STEPS.findIndex(([k]) => k === step)
  return (
    <ol className="flex w-full gap-3 sm:w-auto sm:gap-4">
      {STEPS.map(([key, label], i) => {
        const done = i < current
        const active = i === current
        return (
          <li key={key} className="flex-1 sm:w-32 sm:flex-none">
            <button
              type="button"
              disabled={!reachable[key] || active}
              onClick={() => onGo(key)}
              className="group block w-full text-left disabled:cursor-default"
              aria-current={active ? 'step' : undefined}
            >
              <span className="block h-0.5 overflow-hidden rounded-full bg-border">
                <span
                  className={cn(
                    'block h-full origin-left bg-foreground transition-transform duration-700 ease-[cubic-bezier(.2,.8,.2,1)]',
                    done || active ? 'scale-x-100' : 'scale-x-0',
                  )}
                />
              </span>
              <span
                className={cn(
                  'mt-2 flex items-center gap-1.5 text-sm transition-colors',
                  active ? 'font-medium text-foreground' : done ? 'text-foreground group-hover:underline' : 'text-muted-foreground',
                )}
              >
                {done ? <Check className="size-3.5" /> : <span className="text-xs text-muted-foreground tabular-nums">{i + 1}</span>}
                {label}
              </span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}

/* ---------- Schritt 1: Leistung ---------- */

function ServiceStep({ preStylist, selected, onSelect }) {
  return (
    <div>
      {preStylist && (
        <div className="mb-8 flex items-center gap-3 border-l-2 border-foreground pl-4 text-sm">
          <StylistAvatar stylist={preStylist} className="size-8" />
          <span>
            Termin bei <strong className="font-medium">{preStylist.name}</strong>. Du siehst nur Leistungen, die {preStylist.short} anbietet.
          </span>
        </div>
      )}
      <div className="gap-x-10 md:columns-2">
        {CATS.map((cat) => {
          const list = SERVICES.filter((s) => s.category === cat && (!preStylist || s.stylists.includes(preStylist.id)))
          if (!list.length) return null
          return (
            <section key={cat} className="mb-10 break-inside-avoid">
              <div className="flex items-baseline justify-between border-b border-foreground pb-2">
                <h2 className="text-sm font-semibold">{cat}</h2>
                <span className="text-xs text-muted-foreground">ab {Math.min(...list.map((s) => s.price))} €</span>
              </div>
              <ul>
                {list.map((s) => {
                  const active = selected === s.id
                  return (
                    <li key={s.id} className="border-b">
                      <button
                        type="button"
                        onClick={() => onSelect(s.id)}
                        className={cn(
                          'group -mx-2 grid w-[calc(100%+1rem)] grid-cols-[1fr_auto] items-center gap-x-5 rounded-md px-2 py-3 text-left transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                          active ? 'bg-foreground/[0.05]' : 'hover:bg-foreground/[0.04]',
                        )}
                      >
                        <span className="min-w-0">
                          <span className="flex items-center gap-1.5 font-medium">
                            {s.name}
                            {active && <Check className="size-4" />}
                          </span>
                          <span className="block text-sm text-muted-foreground">{s.desc}</span>
                        </span>
                        <span className="flex items-center gap-3">
                          <span className="text-right">
                            <span className="block font-medium tabular-nums">
                              <span className="mr-1 text-xs font-normal text-muted-foreground">ab</span>
                              {s.price} €
                            </span>
                            <span className="block text-xs text-muted-foreground">{fmtDuration(s.duration)}</span>
                          </span>
                          <ArrowRight className="size-4 -translate-x-1 text-muted-foreground opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:text-foreground group-hover:opacity-100" />
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })}
      </div>
    </div>
  )
}

/* ---------- Schritt 2: Friseur:in + Zeit ---------- */

function Chip({ active, onClick, children }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className={cn(
        'flex items-center gap-2 rounded-full border py-1 pr-3.5 pl-1 text-sm transition-colors duration-200',
        active ? 'border-foreground bg-foreground text-background' : 'bg-background hover:border-foreground',
      )}
    >
      {children}
    </button>
  )
}

function TimeStep({ service, stylistId, onStylist, slot, onSlot }) {
  const stylists = service.stylists.map(getStylist)
  return (
    <div className="space-y-10">
      <section>
        <div className="mb-3 flex items-baseline justify-between gap-4">
          <h2 className="text-lg font-medium">Bei wem?</h2>
          {STYLISTS.length > stylists.length && (
            <span className="text-xs text-muted-foreground">{stylists.length} im Team bieten das an</span>
          )}
        </div>
        <div role="radiogroup" className="flex flex-wrap gap-2">
          <Chip active={stylistId === 'any'} onClick={() => onStylist('any')}>
            <AvatarStack stylists={stylists.slice(0, 3)} size="size-6" className="[&>*]:ring-transparent" />
            Egal
          </Chip>
          {stylists.map((p) => (
            <Chip key={p.id} active={stylistId === p.id} onClick={() => onStylist(p.id)}>
              <StylistAvatar stylist={p} className="size-6" />
              {p.short}
            </Chip>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-medium">Wann?</h2>
        <p className="mt-1 mb-6 text-sm text-muted-foreground">
          {stylistId === 'any' ? 'Freie Zeiten im ganzen Team.' : `Freie Zeiten bei ${getStylist(stylistId).name}.`}
        </p>
        <SlotChooser serviceId={service.id} stylistId={stylistId} value={slot} onChange={onSlot} />
      </section>
    </div>
  )
}

/* ---------- Schritt 3: Angaben ---------- */

function DetailsForm({ slot, stylistId, onBack, onSubmit }) {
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
    <form onSubmit={submit} noValidate className="max-w-xl">
      <button type="button" onClick={onBack} className="mb-6 flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Andere Zeit wählen
      </button>
      <h2 className="text-lg font-medium">Deine Angaben</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {stylistId === 'any' && slot.stylists.length > 1
          ? `Zu dieser Zeit sind ${slot.stylists.map((id) => getStylist(id).short).join(', ')} frei. Wir teilen dich passend ein.`
          : 'Du bekommst eine Bestätigung per E-Mail.'}
      </p>

      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        <Field id="name" label="Name" error={errors.name} className="sm:col-span-2">
          <Input id="name" autoComplete="name" value={form.name} onChange={set('name')} aria-invalid={!!errors.name} className="h-11" />
        </Field>
        <Field id="email" label="E-Mail" error={errors.email}>
          <Input id="email" type="email" autoComplete="email" value={form.email} onChange={set('email')} aria-invalid={!!errors.email} className="h-11" />
        </Field>
        <Field id="phone" label="Telefon" error={errors.phone}>
          <Input id="phone" type="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} aria-invalid={!!errors.phone} className="h-11" />
        </Field>
        <Field id="note" label="Anmerkung" hint="optional" className="sm:col-span-2">
          <Textarea id="note" rows={3} value={form.note} onChange={set('note')} placeholder="z. B. Haarlänge, Wünsche, Allergien" />
        </Field>
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
        <Button type="submit" size="lg" className="h-11 rounded-full px-6">
          Termin verbindlich buchen <ArrowRight />
        </Button>
        <p className="text-xs text-muted-foreground">Kostenlos stornierbar bis 24 Stunden vorher.</p>
      </div>
    </form>
  )
}

export function Field({ id, label, hint, error, className, children }) {
  return (
    <div className={cn('grid gap-2', className)}>
      <Label htmlFor={id}>
        {label} {hint && <span className="font-normal text-muted-foreground">({hint})</span>}
      </Label>
      {children}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  )
}

/* ---------- Zusammenfassung ---------- */

function useSummary(service, stylistId, slot) {
  const stylist = stylistId !== 'any' ? getStylist(stylistId) : null
  const who = stylist
    ? stylist.name
    : slot
      ? slot.stylists.length === 1
        ? getStylist(slot.stylists[0]).name
        : `${slot.stylists.map((id) => getStylist(id).short).join(', ')} frei`
      : 'Erste:r freie:r im Team'
  const whoAvatar = stylist ? [stylist] : slot ? slot.stylists.map(getStylist) : service ? service.stylists.slice(0, 3).map(getStylist) : []
  return { who, whoAvatar }
}

function Summary({ service, stylistId, slot }) {
  const { who, whoAvatar } = useSummary(service, stylistId, slot)
  const empty = <span className="text-muted-foreground">–</span>
  return (
    <aside className="hidden lg:block">
      <div className="sticky top-24 rounded-2xl border p-6">
        <p className="text-sm font-medium">Deine Buchung</p>
        <dl className="mt-5 space-y-4 text-sm">
          <SumRow k="Leistung">
            {service ? (
              <>
                <span className="block font-medium">{service.name}</span>
                <span className="text-muted-foreground">{fmtDuration(service.duration)}</span>
              </>
            ) : (
              empty
            )}
          </SumRow>
          <SumRow k="Bei">
            {service ? (
              <span className="flex items-center gap-2">
                <AvatarStack stylists={whoAvatar} size="size-5" />
                <span className="min-w-0">{who}</span>
              </span>
            ) : (
              empty
            )}
          </SumRow>
          <SumRow k="Termin">
            {slot && service ? (
              <>
                <span className="block font-medium">{fmtFull(slot.date)}</span>
                <span className="text-muted-foreground tabular-nums">
                  {fmtTime(slot.time)} – {fmtTime(slot.time + service.duration)} Uhr
                </span>
              </>
            ) : (
              empty
            )}
          </SumRow>
          <SumRow k="Ort">
            {SALON.street}, {SALON.city}
          </SumRow>
        </dl>
        <div className="mt-6 flex items-baseline justify-between border-t pt-4">
          <span className="text-sm text-muted-foreground">Preis</span>
          <span className="text-xl font-semibold tabular-nums">{service ? `ab ${service.price} €` : '–'}</span>
        </div>
      </div>
    </aside>
  )
}

function SumRow({ k, children }) {
  return (
    <div>
      <dt className="mb-0.5 text-xs text-muted-foreground">{k}</dt>
      <dd>{children}</dd>
    </div>
  )
}

function MobileSummary({ service, stylistId, slot }) {
  const { whoAvatar } = useSummary(service, stylistId, slot)
  if (!service) return null
  return (
    <div className="mb-8 flex items-center gap-3 rounded-xl border px-4 py-3 text-sm lg:hidden">
      <AvatarStack stylists={whoAvatar} size="size-6" />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{service.name}</span>
        <span className="block truncate text-xs text-muted-foreground">
          {slot ? `${fmtDate(slot.date, { weekday: 'short', day: 'numeric', month: 'short' })}, ${fmtTime(slot.time)} Uhr` : fmtDuration(service.duration)}
        </span>
      </span>
      <span className="font-medium tabular-nums">ab {service.price} €</span>
    </div>
  )
}

/* ---------- Bestätigung ---------- */

function Confirmation({ appt }) {
  const root = useRef(null)

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      const tl = gsap.timeline()
      tl.fromTo('[data-circle]', { strokeDashoffset: 152 }, { strokeDashoffset: 0, duration: 0.7, ease: 'power2.inOut' })
        .fromTo('[data-tick]', { strokeDashoffset: 40 }, { strokeDashoffset: 0, duration: 0.4, ease: 'power2.out' }, '-=0.15')
        .from('[data-in]', { opacity: 0, y: 14, duration: 0.6, stagger: 0.08, ease: 'power3.out' }, '-=0.3')
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <div ref={root} className="mx-auto max-w-xl">
      <svg viewBox="0 0 52 52" className="size-14" aria-hidden>
        <circle data-circle cx="26" cy="26" r="24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="152" />
        <path data-tick d="M16 27l7 7 13-15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="40" />
      </svg>
      <h1 data-in className="mt-6 font-display text-4xl leading-tight md:text-5xl">
        Bis bald, {appt.customer.name.split(' ')[0]}.
      </h1>
      <p data-in className="mt-3 text-muted-foreground">
        Dein Termin ist gebucht. Die Bestätigung geht an {appt.customer.email} (im Prototyp nur simuliert).
      </p>

      <div data-in className="mt-10">
        <AppointmentTicket appt={appt}>
          <Button asChild className="rounded-full">
            <Link to={`/termin?code=${appt.code}&email=${encodeURIComponent(appt.customer.email)}`}>Termin verwalten</Link>
          </Button>
          <Button variant="outline" className="rounded-full" onClick={() => downloadIcs(appt)}>
            <CalendarDays /> Zum Kalender
          </Button>
        </AppointmentTicket>
      </div>

      <p data-in className="mt-6 text-sm text-muted-foreground">
        Mit dem Buchungscode kannst du den Termin jederzeit verschieben oder absagen.{' '}
        <Link to="/" className="text-foreground underline-offset-4 hover:underline">
          Zur Startseite
        </Link>
      </p>
    </div>
  )
}

/** Zeile für Detail-Listen (wird auch in der Owner-Sicht genutzt). */
export function Row({ k, v }) {
  return (
    <div className="grid grid-cols-[120px_1fr] gap-4 py-3">
      <dt className="text-muted-foreground">{k}</dt>
      <dd className="min-w-0">{v}</dd>
    </div>
  )
}
