import { SeriesReader } from './common'
import { useLayoutEffect, useRef, useState } from 'react'
import { Wheat, Cloud, Leaf, Zap, Check, Clock3, ChartSpline, Landmark } from 'lucide-react'
import type { Action, Game } from '../game/engine'
import { catalog, districts } from '../systems/economy'
import { activeStore, available } from '../systems/network'
import { count } from '../systems/inventory'
import { analyze, policies, type Observation } from '../systems/analysis'
import { markets } from '../systems/international'
import {
  projects,
  currentProject,
  stageHours,
  canLaunch,
  projectQuote,
  bakery,
  evaluate,
  plans,
  adCost,
  hosting,
} from '../systems/strategy'
import { eras } from '../systems/history'
import { money, date } from './common'
import './strategy.css'

type Props = {
  root: Game
  act: (a: Action) => boolean
  advance: (n: number) => void
  go: (name: string) => void
}
const tabs = ['Demanda', 'Projetos', 'Padaria', 'SaaS', 'Impacto', 'História'] as const
type Tab = (typeof tabs)[number]
type Page = Props & { tab: (t: Tab) => void }
const icons = [Wheat, Cloud, Zap, Leaf]
const num = (n: number | null) =>
  n === null ? '—' : n.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
const day = (n: number) =>
  date(n * 12)
    .split(' •')[0]
    .slice(0, -5)
function Select({
  label,
  options,
  value,
  set,
}: {
  label: string
  options: string[]
  value: number
  set: (n: number) => void
}) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => set(+e.target.value)}>
        {options.map((s, i) => (
          <option key={s} value={i}>
            {s}
          </option>
        ))}
      </select>
    </label>
  )
}
export function Strategy(props: Props) {
  const [page, tab] = useState<Tab>('Demanda')
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    ref.current!.parentElement!.scrollTop = 0
  }, [page])
  const p = { ...props, tab }
  const g = page === 'Demanda' ? activeStore(props.root) : props.root
  return (
    <div className="strategy" ref={ref}>
      <div className="between">
        <small>
          {g.isBranch ? 'Filial' : 'Matriz'} • {districts[g.site].name} • {date(g.hour)}
        </small>
        <strong>{money(g.book.balances.cash)}</strong>
      </div>
      <div className="row tabs">
        {tabs.map((t) => (
          <button
            key={t}
            className={page === t ? 'active' : ''}
            aria-pressed={page === t}
            onClick={() => tab(t)}
          >
            {t}
          </button>
        ))}
      </div>
      {page === 'Demanda' && <Demand {...p} />}
      {page === 'Projetos' && <Projects {...p} />}
      {page === 'Padaria' && <Bakery {...p} />}
      {page === 'SaaS' && <Software {...p} />}
      {page === 'Impacto' && <Impact {...p} />}
      {page === 'História' && <History {...p} />}
    </div>
  )
}

function Chart({ data }: { data: Observation[] }) {
  const [pick, select] = useState(data.length - 1)
  const selected = data[pick]
  const peak = Math.max(2, Math.ceil(Math.max(...data.map((p) => p.want)) / 2) * 2),
    w = 550 / data.length
  return (
    <div className="card demand-chart">
      <div className="between">
        <h4>
          <ChartSpline />
          Unidades por dia
        </h4>
        <small>
          <strong>Vendidas</strong> • <span>Sem atendimento</span>
        </small>
      </div>
      <svg viewBox="0 0 600 140" role="img" aria-label="Procura diária dividida em vendas e faltas">
        <defs>
          <pattern
            id="lostOrders"
            width="6"
            height="6"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(35)"
          >
            <rect width="6" height="6" fill="#ffd471" />
            <path d="M0 0V6" stroke="#915519" strokeWidth="3" />
          </pattern>
        </defs>
        <rect x={35 + w * pick} y={5} width={w} height={111} fill="#ffffff17" stroke="#e6efff" rx={4} />
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <text x="25" y={116 - i * 51} textAnchor="end">
              {(i * peak) / 2}
            </text>
            <path d={'M35 ' + (112 - i * 51) + ' h550'} stroke="#344a64" />
          </g>
        ))}
        {data.map((d, i) => (
          <g key={d.day} transform={'translate(' + (35 + w * (i + 0.5)) + ',112)'}>
            <title>
              {day(d.day)} • {d.want} pedidos • {d.sold} vendas
            </title>
            <rect
              x={-Math.min(w * 0.36, 23)}
              y={(-d.want * 102) / peak}
              width={Math.min(w * 0.72, 46)}
              height={(d.want * 102) / peak}
              fill="url(#lostOrders)"
              rx="2"
            />
            <rect
              x={-Math.min(w * 0.36, 23)}
              y={(-d.sold * 102) / peak}
              width={Math.min(w * 0.72, 46)}
              height={(d.sold * 102) / peak}
              fill="#4addb2"
              rx="2"
            />
            {i % Math.ceil(data.length / 8) === 0 && (
              <text y={20} textAnchor="middle">
                {day(d.day)}
              </text>
            )}
          </g>
        ))}
      </svg>
      <SeriesReader
        name="Dia da procura"
        index={pick}
        last={data.length - 1}
        value={
          day(selected.day) +
          ' • ' +
          selected.sold +
          ' vendas • ' +
          (selected.want - selected.sold) +
          ' faltas'
        }
        select={select}
      />
    </div>
  )
}
function Demand({ root, act, go }: Page) {
  const g = activeStore(root)
  const [id, product] = useState(0),
    [period, setPeriod] = useState(1),
    [market, choose] = useState(0)
  const s = analyze(g.strategy.observations[id], [7, 14, 30][period])
  const stock = count(g.products[id].lots)
  const routes = s ? policies(g, id, s.forecast, market) : []
  const external = routes[2]?.external
  return (
    <>
      <div className="fields">
        <Select label="Produto" options={catalog.map((p) => p.name)} value={id} set={product} />
        <Select
          label="Amostra"
          options={['7 dias', '14 dias', '30 dias']}
          value={period}
          set={setPeriod}
        />
      </div>
      {!s ? (
        <div className="card">
          <h3>Primeira amostra</h3>
          <p>
            Mantenha a loja aberta por um dia inteiro, das 8h às 20h. Mesmo com a prateleira vazia,
            registramos a procura.
          </p>
          <button onClick={() => go(g.open ? 'Tempo' : 'Estoque')}>
            {g.open ? 'Gerir tempo' : 'Conferir estoque'}
          </button>
        </div>
      ) : (
        <>
          <Chart key={id + '-' + period} data={s.data} />
          <div className="metrics">
            <div>
              Média diária<b>{num(s.avg)} un.</b>
            </div>
            <div>
              Pedidos perdidos<b className={s.lost ? 'negative' : ''}>{s.lost} un.</b>
            </div>
            <div>
              Próximo dia<b>{s.forecast} un.</b>
            </div>
          </div>
          <details>
            <summary>
              Estatísticas • {s.data.length === 1 ? '1 dia completo' : s.data.length + ' dias completos'}{' '}
              • {num(s.risk * 100)}% com faltas
            </summary>
            <div className="metrics">
              <div>
                Mediana<b>{num(s.median)}</b>
              </div>
              <div>
                Moda<b>{s.modes.join(', ') || 'Sem moda'}</b>
              </div>
              <div>
                Desvio padrão<b>{num(s.sd)} un.</b>
              </div>
              <div>
                Variância<b>{num(s.variance)} un²</b>
              </div>
              <div>
                Preço × procura (r)<b>{num(s.price.correlation)}</b>
              </div>
              <div>
                Variação por R$ 1<b>{num(s.price.slope)} un.</b>
              </div>
            </div>
            <p>
              Tendência linear de {num(s.trend)} un. por dia observado. A previsão extrapola a reta em um
              dia. Com uma observação, usa a própria procura.
            </p>
            <p>
              Faltou estoque ou atendimento em {s.misses} dias. O percentual é a probabilidade empírica
              na amostra. A regressão usa o preço médio diário. Correlação não implica causalidade. O
              traço indica falta de variação para estimar o indicador.
            </p>
            <small>
              Frequência por procura diária •{' '}
              {[...s.frequency].map(([q, n]) => q + ' un. × ' + n).join(' · ')}
            </small>
            {s.data.map((d) => (
              <div className="line" key={d.day}>
                <b>{day(d.day)}</b>
                {money(Math.round(d.priceSum / 12))} • {d.want} pedidos • {d.sold} vendas
              </div>
            ))}
          </details>
          <div className="between">
            <div>
              <h3>Reposição para 3 dias</h3>
              <small>
                {stock} em estoque • {available(g)} vagas livres
              </small>
            </div>
            {!g.isBranch && (
              <Select
                label="Origem externa"
                options={markets.map((m) => m.country)}
                value={market}
                set={choose}
              />
            )}
          </div>
          {routes.slice(0, g.isBranch ? 2 : 3).map((r, i) => (
            <div className="line" key={i}>
              <div>
                <b>{['Serra', 'Vale', markets[market].supplier][i]}</b> •{' '}
                {r.hours ? r.hours / 12 + ' dias' : 'agora'}
                <small>
                  {r.lost} faltas até chegar • ideal {r.need} un.
                </small>
              </div>
              {i === 2 ? (
                r.external ? (
                  <strong>
                    {r.qty} un. ≈ {money(r.cost)}
                  </strong>
                ) : (
                  <button onClick={() => go('Exterior')}>Ver rotas</button>
                )
              ) : (
                <button
                  disabled={!r.qty}
                  onClick={() => act({ type: i ? 'order' : 'buy', id, qty: r.qty })}
                >
                  {i ? 'Pedir' : 'Comprar'} {r.qty} • {money(r.cost)}
                </button>
              )}
            </div>
          ))}
          {external && !g.isBranch && (
            <details key={market + '-' + id + '-' + period}>
              <summary>
                Revisar importação • {markets[market].country} • {catalog[id].name}
              </summary>
              <p>
                {money(external.extra)} agora em frete, seguro e tarifa. Fatura estimada em{' '}
                {money(external.original)} na chegada em {date(external.due)}. Sem trava, a fatura varia
                com o câmbio.
              </p>
              <button
                className="primary full"
                onClick={() => act({ type: 'import', market, id, qty: external.qty, lock: false })}
              >
                Importar {external.qty} un. sem trava
              </button>
            </details>
          )}
          <small>
            Projeção com procura constante, entregas já agendadas e espaço compartilhado. A Vale pode
            atrasar um dia. Para travar o câmbio ou alterar o lote, use Exterior.
          </small>
        </>
      )}
    </>
  )
}

function Projects({ root: g, act, advance, tab }: Page) {
  const active = currentProject(g),
    s = g.strategy
  const [board, view] = useState(false)
  const [selected, select] = useState(active >= 0 ? active : Math.max(0, s.done.indexOf(false))),
    [fast, rush] = useState(false)
  const id = active >= 0 ? active : selected,
    p = projects[id],
    steps = s.stages[id],
    q = projectQuote(g, id, fast)
  const total = steps.reduce((sum, e) => sum + e.cost + e.late, 0)
  const end = steps.at(-1)?.end ?? 0,
    remaining = end - g.hour
  const start = steps[0]?.start ?? g.hour
  let cursor = start
  const timeline = p.steps.map((name, i) => {
    const entry = steps[i],
      begin = entry?.start ?? Math.max(cursor, g.hour)
    cursor = entry?.end ?? begin + (steps.length === i && remaining <= 0 ? q.duration : stageHours[i])
    return { name, entry, begin, end: cursor }
  })
  const length = Math.max(cursor - start, 30)
  return (
    <>
      <div className="project-list">
        {projects.map((v, i) => {
          const Icon = icons[i]
          return (
            <button
              key={v.name}
              disabled={active >= 0 && active !== i}
              className={id === i ? 'active' : ''}
              onClick={() => select(i)}
            >
              <Icon />
              {v.name}
              {s.done[i] && <Check />}
            </button>
          )
        })}
      </div>
      <div className="card">
        <h4>Equipe de {p.lead}</h4>
        <p>{p.goal}</p>
        <div className="line">
          Orçamento de {money(p.budget)}
          <b className={total > p.budget ? 'negative' : ''}>{money(total)} aplicados</b>
        </div>
        <div className="line">
          Prazo • {date(q.deadline)}
          <b>
            {s.done[id] ? 'Entregue' : 'Previsão'} • {date(cursor)}
          </b>
        </div>
        <div className="row tabs">
          <button className={!board ? 'active' : ''} onClick={() => view(false)}>
            Cronograma
          </button>
          <button className={board ? 'active' : ''} onClick={() => view(true)}>
            Kanban
          </button>
        </div>
        {board ? (
          <div className="metrics">
            {['A fazer', 'Em execução', 'Concluídas'].map((title, column) => (
              <div key={title}>
                {title}
                {timeline
                  .filter((t) => (!t.entry ? 0 : t.end > g.hour ? 1 : 2) === column)
                  .map((t) => (
                    <b key={t.name}>{t.name}</b>
                  ))}
              </div>
            ))}
          </div>
        ) : (
          <div className="gantt">
            {timeline.map(({ name, entry, begin, end }, i) => (
              <div key={name}>
                <small>
                  {name} •{' '}
                  {entry
                    ? end <= g.hour
                      ? 'Concluída'
                      : 'Em execução'
                    : i === steps.length && remaining <= 0
                      ? 'Para aprovar'
                      : 'Aguardando'}
                  {entry
                    ? ' • ' +
                      money(entry.cost + entry.late) +
                      (entry.issue ? ' • Retrabalho' : '') +
                      (entry.late ? ' • Multa de ' + money(entry.late) : '')
                    : ''}
                </small>
                <div className="track">
                  <i style={{ left: 3000 / length + '%' }} />
                  <span
                    style={{
                      width: (100 * (end - begin)) / length + '%',
                      left: (100 * (begin - start)) / length + '%',
                      background: entry ? (end <= g.hour ? 'var(--green)' : 'var(--gold)') : '#8aa7ca',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
        <small>
          Caminho crítico • uma equipe, três etapas em sequência. O prazo de 30 h aparece em dourado no
          cronograma.
        </small>
      </div>
      {s.done[id] ? (
        <button
          className="primary full"
          onClick={() => tab(id === 0 ? 'Padaria' : id === 1 ? 'SaaS' : 'Impacto')}
        >
          Ver resultado
        </button>
      ) : remaining > 0 ? (
        <button className="primary full" onClick={() => advance(remaining)}>
          <Clock3 /> Avançar até o marco • {remaining} h
        </button>
      ) : (
        <>
          <div className="row tabs">
            <button className={!fast ? 'active' : ''} onClick={() => rush(false)}>
              Normal • risco de 20%
            </button>
            <button className={fast ? 'active' : ''} onClick={() => rush(true)}>
              Reforço • metade do tempo
            </button>
          </div>
          <small>
            Retrabalho custa R$ 45 e soma 6 h. Reforço custa 25% a mais e elimina esse risco. Atraso na
            entrega custa R$ 30 por dia iniciado. Reserve até {money(q.maximum)} para esta etapa.
          </small>
          <button
            className="primary full"
            disabled={g.book.balances.cash < q.maximum}
            onClick={() => act({ type: 'stage', id, fast })}
          >
            Aprovar • {p.steps[steps.length]} • {q.duration} h • {money(q.cost + q.fine)}
          </button>
        </>
      )}
    </>
  )
}

function Locked({ id, tab }: { id: number; tab: Page['tab'] }) {
  return (
    <div className="card">
      <h4>Projeto necessário</h4>
      <h3>{projects[id].name}</h3>
      <p>{projects[id].goal}</p>
      <button className="primary full" onClick={() => tab('Projetos')}>
        Abrir projetos
      </button>
    </div>
  )
}
function Bakery({ root: g, act, advance, tab }: Page) {
  const [mix, set] = useState<[number, number, number]>([2, 2, 2])
  if (!g.strategy.done[0]) return <Locked id={0} tab={tab} />
  const cap = bakery(g),
    order = evaluate(cap, mix),
    last = g.strategy.bakery,
    optimal = last && evaluate(cap, last.best)
  return (
    <>
      <h4>
        <Wheat />
        Padaria artesanal
      </h4>
      <h3>Quais encomendas aceitar?</h3>
      <p>
        Maximize a margem de um turno com 24 blocos de forno e 24 de equipe. Cada bloco dura 15 minutos.
      </p>
      {last && (
        <div className="card" role="status">
          <h4>Turno de {day(last.day)} • pães / tortas / biscoitos</h4>
          <div className="line">
            Seu mix • {last.mix.join(' / ')}
            <b>{money(last.margin)}</b>
          </div>
          <div className="line">
            Ótimo • {last.best.join(' / ')}
            <strong>{money(last.optimum)}</strong>
          </div>
          <p>
            {last.optimum === last.margin
              ? 'Você atingiu o máximo!'
              : 'Você deixou de ganhar ' + money(last.optimum - last.margin) + '.'}{' '}
            Calculamos a maior margem possível respeitando pedidos, horas e caixa. O ótimo ocupa{' '}
            {optimal?.oven} blocos de forno e {optimal?.labor} de equipe.
          </p>
        </div>
      )}
      {last?.day === cap.day ? (
        <button className="full" onClick={() => advance(12 - (g.hour % 12))}>
          Ir para o próximo turno
        </button>
      ) : (
        <>
          {cap.items.map((p, i) => (
            <div key={p.name} className="line">
              <div>
                <b>{p.name}</b> • até {p.orders} lotes
                <small>
                  Forno {p.oven} • Equipe {p.labor} • Margem {money(p.price - p.cost)} por lote
                </small>
              </div>
              <input
                type="number"
                min={0}
                max={p.orders}
                value={mix[i]}
                aria-label={p.name}
                onChange={(e) => {
                  const next: [number, number, number] = [...mix]
                  next[i] = +e.target.value
                  set(next)
                }}
              />
            </div>
          ))}
          <div className="metrics">
            <div>
              Forno<b className={order.oven > 24 ? 'negative' : ''}>{order.oven} / 24</b>
            </div>
            <div>
              Equipe<b className={order.labor > 24 ? 'negative' : ''}>{order.labor} / 24</b>
            </div>
            <div>
              Margem<b>{money(order.margin)}</b>
            </div>
          </div>
          <small>
            Desembolso de {money(order.cost)} • recebimento imediato de {money(order.revenue)}. Um turno
            por dia.
          </small>
          <button
            className="primary full"
            disabled={!order.valid || !order.cost}
            onClick={() => act({ type: 'bake', mix })}
          >
            {order.valid ? 'Atender encomendas' : 'Revise pedidos, capacidade e caixa'}
          </button>
        </>
      )}
    </>
  )
}
function Software({ root: g, act, advance, tab }: Page) {
  const [tier, set] = useState(1),
    [ads, buy] = useState(false)
  if (!g.strategy.done[1]) return <Locked id={1} tab={tab} />
  const a = g.strategy.app,
    mrr = a.clients * a.price,
    rate = plans.find((p) => p.price === a.price)?.churn
  const next = !canLaunch(g)
  return (
    <>
      <h4>
        <Cloud />
        Agenda na Nuvem • software por assinatura
      </h4>
      <h3>
        {a.clients} assinantes • {money(a.revenue)} recebidos
      </h3>
      <div className="metrics">
        <div>
          MRR mensal<b>{money(mrr)}</b>
        </div>
        <div>
          ARR anualizado<b>{money(mrr * 12)}</b>
        </div>
        <div>
          Churn observado<b>{a.previous ? num((a.left * 100) / a.previous) + '%' : '—'}</b>
        </div>
        <div>
          CAC médio<b>{a.added ? money(Math.round(a.spent / a.added)) : '—'}</b>
        </div>
        <div>
          LTV estimado<b>{rate ? money(Math.round(((a.price - hosting) * 100) / rate)) : '—'}</b>
        </div>
        <div>
          Última campanha<b>+{a.lastAdded} clientes</b>
        </div>
      </div>
      <p>
        O custo de aquisição (CAC) divide a publicidade por todos os clientes conquistados. O LTV estima
        a margem de um cliente ao longo do contrato, dividindo a mensalidade líquida de hospedagem pelo
        cancelamento esperado.
      </p>
      {a.due > 0 && (
        <div className="card">
          <h4>Próxima cobrança • {date(a.due)}</h4>
          <p>
            {money(a.price)} por cliente • hospedagem de {money(hosting)} por conta. A última cobrança
            teve {a.left} cancelamentos.
          </p>
          <button className="full" onClick={() => advance(a.due - g.hour)}>
            Avançar até a cobrança ou fechamento
          </button>
        </div>
      )}
      {next ? (
        <small>
          O plano se renova automaticamente. Para captar clientes ou mudar o preço da base, volte na hora
          da cobrança.
        </small>
      ) : (
        <>
          <Select
            label="Mensalidade da base • cancelamento esperado"
            value={tier}
            set={set}
            options={plans.map((p) => money(p.price) + ' • ' + p.churn + '% por ciclo')}
          />
          <label className="row">
            <input type="checkbox" checked={ads} onChange={(e) => buy(e.target.checked)} />
            Anúncios • {money(adCost)} por campanha
          </label>
          <small>
            Teste o produto mínimo viável (MVP) com {ads ? '36 a 42' : '9 a 15'} interessados. Preços
            maiores reduzem a conversão. A primeira cobrança ocorre após 30 dias.
          </small>
          <button className="primary full" onClick={() => act({ type: 'pilot', tier, ads })}>
            {a.cycles ? 'Iniciar nova campanha' : 'Testar MVP'}
          </button>
        </>
      )}
    </>
  )
}

function Impact({ root: g, tab }: Page) {
  const s = g.strategy
  return (
    <>
      <h4>
        <Leaf />
        Produção • fábrica e padaria
      </h4>
      <h3>Pegada acumulada</h3>
      <div className="metrics">
        <div>
          Energia<b>{num(s.energy / 100)} kWh</b>
        </div>
        <div>
          Emissão simulada<b>{num(s.energy / 1000)} kg CO₂e</b>
        </div>
        <div>
          Perdas<b>{s.scrap} porções</b>
        </div>
      </div>
      <p>
        Estimativa fictícia de R$ 1 por kWh e 0,1 kg de CO₂ equivalente por kWh. Cada porção é uma
        unidade descartada na fábrica ou uma sobra de insumo na padaria.
      </p>
      {projects.slice(2).map((p, i) => {
        const Icon = icons[i + 2]
        return (
          <div key={p.name} className="card">
            <h4>
              <Icon />
              {p.name} • {s.done[i + 2] ? 'Ativo' : money(p.budget)}
            </h4>
            <p>{p.goal}</p>
            <strong>
              {i === 0 ? money(s.saved) + ' de energia economizada' : s.recovered + ' porções poupadas'}
            </strong>
          </div>
        )
      })}
      <small>
        A economia compara o mesmo lote com o processo original. Só novas ordens recebem as melhorias.
        Reputação atual de {num(g.rep)} / 100.
      </small>
      <button className="full" onClick={() => tab('Projetos')}>
        Ver projetos
      </button>
    </>
  )
}

function History({ root, act }: Page) {
  const [index, choose] = useState(0),
    [qty, buy] = useState(12),
    [price, ask] = useState(8)
  const pick = (i: number) => {
    choose(i)
    buy(10)
    ask(eras[i].reference[0])
  }
  const era = eras[index],
    c = root.strategy.cases[index],
    i = c.rounds.length
  const blocked = era.interruption && i === 1
  const units = blocked ? 0 : qty,
    cost = units * era.cost[i],
    loan = Math.max(0, cost - c.cash)
  const valid =
    loan <= era.credit &&
    units >= 0 &&
    units <= 40 &&
    Number.isInteger(units) &&
    Number.isInteger(price) &&
    price > 0 &&
    price <= (era.cap ?? 20)
  return (
    <>
      <Select label="Cenário brasileiro" value={index} set={pick} options={eras.map((e) => e.name)} />
      <div className="card">
        <h4>
          <Landmark />
          Contexto histórico
        </h4>
        <p>{era.fact}</p>
        <small>Referência • {era.source}</small>
      </div>
      <h3>Loja Horizonte • simulação fictícia</h3>
      <p>
        {era.task} Termine três rodadas com ao menos 100 fichas em caixa. O estoque restante não vale
        pontos. Este exercício não mexe nas finanças da carreira.
      </p>
      <div className="metrics">
        <div>
          Caixa<b>{c.cash} fichas</b>
        </div>
        <div>
          Estoque<b>{c.stock} un.</b>
        </div>
        <div>
          Recorde<b>{c.best ?? '—'}</b>
        </div>
      </div>
      {c.rounds.map((r, n) => (
        <small key={n}>
          Rodada {n + 1} • comprou {r.qty}, vendeu {r.sold} a {r.price} • {r.lost} faltas • {r.interest}{' '}
          de juros • saldo {r.cash}
        </small>
      ))}
      {i === 3 || c.cash < 0 ? (
        <div className="card" role="status">
          <h3>
            {c.cash >= 100
              ? 'Reserva preservada!'
              : c.cash < 0
                ? 'Caixa negativo'
                : 'Reserva abaixo da meta'}
          </h3>
          <p>
            {c.stock
              ? 'Houve capital parado em estoque. Teste compras menores.'
              : c.rounds.some((r) => r.lost)
                ? 'Houve pedidos perdidos. Teste outro preço ou antecipe a reposição.'
                : 'Teste a margem em diferentes faixas de preço.'}
          </p>
          <button
            className="full"
            onClick={() => {
              if (act({ type: 'retry', era: index })) pick(index)
            }}
          >
            Jogar novamente
          </button>
        </div>
      ) : (
        <>
          <div className="line">
            <b>Rodada {i + 1} de 3</b>
            {blocked ? 'Entregas suspensas' : 'Custo ' + era.cost[i]} • referência {era.reference[i]} •
            procura base {era.orders[i]}
          </div>
          <div className="fields">
            <label>
              Comprar até 40 unidades
              <input
                disabled={blocked}
                type="number"
                value={units}
                min={0}
                max={40}
                onChange={(e) => buy(+e.target.value)}
              />
            </label>
            <label>
              Preço em fichas (1 a {era.cap ?? 20})
              <input
                type="number"
                value={price}
                min={1}
                max={era.cap ?? 20}
                onChange={(e) => ask(+e.target.value)}
              />
            </label>
          </div>
          <small>
            Cada ficha acima da referência reduz a procura em 3, cada ficha abaixo aumenta em 3. Despesa
            fixa de 18 por rodada. Crédito de até {era.credit} fichas, quitado após a venda com juros de
            10% arredondados para cima.
          </small>
          <button
            className="primary full"
            disabled={!valid}
            onClick={() => act({ type: 'scenario', era: index, qty: units, price })}
          >
            {valid
              ? 'Concluir rodada • compra de ' + cost + ' • crédito usado ' + loan
              : 'Confira o crédito e os limites'}
          </button>
        </>
      )}
    </>
  )
}
