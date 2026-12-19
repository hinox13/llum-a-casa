import test from 'node:test'
import assert from 'node:assert/strict'
import { fixture } from './fixture.js'
import { parse, fetchDay, save, restore } from '../js/api.js'
import {
  H,
  day,
  hours,
  clock,
  label,
  current,
  tomorrow,
  classify,
  best,
  convert,
  price,
} from '../js/prices.js'
const d = '2026-12-19',
  next = tomorrow(d),
  record = parse(fixture(d), d)
test('select PVPC by ID even after unrelated indicator', () => {
  assert.equal(record.rows[0].v, 112)
  assert.equal(record.source, Date.parse('2026-12-18T19:45Z'))
})
test('conversions and signed prices', () => {
  assert.equal(convert(125.5), 12.55)
  assert.equal(convert(125.5, '€/kWh'), 0.1255)
  assert.equal(price(-10), '-1,00')
  assert.equal(price(0), '0,00')
})
for (const [date, n] of [
  ['2026-03-29', 23],
  [d, 24],
  ['2026-10-25', 25],
]) {
  test('Madrid ' + n + ' hours', () => {
    const rows = parse(fixture(date), date).rows
    assert.equal(rows.length, n)
    assert.equal(clock(rows[0].t), '00:00')
    assert.equal(day(rows.at(-1).t + H), tomorrow(date))
    if (n === 23) assert.equal(clock(rows[2].t), '03:00')
    if (n === 25)
      assert.deepEqual(
        rows.slice(2, 4).map((r) => label(r.t)),
        ['02:00 A', '02:00 B'],
      )
  })
}
test('midnight and selection', () => {
  const t = Date.parse('2026-12-19T23:00Z')
  assert.equal(day(t), next)
  assert.equal(current(record.rows, t - 1).v, 120)
  assert.equal(current(record.rows, t), undefined)
  assert.equal(current(parse(fixture(next), next).rows, t).t, t)
})
for (const [name, change] of Object.entries({
  missing: (a) => a.values.pop(),
  duplicate: (a) => (a.values[1] = a.values[0]),
  wholesale: (a) => (a.title = 'OMIE'),
  invalid: (a) => (a.values[0].value = null),
  offset: (a) => (a.values[0].datetime = '2026-12-19T00:00'),
  empty: (a) => (a.values = []),
}))
  test('reject ' + name, () => {
    const f = fixture(d)
    change(f.included[1].attributes)
    assert.throws(() => parse(f, d))
  })
test('relative thirds, ties and flat days', () => {
  const levels = (v) => classify(v.map((v) => ({ v })))
  assert.deepEqual([1, 4, 8].map(levels([1, 4, 8])), [0, 1, 2])
  assert.equal(levels([3, 3, 3])(3), 1)
  assert.equal(levels([2, 2.1, 2.3])(2), 1)
  assert.equal(levels([1, 1, 5, 10])(1), 0)
})
test('full future windows across midnight, gaps and negatives', () => {
  const t = hours(d).at(-1)
  const rows = [-100, -4, 0, 1, -1].map((v, i) => ({ v, t: t + (i - 1) * H }))
  assert.deepEqual(best(rows, t - 1, 2), { v: -2, t })
  assert.equal(best(rows, t + 1, 3).t, t + H)
  assert.equal(best([rows[1], rows[3]], t, 2), undefined)
})
test('discard expired or malformed cache', () => {
  let data
  globalThis.localStorage = {
    getItem: () => data,
    setItem: (_, s) => (data = s),
  }
  save({ [d]: record })
  assert.deepEqual(restore([d])[d], record)
  assert.deepEqual(restore([next]), {})
  data = 'bad'
  assert.deepEqual(restore([d]), {})
})
test('publication pending, network failure and recovery', async (t) => {
  const mock = t.mock.method(globalThis, 'fetch', async () =>
    Response.json(
      { errors: [{ description: 'No hay datos' }] },
      { status: 502 },
    ),
  )
  assert.equal(await fetchDay(next), null)
  mock.mock.mockImplementation(async () => {
    throw Error('offline')
  })
  await assert.rejects(fetchDay(next))
  mock.mock.mockImplementation(async () => Response.json(fixture(next)))
  assert.equal((await fetchDay(next)).rows.length, 24)
})
