export const accounts = {
  cash: 'Caixa',
  stock: 'Estoques',
  transit: 'Mercadorias em trânsito',
  fixed: 'Móveis',
  loss: 'Depreciação acumulada',
  due: 'Contas a pagar',
  capital: 'Capital social',
  sales: 'Vendas',
  cost: 'CMV',
  rent: 'Aluguel',
  pay: 'Salários',
  tax: 'Impostos',
  wear: 'Depreciação',
  loan: 'Financiamentos',
  interest: 'Juros',
  receivable: 'Clientes',
  advance: 'Despesas antecipadas',
}
export type Account = keyof typeof accounts
export type Balance = Record<Account, number>
export const blank = () => Object.fromEntries(Object.keys(accounts).map((k) => [k, 0])) as Balance
export const ledger = () => ({
  balances: blank(),
  journal: [] as { hour: number; reason: string; debit: Account; credit: Account; value: number }[],
})
export type Book = ReturnType<typeof ledger>
export function post(
  b: Book,
  hour: number,
  reason: string,
  debit: Account,
  credit: Account,
  value: number,
) {
  const a = b.balances
  if (
    debit === credit ||
    value <= 0 ||
    !Number.isSafeInteger(value) ||
    !Number.isSafeInteger(a[debit] + value) ||
    !Number.isSafeInteger(a[credit] - value)
  )
    throw Error('Lançamento inválido')
  if (credit === 'cash' && value > a.cash) throw Error('Caixa insuficiente')
  a[debit] += value
  a[credit] -= value
  b.journal.push({ hour, reason, debit, credit, value })
}
export function statement(a: Balance, start = blank()) {
  const revenue = start.sales - a.sales,
    cmv = a.cost - start.cost,
    gross = revenue - cmv
  const rent = a.rent - start.rent,
    pay = a.pay - start.pay,
    tax = a.tax - start.tax,
    wear = a.wear - start.wear,
    interest = a.interest - start.interest
  const net = gross - rent - pay - tax - wear - interest
  const assets = a.cash + a.stock + a.transit + a.fixed + a.loss + a.receivable + a.advance,
    liabilities = 0 - a.due - a.loan
  const retained = -a.sales - a.cost - a.rent - a.pay - a.tax - a.wear - a.interest,
    equity = retained - a.capital
  const investing = start.fixed - a.fixed,
    financing = start.capital - a.capital + start.loan - a.loan
  const change = a.cash - start.cash,
    operating = change - financing - investing
  return {
    revenue,
    cmv,
    gross,
    rent,
    pay,
    tax,
    wear,
    interest,
    net,
    assets,
    liabilities,
    retained,
    equity,
    investing,
    financing,
    operating,
    change,
  }
}
