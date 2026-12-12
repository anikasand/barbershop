import { getService } from '../data/mock'
import { fromKey, todayKey, nowMinutes } from './date'

export const SLOT_STEP = 30

export const isActive = (a) => a.status !== 'cancelled'

/** Liegt [start, start+duration) vollständig in der Arbeitszeit (und nicht in der Pause)? */
export function withinHours(day, start, duration) {
  if (!day || !day.on) return false
  if (start < day.start || start + duration > day.end) return false
  if (day.pauseStart != null && day.pauseEnd != null) {
    if (start < day.pauseEnd && day.pauseStart < start + duration) return false
  }
  return true
}

export function isFree(appointments, stylistId, date, start, duration, excludeId) {
  return !appointments.some(
    (a) =>
      isActive(a) &&
      a.id !== excludeId &&
      a.stylistId === stylistId &&
      a.date === date &&
      start < a.start + a.duration &&
      a.start < start + duration,
  )
}

/**
 * Freie Startzeiten für einen Tag.
 * stylistId: konkrete ID oder 'any' (= alle, die die Leistung anbieten)
 * → [{ time, stylists: [ids] }]
 */
export function availableSlots(state, { date, stylistId, serviceId, excludeId }) {
  const service = getService(serviceId)
  if (!service) return []
  const wd = fromKey(date).getDay()
  const today = todayKey()
  if (date < today) return []
  const minStart = date === today ? nowMinutes() + 30 : 0
  const ids = stylistId === 'any' ? service.stylists : [stylistId]
  const map = new Map()
  for (const id of ids) {
    const day = state.hours[id]?.[wd]
    if (!day?.on) continue
    for (let t = day.start; t + service.duration <= day.end; t += SLOT_STEP) {
      if (t < minStart) continue
      if (!withinHours(day, t, service.duration)) continue
      if (!isFree(state.appointments, id, date, t, service.duration, excludeId)) continue
      if (!map.has(t)) map.set(t, [])
      map.get(t).push(id)
    }
  }
  return [...map.entries()].sort((a, b) => a[0] - b[0]).map(([time, stylists]) => ({ time, stylists }))
}

export function bookedMinutes(appointments, stylistId, date) {
  return appointments
    .filter((a) => isActive(a) && a.stylistId === stylistId && a.date === date)
    .reduce((m, a) => m + a.duration, 0)
}

export function workingMinutes(day) {
  if (!day?.on) return 0
  let m = day.end - day.start
  if (day.pauseStart != null && day.pauseEnd != null) m -= day.pauseEnd - day.pauseStart
  return Math.max(0, m)
}

/** Öffnungszeiten des Salons = frühester Beginn / spätestes Ende aller Mitarbeitenden */
export function salonOpening(hours) {
  return [0, 1, 2, 3, 4, 5, 6].map((wd) => {
    const days = Object.values(hours).map((h) => h[wd]).filter((d) => d.on)
    if (!days.length) return null
    return { start: Math.min(...days.map((d) => d.start)), end: Math.max(...days.map((d) => d.end)) }
  })
}
