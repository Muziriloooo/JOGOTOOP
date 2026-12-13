import { it, expect } from 'vitest'
import { create, run, stock, type Game } from '../src/game/engine'
import { decode, encode } from '../src/persistence/save'
import { count, value } from '../src/systems/inventory'
import { available, stores, networkBalance } from '../src/systems/network'
import {
  estimate,
  materialPrice,
  serviceInfo,
  nextIndustrial,
  route,
  volume,
  industrialRent,
} from '../src/systems/industry'
import { statement } from '../src/systems/accounting'
import { reserved } from '../src/systems/logistics'
import v3 from '../examples/Mercado-Ipe.json'
import previous from './fixtures/resultado-v3.json'

function setup(method: Game['method'] = 'PEPS', seed = 42) {
  const g = create({ name: 'Luiza', age: 27, look: 0, profile: 0, seed })
  run(g, { type: 'lease', site: 0, method, name: 'Do Campo' })
  run(g, { type: 'place', kind: 'Prateleira', cell: 1 })
  run(g, { type: 'place', kind: 'Caixa', cell: 4 })
  run(g, { type: 'plant', site: 2, model: 0 })
  return g
}
function step(g: Game, hours = nextIndustrial(g) - g.hour) {
  run(g, { type: 'advance', hours })
}
function supply(g: Game, qty: number, id = 0, direct = true) {
  run(g, { type: 'supply', qty, id, direct })
}
function make(g: Game, qty: number, id = 0) {
  run(g, { type: 'produce', id, qty })
}
function check(g: Game) {
  const f = g.plant!
  const b = g.book.balances
  expect(b.raw).toBe(f.raw.reduce((n, l) => n + value(l), 0))
  expect(b.inbound).toBe(f.pending.reduce((n, p) => n + p.qty * p.unit, 0))
  expect(b.finished).toBe(f.goods.reduce((n, l) => n + value(l), 0))
  expect(b.wip).toBe(f.job?.total ?? 0)
  for (const u of stores(g)) {
    expect(u.book.balances.stock).toBe(u.products.reduce((n, p) => n + value(p.lots), 0))
    expect(u.book.balances.transit).toBe(
      (u.cargo?.costs.reduce((a, v) => a + v, 0) ?? 0) +
        u.shipments.reduce((s, r) => s + r.unit * r.qty, 0),
    )
    expect(available(u)).toBeGreaterThanOrEqual(0)
  }
  for (const a of [networkBalance(g), ...stores(g).map((u) => u.book.balances)]) {
    const s = statement(a)
    expect(s.assets).toBe(s.equity + s.liabilities)
    expect(s.change).toBe(s.operating + s.investing + s.financing + s.transfers)
    expect(Object.values(a).reduce((sum, n) => sum + n, 0)).toBe(0)
  }
  expect(decode(encode(g))).toEqual(g)
}
it('importa a rede v3 com a mesma campanha, equipe e saldos', () => {
  const g = decode(v3)
  expect(stores(g)).toMatchObject(previous)
  expect(g.plant).toBeNull()
  run(g, { type: 'plant', site: 1, model: 1 })
  expect(encode(g).version).toBe(6)
  check(g)
})
it.each(['PEPS', 'Média móvel'] as const)(
  'preserva custo do insumo até o CMV e fecha o mês em elaboração • %s',
  (method) => {
    const g = setup(method),
      b = g.book.balances
    expect(statement(b)).toMatchObject({ investing: -480000, net: 0 })
    supply(g, 63)
    step(g, 358)
    supply(g, 60)
    const plan = estimate(g, 0, 101)
    const prev = b.raw
    make(g, 101)
    expect(b.wip).toBe(plan.raw + plan.labor + plan.energy + plan.pack + 3030)
    expect(b.raw).toBe(prev - plan.raw)
    expect(b.loss).toBe(-3030)
    expect(() => make(g, 10)).toThrow(/ocupada/)
    step(g, 2)
    expect(g.months[0].wip).toBe(plan.total)
    expect(g.months[0].rent).toBe(81000 + industrialRent(g))
    expect(g.months[0].finished).toBe(0)
    check(g)
    step(g)
    expect(b.wip).toBe(0)
    expect(b.finished).toBe(plan.total)
    expect(count(g.plant!.goods[0])).toBe(99)
    expect(g.plant!.scrap).toBe(2)
    run(g, { type: 'dispatch', load: [99, 0, 0], site: 0, own: false })
    expect(b.transit).toBe(plan.total)
    expect(b.finished).toBe(0)
    expect(stock(g)).toBe(0)
    expect(reserved(g)).toBe(99)
    expect(() => run(g, { type: 'buy', id: 2, qty: 202 })).toThrow(/espaço/)
    expect(b.sales).toBe(0)
    check(g)
    step(g)
    expect(b.stock).toBe(plan.total)
    run(g, { type: 'toggle' })
    step(g, 360)
    expect(b.cost).toBeGreaterThan(0)
    expect(b.cost + b.stock).toBe(plan.total)
    check(g)
  },
)
it('o fornecedor mais barato pode atrasar e o recebimento só acontece uma vez', () => {
  const g = Array.from({ length: 16 }, (_, i) => setup('PEPS', i)).find((g) => {
    supply(g, 400, 1, false)
    step(g, 24)
    return !!g.plant!.pending[0]?.delayed
  })!
  expect(g).toBeDefined()
  expect(materialPrice(g, 1, false)).toBeLessThan(materialPrice(g, 1, true))
  expect(() => supply(g, 201)).toThrow(/vagas/)
  expect(() => make(g, 100, 1)).toThrow(/insumos/)
  check(g)
  step(g)
  step(g, 36)
  expect(count(g.plant!.raw[1])).toBe(400)
  expect(g.book.balances.inbound).toBe(0)
  check(g)
})
it('combina produtos, reserva a filial e respeita a viagem de volta e o custo do veículo', () => {
  const g = decode(v3)
  run(g, { type: 'plant', site: 2, model: 0 })
  run(g, { type: 'van' })
  for (const i of [0, 1]) {
    supply(g, 90, i)
    make(g, 90, i)
    step(g)
  }
  const branch = g.branches[0]
  const trip = route(2, 0, true, 100)
  const before = networkBalance(g)
  const snapshot = structuredClone(g)
  expect(() => run(g, { type: 'dispatch', load: [70, 51, 0], site: 0, own: true })).toThrow()
  expect(() => run(g, { type: 'dispatch', load: [1, 1, 1], site: 0, own: true })).toThrow()
  expect(g).toEqual(snapshot)
  run(g, { type: 'dispatch', site: 0, load: [57, 43, 0], own: true })
  expect(reserved(branch, 0)).toBe(57)
  const after = networkBalance(g)
  expect(after.internalStock).toBe(before.internalStock)
  expect(after.sales).toBe(before.sales)
  expect(before.finished - after.finished).toBe(after.transit - before.transit)
  expect(before.cash - after.cash).toBe(trip.cash)
  expect(() => run(g, { type: 'dispatch', site: 1, load: [1, 0, 0], own: true })).toThrow(/indisponível/)
  check(g)
  step(g)
  expect(branch.cargo).toBeNull()
  expect(g.plant!.deliveries).toBe(1)
  expect(g.plant!.van!.ready).toBe(g.hour + trip.hours)
  step(g)
  run(g, { type: 'service', van: true })
  expect(g.plant!.van!.ready - g.hour).toBe(6)
  check(g)
})
it('interrompe por desgaste, preserva a ordem durante o reparo e evita cobrança dupla', () => {
  const g = setup()
  supply(g, 500)
  supply(g, 100)
  for (const n of [200, 200, 100]) {
    make(g, n)
    step(g)
  }
  make(g, 100)
  const j = g.plant!.job!
  expect(j.rework).toBeGreaterThan(0)
  expect(j.good).toBe(94)
  step(g, 60)
  expect(serviceInfo(g.plant!, false).broken).toBe(true)
  expect(j.elapsed).toBeLessThan(j.hours)
  const partial = j.elapsed
  check(g)
  run(g, { type: 'service', van: false })
  expect(() => run(g, { type: 'service', van: false })).toThrow()
  step(g)
  expect(j.elapsed).toBe(partial)
  expect(g.book.balances.maintenance).toBe(48000)
  step(g)
  expect(g.plant!.produced + g.plant!.scrap).toBe(600)
  expect(g.book.balances.wip).toBe(0)
  expect(volume(g.plant!.goods)).toBe(g.plant!.produced)
  check(g)
})
it('expande as duas áreas do galpão e deprecia estantes por 24 meses', () => {
  const g = setup()
  run(g, { type: 'warehouse' })
  expect(() => run(g, { type: 'warehouse' })).toThrow()
  supply(g, 400, 1)
  supply(g, 300, 1)
  for (let i = 0; i < 25; i++) step(g, 360)
  expect(g.book.balances.loss).toBe(-300000)
  check(g)
})
it('recusa ordens sem caixa antes de consumir qualquer insumo', () => {
  const g = setup()
  supply(g, 200, 2)
  run(g, { type: 'van' })
  for (let i = 0; i < 8; i++) step(g, 360)
  const before = structuredClone(g)
  expect(() => make(g, 200, 2)).toThrow(/Caixa/)
  expect(g).toEqual(before)
})
it('mantém a sequência PEPS de duas ordens na mesma viagem e cruza o fechamento em trânsito', () => {
  const g = setup()
  supply(g, 60, 0, false)
  step(g)
  if (g.plant!.pending.length) step(g)
  make(g, 60)
  step(g)
  supply(g, 80)
  make(g, 80)
  step(g)
  const lots = g.plant!.goods[0].map((l) => ({ qty: l.qty, unit: l.unit }))
  expect(lots[0].unit).not.toBe(lots.at(-1)?.unit)
  step(g, 359 - g.hour)
  run(g, { type: 'dispatch', site: 0, own: false, load: [138, 0, 0] })
  step(g, 1)
  expect(g.months[0].transit).toBeGreaterThan(0)
  expect(g.months[0].stock).toBe(0)
  check(g)
  step(g)
  expect(g.products[0].lots.map((l) => ({ qty: l.qty, unit: l.unit }))).toEqual(lots)
  expect(g.book.balances.transit).toBe(0)
  check(g)
})
it('separa reservas de fornecedor e do CD sem permitir superlotação', () => {
  const g = setup()
  supply(g, 150)
  make(g, 150)
  step(g)
  run(g, { type: 'order', id: 0, qty: 200 })
  expect(() => run(g, { type: 'dispatch', site: 0, own: false, load: [101, 0, 0] })).toThrow()
  run(g, { type: 'dispatch', site: 0, own: false, load: [100, 0, 0] })
  expect(reserved(g, 0)).toBe(300)
  expect(available(g)).toBe(0)
  step(g)
  expect(g.received).toBe(0)
  expect(stock(g)).toBe(100)
  expect(reserved(g)).toBe(200)
  check(g)
  step(g, 36)
  expect(g.received).toBe(200)
  expect(stock(g)).toBe(300)
  check(g)
})
it('a revisão preventiva pausa uma ordem sem descartar insumos', () => {
  const g = setup()
  supply(g, 100)
  make(g, 100)
  step(g, 4)
  run(g, { type: 'service', van: false })
  expect(g.book.balances.maintenance).toBe(16000)
  step(g)
  expect(g.plant!.job?.elapsed).toBe(4)
  step(g)
  expect(g.plant!.produced).toBe(98)
  expect(g.hour).toBe(21)
  check(g)
})
it('a linha dupla usa menos horas para o mesmo volume', () => {
  const g = decode(v3)
  run(g, { type: 'plant', model: 1, site: 0 })
  const plan = estimate(g, 1, 120)
  expect(plan.hours).toBe(7)
  expect(estimate(setup(), 1, 120).hours).toBe(12)
  check(g)
})
