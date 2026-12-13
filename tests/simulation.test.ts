import { it, expect } from 'vitest'
import { create, run, quote, space, stock } from '../src/game/engine'
import { statement } from '../src/systems/accounting'
import { count, value } from '../src/systems/inventory'
import { decode, encode } from '../src/persistence/save'
import { events } from '../src/systems/events'
import { milestones } from '../src/systems/progression'
import { demand } from '../src/systems/market'
const start = (seed = 42) => create({ name: 'Ana', age: 18, seed, profile: 0, look: 1 })
function business(seed = 42) {
  const g = start(seed)
  run(g, { type: 'lease', site: 1, name: 'Minas' })
  run(g, { type: 'place', cell: 0, kind: 'Caixa' })
  run(g, { type: 'place', cell: 2, kind: 'Prateleira' })
  return g
}
it('valida construção, estoque, contratação e aporte único', () => {
  const g = business()
  expect(g.personal).toBe(0)
  expect(() => run(g, { type: 'lease', site: 0, name: 'A' })).toThrow()
  expect(() => run(g, { type: 'place', cell: 0, kind: 'Caixa' })).toThrow()
  expect(() => run(g, { type: 'buy', qty: 301, id: 0 })).toThrow()
  expect(() => run(g, { type: 'toggle' })).toThrow()
  expect(encode(g)).toMatchObject({ history: g.history })
  expect(encode(g, 1)).toEqual(encode(business(), 1))
  run(g, { type: 'move', cell: 1, from: 0 })
  run(g, { type: 'hire', id: 0 })
  expect(() => run(g, { type: 'hire', id: 0 })).toThrow()
  run(g, { type: 'advance', hours: 360 })
  expect(g.months[0]).toMatchObject({ pay: 160000, wear: 7500, rent: 148500 })
  run(g, { type: 'advance', hours: 1 })
  expect(g.months).toHaveLength(1)
})
it('preço alto reduz demanda; custos mudam', () => {
  const g = business(),
    q = quote(g, 0)
  run(g, { type: 'advance', hours: 12 })
  expect(quote(g, 0)).not.toBe(q)
  expect(demand(42, 4, 0, 1.5, 80, 0, 2000, 3700)).toBeGreaterThan(
    demand(42, 4, 0, 1.5, 80, 0, 7000, 3700),
  )
})
it('save rejeita adulteração e versão desconhecida', () => {
  const s = encode(business())
  expect(() => decode({ ...s, version: 10 })).toThrow()
  expect(() => decode({ ...s, history: [] })).toThrow()
})
it.each([1, 42, 1234])('3 anos, semente %i', (seed) => {
  const g = business(seed)
  run(g, { type: 'hire', id: 0 })
  for (let m = 0; m < 36; m++) {
    for (let w = 0; w < 5; w++) {
      g.products.forEach((p, id) => {
        const qty = 100 - count(p.lots)
        if (qty) run(g, { type: 'buy', id, qty })
      })
      if (!g.open) run(g, { type: 'toggle' })
      run(g, { type: 'advance', hours: 72 })
      const a = g.book.balances,
        s = statement(a)
      expect(s.assets).toBe(s.liabilities + s.equity)
      expect(a.cash).toBeGreaterThanOrEqual(0)
      expect(a.stock).toBe(g.products.reduce((n, p) => n + value(p.lots), 0))
      expect(stock(g)).toBeLessThanOrEqual(space(g))
    }
  }
  expect(g.months.length).toBe(events.length * 3)
  expect(g.book.balances.loss).toBe(-180000)
  expect(g.units).toBeGreaterThan(10000)
  expect(milestones(g)[6][1]).toBe(true)
  const restored = decode(JSON.parse(JSON.stringify(encode(g))))
  expect(restored.book.balances).toEqual(g.book.balances)
  expect(restored.products).toEqual(g.products)
  expect(restored.history).toEqual(g.history)
})
it('obrigações sobrevivem ao fechamento sem dinheiro e são liquidadas uma única vez', () => {
  const g = business()
  run(g, { type: 'buy', id: 0, qty: 4 })
  for (let i = 0; i < 13; i++) run(g, { type: 'advance', hours: 360 })
  const debt = -g.book.balances.due
  expect(debt).toBeGreaterThan(0)
  expect(g.book.balances.cash).toBe(0)
  run(g, { type: 'toggle' })
  run(g, { type: 'advance', hours: 84 })
  expect(g.units).toBe(4)
  expect(-g.book.balances.due).toBe(debt - 4 * g.products[0].price)
  const snapshot = structuredClone(g.book.balances)
  run(g, { type: 'advance', hours: 1 })
  expect(g.book.balances).toEqual(snapshot)
})
it('reconstitui lotes e lançamentos pela média móvel', () => {
  const g = start()
  run(g, { type: 'lease', site: 0, name: 'Mercado', method: 'Média móvel' })
  run(g, { type: 'place', cell: 6, kind: 'Caixa' })
  run(g, { type: 'place', cell: 2, kind: 'Prateleira' })
  for (let i = 0; i < 6; i++) {
    run(g, { type: 'buy', id: 1, qty: 25 })
    if (!g.open) run(g, { type: 'toggle' })
    run(g, { type: 'advance', hours: 12 })
    expect(g.book.balances.stock).toBe(value(g.products[1].lots))
  }
  expect(decode(encode(g))).toEqual(g)
})
it('um salto e 360 horas individuais produzem o mesmo mês e a mesma concorrência', () => {
  const g = business()
  run(g, { type: 'price', id: 0, price: 3500 })
  run(g, { type: 'buy', id: 0, qty: 90 })
  run(g, { type: 'toggle' })
  const gradual = structuredClone(g)
  run(g, { type: 'advance', hours: 360 })
  for (let i = 0; i < 360; i++) run(gradual, { type: 'advance', hours: 1 })
  expect(gradual).toEqual(g)
  expect(g.products[0].rival).not.toBe(3700)
  expect(g.products[0].sold).toBe(90)
  expect(g.missed).toBeGreaterThan(0)
  expect(g.method).toBe('PEPS')
})
it.each([0, 1, 2])(
  'propriedades de 12 meses no bairro %i, com perfis e estratégias diferentes',
  (site) => {
    const g = create({ name: 'Bia', age: 26, seed: 789, profile: site, look: 1 })
    run(g, { type: 'lease', site, name: 'Mercado', method: site === 2 ? 'Média móvel' : 'PEPS' })
    run(g, { type: 'place', cell: 1, kind: 'Caixa' })
    run(g, { type: 'place', cell: 3, kind: 'Prateleira' })
    if (site) run(g, { type: 'hire', id: site - 1 })
    for (let week = 0; week < 60; week++) {
      for (let id = 0; id < 3; id++) {
        const p = g.products[id],
          qty = 100 - count(p.lots)
        if (qty > 0) run(g, { type: 'buy', id, qty })
        run(g, { type: 'price', id, price: Math.round(quote(g, id) * [1.72, 1.55, 1.67][site]) })
      }
      if (!g.open) run(g, { type: 'toggle' })
      run(g, { type: 'advance', hours: 72 })
      const a = g.book.balances
      expect(a.cash).toBeGreaterThanOrEqual(0)
      expect(Object.values(a).reduce((s, v) => s + v, 0)).toBe(0)
      expect(a.stock).toBe(g.products.reduce((s, p) => s + value(p.lots), 0))
      expect(g.products.every((p) => p.lots.every((l) => l.qty > 0))).toBe(true)
      expect(g.rep).toBeGreaterThanOrEqual(0)
      expect(g.rep).toBeLessThanOrEqual(100)
    }
    expect(g.months).toHaveLength(12)
    expect(statement(g.book.balances).net).toBeGreaterThan(0)
  },
)
