import { catalog, random } from './economy'
import { count } from './inventory'
import { post } from './accounting'
import { wholesale } from './market'
import type { Game } from '../game/engine'

export const supplier = 'Cooperativa Vale'
export const lead = 24
export const freight = 150
export const dailyLimit = 450
export type Shipment = {
  id: number
  qty: number
  unit: number
  ordered: number
  due: number
  delayed: boolean
}
export function deliveredCost(g: Game, id: number) {
  return Math.round(wholesale(id, g.hour, g.player.seed, g.player.profile) * 0.86) + freight
}
export function reserved(g: Game, id?: number) {
  const imports = g.world.incoming
  const cargo = g.cargo?.load
  return (
    (imports && (id === undefined || imports.id === id) ? imports.qty : 0) +
    bookedVale(g, id) +
    (cargo ? (id === undefined ? cargo.reduce((s, v) => s + v, 0) : cargo[id]) : 0)
  )
}
export function bookedVale(g: Game, id?: number) {
  return g.shipments.reduce((s, r) => s + (id === undefined || r.id === id ? r.qty : 0), 0)
}
export function quota(g: Game) {
  return dailyLimit - (g.dispatchDay === Math.floor(g.hour / 12) ? g.dispatched : 0)
}
export function nextArrival(g: Game) {
  return Math.min(
    g.world.incoming?.due ?? Infinity,
    g.cargo?.due ?? Infinity,
    ...g.shipments.map((r) => r.due),
  )
}
export function order(g: Game, id: number, qty: number) {
  if (qty > quota(g)) throw Error('Cota diária da cooperativa insuficiente.')
  if (g.hour + lead + 12 > 432000) throw Error('Sem tempo para receber este pedido.')
  const unit = deliveredCost(g, id)
  post(g.book, g.hour, 'Pedido • ' + catalog[id].name + ' × ' + qty, 'transit', 'cash', qty * unit)
  const today = Math.floor(g.hour / 12)
  if (g.dispatchDay !== today) {
    g.dispatched = 0
    g.dispatchDay = today
  }
  g.dispatched += qty
  g.shipments.push({ id, qty, unit, ordered: g.hour, due: g.hour + lead, delayed: false })
}
export function receive(g: Game) {
  if (!g.shipments.length) return
  g.shipments = g.shipments.filter((r) => {
    if (r.due > g.hour) return true
    // Todos os itens do mesmo horário seguem a mesma viagem.
    if (!r.delayed && random(g.player.seed, r.ordered, 71) < 0.2) {
      r.delayed = true
      r.due += 12
      g.delayedUnits += r.qty
      return true
    }
    post(
      g.book,
      g.hour,
      'Entrega • ' + catalog[r.id].name + ' × ' + r.qty,
      'stock',
      'transit',
      r.qty * r.unit,
    )
    g.products[r.id].lots.push({ qty: r.qty, unit: r.unit, purchase: r.unit, hour: g.hour, supplier })
    g.received += r.qty
    g.lastDelivery = g.hour
    return false
  })
}
// Janela móvel de procura observada, incluindo clientes que não conseguimos atender.
export function recordDemand(g: Game, id: number, qty: number) {
  const recent = g.products[id].recent
  if (recent.length === 84) recent.shift()
  recent.push(qty)
}
export function forecast(g: Game, id: number) {
  const p = g.products[id]
  if (p.recent.length < 12) return null
  const daily = (p.recent.reduce((s, n) => s + n, 0) * 12) / p.recent.length
  if (!daily) return { daily, days: Infinity, shortage: 0 }
  const available = count(p.lots)
  let balance = available,
    shortage = 0
  for (let h = 1; h <= lead + 12; h++) {
    balance -= daily / 12
    shortage = Math.max(shortage, -balance)
    if (g.world.incoming?.due === g.hour + h && g.world.incoming.id === id)
      balance += g.world.incoming.qty
    if (g.cargo?.due === g.hour + h) balance += g.cargo.load[id]
    for (const r of g.shipments) if (r.id === id && r.due === g.hour + h) balance += r.qty
  }
  return { daily, days: available / daily, shortage: Math.max(0, Math.ceil(shortage - 1e-8)) }
}
