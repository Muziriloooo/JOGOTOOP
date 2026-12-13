import { it, expect } from 'vitest'
import { create, run, stock, space, quote, type Game } from '../src/game/engine'
import { statement } from '../src/systems/accounting'
import { value, count } from '../src/systems/inventory'
import { reserved, quota, forecast, deliveredCost } from '../src/systems/logistics'
import { scheduled, eligible } from '../src/systems/credit'
import { encode, decode } from '../src/persistence/save'
import legacy from './fixtures/carreira-v1.json'
import original from './fixtures/resultado-v1.json'

function store(seed = 42) {
  const g = create({ name: 'Maria', age: 22, profile: 0, look: 0, seed })
  run(g, { type: 'lease', site: 1, name: 'Empório' })
  run(g, { type: 'place', kind: 'Caixa', cell: 0 })
  run(g, { type: 'place', kind: 'Prateleira', cell: 1 })
  return g
}
function check(g: Game) {
  const a = g.book.balances,
    s = statement(a)
  expect(s.equity + s.liabilities).toBe(s.assets)
  expect(a.cash).toBeGreaterThanOrEqual(0)
  expect(a.stock).toBe(g.products.reduce((sum, p) => sum + value(p.lots), 0))
  expect(a.transit).toBe(g.shipments.reduce((sum, r) => sum + r.unit * r.qty, 0))
  expect(stock(g) + reserved(g)).toBeLessThanOrEqual(space(g))
}
const advance = (g: Game, hours = 360) => run(g, { type: 'advance', hours })
it('reproduz o arquivo real da v1 e permite continuar em v7', () => {
  const g = decode(legacy)
  expect(g).toMatchObject({
    book: { balances: original.balances },
    products: original.products,
    months: original.months,
    units: original.units,
    rep: original.rep,
    hour: 372,
    method: 'PEPS',
  })
  run(g, { type: 'order', id: 0, qty: 40 })
  expect(encode(g).version).toBe(7)
  expect(decode(encode(g))).toEqual(g)
  check(g)
})
it.each([0, 42])('reserva, transporte, atraso e entrega única • semente %i', (seed) => {
  const g = store(seed)
  const cost = deliveredCost(g, 1) * 300
  const cash = g.book.balances.cash
  expect(cost).toBeLessThan(quote(g, 1) * 300)
  run(g, { type: 'order', id: 1, qty: 300 })
  expect(g.book.balances).toMatchObject({ transit: cost, cash: cash - cost, stock: 0 })
  expect(() => run(g, { type: 'buy', id: 0, qty: 1 })).toThrow()
  expect(() => run(g, { type: 'toggle' })).toThrow()
  advance(g, 23)
  expect(stock(g)).toBe(0)
  check(g)
  advance(g, 1)
  if (seed === 42) {
    expect(g.delayedUnits).toBe(300)
    expect(stock(g)).toBe(0)
    const copy = decode(encode(g))
    advance(copy, 12)
    advance(g, 12)
    expect(copy).toEqual(g)
  }
  expect(stock(g)).toBe(300)
  advance(g, 48)
  expect(g.book.balances).toMatchObject({ stock: cost, transit: 0, cash: cash - cost })
  expect(g.received).toBe(300)
  expect(g.book.journal.filter((r) => r.credit === 'transit')).toHaveLength(1)
  check(g)
})
it('limita os pedidos por dia e recusa compras sem caixa sem alterar o estado', () => {
  const g = store()
  run(g, { type: 'place', kind: 'Prateleira', cell: 2 })
  run(g, { type: 'order', id: 2, qty: 450 })
  expect(quota(g)).toBe(0)
  expect(() => run(g, { type: 'order', id: 1, qty: 1 })).toThrow(/Cota/)
  advance(g, 12)
  expect(quota(g)).toBe(450)
  run(g, { type: 'place', kind: 'Prateleira', cell: 3 })
  const snapshot = structuredClone(g)
  expect(() => run(g, { type: 'order', id: 2, qty: 400 })).toThrow(/Caixa/)
  expect(g).toEqual(snapshot)
})
it('reconcilia a entrega no dia 1 com o balanço do mês anterior', () => {
  const g = store()
  advance(g, 336)
  run(g, { type: 'order', id: 2, qty: 100 })
  const cost = g.book.balances.transit
  advance(g, 24)
  expect(g.months[0].transit).toBe(cost)
  expect(g.months[0].stock).toBe(0)
  advance(g, 12)
  expect(g.book.balances.stock).toBe(cost)
  expect(statement(g.book.balances, g.months[0]).operating).toBe(0)
  expect(g.book.journal.filter((e) => e.credit === 'transit')[0].hour).toBeGreaterThanOrEqual(360)
  check(g)
})
it('considera procura perdida e a data prevista na cobertura', () => {
  const g = store()
  run(g, { type: 'buy', id: 1, qty: 2 })
  run(g, { type: 'toggle' })
  expect(forecast(g, 1)).toBeNull()
  advance(g, 84)
  expect(forecast(g, 1)!.shortage).toBeGreaterThan(0)
  run(g, { type: 'order', id: 1, qty: 100 })
  expect(forecast(g, 1)!.shortage).toBeGreaterThan(0)
  advance(g, 36)
  expect(forecast(g, 1)!.shortage).toBe(0)
  check(g)
})
it('recupera a operação, reconhece juros e quita em seis parcelas sem dupla receita', () => {
  const g = store()
  expect(() => run(g, { type: 'borrow' })).toThrow()
  for (let i = 0; i < 12; i++) advance(g)
  expect(eligible(g)).toBe(true)
  const equity = statement(g.book.balances).equity
  run(g, { type: 'borrow' })
  expect(statement(g.book.balances)).toMatchObject({ equity, revenue: 0, liabilities: 600000 })
  expect(statement(g.book.balances, g.months.at(-1)).financing).toBe(600000)
  for (let m = 0; m < 7; m++) {
    for (let i = 0; i < 6; i++) {
      for (let id = 0; id < 3; id++) {
        const qty = 38 - count(g.products[id].lots)
        if (qty) run(g, { type: 'buy', id, qty })
      }
      if (!g.open) run(g, { type: 'toggle' })
      advance(g, 60)
      check(g)
    }
    expect(g.book.balances.loan).toBe(m * 100000 - 600000)
  }
  expect(g.book.balances.interest).toBe(42000)
  expect(() => run(g, { type: 'borrow' })).toThrow()
  expect(decode(encode(g))).toEqual(g)
})
it('principal vencido não some quando falta dinheiro', () => {
  const g = store()
  for (let i = 0; i < 13; i++) advance(g)
  run(g, { type: 'borrow' })
  for (let i = 0; i < 8; i++) advance(g)
  expect(g.book.balances.cash).toBe(0)
  expect(scheduled(g)).toBe(-g.book.balances.loan)
  expect(scheduled(g)).toBeGreaterThan(0)
  check(g)
})
it('valida o mix inteiro antes de cobrar, inclusive a cota por dia', () => {
  const g = store()
  run(g, { type: 'place', kind: 'Prateleira', cell: 5 })
  run(g, { type: 'place', kind: 'Prateleira', cell: 6 })
  const state = structuredClone(g)
  expect(() => run(g, { type: 'mix', qty: 300, remote: false })).toThrow(/Caixa/)
  expect(() => run(g, { type: 'mix', qty: 151, remote: true })).toThrow(/Cota/)
  expect(g).toEqual(state)
  run(g, { type: 'mix', qty: 100, remote: true })
  advance(g, 36)
  expect(g.received).toBe(300)
  expect(g.history.filter((a) => a.type === 'mix')).toHaveLength(1)
  check(g)
})
it.each([42, 912])('compara compra imediata e programada durante doze meses • semente %i', (seed) => {
  function simulate(remote: boolean) {
    const g = store(seed)
    run(g, { type: 'hire', id: 0 })
    run(g, { type: 'mix', qty: 100, remote: false })
    run(g, { type: 'toggle' })
    for (let period = 0; period < 90; period++) {
      advance(g, 48)
      for (let id = 0; id < 3; id++) {
        const qty = 100 - count(g.products[id].lots)
        if (qty > 0) run(g, { type: remote ? 'order' : 'buy', id, qty })
      }
      check(g)
    }
    expect(g.months).toHaveLength(12)
    expect(statement(g.book.balances).net).toBeGreaterThan(0)
    expect(decode(encode(g)).book.balances).toEqual(g.book.balances)
    return g
  }
  const local = simulate(false),
    valley = simulate(true)
  expect(valley.received).toBeGreaterThan(0)
  expect(valley.delayedUnits).toBeGreaterThan(0)
  expect(local.received).toBe(0)
  expect(valley.book.balances.cost).toBeLessThan(local.book.balances.cost)
})
