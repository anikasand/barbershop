import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { useStore } from '@/lib/store'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import StylistAvatar from '@/components/StylistAvatar'
import ApptSheet from './ApptSheet'
import { STYLISTS, getService, getStylist } from '@/data/mock'
import { fmtShort, fmtTime, todayKey, relDay } from '@/lib/date'

const sortKey = (a) => a.date + String(a.start).padStart(4, '0')

export default function ListView() {
  const { state } = useStore()
  const [q, setQ] = useState('')
  const [sid, setSid] = useState('all')
  const [status, setStatus] = useState('upcoming')
  const [selected, setSelected] = useState(null)

  const rows = useMemo(() => {
    const t = todayKey()
    const term = q.trim().toLowerCase()
    return state.appointments
      .filter((a) => sid === 'all' || a.stylistId === sid)
      .filter((a) =>
        status === 'upcoming' ? a.date >= t && a.status !== 'cancelled' : status === 'cancelled' ? a.status === 'cancelled' : a.date < t,
      )
      .filter((a) => !term || a.customer.name.toLowerCase().includes(term) || a.customer.email.includes(term) || a.code.toLowerCase().includes(term))
      .sort((a, b) => (status === 'past' ? -1 : 1) * sortKey(a).localeCompare(sortKey(b)))
  }, [state.appointments, q, sid, status])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Alle Termine</h1>
        <p className="mt-1 text-sm text-muted-foreground">{rows.length} Einträge</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-xs">
          <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-8" placeholder="Name, E-Mail oder Code" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Select value={sid} onValueChange={setSid}>
          <SelectTrigger className="w-[180px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Ganzes Team</SelectItem>
            {STYLISTS.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Tabs value={status} onValueChange={setStatus}>
          <TabsList>
            <TabsTrigger value="upcoming">Anstehend</TabsTrigger>
            <TabsTrigger value="past">Vergangen</TabsTrigger>
            <TabsTrigger value="cancelled">Storniert</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-2.5 font-medium">Datum</th>
              <th className="px-4 py-2.5 font-medium">Kund:in</th>
              <th className="px-4 py-2.5 font-medium">Leistung</th>
              <th className="px-4 py-2.5 font-medium">Bei</th>
              <th className="px-4 py-2.5 font-medium">Code</th>
              <th className="px-4 py-2.5 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 150).map((a) => {
              const st = getStylist(a.stylistId)
              return (
                <tr key={a.id} onClick={() => setSelected(a.id)} className="cursor-pointer border-t transition-colors hover:bg-muted/50">
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="font-medium">{relDay(a.date) || fmtShort(a.date)}</span>
                    <span className="ml-2 text-muted-foreground tabular-nums">{fmtTime(a.start)}</span>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{a.customer.name}</p>
                    <p className="text-xs text-muted-foreground">{a.customer.phone}</p>
                  </td>
                  <td className="px-4 py-3">{getService(a.serviceId).name}</td>
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-2">
                      <StylistAvatar stylist={st} className="size-6" /> {st.short}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs tracking-wider">{a.code}</td>
                  <td className="px-4 py-3">
                    <Badge variant={a.status === 'cancelled' ? 'destructive' : 'secondary'}>
                      {a.status === 'cancelled' ? 'Storniert' : 'Bestätigt'}
                    </Badge>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {rows.length === 0 && <p className="p-8 text-center text-sm text-muted-foreground">Keine Termine gefunden.</p>}
      </div>
      <ApptSheet apptId={selected} onClose={() => setSelected(null)} />
    </div>
  )
}
