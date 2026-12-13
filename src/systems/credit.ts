import type { Game } from '../game/engine'
import { post } from './accounting'

export const principal = 600000,
  installment = 100000,
  cashLimit = 200000
export const interestOn = (amount: number) => Math.round(amount * 0.02)
export const eligible = (g: Game) =>
  g.site >= 0 && g.creditMonth === null && g.book.balances.cash < cashLimit
export function borrow(g: Game) {
  if (!eligible(g)) throw Error('Crédito indisponível.')
  post(g.book, g.hour, 'Banco Horizonte • capital de giro', 'cash', 'loan', principal)
  g.creditMonth = g.months.length
}
export function scheduled(g: Game, month = g.months.length) {
  if (g.creditMonth === null || month <= g.creditMonth) return 0
  const matured = Math.min(principal, (month - g.creditMonth) * installment)
  return Math.max(0, matured - (principal + g.book.balances.loan))
}
export function accrueInterest(g: Game) {
  const outstanding = -g.book.balances.loan
  if (g.creditMonth !== null && g.months.length > g.creditMonth && outstanding) {
    const cost = interestOn(outstanding)
    if (cost) post(g.book, g.hour, 'Juros de capital de giro', 'interest', 'due', cost)
  }
}
export function repay(g: Game, closing: boolean) {
  // Principal em atraso permanece na conta de financiamento até a liquidação.
  const amount = Math.min(g.book.balances.cash, scheduled(g, g.months.length - (closing ? 0 : 1)))
  if (amount) post(g.book, g.hour, 'Amortização de capital de giro', 'loan', 'cash', amount)
}
