import { z } from 'zod'
import type { Game } from '../game/engine'
import { ledger, post, statement, type Balance, type Book } from './accounting'
import { available, networkBalance } from './network'
import { obligations } from './advisors'
import { localQuote } from './commercial'
import { random } from './economy'
import { eventAt } from './events'
import { day } from './exchange'

export const firms = [
  {
    name: 'Bento Entregas',
    sector: 'Logística',
    cash: 125000,
    assets: 480000,
    debt: 195000,
    sales: 360000,
    cost: 320000,
    rep: 74,
    share: 6,
    synergy: 4,
  },
  {
    name: 'Estúdio Lume',
    sector: 'Comunicação',
    cash: 210000,
    assets: 610000,
    debt: 150000,
    sales: 540000,
    cost: 480000,
    rep: 83,
    share: 9,
    synergy: 6,
  },
  {
    name: 'Nativa Embalagens',
    sector: 'Indústria',
    cash: 420000,
    assets: 1750000,
    debt: 1030000,
    sales: 1200000,
    cost: 1050000,
    rep: 67,
    share: 14,
    synergy: 5,
  },
]
export const registration = 50000,
  auditFee = 10000
const id = z
  .int()
  .min(0)
  .max(firms.length - 1)
export const groupActions = [
  z.object({ type: z.literal('payout'), amount: z.int().min(1).max(100000000) }),
  z.object({ type: z.literal('liquidation') }),
  z.object({ type: z.literal('holding'), name: z.string().trim().min(1).max(32) }),
  z.object({ type: z.literal('audit'), id }),
  z.object({ type: z.literal('acquire'), id, bid: z.int().min(90).max(100) }),
  z.object({ type: z.literal('dividend'), id, amount: z.int().min(1).max(100000000) }),
  z.object({ type: z.literal('inject'), id, amount: z.int().min(1).max(100000000) }),
  z.object({ type: z.literal('merge'), id }),
  z.object({ type: z.literal('dispose'), id }),
] as const
type Command = z.infer<(typeof groupActions)[number]>
function subsidiary() {
  return {
    status: 'available' as 'available' | 'controlled' | 'merged' | 'sold',
    audited: -1,
    acquired: -1,
    ended: -1,
    price: 0,
    goodwill: 0,
    paid: 0,
    book: ledger(),
    months: [] as Balance[],
    lastSales: 0,
    lastCosts: 0,
  }
}
export const group = () => ({
  name: '',
  lastLot: -1,
  companies: firms.map(subsidiary),
  adjustments: ledger(),
  months: [] as Balance[],
})
type Company = ReturnType<typeof subsidiary>
export function lotOffer(g: Game) {
  const quarter = Math.floor(g.hour / 1080),
    id = Math.floor(random(g.player.seed, quarter, 614) * 3)
  const qty = 30 + 10 * Math.floor(random(g.player.seed, quarter, 615) * 6)
  const unit = Math.round(localQuote(g, id) * 0.75)
  return {
    id,
    qty,
    unit,
    quarter,
    total: qty * unit,
    space: available(g),
    sold: g.group.lastLot === quarter,
  }
}
export function valuation(g: Game, i: number) {
  const f = firms[i],
    c = g.group.companies[i],
    m = Math.floor(g.hour / 360)
  const sales = Math.round(
    f.sales * eventAt(g.hour)[1] * (0.86 + random(g.player.seed, m, 520 + i) * 0.28),
  )
  const costs = Math.round(f.cost * (0.6 + (0.4 * sales) / f.sales) * eventAt(g.hour)[2] + f.debt * 0.01)
  const earnings = sales - costs
  const equity = f.cash + f.assets - f.debt
  const risk = f.debt / (f.assets + f.cash)
  const multiple = 3 + f.rep / 25 + f.share / 10 - 4 * risk
  const premium = Math.max(0, Math.round(earnings * multiple))
  const asking = equity + premium
  const floor = Math.max(
    90,
    Math.ceil((equity / asking) * 100),
    92 + Math.floor(random(g.player.seed, m, 540 + i) * 8),
  )
  const audited = c.audited === m
  const balance = c.book.balances
  const profit = -balance.services - balance.serviceCost
  const carrying = balance.cash + balance.businessAssets + balance.businessDebt + c.goodwill
  const sell = balance.cash + f.assets - f.debt + Math.round(premium * 0.8)
  const available = Math.max(0, Math.min(profit - c.paid, balance.cash))
  const integration = Math.round(f.assets * 0.06)
  return {
    sales,
    costs,
    earnings,
    equity,
    risk,
    multiple,
    premium,
    asking,
    floor,
    audited,
    profit,
    carrying,
    sell,
    available,
    integration,
  }
}
function controlled(g: Game, i: number) {
  const c = g.group.companies[i]
  if (c.status !== 'controlled') throw Error('A empresa precisa estar sob controle da holding.')
  return c
}
// A coluna de consolidação substitui o investimento pelos ativos e passivos da controlada.
// Os movimentos de resultados anteriores à saída ficam no período em que ocorreram.
function combine(book: Book, h: number, i: number, c: Company, reverse = false) {
  const label = (reverse ? 'Baixa • ' : 'Consolidação • ') + firms[i].name
  const a = c.book.balances
  function pair(
    debit: 'cash' | 'businessAssets' | 'goodwill',
    credit: 'stake' | 'businessDebt',
    amount: number,
  ) {
    if (amount) post(book, h, label, reverse ? credit : debit, reverse ? debit : credit, amount)
  }
  pair('cash', 'stake', a.cash)
  pair('businessAssets', 'businessDebt', -a.businessDebt)
  pair('businessAssets', 'stake', a.businessAssets + a.businessDebt)
  pair('goodwill', 'stake', c.goodwill)
}
// Dividendos ao titular saem da matriz e ficam fora do patrimônio da rede.
export function distributable(g: Game) {
  if (!g.months.length) return 0
  const current = networkBalance(g),
    last = networkBalance(g, g.months.length - 1)
  const earnings = (b: Balance) => statement(b).retained + Math.min(0, b.variation)
  const paid = g.book.balances.distributions
  return Math.max(
    0,
    Math.min(earnings(last) - paid, earnings(current) - paid, g.book.balances.cash - obligations(g)),
  )
}
export function restructure(g: Game, a: Command) {
  const group = g.group,
    h = g.hour,
    b = g.book,
    adj = group.adjustments
  if (a.type === 'payout') {
    if (a.amount > distributable(g)) throw Error('Valor superior ao lucro disponível.')
    post(b, h, 'Distribuição ao titular', 'distributions', 'cash', a.amount)
    g.personal += a.amount
    return
  }
  if (a.type === 'holding') {
    if (group.name) throw Error('A holding já está registrada.')
    post(b, h, 'Registro • ' + a.name, 'fees', 'cash', registration)
    group.name = a.name
    return
  }
  if (!group.name) throw Error('Registre a holding primeiro.')
  if (a.type === 'liquidation') {
    const lot = lotOffer(g)
    if (lot.sold || lot.qty > lot.space) throw Error('Lote encerrado ou espaço insuficiente na matriz.')
    post(b, h, 'Liquidação • estoque de empresa falida', 'stock', 'cash', lot.total)
    g.products[lot.id].lots.push({
      qty: lot.qty,
      unit: lot.unit,
      purchase: lot.unit,
      hour: h,
      supplier: 'Liquidação judicial',
    })
    group.lastLot = lot.quarter
    return
  }
  const i = a.id,
    f = firms[i],
    c = group.companies[i],
    v = valuation(g, i)
  if (a.type === 'audit' || a.type === 'acquire') {
    if (c.status !== 'available') throw Error('Empresa indisponível.')
    if (a.type === 'audit') {
      if (v.audited) throw Error('Análise já feita neste mês.')
      post(b, h, 'Auditoria • ' + f.name, 'fees', 'cash', auditFee)
      c.audited = Math.floor(h / 360)
      return
    }
    if (!v.audited) throw Error('Atualize a auditoria do mês.')
    if (a.bid < v.floor) throw Error('Contraproposta de ' + v.floor + '% do preço pedido.')
    const price = Math.round((v.asking * a.bid) / 100)
    post(b, h, 'Aquisição • ' + f.name, 'stake', 'cash', price)
    post(c.book, h, 'Caixa de abertura', 'cash', 'capital', f.cash)
    post(c.book, h, 'Ativos próprios', 'businessAssets', 'capital', f.assets - f.debt)
    post(c.book, h, 'Ativos financiados', 'businessAssets', 'businessDebt', f.debt)
    c.price = price
    c.goodwill = price - v.equity
    c.status = 'controlled'
    c.acquired = h
    combine(adj, h, i, c)
    return
  }
  controlled(g, i)
  if (a.type === 'inject' || a.type === 'dividend') {
    const pay = a.type === 'dividend',
      label = (pay ? 'Dividendos • ' : 'Aporte • ') + f.name
    if (pay && a.amount > v.available) throw Error('Lucro distribuível insuficiente.')
    post(b, h, label, pay ? 'cash' : 'stake', pay ? 'stake' : 'cash', a.amount)
    post(c.book, h, label, pay ? 'distributions' : 'cash', pay ? 'cash' : 'capital', a.amount)
    post(adj, h, 'Eliminação • ' + label, pay ? 'stake' : 'cash', pay ? 'cash' : 'stake', a.amount)
    if (pay) c.paid += a.amount
    return
  }
  if (h - c.acquired < 360) throw Error('Aguarde 30 dias de operação.')
  if (a.type === 'merge') {
    post(b, h, 'Integração • ' + f.name, 'fees', 'cash', v.integration)
    combine(b, h, i, c)
    c.status = 'merged'
  } else {
    const gain = v.sell - v.carrying
    post(b, h, 'Venda • ' + f.name, 'cash', 'stake', v.sell)
    if (gain)
      post(
        b,
        h,
        'Resultado da venda • ' + f.name,
        gain > 0 ? 'stake' : 'disposal',
        gain > 0 ? 'disposal' : 'stake',
        Math.abs(gain),
      )
    c.status = 'sold'
  }
  combine(adj, h, i, c, true)
  c.ended = h
}
function operation(b: Book, h: number, name: string, revenue: number, cost: number) {
  post(b, h, 'Serviços • ' + name, 'cash', 'services', revenue)
  post(b, h, 'Custos • ' + name, 'serviceCost', 'cash', cost)
}
export function operateGroup(g: Game) {
  const h = g.hour,
    adj = g.group.adjustments
  g.group.companies.forEach((c, i) => {
    const merged = c.status === 'merged'
    if (!merged && c.status !== 'controlled') return
    const v = valuation(g, i),
      f = firms[i]
    const sales = Math.round((v.sales * (0.74 + 0.52 * random(g.player.seed, day(g), 560 + i))) / 30)
    const costs = Math.round((v.costs * (merged ? 1 - f.synergy / 100 : 1)) / 30)
    const book = merged ? g.book : c.book
    if (book.balances.cash + sales < costs) {
      c.lastSales = c.lastCosts = 0
      return
    }
    operation(book, h, f.name, sales, costs)
    c.lastSales = sales
    c.lastCosts = costs
    if (merged) return
    operation(adj, h, f.name, sales, costs)
    const profit = sales - costs
    if (!profit) return
    const debit = profit > 0 ? 'stake' : 'equityIncome',
      credit = profit > 0 ? 'equityIncome' : 'stake'
    post(g.book, h, 'Equivalência • ' + f.name, debit, credit, Math.abs(profit))
    post(adj, h, 'Eliminar equivalência • ' + f.name, credit, debit, Math.abs(profit))
  })
}
export function groupClose(g: Game) {
  if (!g.group.name) return
  const m = g.months.length
  g.group.months[m] = { ...g.group.adjustments.balances }
  for (const c of g.group.companies) if (c.status === 'controlled') c.months[m] = { ...c.book.balances }
}
