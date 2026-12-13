import { markets } from '../systems/international'
import { firms } from '../systems/holding'
import { industrialRent } from '../systems/industry'
import { useState } from 'react'
import { type Game, rent, tax } from '../game/engine'
import { blank, accounts, statement, type Account } from '../systems/accounting'
import { scheduled, interestOn } from '../systems/credit'
import { lesson } from '../systems/education'
import { payroll } from '../systems/employees'
import { money, month, date } from './common'
import { networkBalance, stores } from '../systems/network'
import { districts } from '../systems/economy'
export function Reports({
  root,
  g: current,
  consolidated,
  tips,
  closed,
}: {
  root: Game
  consolidated: boolean
  g: Game
  tips: boolean
  closed: boolean
}) {
  const [site, select] = useState(consolidated ? -1 : current.site)
  const shops = stores(root),
    all = site === -1,
    g = shops.find((u) => u.site === site) ?? root
  const [m, period] = useState(g.months.length - (closed ? 1 : 0))
  const [tab, set] = useState('DRE')
  const [account, filter] = useState('')
  const [limit, more] = useState(30)
  const abroad = site >= 10 ? root.world.offices[site - 10] : undefined
  const child = site <= -2 ? root.group.companies[-2 - site] : abroad
  const unit = child ?? g
  const a = all ? networkBalance(root, m) : (unit.months[m] ?? unit.book.balances),
    start = all ? networkBalance(root, m - 1) : (unit.months[m - 1] ?? blank()),
    s = statement(a, start)
  const rows: Record<string, [string, number][]> = {
    DRE: [
      ['Receita de vendas', s.revenue],
      ['Custo das mercadorias', -s.cmv],
      ['Lucro bruto do varejo', s.gross],
      ['Folha', -s.pay],
      ['Aluguel', -s.rent],
      ['Tributos', -s.tax],
      ['Depreciação', -s.wear],
      ['Juros', -s.interest],
      ['Marketing', -s.marketing],
      ['Treinamento', -s.training],
      ['Multas de contrato', -s.penalties],
      ['Manutenção', -s.maintenance],
      ['Distribuição', -s.freight],
      ['Receita de serviços', s.services],
      ['Custos dos serviços', -s.serviceCost],
      ['Rendimentos e proventos', s.income],
      ['Variação de mercado', s.variation],
      ['Variação cambial', s.fxResult],
      ['Taxas e reorganização', -s.fees],
      ['Equivalência patrimonial', s.equityIncome],
      ['Venda de empresas', s.disposal],
      ['Resultado líquido', s.net],
    ],
    Balanço: [
      ['Caixa', a.cash],
      ['Estoque', a.stock],
      ['Mercadorias em trânsito', a.transit],
      ['Clientes no exterior', a.receivable],
      ['Despesas antecipadas', a.advance],
      ['Matéria-prima', a.raw],
      ['Insumos em trânsito', a.inbound],
      ['Produção em elaboração', a.wip],
      ['Produtos acabados no CD', a.finished],
      ['Máquinas e veículos', a.equipment],
      ['Móveis e estantes', a.fixed],
      ['Depreciação acumulada', a.loss],
      ['Aplicações a prazo', a.deposit],
      ['Juros a receber', a.accrual],
      ['Títulos e valores mobiliários', a.portfolio],
      ['Participações em controladas', a.stake],
      ['Ativos operacionais adquiridos', a.businessAssets],
      ['Ágio', a.goodwill],
      ['Ativo total', s.assets],
      ['Dívidas adquiridas', -a.businessDebt],
      ['Contas a pagar', -a.due],
      ['Fornecedores nacionais', -a.suppliers],
      ['Fornecedores externos', -a.foreignDue],
      ['Financiamentos', -a.loan],
      ['Passivo total', s.liabilities],
      ['Capital social', -a.capital],
      ['Repasses internos líquidos', -a.internalCash - a.internalStock],
      ['Resultado acumulado antes de distribuições', s.retained],
      ['Dividendos distribuídos', -a.distributions],
      ['Patrimônio líquido', s.equity],
      ['Passivo + PL', s.equity + s.liabilities],
    ],
    'Fluxo de caixa': [
      ['Saldo inicial', start.cash],
      ['Operacional', s.operating],
      ['Investimentos', s.investing],
      ['Financiamento e aportes', s.financing],
      ['Transferências internas', s.transfers],
      ['Variação', s.change],
      ['Saldo final', a.cash],
    ],
    Balancete: (Object.keys(a) as Account[]).map((k) => [accounts[k], a[k]]),
  }
  const entries =
    tab === 'Diário'
      ? (all
          ? shops
              .flatMap((u) =>
                u.book.journal.map((e) => ({ ...e, reason: districts[u.site].name + ' • ' + e.reason })),
              )
              .concat(
                root.world.offices.flatMap((o, i) =>
                  o.book.journal.map((e) => ({ ...e, reason: markets[i].city + ' • ' + e.reason })),
                ),
              )
              .concat(
                root.group.adjustments.journal.map((e) => ({
                  ...e,
                  reason: 'Consolidação • ' + e.reason,
                })),
              )
              .sort((a, b) => a.hour - b.hour)
          : unit.book.journal
        )
          .filter(
            (e) =>
              Math.floor(e.hour / 360) === m &&
              (!account || e.credit === account || e.debit === account),
          )
          .reverse()
      : []
  return (
    <>
      {(root.expanded || root.group.name || root.world.offices.some((o) => o.opened >= 0)) && (
        <label>
          Visão financeira
          <select
            value={site}
            onChange={(e) => {
              const n = +e.target.value
              select(n)
              const u = shops.find((u) => u.site === n)
              if (n >= 10) period(Math.max(m, Math.floor(root.world.offices[n - 10].opened / 360)))
              if (n <= -2) {
                const c = root.group.companies[-2 - n]
                period(
                  Math.max(
                    Math.floor(c.acquired / 360),
                    Math.min(m, c.ended < 0 ? root.months.length : Math.floor(c.ended / 360)),
                  ),
                )
              }
              if (u) period(Math.max(m, Math.floor(u.opened / 360)))
            }}
          >
            <option value={-1}>{root.group.name ? 'Grupo consolidado' : 'Rede consolidada'}</option>
            {root.world.offices.map(
              (o, i) =>
                o.opened >= 0 && (
                  <option key={10 + i} value={10 + i}>
                    {markets[i].city} • {markets[i].country}
                  </option>
                ),
            )}
            {root.group.companies.map(
              (c, i) =>
                c.acquired >= 0 && (
                  <option key={i} value={-2 - i}>
                    {firms[i].name}
                    {c.ended >= 0 ? ' • histórico' : ''}
                  </option>
                ),
            )}
            {shops.map((u) => (
              <option key={u.site} value={u.site}>
                {districts[u.site].name}
              </option>
            ))}
          </select>
        </label>
      )}
      <select aria-label="Período" value={m} onChange={(e) => period(+e.target.value)}>
        {[...g.months, a].map((_, i) => (
          <option
            key={i}
            value={i}
            disabled={
              child
                ? i < Math.floor(('acquired' in child ? child.acquired : child.opened) / 360) ||
                  (child.ended >= 0 && i > Math.floor(child.ended / 360))
                : !all && i < Math.floor(g.opened / 360)
            }
          >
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
      {child && (
        <small>
          {abroad ? 'Filial internacional' : 'Livro da controlada'} •{' '}
          {child.ended < 0 ? 'em atividade' : 'encerrado em ' + date(child.ended)}
        </small>
      )}
      {tips && !child && m === 0 && g.months.length > 0 && (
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
      {!child && tab === 'DRE' && (
        <>
          {m === g.months.length ? (
            <p>
              Estimativa para o fechamento das lojas brasileiras •{' '}
              {money(
                (all ? shops : [g]).reduce(
                  (sum, u) =>
                    sum +
                    rent(u) +
                    industrialRent(u) +
                    payroll(u.workers) +
                    tax(statement(u.book.balances, u.months.at(-1)).revenue),
                  0,
                ),
              )}{' '}
              em folha, aluguel e imposto. A depreciação também entra no resultado ao fechar.
              {!all && g.creditMonth !== null && m > g.creditMonth && a.loan < 0 && (
                <>
                  {' '}
                  Somam-se juros estimados de {money(interestOn(-a.loan, g.plan))} e amortização de{' '}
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
