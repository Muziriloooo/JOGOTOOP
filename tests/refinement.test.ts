import { expect, it } from 'vitest'
import { create, run, rent, type Game, type Player } from '../src/game/engine'
import { decode, encode, restore } from '../src/persistence/save'
import { statement } from '../src/systems/accounting'
import { networkBalance } from '../src/systems/network'
import { levels, seasonalDemand, rules } from '../src/systems/difficulty'
import { fixed, obligations } from '../src/systems/advisors'
import { growthEligible } from '../src/systems/credit'
import { bakery, evaluate, optimize } from '../src/systems/strategy'
import sample from '../examples/Ipe-Realista.json'
import previous from '../examples/Ipe-Estrategia.json'
import original from './fixtures/resultado-v8.json'

const player = { name: 'André', profile: 2, age: 22, look: 1, seed: 42 }
function start(difficulty?: Player['difficulty'], reserve = 0) {
  const g = create({ ...player, ...(difficulty ? { difficulty } : {}) })
  run(g, { type: 'lease', site: 0, name: 'Luz', reserve })
  return g
}
function check(g: Game) {
  const b = networkBalance(g),
    s = statement(b)
  expect(s.assets).toBe(s.liabilities + s.equity)
  expect(s.change).toBe(s.operating + s.investing + s.financing + s.transfers)
  expect(b.cash).toBeGreaterThanOrEqual(0)
  expect(decode(encode(g))).toEqual(g)
}
it('preserva embarque, projetos, assinaturas, mandato e balanço ao retomar a v8', async () => {
  const g = await restore(previous, () => {})
  expect({
    balances: networkBalance(g),
    stages: g.strategy.stages,
    app: g.strategy.app,
    board: g.world.board,
    shipments: g.world.offices.map((o) => o.cargo),
    incoming: g.world.incoming,
    outgoing: g.world.outgoing,
    hour: g.hour,
  }).toEqual(original)
  run(g, { type: 'advance', hours: 12 })
  expect(g.world.outgoing).toBeNull()
  expect(g.strategy.stages[2][0].end).toBe(g.hour)
  check(g)
})
it.each(levels)(
  'aplica a dificuldade %s ao capital, aluguel, sazonalidade, lojas e projeções',
  (difficulty) => {
    const g = start(difficulty)
    const r = rules[difficulty]
    expect(g.book.balances.cash).toBe(r.capital)
    expect(-g.book.balances.capital).toBe(r.capital)
    expect(rent(g)).toBe(Math.round(90000 * r.rent))
    expect(fixed(g)).toBe(rent(g))
    expect(seasonalDemand(g)).toBeCloseTo(1 + 0.08 * r.volatility)
    run(g, { type: 'advance', hours: 360 })
    expect(g.months[0].rent).toBe(rent(g))
    expect(seasonalDemand(g)).toBeCloseTo(1 - 0.17 * r.volatility)
    run(g, { type: 'expand', site: 1, amount: 400000 })
    expect(g.branches[0].player.difficulty).toBe(difficulty)
    expect(rent(g.branches[0])).toBe(Math.round(165000 * r.rent))
    check(g)
  },
)
it('mantém o nível normal idêntico a uma carreira sem opção e aumenta a pressão do concorrente', () => {
  const games = [...levels.map((d) => start(d)), start()]
  for (const g of games) {
    run(g, { type: 'place', kind: 'Caixa', cell: 0 })
    run(g, { type: 'place', kind: 'Prateleira', cell: 1 })
    run(g, { type: 'mix', qty: 50, remote: false })
    run(g, { type: 'toggle' })
    run(g, { type: 'advance', hours: 72 })
  }
  expect(games[1].book).toEqual(games[4].book)
  expect(games[1].products).toEqual(games[4].products)
  for (let i = 0; i < 3; i++)
    expect(games[i].products[0].rival).toBeGreaterThan(games[i + 1].products[0].rival)
})
it('exige mais patrimônio para expansão sem alterar as contas do banco', () => {
  const g = start('Especialista', 500000)
  run(g, { type: 'place', kind: 'Caixa', cell: 0 })
  run(g, { type: 'place', kind: 'Prateleira', cell: 1 })
  run(g, { type: 'mix', qty: 60, remote: false })
  run(g, { type: 'toggle' })
  run(g, { type: 'advance', hours: 360 })
  expect(statement(g.months[0]).net).toBeGreaterThan(0)
  expect(growthEligible(g)).toBe(false)
  run(g, { type: 'contribute', amount: 500000 })
  expect(growthEligible(g)).toBe(true)
  check(g)
})
it('recupera caixa com dinheiro pessoal sem criar lucro, juros ou patrimônio combinado', () => {
  const g = decode(sample)
  const balance = statement(g.book.balances),
    before = g.personal + balance.equity
  expect(g.book.balances.cash - obligations(g)).toBeLessThan(0)
  run(g, { type: 'contribute', amount: 200000 })
  const after = statement(g.book.balances)
  expect(g.personal).toBe(160000)
  expect(g.personal + after.equity).toBe(before)
  expect(after.net).toBe(balance.net)
  expect(after.financing - balance.financing).toBe(200000)
  expect(g.book.balances.cash - obligations(g)).toBeGreaterThan(0)
  expect(g.creditMonth).toBeNull()
  check(g)
})
it('recusa aporte a descoberto, parcial de centavo, pré-empresa e na filial sem mutações', () => {
  const g = start('Realista', 500000)
  for (const amount of [500001, 0, -1, 1.01]) {
    const old = structuredClone(g)
    expect(() => run(g, { type: 'contribute', amount })).toThrow()
    expect(g).toEqual(old)
  }
  const action = { type: 'contribute', amount: 20000 } as const
  expect(() => run(create(player), action)).toThrow()
  run(g, { type: 'advance', hours: 360 })
  run(g, { type: 'expand', site: 1, amount: 400000 })
  expect(() => run(g, action)).toThrow(/matriz/)
  expect(g.personal).toBe(500000)
  check(g)
})
it('impede usar a dificuldade e o aporte em arquivo v8 mesmo com checksum recalculado', () => {
  function old(g: Game) {
    const { player, history, date } = encode(g)
    const data = { version: 8, player, history, date }
    let hash = 2166136261
    for (const c of JSON.stringify(data)) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619)
    return { ...data, checksum: (hash >>> 0).toString(16) }
  }
  expect(() => decode(old(start('Normal')))).toThrow(/Dificuldade/)
  const g = start(undefined, 10000)
  run(g, { type: 'contribute', amount: 10000 })
  expect(() => decode(old(g))).toThrow(/Aporte/)
})
it('mantém a margem ótima e o desempate da busca exaustiva para diferentes caixas e pedidos', () => {
  const g = start()
  for (let day = 0; day < 30; day++) {
    const cap = { ...bakery(g), cash: [0, 1750, 12345, 45000, 100000][day % 5] }
    let optimum = 0,
      best = [0, 0, 0]
    for (let x = 0; x <= cap.items[0].orders; x++)
      for (let y = 0; y <= cap.items[1].orders; y++)
        for (let z = 0; z <= cap.items[2].orders; z++) {
          const mix = [x, y, z],
            plan = evaluate(cap, mix)
          if (plan.valid && plan.margin > optimum) {
            optimum = plan.margin
            best = mix
          }
        }
    expect(optimize(cap)).toEqual({ best, optimum })
    run(g, { type: 'advance', hours: 12 })
  }
})
it('restaura uma carreira longa por etapas e rejeita o histórico adulterado', async () => {
  const g = decode(previous)
  for (let i = 0; i < 48; i++) run(g, { type: 'advance', hours: 360 })
  const data = encode(g)
  const progress: number[] = []
  const loaded = await restore(data, (p) => progress.push(p))
  expect(progress.every((p, i) => p >= 0 && p <= 100 && (!i || p >= progress[i - 1]))).toBe(true)
  expect(loaded).toEqual(g)
  await expect(restore({ ...data, checksum: 'x' }, () => {})).rejects.toThrow(/corrompido/)
})
