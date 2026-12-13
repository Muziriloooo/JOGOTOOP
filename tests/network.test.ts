import { localMarket } from '../src/systems/events'
import { expect, it } from 'vitest'
import { create, run, stock } from '../src/game/engine'
import { networkBalance, activeStore, stores } from '../src/systems/network'
import { statement } from '../src/systems/accounting'
import { decode, encode } from '../src/persistence/save'
import { value } from '../src/systems/inventory'
import legacy from './fixtures/carreira-v2.json'
import snapshot from './fixtures/resultado-v2.json'
import { contracted, negotiate, localQuote, channels, running } from '../src/systems/commercial'
import { growthEligible, schedule } from '../src/systems/credit'
import { capacity } from '../src/systems/employees'
import older from './fixtures/carreira-v1.json'
function start() {
  const g = create({ name: 'Iara', age: 22, profile: 1, look: 2, seed: 42 })
  run(g, { type: 'lease', name: 'Pomar', site: 1 })
  run(g, { type: 'place', kind: 'Caixa', cell: 0 })
  run(g, { type: 'place', kind: 'Prateleira', cell: 4 })
  run(g, { type: 'mix', qty: 100, remote: false })
  run(g, { type: 'hire', id: 0 })
  run(g, { type: 'toggle' })
  run(g, { type: 'advance', hours: 360 })
  return g
}
it('elimina repasses e preserva capital e resultado ao abrir filial', () => {
  const g = start()
  run(g, { type: 'buy', id: 1, qty: 40 })
  const before = networkBalance(g)
  run(g, { type: 'expand', site: 0, amount: 600000 })
  const branch = activeStore(g)
  expect(branch.book.balances.cash).toBe(600000)
  expect(networkBalance(g)).toEqual(before)
  expect(networkBalance(g, 0)).toEqual(g.months[0])
  run(g, { type: 'place', kind: 'Prateleira', cell: 4 })
  run(g, { type: 'place', kind: 'Caixa', cell: 0 })
  run(g, { type: 'visit', site: 1 })
  const prev = networkBalance(g)
  run(g, { type: 'transfer', site: 0, amount: 5000 })
  run(g, { type: 'ship', site: 0, id: 1, qty: 30 })
  expect(networkBalance(g)).toEqual(prev)
  expect(stock(branch)).toBe(30)
  expect(statement(networkBalance(g)).net).toBe(statement(before).net)
  expect(() => run(g, { type: 'ship', site: 0, id: 1, qty: 40 })).toThrow()
  expect(() => run(g, { type: 'expand', site: 0, amount: 400000 })).toThrow()
  run(g, { type: 'visit', site: 0 })
  expect(() => run(g, { type: 'toggle' })).toThrow()
  expect(() => run(g, { type: 'hire', id: 0 })).toThrow()
  run(g, { type: 'hire', id: 1 })
  run(g, { type: 'toggle' })
  run(g, { type: 'advance', hours: 360 })
  expect(branch.units).toBeGreaterThan(0)
  for (const shop of stores(g)) {
    expect(shop.hour).toBe(720)
    expect(shop.book.balances.stock).toBe(shop.products.reduce((s, p) => s + value(p.lots), 0))
  }
  const s = statement(networkBalance(g))
  expect(s.assets).toBe(s.liabilities + s.equity)
  expect(decode(encode(g))).toEqual(g)
})
it('reproduz o histórico v2 com viagem em trânsito', () => {
  const g = decode(legacy)
  expect(g).toMatchObject(snapshot)
  expect(stores(g)).toHaveLength(1)
  run(g, { type: 'advance', hours: 36 })
  expect(g.received).toBe(165)
})

it('negocia desconto, recusa excesso e liquida a prazo com multa uma única vez', () => {
  const g = decode(older)
  run(g, { type: 'toggle' })
  const proposal = { type: 'contract' as const, minimum: 150, discount: 20, deferred: true }
  const { ceiling, status } = negotiate(g, proposal)
  expect(status).toBe('refused')
  expect(() => run(g, proposal)).toThrow()
  expect(negotiate(g, { ...proposal, discount: ceiling + 1 }).status).toBe('counter')
  const list = localQuote(g, 1)
  run(g, { ...proposal, discount: ceiling })
  const unit = localQuote(g, 1)
  expect(unit).toBeLessThan(list)
  const a = g.book.balances,
    cash = a.cash
  run(g, { type: 'buy', id: 1, qty: 100 })
  expect(a.cash).toBe(cash)
  expect(a.suppliers).toBe(-100 * unit)
  const copy = decode(encode(g))
  const second = localQuote(copy, 2)
  run(copy, { type: 'buy', id: 2, qty: 100 })
  expect(copy.book.balances.suppliers).toBe(-350000)
  expect(copy.book.balances.cash).toBe(cash + 350000 - (unit + second) * 100)
  expect(g.contract?.saved).toBe(100 * (list - unit))
  expect(() => run(g, { ...proposal, discount: 1 })).toThrow()
  run(g, { type: 'advance', hours: 359 })
  expect(contracted(g)).toBeTruthy()
  expect(a.penalties).toBe(0)
  const before = a.cash
  run(g, { type: 'advance', hours: 1 })
  expect(contracted(g)).toBeNull()
  expect(a.suppliers).toBe(0)
  expect(a.cash).toBe(before - unit * 100 - 10000)
  run(g, { type: 'advance', hours: 1 })
  expect(a.penalties).toBe(10000)
  expect(decode(encode(g))).toEqual(g)
})
it('só compras da Serra contam para o contrato e o histórico melhora a proposta', () => {
  const g = decode(older)
  run(g, { type: 'toggle' })
  const offer = { type: 'contract' as const, minimum: 150, discount: 1, deferred: false }
  const ceiling = negotiate(g, offer).ceiling
  run(g, offer)
  run(g, { type: 'order', id: 1, qty: 30 })
  expect(g.contract?.volume).toBe(0)
  run(g, { type: 'mix', qty: 50, remote: false })
  run(g, { type: 'advance', hours: 360 })
  expect(g.fulfilled).toBe(1)
  expect(g.book.balances.penalties).toBe(0)
  expect(negotiate(g, offer).ceiling).toBe(ceiling + 1)
})
it.each([0, 1])('campanha %i apropria por hora e mede demanda incremental', (channel) => {
  const g = decode(older)
  run(g, { type: 'buy', id: 0, qty: 160 })
  const a = g.book.balances,
    budget = channels[channel].budget,
    cash = a.cash
  run(g, { type: 'campaign', id: 0, channel })
  expect(a.advance).toBe(budget)
  expect(a.cash).toBe(cash - budget)
  expect(() => run(g, { type: 'campaign', id: 1, channel })).toThrow()
  run(g, { type: 'advance', hours: 42 })
  const ad = g.campaigns[0]
  expect(ad.sold).toBeGreaterThan(0)
  expect(ad.revenue).toBe(ad.sold * g.products[0].price)
  expect(a.marketing).toBe(budget / 2)
  const sales = ad.sold
  run(g, { type: 'toggle' })
  run(g, { type: 'advance', hours: 42 })
  expect(ad.sold).toBe(sales)
  expect(a.marketing).toBe(budget)
  expect(a.advance).toBe(0)
  expect(running(g)).toBeNull()
  expect(decode(encode(g))).toEqual(g)
})
it.each(['sac', 'price'] as const)(
  'quita %s conforme tabela sem reconhecer receita no saque',
  (plan) => {
    const g = create({ name: 'Lucas', profile: 0, look: 0, age: 30, seed: 42 })
    run(g, { type: 'lease', site: 0, name: 'Sol' })
    expect(() => run(g, { type: 'finance', plan })).toThrow()
    run(g, { type: 'place', cell: 0, kind: 'Caixa' })
    run(g, { type: 'place', cell: 1, kind: 'Prateleira' })
    run(g, { type: 'mix', remote: false, qty: 100 })
    run(g, { type: 'toggle' })
    run(g, { type: 'advance', hours: 360 })
    run(g, { type: 'toggle' })
    expect(growthEligible(g)).toBe(true)
    const a = g.book.balances,
      cash = a.cash
    run(g, { type: 'finance', plan })
    expect(a.cash - cash).toBe(1000000)
    expect(statement(a, g.months.at(-1)).net).toBe(0)
    expect(() => run(g, { type: 'finance', plan })).toThrow()
    run(g, { type: 'advance', hours: 360 })
    expect(a.interest).toBe(0)
    const rows = schedule(plan)
    expect(rows[0].interest).toBe(plan === 'sac' ? 16000 : 19000)
    expect(rows[0].total === rows[1].total).toBe(plan === 'price')
    for (const row of rows) {
      run(g, { type: 'advance', hours: 360 })
      expect(a.loan).toBe(0 - row.balance)
    }
    expect(a.loan).toBe(0)
    expect(a.interest).toBe(plan === 'sac' ? 88000 : 127758)
    expect(growthEligible(g)).toBe(false)
    expect(decode(encode(g))).toEqual(g)
  },
)
it('preserva centavos na média móvel, vagas reservadas e treinamento nos três bairros', () => {
  const g = create({ name: 'Ana', profile: 0, look: 0, age: 30, seed: 65 })
  run(g, { type: 'lease', site: 2, name: 'Sol', method: 'Média móvel' })
  run(g, { type: 'place', cell: 1, kind: 'Prateleira' })
  run(g, { type: 'buy', id: 0, qty: 51 })
  run(g, { type: 'advance', hours: 360 })
  run(g, { type: 'buy', id: 0, qty: 50 })
  run(g, { type: 'hire', id: 0 })
  run(g, { type: 'train', id: 0 })
  expect(() => run(g, { type: 'train', id: 0 })).toThrow()
  run(g, { type: 'expand', site: 0, amount: 650000 })
  const branch = activeStore(g)
  run(g, { type: 'place', cell: 1, kind: 'Prateleira' })
  run(g, { type: 'place', cell: 2, kind: 'Caixa' })

  run(g, { type: 'order', id: 1, qty: 240 })
  run(g, { type: 'visit', site: 2 })
  expect(() => run(g, { type: 'ship', id: 0, qty: 61, site: 0 })).toThrow()
  const before = networkBalance(g)
  run(g, { type: 'ship', id: 0, qty: 37, site: 0 })
  expect(networkBalance(g)).toEqual(before)
  run(g, { type: 'relocate', id: 0, site: 0 })
  expect(capacity(branch)).toBe(3)
  expect(capacity(g)).toBe(1)
  run(g, { type: 'expand', site: 1, amount: 400000 })
  run(g, { type: 'visit', site: 0 })
  run(g, { type: 'toggle' })
  expect(() => run(g, { type: 'relocate', site: 1, id: 0 })).toThrow()
  run(g, { type: 'advance', hours: 360 })
  for (const shop of stores(g)) {
    expect(shop.book.balances.stock).toBe(shop.products.reduce((s, p) => s + value(p.lots), 0))
    const s = statement(shop.book.balances, shop.months[0])
    expect(s.assets).toBe(s.liabilities + s.equity)
    expect(s.change).toBe(s.investing + s.financing + s.operating + s.transfers)
  }
  expect(decode(encode(g))).toEqual(g)
})
it('rejeita expansão prematura ou sem caixa sem alterar a carreira', () => {
  const g = create({ name: 'Ana', profile: 0, look: 0, age: 30, seed: 65 })
  run(g, { type: 'lease', site: 1, name: 'Sol' })
  expect(() => run(g, { type: 'expand', site: 0, amount: 400000 })).toThrow(/primeiro mês/)
  run(g, { type: 'advance', hours: 360 })
  const before = structuredClone(g)
  expect(() => run(g, { type: 'expand', site: 0, amount: 2000000 })).toThrow(/Caixa/)
  expect(g).toEqual(before)
})
it('preserva o fechamento anterior ao expandir no meio do mês e reproduz os eventos locais', () => {
  const g = decode(older)
  const past = networkBalance(g, 0)
  run(g, { type: 'expand', site: 2, amount: 550000 })
  expect(networkBalance(g, 0)).toEqual(past)
  const branch = activeStore(g)
  const events = new Set<string>()
  for (let i = 0; i < 12; i++) {
    events.add(localMarket(branch)[0])
    run(g, { type: 'advance', hours: 360 })
    const s = statement(networkBalance(g, i + 1), networkBalance(g, i))
    expect(s.net).toBe(
      stores(g).reduce((sum, u) => sum + statement(u.months[i + 1], u.months[i]).net, 0),
    )
    expect(s.transfers).toBe(0)
  }
  expect(events.size).toBeGreaterThan(1)
  const replay = decode(encode(g))
  expect(localMarket(activeStore(replay))).toEqual(localMarket(branch))
  expect(replay).toEqual(g)
})
