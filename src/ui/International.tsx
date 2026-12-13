import { useLayoutEffect, useRef, useState } from 'react'
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronRight,
  Ship,
  Users,
  Warehouse,
  ShieldCheck,
  Globe2,
} from 'lucide-react'
import type { Game, Action } from '../game/engine'
import {
  markets,
  fx,
  offer,
  exposure,
  inventory,
  capacityAbroad,
  shipment,
  foreignPrice,
  nextWorld,
  roles,
  boardFee,
  directors,
  proposal,
} from '../systems/international'
import { catalog } from '../systems/economy'
import { count } from '../systems/inventory'
import { available } from '../systems/network'
import { statement } from '../systems/accounting'
import { obligations } from '../systems/advisors'
import { money, date, SeriesReader } from './common'
import './international.css'

type Props = {
  g: Game
  act: (a: Action) => boolean
  go: (s: string) => void
  advance: (hours: number) => void
}
type Page = Props & { i: number; id: number; choose: (n: number) => void; tab: (name: string) => void }
const points = [
  [198, 163],
  [178, 161],
  [163, 80],
  [320, 41],
  [282, 63],
  [501, 77],
]
const coords = [
  [236, 187],
  [119, 175],
  [114, 107],
  [362, 25],
  [251, 46],
  [535, 64],
]
const codes = ['AR', 'CL', 'US', 'DE', 'PT', 'CN']
const number = (n: number) =>
  n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
function rateDisplay(n: number) {
  return (
    'R$ ' + (n / 1e6).toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 6 })
  )
}
function WorldMap({ g, i, select }: { g: Game; i: number; select: (n: number) => void }) {
  const [x, y] = points[i],
    bend = Math.min(145, Math.max(16, Math.abs(x - 222) * 0.42))
  const mx = (x + 222) / 2,
    my = (146 + y) / 2 - bend
  const path = 'M222 146 Q' + mx + ' ' + my + ' ' + x + ' ' + y
  const imp = g.world.incoming,
    exp = g.world.outgoing
  const trip = imp?.market === i ? imp : exp?.market === i ? exp : g.world.offices[i].cargo
  const elapsed = trip ? (g.hour - trip.start) / (trip.due - trip.start) : 0
  const t = trip === imp ? 1 - elapsed : elapsed
  const at = (a: number, b: number, c: number) => (1 - t) ** 2 * a + 2 * (1 - t) * t * b + t * t * c
  return (
    <div className="worldMap">
      <svg viewBox="0 0 600 210" role="img" aria-label={'Rota entre São Paulo e ' + markets[i].city}>
        <defs>
          <pattern id="atlasGrid" width="30" height="30" patternUnits="userSpaceOnUse">
            <path d="M30 0H0V30" stroke="#204360" fill="none" />
          </pattern>
          <pattern id="landDots" width="5" height="5" patternUnits="userSpaceOnUse">
            <rect width="4" height="4" rx="1" fill="#387491" />
          </pattern>
        </defs>
        <rect width="600" height="210" fill="url(#atlasGrid)" />
        <g fill="url(#landDots)" stroke="#5089a3" strokeWidth=".8">
          <path d="M20 35L56 18 98 25 113 17 152 24 139 40 165 48 178 31 206 47 214 57 185 62 161 76 166 85 142 79 129 90 148 95 166 116 135 103 113 94 93 72 91 50 60 37 28 46Z" />
          <path d="M169 111L188 98 213 106 222 117 243 125 230 149 212 153 200 178 187 194 181 182 178 149 159 126Z" />
          <path d="M195 10L256 5 242 32 224 43 218 28Z" />
          <path d="M280 65L285 52 306 45 319 24 337 19 340 37 367 26 412 19 454 27 493 14 573 30 551 45 524 42 505 64 517 72 493 95 483 92 470 112 459 98 448 103 455 120 434 92 414 85 402 112 386 80 362 92 347 70 324 56 315 69 306 55Z" />
          <path d="M294 66L324 70 352 85 358 105 380 108 350 127 345 152 319 166 303 124 274 118 265 94Z" />
          <path d="M365 133L373 122 371 147 363 153Z M278 39L290 29 292 48 281 48Z M521 66L532 54 528 71 518 76Z M457 125L484 120 513 134 486 136Z M485 152L521 136 548 152 530 181 510 168 483 174Z M566 177L574 170 570 189 558 193Z" />
        </g>
        <path d={path} fill="none" stroke="#ffc86a" strokeWidth="2.6" strokeDasharray="6 4" />
        {points.map(([px, py], j) => (
          <g key={j}>
            <line x1={px} y1={py} x2={coords[j][0]} y2={coords[j][1]} stroke="#a0c9dd" />
            <circle
              cx={px}
              cy={py}
              r={i === j ? 6 : 4}
              fill={i === j ? '#ffc86a' : g.world.offices[j].opened >= 0 ? '#55edbe' : 'white'}
            />
          </g>
        ))}
        <circle cx="222" cy="146" r="6" fill="#55edbe" />
        <text x="234" y="151" fill="#84ffde" fontSize="14" fontWeight="800">
          BR
        </text>
        {trip && (
          <circle
            cx={at(222, mx, x)}
            cy={at(146, my, y)}
            r="5"
            fill="white"
            stroke="#ffae34"
            strokeWidth="3"
          />
        )}
      </svg>
      {coords.map(([px, py], j) => (
        <button
          key={j}
          aria-label={'Rota • ' + markets[j].country}
          aria-pressed={i === j}
          style={{ left: px / 6 + '%', top: py / 2.1 + '%' }}
          onClick={() => select(j)}
        >
          {codes[j]}
        </button>
      ))}
    </div>
  )
}
function Product({ g, id, choose }: Pick<Page, 'g' | 'id' | 'choose'>) {
  return (
    <label>
      Produto da matriz
      <select value={id} onChange={(e) => choose(+e.target.value)}>
        {catalog.map((p, k) => (
          <option key={k} value={k}>
            {p.name} • {count(g.products[k].lots)} un.
          </option>
        ))}
      </select>
    </label>
  )
}
function CurrencyHistory({ g, i }: { g: Game; i: number }) {
  const [pick, select] = useState(30)
  const series = Array.from({ length: 31 }, (_, j) => fx(g.player.seed, i, g.hour + (j - 30) * 12))
  const lo = Math.min(...series),
    hi = Math.max(...series)
  return (
    <details className="fxHistory">
      <summary>Histórico do câmbio • 30 dias</summary>
      <svg
        viewBox="0 0 600 80"
        role="img"
        aria-label={'Histórico de ' + markets[i].currency + ' em reais'}
      >
        {[10, 40, 70].map((y) => (
          <path key={y} d={'M0 ' + y + 'h600'} stroke="#476683" strokeDasharray="3 5" />
        ))}
        <polyline
          points={series.map((n, j) => j * 20 + ',' + (72 - (64 * (n - lo)) / (hi - lo || 1))).join(' ')}
          stroke="#55edbe"
          strokeLinejoin="round"
          fill="none"
          strokeWidth="3"
        />
        <circle
          cx={pick * 20}
          cy={72 - (64 * (series[pick] - lo)) / (hi - lo || 1)}
          r="5"
          fill="#ffda71"
        />
      </svg>
      <SeriesReader
        name="Dia do câmbio"
        index={pick}
        last={30}
        value={
          (pick === 30 ? 'Hoje' : 'Há ' + (30 - pick) + ' dia(s)') + ' • ' + rateDisplay(series[pick])
        }
        select={select}
      />
      <small>
        Mínima {rateDisplay(lo)} • Máxima {rateDisplay(hi)} • Variação{' '}
        {number(100 * (series[30] / series[0] - 1))}%
      </small>
    </details>
  )
}
function Routes({ g, i, tab, advance }: Page) {
  const w = g.world,
    m = markets[i],
    next = nextWorld(g)
  const last = fx(g.player.seed, i, g.hour - 12),
    now = fx(g.player.seed, i, g.hour)
  const moves = [
    { label: 'Importação', c: w.incoming },
    { label: 'Exportação', c: w.outgoing },
  ]
  return (
    <>
      <div className="between">
        <h3>São Paulo ↔ {m.city}</h3>
        <b>
          {m.days} dias • tarifa {m.duty}%
        </b>
      </div>
      <small>
        {m.supplier} • Câmbio em 24h {number(100 * (now / last - 1))}% • Regras e cotações fictícias.
      </small>
      <CurrencyHistory g={g} i={i} />
      <div className="row oceanButtons">
        <button onClick={() => tab('Importar')}>
          <ArrowDownLeft />
          Cotar importação
        </button>
        <button onClick={() => tab('Exportar')}>
          <ArrowUpRight />
          Cotar exportação
        </button>
      </div>
      {Number.isFinite(next) && (
        <>
          <h4>Cargas em trânsito</h4>
          {moves.map(
            ({ label, c }) =>
              c && (
                <div key={label} className="oceanTrip">
                  <div className="between">
                    <b>
                      {label} • {markets[c.market].city}
                    </b>
                    <span>
                      {c.qty} × {catalog[c.id].name}
                    </span>
                  </div>
                  <progress value={g.hour - c.start} max={c.due - c.start} />
                  <small>
                    {date(c.due)} • {c.lock ? 'Taxa travada' : 'Ao câmbio atual'} •{' '}
                    {money(exposure(g, c))} {label === 'Importação' ? 'a pagar' : 'a receber'}
                  </small>
                </div>
              ),
          )}
          {w.offices.map(
            (o, k) =>
              o.cargo && (
                <div className="line" key={k}>
                  Filial • {markets[k].city} • {o.cargo.qty} un.<b>{date(o.cargo.due)}</b>
                </div>
              ),
          )}
          <button className="primary full" onClick={() => advance(next - g.hour)}>
            {Math.floor(next / 360) > g.months.length
              ? 'Avançar até o fechamento'
              : 'Avançar até a chegada'}
          </button>
        </>
      )}
      {w.settlements.length > 0 && (
        <>
          <h4>Últimas liquidações</h4>
          {w.settlements.map((s, k) => (
            <div className="line" key={k}>
              <div>
                {s.kind} • {markets[s.market].country} • {money(s.paid)}
                <small>
                  {s.qty} × {catalog[s.id].name} • {date(s.hour)}
                </small>
              </div>
              <b className={s.fx < 0 ? 'negative' : ''}>
                {s.lock ? 'Travado' : 'Câmbio ' + money(s.fx)}
              </b>
            </div>
          ))}
        </>
      )}
      <small>
        Importações, exportações e aportes internacionais usam os recursos da matriz. Marcas verdes no
        mapa indicam filiais abertas.
      </small>
    </>
  )
}
function Quote({ page, buy }: { page: Page; buy: boolean }) {
  const { g, i, id, act, tab } = page,
    m = markets[i]
  const [qty, size] = useState(30),
    [lock, hedge] = useState(false)
  const valid = Number.isInteger(qty) && qty >= 10 && qty <= 150
  const q = offer(g, i, id, qty, buy, lock),
    w = g.world
  const reason = !valid
    ? 'Escolha de 10 a 150 unidades inteiras.'
    : (buy ? w.incoming : w.outgoing)
      ? 'Aguarde a liquidação da operação em curso.'
      : buy && available(g) < qty
        ? 'Espaço insuficiente nas prateleiras.'
        : !buy && q.basis === null
          ? 'Sem estoque suficiente para o embarque.'
          : buy && g.book.balances.due < 0
            ? 'Regularize as contas vencidas da matriz.'
            : g.book.balances.cash < q.extra + q.fee
              ? 'O caixa não cobre o embarque.'
              : q.due > 432000
                ? 'Prazo insuficiente.'
                : ''
  const total = q.cost + q.fee,
    margin = q.original - q.extra - q.fee - (q.basis ?? 0) - Math.round(q.original * 0.04)
  return (
    <>
      <div className="oceanFields">
        <Product {...page} />
        <label>
          Unidades
          <input
            min="10"
            max="150"
            type="number"
            value={qty || ''}
            onChange={(e) => size(+e.target.value)}
          />
        </label>
      </div>
      {!valid ? (
        <p>{reason}</p>
      ) : (
        <>
          <div className="between">
            <h4>{buy ? m.supplier : 'Comprador • ' + m.city}</h4>
            <b>
              {m.currency} {number(q.foreign / 100)}
            </b>
          </div>
          <div className="metrics">
            <div>
              Fatura<b>{money(q.original)}</b>
            </div>
            <div>
              Frete + seguro
              <b>
                {money(q.freight)} + {money(q.insurance)}
              </b>
            </div>
            {buy ? (
              <div>
                Tarifa • {m.duty}%<b>{money(q.duty)}</b>
              </div>
            ) : (
              <div>
                Custo do estoque<b>{q.basis === null ? 'Indisponível' : money(q.basis)}</b>
              </div>
            )}
          </div>
          <label className="row">
            <input type="checkbox" checked={lock} onChange={(e) => hedge(e.target.checked)} />
            Travar câmbio • 1,5% da fatura ({money(Math.ceil(q.original * 0.015))})
          </label>
          <small>
            {lock
              ? 'A taxa de hoje vale até a liquidação.'
              : 'Se a moeda subir 10%, você ' +
                (buy ? 'paga' : 'recebe') +
                ' cerca de ' +
                money(Math.round(q.original * 0.1)) +
                ' a mais.'}{' '}
            Liquidação em {date(q.due)}.
          </small>
          {buy ? (
            <>
              <div className="line">
                Importar • desembolso por unidade<b>{money(Math.round(total / qty))}</b>
              </div>
              <div className="line">
                Comprar na Serra • por unidade<b>{money(q.local / qty)}</b>
              </div>
              <div className="line">
                Produzir • por unidade boa, sem distribuição
                <b>{q.factory === null ? 'Sem fábrica' : money(q.factory)}</b>
              </div>
              <small>
                Há {available(g)} vagas na matriz. O pedido reserva espaço desde o embarque. Recebimento
                pelo custo original, com frete, seguro e tarifa. A proteção é despesa separada.
              </small>
            </>
          ) : (
            <div className="line">
              Margem estimada após imposto de 4%
              <b className={margin < 0 ? 'negative' : ''}>
                {q.basis === null ? 'Indisponível' : money(margin)}
              </b>
            </div>
          )}
          <p>
            Saída imediata de {money(q.extra + q.fee)}. Na chegada,{' '}
            {buy ? 'a matriz paga' : 'o comprador paga'} a fatura.{' '}
            {buy
              ? 'O saldo não pago vira conta vencida em reais.'
              : 'A receita e a baixa de estoque ocorrem no embarque.'}
          </p>
          {reason && <small className="negative">{reason}</small>}
          <button
            disabled={!!reason}
            className="full primary"
            onClick={() => {
              if (act({ type: buy ? 'import' : 'export', id, market: i, qty, lock })) tab('Rotas')
            }}
          >
            <Ship />
            {buy ? 'Confirmar importação' : 'Confirmar exportação'}
          </button>
        </>
      )}
    </>
  )
}
function Branch(page: Page) {
  const { g, i, id, act, go } = page,
    m = markets[i],
    o = g.world.offices[i],
    cash = g.book.balances.cash
  const [qty, size] = useState(30),
    [input, change] = useState(1500),
    [amount, enter] = useState(200)
  const value = input * 100,
    transfer = amount * 100,
    valid = Number.isInteger(amount) && amount > 0 && amount <= 50000
  if (o.opened < 0)
    return (
      <>
        <div className="row">
          <Warehouse />
          <h3>Abrir em {m.city}</h3>
        </div>
        <p>
          Envie produtos da matriz para vender no mercado local. A receita é convertida em reais a cada
          dia. A filial paga despesas mesmo sem mercadorias.
        </p>
        <div className="metrics">
          <div>
            Instalação<b>{money(m.setup)}</b>
          </div>
          <div>
            Operação por dia<b>{money(m.rent)}</b>
          </div>
          <div>
            Capacidade<b>{capacityAbroad} un.</b>
          </div>
        </div>
        <label>
          Capital inicial em reais
          <input
            type="number"
            min="1000"
            max="50000"
            value={input || ''}
            onChange={(e) => change(+e.target.value)}
          />
        </label>
        <small>
          De R$ 1.000 a R$ 50.000.{' '}
          {g.months.length
            ? 'Saldo da matriz após abertura • ' + money(cash - value - m.setup)
            : 'Encerre o primeiro mês antes de abrir uma filial.'}
        </small>
        <button
          className="full primary"
          disabled={
            !g.months.length ||
            !Number.isInteger(input) ||
            input < 1000 ||
            input > 50000 ||
            cash < value + m.setup
          }
          onClick={() => act({ type: 'overseas', market: i, amount: value })}
        >
          Abrir filial • {m.city}
        </button>
      </>
    )
  const b = o.book.balances,
    q = shipment(g, i, id, qty),
    s = statement(b, o.months[g.months.length - 1])
  return (
    <>
      <div className="between">
        <h3>
          {m.city} • {o.units} vendas
        </h3>
        <button onClick={() => go('Consolidado')}>
          Ver balanços <ChevronRight />
        </button>
      </div>
      <div className="metrics">
        <div>
          Caixa local<b>{money(b.cash)}</b>
        </div>
        <div>
          Resultado do mês<b className={s.net < 0 ? 'negative' : ''}>{money(s.net)}</b>
        </div>
        <div>
          Estoque
          <b>
            {inventory(o)} / {capacityAbroad}
          </b>
        </div>
      </div>
      <small>
        Operação • {money(m.rent)} por dia. Contas a pagar • {money(-b.due)}. Demanda perdida • {o.lost}{' '}
        un.
      </small>
      <div className="oceanFields">
        <Product {...page} />
        <label>
          Enviar unidades
          <input
            type="number"
            min="10"
            max="150"
            value={qty || ''}
            onChange={(e) => size(+e.target.value)}
          />
        </label>
      </div>
      <small>
        Disponível na filial • {count(o.lots[id])} un. • Preço local em reais{' '}
        {money(foreignPrice(g, i, id))}
      </small>
      {o.cargo ? (
        <p>
          {o.cargo.qty} × {catalog[o.cargo.id].name} em trânsito até {date(o.cargo.due)}.
        </p>
      ) : (
        <>
          <button
            className="full primary"
            disabled={!Number.isInteger(qty) || qty < 10 || qty > 150 || !!q.reason}
            onClick={() => act({ type: 'supplyAbroad', id, market: i, qty })}
          >
            Enviar da matriz • {money(q.price)}
          </button>
          <small>
            {q.reason || 'Custo de transporte, tarifa e seguro. A remessa interna não gera receita.'}
          </small>
        </>
      )}
      <label>
        Preço da filial • {o.percent}% da referência
        <select
          value={o.percent}
          onChange={(e) => act({ type: 'markup', market: i, percent: +e.target.value })}
        >
          {[80, 90, 100, 110, 120, 130, 140].map((n) => (
            <option key={n} value={n}>
              {n}%
            </option>
          ))}
        </select>
      </label>
      <div className="bxTrade">
        <label>
          Reais
          <input
            type="number"
            value={amount || ''}
            min="1"
            max="50000"
            onChange={(e) => enter(+e.target.value)}
          />
        </label>
        <button
          disabled={!valid || cash < transfer}
          onClick={() => act({ type: 'remit', market: i, back: false, amount: transfer })}
        >
          Aportar na filial
        </button>
        <button
          disabled={!valid || b.cash < transfer || b.due < 0}
          onClick={() => act({ type: 'remit', market: i, back: true, amount: transfer })}
        >
          Repatriar
        </button>
      </div>
    </>
  )
}
function Council(page: Page) {
  const { g, i, id, act, tab } = page,
    b = g.world.board,
    a = b.mandate
  const [role, pick] = useState(0),
    [limit, change] = useState(600),
    [candidate, select] = useState(1)
  const cash = g.book.balances.cash
  const c = b.director >= 0 ? b.director : candidate,
    d = directors[c]
  const offices = g.world.offices
  const focus = [
    'Rede internacional • ' + offices.filter((o) => o.opened >= 0).length + ' filiais abertas.',
    'Caixa após compromissos estimados • ' + money(cash - obligations(g)) + '.',
    'Cargas para filiais em trânsito • ' + offices.filter((o) => o.cargo).length + '.',
    'Demanda perdida no exterior • ' + offices.reduce((n, o) => n + o.lost, 0) + ' unidades.',
    'Estoque nas filiais externas • ' + offices.reduce((n, o) => n + inventory(o), 0) + ' unidades.',
    'Honorários de um mandato • ' + money(d.pay) + '.',
    'Remessas autorizadas já executadas • ' + b.loads + '.',
  ]
  const q = b.director >= 0 ? proposal(g, i, id) : null
  return (
    <>
      <div className="row">
        <Users />
        <h3>Conselho de administração</h3>
      </div>
      {b.role < 0 ? (
        <>
          <p>
            Defina seu cargo para acompanhar o indicador da área. O conselho permite contratar a
            diretoria e aprovar reposições com limite de gasto.
          </p>
          <label>
            Seu cargo
            <select value={role} onChange={(e) => pick(+e.target.value)}>
              {roles.map((r, k) => (
                <option key={k} value={k}>
                  {r}
                </option>
              ))}
            </select>
          </label>
          <small>{focus[role]}</small>
          {!g.months.length && <p>Encerre o primeiro mês para constituir o conselho.</p>}
          <button
            className="full primary"
            disabled={!g.months.length || cash < boardFee}
            onClick={() => act({ type: 'board', role })}
          >
            Fundar conselho • {money(boardFee)}
          </button>
        </>
      ) : (
        <>
          <small>
            {roles[b.role]} • {focus[b.role]}
          </small>
          {b.director < 0 ? (
            <label>
              Contratar por 30 dias
              <select value={candidate} onChange={(e) => select(+e.target.value)}>
                {directors.map((v, k) => (
                  <option key={k} value={k}>
                    {v.name} • {v.strategy}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <h4>
              {d.name} • até {date(b.until)}
            </h4>
          )}
          <p>
            {d.strategy} • Enviar {d.lot} unidades quando o saldo local cair para {d.threshold} ou menos.
            Manter pelo menos {d.buffer} na matriz.
          </p>
          {b.director < 0 ? (
            <button
              className="full primary"
              disabled={cash < d.pay || g.hour + 360 > 432000}
              onClick={() => act({ type: 'appoint', director: candidate })}
            >
              Contratar {d.name} • {money(d.pay)}
            </button>
          ) : a ? (
            <div className="card">
              <h4>Delegação ativa • {markets[a.market].city}</h4>
              <p>
                {catalog[a.id].name} • {a.loads} {a.loads === 1 ? 'remessa' : 'remessas'} • Transporte{' '}
                {money(a.spent)} de {money(a.limit)}
              </p>
              <progress value={a.spent} max={a.limit} />
              <button className="full" onClick={() => act({ type: 'revoke' })}>
                Revogar delegação
              </button>
            </div>
          ) : offices[i].opened < 0 ? (
            <button className="full" onClick={() => tab('Filiais')}>
              Abrir filial em {markets[i].city}
            </button>
          ) : (
            q && (
              <>
                <h4>Comitê de operações • {markets[i].city}</h4>
                <div className="oceanFields">
                  <Product {...page} />
                  <label>
                    Limite em R$
                    <input
                      type="number"
                      min="100"
                      max="3000"
                      value={limit || ''}
                      onChange={(e) => change(+e.target.value)}
                    />
                  </label>
                </div>
                <small>
                  Proposta • {money(q.price)} por remessa. Estoque local • {q.local}.{' '}
                  {q.reason || 'Após enviar, sobram ' + q.left + ' unidades na matriz.'}
                </small>
                <p className={cash - obligations(g) < limit * 100 ? 'negative' : ''}>
                  Comitê financeiro • {money(cash - obligations(g))} livres após compromissos. A verba
                  aprovada não fica reservada.
                </p>
                <button
                  className="full primary"
                  disabled={
                    !Number.isInteger(limit) || limit < 100 || limit > 3000 || limit * 100 < q.price
                  }
                  onClick={() => act({ type: 'delegate', market: i, id, limit: limit * 100 })}
                >
                  Aprovar reposição diária
                </button>
                <small>
                  A diretoria revisa as condições a cada virada de dia. Sem autorização, os envios
                  continuam manuais.
                </small>
              </>
            )
          )}
          <details open>
            <summary>Auditoria do conselho</summary>
            {b.log.map((e, k) => (
              <div className="line" key={k}>
                <small>{date(e.hour)}</small>
                <b>{e.text}</b>
              </div>
            ))}
          </details>
        </>
      )}
    </>
  )
}
export function International(props: Props) {
  const { g, act } = props
  const top = useRef<HTMLDivElement>(null)
  const [i, select] = useState(g.world.incoming?.market ?? g.world.outgoing?.market ?? 0),
    [id, choose] = useState(0)
  const [name, set] = useState('Rotas'),
    [notice, tell] = useState('')
  const m = markets[i]
  useLayoutEffect(() => {
    const panel = top.current?.parentElement
    if (panel) panel.scrollTop = 0
  }, [name])
  function tab(t: string) {
    tell('')
    set(t)
  }
  function doAction(a: Action) {
    const ok = act(a)
    tell(
      ok
        ? 'Decisão registrada. Os saldos foram atualizados.'
        : 'Confira as condições e o caixa da matriz.',
    )
    return ok
  }
  const page = { ...props, act: doAction, i, id, choose, tab }
  return (
    <div ref={top} className="overseas">
      <div className="oceanHeader">
        <div className="row">
          <Globe2 />
          <select
            aria-label="Mercado internacional"
            value={i}
            onChange={(e) => {
              select(+e.target.value)
              tell('')
            }}
          >
            {markets.map((v, k) => (
              <option key={k} value={k}>
                {v.country} • {v.city}
              </option>
            ))}
          </select>
        </div>
        <div>
          <strong>
            1 {m.currency} = {rateDisplay(fx(g.player.seed, i, g.hour))}
          </strong>
          <small>Matriz • {money(g.book.balances.cash)}</small>
        </div>
      </div>
      <div className="row tabs">
        {['Rotas', 'Importar', 'Exportar', 'Filiais', 'Conselho'].map((t) => (
          <button
            key={t}
            onClick={() => tab(t)}
            aria-pressed={name === t}
            className={name === t ? 'active' : ''}
          >
            {t}
          </button>
        ))}
      </div>
      {notice && (
        <small role="status" className="row">
          <ShieldCheck />
          {notice}
        </small>
      )}
      {name === 'Rotas' && (
        <>
          <WorldMap g={g} i={i} select={select} />
          <Routes {...page} />
        </>
      )}
      {(name === 'Importar' || name === 'Exportar') && (
        <Quote key={name} page={page} buy={name === 'Importar'} />
      )}
      {name === 'Filiais' && <Branch key={i} {...page} />}
      {name === 'Conselho' && <Council {...page} />}
    </div>
  )
}
