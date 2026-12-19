import { config as c } from './config.js'
import {
  day,
  clock,
  format,
  interval,
  H,
  current,
  classify,
  best,
  price,
  convert,
  label,
} from './prices.js'
export const el = (id) => document.getElementById(id)
const unit = c.unit
const stamp = format({
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})
const short = format({ day: 'numeric', month: 'long' })
const full = format({ weekday: 'long', day: 'numeric', month: 'long' })
export function tick(now) {
  el('clock').textContent = clock(now)
  el('date').textContent = full(now)
  const { enabled, from, until, brightness } = c.night
  const h = Number(clock(now).slice(0, 2))
  const dim = from > until ? h >= from || h < until : h >= from && h < until
  document.body.style.filter =
    enabled && dim ? 'brightness(' + brightness + ')' : ''
}
const colors = ['var(--green)', 'var(--amber)', 'var(--red)']
const names = ['bajo', 'medio', 'alto']
const paths = [
  'M5 5l14 14M6 19h13V6',
  'M5 19 19 5M6 5h13v13',
  'M3 9h18M3 15h18',
  'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
]
const icon = (i, color = 'currentColor') =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[i]}"/></svg>`
function scale(rows) {
  const values = rows.map((r) => convert(r.v))
  const factor = unit === '€/kWh' ? 100 : 1
  const step =
    Math.max(
      1,
      Math.ceil((Math.max(0, ...values) * factor) / 4),
      Math.ceil((-Math.min(0, ...values) * factor) / 4),
    ) / factor
  const min = Math.floor(Math.min(0, ...values) / step),
    max = Math.max(1, Math.ceil(Math.max(0, ...values) / step))
  const percent = (v) => (100 * (v / step - min)) / (max - min)
  let grid = ''
  for (let i = min; i <= max; i++) {
    if (i % Math.ceil((max - min) / 4) === 0)
      grid += `<div class="grid" style="bottom:${percent(i * step)}%"><span>${Number(
        (i * step).toFixed(2),
      )
        .toString()
        .replace('.', ',')}</span></div>`
  }
  return { percent, grid }
}
function plot(id, rows, now, { percent, grid }) {
  if (!rows.length) {
    el(id).innerHTML =
      `<div class="pending">${icon(3)}${id === 'tom' ? 'Precios de mañana pendientes de publicación' : 'Precio no disponible'}</div>`
    return
  }
  const active = rows.indexOf(current(rows, now))
  const rank = classify(rows),
    zero = percent(0)
  el(id).innerHTML =
    grid +
    rows
      .map(({ t, v }, i) => {
        const y = percent(convert(v)),
          level = rank(v)
        const state = t + H <= now ? 'past' : t <= now ? 'now' : ''
        const exact = convert(v).toLocaleString(c.locale, {
          minimumFractionDigits: unit === '€/kWh' ? 5 : 2,
          maximumFractionDigits: 8,
        })
        const text =
          interval(t) + ' · ' + exact + ' ' + unit + ' · ' + names[level]
        return `<button class="bar ${state}" aria-label="${text}" style="color:${colors[level]}"><b style="bottom:${Math.min(zero, y)}%;height:${Math.abs(y - zero)}%"></b><span>${(i % 3 === 0 && (active < 0 || Math.abs(i - active) > 1)) || state === 'now' ? label(t).slice(0, 2) : ''}</span></button>`
      })
      .join('')
}
let dismiss
document.addEventListener('click', (event) => {
  const bar = event.target.closest('.bar'),
    tip = el('tip')
  tip.hidden = !bar
  if (!bar) return
  clearTimeout(dismiss)
  const box = bar.getBoundingClientRect()
  tip.textContent = bar.getAttribute('aria-label')
  tip.hidden = false
  tip.style.left =
    Math.max(
      4,
      Math.min(innerWidth - tip.offsetWidth - 4, box.x - tip.offsetWidth / 2),
    ) + 'px'
  tip.style.top = Math.max(0, box.y - tip.offsetHeight - 3) + 'px'
  dismiss = setTimeout(() => (tip.hidden = true), 4000)
})
function stat(i, title, value, sub) {
  const tag = i === 3 ? 'button' : 'div'
  return `<${tag} class="stat"><div class="caption">${icon(i, [colors[0], colors[2], 'var(--blue)', '#ffda60'][i])}${title}</div><strong class="${value.length > 13 ? 'compact' : ''}">${value}</strong><small>${sub}</small></${tag}>`
}
function show(html) {
  el('content').innerHTML = html
  el('details').showModal()
}
export function render(now, a, b) {
  const today = a?.rows || [],
    tom = b?.rows || [],
    rows = today.concat(tom)
  const cur = current(today, now),
    next = current(rows, now + H)
  const level = cur && classify(today)(cur.v)
  const diff = cur && next ? next.v - cur.v : null
  el('live').innerHTML = `
    <div class="row"><h2>Precio actual</h2><span class="range">${cur ? interval(cur.t) : ''}</span></div>
    <div>${
      cur
        ? `<div class="value ${price(cur.v).length > 5 ? 'long' : ''}">${price(cur.v)}</div>
    <div class="unit">${unit}</div><div class="badge ${['low', 'mid', 'high'][level]}"><i></i>Precio ${names[level]}</div>`
        : '<h2>Precio no disponible</h2>'
    }</div>
    <div class="next"><div class="row"><span>Próxima hora</span><small>${interval(Math.floor(now / H) * H + H)}</small></div>
    <div class="row"><div><strong>${price(next?.v)}</strong> <small>${unit}</small></div>
    <span style="color:${diff > 0 ? colors[2] : diff < 0 ? colors[0] : 'inherit'}">${diff === null ? '' : (diff > 0 ? '↗ +' : diff < 0 ? '↘ ' : '') + price(diff)}</span></div></div>`
  const axis = scale(rows)
  plot('today', today, now, axis)
  plot('tom', tom, now, axis)
  el('tomDate').textContent = short(Date.parse(day(now) + 'T12:00Z') + 24 * H)
  const sorted = [...today].sort((x, y) => x.v - y.v)
  const mean = today.reduce((sum, r) => sum + r.v, 0) / today.length
  const money = (r) => price(r?.v) + ' ' + unit
  const when = (r, n = 1) => (r ? interval(r.t, n) : '—')
  const windowText = (r, n) =>
    r
      ? (day(r.t) === day(now) ? 'Hoy' : 'Mañana') + ' · ' + money(r)
      : 'Faltan precios'
  const pair = best(rows, now, 2)
  el('stats').innerHTML =
    stat(0, 'Más barata', when(sorted[0]), money(sorted[0])) +
    stat(1, 'Más cara', when(sorted.at(-1)), money(sorted.at(-1))) +
    stat(2, 'Media de hoy', price(mean), unit) +
    stat(3, 'Mejor franja de 2 h', when(pair, 2), windowText(pair, 2))
  el('stats').lastElementChild.onclick = () => {
    const option = (name, n) => {
      const r = best(rows, Date.now(), n)
      return `<div class="row">${name}<div>${when(r, n)}<br><small>${windowText(r, n)}</small></div></div>`
    }
    show(
      '<h2>Próximas franjas más baratas</h2><p>Horas completas con precio publicado, desde la próxima hora.</p>' +
        [1, 2, 3].map((n) => option(n + ' h', n)).join('') +
        Object.entries(c.appliances)
          .map(([name, n]) => option(name + ' · ' + n + ' h', n))
          .join('') +
        '<p>Media por kWh con consumo uniforme. La fecha indica el inicio de la franja. Cálculo local orientativo.</p>',
    )
  }
  el('info').onclick = () =>
    show(`<h2>${c.name} · PVPC peninsular</h2>
  <p>Precio horario del término de energía PVPC, sin impuestos. No incluye potencia ni otros conceptos de la factura.</p>
  <p>El nivel bajo, medio o alto depende de los tercios de cada día. Las barras atenuadas indican horas pasadas y el marco azul señala la hora actual. A y B distinguen horas repetidas.</p>
  <p>Los extremos y la media corresponden a hoy. Toca la mejor franja para ver más opciones. Los cálculos y recomendaciones son locales y orientativos.</p>
  <a href="https://www.ree.es/es/operacion/sistema-electrico/pvpc" target="_blank" rel="noopener">Red Eléctrica de España · PVPC ↗</a>
  ${[a, b].map((r, i) => (r ? `<p>${i ? 'Mañana' : 'Hoy'} · Actualización de REE ${r.source ? stamp(r.source) : 'desconocida'}<br>Consulta ${stamp(r.fetched)}</p>` : '')).join('')}
  <p>Hora de Madrid · Proyecto doméstico independiente.</p>`)
}
export function status(a, error) {
  el('status').textContent =
    (!navigator.onLine ? 'Sin conexión · ' : error ? 'Reintentando · ' : '') +
    (a
      ? 'REE ' +
        (a.source ? stamp(a.source) : '—') +
        ' · Consulta ' +
        clock(a.fetched)
      : 'Sin datos de hoy')
}
