import { config as c } from './config.js'
export const H = 3600000
export const format = (options, locale = c.locale) =>
  new Intl.DateTimeFormat(locale, { timeZone: c.zone, ...options }).format
export const day = format(
  { year: 'numeric', month: '2-digit', day: '2-digit' },
  'sv-SE',
)
export const clock = format({
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})
export const tomorrow = (d) => day(Date.parse(d + 'T12:00Z') + 24 * H)

// Generate actual instants around Madrid midnight, including both autumn offsets.
export function hours(d) {
  const first = Date.parse(d + 'T00:00Z') - 2 * H
  return Array.from({ length: 26 }, (_, i) => first + i * H).filter(
    (t) => day(t) === d,
  )
}
export function label(t) {
  const s = clock(t)
  return s + (clock(t - H) === s ? ' B' : clock(t + H) === s ? ' A' : '')
}
export const interval = (t, n = 1) => label(t) + ' – ' + label(t + n * H)
export const convert = (v, unit = c.unit) => v / (unit === '€/kWh' ? 1000 : 10)
const digits = c.unit === '€/kWh' ? 5 : 2
const decimal = new Intl.NumberFormat(c.locale, {
  minimumFractionDigits: digits,
  maximumFractionDigits: digits,
})
export const price = (v) =>
  Number.isFinite(v) ? decimal.format(convert(v)) : '—'
export const current = (rows, t) => rows.find((r) => r.t <= t && t < r.t + H)
export function classify(rows) {
  const values = rows.map((r) => r.v).sort((a, b) => a - b)
  return (v) => {
    if (values.at(-1) - values[0] <= c.flatRangeMWh) return 1
    const rank =
      (values.indexOf(v) + values.lastIndexOf(v) + 1) / (2 * values.length)
    return rank < c.thirds[0] ? 0 : rank > c.thirds[1] ? 2 : 1
  }
}
export function best(rows, now, n) {
  let winner
  rows.forEach(({ t }, i) => {
    if (t < now || i + n > rows.length) return
    const group = rows.slice(i, i + n)
    if (group.some((r, j) => r.t !== t + j * H)) return
    const v = group.reduce((sum, r) => sum + r.v, 0) / n
    if (!winner || v < winner.v) winner = { t, v }
  })
  return winner
}
