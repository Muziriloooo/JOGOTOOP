import { expect, it } from 'vitest'
import { create, run, type Game } from '../src/game/engine'
import { decode, encode } from '../src/persistence/save'
import { assignment, courses, jobCount } from '../src/systems/curriculum'
import { cases } from '../src/systems/cases'
import { skills, campaign, experience, million } from '../src/systems/academy'
import { obligations, projection, coach, specialists } from '../src/systems/advisors'
import { statement } from '../src/systems/accounting'
import { activeStore, networkBalance, stores } from '../src/systems/network'
import { count, takeLots, value } from '../src/systems/inventory'
import academySave from '../examples/Academia-Ipe.json'
import { deliveredCost } from '../src/systems/logistics'
import factory from '../examples/Fabrica-Ipe.json'
import snapshot from './fixtures/resultado-v4.json'
const newGame = () => create({ name: 'Bento', profile: 0, look: 0, age: 20, seed: 42 })
const lease = (g: Game) => run(g, { type: 'lease', site: 0, name: 'Bento' })
const advance = (g: Game, hours: number) => run(g, { type: 'advance', hours })
it('reproduz a rede v4 com fábrica e viagem, sem alterar o balanço', () => {
  const g = decode(factory)
  expect(g).toMatchObject(snapshot)
  expect(g.academy.jobs).toBe(0)
  expect(encode(g).version).toBe(6)
  expect(g.branches[0].cargo?.receipt.qty).toBe(68)
  advance(g, 2)
  expect(g.branches[0].academy.delivery?.qty).toBe(68)
  expect(g.branches[0].academy.sale).toBeNull()
  advance(g, 300)
  const sale = g.branches[0].academy.sale!
  expect(sale.delivery.qty).toBe(68)
  expect(
    g.branches[0].book.journal.some(
      (j) => j.hour === sale.hour && j.credit === 'stock' && j.value === sale.cost,
    ),
  ).toBe(true)
  expect(decode(encode(g))).toEqual(g)
})
it('exige a tarefa da vez, permite promoção e integraliza as economias uma única vez', () => {
  const g = newGame()
  const before = structuredClone(g)
  expect(() => run(g, { type: 'work', id: 0, answer: 0 })).toThrow()
  expect(() => run(g, { type: 'work', id: 1, answer: assignment(1, 42).answer })).toThrow()
  expect(g).toEqual(before)
  let net = 0
  for (let id = 0; id < jobCount; id++) {
    const task = assignment(id, 42)
    run(g, { type: 'work', id, answer: task.answer })
    net += task.saving
    expect(g.personal).toBe(2000000 + net)
    expect(() => run(g, { type: 'work', id, answer: task.answer })).toThrow()
  }
  expect(g.book.journal).toHaveLength(0)
  expect(decode(encode(g))).toEqual(g)
  lease(g)
  expect(g.personal).toBe(0)
  expect(g.book.balances.cash).toBe(2000000 + net)
  expect(g.book.balances.capital).toBe(-2000000 - net)
  expect(statement(g.book.balances).net).toBe(0)
  expect(decode(encode(g))).toEqual(g)
})
it('permite abrir diretamente, impede trabalho posterior e preserva os R$ 20 mil', () => {
  const g = newGame()
  lease(g)
  expect(() => run(g, { type: 'work', id: 0, answer: 114 })).toThrow()
  expect(g.book.balances.cash).toBe(2000000)
  expect(campaign(g)[0].goals[0][1]).toBe(true)
})
it('curso opcional e experiência prática liberam ferramentas sem alterar preços ou dinheiro', () => {
  const g = newGame()
  expect(skills(g)[0].level).toBe(1)
  expect(skills(g)[1].level).toBe(0)
  expect(() => run(g, { type: 'study', id: 1, answer: 0 })).toThrow()
  const xp = experience(g).xp
  for (const [id, c] of courses.entries()) {
    run(g, { type: 'study', id, answer: c.answer })
    expect(() => run(g, { type: 'study', id, answer: c.answer })).toThrow()
  }
  expect(experience(g).xp - xp).toBe(50 * courses.length)
  expect(g.personal).toBe(2000000)
  expect(g.hour).toBe(0)
  expect(skills(g).every((s) => s.level === 2)).toBe(true)
  lease(g)
  const normal = newGame()
  lease(normal)
  expect(g.book).toEqual(normal.book)
  expect(g.products).toEqual(normal.products)
  expect(decode(encode(g))).toEqual(g)
})
it.each(cases.map((c, id) => ({ id, c })))(
  'cenário $id tem uma decisão viável e não permite receber XP duas vezes',
  ({ id, c }) => {
    const g = decode(factory),
      before = networkBalance(g)
    const values = Array.from({ length: (c.max - c.min) / c.step + 1 }, (_, i) => c.min + i * c.step)
    const solution = values.find((x) => c.run(x).ok)
    expect(solution).toBeDefined()
    expect(c.run(c.start).ok).toBe(false)
    expect(() => run(g, { type: 'solve', id, value: c.start })).toThrow()
    expect(() => run(g, { type: 'solve', id, value: c.max + c.step })).toThrow()
    run(g, { type: 'solve', id, value: solution! })
    expect(() => run(g, { type: 'solve', id, value: solution! })).toThrow()
    expect(networkBalance(g)).toEqual(before)
    expect(decode(encode(g))).toEqual(g)
  },
)
it('desbloqueia capítulos em sequência e acompanha a primeira venda industrial', () => {
  const g = decode(factory)
  expect(() => run(g, { type: 'chapter', id: 1 })).toThrow()
  for (let i = 0; i < 4; i++) run(g, { type: 'chapter', id: i })
  expect(() => run(g, { type: 'chapter', id: 3 })).toThrow()
  expect(() => run(g, { type: 'chapter', id: 4 })).toThrow()
  run(g, { type: 'solve', id: 0, value: 1200 })
  run(g, { type: 'chapter', id: 4 })
  expect(() => run(g, { type: 'chapter', id: 5 })).toThrow()
  advance(g, 300)
  run(g, { type: 'chapter', id: 5 })
  expect(() => run(g, { type: 'chapter', id: 7 })).toThrow()
  expect(g.academy.chapters).toHaveLength(6)
  expect(decode(encode(g))).toEqual(g)
})
it('vincula os sete especialistas e as seis ferramentas à loja ativa sem lançar no diário', () => {
  const g = decode(factory)
  const cp = structuredClone(g)
  const reports = specialists.map((_, i) => coach(g, i, 0, String))
  expect(new Set(reports).size).toBe(7)
  for (let i = 0; i < 6; i++) expect(projection(g, i, 0, 12).a).not.toBeNaN()
  expect(projection(g, 5, 0, 12)).toMatchObject({ a: 36, b: 48 })
  expect(projection(g, 1, 0, 1).b).toBeNull()
  expect(projection(g, 3, 0, 1000).a).toBe(g.branches[0].book.balances.cash - obligations(g.branches[0]))
  expect(g).toEqual(cp)
  run(g, { type: 'visit', site: g.site })
  expect(coach(g, 2, 0, String)).not.toEqual(reports[2])
})
it.each(['PEPS', 'Média móvel'] as const)(
  'mantém origem do CD e centavos ao realocar lotes • %s',
  (method) => {
    const g = decode(factory),
      delivery = g.branches[0].cargo!.receipt
    const lots = [
      { qty: 2, unit: 13 },
      { qty: 4, unit: 20, delivery },
    ]
    const taken = takeLots(lots, 5, method, 3, 'Transferência')
    expect(taken.moved.filter((l) => l.delivery).reduce((n, l) => n + l.qty, 0)).toBe(3)
    expect(value(lots) + value(taken.moved)).toBe(106)
  },
)

it('conclui e restaura a campanha com reposição semanal e três lojas', { timeout: 15000 }, () => {
  const g = decode(academySave)
  expect(g.academy.chapters).toHaveLength(5)
  const visit = (u: Game) => {
    if (activeStore(g) !== u) run(g, { type: 'visit', site: u.site })
  }
  const equity = () => statement(networkBalance(g)).equity
  for (let week = 0; week < 260 && equity() < million; week++) {
    if (g.branches.length === 1 && g.book.balances.cash > 2300000) {
      visit(g)
      run(g, { type: 'expand', site: 2, amount: 1250000 })
      run(g, { type: 'place', kind: 'Caixa', cell: 10 })
      run(g, { type: 'place', kind: 'Prateleira', cell: 5 })
      run(g, { type: 'place', kind: 'Prateleira', cell: 7 })
      run(g, { type: 'hire', id: 1 })
      run(g, { type: 'train', id: 1 })
      run(g, { type: 'mix', qty: 100, remote: false })
      run(g, { type: 'toggle' })
    }
    for (const u of stores(g)) {
      visit(u)
      for (const [id, p] of u.products.entries()) {
        const affordable = Math.floor((u.book.balances.cash - 50000) / deliveredCost(u, id))
        const qty = Math.min(140, affordable, 165 - count(p.lots) - (u.cargo?.load[id] ?? 0))
        if (qty > 0) run(g, { type: 'order', id, qty })
      }
    }
    advance(g, 84)
    const id = g.academy.chapters.length
    if (id < 7 && campaign(g)[id].goals.every((v) => v[1])) run(g, { type: 'chapter', id })
  }
  expect(equity()).toBeGreaterThanOrEqual(million)
  run(g, { type: 'chapter', id: 7 })
  const restored = decode(encode(g))
  expect(restored.academy.chapters).toHaveLength(8)
  expect(statement(networkBalance(restored)).equity).toBe(equity())
})
