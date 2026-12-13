import { useState } from 'react'
import { Factory, FastForward, Boxes, Truck, Wrench, PackageCheck } from 'lucide-react'
import { type Game, type Action, quote } from '../game/engine'
import { FactoryFloor } from '../game/FactoryFloor'
import { catalog, districts } from '../systems/economy'
import { count, value, withdraw } from '../systems/inventory'
import { activeStore, available, stores } from '../systems/network'
import {
  lines,
  recipes,
  warehouseRent,
  materialPrice,
  estimate,
  nextIndustrial,
  serviceInfo,
  volume,
  rawSpace,
  rate,
  vanPrice,
  expansionCost,
  route,
  type Plant,
} from '../systems/industry'
import { date, money } from './common'

type Props = { root: Game; act: (a: Action) => boolean }
function Install({ root, act }: Props) {
  const [site, place] = useState(root.site),
    [model, pick] = useState(0)
  const line = lines[model]
  return (
    <>
      <h3>Monte sua primeira linha</h3>
      <p>
        Produza café, mel e azeite para toda a rede. O aluguel inclui o centro de distribuição e vence
        todo mês, mesmo sem produção.
      </p>
      <label>
        Galpão e centro de distribuição
        <select value={site} onChange={(e) => place(+e.target.value)}>
          {districts.map((d, i) => (
            <option key={i} value={i}>
              {d.name} • {money(warehouseRent[i])}/mês • {route(i, root.site, false, 1).km} km da matriz
            </option>
          ))}
        </select>
      </label>
      <div className="vendors">
        {lines.map((l, i) => (
          <button
            key={i}
            className={model === i ? 'active' : ''}
            aria-pressed={model === i}
            onClick={() => pick(i)}
          >
            <Factory />
            <div>
              {l.name} • {money(l.price)}
              <small>
                {8 * l.speed} a {12 * l.speed} un./h • revisão a cada {l.limit} un.
              </small>
            </div>
          </button>
        ))}
      </div>
      <small>
        A fábrica fica vinculada à matriz. Escolha um bairro próximo das lojas para reduzir os fretes. A
        instalação é permanente.
      </small>
      <button
        className="full primary"
        disabled={line.price > root.book.balances.cash}
        onClick={() => act({ type: 'plant', model, site })}
      >
        Instalar fábrica • {money(line.price)}
      </button>
      {line.price > root.book.balances.cash && (
        <p>Saldo insuficiente na matriz. Consulte Rede para transferir recursos.</p>
      )}
    </>
  )
}
const panels = [
  ['Compras', Boxes],
  ['Produção', Factory],
  ['Distribuição', Truck],
  ['Oficina', Wrench],
] as const
export function Industry({ root, act, step, reduce }: Props & { step: () => void; reduce: boolean }) {
  const f = root.plant
  const [tab, open] = useState(f?.job || (f && volume(f.raw)) ? 1 : f && volume(f.goods) ? 2 : 0)
  const [id, pick] = useState(f?.job?.id ?? Math.max(0, f?.raw.findIndex((l) => l.length > 0) ?? 0))
  const [qty, set] = useState(100)
  const cash = root.book.balances.cash
  const next = nextIndustrial(root)
  const until = Math.min(360 - (root.hour % 360), next - root.hour)
  const active = f?.job,
    raw = count(f?.raw[id] ?? [])
  const plan = f && estimate(root, id, Number.isInteger(qty) && qty >= 10 && qty <= 200 ? qty : 100)
  const blocked = f && (serviceInfo(f, false).broken || f.machine.ready > root.hour)
  const canStart =
    f &&
    plan &&
    !active &&
    !blocked &&
    qty === plan.qty &&
    qty <= raw &&
    volume(f.goods) + qty <= f.capacity &&
    cash >= plan.cash
  const product = catalog[id]
  return (
    <div className="industry">
      <div className="between">
        <h4>
          <Factory />
          {f ? districts[f.site].name + ' • ' + lines[f.model].name : 'Polo industrial'}
        </h4>
        <small>
          Caixa da matriz • <strong>{money(cash)}</strong>
        </small>
      </div>
      <FactoryFloor plant={f} hour={root.hour} reduce={reduce} />
      {!f ? (
        <Install root={root} act={act} />
      ) : (
        <>
          <div className="between productionStatus">
            <small>
              {blocked ? (
                <span className="risk">
                  {f.machine.ready > root.hour ? 'Em revisão' : 'Linha parada • Faça a manutenção'}
                </span>
              ) : active ? (
                'OP ' +
                active.serial +
                ' • ' +
                catalog[active.id].name +
                ' • ' +
                active.elapsed +
                '/' +
                active.hours +
                'h'
              ) : (
                'Linha livre'
              )}
              <br />
              Insumos {volume(f.raw)} • CD {volume(f.goods)}/{f.capacity}
            </small>
            {Number.isFinite(next) && (
              <button onClick={step}>
                <FastForward />
                {until < next - root.hour ? 'Fechar mês' : 'Avançar ' + until + 'h'}
              </button>
            )}
          </div>
          <div className="row tabs">
            {panels.map(([label, Icon], i) => (
              <button
                key={label}
                className={tab === i ? 'active' : ''}
                aria-pressed={tab === i}
                onClick={() => open(i)}
              >
                <Icon />
                {label}
              </button>
            ))}
          </div>
          {tab === 0 &&
            f.pending.map((p, i) => (
              <div className="line" key={i}>
                {p.qty} × {recipes[p.id].raw} {p.delayed ? '• Atraso de 12h' : ''}
                <b>{date(p.due)}</b>
              </div>
            ))}
          {(tab === 0 || (tab === 1 && !active)) && (
            <div className="fields">
              <label>
                Produto da linha
                <select value={id} onChange={(e) => pick(+e.target.value)}>
                  {catalog.map((p, i) => (
                    <option key={i} value={i}>
                      {p.name} • {count(f.raw[i])} porções
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Quantidade de porções
                <input
                  type="number"
                  min={tab === 0 ? 1 : 10}
                  max={tab === 0 ? 500 : 200}
                  value={qty || ''}
                  onChange={(e) => set(+e.target.value)}
                />
              </label>
            </div>
          )}
          {tab === 0 && (
            <>
              <small>
                {recipes[id].raw} • {recipes[id].portion} por porção • {rawSpace(f)} vagas livres. Até
                500 por pedido.
              </small>
              <div className="vendors">
                {[true, false].map((direct) => {
                  const unit = materialPrice(root, id, direct)
                  return (
                    <button
                      key={String(direct)}
                      disabled={
                        !Number.isInteger(qty) ||
                        qty < 1 ||
                        qty > 500 ||
                        qty > rawSpace(f) ||
                        cash < unit * qty
                      }
                      onClick={() => {
                        if (act({ type: 'supply', id, qty, direct }) && direct) {
                          set(Math.min(200, Math.max(10, qty)))
                          open(1)
                        }
                      }}
                    >
                      <div>
                        {direct ? 'Central' : 'Origem'} • {money(unit)}/un.
                        <small>{direct ? 'Receba agora' : '24h • 28% de atraso de 12h'}</small>
                        <strong>Comprar • {money(Math.max(qty, 0) * unit)}</strong>
                      </div>
                    </button>
                  )
                })}
              </div>
              {!Number.isInteger(qty) || qty < 1 || qty > 500 || qty > rawSpace(f) ? (
                <p className="risk">Confira a quantidade e as vagas do galpão.</p>
              ) : (
                cash < materialPrice(root, id, false) * qty && (
                  <p className="risk">Caixa insuficiente na matriz.</p>
                )
              )}
              <small>
                Frete incluído. O galpão reserva espaço para os pedidos. Cada lote consome de 10 a 200
                porções.
              </small>
              {raw > 0 && (
                <button
                  className="full"
                  onClick={() => {
                    set(Math.min(200, raw))
                    open(1)
                  }}
                >
                  Planejar produção de {product.name}
                </button>
              )}
            </>
          )}
          {tab === 1 && plan && (
            <>
              {active ? (
                <>
                  <h3>
                    Ordem {active.serial} • {catalog[active.id].name}
                  </h3>
                  <progress value={active.elapsed} max={active.hours} />
                  <p>
                    {active.elapsed === 0
                      ? 'Preparação'
                      : active.elapsed === active.hours - 1
                        ? 'Envase e embalagem'
                        : recipes[active.id].steps}{' '}
                    • {active.good} un. previstas • {money(active.total)} em elaboração
                  </p>
                  {blocked && (
                    <button className="full" onClick={() => open(3)}>
                      Ver manutenção
                    </button>
                  )}
                </>
              ) : (
                <>
                  <small>
                    {recipes[id].portion} de {recipes[id].raw.toLowerCase()} por porção •{' '}
                    {recipes[id].steps}, envase e embalagem • {rate(f, id)} un./h
                  </small>
                  {qty === plan.qty ? (
                    <>
                      <div className="metrics">
                        <div>
                          Saída prevista
                          <b>
                            {plan.good} un. em {plan.hours}h
                          </b>
                        </div>
                        <div>
                          Custo por item<strong>{money(Math.round(plan.total / plan.good))}</strong>
                        </div>
                        <div>
                          Compra na Serra<b>{money(quote(root, id))}</b>
                        </div>
                      </div>
                      {f.machine.wear + plan.qty + plan.rework >= lines[f.model].limit && (
                        <button className="risk full" onClick={() => open(3)}>
                          A linha atingirá o limite de desgaste • Revisar
                        </button>
                      )}
                      <details>
                        <summary>Composição do lote • {money(plan.total)}</summary>
                        <p>
                          Insumos {money(plan.raw)} • Equipe por lote {money(plan.labor)} • Energia{' '}
                          {money(plan.energy)} • Embalagens {money(plan.pack)} • Depreciação{' '}
                          {money(plan.depreciation)}
                        </p>
                        <small>
                          Com insumos insuficientes, a estimativa usa o preço da Central. O custo
                          unitário exclui aluguel e distribuição.
                        </small>
                      </details>
                      <small>
                        Perdas • {plan.waste} un. • Retrabalho • {plan.rework} un. • Desembolso agora •{' '}
                        {money(plan.cash)}
                      </small>
                      {blocked ? (
                        <button className="full" onClick={() => open(3)}>
                          Ver manutenção
                        </button>
                      ) : qty > raw ? (
                        <button className="full" onClick={() => open(0)}>
                          Comprar insumos
                        </button>
                      ) : volume(f.goods) + qty > f.capacity ? (
                        <button className="full" onClick={() => open(2)}>
                          Liberar espaço no CD
                        </button>
                      ) : (
                        <button
                          disabled={!canStart}
                          className="full primary"
                          onClick={() => act({ type: 'produce', id, qty })}
                        >
                          {cash < plan.cash ? 'Caixa insuficiente' : 'Iniciar produção'}
                        </button>
                      )}
                    </>
                  ) : (
                    <p>Escolha de 10 a 200 porções inteiras por ordem.</p>
                  )}
                </>
              )}
              {f.last && (
                <>
                  <small>
                    Última ordem • {money(Math.round(f.last.total / f.last.good))}/un. • {f.last.waste}{' '}
                    perdas • {f.last.rework} retrabalhos
                  </small>
                  <button className="full" onClick={() => open(2)}>
                    <PackageCheck />
                    Lote {f.last.serial} • {f.last.good} × {catalog[f.last.id].name} • Ver distribuição
                  </button>
                </>
              )}
            </>
          )}
          {tab === 2 && <Distribution root={root} act={act} f={f} workshop={() => open(3)} />}
          {tab === 3 && <Workshop root={root} act={act} f={f} />}
        </>
      )}
    </div>
  )
}
function Distribution({ root, act, f, workshop }: Props & { f: Plant; workshop: () => void }) {
  const [site, choose] = useState(activeStore(root).site)
  const [own, mode] = useState(!!f.van && f.van.ready <= root.hour && !serviceInfo(f, true).broken)
  const [load, set] = useState<[number, number, number]>([0, 0, 0])
  const total = load.reduce((n, v) => n + v, 0),
    target = stores(root).find((u) => u.site === site)!
  const trip = route(f.site, site, own, total)
  const invalid = load.some((n, i) => n < 0 || !Number.isInteger(n) || n > count(f.goods[i]))
  const replacement = load.reduce((n, v, i) => n + v * quote(target, i), 0)
  const production = invalid
    ? 0
    : load.reduce(
        (n, v, i) =>
          n +
          (v
            ? withdraw(
                f.goods[i].map((l) => ({ ...l })),
                v,
                root.method,
              )
            : 0),
        0,
      )
  const saving =
    replacement -
    production -
    trip.cash -
    (own && f.van ? Math.min(vanPrice - f.van.depreciated, 16 * trip.km) : 0)
  const busy = own && (!f.van || f.van.ready > root.hour || serviceInfo(f, true).broken)
  return (
    <>
      {stores(root).map(
        (u) =>
          u.cargo && (
            <div className="line" key={u.site}>
              <div>
                {districts[u.site].name} • {u.cargo.load.reduce((n, v) => n + v, 0)} un.
                <small>
                  {u.cargo.own ? 'Utilitário' : 'Transportadora'}{' '}
                  {u.cargo.delayed ? '• Trânsito intenso (+3h)' : ''}
                </small>
              </div>
              <b>{date(u.cargo.due)}</b>
            </div>
          ),
      )}
      <div className="fields">
        <label>
          Loja de destino
          <select value={site} onChange={(e) => choose(+e.target.value)}>
            {stores(root).map((u) => (
              <option key={u.site} value={u.site}>
                {districts[u.site].name} • {available(u)} vagas
              </option>
            ))}
          </select>
        </label>
        <label>
          Transporte
          <select value={Number(own)} onChange={(e) => mode(!!+e.target.value)}>
            <option value={0}>Transportadora • 300 un.</option>
            <option value={1}>Utilitário próprio • 120 un.</option>
          </select>
        </label>
      </div>
      <div className="fields">
        {catalog.map((p, i) => (
          <label key={i}>
            {p.name} • {count(f.goods[i])} un.
            <input
              aria-label={'Enviar ' + p.name}
              type="number"
              min={0}
              max={count(f.goods[i])}
              placeholder="0"
              value={load[i] || ''}
              onChange={(e) => {
                const next: [number, number, number] = [...load]
                next[i] = +e.target.value
                set(next)
              }}
            />
          </label>
        ))}
      </div>
      <div className="between">
        <small>
          {total}/{trip.limit} un. • {trip.km} km • {trip.hours}h • Pedágio {money(trip.toll)}
          {own && ' • Combustível ' + money(trip.fuel)}
        </small>
        <strong>{money(trip.cash)}</strong>
      </div>
      {!invalid && total > 0 && !busy && (
        <small className={saving < 0 ? 'risk' : ''}>
          Produção {money(production)} • {saving < 0 ? 'Custo extra' : 'Economia'} de{' '}
          {money(Math.abs(saving))} frente à Serra, incluindo viagem e depreciação. Exclui aluguel e
          manutenção.
        </small>
      )}
      {busy ? (
        <button className="full" onClick={workshop}>
          Ver utilitário na oficina
        </button>
      ) : (
        <button
          className="primary full"
          disabled={
            !!target.cargo ||
            !total ||
            total > trip.limit ||
            total > available(target) ||
            invalid ||
            root.book.balances.cash < trip.cash
          }
          onClick={() => {
            if (act({ type: 'dispatch', own, site, load })) set([0, 0, 0])
          }}
        >
          {target.cargo
            ? 'Doca ocupada'
            : invalid
              ? 'Confira as quantidades'
              : total > trip.limit
                ? 'Carga acima do limite'
                : total > available(target)
                  ? 'Sem espaço na loja'
                  : root.book.balances.cash < trip.cash
                    ? 'Caixa insuficiente'
                    : 'Despachar carga'}
        </button>
      )}
      <small>
        Estoque acabado • {money(f.goods.reduce((s, l) => s + value(l), 0))} • {f.deliveries} entregas. O
        trânsito pode acrescentar 3h. O utilitário também precisa voltar ao CD.
      </small>
      {f.capacity === 600 && (
        <button
          className="full"
          disabled={root.book.balances.cash < expansionCost}
          onClick={() => act({ type: 'warehouse' })}
        >
          Dobrar capacidade do galpão • {money(expansionCost)}
        </button>
      )}
    </>
  )
}
function Workshop({ root, act, f }: Props & { f: Plant }) {
  return (
    <>
      <div className="units">
        {[false, true].map((van) => {
          const { asset, broken, limit, hours, price } = serviceInfo(f, van)
          const ready = asset && asset.ready <= root.hour
          return (
            <section className="card" key={String(van)}>
              <h4>
                {van ? <Truck /> : <Factory />}
                {van ? 'Utilitário' : lines[f.model].name}
              </h4>
              {asset ? (
                <>
                  <progress value={asset.wear} max={limit} />
                  <p>
                    Desgaste • {asset.wear}/{limit} {van ? 'km' : 'un.'}
                  </p>
                  <small>
                    {!ready
                      ? 'Disponível em ' + date(asset.ready)
                      : broken
                        ? 'Parado por desgaste'
                        : 'Disponível'}{' '}
                    • {asset.services} revisões
                  </small>
                  <button
                    className="full"
                    disabled={!ready || !asset.wear || root.book.balances.cash < price}
                    onClick={() => act({ type: 'service', van })}
                  >
                    {broken ? 'Corretiva' : 'Preventiva'} • {hours}h • {money(price)}
                  </button>
                </>
              ) : (
                <>
                  <p>Transporte até 120 itens por viagem com frota própria.</p>
                  <button
                    className="full"
                    disabled={root.book.balances.cash < vanPrice}
                    onClick={() => act({ type: 'van' })}
                  >
                    Comprar utilitário • {money(vanPrice)}
                  </button>
                </>
              )}
            </section>
          )
        })}
      </div>
      <p>
        A partir de 75% de desgaste, a máquina gera mais perdas e retrabalho. No limite, ela para e a
        revisão custa o triplo. A ordem continua de onde parou após o conserto.
      </p>
      <small>
        {f.produced} un. produzidas • {f.scrap} perdas • {f.km} km rodados • Aluguel mensal{' '}
        {money(warehouseRent[f.site])}
      </small>
    </>
  )
}
