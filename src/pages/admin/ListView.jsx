import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { useStore } from '@/lib/store'
import { Input } from '@/components/ui/input'
import StylistAvatar from '@/components/StylistAvatar'
import ApptSheet from './ApptSheet'
import { PageHeader, Segmented, StatusDot, StylistChips } from './ui'
import { getService, getStylist } from '@/data/mock'
import { fmtShort, fmtTime, todayKey, relDay } from '@/lib/date'
import { cn } from '@/lib/utils'

const sortKey = (a) => a.date + String(a.start).padStart(4, '0')
const STATUS = [
  ['upcoming', 'Anstehend'],
  ['past', 'Vergangen'],
  ['cancelled', 'Storniert'],
]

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

  // Nach Tag gruppieren, damit die Liste sich wie ein Terminbuch liest
  const groups = useMemo(() => {
    const m = new Map()
    for (const a of rows.slice(0, 150)) {
      if (!m.has(a.date)) m.set(a.date, [])
      m.get(a.date).push(a)
    }
    return [...m.entries()]
  }, [rows])

  return (
    <div className="space-y-8">
      <PageHeader title="Alle Termine" sub={`${rows.length} ${rows.length === 1 ? 'Eintrag' : 'Einträge'}`}>
        <Segmented value={status} onChange={setStatus} options={STATUS} />
      </PageHeader>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <StylistChips value={sid} onChange={setSid} />
        <div className="relative w-full sm:w-72">
          <Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="h-10 rounded-full pl-10" placeholder="Name, E-Mail oder Code" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      {groups.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-10 text-center text-sm text-muted-foreground">Keine Termine gefunden.</p>
      ) : (
        <div className="space-y-8">
          {groups.map(([date, list]) => (
            <section key={date}>
              <div className="flex items-baseline justify-between border-b border-foreground pb-2">
                <h2 className="text-sm font-semibold">{relDay(date) ? `${relDay(date)} · ${fmtShort(date)}` : fmtShort(date)}</h2>
                <span className="text-xs text-muted-foreground">
                  {list.length} {list.length === 1 ? 'Termin' : 'Termine'}
                </span>
              </div>
              <ul>
                {list.map((a) => {
                  const st = getStylist(a.stylistId)
                  const cancelled = a.status === 'cancelled'
                  return (
                    <li key={a.id} className="border-b">
                      <button
                        type="button"
                        onClick={() => setSelected(a.id)}
                        className="-mx-2 grid w-[calc(100%+1rem)] grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-x-4 rounded-md px-2 py-3 text-left text-sm transition-colors hover:bg-foreground/[0.04] md:grid-cols-[64px_minmax(0,1.3fr)_minmax(0,1fr)_120px_90px_100px]"
                      >
                        <span className="font-medium tabular-nums">{fmtTime(a.start)}</span>
                        <span className="min-w-0">
                          <span className={cn('block truncate font-medium', cancelled && 'line-through')}>{a.customer.name}</span>
                          <span className="block truncate text-xs text-muted-foreground md:hidden">
                            {getService(a.serviceId).name} · {st.short}
                          </span>
                          <span className="hidden truncate text-xs text-muted-foreground md:block">{a.customer.phone}</span>
                        </span>
                        <span className="hidden truncate md:block">{getService(a.serviceId).name}</span>
                        <span className="hidden items-center gap-2 md:flex">
                          <StylistAvatar stylist={st} className="size-6" /> {st.short}
                        </span>
                        <span className="hidden font-mono text-xs tracking-wider text-muted-foreground md:block">{a.code}</span>
                        <StatusDot status={cancelled ? 'cancelled' : 'confirmed'} label={cancelled ? 'Storniert' : 'Bestätigt'} className="justify-self-end" />
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
          {rows.length > 150 && <p className="text-xs text-muted-foreground">Die ersten 150 von {rows.length} Terminen. Suche oder Filter grenzen weiter ein.</p>}
        </div>
      )}
      <ApptSheet apptId={selected} onClose={() => setSelected(null)} />
    </div>
  )
}
