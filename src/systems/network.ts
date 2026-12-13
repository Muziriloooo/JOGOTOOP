import type { Game } from '../game/engine'
import { blank, post, type Account } from './accounting'
import { districts, catalog } from './economy'
import { count, withdraw, type Lot } from './inventory'
import { reserved } from './logistics'

export const stores = (root: Game) => [root, ...root.branches]
export const activeStore = (root: Game) => stores(root).find((s) => s.site === root.activeSite) ?? root
export const available = (g: Game) =>
  g.furniture.filter((f) => f.kind === 'Prateleira').length * 300 -
  reserved(g) -
  g.products.reduce((s, p) => s + count(p.lots), 0)
export function networkBalance(root: Game, month = root.months.length) {
  const result = blank()
  for (const unit of stores(root)) {
    const b = month === unit.months.length ? unit.book.balances : unit.months[month]
    if (!b) continue
    for (const key of Object.keys(result) as Account[]) result[key] += b[key]
  }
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
  const moved: Lot[] = []
  const supplier = 'Transferência • ' + districts[from.site].name
  if (from.method === 'PEPS') {
    let left = qty
    for (const lot of lots) {
      const n = Math.min(lot.qty, left)
      moved.push({ ...lot, supplier, hour: from.hour, qty: n })
      left -= n
      if (!left) break
    }
  }
  const total = withdraw(lots, qty, from.method)
  if (from.method === 'Média móvel') {
    const unit = Math.floor(total / qty),
      extra = total % qty
    if (extra) moved.push({ qty: extra, unit: unit + 1, purchase: unit + 1, hour: from.hour, supplier })
    moved.push({ qty: qty - extra, unit, purchase: unit, hour: from.hour, supplier })
  }
  to.products[id].lots.push(...moved)
  const label =
    catalog[id].name + ' × ' + qty + ' • ' + districts[from.site].name + ' → ' + districts[to.site].name
  post(from.book, from.hour, label, 'internalStock', 'stock', total)
  post(to.book, to.hour, label, 'stock', 'internalStock', total)
}
