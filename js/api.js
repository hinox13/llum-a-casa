import { config as c } from './config.js'
import { hours } from './prices.js'

function valid(record, d) {
  const expected = hours(d)
  return (
    record?.date === d &&
    Number.isFinite(record.fetched) &&
    (record.source === null || Number.isFinite(record.source)) &&
    Array.isArray(record.rows) &&
    record.rows.length === expected.length &&
    record.rows.every((r, i) => r.t === expected[i] && Number.isFinite(r.v))
  )
}
export function parse(json, d) {
  const matches = json.included.filter((x) => String(x.id) === '1001')
  const item = matches[0],
    a = item?.attributes
  if (
    matches.length !== 1 ||
    item.type !== 'PVPC' ||
    a.title !== 'PVPC' ||
    a.magnitude !== 'price' ||
    !/peninsular/i.test(json.data?.attributes?.title)
  )
    throw Error('Indicador incorrecto')
  const rows = a.values
    .map(({ datetime, value }) => {
      if (!/(Z|[+-]\d\d:\d\d)$/.test(datetime))
        throw Error('Falta el huso horario')
      return { t: Date.parse(datetime), v: value }
    })
    .sort((a, b) => a.t - b.t)
  const record = {
    date: d,
    source: a['last-update'] ? Date.parse(a['last-update']) : null,
    fetched: Date.now(),
    rows,
  }
  if (!valid(record, d)) throw Error('Serie incompleta')
  return record
}
export async function fetchDay(d) {
  const query = new URLSearchParams({
    start_date: d + 'T00:00',
    end_date: d + 'T23:59',
    time_trunc: 'hour',
    ...c.area,
  })
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), c.timeoutSeconds * 1000)
  try {
    const res = await fetch(c.provider + '?' + query, {
      signal: controller.signal,
      cache: 'no-store',
      credentials: 'omit',
    })
    const json = await res.json()
    if (!res.ok) {
      if (json.errors?.some((e) => e.description?.includes('No hay datos')))
        return null
      throw Error('REE ' + res.status)
    }
    return parse(json, d)
  } finally {
    clearTimeout(timer)
  }
}
const key = 'llum-pvpc'
export function restore(dates) {
  const result = {}
  try {
    const cache = JSON.parse(localStorage.getItem(key))
    if (cache?.version === 1)
      for (const d of dates)
        if (valid(cache.days[d], d)) result[d] = cache.days[d]
  } catch {}
  return result
}
export function save(days) {
  try {
    localStorage.setItem(key, JSON.stringify({ version: 1, days }))
  } catch {}
}
