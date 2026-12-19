import { config as c } from './config.js'
import { clock, day, tomorrow, H } from './prices.js'
import { restore, save, fetchDay } from './api.js'
import { render, status, tick, el } from './ui.js'

el('brand').textContent = c.name
const dates = () => [day(Date.now()), tomorrow(day(Date.now()))]
let days = restore(dates()),
  schedule = {},
  busy = false,
  timer,
  previous,
  force = false
function paint() {
  const now = Date.now(),
    [d, t] = dates()
  tick(now)
  const key = [Math.floor(now / H), days[d]?.fetched, days[t]?.fetched].join()
  if (previous !== key) {
    render(now, days[d], days[t])
    previous = key
  }
  status(days[d], schedule[d]?.fail || schedule[t]?.fail)
}
async function update(reset = false) {
  force ||= reset
  if (busy) return
  busy = true
  clearTimeout(timer)
  try {
    const keys = dates()
    for (const k of Object.keys(schedule))
      if (!keys.includes(k)) delete schedule[k]
    for (const k of Object.keys(days)) if (!keys.includes(k)) delete days[k]
    if (force) {
      schedule = {}
      force = false
    }
    paint()
    if (navigator.onLine)
      await Promise.all(
        keys.map(async (d, i) => {
          const now = Date.now(),
            slot = (schedule[d] ??= {})
          const watch =
            i && Number(clock(now).slice(0, 2)) >= c.watchFrom && !days[d]
          const minutes = watch ? c.watchMinutes : c.correctionMinutes
          if (
            slot.today === !i &&
            now < Math.min(slot.next, slot.last + minutes * 60000)
          )
            return
          slot.today = !i
          slot.last = now
          try {
            const record = await fetchDay(d)
            if (record) {
              if (!days[d]?.source || record.source >= days[d].source)
                days[d] = record
              save(days)
            } else if (!i || days[d]) throw Error('Sin precios')
            slot.fail = 0
            slot.next = now + (record ? c.correctionMinutes : minutes) * 60000
          } catch (error) {
            slot.fail = (slot.fail || 0) + 1
            slot.next =
              now +
              Math.min(
                minutes * 60000,
                900000,
                c.retrySeconds * 1000 * 2 ** (slot.fail - 1),
              )
            if (c.debug) console.warn(error)
          }
          paint()
        }),
      )
  } finally {
    busy = false
    const now = Date.now()
    const retry = Object.values(schedule)
      .map((s) => s.next - now)
      .filter((ms) => ms > 0)
    timer = setTimeout(
      () => update(),
      force ? 0 : Math.min(60050 - (now % 60000), ...retry),
    )
  }
}
let lock
async function wake() {
  if (!c.wakeLock || !navigator.wakeLock || lock || document.hidden) return
  try {
    lock = await navigator.wakeLock.request('screen')
    lock.addEventListener(
      'release',
      () => {
        lock = null
        setTimeout(wake, 30000)
      },
      { once: true },
    )
  } catch {
    setTimeout(wake, 60000)
  }
}
addEventListener('online', () => update(true))
addEventListener('offline', paint)
addEventListener('pageshow', (e) => {
  if (e.persisted) update(true)
})
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    wake()
    update()
  }
})
wake()
update()
if ('serviceWorker' in navigator) {
  navigator.serviceWorker
    .register('./sw.js')
    .then((reg) => {
      if (reg) setInterval(() => reg.update().catch(() => {}), 6 * H)
    })
    .catch(() => {})
}
