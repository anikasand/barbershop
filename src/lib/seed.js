import { STYLISTS, SERVICES, DEFAULT_HOURS, CUSTOMER_NAMES } from '../data/mock'
import { addDays, fromKey, todayKey } from './date'
import { withinHours, isFree } from './slots'

function mulberry32(a) {
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function makeCode(existing = [], rnd = Math.random) {
  const used = new Set(existing.map((a) => a.code))
  let code
  do {
    code = Array.from({ length: 6 }, () => CODE_CHARS[Math.floor(rnd() * CODE_CHARS.length)]).join('')
  } while (used.has(code))
  return code
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

const slug = (s) =>
  s
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/ı/g, 'i')
    .replace(/[^a-z ]/g, '')
    .replace(/ /g, '.')

function customer(name, rnd) {
  const num = Array.from({ length: 7 }, () => Math.floor(rnd() * 10)).join('')
  return { name, email: `${slug(name)}@example.com`, phone: `+49 15${Math.floor(rnd() * 9) + 1} ${num}` }
}

export const DEMO_LOGIN = { email: 'julia.schneider@example.com', code: 'DEMO24' }

export function createInitialState() {
  const rnd = mulberry32(20160401)
  const today = todayKey()
  const appointments = []
  const ev = (text) => [{ t: Date.now(), text }]

  // 1) Fester Demo-Termin für die Kundensicht „Termin verwalten“
  for (let off = 1; off < 14; off++) {
    const date = addDays(today, off)
    const day = DEFAULT_HOURS.lena[fromKey(date).getDay()]
    if (withinHours(day, 14 * 60, 60)) {
      appointments.push({
        id: 'demo-appt',
        code: DEMO_LOGIN.code,
        date,
        start: 14 * 60,
        duration: 60,
        serviceId: 'damen',
        stylistId: 'lena',
        customer: { name: 'Julia Schneider', email: DEMO_LOGIN.email, phone: '+49 151 2345678' },
        note: 'Gerne etwas kürzer als letztes Mal.',
        status: 'confirmed',
        source: 'online',
        history: ev('Online gebucht'),
      })
      break
    }
  }

  // 2) Zufällige (aber deterministische) Auslastung rund um heute
  for (let off = -7; off <= 28; off++) {
    const date = addDays(today, off)
    const wd = fromKey(date).getDay()
    const density = off <= 2 ? 0.62 : off <= 7 ? 0.45 : off <= 14 ? 0.3 : 0.18
    for (const st of STYLISTS) {
      const day = DEFAULT_HOURS[st.id][wd]
      if (!day.on) continue
      let t = day.start
      while (t < day.end) {
        if (rnd() < density) {
          const opts = SERVICES.filter(
            (s) =>
              s.stylists.includes(st.id) &&
              withinHours(day, t, s.duration) &&
              isFree(appointments, st.id, date, t, s.duration),
          )
          if (opts.length) {
            const svc = opts[Math.floor(rnd() * opts.length)]
            const name = CUSTOMER_NAMES[Math.floor(rnd() * CUSTOMER_NAMES.length)]
            const source = rnd() < 0.7 ? 'online' : 'telefon'
            appointments.push({
              id: uid(),
              code: makeCode(appointments, rnd),
              date,
              start: t,
              duration: svc.duration,
              serviceId: svc.id,
              stylistId: st.id,
              customer: customer(name, rnd),
              note: '',
              status: rnd() < 0.04 ? 'cancelled' : 'confirmed',
              source,
              history: ev(source === 'online' ? 'Online gebucht' : 'Telefonisch eingetragen'),
            })
            t += svc.duration
            continue
          }
        }
        t += 30
      }
    }
  }

  return {
    version: 1,
    seededOn: today,
    hours: structuredClone(DEFAULT_HOURS),
    appointments,
  }
}
