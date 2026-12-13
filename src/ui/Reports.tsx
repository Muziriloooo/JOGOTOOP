import { useState } from 'react'
import { type Game, rent, tax } from '../game/engine'
import { blank, accounts, statement, type Account } from '../systems/accounting'
import { scheduled, interestOn } from '../systems/credit'
import { lesson } from '../systems/education'
import { payroll } from '../systems/employees'
import { money, month, date } from './common'
export function Reports({ g, tips, closed }: { g: Game; tips: boolean; closed: boolean }) {
  const [m, period] = useState(g.months.length - (closed ? 1 : 0))
  const [tab, set] = useState('DRE')
  const [account, filter] = useState('')
  const [limit, more] = useState(30)
  const a = g.months[m] ?? g.book.balances,
    start = g.months[m - 1] ?? blank(),
    s = statement(a, start)
  const rows: Record<string, [string, number][]> = {
    DRE: [
      ['Receita de vendas', s.revenue],
      ['Custo das mercadorias', -s.cmv],
      ['Lucro bruto', s.gross],
      ['Folha', -s.pay],
      ['Aluguel', -s.rent],
      ['Tributos', -s.tax],
      ['Depreciação', -s.wear],
      ['Juros', -s.interest],
      ['Resultado líquido', s.net],
    ],
    Balanço: [
      ['Caixa', a.cash],
      ['Estoque', a.stock],
      ['Mercadorias em trânsito', a.transit],
      ['Móveis', a.fixed],
      ['Depreciação acumulada', a.loss],
      ['Ativo total', s.assets],
      ['Obrigações pendentes', s.liabilities],
      ['Financiamentos', -a.loan],
      ['Capital social', -a.capital],
      ['Lucros acumulados', s.retained],
      ['Patrimônio líquido', s.equity],
      ['Passivo + PL', s.equity + s.liabilities],
    ],
    'Fluxo de caixa': [
      ['Saldo inicial', start.cash],
      ['Operacional', s.operating],
      ['Investimentos', s.investing],
      ['Financiamento e aportes', s.financing],
      ['Variação', s.change],
      ['Saldo final', a.cash],
    ],
    Balancete: (Object.keys(a) as Account[]).map((k) => [accounts[k], a[k]]),
  }
  const entries =
    tab === 'Diário'
      ? g.book.journal
          .filter(
            (e) =>
              Math.floor(e.hour / 360) === m &&
              (!account || e.credit === account || e.debit === account),
          )
          .reverse()
      : []
  return (
    <>
      <select aria-label="Período" value={m} onChange={(e) => period(+e.target.value)}>
        {[...g.months, a].map((_, i) => (
          <option key={i} value={i}>
            {month(i)} • {i === g.months.length ? 'em curso' : 'encerrado'}
          </option>
        ))}
      </select>
      <div className="row tabs">
        {[...Object.keys(rows), 'Diário'].map((k) => (
          <button key={k} className={tab === k ? 'active' : ''} onClick={() => set(k)}>
            {k}
          </button>
        ))}
      </div>
      {tips && m === 0 && g.months.length > 0 && (
        <div className="advice">
          <h4>Primeiro fechamento</h4>
          {tab === 'DRE' ? (
            <>
              <p>
                {lesson(s)} O resultado do mês foi {money(s.net)}.
              </p>
              <button onClick={() => set('Balanço')}>Onde ficou o dinheiro?</button>
            </>
          ) : tab === 'Balanço' ? (
            <>
              <p>
                {money(a.stock + a.transit)} estão em produtos e {money(a.fixed + a.loss)} em móveis. O
                ativo de {money(s.assets)} é financiado por {money(s.liabilities)} de terceiros e{' '}
                {money(s.equity)} de patrimônio líquido.
              </p>
              <button onClick={() => set('Fluxo de caixa')}>Comparar caixa e lucro</button>
            </>
          ) : tab === 'Fluxo de caixa' ? (
            <p>
              O caixa variou {money(s.change)}, com {money(s.financing)} de financiamento e aportes. A
              operação gerou {money(s.operating)} em caixa. Compare com o resultado de {money(s.net)}.
            </p>
          ) : (
            <p>Confira os lançamentos de cada conta para explicar os saldos.</p>
          )}
        </div>
      )}
      {tab === 'Diário' ? (
        <>
          <select aria-label="Filtrar conta" value={account} onChange={(e) => filter(e.target.value)}>
            <option value="">Todas as contas</option>
            {Object.entries(accounts).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          {entries.slice(0, limit).map((e, i) => (
            <div className="line" key={i}>
              <div>
                {e.reason}
                <small>
                  {date(e.hour)} • D {accounts[e.debit]} / C {accounts[e.credit]}
                </small>
              </div>
              {money(e.value)}
            </div>
          ))}
          {!entries.length && <p>Sem movimentos no período.</p>}
          {entries.length > limit && <button onClick={() => more(limit + 30)}>Mostrar mais</button>}
        </>
      ) : (
        rows[tab].map(([k, v]) => (
          <div className="line" key={k}>
            {k}
            <b className={v < 0 ? 'negative' : ''}>{money(v)}</b>
          </div>
        ))
      )}
      {tab === 'Balancete' && <p>Saldos acumulados. Débitos positivos e créditos negativos.</p>}
      {tab === 'DRE' && (
        <>
          {m === g.months.length ? (
            <p>
              Estimativa para o fechamento do mês •{' '}
              {money(rent(g) + payroll(g.workers) + tax(s.revenue))} em folha, aluguel e imposto. A
              depreciação também entra no resultado ao fechar.
              {g.creditMonth !== null && m > g.creditMonth && a.loan < 0 && (
                <>
                  {' '}
                  Somam-se juros estimados de {money(interestOn(-a.loan))} e amortização de{' '}
                  {money(scheduled(g))}. Só os juros reduzem o lucro.
                </>
              )}
            </p>
          ) : (
            tips && m > 0 && <p>{lesson(s)}</p>
          )}
        </>
      )}
    </>
  )
}
