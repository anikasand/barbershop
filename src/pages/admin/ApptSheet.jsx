import { useState } from 'react'
import { toast } from 'sonner'
import { Phone, Mail, TriangleAlert } from 'lucide-react'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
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
import StylistAvatar from '@/components/StylistAvatar'
import RescheduleDialog from '@/components/RescheduleDialog'
import { useStore } from '@/lib/store'
import { getService, getStylist } from '@/data/mock'
import { fmtFull, fmtTime, fmtEuro, fmtDuration, fromKey } from '@/lib/date'
import { withinHours } from '@/lib/slots'
import { Row } from '../Booking'
import { StatusDot } from './ui'

export default function ApptSheet({ apptId, onClose }) {
  const { state, cancel, restore } = useStore()
  const [moving, setMoving] = useState(false)
  const appt = state.appointments.find((a) => a.id === apptId)

  const service = appt && getService(appt.serviceId)
  const stylist = appt && getStylist(appt.stylistId)
  const cancelled = appt?.status === 'cancelled'
  const outside = appt && !cancelled && !withinHours(state.hours[appt.stylistId][fromKey(appt.date).getDay()], appt.start, appt.duration)

  return (
    <>
      <Sheet open={!!appt && !moving} onOpenChange={(o) => !o && onClose()}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          {appt && (
            <>
              <SheetHeader className="gap-2 border-b px-6 pt-8 pb-6">
                <div className="flex items-center gap-3">
                  <StatusDot status={cancelled ? 'cancelled' : 'confirmed'} label={cancelled ? 'Storniert' : 'Bestätigt'} />
                  <span className="text-xs text-muted-foreground">{appt.source === 'online' ? 'Online gebucht' : 'Telefonisch'}</span>
                </div>
                <SheetTitle className="font-display text-3xl leading-tight font-medium">{appt.customer.name}</SheetTitle>
                <SheetDescription>
                  {service.name} · {fmtDuration(appt.duration)} · {fmtEuro(service.price)}
                </SheetDescription>
              </SheetHeader>

              <div className="space-y-8 px-6 pb-24">
                <dl className="divide-y border-b text-sm">
                  <Row k="Wann" v={`${fmtFull(appt.date)}, ${fmtTime(appt.start)} – ${fmtTime(appt.start + appt.duration)}`} />
                  <Row
                    k="Bei"
                    v={
                      <span className="flex items-center gap-2">
                        <StylistAvatar stylist={stylist} className="size-6" /> {stylist.name}
                      </span>
                    }
                  />
                  <Row k="Code" v={<span className="font-mono tracking-wider">{appt.code}</span>} />
                  {appt.note && <Row k="Notiz" v={appt.note} />}
                </dl>

                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="rounded-full" asChild>
                    <a href={`tel:${appt.customer.phone.replace(/\s/g, '')}`}>
                      <Phone /> {appt.customer.phone}
                    </a>
                  </Button>
                  <Button variant="outline" size="sm" className="rounded-full" asChild>
                    <a href={`mailto:${appt.customer.email}`}>
                      <Mail /> E-Mail
                    </a>
                  </Button>
                </div>

                {outside && (
                  <p className="flex gap-2 rounded-xl border p-3 text-sm">
                    <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-600" /> Liegt außerhalb der aktuellen Arbeitszeit von {stylist.short}.
                  </p>
                )}

                {cancelled ? (
                  <Button
                    variant="outline"
                    className="rounded-full"
                    onClick={() => {
                      const r = restore(appt.id)
                      r.error ? toast.error(r.error) : toast.success('Termin wiederhergestellt')
                    }}
                  >
                    Wiederherstellen
                  </Button>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    <Button className="rounded-full" onClick={() => setMoving(true)}>Verschieben</Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" className="rounded-full text-destructive hover:bg-destructive/10 hover:text-destructive">
                          Stornieren
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Termin stornieren?</AlertDialogTitle>
                          <AlertDialogDescription>
                            {appt.customer.name} bekommt eine Absage per E-Mail (im Prototyp simuliert).
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Abbrechen</AlertDialogCancel>
                          <AlertDialogAction
                            className="bg-destructive text-white hover:bg-destructive/90"
                            onClick={() => {
                              cancel(appt.id, 'Salon')
                              toast('Termin storniert', { action: { label: 'Rückgängig', onClick: () => restore(appt.id) } })
                            }}
                          >
                            Stornieren
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                )}

                <div>
                  <p className="mb-3 text-sm font-medium">Verlauf</p>
                  <ol className="space-y-3 border-l pl-4 text-sm">
                    {[...(appt.history || [])].reverse().map((h, i) => (
                      <li key={i} className="relative">
                        <span className="absolute top-1.5 -left-[21px] size-2 rounded-full bg-foreground ring-4 ring-background" />
                        <p>{h.text}</p>
                        <time className="text-xs text-muted-foreground">
                          {new Date(h.t).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                        </time>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
      {appt && (
        <RescheduleDialog
          key={appt.id}
          appt={appt}
          by="Salon"
          open={moving}
          onOpenChange={setMoving}
          onDone={() => toast.success('Termin verschoben. Kund:in wird informiert (simuliert).')}
        />
      )}
    </>
  )
}
