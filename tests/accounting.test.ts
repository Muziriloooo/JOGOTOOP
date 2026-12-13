import { it, expect } from 'vitest'
import { ledger, post, statement } from '../src/systems/accounting'
import { average, fifo, count, withdraw, value } from '../src/systems/inventory'
it('caso obrigatório • PEPS sem impostos', () => {
  const lots = [
    { qty: 100, unit: 4000 },
    { qty: 100, unit: 5000 },
  ]
  const b = ledger(),
    p = post.bind(null, b, 0, 'Teste')
  p('cash', 'capital', 2000000)
  for (const l of lots) p('stock', 'cash', l.qty * l.unit)
  expect(average(lots)).toBe(4500)
  p('cash', 'sales', 960000)
  p('cost', 'stock', fifo(lots, 120))
  p('rent', 'cash', 200000)
  expect(statement(b.balances)).toMatchObject({
    revenue: 960000,
    cmv: 500000,
    gross: 460000,
    net: 260000,
    assets: 2260000,
    equity: 2260000,
    liabilities: 0,
    operating: -140000,
  })
  expect(b.balances).toMatchObject({ cash: 1860000, stock: 400000 })
  expect(() => fifo(lots, 81)).toThrow()
  expect(count(lots)).toBe(80)
})
it('crédito, prazo, apropriação, depreciação e obrigações em aberto', () => {
  const b = ledger(),
    p = post.bind(null, b, 0, 'Teste')
  p('cash', 'loan', 500000)
  p('fixed', 'cash', 120000)
  p('wear', 'loss', 5000)
  p('stock', 'due', 50000)
  p('due', 'cash', 20000)
  p('receivable', 'sales', 60000)
  p('cost', 'stock', 30000)
  p('cash', 'receivable', 10000)
  p('interest', 'due', 1000)
  p('loan', 'cash', 30000)
  p('advance', 'cash', 12000)
  p('rent', 'advance', 1000)
  expect(statement(b.balances)).toMatchObject({
    net: 23000,
    liabilities: 501000,
    equity: 23000,
    assets: 524000,
    financing: 470000,
    investing: -120000,
    operating: -22000,
  })
  expect(Object.values(b.balances).reduce((s, n) => s + n)).toBe(0)
  expect(() => p('cash', 'sales', 0.5)).toThrow()
  expect(() => p('rent', 'cash', 9999999)).toThrow()
})
it('média móvel distribui centavos e preserva o custo total', () => {
  const lots = [
    { qty: 100, unit: 4000 },
    { qty: 100, unit: 5000 },
  ]
  expect(withdraw(lots, 120, 'Média móvel')).toBe(540000)
  expect(value(lots)).toBe(360000)
  lots.push({ qty: 19, unit: 3345 })
  const total = value(lots)
  let costs = 0
  while (count(lots)) {
    costs += withdraw(lots, 1, 'Média móvel')
    expect(costs + value(lots)).toBe(total)
  }
  expect(costs).toBe(total)
})
