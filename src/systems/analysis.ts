import type { Game } from '../game/engine'
import { count } from './inventory'
import { available } from './network'
import { lead, quota, deliveredCost } from './logistics'
import { localQuote } from './commercial'
import { markets, offer } from './international'

export type Observation = { day: number; hours: number; want: number; sold: number; priceSum: number }
export function observe(series: Observation[], hour: number, want: number, sold: number, price: number) {
  const day = Math.floor(hour / 12)
  if (series.at(-1)?.day !== day) {
    if (series.length === 31) series.shift()
    series.push({ day, hours: 0, want: 0, sold: 0, priceSum: 0 })
  }
  const point = series.at(-1)!
  point.hours++
  point.want += want
  point.sold += sold
  point.priceSum += price
}
const sum = (data: number[]) => data.reduce((s, n) => s + n, 0)
const mean = (data: number[]) => sum(data) / data.length
function fit(x: number[], y: number[]) {
  if (x.every((v) => v === x[0])) return { slope: null, correlation: null }
  const mx = mean(x),
    my = mean(y)
  const xx = sum(x.map((v) => (v - mx) ** 2)),
    yy = sum(y.map((v) => (v - my) ** 2))
  const xy = sum(y.map((v, i) => (x[i] - mx) * (v - my)))
  return { slope: xx ? xy / xx : null, correlation: xx && yy ? xy / Math.sqrt(xx * yy) : null }
}
// Apenas dias completos. Um dia fechado não é uma observação de demanda zero.
export function analyze(series: Observation[], window: number) {
  const data = series.filter((p) => p.hours === 12).slice(-window)
  const n = data.length
  if (!n) return null
  const y = data.map((p) => p.want),
    sorted = [...y].sort((a, b) => a - b)
  const avg = mean(y),
    variance = mean(y.map((v) => (v - avg) ** 2))
  const frequency = new Map<number, number>()
  for (const qty of sorted) frequency.set(qty, (frequency.get(qty) ?? 0) + 1)
  const peak = Math.max(...frequency.values())
  const modes = peak === 1 ? [] : [...frequency.keys()].filter((v) => frequency.get(v) === peak)
  const trend = fit(
    data.map((_, i) => i),
    y,
  ).slope
  const price = fit(
    data.map((p) => p.priceSum / 1200),
    y,
  )
  const misses = data.filter((p) => p.want > p.sold).length
  return {
    data,
    avg,
    variance,
    sd: Math.sqrt(variance),
    modes,
    frequency,
    misses,
    median: (sorted[Math.floor((n - 1) / 2)] + sorted[Math.floor(n / 2)]) / 2,
    lost: sum(data.map((p) => p.want - p.sold)),
    risk: misses / n,
    price,
    trend,
    forecast: Math.max(0, Math.round(avg + ((trend ?? 0) * (n + 1)) / 2)),
  }
}

// Prever as vendas perdidas antes da entrega e dimensionar um lote para mais três dias.
export function policies(g: Game, id: number, daily: number, market: number) {
  const stock = count(g.products[id].lots)
  const arrivals: { qty: number; due: number }[] = g.shipments.filter((r) => r.id === id)
  const incoming = g.world.incoming
  if (incoming?.id === id) arrivals.push(incoming)
  if (g.cargo) arrivals.push({ qty: g.cargo.load[id], due: g.cargo.due })
  return [0, lead, markets[market].days * 12].map((hours, i) => {
    let balance = stock * 12,
      lost = 0,
      deficit = 0
    // Escala de doze avos de unidade para distribuir a previsão pelas horas.
    for (let h = 1; h <= hours + 36; h++) {
      balance -= daily
      if (h <= hours && balance < 0) {
        lost -= balance
        balance = 0
      }
      if (h > hours) deficit = Math.max(deficit, -balance)
      for (const r of arrivals) if (r.due === g.hour + h) balance += 12 * r.qty
    }
    const need = Math.max(0, Math.ceil(deficit / 12))
    const limit = Math.min(available(g), [5000, quota(g), 150][i])
    const qty = Math.min(limit, need)
    const blocked = i === 2 && (qty < 10 || !!incoming || g.isBranch)
    const external = i === 2 && !blocked ? offer(g, market, id, qty, true, false) : null
    const cost =
      i === 2 ? (external?.cost ?? 0) : qty * (i === 0 ? localQuote(g, id) : deliveredCost(g, id))
    return { hours, external, lost: Math.ceil(lost / 12), need, qty: blocked ? 0 : qty, cost }
  })
}
