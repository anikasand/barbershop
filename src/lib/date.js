export const pad = (n) => String(n).padStart(2, '0')

export const toKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export const fromKey = (k) => {
  const [y, m, d] = k.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const todayKey = () => toKey(new Date())

export const addDays = (k, n) => {
  const d = fromKey(k)
  d.setDate(d.getDate() + n)
  return toKey(d)
}

export const nowMinutes = () => {
  const d = new Date()
  return d.getHours() * 60 + d.getMinutes()
}

export const fmtTime = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`

export const parseTime = (s) => {
  const [h, m] = s.split(':').map(Number)
  return h * 60 + m
}

export const WEEKDAYS_SHORT = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa']
export const WEEKDAYS_LONG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag']
/** Anzeige-Reihenfolge Montag → Sonntag */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]

export const weekday = (k) => fromKey(k).getDay()

export const fmtDate = (k, opts) => fromKey(k).toLocaleDateString('de-DE', opts)
export const fmtLong = (k) => fmtDate(k, { weekday: 'long', day: 'numeric', month: 'long' })
export const fmtFull = (k) => fmtDate(k, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
export const fmtShort = (k) => fmtDate(k, { weekday: 'short', day: '2-digit', month: '2-digit' })

export const isPast = (date, start) => {
  const t = todayKey()
  return date < t || (date === t && start < nowMinutes())
}

export const relDay = (k) => {
  const t = todayKey()
  if (k === t) return 'Heute'
  if (k === addDays(t, 1)) return 'Morgen'
  if (k === addDays(t, -1)) return 'Gestern'
  return null
}

export const fmtDuration = (min) => {
  const h = Math.floor(min / 60)
  const m = min % 60
  if (!h) return `${m} Min.`
  if (!m) return `${h} Std.`
  return `${h} Std. ${m} Min.`
}

export const fmtEuro = (n) =>
  n.toLocaleString('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
