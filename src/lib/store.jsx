import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { getService, getStylist } from '../data/mock'
import { createInitialState, makeCode, uid } from './seed'
import { isFree, withinHours, bookedMinutes } from './slots'
import { addDays, fmtShort, fmtTime, fromKey, todayKey } from './date'

/**
 * Mock-„Backend“: der komplette Zustand liegt im localStorage des Browsers.
 * Kundensicht und Admin-Sicht teilen sich die Daten – auch über mehrere Tabs.
 */
const KEY = 'berger-prototype-v2'
const Ctx = createContext(null)

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = JSON.parse(raw)
      // Demo-Daten sind relativ zu „heute“ erzeugt – nach ein paar Tagen frisch generieren
      if (s.version === 1 && s.seededOn >= addDays(todayKey(), -3)) return s
    }
  } catch {
    /* ignore */
  }
  return createInitialState()
}

const log = (a, text) => ({ ...a, history: [...(a.history || []), { t: Date.now(), text }] })

export function StoreProvider({ children }) {
  const [state, setState] = useState(load)
  const ref = useRef(state)
  ref.current = state

  useEffect(() => {
    const s = JSON.stringify(state)
    if (localStorage.getItem(KEY) !== s) localStorage.setItem(KEY, s)
  }, [state])

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== KEY || !e.newValue) return
      try {
        setState(JSON.parse(e.newValue))
      } catch {
        /* ignore */
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const api = useMemo(() => {
    const commit = (fn) => {
      const next = fn(ref.current)
      ref.current = next
      setState(next)
    }
    const patchAppt = (id, fn) =>
      commit((s) => ({ ...s, appointments: s.appointments.map((a) => (a.id === id ? fn(a) : a)) }))
    const find = (id) => ref.current.appointments.find((a) => a.id === id)

    return {
      book({ serviceId, stylistId, date, start, customer, note = '', source = 'online' }) {
        const s = ref.current
        const service = getService(serviceId)
        const wd = fromKey(date).getDay()
        const candidates = (stylistId === 'any' ? service.stylists : [stylistId]).filter(
          (id) =>
            withinHours(s.hours[id][wd], start, service.duration) &&
            isFree(s.appointments, id, date, start, service.duration),
        )
        if (!candidates.length) return { error: 'Dieser Termin wurde gerade vergeben. Bitte wähle eine andere Zeit.' }
        // „Egal wer“ → die Person mit der geringsten Auslastung an dem Tag
        candidates.sort((a, b) => bookedMinutes(s.appointments, a, date) - bookedMinutes(s.appointments, b, date))
        const appt = {
          id: uid(),
          code: makeCode(s.appointments),
          date,
          start,
          duration: service.duration,
          serviceId,
          stylistId: candidates[0],
          customer,
          note,
          status: 'confirmed',
          source,
          history: [{ t: Date.now(), text: source === 'online' ? 'Online gebucht' : 'Im Salon eingetragen' }],
        }
        commit((st) => ({ ...st, appointments: [...st.appointments, appt] }))
        return { appt }
      },

      reschedule(id, { date, start, stylistId }, by = 'Kunde') {
        const s = ref.current
        const a = find(id)
        if (!a) return { error: 'Termin nicht gefunden.' }
        if (!isFree(s.appointments, stylistId, date, start, a.duration, id))
          return { error: 'Das Zeitfenster ist bereits belegt.' }
        const text = `${by}: verschoben von ${fmtShort(a.date)} ${fmtTime(a.start)} (${getStylist(a.stylistId).short}) auf ${fmtShort(date)} ${fmtTime(start)} (${getStylist(stylistId).short})`
        patchAppt(id, (x) => log({ ...x, date, start, stylistId }, text))
        return { appt: { ...a, date, start, stylistId }, previous: a }
      },

      cancel(id, by = 'Kunde') {
        patchAppt(id, (x) => log({ ...x, status: 'cancelled' }, `${by}: storniert`))
      },

      restore(id) {
        const s = ref.current
        const a = find(id)
        if (!isFree(s.appointments, a.stylistId, a.date, a.start, a.duration, id))
          return { error: 'Zeitfenster ist inzwischen belegt.' }
        patchAppt(id, (x) => log({ ...x, status: 'confirmed' }, 'Salon: wiederhergestellt'))
        return { ok: true }
      },

      setDayHours(stylistId, wd, patch) {
        commit((s) => {
          const week = [...s.hours[stylistId]]
          week[wd] = { ...week[wd], ...patch }
          return { ...s, hours: { ...s.hours, [stylistId]: week } }
        })
      },

      copyDayToWeek(stylistId, wd) {
        commit((s) => {
          const src = s.hours[stylistId][wd]
          const week = s.hours[stylistId].map((d, i) => (d.on && i !== wd ? { ...src } : d))
          return { ...s, hours: { ...s.hours, [stylistId]: week } }
        })
      },

      reset() {
        commit(() => createInitialState())
      },
    }
  }, [])

  return <Ctx.Provider value={{ state, ...api }}>{children}</Ctx.Provider>
}

export const useStore = () => useContext(Ctx)

/* ---------- kleine Hilfen ---------- */

export function downloadIcs(appt) {
  const service = getService(appt.serviceId)
  const stylist = getStylist(appt.stylistId)
  const stamp = (date, min) =>
    `${date.replaceAll('-', '')}T${String(Math.floor(min / 60)).padStart(2, '0')}${String(min % 60).padStart(2, '0')}00`
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Berger Friseure//Prototyp//DE',
    'BEGIN:VEVENT',
    `UID:${appt.code}@berger-prototyp`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z`,
    `DTSTART:${stamp(appt.date, appt.start)}`,
    `DTEND:${stamp(appt.date, appt.start + appt.duration)}`,
    `SUMMARY:${service.name} bei ${stylist.short} – Berger Friseure`,
    'LOCATION:Lindenstraße 24\\, 50674 Köln',
    `DESCRIPTION:Buchungscode ${appt.code}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `berger-termin-${appt.code}.ics`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
