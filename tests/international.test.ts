import { assignment, jobCount } from '../src/systems/curriculum'
import { expect, it } from 'vitest'
import { create, run, type Action, type Game } from '../src/game/engine'
import { decode, encode } from '../src/persistence/save'
import { statement, type Balance } from '../src/systems/accounting'
import { available, networkBalance } from '../src/systems/network'
import { count, value } from '../src/systems/inventory'
import { nextArrival, reserved } from '../src/systems/logistics'
import {
  fx,
  offer,
  markets,
  shipment,
  convert,
  inventory,
  directors,
} from '../src/systems/international'
import group from '../examples/Grupo-Ipe.json'
import global from '../examples/Ipe-Global.json'
import original from './fixtures/resultado-v6.json'

const start = (method: Game['method'] = 'PEPS', seed = 42) => {
  const g = create({ name: 'Lia', seed, profile: 0, look: 0, age: 18 })
  run(g, { type: 'lease', site: 0, method, name: 'Mercado' })
  run(g, { type: 'place', kind: 'Prateleira', cell: 0 })
  return g
}
const advance = (g: Game, hours = 360) => run(g, { type: 'advance', hours })
function reject(g: Game, a: Action) {
  const before = structuredClone(g)
  expect(() => run(g, a)).toThrow()
  expect(g).toEqual(before)
}
function balance(a: Balance) {
  const s = statement(a)
  expect(s.assets).toBe(s.liabilities + s.equity)
  expect(a.cash).toBeGreaterThanOrEqual(0)
  expect(Object.values(a).every(Number.isSafeInteger)).toBe(true)
  expect(Object.values(a).reduce((sum, n) => sum + n, 0)).toBe(0)
}
function check(g: Game) {
  balance(g.book.balances)
  const all = networkBalance(g)
  balance(all)
  expect(all.internalCash).toBe(0)
  expect(all.internalStock).toBe(0)
  expect(available(g)).toBeGreaterThanOrEqual(0)
  expect(g.products.reduce((s, p) => s + value(p.lots), 0)).toBe(g.book.balances.stock)
  for (const o of g.world.offices) {
    balance(o.book.balances)
    expect(o.book.balances.stock).toBe(o.lots.reduce((s, l) => s + value(l), 0))
    expect(o.book.balances.transit).toBe(o.cargo?.cost ?? 0)
  }
}
const buy = { type: 'import', id: 1, qty: 71, market: 0, lock: false } as const
const sell = { type: 'export', id: 0, qty: 30, market: 2, lock: false } as const
const open = { type: 'overseas', market: 0, amount: 100000 } as const
const send = { type: 'supplyAbroad', id: 0, market: 0, qty: 40 } as const
it('preserva a holding, a carteira e os saldos da versão 6', () => {
  const g = decode(group)
  expect({
    balances: networkBalance(g),
    market: g.exchange,
    holding: g.group.name,
    hour: g.hour,
  }).toMatchObject(original)
  expect(encode(g).version).toBe(8)
  expect(decode(encode(g))).toEqual(g)
  check(g)
})
it('usa o mesmo euro em Portugal e Alemanha, com fretes e prazos próprios', () => {
  const g = start()
  for (let h = 0; h < 720; h += 12) expect(fx(42, 3, h)).toBe(fx(42, 4, h))
  expect(offer(g, 3, 0, 30, true, false).freight).not.toBe(offer(g, 4, 0, 30, true, false).freight)
  expect(offer(g, 3, 0, 30, true, false).factory).toBeNull()
  run(g, { type: 'plant', site: 0, model: 0 })
  expect(offer(g, 3, 0, 30, true, false).factory).toBeGreaterThan(0)
})
it.each(markets.map((_, i) => i))(
  'reconhece dívida, frete, seguro, tarifa, variação e recebimento • mercado %i',
  (market) => {
    const g = start(),
      a = g.book.balances,
      cash = a.cash,
      q = offer(g, market, buy.id, buy.qty, true, false)
    run(g, { ...buy, market })
    expect(a.cash).toBe(cash - q.extra)
    expect(a.foreignDue).toBe(-q.original)
    expect(a.transit).toBe(q.original + q.freight + q.insurance + q.duty)
    expect(reserved(g, buy.id)).toBe(71)
    expect(nextArrival(g)).toBe(q.due)
    advance(g, q.due - 1)
    expect(count(g.products[buy.id].lots)).toBe(0)
    advance(g, 1)
    const paid = convert(q.foreign, fx(g.player.seed, market, g.hour))
    expect(a.cash).toBe(cash - q.extra - paid)
    expect(statement(a).fxResult).toBe(q.original - paid)
    expect(a).toMatchObject({ stock: q.cost, foreignDue: 0, transit: 0 })
    expect(count(g.products[buy.id].lots)).toBe(71)
    expect(g.world.settlements).toHaveLength(1)
    check(g)
  },
)
it('reserva espaço compartilhado e rejeita excesso ou sobreposição sem efeitos', () => {
  const g = start()
  run(g, buy)
  reject(g, buy)
  reject(g, { type: 'order', id: 0, qty: 230 })
  reject(g, { type: 'mix', qty: 77, remote: false })
  run(g, { type: 'buy', id: 2, qty: 229 })
  expect(available(g)).toBe(0)
  advance(g, 36)
  reject(g, buy)
  check(g)
})
it('converte saldo impago em dívida em reais sem liberar uma nova importação', () => {
  const g = start()
  run(g, { type: 'invest', owner: 'company', amount: 1910000 })
  run(g, buy)
  advance(g, 36)
  expect(g.book.balances.cash).toBe(0)
  expect(g.book.balances.due).toBeLessThan(0)
  expect(g.book.balances.foreignDue).toBe(0)
  reject(g, buy)
  advance(g, 324)
  expect(g.book.balances.due).toBe(0)
  check(g)
})
it.each(['PEPS', 'Média móvel'] as const)(
  'expede pelo custo de %s e liquida somente uma vez',
  (method) => {
    const g = start(method)
    reject(g, sell)
    run(g, { type: 'buy', id: 0, qty: 10 })
    advance(g, 12)
    run(g, { type: 'buy', id: 0, qty: 40 })
    const a = g.book.balances,
      cash = a.cash,
      q = offer(g, 2, 0, 30, false, false)
    run(g, sell)
    expect(a.cost).toBe(q.basis)
    expect(a.sales).toBe(-q.original)
    expect(a.cash).toBe(cash - q.extra)
    expect(a.receivable).toBe(q.original)
    reject(g, sell)
    advance(g, 72)
    expect(a.receivable).toBe(0)
    expect(a.cash).toBe(cash - q.extra + convert(q.foreign, fx(42, 2, g.hour)))
    const end = { ...a }
    advance(g, 12)
    expect(a).toEqual(end)
    check(g)
  },
)
it('protege os dois contratos sem reconhecer variação e separa taxa e estoque', () => {
  const g = start()
  run(g, { type: 'buy', id: 0, qty: 30 })
  const i = offer(g, 0, 1, 71, true, true),
    e = offer(g, 2, 0, 30, false, true)
  run(g, { ...buy, lock: true })
  run(g, { ...sell, lock: true })
  advance(g, 72)
  expect(g.book.balances).toMatchObject({
    fxResult: 0,
    stock: i.cost,
    fees: i.fee + e.fee,
    foreignDue: 0,
    receivable: 0,
  })
  expect(g.world.settlements.map((s) => s.paid)).toEqual([e.original, i.original])
  check(g)
})
it('separa a variação do fechamento daquela da liquidação e restaura contratos em viagem', () => {
  const g = start()
  advance(g, 337)
  run(g, { type: 'buy', id: 0, qty: 30 })
  run(g, buy)
  run(g, sell)
  const i = g.world.incoming!,
    e = g.world.outgoing!
  advance(g, 23)
  const debt = convert(i.foreign, fx(42, 0, 360)),
    claim = convert(e.foreign, fx(42, 2, 360))
  expect(g.months[0]).toMatchObject({ foreignDue: -debt, receivable: claim, transit: i.cost })
  expect(statement(g.months[0]).fxResult).toBe(i.original - debt + claim - e.original)
  const restored = decode(encode(g))
  advance(g, 49)
  advance(restored, 49)
  expect(restored).toEqual(g)
  expect(statement(g.book.balances, g.months[0]).fxResult).toBe(debt - i.current + e.current - claim)
  check(g)
})
it.each(['PEPS', 'Média móvel'] as const)(
  'consolida aportes, mercadorias e caixa da filial • %s',
  (method) => {
    const g = start(method)
    reject(g, open)
    reject(g, send)
    advance(g)
    const before = networkBalance(g)
    run(g, open)
    reject(g, open)
    run(g, { type: 'buy', id: 0, qty: 90 })
    const original = networkBalance(g)
    expect(statement(original, before).net).toBe(-markets[0].setup)
    const q = shipment(g, 0, 0, 40)
    run(g, send)
    reject(g, send)
    const inFlight = networkBalance(g)
    expect(inFlight.sales).toBe(original.sales)
    expect(inFlight.stock + inFlight.transit).toBe(original.stock)
    expect(inFlight.cash).toBe(original.cash - q.price)
    run(g, { type: 'remit', market: 0, back: false, amount: 30000 })
    run(g, { type: 'remit', market: 0, back: true, amount: 15000 })
    expect(networkBalance(g)).toEqual(inFlight)
    advance(g, 36)
    const o = g.world.offices[0]
    expect(inventory(o)).toBe(40)
    expect(o.units).toBe(0)
    run(g, { type: 'markup', market: 0, percent: 110 })
    advance(g, 12)
    expect(o.units).toBeGreaterThan(0)
    expect(o.book.balances.sales).toBeLessThan(0)
    check(g)
    advance(g, 312)
    expect(networkBalance(g, 0)).toEqual(before)
    expect(networkBalance(g, 1)).toEqual(networkBalance(g))
    expect(decode(encode(g))).toEqual(g)
  },
)
it('exige mandato, respeita orçamento, permite revogar e encerra após 30 dias', () => {
  const g = start(),
    board = g.world.board
  const contract = { type: 'appoint', director: 0 } as const
  const delegate = { type: 'delegate', market: 0, id: 0, limit: 11000 } as const
  reject(g, contract)
  advance(g)
  run(g, open)
  run(g, { type: 'buy', id: 0, qty: 150 })
  run(g, { type: 'board', role: 2 })
  reject(g, delegate)
  run(g, contract)
  reject(g, contract)
  run(g, delegate)
  run(g, { type: 'revoke' })
  advance(g, 12)
  expect(board.loads).toBe(0)
  run(g, delegate)
  reject(g, delegate)
  advance(g, 180)
  expect(board.loads).toBe(1)
  expect(board.mandate!.spent).toBeLessThanOrEqual(delegate.limit)
  expect(board.log.some((e) => e.text.includes('Limite'))).toBe(true)
  advance(g, 168)
  expect(board).toMatchObject({ director: -1, mandate: null })
  expect(g.book.balances).toMatchObject({ advance: 0, pay: directors[0].pay })
  check(g)
})
it('mantém estoque de segurança da matriz e registra impedimento no conselho', () => {
  const g = start()
  advance(g)
  run(g, open)
  run(g, { type: 'buy', id: 0, qty: 60 })
  run(g, { type: 'board', role: 0 })
  run(g, { type: 'appoint', director: 0 })
  run(g, { type: 'delegate', market: 0, id: 0, limit: 100000 })
  advance(g, 12)
  expect(g.world.board.loads).toBe(0)
  expect(g.world.board.log[0].text).toContain('Reserva')
})
it('reproduz três anos de câmbio, controle e dívida local sem duplicar resultados', () => {
  const g = decode(global)
  for (let i = 0; i < 36; i++) {
    advance(g)
    check(g)
    balance(networkBalance(g, g.months.length - 1))
  }
  expect(g.world).toMatchObject({ imported: 60, exported: 25 })
  expect(g.world.offices[0].book.balances.due).toBeLessThan(0)
  expect(networkBalance(decode(encode(g)))).toEqual(networkBalance(g))
})

it('mantém as seis filiais em atividade e elimina repasses no balanço consolidado', () => {
  const seed = 8787
  const g = create({ name: 'Pedro', profile: 0, age: 25, look: 1, seed })
  for (let id = 0; id < jobCount; id++) run(g, { type: 'work', id, answer: assignment(id, seed).answer })
  run(g, { type: 'lease', site: 0, name: 'Mercados', method: 'Média móvel' })
  run(g, { type: 'place', cell: 0, kind: 'Prateleira' })
  advance(g)
  for (const [market] of markets.entries()) {
    run(g, { ...open, market })
    run(g, { type: 'buy', id: market % 3, qty: 30 })
    run(g, { ...send, market, id: market % 3, qty: 30 })
  }
  advance(g)
  const saved = decode(encode(g))
  expect(saved.world.offices.map((o) => o.units)).toEqual([30, 30, 30, 30, 30, 30])
  expect(networkBalance(saved)).toEqual(networkBalance(g))
  check(saved)
})
