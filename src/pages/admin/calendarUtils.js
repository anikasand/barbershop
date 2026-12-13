import { addDays, fromKey, toKey } from '@/lib/date'

/** Schraffur für Zeiten außerhalb der Arbeitszeit (neutral grau). */
export const OFF_BG = 'bg-[repeating-linear-gradient(-45deg,transparent_0_6px,oklch(0.93_0_0)_6px_7px)] bg-neutral-50'

/** Montag der Woche, in der `key` liegt. */
export const weekStart = (key) => {
  const wd = fromKey(key).getDay()
  return addDays(key, wd === 0 ? -6 : 1 - wd)
}

export const weekDays = (key) => {
  const s = weekStart(key)
  return Array.from({ length: 7 }, (_, i) => addDays(s, i))
}

export const addMonths = (key, n) => {
  const d = fromKey(key)
  const day = d.getDate()
  d.setDate(1)
  d.setMonth(d.getMonth() + n)
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
  d.setDate(Math.min(day, last))
  return toKey(d)
}

/** Alle Tage der Monatsansicht (volle Wochen, Montag bis Sonntag). */
export const monthDays = (key) => {
  const d = fromKey(key)
  const first = toKey(new Date(d.getFullYear(), d.getMonth(), 1))
  const last = toKey(new Date(d.getFullYear(), d.getMonth() + 1, 0))
  const start = weekStart(first)
  const days = []
  for (let k = start; k <= last || days.length % 7; k = addDays(k, 1)) days.push(k)
  return days
}

export const sameMonth = (a, b) => a.slice(0, 7) === b.slice(0, 7)

/**
 * Überlappende Termine nebeneinander legen (klassisches Kalender-Layout).
 * Liefert [{ appt, lane, lanes }].
 */
export function layoutLanes(appts) {
  const sorted = [...appts].sort((a, b) => a.start - b.start || b.duration - a.duration)
  const out = []
  let cluster = []
  let lanes = []
  let clusterEnd = -1
  const flush = () => {
    cluster.forEach((c) => (c.lanes = lanes.length))
    out.push(...cluster)
    cluster = []
    lanes = []
    clusterEnd = -1
  }
  for (const a of sorted) {
    if (cluster.length && a.start >= clusterEnd) flush()
    let lane = lanes.findIndex((end) => end <= a.start)
    if (lane === -1) {
      lane = lanes.length
      lanes.push(0)
    }
    lanes[lane] = a.start + a.duration
    cluster.push({ appt: a, lane })
    clusterEnd = Math.max(clusterEnd, a.start + a.duration)
  }
  if (cluster.length) flush()
  return out
}
