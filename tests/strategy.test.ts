import { expect, it } from 'vitest'
import { create, run, type Action, type Game } from '../src/game/engine'
import { statement } from '../src/systems/accounting'
import { networkBalance } from '../src/systems/network'
import { analyze, observe, policies, type Observation } from '../src/systems/analysis'
import { bakery, evaluate, optimize, canLaunch, projectQuote } from '../src/systems/strategy'
import { estimate } from '../src/systems/industry'
import { eras } from '../src/systems/history'
import { decode, encode } from '../src/persistence/save'
import global from '../examples/Ipe-Global.json'
import original from './fixtures/resultado-v7.json'
import sample from '../examples/Ipe-Estrategia.json'

function start(method: Game['method'] = 'PEPS') {
  const g = create({ name: 'Lara', age: 20, look: 1, profile: 0, seed: 42 })
  run(g, { type: 'lease', name: 'Horizonte', site: 0, method })
  run(g, { type: 'place', kind: 'Prateleira', cell: 0 })
  return g
}
function reject(g: Game, a: Action) {
  const before = structuredClone(g)
  expect(() => run(g, a)).toThrow()
  expect(g).toEqual(before)
}
function check(g: Game) {
  for (const b of [g.book.balances, networkBalance(g), ...g.months]) {
    const s = statement(b)
    expect(s.assets).toBe(s.equity + s.liabilities)
    expect(s.change).toBe(s.operating + s.investing + s.financing + s.transfers)
    expect(Object.values(b).every(Number.isSafeInteger)).toBe(true)
    expect(b.cash).toBeGreaterThanOrEqual(0)
  }
  expect(decode(encode(g))).toEqual(g)
}
const advance = (g: Game, hours: number) => run(g, { type: 'advance', hours })
const stage = (g: Game, id: number, fast = true) => {
  run(g, { type: 'stage', id, fast })
  advance(g, g.strategy.stages[id].at(-1)!.end - g.hour)
}
function complete(g: Game, id: number) {
  for (let i = 0; i < 3; i++) stage(g, id)
  expect(g.strategy.done[id]).toBe(true)
}

it('preserva saldos, contratos, remessa e mandato do exemplo v7 e reconstitui a procura', () => {
  const g = decode(global)
  expect({
    balances: networkBalance(g),
    board: g.world.board,
    incoming: g.world.incoming,
    outgoing: g.world.outgoing,
    hour: g.hour,
  }).toEqual(original)
  expect(g.world.offices[0].cargo?.qty).toBe(30)
  expect(analyze(g.strategy.observations[0], 14)?.data.length).toBe(14)
  expect(encode(g).version).toBe(9)
  check(g)
})
it('mede dispersão, preço e tendência só em dias completos, inclusive com faltas', () => {
  const data: Observation[] = []
  expect(analyze(data, 7)).toBeNull()
  for (const [day, q] of [2, 4, 4, 6].entries()) {
    for (let i = 0; i < 12; i++)
      observe(data, day * 12 + i, i ? 0 : q, i ? 0 : Math.min(q, 4), (10 - q) * 100)
  }
  observe(data, 48, 11, 0, 1)
  const s = analyze(data, 7)!
  expect(s).toMatchObject({
    avg: 4,
    variance: 2,
    sd: Math.sqrt(2),
    median: 4,
    modes: [4],
    lost: 2,
    risk: 0.25,
    price: { slope: -1, correlation: -1 },
    forecast: 7,
  })
  expect(s.frequency.get(4)).toBe(2)
  expect(analyze(data, 1)).toMatchObject({ price: { slope: null, correlation: null }, forecast: 6 })
})
it('distingue falta de mercadoria de ausência de procura e limita a série por loja', () => {
  const g = start()
  run(g, { type: 'place', kind: 'Caixa', cell: 1 })
  run(g, { type: 'buy', id: 1, qty: 1 })
  run(g, { type: 'toggle' })
  advance(g, 360)
  advance(g, 24)
  expect(g.strategy.observations[0]).toHaveLength(31)
  const s = analyze(g.strategy.observations[0], 30)!
  expect(s.data).toHaveLength(30)
  expect(s.lost).toBeGreaterThan(0)
  expect(s.data.every((p) => p.sold === 0)).toBe(true)
  run(g, { type: 'expand', site: 1, amount: 400000 })
  expect(analyze(g.branches[0].strategy.observations[0], 7)).toBeNull()
  check(g)
})
it('dimensiona a reposição por prazo, data de entrega e espaço compartilhado', () => {
  const g = start()
  const [local, vale, china] = policies(g, 1, 10, 5)
  expect(local).toMatchObject({ lost: 0, need: 30, qty: 30 })
  expect(vale).toMatchObject({ lost: 20, need: 30, qty: 30 })
  expect(china).toMatchObject({ lost: 100, need: 30, external: { qty: 30 } })
  run(g, { type: 'order', id: 1, qty: 50 })
  expect(policies(g, 1, 10, 5)[0].need).toBe(20)
  expect(policies(g, 1, 10, 5)[1].need).toBe(0)
  run(g, { type: 'buy', id: 2, qty: 245 })
  expect(policies(g, 1, 10, 5)[0].qty).toBe(5)
  expect(policies(g, 1, 10, 5)[2].external).toBeNull()
  check(g)
})
it('cobra reforço e atraso, respeita dependências e impede repetir a entrega', () => {
  const g = start(),
    first = { type: 'stage', id: 0, fast: true } as const
  reject(g, { type: 'bake', mix: [1, 1, 1] })
  run(g, first)
  reject(g, first)
  reject(g, { ...first, id: 1 })
  advance(g, 34)
  stage(g, 0)
  expect(projectQuote(g, 0, true)).toMatchObject({ cost: 37500, fine: 6000 })
  stage(g, 0)
  expect(g.book.balances).toMatchObject({ penalties: 6000, serviceCost: 112500 })
  reject(g, first)
  check(g)
})
it('impede iniciar uma etapa sem cobertura de caixa', () => {
  const g = start()
  run(g, { type: 'plant', site: 0, model: 1 })
  run(g, { type: 'place', kind: 'Caixa', cell: 1 })
  for (let cell = 2; cell < 18; cell++) run(g, { type: 'place', kind: 'Prateleira', cell })
  run(g, { type: 'supply', direct: true, qty: 230, id: 0 })
  expect(g.book.balances.cash).toBeLessThan(62500)
  reject(g, { type: 'stage', id: 1, fast: true })
})
it('otimiza três produtos sujeitos a pedidos, dinheiro e duas restrições de tempo', () => {
  const g = decode(sample),
    cap = bakery(g),
    cash = g.book.balances.cash
  expect(g.strategy.stages[2][0]).toMatchObject({ issue: true, cost: 24500 })
  expect(optimize(cap)).toEqual({ best: [4, 4, 4], optimum: 20000 })
  expect(optimize({ ...cap, cash: 1 }).optimum).toBe(0)
  expect(evaluate(cap, [4, 4, 4])).toMatchObject({ oven: 24, labor: 24 })
  for (const mix of [
    [0, 0, 0],
    [8, 1, 1],
    [1, 6, 4],
    [0, 0, 5],
    [1, 0.5, 1],
  ] as [number, number, number][])
    reject(g, { type: 'bake', mix })
  const action = { type: 'bake', mix: [4, 4, 4] } as const
  run(g, { type: 'bake', mix: [...action.mix] })
  expect(g.book.balances.cash).toBe(cash + 20000)
  expect(g.strategy.perfect).toBe(true)
  reject(g, { type: 'bake', mix: [1, 1, 1] })
  advance(g, 12)
  stage(g, 2)
  stage(g, 2)
  expect(evaluate(bakery(g), [1, 1, 1]).energy).toBe(900)
  run(g, { type: 'bake', mix: [1, 1, 1] })
  expect(g.strategy.saved).toBe(300)
  check(g)
})
it.each(['PEPS', 'Média móvel'] as const)(
  'leva economia e resíduos à ordem industrial com %s',
  (method) => {
    const g = start(method)
    run(g, { type: 'plant', site: 0, model: 0 })
    run(g, { type: 'supply', direct: true, qty: 100, id: 0 })
    const before = estimate(g, 0, 100)
    complete(g, 2)
    complete(g, 3)
    const after = estimate(g, 0, 100)
    expect(after.energy).toBe(before.energy * 0.75)
    expect(after.waste).toBe(1)
    expect(g.rep).toBe(54)
    run(g, { type: 'produce', id: 0, qty: 100 })
    expect(g.strategy).toMatchObject({ saved: 1900, recovered: 1 })
    expect(g.book.balances.wip).toBe(after.total)
    advance(g, after.hours)
    expect(g.book.balances.finished).toBe(after.total)
    expect(g.plant?.scrap).toBe(1)
    check(g)
  },
)
it('fatura depois de 30 dias, perde clientes, renova a base e limita a aquisição', () => {
  const g = start(),
    pilot = { type: 'pilot', tier: 1, ads: true } as const
  reject(g, pilot)
  complete(g, 1)
  run(g, pilot)
  const a = g.strategy.app
  expect(a.clients).toBe(17)
  reject(g, pilot)
  advance(g, 359)
  expect(a.revenue).toBe(0)
  advance(g, 1)
  expect(a).toMatchObject({ clients: 15, previous: 17, revenue: 49300, left: 2 })
  expect(g.book.balances).toMatchObject({ services: -49300, marketing: 18000, serviceCost: 197700 })
  expect(canLaunch(g)).toBe(true)
  advance(g, 1)
  reject(g, pilot)
  advance(g, 359)
  expect(a.revenue).toBe(92800)
  run(g, { ...pilot, tier: 0, ads: false })
  expect(a.spent).toBe(18000)
  check(g)
})
it('salva os oito cenários, preserva os recordes e isola as fichas da contabilidade', () => {
  const g = start(),
    before = structuredClone(g.book)
  for (const [era, e] of eras.entries()) {
    for (let i = 0; i < 3; i++)
      run(g, { type: 'scenario', era, price: e.reference[i], qty: e.interruption && i === 1 ? 0 : 7 })
    const c = g.strategy.cases[era]
    expect(c.rounds.length).toBe(3)
    expect(c.best).toBe(c.cash)
    reject(g, { type: 'scenario', era, price: 8, qty: 1 })
    run(g, { type: 'retry', era })
    expect(g.strategy.cases[era].best).toBe(c.cash)
  }
  expect(g.book).toEqual(before)
  expect(g.hour).toBe(0)
  check(g)
})
it('aplica teto, bloqueio de liquidez, corte de crédito e interrupção de entregas', () => {
  const g = start()
  reject(g, { type: 'scenario', era: 1, qty: 1, price: 10 })
  reject(g, { type: 'scenario', era: 2, qty: 11, price: 9 })
  reject(g, { type: 'scenario', era: 5, qty: 17, price: 10 })
  run(g, { type: 'scenario', era: 7, qty: 21, price: 9 })
  expect(g.strategy.cases[7].rounds[0].interest).toBe(1)
  reject(g, { type: 'scenario', era: 7, qty: 1, price: 10 })
  reject(g, { type: 'retry', era: 7 })
  check(g)
})
it('não atribui correlação a um preço constante em centavos e ignora dias parciais', () => {
  const data: Observation[] = []
  for (let day = 0; day < 7; day++)
    for (let i = 0; i < 12; i++) observe(data, day * 12 + i, day, 0, 3701)
  expect(analyze(data, 7)?.price).toEqual({ slope: null, correlation: null })
})
it('recusa comandos v8 mesmo se o arquivo se declarar v7 com checksum válido', () => {
  const g = start()
  stage(g, 0)
  const { player, history, date } = encode(g, 1)
  const data = { version: 7, player, history, date }
  let hash = 2166136261
  for (const c of JSON.stringify(data)) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619)
  expect(() => decode({ ...data, checksum: (hash >>> 0).toString(16) })).toThrow(/gestão incompatível/)
})
