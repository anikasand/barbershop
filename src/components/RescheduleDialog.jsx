import { useState } from 'react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { Button } from '@/components/ui/button'
import { getService, getStylist } from '@/data/mock'
import { useStore } from '@/lib/store'
import { fmtFull, fmtTime } from '@/lib/date'
import SlotChooser from './SlotChooser'
import StylistAvatar from './StylistAvatar'

/** Neuen Slot für einen bestehenden Termin wählen – für Kund:innen und Salon. */
export default function RescheduleDialog({ appt, open, onOpenChange, by = 'Kunde', onDone }) {
  const { reschedule } = useStore()
  const [stylistId, setStylistId] = useState(appt?.stylistId)
  const [slot, setSlot] = useState(null)
  if (!appt) return null
  const service = getService(appt.serviceId)

  const confirm = () => {
    const target = stylistId === 'any' ? (slot.stylists.includes(appt.stylistId) ? appt.stylistId : slot.stylists[0]) : stylistId
    const res = reschedule(appt.id, { date: slot.date, start: slot.time, stylistId: target }, by)
    if (res.error) return toast.error(res.error)
    onOpenChange(false)
    setSlot(null)
    onDone?.(res)
  }

  return (
    <Dialog open={open} onOpenChange={(o) => (onOpenChange(o), !o && setSlot(null))}>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Termin verschieben</DialogTitle>
          <DialogDescription>
            {service.name} · bisher {fmtFull(appt.date)}, {fmtTime(appt.start)} Uhr
          </DialogDescription>
        </DialogHeader>
        <ToggleGroup
          type="single"
          variant="outline"
          value={stylistId}
          onValueChange={(v) => v && (setStylistId(v), setSlot(null))}
          className="flex-wrap justify-start"
        >
          <ToggleGroupItem value="any" className="px-3">
            Alle
          </ToggleGroupItem>
          {service.stylists.map((id) => (
            <ToggleGroupItem key={id} value={id} className="gap-2 px-3">
              <StylistAvatar stylist={getStylist(id)} className="size-5" /> {getStylist(id).short}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <SlotChooser serviceId={appt.serviceId} stylistId={stylistId} excludeId={appt.id} value={slot} onChange={setSlot} />
        <DialogFooter className="items-center gap-3 sm:justify-between">
          <p className="text-sm text-muted-foreground">
            {slot ? (
              <>
                Neu: <span className="font-medium text-foreground">{fmtFull(slot.date)}, {fmtTime(slot.time)} Uhr</span>
              </>
            ) : (
              'Wähle einen neuen Termin.'
            )}
          </p>
          <Button disabled={!slot} onClick={confirm}>
            Verschieben
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
