import { useState } from 'react'
import { difficulty } from '../systems/difficulty'
import { obligations } from '../systems/advisors'
import type { Game, Action } from '../game/engine'
import {
  cashLimit,
  eligible,
  growthEligible,
  plans,
  type Plan,
  schedule,
  interestOn,
  scheduled,
} from '../systems/credit'
import { money, month } from './common'
import { Landmark } from 'lucide-react'
export function Credit({ g, act }: { g: Game; act: (a: Action) => boolean }) {
  const [value, edit] = useState('')
  const amount = Math.round(Number(value) * 100)
  const free = g.book.balances.cash - obligations(g)
  const balance = -g.book.balances.loan
  const first = g.creditMonth ?? g.months.length
  const due = scheduled(g, g.months.length - 1)
  const applied = g.creditMonth !== null
  const choices: Plan[] = applied ? [g.plan] : ['emergency', 'sac', 'price']
  return (
    <>
      {!g.isBranch && (
        <details className="card" open={free < 0 && g.personal > 0}>
          <summary>Capital próprio • reserva pessoal de {money(g.personal)}</summary>
          <p>
            Saldo estimado após os compromissos •{' '}
            <b className={free < 0 ? 'negative' : ''}>{money(free)}</b>. O aporte transfere sua reserva
            para o capital da matriz e não gera lucro.
          </p>
          {g.personal > 0 ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (act({ type: 'contribute', amount })) edit('')
              }}
            >
              <label>
                Aporte em reais
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  max={Math.min(g.personal, 100000000) / 100}
                  required
                  value={value}
                  onChange={(e) => edit(e.target.value)}
                />
              </label>
              {amount > 0 && amount <= g.personal && (
                <small>
                  Reserva após o aporte • {money(g.personal - amount)}. Caixa livre estimado •{' '}
                  {money(free + amount)}.
                </small>
              )}
              <button className="full primary">Aportar na matriz</button>
            </form>
          ) : (
            <small>Sem dinheiro pessoal disponível. Confira os investimentos na carteira pessoal.</small>
          )}
        </details>
      )}
      {applied ? (
        <>
          <div className="line">
            Saldo do empréstimo<strong>{balance ? money(balance) : 'Quitado'}</strong>
          </div>
          {due > 0 && (
            <p className="negative">Principal vencido • {money(due)}. Atrasos prolongam os juros.</p>
          )}
          {balance > 0 && (
            <p>
              Neste fechamento • {money(scheduled(g))} de principal e{' '}
              {money(g.months.length > first ? interestOn(balance, g.plan) : 0)} de juros estimados.
            </p>
          )}
        </>
      ) : (
        <>
          <h3>Compare as propostas</h3>
          <p>
            Uma contratação por loja. O Horizonte oferece capital de giro abaixo de {money(cashLimit)} em
            caixa. Para expansão, tenha ao menos esse caixa, {money(difficulty(g).equity)} de patrimônio
            líquido, lucro no último mês e nenhuma dívida.
          </p>
        </>
      )}
      <div className="units">
        {choices.map((plan) => {
          const bank = plans[plan],
            rows = schedule(plan)
          const cost = rows.reduce((s, v) => s + v.interest, 0)
          const ok = plan === 'emergency' ? eligible(g) : growthEligible(g)
          return (
            <section className={'card ' + (ok ? 'current' : '')} key={plan}>
              <h4>
                <Landmark />
                {bank.name}
              </h4>
              <h3>{money(bank.amount)}</h3>
              <small>
                {bank.method} • {bank.term} meses • {(bank.rate * 100).toLocaleString('pt-BR')}% a.m.
              </small>
              <p>
                Juros • {money(cost)}
                <br />
                Total • {money(bank.amount + cost)}
              </p>
              <details>
                <summary>Parcelas em dia</summary>
                {rows.map((row, i) => (
                  <p key={i}>
                    {month(first + 1 + i)} • {money(row.total)}
                    <small>
                      {money(row.interest)} juros + {money(row.amortization)} principal
                    </small>
                  </p>
                ))}
              </details>
              {!applied && (
                <button
                  className={'full ' + (ok ? 'primary' : '')}
                  disabled={!ok}
                  onClick={() =>
                    act(plan === 'emergency' ? { type: 'borrow' } : { type: 'finance', plan })
                  }
                >
                  {plan === 'emergency'
                    ? 'Contratar crédito de ' + money(bank.amount)
                    : 'Contratar ' + bank.method}
                </button>
              )}
            </section>
          )
        })}
      </div>
      <small>
        A primeira parcela vence no fechamento de {month(first + 1)}. O SAC reduz as parcelas com
        amortização constante. Na tabela Price, as parcelas são iguais, com ajuste de centavos no final.
        Só os juros reduzem o lucro.
      </small>
    </>
  )
}
