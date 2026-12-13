import { useState } from 'react'
import {
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  Check,
  ChevronRight,
  Landmark,
  Wallet,
  ChartNoAxesCombined,
} from 'lucide-react'
import type { Game, Action } from '../game/engine'
import {
  securities,
  cash,
  day,
  fee,
  penalty,
  portfolio,
  quote,
  quoteAt,
  rate,
  results,
  type Owner,
} from '../systems/exchange'
import { catalog } from '../systems/economy'
import { distributable, firms, lotOffer, valuation, registration, auditFee } from '../systems/holding'
import { obligations } from '../systems/advisors'
import { project } from '../systems/valuation'
import { money, date, SeriesReader } from './common'
import './exchange.css'

type Props = { root: Game; act: (a: Action) => boolean; go: (s: string) => void }
type Trading = Props & { owner: Owner }
const percent = (n: number) =>
  n.toLocaleString('pt-BR', { style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2 })
const ratio = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + '×'
function Lines({ data }: { data: [string, string][] }) {
  return (
    <>
      {data.map(([k, v]) => (
        <div className="line" key={k}>
          {k}
          <b>{v}</b>
        </div>
      ))}
    </>
  )
}
function Chart({ root: g, id }: { root: Game; id: number }) {
  const [hover, focus] = useState<number | null>(null)
  const prices = Array.from({ length: 31 }, (_, i) => quoteAt(g.player.seed, id, day(g) - 30 + i).price)
  const min = Math.min(...prices),
    max = Math.max(...prices)
  const x = (i: number) => i * 20,
    y = (v: number) => 91 - (80 * (v - min)) / (max - min || 1)
  const path = prices.map((p, i) => x(i) + ',' + y(p)).join(' ')
  const pick = hover ?? 30,
    delta = prices[pick] / prices[0] - 1
  return (
    <div className="bxChart" style={{ color: delta < 0 ? '#ff998e' : '#51e3bc' }}>
      <div className="between">
        <b>
          {hover === null ? 'Últimos 30 dias' : pick === 30 ? 'Hoje' : 'Há ' + (30 - pick) + ' dia(s)'} •{' '}
          {money(prices[pick])}
        </b>
        <b>
          {delta > 0 ? '+' : ''}
          {percent(delta)}
        </b>
      </div>
      <svg
        role="img"
        aria-label={'Preço em 30 dias. Mínima ' + money(min) + ', máxima ' + money(max)}
        viewBox="0 0 600 104"
        preserveAspectRatio="none"
        onPointerLeave={() => focus(null)}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          focus(Math.max(0, Math.min(30, Math.round(((e.clientX - r.left) * 30) / r.width))))
        }}
      >
        <defs>
          <linearGradient id="bxShade" x2="0" y2="1">
            <stop stopColor="currentColor" stopOpacity=".35" />
            <stop offset="1" stopColor="currentColor" stopOpacity=".01" />
          </linearGradient>
        </defs>
        {[12, 52, 92].map((n) => (
          <path key={n} d={'M0 ' + n + 'h600'} stroke="#29405c" strokeDasharray="4 4" />
        ))}
        <polygon points={'0,104 ' + path + ' 600,104'} fill="url(#bxShade)" />
        <polyline
          points={path}
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path d={'M' + x(pick) + ' 0v104'} stroke="currentColor" opacity=".5" />
        <circle cx={x(pick)} cy={y(prices[pick])} r="5" fill="currentColor" />
      </svg>
      <SeriesReader
        name="Dia da cotação"
        index={pick}
        last={30}
        value={(pick === 30 ? 'Hoje' : 'Há ' + (30 - pick) + ' dia(s)') + ' • ' + money(prices[pick])}
        select={focus}
      />
      <small className="between">
        <span>Mín. {money(min)}</span>
        <span>Máx. {money(max)}</span>
      </small>
    </div>
  )
}
function Fundamentals({ root: g, id }: { root: Game; id: number }) {
  const q = Math.floor(day(g) / 90),
    r = results(g.player.seed, id, q),
    prev = results(g.player.seed, id, q - 1)
  const price = quote(g, id).price,
    cap = price * r.shares
  return (
    <details>
      <summary>Resultados trimestrais • {r.news}</summary>
      <Lines
        data={[
          ['Ações emitidas', r.shares.toLocaleString('pt-BR')],
          ['Valor de mercado', money(cap)],
          ['Receita', money(r.sales)],
          ['Lucro', money(r.profit)],
          ['Geração de caixa', money(r.cashFlow)],
          ['Crescimento da receita', percent(r.sales / prev.sales - 1)],
          ['Margem líquida', percent(r.profit / r.sales)],
          ['P/L anualizado', r.profit > 0 ? ratio(cap / (4 * r.profit)) : 'Prejuízo'],
          ['Preço / patrimônio', ratio(cap / r.equity)],
          ['Dívida / patrimônio', percent(r.debt / r.equity)],
          ['ROE trimestral', percent(r.profit / r.equity)],
          ['ROIC simplificado', percent(r.profit / (r.debt + r.equity))],
          ['Dividend yield do trimestre', percent(r.dividend / price)],
        ]}
      />
      <small>
        O trimestre publicado define o dividendo por ação para o próximo fechamento trimestral. ROIC
        aproximado pelo lucro sobre capital próprio e dívida.
      </small>
    </details>
  )
}
function TradingDesk({
  root: g,
  owner,
  id,
  pick,
  act,
}: Trading & { id: number; pick: (n: number) => void }) {
  const [qty, size] = useState(10)
  const q = quote(g, id),
    p = g.exchange[owner].positions[id],
    s = securities[id]
  const gross = q.price * qty,
    charge = fee(gross),
    limit = q.limit - g.exchange.volume[id]
  const valid = Number.isInteger(qty) && qty > 0 && qty <= limit
  const amount = cash(g, owner)
  return (
    <>
      <div className="bxHeader">
        <select
          aria-label="Ativo"
          value={id}
          onChange={(e) => {
            pick(+e.target.value)
            size(1)
          }}
        >
          {securities.map((a, i) => (
            <option value={i} key={i}>
              {a.symbol} • {a.name}
            </option>
          ))}
        </select>
        <b>{money(q.price)}</b>
      </div>
      <small>
        {s.sector} • Risco {s.risk.toLowerCase()} • {q.buyers} ofertas de compra e {q.sellers} de venda
      </small>
      <Chart key={id} root={g} id={id} />
      <div className="between">
        <small>
          Posição • {p.qty} un. ({money(q.price * p.qty)})
        </small>
        <small>Limite restante • {limit} un.</small>
      </div>
      <div className="bxTrade">
        <label>
          Quantidade
          <input
            type="number"
            min="1"
            max={limit}
            value={qty || ''}
            onChange={(e) => size(+e.target.value)}
          />
        </label>
        <button
          className="primary"
          disabled={!valid || gross + charge > amount}
          onClick={() => act({ type: 'trade', id, qty, owner, sell: false })}
        >
          <ArrowDownLeft />
          Comprar {money(gross + charge)}
        </button>
        <button
          disabled={!valid || qty > p.qty}
          onClick={() => act({ type: 'trade', id, qty, owner, sell: true })}
        >
          <ArrowUpRight />
          Vender {money(gross - charge)}
        </button>
      </div>
      <small>
        {!valid
          ? 'Informe um lote inteiro dentro do limite diário compartilhado.'
          : gross + charge > amount
            ? 'Saldo insuficiente para a compra.'
            : 'Totais com corretagem de 0,2% • ' + money(charge) + '.'}{' '}
        Cotação atualizada a cada dia.
      </small>
      {id < 3 ? (
        <Fundamentals root={g} id={id} />
      ) : (
        <small>
          {id === 3
            ? 'Distribuição mensal de R$ 0,48 por cota.'
            : id === 6
              ? 'Cupom mensal de R$ 0,65 por título.'
              : 'Fundo de acumulação sem distribuição em dinheiro.'}
        </small>
      )}
    </>
  )
}
function Fixed({ root: g, owner, act }: Trading) {
  const [input, change] = useState(1000)
  const d = g.exchange[owner].deposit
  const value = d?.principal ?? input * 100,
    bps = d?.rate ?? rate(g)
  const forecast = Math.round((value * bps) / 10000)
  const left = cash(g, owner) - (d ? 0 : value),
    due = owner === 'company' ? obligations(g) : 0
  return (
    <>
      <h3>Aurora 30 • Renda fixa</h3>
      <p>
        {percent(bps / 10000)} em 30 dias comerciais. Juros simples por dia completo. Resgatar antes
        custa 1% do principal.
      </p>
      {!d && (
        <label>
          Aplicar em reais
          <input
            type="number"
            min={100}
            max={1000000}
            value={input || ''}
            onChange={(e) => change(+e.target.value)}
          />
        </label>
      )}
      <div className="metrics">
        <div>
          Principal<b>{money(value)}</b>
        </div>
        <div>
          Juros no prazo<strong>{money(forecast)}</strong>
        </div>
        <div>
          Valor no vencimento<b>{money(value + forecast)}</b>
        </div>
      </div>
      <Lines
        data={[
          [d ? 'Vencimento automático' : 'Previsão de vencimento', date((d?.start ?? g.hour) + 360)],
          ['Saldo disponível após aplicação', money(left)],
          ...(d
            ? ([
                ['Juros acumulados', money(d.accrued)],
                ['Deságio antecipado', money(penalty(d))],
              ] as [string, string][])
            : []),
        ]}
      />
      {owner === 'company' && (
        <p className={left < due ? 'negative' : ''}>
          Compromissos estimados da matriz • {money(due)}. Saldo após compromissos • {money(left - due)}.
        </p>
      )}
      {d ? (
        <button className="full" onClick={() => act({ type: 'redeem', owner })}>
          Resgatar agora • {money(value + d.accrued - penalty(d))}
        </button>
      ) : (
        <button
          className="full primary"
          disabled={
            !Number.isInteger(input) ||
            input < 100 ||
            input > 1000000 ||
            left < 0 ||
            g.hour + 360 > 432000
          }
          onClick={() => act({ type: 'invest', owner, amount: value })}
        >
          Aplicar por 30 dias
        </button>
      )}
      <small>
        Risco baixo • uma aplicação por carteira. Mínimo de R$ 100. A taxa muda mensalmente para novas
        aplicações.
      </small>
    </>
  )
}
function Calculator() {
  const [cost, setCost] = useState(8000),
    [flow, setFlow] = useState(850),
    [months, setMonths] = useState(12),
    [bps, setBps] = useState(100)
  return (
    <>
      <h3>Comparar projetos</h3>
      <p>
        Estime a economia mensal líquida de manutenção. Veja o efeito de uma queda de 20% nessa economia.
      </p>
      <div className="fields">
        <label>
          Investimento em R$
          <input type="number" min="1" value={cost || ''} onChange={(e) => setCost(+e.target.value)} />
        </label>
        <label>
          Economia mensal em R$
          <input type="number" min="1" value={flow || ''} onChange={(e) => setFlow(+e.target.value)} />
        </label>
      </div>
      <label>
        Prazo • {months} meses
        <input
          type="range"
          min="1"
          max="60"
          value={months}
          onChange={(e) => setMonths(+e.target.value)}
        />
      </label>
      <label>
        Taxa mínima ao mês • {percent(bps / 10000)}
        <input
          type="range"
          min="0"
          max="500"
          step="5"
          value={bps}
          onChange={(e) => setBps(+e.target.value)}
        />
      </label>
      {[cost, flow].every((x) => Number.isInteger(x) && x > 0 && x <= 10000000) ? (
        <div className="bxCases">
          {[100, 80].map((k) => {
            const v = project(cost * 100, flow * k, months, bps)
            return (
              <div className="card" key={k}>
                <h4>{k === 100 ? 'Base' : 'Cenário adverso'}</h4>
                <Lines
                  data={[
                    ['VPL', money(v.npv)],
                    ['TIR mensal', percent(v.irr)],
                    ['ROI', percent(v.roi)],
                    ['Retorno', v.payback <= months ? v.payback + ' meses' : 'Fora do prazo'],
                    ['Com desconto', v.discounted ? v.discounted + ' meses' : 'Fora do prazo'],
                  ]}
                />
              </div>
            )
          })}
        </div>
      ) : (
        <p>Use valores inteiros de 1 a 10 milhões de reais.</p>
      )}
      <small>
        O VPL desconta os fluxos pela taxa mínima e deduz o investimento. A TIR zera o VPL. O ROI mede o
        ganho total sobre o valor investido. Simulação sem alteração do caixa.
      </small>
    </>
  )
}
function Holding({ root: g, act, go }: Props) {
  const [i, pick] = useState(0),
    [bid, offer] = useState(100),
    [transfer, change] = useState(100),
    [confirm, ask] = useState('')
  const h = g.group,
    c = h.companies[i],
    f = firms[i],
    v = valuation(g, i),
    balance = g.book.balances.cash
  const lot = lotOffer(g)
  const price = Math.round((v.asking * bid) / 100),
    amount = transfer * 100
  const valid = Number.isInteger(transfer) && amount > 0 && amount <= 100000000
  const wait = Math.ceil((c.acquired + 360 - g.hour) / 12)
  function check(label: string, action: Action, disabled: boolean) {
    return (
      <button
        className="full"
        disabled={disabled}
        onClick={() => {
          if (confirm === label) {
            act(action)
            ask('')
          } else ask(label)
        }}
      >
        {confirm === label ? 'Confirmar • ' : ''}
        {label}
      </button>
    )
  }
  if (!h.name)
    return (
      <>
        <h3>Formar uma holding</h3>
        <p>
          A matriz passa a controlar as empresas compradas. Cada controlada mantém caixa e contabilidade
          próprios. O grupo elimina os repasses internos.
        </p>
        {firms.map((firm, id) => (
          <div key={id} className="line">
            <div>
              <b>{firm.name}</b>
              <small>{firm.sector}</small>
            </div>
            <span>{money(valuation(g, id).asking)}</span>
          </div>
        ))}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const name = String(new FormData(e.currentTarget).get('group')).trim()
            if (name) act({ type: 'holding', name })
          }}
        >
          <label>
            Nome do grupo
            <input name="group" maxLength={32} defaultValue={'Grupo ' + g.name.slice(0, 26)} required />
          </label>
          <button className="primary full" disabled={balance < registration}>
            Registrar holding • {money(registration)}
          </button>
        </form>
        <small>
          A auditoria custa {money(auditFee)} por empresa e vale até o fim do mês. A compra exige caixa
          para 100% do controle.
        </small>
      </>
    )
  return (
    <>
      <div className="between">
        <h3>{h.name}</h3>
        <button onClick={() => go('Consolidado')}>
          Ver consolidado
          <ChevronRight />
        </button>
      </div>
      <details>
        <summary>
          Liquidação judicial • {lot.sold ? 'Lote adquirido' : lot.qty + ' × ' + catalog[lot.id].name}
        </summary>
        <p>
          Estoque de uma empresa falida com desconto de 25% sobre a Serra. Um lote por trimestre, entrega
          imediata na matriz. Espaço livre • {lot.space} unidades.
        </p>
        <button
          className="full"
          disabled={lot.sold || lot.qty > lot.space || balance < lot.total}
          onClick={() => act({ type: 'liquidation' })}
        >
          Comprar lote • {money(lot.total)}
        </button>
      </details>
      <label>
        Empresas
        <select
          value={i}
          onChange={(e) => {
            pick(+e.target.value)
            offer(100)
            ask('')
          }}
        >
          {firms.map((firm, id) => (
            <option key={id} value={id}>
              {firm.name} •{' '}
              {
                {
                  available: 'À venda',
                  controlled: 'Controlada',
                  merged: 'Incorporada',
                  sold: 'Vendida',
                }[h.companies[id].status]
              }
            </option>
          ))}
        </select>
      </label>
      <small>
        {f.sector} • Reputação {f.rep}/100 • {f.share}% do mercado
      </small>
      {c.status === 'available' ? (
        <>
          <div className="metrics">
            <div>
              Patrimônio<b>{money(v.equity)}</b>
            </div>
            <div>
              Dívida<b>{money(f.debt)}</b>
            </div>
            <div>
              Preço pedido<strong>{money(v.asking)}</strong>
            </div>
          </div>
          {!v.audited ? (
            <>
              <p>
                Confira os riscos, a geração de caixa e o preço antes de negociar. O laudo vale para o
                mês atual.
              </p>
              <button
                className="primary full"
                disabled={balance < auditFee}
                onClick={() => act({ type: 'audit', id: i })}
              >
                Auditar empresa • {money(auditFee)}
              </button>
            </>
          ) : (
            <>
              <Lines
                data={[
                  ['Receita mensal estimada', money(v.sales)],
                  ['Custos mensais', money(v.costs)],
                  ['Lucro e fluxo de caixa estimados', money(v.earnings)],
                  ['Dívida / ativos', percent(v.risk)],
                  ['Caixa adquirido', money(f.cash)],
                ]}
              />
              <small>
                Preço pedido • patrimônio mais {ratio(v.multiple)} o lucro mensal positivo. A demanda
                varia. A incorporação reduz custos em {f.synergy}%.
              </small>
              <label>
                Oferta pelo controle • {bid}% ({money(price)})
                <input
                  type="range"
                  min="90"
                  max="100"
                  value={bid}
                  onChange={(e) => offer(+e.target.value)}
                />
              </label>
              {bid < v.floor ? (
                <button className="full" onClick={() => offer(v.floor)}>
                  Aceitar contraproposta de {v.floor}%
                </button>
              ) : (
                <>
                  <small className={balance < price ? 'negative' : ''}>
                    Ágio • {money(price - v.equity)}. Caixa após compra • {money(balance - price)}.
                  </small>
                  <button
                    disabled={balance < price}
                    className="primary full"
                    onClick={() => act({ type: 'acquire', id: i, bid })}
                  >
                    Comprar 100% • {money(price)}
                  </button>
                </>
              )}
            </>
          )}
        </>
      ) : (
        <>
          <p>
            Controle adquirido por {money(c.price)} em {date(c.acquired)}.
          </p>
          {c.status === 'controlled' ? (
            <>
              <div className="metrics">
                <div>
                  Caixa próprio<b>{money(c.book.balances.cash)}</b>
                </div>
                <div>
                  Lucro acumulado<b>{money(v.profit)}</b>
                </div>
                <div>
                  Distribuível<strong>{money(v.available)}</strong>
                </div>
              </div>
              <Lines
                data={[
                  ['Participação na matriz', money(v.carrying)],
                  ['Dividendos pagos', money(c.paid)],
                ]}
              />
              <div className="bxTrade">
                <label>
                  Valor em R$
                  <input
                    type="number"
                    min="1"
                    value={transfer || ''}
                    onChange={(e) => change(+e.target.value)}
                  />
                </label>
                <button
                  disabled={!valid || amount > balance}
                  onClick={() => act({ type: 'inject', id: i, amount })}
                >
                  Aportar capital
                </button>
                <button
                  disabled={!valid || amount > v.available}
                  onClick={() => act({ type: 'dividend', id: i, amount })}
                >
                  Receber dividendos
                </button>
              </div>
              <small>
                O lucro entra por equivalência patrimonial. Distribuir dividendos converte parte da
                participação em caixa.
              </small>
              {wait > 0 ? (
                <p>Venda e incorporação disponíveis em {wait} dia(s).</p>
              ) : (
                <>
                  <p>
                    Incorporar leva a operação e a dívida à matriz, economizando {f.synergy}% dos custos
                    diários. Vender encerra o controle. Ambas as decisões são definitivas.
                  </p>
                  {check(
                    'Incorporar • custo ' + money(v.integration),
                    { type: 'merge', id: i },
                    balance < v.integration,
                  )}
                  {check('Vender • receber ' + money(v.sell), { type: 'dispose', id: i }, false)}
                  <small>
                    Resultado da venda • {money(v.sell - v.carrying)}. Oferta de saída pelo patrimônio
                    atualizado mais 80% do prêmio estimado.
                  </small>
                </>
              )}
            </>
          ) : (
            <p>
              {c.status === 'merged'
                ? 'Fusão por incorporação • a matriz agora opera o negócio com economia de ' +
                  f.synergy +
                  '%.'
                : 'Empresa vendida. Consulte o livro histórico em Finanças.'}
            </p>
          )}
          {c.status !== 'sold' && (
            <small>
              Último dia • receita {money(c.lastSales)} e despesas {money(c.lastCosts)}. Sem caixa para
              cobrir o déficit do dia, a operação para.
            </small>
          )}
        </>
      )}
    </>
  )
}
function Payout({ root, act }: Props) {
  const [amount, change] = useState(100)
  const limit = distributable(root)
  return (
    <details>
      <summary>Distribuir lucros ao titular • limite {money(limit)}</summary>
      <p>
        O valor sai do patrimônio da empresa e entra na carteira pessoal. O limite considera lucros
        consolidados já fechados, perdas atuais, retiradas e compromissos da matriz.
      </p>
      <label>
        Retirada em reais
        <input
          type="number"
          min="1"
          max={Math.floor(limit / 100)}
          value={amount || ''}
          onChange={(e) => change(+e.target.value)}
        />
      </label>
      <button
        className="full"
        disabled={!Number.isInteger(amount) || amount < 1 || amount * 100 > limit}
        onClick={() => act({ type: 'payout', amount: amount * 100 })}
      >
        Transferir para a carteira pessoal
      </button>
    </details>
  )
}
export function Exchange(props: Props) {
  const { root: g, act } = props
  const [owner, choose] = useState<Owner>('company'),
    [tab, set] = useState('Bolsa'),
    [id, pick] = useState(0)
  const [msg, tell] = useState('')
  const w = g.exchange[owner],
    available = cash(g, owner),
    invested = portfolio(g, owner)
  const d = w.deposit,
    total = invested + (d ? d.principal + d.accrued : 0)
  const personal = owner === 'person'
  function transact(a: Action) {
    const ok = act(a)
    tell(
      ok
        ? a.type === 'trade'
          ? (a.sell ? 'Venda' : 'Compra') +
            ' de ' +
            a.qty +
            ' ' +
            securities[a.id].symbol +
            ' a ' +
            money(quote(g, a.id).price) +
            ' por unidade.'
          : 'Operação registrada. Confira os saldos atualizados.'
        : 'Confira o saldo e as condições da operação.',
    )
    return ok
  }
  const p = { ...props, act: transact, owner }
  function show(t: string) {
    set(t)
    tell('')
    if (t === 'Holding') choose('company')
  }
  return (
    <div className="exchange">
      <div className="bxBanner">
        <div className="row">
          <span className="bxLogo">
            <ChartNoAxesCombined />
          </span>
          <div>
            <h3>Business Exchange</h3>
            <small>Mercado fictício • {date(g.hour)}</small>
          </div>
        </div>
        <select
          aria-label="Carteira"
          value={owner}
          disabled={tab === 'Holding'}
          onChange={(e) => {
            choose(e.target.value as Owner)
            tell('')
          }}
        >
          <option value="company">Matriz</option>
          <option value="person">Pessoal</option>
        </select>
      </div>
      <div className="metrics">
        <div>
          Disponível<b>{money(available)}</b>
        </div>
        <div>
          Aplicado<b>{money(total)}</b>
        </div>
        <div>
          Proventos<strong>{money(w.dividends)}</strong>
        </div>
      </div>
      <div className="row tabs">
        {['Bolsa', 'Renda fixa', 'Carteira', 'Holding', 'Projetos'].map((t, i) => {
          const Icon = [ChartNoAxesCombined, Landmark, Wallet, Building2, null][i]
          return (
            <button
              key={t}
              aria-pressed={tab === t}
              className={tab === t ? 'active' : ''}
              onClick={() => show(t)}
            >
              {Icon && <Icon />}
              {t}
            </button>
          )
        })}
      </div>
      {msg && (
        <small className="bxNotice" role="status">
          <Check />
          {msg}
        </small>
      )}
      {personal && !available && !total && (
        <p>
          Use a reserva da abertura ou distribua lucros da matriz em Carteira após o primeiro fechamento.
        </p>
      )}
      {tab === 'Bolsa' && <TradingDesk {...p} id={id} pick={pick} />}
      {tab === 'Renda fixa' && <Fixed {...p} />}
      {tab === 'Holding' && <Holding {...p} />}
      {tab === 'Projetos' && <Calculator />}
      {tab === 'Carteira' && (
        <>
          <h3>Posições • {personal ? 'Pessoal' : 'Matriz'}</h3>
          {!total && <p>Sem posições abertas. Selecione Bolsa ou Renda fixa para investir.</p>}
          {w.positions.map((pos, i) => {
            const value = quote(g, i).price * pos.qty
            return (
              pos.qty > 0 && (
                <button
                  className="between full"
                  key={i}
                  onClick={() => {
                    pick(i)
                    show('Bolsa')
                  }}
                >
                  <div>
                    {securities[i].symbol}
                    <small>
                      {pos.qty} un. • Custo {money(pos.cost)}
                    </small>
                  </div>
                  <div>
                    {money(value)}
                    <small className={value < pos.cost ? 'negative' : ''}>
                      Variação {money(value - pos.cost)}
                    </small>
                  </div>
                  <ChevronRight />
                </button>
              )
            )
          })}
          {d && (
            <button className="between full" onClick={() => show('Renda fixa')}>
              Aurora 30 • {money(d.principal + d.accrued)}
              <ChevronRight />
            </button>
          )}
          <Lines
            data={[
              ['Realizado em vendas e resgates', money(w.realized)],
              [
                'Resultado total com proventos',
                money(
                  w.realized +
                    w.dividends +
                    invested -
                    w.positions.reduce((s, p) => s + p.cost, 0) +
                    (d?.accrued ?? 0),
                ),
              ],
            ]}
          />
          <small>
            Posições incluem corretagem no custo. Participações de controle ficam na aba Holding.
          </small>
          <Payout {...p} />
          {!personal && (
            <>
              <h4>Missão • Financiar o crescimento</h4>
              {[
                w.matured > 0,
                w.orders > 0,
                g.group.companies.some((c) => c.acquired >= 0),
                g.group.companies.some((c) => c.paid > 0),
              ].map((ok, i) => (
                <div key={i} className="line">
                  {
                    [
                      'Levar uma aplicação ao vencimento',
                      'Negociar na bolsa',
                      'Adquirir uma empresa',
                      'Receber dividendos de uma controlada',
                    ][i]
                  }
                  {ok ? <Check /> : <small>Pendente</small>}
                </div>
              ))}
            </>
          )}
        </>
      )}
    </div>
  )
}
