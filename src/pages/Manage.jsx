import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CalendarDays, ArrowLeft } from 'lucide-react'
import { toast } from 'sonner'
import { useStore, downloadIcs } from '@/lib/store'
import { getService, getStylist, SALON } from '@/data/mock'
import { fmtFull, fmtTime, isPast } from '@/lib/date'
import { DEMO_LOGIN } from '@/lib/seed'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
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
import StylistAvatar from '@/components/StylistAvatar'
import RescheduleDialog from '@/components/RescheduleDialog'
import { Field, Row } from './Booking'

export default function Manage() {
  const [params, setParams] = useSearchParams()
  const { state, cancel } = useStore()
  const [email, setEmail] = useState(params.get('email') || '')
  const [code, setCode] = useState(params.get('code') || '')
  const [apptId, setApptId] = useState(null)
  const [error, setError] = useState(null)
  const [moving, setMoving] = useState(false)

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

  return (
    <div className="min-h-screen bg-muted/40">
      <SiteHeader />
      <main className="container-page py-10 pb-28 md:py-16">
        <div className="mx-auto max-w-lg">
          {!appt ? (
            <div className="rounded-xl border bg-card p-6 shadow-sm sm:p-8">
              <h1 className="text-2xl font-semibold tracking-tight">Termin verwalten</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Gib deine E-Mail-Adresse und den Buchungscode aus der Bestätigung ein.
              </p>
              <form onSubmit={lookup} className="mt-6 space-y-4">
                <Field id="m-email" label="E-Mail-Adresse">
                  <Input id="m-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                </Field>
                <Field id="m-code" label="Buchungscode" error={error}>
                  <Input
                    id="m-code"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    maxLength={6}
                    placeholder="z. B. K7M2QX"
                    className="font-mono tracking-wider uppercase"
                  />
                </Field>
                <div className="flex flex-wrap gap-2 pt-2">
                  <Button type="submit">Termin finden</Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setEmail(DEMO_LOGIN.email)
                      setCode(DEMO_LOGIN.code)
                      lookup(null, DEMO_LOGIN.email, DEMO_LOGIN.code)
                    }}
                  >
                    Demo-Termin laden
                  </Button>
                </div>
              </form>
            </div>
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
          <p className="mt-6 text-center text-sm text-muted-foreground">
            Fragen? Ruf uns an:{' '}
            <a className="underline-offset-4 hover:underline" href={`tel:${SALON.phone.replace(/\s/g, '')}`}>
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

function Appointment({ appt, onBack, onMove, onCancel }) {
  const service = getService(appt.serviceId)
  const stylist = getStylist(appt.stylistId)
  const cancelled = appt.status === 'cancelled'
  const past = isPast(appt.date, appt.start)

  return (
    <div className="rounded-xl border bg-card p-6 shadow-sm sm:p-8">
      <Button variant="ghost" size="sm" className="-ml-2 mb-4 text-muted-foreground" onClick={onBack}>
        <ArrowLeft /> Anderen Termin suchen
      </Button>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Hallo {appt.customer.name.split(' ')[0]}, dein Termin:</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">{service.name}</h1>
        </div>
        <Badge variant={cancelled ? 'destructive' : 'secondary'}>{cancelled ? 'Abgesagt' : past ? 'Vergangen' : 'Bestätigt'}</Badge>
      </div>
      <dl className="mt-6 divide-y border-y text-sm">
        <Row k="Wann" v={`${fmtFull(appt.date)}, ${fmtTime(appt.start)} – ${fmtTime(appt.start + appt.duration)} Uhr`} />
        <Row
          k="Bei"
          v={
            <span className="flex items-center gap-2">
              <StylistAvatar stylist={stylist} className="size-6" /> {stylist.name}
            </span>
          }
        />
        <Row k="Code" v={<span className="font-mono tracking-wider">{appt.code}</span>} />
        {appt.note && <Row k="Anmerkung" v={appt.note} />}
      </dl>

      {cancelled ? (
        <p className="mt-6 text-sm text-muted-foreground">
          Dieser Termin wurde abgesagt.{' '}
          <Link to="/buchen" className="font-medium text-foreground underline-offset-4 hover:underline">
            Neuen Termin buchen
          </Link>
        </p>
      ) : past ? (
        <p className="mt-6 text-sm text-muted-foreground">Dieser Termin liegt in der Vergangenheit.</p>
      ) : (
        <div className="mt-6 flex flex-wrap gap-2">
          <Button onClick={onMove}>Verschieben</Button>
          <Button variant="outline" onClick={() => downloadIcs(appt)}>
            <CalendarDays /> Zum Kalender
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" className="text-destructive hover:bg-destructive/10 hover:text-destructive">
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
        </div>
      )}
    </div>
  )
}
