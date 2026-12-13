import type { Game } from '../game/engine'
import { blank, post, type Account } from './accounting'
import { districts, catalog } from './economy'
import { count, takeLots } from './inventory'
import { reserved } from './logistics'

export const stores = (root: Game) => [root, ...root.branches]
export const activeStore = (root: Game) => stores(root).find((s) => s.site === root.activeSite) ?? root
export const available = (g: Game) =>
  g.furniture.filter((f) => f.kind === 'Prateleira').length * 300 -
  reserved(g) -
  g.products.reduce((s, p) => s + count(p.lots), 0)
export function networkBalance(root: Game, month = root.months.length) {
  const result = blank()
  for (const unit of [...stores(root), ...root.world.offices.filter((o) => o.opened >= 0)]) {
    const b = month === root.months.length ? unit.book.balances : unit.months[month]
    if (!b) continue
    for (const key of Object.keys(result) as Account[]) result[key] += b[key]
  }
  const adj = month === root.months.length ? root.group.adjustments.balances : root.group.months[month]
  if (adj) for (const key of Object.keys(result) as Account[]) result[key] += adj[key]
  return result
}
export function destination(root: Game, site: number) {
  const unit = stores(root).find((u) => u.site === site)
  if (!unit || unit === activeStore(root)) throw Error('Selecione outra unidade da rede.')
  return unit
}
export function moveFunds(from: Game, to: Game, amount: number) {
  const label = districts[from.site].name + ' → ' + districts[to.site].name
  post(from.book, from.hour, label, 'internalCash', 'cash', amount)
  post(to.book, to.hour, label, 'cash', 'internalCash', amount)
}
export function moveGoods(from: Game, to: Game, id: number, qty: number) {
  if (qty > available(to)) throw Error('Espaço insuficiente no destino.')
  const lots = from.products[id].lots
  if (count(lots) < qty) throw Error('Estoque insuficiente na origem.')
  const { total, moved } = takeLots(
    lots,
    qty,
    from.method,
    from.hour,
    'Transferência • ' + districts[from.site].name,
  )
  to.products[id].lots.push(...moved)
  const label =
    catalog[id].name + ' × ' + qty + ' • ' + districts[from.site].name + ' → ' + districts[to.site].name
  post(from.book, from.hour, label, 'internalStock', 'stock', total)
  post(to.book, to.hour, label, 'stock', 'internalStock', total)
}
