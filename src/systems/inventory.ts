export type Lot = { qty: number; unit: number; hour?: number; purchase?: number; supplier?: string }
export const count = (lots: Lot[]) => lots.reduce((s, l) => s + l.qty, 0)
export const value = (lots: Lot[]) => lots.reduce((s, l) => s + l.qty * l.unit, 0)
export const average = (lots: Lot[]) => (count(lots) ? value(lots) / count(lots) : 0)
export function fifo(lots: Lot[], qty: number) {
  if (!Number.isSafeInteger(qty) || qty <= 0 || qty > count(lots)) throw Error('Quantidade indisponível')
  let cost = 0
  while (qty) {
    const l = lots[0],
      take = Math.min(l.qty, qty)
    cost += take * l.unit
    qty -= take
    l.qty -= take
    if (!l.qty) lots.shift()
  }
  return cost
}
// Os lotes físicos saem pela ordem de chegada. O valor remanescente
// é rateado em centavos no método da média móvel.
export function withdraw(lots: Lot[], qty: number, method: 'PEPS' | 'Média móvel') {
  if (method === 'PEPS') return fifo(lots, qty)
  const units = count(lots),
    total = value(lots)
  fifo(lots, qty)
  const cost = Math.round((total * qty) / units)
  const remaining = units - qty
  if (remaining) {
    const unit = Math.floor((total - cost) / remaining)
    let extra = total - cost - unit * remaining
    const rows: Lot[] = []
    for (const lot of lots) {
      const n = Math.min(lot.qty, extra)
      if (n) rows.push({ ...lot, qty: n, unit: unit + 1 })
      if (n < lot.qty) rows.push({ ...lot, qty: lot.qty - n, unit })
      extra -= n
    }
    lots.splice(0, lots.length, ...rows)
  }
  return cost
}
