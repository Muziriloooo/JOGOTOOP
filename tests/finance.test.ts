import { expect, it } from 'vitest'
import { create, run, type Game, type Action } from '../src/game/engine'
import { statement, blank, type Balance } from '../src/systems/accounting'
import { decode, encode } from '../src/persistence/save'
import { networkBalance } from '../src/systems/network'
import { quote, fee, portfolio, rate, securities } from '../src/systems/exchange'
import { firms, valuation, lotOffer } from '../src/systems/holding'
import { assignment, jobCount } from '../src/systems/curriculum'
import { project } from '../src/systems/valuation'
import old from '../examples/Academia-Ipe.json'
import snapshot from './fixtures/resultado-v5.json'
import example from '../examples/Grupo-Ipe.json'

function start(reserve = 0, seed = 42) {
  const g = create({ name: 'Ivo', look: 1, profile: 0, age: 21, seed })
  run(g, { type: 'lease', name: 'Vila', site: 0, reserve })
  return g
}
const advance = (g: Game, hours = 360) => run(g, { type: 'advance', hours })
const register = (g: Game) => run(g, { type: 'holding', name: 'Grupo Leste' })
const audit = (g: Game, id = 0) => run(g, { type: 'audit', id })
const acquire = (g: Game, id = 0, bid = 100) => run(g, { type: 'acquire', id, bid })
function reject(g: Game, a: Action) {
  const before = structuredClone(g)
  expect(() => run(g, a)).toThrow()
  expect(g).toEqual(before)
}
function balanced(a: Balance, start = blank()) {
  const r = statement(a, start)
  expect(r.assets).toBe(r.liabilities + r.equity)
  expect(a.cash).toBeGreaterThanOrEqual(0)
  expect(Object.values(a).every(Number.isSafeInteger)).toBe(true)
  expect(Object.values(a).reduce((s, v) => s + v, 0)).toBe(0)
  expect(r.operating + r.investing + r.financing + r.transfers).toBe(r.change)
}
function verify(g: Game) {
  const a = g.book.balances,
    all = networkBalance(g)
  balanced(a)
  balanced(all)
  expect(a.portfolio).toBe(portfolio(g, 'company'))
  expect(all.stake).toBe(0)
  expect(all.equityIncome).toBe(0)
  const subs = g.group.companies.filter((c) => c.status === 'controlled')
  for (const c of subs) balanced(c.book.balances)
  expect(all.cash).toBe(
    a.cash +
      subs.reduce((s, c) => s + c.book.balances.cash, 0) +
      g.branches.reduce((s, u) => s + u.book.balances.cash, 0),
  )
  expect(statement(all).equity).toBe(
    statement(a).equity + g.branches.reduce((s, u) => s + statement(u.book.balances).equity, 0),
  )
}
it('mantém o balanço v5, capítulos, remessa e abertura sem reserva', () => {
  const g = decode(old)
  expect({ balances: networkBalance(g), academy: g.academy, hour: g.hour }).toMatchObject(snapshot)
  expect(g.personal).toBe(0)
  expect(encode(g).version).toBe(8)
  advance(g, 90)
  expect(g.branches[0].academy.sale).toBeTruthy()
  expect(decode(encode(g))).toEqual(g)
})
it('separa carteiras, cobra as duas taxas e limita volume combinado sem efeito na rejeição', () => {
  const g = start(300000)
  const q = quote(g, 0),
    gross = q.price * 10
  expect(g.book.balances.capital).toBe(-1700000)
  const buy = { type: 'trade', qty: 10, id: 0, owner: 'person', sell: false } as const
  const old = structuredClone(g.book)
  run(g, buy)
  expect(g.personal).toBe(300000 - gross - fee(gross))
  expect(g.book).toEqual(old)
  reject(g, { ...buy, owner: 'company', sell: true })
  reject(g, { ...buy, owner: 'company', qty: q.limit })
  run(g, { ...buy, sell: true })
  expect(g.personal).toBe(300000 - 2 * fee(gross))
  run(g, { ...buy, owner: 'company', qty: q.limit - 20 })
  reject(g, { ...buy, qty: 1 })
  advance(g, 12)
  expect(g.exchange.volume[0]).toBe(0)
  verify(g)
})
it('reserva permanece fora da empresa e não financia compras sem caixa', () => {
  const g = start(0)
  reject(g, { type: 'invest', owner: 'person', amount: 10000 })
  reject(g, { type: 'trade', id: 0, qty: 1, owner: 'person', sell: false })
  reject(g, { type: 'invest', owner: 'company', amount: 3000000 })
})
it('apropria juros por dia inteiro e credita apenas no vencimento exato após um fechamento', () => {
  const g = start(100000)
  advance(g, 7)
  const r = rate(g)
  for (const owner of ['person', 'company'] as const) run(g, { type: 'invest', owner, amount: 100000 })
  reject(g, { type: 'invest', owner: 'company', amount: 20000 })
  advance(g, 11)
  expect(g.book.balances.accrual).toBe(0)
  advance(g, 342)
  const m = g.months[0],
    s = statement(m)
  expect(m.accrual).toBe(Math.round((10 * r * 29) / 30))
  expect(s.investing).toBe(-100000)
  expect(s.operating).toBe(-81000)
  advance(g, 7)
  expect(g.personal).toBe(100000 + 10 * r)
  expect(g.book.balances).toMatchObject({ deposit: 0, accrual: 0, income: -10 * r })
  expect(statement(g.book.balances, m)).toMatchObject({ investing: 100000, operating: 10 * r })
  reject(g, { type: 'redeem', owner: 'company' })
  verify(g)
})
it('o resgate antecipado pode resultar em perda', () => {
  const g = start()
  run(g, { type: 'invest', owner: 'company', amount: 100000 })
  run(g, { type: 'redeem', owner: 'company' })
  expect(statement(g.book.balances).net).toBe(-1000)
  expect(g.exchange.company.realized).toBe(-1000)
})
it.each([0, 42, 901])(
  'marca a mercado sem gerar caixa e confere cupons e vendas parciais • %i',
  (seed) => {
    const g = start(0, seed)
    let gross = 0,
      fees = 0
    for (const [id] of securities.entries()) {
      const amount = quote(g, id).price * 3
      gross += amount
      fees += fee(amount)
      run(g, { type: 'trade', id, qty: 3, owner: 'company', sell: false })
    }
    advance(g, 360)
    expect(statement(g.months[0])).toMatchObject({
      investing: -gross,
      operating: -81000 - fees + 3 * (48 + 65),
    })
    for (let i = 0; i < 2; i++) advance(g)
    verify(g)
    const w = g.exchange.company
    expect(w.dividends).toBeGreaterThanOrEqual(9 * (48 + 65))
    const before = g.book.balances.cash
    for (const [id] of securities.entries())
      for (const qty of [1, 2]) run(g, { type: 'trade', id, qty, owner: 'company', sell: true })
    expect(g.book.balances.cash).toBeGreaterThan(before)
    expect(g.book.balances.portfolio).toBe(0)
    expect(w.realized).toBe(-g.book.balances.variation - g.book.balances.fees)
    expect(w.positions.every((p) => !p.qty && !p.cost)).toBe(true)
    verify(g)
    expect(decode(encode(g))).toEqual(g)
  },
)
it('nega proposta sem auditoria, preço insuficiente, compra duplicada e relatório vencido', () => {
  const g = start()
  reject(g, { type: 'audit', id: 0 })
  register(g)
  reject(g, { type: 'acquire', id: 0, bid: 100 })
  audit(g)
  reject(g, { type: 'audit', id: 0 })
  reject(g, { type: 'acquire', id: 0, bid: 90 })
  advance(g)
  reject(g, { type: 'acquire', id: 0, bid: 100 })
  audit(g)
  acquire(g)
  reject(g, { type: 'acquire', id: 0, bid: 100 })
  reject(g, { type: 'dividend', id: 0, amount: 10 })
  reject(g, { type: 'merge', id: 0 })
  reject(g, { type: 'dispose', id: 0 })
  verify(g)
})
it('elimina a participação, equivalência, aportes e dividendos sem alterar o consolidado', () => {
  const g = start()
  register(g)
  audit(g)
  const before = { ...g.book.balances }
  const v = valuation(g, 0)
  acquire(g, 0, v.floor)
  const paid = g.group.companies[0].price
  expect(statement(networkBalance(g), before)).toMatchObject({
    investing: firms[0].cash - paid,
    operating: 0,
    net: 0,
  })
  advance(g)
  const net = valuation(g, 0).profit
  expect(net).toBeGreaterThan(0)
  expect(statement(g.book.balances).equityIncome).toBe(net)
  const all = networkBalance(g)
  expect(all.services).toBe(g.group.companies[0].book.balances.services)
  run(g, { type: 'inject', id: 0, amount: 23000 })
  expect(networkBalance(g)).toEqual(all)
  reject(g, { type: 'dividend', id: 0, amount: net + 1 })
  run(g, { type: 'dividend', id: 0, amount: net })
  expect(networkBalance(g)).toEqual(all)
  expect(valuation(g, 0).available).toBe(0)
  verify(g)
})
it.each(['merge', 'dispose'] as const)(
  'encerra uma controlada, preserva demonstrações e reproduz %s',
  (type) => {
    const g = decode(example),
      previous = networkBalance(g, 0),
      before = networkBalance(g),
      v = valuation(g, 0)
    const cash = g.group.companies[0].book.balances.cash
    run(g, { type, id: 0 })
    verify(g)
    expect(networkBalance(g, 0)).toEqual(previous)
    const s = statement(networkBalance(g), before)
    expect(s.net).toBe(type === 'merge' ? -v.integration : v.sell - v.carrying)
    expect(s.investing).toBe(type === 'merge' ? 0 : v.sell - cash)
    expect(g.book.balances.stake).toBe(0)
    reject(g, { type, id: 0 })
    const old = g.book.balances.services
    advance(g)
    expect(g.book.balances.services < old).toBe(type === 'merge')
    expect(decode(encode(g))).toEqual(g)
    verify(g)
  },
)
it('liquidação respeita prateleiras, custo do estoque e limite por trimestre', () => {
  const g = start()
  register(g)
  reject(g, { type: 'liquidation' })
  run(g, { type: 'place', kind: 'Prateleira', cell: 0 })
  const lot = lotOffer(g)
  run(g, { type: 'liquidation' })
  expect(g.book.balances.stock).toBe(lot.total)
  reject(g, { type: 'liquidation' })
  expect(g.serraUnits).toBe(0)
  for (let m = 0; m < 3; m++) advance(g)
  run(g, { type: 'liquidation' })
  verify(g)
})
it('consolida duas controladas e uma filial por três anos com prejuízos e recuperação', () => {
  const g = create({ name: 'Lia', look: 1, profile: 0, age: 24, seed: 42 })
  for (let id = 0; id < jobCount; id++) run(g, { type: 'work', id, answer: assignment(id, 42).answer })
  run(g, { type: 'lease', name: 'Leste', site: 0 })
  register(g)
  audit(g)
  acquire(g)
  advance(g)
  audit(g, 1)
  acquire(g, 1)
  run(g, { type: 'expand', site: 1, amount: 400000 })
  run(g, { type: 'trade', owner: 'company', id: 0, qty: 1, sell: false })
  for (let m = 1; m < 36; m++) {
    advance(g)
    verify(g)
    balanced(networkBalance(g, m), networkBalance(g, m - 1))
  }
  expect(networkBalance(decode(encode(g)))).toEqual(networkBalance(g))
})
it('calcula TIR, ROI, VPL, payback e sensibilidade de um fluxo uniforme', () => {
  expect(project(10000, 5500, 2, 0)).toMatchObject({ npv: 1000, payback: 2, discounted: 2, roi: 0.1 })
  expect(project(10000, 11000, 1, 1000).irr).toBeCloseTo(0.1)
  expect(project(800000, 85000, 12, 100).npv).toBe(156682)
  expect(project(800000, 68000, 12, 100).npv).toBe(-34655)
})

it('distribui lucro ao titular uma vez, sem alterar o resultado ou o mês encerrado', () => {
  const g = decode(example)
  const previous = networkBalance(g, 0),
    before = networkBalance(g),
    p = g.personal
  reject(start(), { type: 'payout', amount: 1 })
  const amt = 100000
  run(g, { type: 'payout', amount: amt })
  expect(g.personal).toBe(p + amt)
  const after = networkBalance(g)
  expect(statement(after, before)).toMatchObject({ net: 0, operating: 0, financing: -amt })
  expect(statement(after).equity).toBe(statement(before).equity - amt)
  expect(networkBalance(g, 0)).toEqual(previous)
  reject(g, { type: 'payout', amount: statement(previous).retained })
  expect(decode(encode(g))).toEqual(g)
})
