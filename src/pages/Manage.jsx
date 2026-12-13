import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, CalendarDays, Navigation } from 'lucide-react'
import { toast } from 'sonner'
import { useStore, downloadIcs } from '@/lib/store'
import { getService, SALON } from '@/data/mock'
import { fmtFull, fmtTime, isPast } from '@/lib/date'
import { DEMO_LOGIN } from '@/lib/seed'
import { gsap, prefersReducedMotion } from '@/lib/gsap'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import SiteHeader from '@/components/SiteHeader'
import AppointmentTicket from '@/components/AppointmentTicket'
import RescheduleDialog from '@/components/RescheduleDialog'
import { Field } from './Booking'

export default function Manage() {
  const [params, setParams] = useSearchParams()
  const { state, cancel } = useStore()
  const [email, setEmail] = useState(params.get('email') || '')
  const [code, setCode] = useState(params.get('code') || '')
  const [apptId, setApptId] = useState(null)
  const [error, setError] = useState(null)
  const [moving, setMoving] = useState(false)
  const panel = useRef(null)

  const appt = state.appointments.find((a) => a.id === apptId)

  const lookup = (e, em = email, co = code) => {
    e?.preventDefault()
    const found = state.appointments.find(
      (a) => a.code === co.trim().toUpperCase() && a.customer.email.toLowerCase() === em.trim().toLowerCase(),
    )
    if (!found) {
      setError('Kein Termin mit diesem Code und dieser E-Mail-Adresse gefunden.')
      setApptId(null)
      return
    }
    setError(null)
    setApptId(found.id)
    setParams({ code: found.code, email: found.customer.email }, { replace: true })
  }

  useEffect(() => {
    if (params.get('code') && params.get('email')) lookup()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => {
    if (!panel.current || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.from('[data-in]', { opacity: 0, y: 14, duration: 0.6, stagger: 0.07, ease: 'power3.out' })
    }, panel)
    return () => ctx.revert()
  }, [apptId])

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="container-page py-12 pb-28 md:py-20">
        <div ref={panel} key={apptId ?? 'lookup'} className="mx-auto max-w-xl">
          {!appt ? (
            <Lookup
              email={email}
              code={code}
              error={error}
              onEmail={setEmail}
              onCode={setCode}
              onSubmit={lookup}
              onDemo={() => {
                setEmail(DEMO_LOGIN.email)
                setCode(DEMO_LOGIN.code)
                lookup(null, DEMO_LOGIN.email, DEMO_LOGIN.code)
              }}
            />
          ) : (
            <Appointment
              appt={appt}
              onBack={() => {
                setApptId(null)
                setParams({}, { replace: true })
              }}
              onMove={() => setMoving(true)}
              onCancel={() => {
                cancel(appt.id, 'Kunde')
                toast.success('Termin abgesagt')
              }}
            />
          )}

          <p data-in className="mt-10 border-t pt-6 text-sm text-muted-foreground">
            Fragen? Ruf uns an:{' '}
            <a className="text-foreground underline-offset-4 hover:underline" href={`tel:${SALON.phone.replace(/\s/g, '')}`}>
              {SALON.phone}
            </a>
          </p>
        </div>
      </main>
      {appt && (
        <RescheduleDialog
          key={appt.id}
          appt={appt}
          open={moving}
          onOpenChange={setMoving}
          onDone={() => toast.success('Termin verschoben. Du bekommst eine neue Bestätigung per E-Mail.')}
        />
      )}
    </div>
  )
}

function Lookup({ email, code, error, onEmail, onCode, onSubmit, onDemo }) {
  return (
    <>
      <h1 data-in className="font-display text-4xl leading-none md:text-6xl">
        Termin verwalten
      </h1>
      <p data-in className="mt-4 text-muted-foreground">
        Gib deine E-Mail-Adresse und den Buchungscode aus der Bestätigung ein. Dann kannst du den Termin verschieben oder absagen.
      </p>

      <form data-in onSubmit={onSubmit} className="mt-10 space-y-5">
        <Field id="m-email" label="E-Mail-Adresse">
          <Input id="m-email" type="email" autoComplete="email" value={email} onChange={(e) => onEmail(e.target.value)} className="h-11" />
        </Field>
        <Field id="m-code" label="Buchungscode" error={error}>
          <Input
            id="m-code"
            value={code}
            onChange={(e) => onCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
            maxLength={6}
            placeholder="K7M2QX"
            autoComplete="off"
            spellCheck={false}
            aria-invalid={!!error}
            className="h-14 font-mono text-2xl! font-medium tracking-[0.45em] uppercase placeholder:text-muted-foreground/40"
          />
        </Field>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-2">
          <Button type="submit" size="lg" className="h-11 rounded-full px-6">
            Termin finden <ArrowRight />
          </Button>
          <button type="button" onClick={onDemo} className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
            Demo-Termin laden
          </button>
        </div>
      </form>

      <p data-in className="mt-10 text-sm text-muted-foreground">
        Noch keinen Termin?{' '}
        <Link to="/buchen" className="text-foreground underline-offset-4 hover:underline">
          Jetzt buchen
        </Link>
      </p>
    </>
  )
}

function Appointment({ appt, onBack, onMove, onCancel }) {
  const service = getService(appt.serviceId)
  const cancelled = appt.status === 'cancelled'
  const past = isPast(appt.date, appt.start)
  const route = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${SALON.street}, ${SALON.zip} ${SALON.city}`)}`

  return (
    <>
      <button data-in type="button" onClick={onBack} className="mb-8 flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Anderen Termin suchen
      </button>
      <h1 data-in className="font-display text-4xl leading-none md:text-6xl">
        Hallo {appt.customer.name.split(' ')[0]}.
      </h1>
      <p data-in className="mt-4 text-muted-foreground">
        {cancelled ? 'Dieser Termin wurde abgesagt.' : past ? 'Dieser Termin liegt in der Vergangenheit.' : 'Hier ist dein nächster Termin bei uns.'}
      </p>

      <div data-in className="mt-10">
        <AppointmentTicket appt={appt}>
          {cancelled || past ? (
            <Button asChild className="rounded-full">
              <Link to={`/buchen?leistung=${appt.serviceId}`}>
                Neuen Termin buchen <ArrowRight />
              </Link>
            </Button>
          ) : (
            <>
              <Button className="rounded-full" onClick={onMove}>
                Verschieben
              </Button>
              <Button variant="outline" className="rounded-full" onClick={() => downloadIcs(appt)}>
                <CalendarDays /> Zum Kalender
              </Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="ghost" className="rounded-full text-destructive hover:bg-destructive/10 hover:text-destructive sm:ml-auto">
                    Absagen
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Termin wirklich absagen?</AlertDialogTitle>
                    <AlertDialogDescription>
                      {service.name} am {fmtFull(appt.date)} um {fmtTime(appt.start)} Uhr. Der Platz wird für andere freigegeben.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Behalten</AlertDialogCancel>
                    <AlertDialogAction onClick={onCancel} className="bg-destructive text-white hover:bg-destructive/90">
                      Ja, absagen
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </>
          )}
        </AppointmentTicket>
      </div>

      {appt.note && (
        <div data-in className="mt-6 text-sm">
          <p className="text-xs text-muted-foreground">Deine Anmerkung</p>
          <p className="mt-1">{appt.note}</p>
        </div>
      )}

      {!cancelled && !past && (
        <a data-in href={route} target="_blank" rel="noreferrer" className="mt-6 inline-flex items-center gap-2 text-sm underline-offset-4 hover:underline">
          <Navigation className="size-4" /> Route zu {SALON.street}
        </a>
      )}
    </>
  )
}
