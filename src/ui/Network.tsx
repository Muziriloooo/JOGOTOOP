import { useState } from 'react'
import { Building2, Store, MapPin, ArrowRightLeft } from 'lucide-react'
import { type Game, type Action, stock } from '../game/engine'
import { Portrait } from '../game/World'
import { activeStore, available, stores, networkBalance } from '../systems/network'
import { statement } from '../systems/accounting'
import { localMarket, pct } from '../systems/events'
import { districts, catalog } from '../systems/economy'
import { count } from '../systems/inventory'
import { staff, capacity, payroll, trainingCost } from '../systems/employees'
import { money } from './common'

type Props = { root: Game; act: (a: Action) => boolean }
export function Network({
  root,
  act,
  go,
  inspect,
}: Props & { go: (s: string) => void; inspect: (i: number) => void }) {
  const g = activeStore(root),
    others = stores(root).filter((s) => s !== g)
  const [site, select] = useState(others[0]?.site)
  const [id, item] = useState(-1)
  const to = others.find((s) => s.site === site)
  const a = networkBalance(root),
    s = statement(a, networkBalance(root, root.months.length - 1))
  const max =
    id === -1 ? g.book.balances.cash / 100 : Math.min(count(g.products[id].lots), to ? available(to) : 0)
  return (
    <>
      <div className="between">
        <h4>
          <Building2 /> {root.name}
        </h4>
        <button onClick={() => go('Consolidado')}>Ver consolidado</button>
      </div>
      <div className="metrics">
        <div>
          Caixa da rede<strong>{money(a.cash)}</strong>
        </div>
        <div>
          Vendas no mês<b>{money(s.revenue)}</b>
        </div>
        <div>
          Resultado parcial<b className={s.net < 0 ? 'negative' : ''}>{money(s.net)}</b>
        </div>
      </div>
      {root.world.offices.some((o) => o.opened >= 0) && (
        <button className="full between" onClick={() => go('Exterior')}>
          Filiais internacionais • {root.world.offices.filter((o) => o.opened >= 0).length}
          <ArrowRightLeft />
        </button>
      )}
      <div className="units">
        {stores(root).map((u) => {
          const event = localMarket(u)
          return (
            <section key={u.site} className={'card ' + (u === g ? 'current' : '')}>
              <h4>
                <Store />
                {u.isBranch ? 'Filial' : 'Matriz'} • {u.open ? 'Aberta' : 'Fechada'}
              </h4>
              <h3>{districts[u.site].name}</h3>
              <strong>{money(u.book.balances.cash)}</strong>
              <p className={!stock(u) ? 'risk' : ''}>
                {stock(u)} itens • {u.workers.length} na equipe
              </p>
              <small>
                {event[0]} • {pct(event[1])}
              </small>
              <button className="full" disabled={u === g} onClick={() => inspect(u.site)}>
                {u === g ? 'Você está aqui' : 'Visitar ' + districts[u.site].name}
              </button>
            </section>
          )
        })}
      </div>
      {stores(root).length < districts.length && (
        <button className="full" onClick={() => go('Cidade')}>
          <MapPin />
          Escolher ponto para filial
        </button>
      )}
      {!to ? (
        <p>
          Depois do primeiro fechamento, escolha outro bairro. Reserve pelo menos R$ 4.000 para montar e
          abastecer a filial. Todas as lojas seguem o mesmo relógio.
        </p>
      ) : (
        <>
          <h4>
            <ArrowRightLeft /> Transferir de {districts[g.site].name}
          </h4>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const amount = Number(new FormData(e.currentTarget).get('amount'))
              if (
                act(
                  id < 0
                    ? { type: 'transfer', amount: Math.round(amount * 100), site }
                    : { type: 'ship', id, qty: amount, site },
                )
              )
                e.currentTarget.querySelector('input')!.value = ''
            }}
          >
            <div className="fields">
              <label>
                Destino
                <select value={site} onChange={(e) => select(+e.target.value)}>
                  {others.map((u) => (
                    <option key={u.site} value={u.site}>
                      {districts[u.site].name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Recurso
                <select value={id} onChange={(e) => item(+e.target.value)}>
                  <option value={-1}>Dinheiro</option>
                  {catalog.map((p, i) => (
                    <option key={i} value={i}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {id < 0 ? 'Valor (R$)' : 'Unidades'}
                <input
                  required
                  name="amount"
                  key={id}
                  type="number"
                  min={id < 0 ? 0.01 : 1}
                  step={id < 0 ? 0.01 : 1}
                  max={max}
                />
              </label>
            </div>
            <small>
              {id < 0
                ? 'Disponível • ' + money(g.book.balances.cash)
                : count(g.products[id].lots) + ' na origem • ' + available(to) + ' vagas no destino'}
              . Repasse imediato pelo valor contábil, sem gerar lucro.
            </small>
            <button disabled={!max} className="full primary">
              Transferir para {districts[to.site].name}
            </button>
          </form>
        </>
      )}
    </>
  )
}
export function Team({ root, act }: Props) {
  const g = activeStore(root)
  return (
    <>
      <h4>
        {districts[g.site].name} • {g.workers.length} de 2 vagas
      </h4>
      <p>
        Atendimento de {capacity(g)} un./hora • Folha de {money(payroll(g.workers))} por mês.{' '}
        {g.isBranch
          ? 'A filial precisa de um atendente.'
          : 'Você atende uma unidade por hora na matriz.'}
      </p>
      <div className="units">
        {staff.map((person, id) => {
          const employer = stores(root).find((s) => s.workers.includes(id)),
            trained = employer?.trained.includes(id)
          const lock = g.isBranch && g.open && g.workers.length === 1
          return (
            <section className="card" key={id}>
              <div className="row">
                <Portrait look={id + 1} />
                <div>
                  <h3>{person.name}</h3>
                  <small>
                    +{person.skill + Number(!!trained)} un./hora • {money(person.salary)} / mês
                  </small>
                </div>
              </div>
              {!employer ? (
                <button
                  disabled={g.workers.length >= 2 || g.book.balances.cash < person.salary}
                  className="full"
                  onClick={() => act({ type: 'hire', id })}
                >
                  Contratar {person.name}
                </button>
              ) : employer !== g ? (
                <p>Trabalha em {districts[employer.site].name}</p>
              ) : (
                <>
                  <button
                    className="full"
                    disabled={trained || g.book.balances.cash < trainingCost}
                    onClick={() => act({ type: 'train', id })}
                  >
                    {trained
                      ? 'Treinamento concluído'
                      : 'Treinar ' + person.name + ' • ' + money(trainingCost)}
                  </button>
                  {stores(root)
                    .filter((s) => s !== g)
                    .map((s) => (
                      <button
                        key={s.site}
                        disabled={lock || s.workers.length >= 2}
                        className="full"
                        onClick={() => act({ type: 'relocate', site: s.site, id })}
                      >
                        Realocar para {districts[s.site].name}
                      </button>
                    ))}
                  {lock && <small>Feche a filial antes de transferir o último atendente.</small>}
                </>
              )}
            </section>
          )
        })}
      </div>
      <p>
        Reserve um salário em caixa para contratar. O contrato é permanente e a unidade de destino paga o
        mês inteiro no fechamento. Treinar aumenta a capacidade em uma unidade por hora.
      </p>
    </>
  )
}
