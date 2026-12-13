import { z } from 'zod'
import type { Game } from '../game/engine'
import { post } from './accounting'
import { random } from './economy'
import { eventAt } from './events'

export const securities = [
  {
    symbol: 'VILA3',
    name: 'Vila Mercados',
    sector: 'Varejo',
    risk: 'Alto',
    base: 2350,
    vol: 12,
    volume: 450,
  },
  {
    symbol: 'ROTA3',
    name: 'Rota Express',
    sector: 'Logística',
    risk: 'Alto',
    base: 3640,
    vol: 16,
    volume: 250,
  },
  {
    symbol: 'SOLR3',
    name: 'Solar Energia',
    sector: 'Energia',
    risk: 'Alto',
    base: 1820,
    vol: 21,
    volume: 320,
  },
  {
    symbol: 'PATI11',
    name: 'Pátios Urbanos',
    sector: 'Fundo imobiliário',
    risk: 'Médio',
    base: 8640,
    vol: 7,
    volume: 110,
  },
  {
    symbol: 'BX30',
    name: 'Índice Aurora',
    sector: 'ETF',
    risk: 'Médio',
    base: 5700,
    vol: 8,
    volume: 600,
  },
  {
    symbol: 'MIX11',
    name: 'Horizonte Multi',
    sector: 'Fundo de investimento',
    risk: 'Médio',
    base: 3200,
    vol: 5,
    volume: 160,
  },
  {
    symbol: 'TES30',
    name: 'Tesouro da União',
    sector: 'Título público fictício',
    risk: 'Baixo',
    base: 10000,
    vol: 2,
    volume: 900,
  },
]
const owner = z.enum(['company', 'person'])
export const marketActions = [
  z.object({
    type: z.literal('trade'),
    owner,
    id: z
      .int()
      .min(0)
      .max(securities.length - 1),
    qty: z.int().min(1).max(1000),
    sell: z.boolean(),
  }),
  z.object({ type: z.literal('invest'), owner, amount: z.int().min(10000).max(100000000) }),
  z.object({ type: z.literal('redeem'), owner }),
] as const
type Command = z.infer<(typeof marketActions)[number]>
export type Owner = Command['owner']
type Deposit = { start: number; principal: number; rate: number; accrued: number }
export const wallet = () => ({
  deposit: null as Deposit | null,
  positions: securities.map(() => ({ qty: 0, cost: 0 })),
  dividends: 0,
  realized: 0,
  orders: 0,
  investments: 0,
  matured: 0,
})
export const exchange = () => ({ company: wallet(), person: wallet(), volume: securities.map(() => 0) })
export const day = (g: Game) => Math.floor(g.hour / 12)
export const rate = (g: Game) =>
  70 + Math.floor(random(g.player.seed, Math.floor(day(g) / 30), 390) * 41)
export function results(seed: number, id: number, quarter: number) {
  const s = securities[id]
  const event = random(seed, quarter, id + 301)
  const news = event < 0.18 ? 'Perda de contrato' : event > 0.79 ? 'Novos clientes' : 'Operação estável'
  const shares = 500000 + id * 100000
  const equity = shares * s.base
  const demand = eventAt((((quarter % 4) + 4) % 4) * 1080)[1]
  const sales = Math.round(equity * (0.2 + random(seed, quarter, 320 + id) * 0.08) * demand)
  const debt = Math.round(equity * (0.25 + random(seed, quarter, 340 + id) * 0.6))
  const profit = Math.round(sales * (event < 0.18 ? -0.065 : event > 0.79 ? 0.19 : 0.095))
  const cashFlow = profit - Math.round(sales * 0.025)
  const dividend = Math.max(0, Math.floor((profit * 0.4) / shares))
  return { shares, equity, debt, sales, profit, cashFlow, dividend, news }
}
// Curva determinística. A base trimestral e a pressão de ordens são comuns às duas carteiras.
export function quoteAt(seed: number, id: number, d: number) {
  const s = securities[id],
    q = Math.floor(d / 90),
    r = results(seed, id, q)
  const noise = (k: number) => random(seed, k, 400 + id) - 0.5
  const month = ((Math.floor(d / 30) % 12) + 12) % 12
  const macro = eventAt(month * 360)
  const factor = (macro[1] - 1) * 0.9 - (macro[2] - 1) * 0.8
  const pressure = noise(d) * 0.24 + noise(Math.floor(d / 5)) * 0.5 + noise(Math.floor(d / 15)) * 0.65
  const earnings = id < 3 ? (r.profit / r.sales) * 2 - 0.2 : 0
  const coupon = id === 6 ? 65 : id === 3 ? 48 : id < 3 ? results(seed, id, q - 1).dividend : 0
  const cycle = id < 3 ? 90 : 30
  const dividend = d > 0 && d % cycle === 0 ? coupon : 0
  const price = Math.round(
    s.base * (1 + (s.vol / 100) * (pressure + factor + earnings)) +
      (coupon * (((d % cycle) + cycle) % cycle)) / cycle,
  )
  const buyers = Math.round(s.volume * (0.5 + noise(d) * 0.65))
  return {
    price,
    dividend,
    buyers,
    sellers: s.volume - buyers,
    limit: Math.min(buyers, s.volume - buyers),
  }
}
export const quote = (g: Game, id: number) => quoteAt(g.player.seed, id, day(g))
export function portfolio(g: Game, owner: Owner) {
  const w = g.exchange[owner]
  return w.positions.reduce((sum, p, id) => sum + (p.qty ? quote(g, id).price * p.qty : 0), 0)
}
export const fee = (gross: number) => Math.ceil(gross * 0.002)
export function cash(g: Game, owner: Owner) {
  return owner === 'company' ? g.book.balances.cash : g.personal
}
export const penalty = (d: Deposit) => Math.ceil(d.principal * 0.01)
export function deal(g: Game, a: Command) {
  const w = g.exchange[a.owner],
    company = a.owner === 'company'
  if (a.type === 'invest') {
    if (w.deposit) throw Error('Já existe uma aplicação nessa carteira.')
    if (a.amount > cash(g, a.owner)) throw Error('Saldo insuficiente.')
    if (g.hour + 360 > 432000) throw Error('Vencimento fora da carreira.')
    if (company) post(g.book, g.hour, 'Aplicação • Aurora 30', 'deposit', 'cash', a.amount)
    else g.personal -= a.amount
    w.investments++
    w.deposit = { start: g.hour, principal: a.amount, rate: rate(g), accrued: 0 }
  } else if (a.type === 'redeem') {
    if (!w.deposit) throw Error('Sem aplicação para resgatar.')
    settle(g, a.owner, false)
  } else {
    const p = w.positions[a.id],
      q = quote(g, a.id),
      gross = q.price * a.qty,
      charge = fee(gross)
    if (a.qty + g.exchange.volume[a.id] > q.limit) throw Error('Limite diário desse ativo atingido.')
    if (a.sell ? p.qty < a.qty : gross + charge > cash(g, a.owner))
      throw Error(a.sell ? 'Quantidade indisponível.' : 'Saldo insuficiente para a ordem e a taxa.')
    const label = (a.sell ? 'Venda' : 'Compra') + ' • ' + a.qty + ' ' + securities[a.id].symbol
    if (company) {
      post(g.book, g.hour, label, a.sell ? 'cash' : 'portfolio', a.sell ? 'portfolio' : 'cash', gross)
      post(g.book, g.hour, 'Corretagem • ' + label, 'fees', 'cash', charge)
    } else g.personal += (a.sell ? gross : -gross) - charge
    if (a.sell) {
      const cost = Math.round((p.cost * a.qty) / p.qty)
      w.realized += gross - charge - cost
      p.cost -= cost
      p.qty -= a.qty
    } else {
      p.cost += gross + charge
      p.qty += a.qty
    }
    g.exchange.volume[a.id] += a.qty
    w.orders++
  }
}
function settle(g: Game, owner: Owner, mature: boolean) {
  const w = g.exchange[owner],
    d = w.deposit!
  const total = d.principal + d.accrued,
    charge = mature ? 0 : penalty(d)
  if (owner === 'company') {
    post(
      g.book,
      g.hour,
      mature ? 'Vencimento • Aurora 30' : 'Resgate antecipado',
      'cash',
      'deposit',
      d.principal,
    )
    if (d.accrued) post(g.book, g.hour, 'Juros recebidos • Aurora 30', 'cash', 'accrual', d.accrued)
    if (charge) post(g.book, g.hour, 'Deságio do resgate', 'fees', 'cash', charge)
  } else g.personal += total - charge
  if (mature) w.matured++
  w.realized += d.accrued - charge
  w.deposit = null
}
// Apuração imediatamente antes do fechamento da última hora comercial do dia.
export function settleMarket(g: Game) {
  const end = g.hour + 1,
    newDay = end % 12 === 0
  if (newDay) g.exchange.volume.fill(0)
  for (const owner of ['company', 'person'] as const) {
    const w = g.exchange[owner],
      d = w.deposit
    if (d && (end - d.start) % 12 === 0) {
      const accrued = Math.round((d.principal * d.rate * ((end - d.start) / 12)) / 300000)
      if (owner === 'company' && accrued > d.accrued)
        post(g.book, g.hour, 'Rendimento • Aurora 30', 'accrual', 'income', accrued - d.accrued)
      d.accrued = accrued
      if (end - d.start === 360) settle(g, owner, true)
    }
    if (!newDay || !w.orders) continue
    w.positions.forEach((p, id) => {
      if (!p.qty) return
      const q = quoteAt(g.player.seed, id, end / 12),
        dividend = p.qty * q.dividend
      const name = securities[id].symbol
      if (owner === 'company') {
        const change = p.qty * (q.price - quote(g, id).price)
        if (change)
          post(
            g.book,
            g.hour,
            'Cotação • ' + name,
            change > 0 ? 'portfolio' : 'variation',
            change > 0 ? 'variation' : 'portfolio',
            Math.abs(change),
          )
        if (dividend) post(g.book, g.hour, 'Proventos • ' + name, 'cash', 'income', dividend)
      } else g.personal += dividend
      w.dividends += dividend
    })
  }
}
