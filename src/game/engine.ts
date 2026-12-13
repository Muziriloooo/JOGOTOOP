import {
  order,
  receive,
  recordDemand,
  reserved,
  quota,
  deliveredCost,
  type Shipment,
} from '../systems/logistics'
import { borrow, repay, accrueInterest } from '../systems/credit'
import { z } from 'zod'
import { ledger, post, statement, type Balance } from '../systems/accounting'
import { catalog, districts } from '../systems/economy'
import { count, withdraw, type Lot } from '../systems/inventory'
import { capacity, payroll, staff } from '../systems/employees'
import { wholesale, demand } from '../systems/market'
import { rival } from '../systems/competitors'
export const profile = z.object({
  name: z.string().trim().min(1).max(32),
  age: z.int().min(18).max(90),
  profile: z.int().min(0).max(2),
  look: z.int().min(0).max(3),
  seed: z.int().min(0).max(999999),
})
export const historyLimit = 100000
export const furniture = { Caixa: 120000, Prateleira: 60000 }
const item = z.int().min(0).max(2)
export const action = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('lease'),
    site: item,
    method: z.enum(['PEPS', 'Média móvel']).optional(),
    name: z.string().trim().min(1).max(32),
  }),
  z.object({
    type: z.literal('place'),
    kind: z.enum(['Caixa', 'Prateleira']),
    cell: z.int().min(0).max(17),
  }),
  z.object({ type: z.literal('move'), from: z.int().min(0).max(17), cell: z.int().min(0).max(17) }),
  z.object({ type: z.literal('buy'), id: item, qty: z.int().min(1).max(5000) }),
  z.object({ type: z.literal('order'), id: item, qty: z.int().min(1).max(5000) }),
  z.object({ type: z.literal('borrow') }),
  z.object({ type: z.literal('mix'), remote: z.boolean(), qty: z.int().min(1).max(300) }),
  z.object({ type: z.literal('price'), id: item, price: z.int().min(1).max(99999) }),
  z.object({ type: z.literal('hire'), id: z.int().min(0).max(1) }),
  z.object({ type: z.literal('toggle') }),
  z.object({ type: z.literal('advance'), hours: z.int().min(1).max(360) }),
])
export type Action = z.infer<typeof action>
export type Player = z.infer<typeof profile>
export function create(player: Player) {
  return {
    player: profile.parse(player),
    personal: 2000000,
    site: -1,
    method: 'PEPS' as 'PEPS' | 'Média móvel',
    name: '',
    hour: 0,
    open: false,
    book: ledger(),
    months: [] as Balance[],
    peakCash: 0,
    units: 0,
    missed: 0,
    creditMonth: null as number | null,
    shipments: [] as Shipment[],
    dispatched: 0,
    dispatchDay: -1,
    delayedUnits: 0,
    received: 0,
    lastDelivery: -1,

    rep: 50,
    workers: [] as number[],
    furniture: [] as { cell: number; kind: keyof typeof furniture; month: number }[],
    products: catalog.map((p) => ({
      price: p.price,
      rival: p.price,
      lots: [] as Lot[],
      sold: 0,
      recent: [] as number[],
    })),
    history: [] as Action[],
    last: [] as { id: number; qty: number; total: number }[],
  }
}
export type Game = ReturnType<typeof create>
export const stock = (g: Game) => g.products.reduce((s, p) => s + count(p.lots), 0)
export const space = (g: Game) => g.furniture.filter((f) => f.kind === 'Prateleira').length * 300
export const quote = (g: Game, id: number) => wholesale(id, g.hour, g.player.seed, g.player.profile)
export const rent = (g: Game, site = g.site) =>
  Math.round(districts[site].rent * (g.player.profile === 0 ? 0.9 : 1))
export const tax = (revenue: number) => Math.round(revenue * 0.04)
function pay(g: Game, closing = false) {
  const a = g.book.balances,
    v = Math.min(a.cash, -a.due)
  if (v > 0) post(g.book, g.hour, 'Pagamento de obrigações', 'due', 'cash', v)
  repay(g, closing)
}
function close(g: Game) {
  const b = g.book,
    m = g.months.length
  const expense = (account: 'pay' | 'rent' | 'tax', name: string, v: number) => {
    if (v) post(b, g.hour, name, account, 'due', v)
  }
  expense('rent', 'Aluguel do mês', rent(g))
  expense('pay', 'Folha do mês', payroll(g.workers))
  expense('tax', 'Imposto simulado', tax(statement(b.balances, g.months[m - 1]).revenue))
  const wear = g.furniture.reduce((sum, f) => sum + (m - f.month < 24 ? furniture[f.kind] / 24 : 0), 0)
  if (wear) post(b, g.hour, 'Uso dos móveis', 'wear', 'loss', wear)
  accrueInterest(g)
  pay(g, true)
  g.months.push({ ...b.balances })
}
function tick(g: Game) {
  const h = g.hour,
    seed = g.player.seed
  g.last = []
  if (h % 12 === 0)
    g.products.forEach((p, i) => {
      p.rival = rival(i, h, seed, p.price, quote(g, i))
    })
  if (g.open) {
    let limit = capacity(g.workers)
    for (let j = 0; j < 3; j++) {
      const id = (j + h) % 3,
        p = g.products[id]
      const want = demand(
        seed,
        h,
        id,
        districts[g.site].traffic,
        g.rep,
        g.player.profile,
        p.price,
        p.rival,
      )
      recordDemand(g, id, want)
      const qty = Math.min(limit, count(p.lots), want)
      g.missed += want - qty
      if (want > 0) g.rep = Math.max(0, Math.min(100, g.rep + (qty === want ? 0.12 : -0.19)))
      if (!qty) continue
      limit -= qty
      const total = qty * p.price,
        name = catalog[id].name + ' × ' + qty
      post(g.book, h, 'Venda • ' + name, 'cash', 'sales', total)
      g.peakCash = Math.max(g.peakCash, g.book.balances.cash)
      post(g.book, h, g.method + ' • ' + name, 'cost', 'stock', withdraw(p.lots, qty, g.method))
      g.units += qty
      p.sold += qty
      g.last.push({ id, qty, total })
    }
    pay(g)
  }
  if (h % 360 === 359) close(g)
  g.hour++
  receive(g)
}
export function run(g: Game, input: Action) {
  const a = action.parse(input)
  if (g.site < 0 && a.type !== 'lease') throw Error('Escolha um ponto')
  if (g.history.length >= historyLimit)
    throw Error('Limite de ações da carreira atingido. Exporte seu histórico.')
  const b = g.book
  switch (a.type) {
    case 'lease':
      if (g.site >= 0) throw Error('Já existe uma empresa')
      post(b, 0, 'Integralização', 'cash', 'capital', g.personal)
      g.site = a.site
      g.method = a.method ?? 'PEPS'
      g.name = a.name
      g.personal = 0
      break
    case 'place':
    case 'move': {
      if (g.furniture.some((f) => f.cell === a.cell)) throw Error('Espaço ocupado')
      if (a.type === 'move') {
        const f = g.furniture.find((f) => f.cell === a.from)
        if (!f) throw Error('Selecione um móvel')
        f.cell = a.cell
        break
      }
      if (a.kind === 'Caixa' && g.furniture.some((f) => f.kind === 'Caixa'))
        throw Error('A loja já tem caixa')
      post(b, g.hour, a.kind, 'fixed', 'cash', furniture[a.kind])
      g.furniture.push({ kind: a.kind, cell: a.cell, month: g.months.length })
      break
    }
    case 'borrow':
      borrow(g)
      break
    case 'mix':
    case 'order':
    case 'buy': {
      const ids = a.type === 'mix' ? catalog.map((_, id) => id) : [a.id]
      const remote = a.type === 'mix' ? a.remote : a.type === 'order'
      const volume = a.qty * ids.length
      if (volume + stock(g) + reserved(g) > space(g))
        throw Error('Sem espaço. As entregas já têm espaço reservado.')
      if (remote && volume > quota(g)) throw Error('Cota diária da cooperativa insuficiente.')
      const total = ids.reduce((sum, id) => sum + (remote ? deliveredCost : quote)(g, id) * a.qty, 0)
      if (total > b.balances.cash) throw Error('Caixa insuficiente')
      for (const id of ids) {
        if (remote) {
          order(g, id, a.qty)
          continue
        }
        const unit = quote(g, id)
        post(b, g.hour, 'Compra • ' + catalog[id].name + ' × ' + a.qty, 'stock', 'cash', unit * a.qty)
        g.products[id].lots.push({
          qty: a.qty,
          unit,
          purchase: unit,
          hour: g.hour,
          supplier: 'Atacado Serra',
        })
      }
      break
    }
    case 'hire':
      if (g.workers.includes(a.id)) throw Error('Já contratado')
      if (b.balances.cash < staff[a.id].salary) throw Error('Reserve ao menos um salário em caixa')
      g.workers.push(a.id)
      break
    case 'price':
      g.products[a.id].price = a.price
      break
    case 'toggle':
      if (!g.open && (!g.furniture.some((f) => f.kind === 'Caixa') || !stock(g)))
        throw Error('Instale um caixa e abasteça a loja')
      g.open = !g.open
      break
    case 'advance':
      if (g.hour + a.hours > 432000) throw Error('Fim da simulação de 100 anos')
      for (let i = 0; i < a.hours; i++) tick(g)
      break
  }
  const prev = g.history.at(-1)
  if (a.type === 'advance' && prev?.type === 'advance' && prev.hours + a.hours <= 360)
    prev.hours += a.hours
  else g.history.push(a)
}
