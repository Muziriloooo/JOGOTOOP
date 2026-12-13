import { difficulty } from './difficulty'
import type { Game } from '../game/engine'
import { post, statement } from './accounting'
export const principal = 600000,
  installment = 100000,
  cashLimit = 200000
export const eligible = (g: Game) =>
  g.site >= 0 && g.creditMonth === null && g.book.balances.cash < cashLimit
export const plans = {
  emergency: { name: 'Banco Horizonte', amount: principal, rate: 0.02, term: 6, method: 'SAC' },
  sac: { name: 'Banco Paulista', amount: 1000000, rate: 0.016, term: 10, method: 'SAC' },
  price: { name: 'Banco Aurora', amount: 1000000, rate: 0.019, term: 12, method: 'Price' },
} as const
export type Plan = keyof typeof plans
export const interestOn = (amount: number, plan: Plan = 'emergency') =>
  Math.round(amount * plans[plan].rate)
export function schedule(plan: Plan) {
  const { amount, term, rate, method } = plans[plan]
  const payment = Math.round((amount * rate) / (1 - (1 + rate) ** -term))
  let balance: number = amount
  return Array.from({ length: term }, (_, i) => {
    const interest = interestOn(balance, plan)
    const amortization =
      i === term - 1 ? balance : method === 'Price' ? payment - interest : amount / term
    balance -= amortization
    return { interest, amortization, total: interest + amortization, balance }
  })
}
export function growthEligible(g: Game) {
  const m = g.months.at(-1)
  const s = statement(g.book.balances)
  return (
    g.creditMonth === null &&
    !!m &&
    statement(m, g.months.at(-2)).net > 0 &&
    s.equity >= difficulty(g).equity &&
    s.liabilities === 0 &&
    g.book.balances.cash >= cashLimit
  )
}
export function borrow(g: Game, plan: Plan = 'emergency') {
  if (!(plan === 'emergency' ? eligible(g) : growthEligible(g))) throw Error('Crédito indisponível.')
  post(g.book, g.hour, plans[plan].name + ' • ' + plans[plan].method, 'cash', 'loan', plans[plan].amount)
  g.creditMonth = g.months.length
  g.plan = plan
  g.amortization = schedule(plan)
}
export function scheduled(g: Game, month = g.months.length) {
  if (g.creditMonth === null || month <= g.creditMonth) return 0
  const balance = g.amortization[month - g.creditMonth - 1]?.balance ?? 0
  return Math.max(0, -g.book.balances.loan - balance)
}
export function accrueInterest(g: Game) {
  const outstanding = -g.book.balances.loan
  if (g.creditMonth !== null && g.months.length > g.creditMonth && outstanding) {
    const cost = interestOn(outstanding, g.plan)
    if (cost) post(g.book, g.hour, 'Juros de financiamento', 'interest', 'due', cost)
  }
}
export function repay(g: Game, closing: boolean) {
  const amount = Math.min(g.book.balances.cash, scheduled(g, g.months.length - (closing ? 0 : 1)))
  if (amount) post(g.book, g.hour, 'Amortização de financiamento', 'loan', 'cash', amount)
}
