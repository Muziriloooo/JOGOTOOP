import type { Game, Action } from '../game/engine'
import { cashLimit, eligible, principal, installment, interestOn, scheduled } from '../systems/credit'
import { money, month } from './common'
import { Landmark } from 'lucide-react'
export function Credit({ g, act }: { g: Game; act: (a: Action) => boolean }) {
  const balance = -g.book.balances.loan
  const first = g.creditMonth ?? g.months.length
  const due = scheduled(g, g.months.length - 1)
  return (
    <>
      <h4>
        <Landmark />
        Banco Horizonte
      </h4>
      <h3>Capital de giro</h3>
      {g.creditMonth === null ? (
        <p>
          Disponível uma vez por loja com menos de {money(cashLimit)} em caixa. O banco empresta{' '}
          {money(principal)} para retomar as vendas. O dinheiro entra no caixa e aumenta a dívida pelo
          mesmo valor.
        </p>
      ) : (
        <div className="line">
          Saldo do empréstimo<strong>{balance ? money(balance) : 'Quitado'}</strong>
        </div>
      )}
      {due > 0 && (
        <p className="negative">
          Principal vencido • {money(due)}. As próximas vendas pagam obrigações e depois amortizam o
          empréstimo.
        </p>
      )}
      {(balance > 0 || g.creditMonth === null) && (
        <>
          <p>
            Seis amortizações de {money(installment)} mais juros de 2% ao mês sobre o saldo. A primeira
            vence no fechamento de {month(first + 1)}. Atrasos prolongam a cobrança de juros.
          </p>
          {g.creditMonth === null ? (
            <>
              <details>
                <summary>Parcelas se pagas em dia</summary>
                {Array.from({ length: principal / installment }, (_, i) => (
                  <div key={i} className="line">
                    {month(first + 1 + i)}
                    <b>{money(installment + interestOn(principal - i * installment))}</b>
                  </div>
                ))}
              </details>
              <button
                className="primary full"
                disabled={!eligible(g)}
                onClick={() => act({ type: 'borrow' })}
              >
                Contratar crédito de {money(principal)}
              </button>
            </>
          ) : (
            <p>
              Neste fechamento, o principal previsto é {money(scheduled(g))} e os juros estimados são{' '}
              {money(g.months.length > first ? interestOn(balance) : 0)}.
            </p>
          )}
        </>
      )}
    </>
  )
}
