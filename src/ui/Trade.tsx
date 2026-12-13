import { markets } from '../systems/international'
import { useState } from 'react'
import { Store, Truck, PackageCheck, AlertTriangle } from 'lucide-react'
import { type Game, type Action, stock, space, quote } from '../game/engine'
import { count, average } from '../systems/inventory'
import { catalog } from '../systems/economy'
import {
  deliveredCost,
  forecast,
  freight,
  quota,
  reserved,
  bookedVale,
  nextArrival,
  supplier,
  lead,
} from '../systems/logistics'
import { canBuy, contracted, supplierLimit } from '../systems/commercial'
import { money, date } from './common'

type Props = { g: Game; act: (a: Action) => boolean; tips: boolean }
function Product({ g, act, id, remote }: Props & { id: number; remote: boolean }) {
  const p = g.products[id],
    local = quote(g, id),
    vale = deliveredCost(g, id)
  const unit = remote ? vale : local
  const [qty, set] = useState(100)
  const cashPart =
    !remote && contracted(g)?.deferred
      ? Math.max(0, qty * unit - supplierLimit - g.book.balances.suppliers)
      : 0
  const estimate = forecast(g, id)
  const pending = reserved(g, id)
  return (
    <div className="card">
      <div className="between">
        <h3>{catalog[id].name}</h3>
        <strong>
          {count(p.lots)} un.{pending > 0 && ' + ' + pending + ' em trânsito'}
        </strong>
      </div>
      <p>
        Serra {money(local)} • Vale {money(vale)} • Rival {money(p.rival)} • {p.sold} vendidos
      </p>
      {estimate && (
        <small>
          Procura de {estimate.daily.toFixed(1).replace('.', ',')} un./dia
          {estimate.daily > 0 &&
            ' • Cobertura de ' + estimate.days.toFixed(1).replace('.', ',') + ' dias'}
          {estimate.shortage > 0 && (
            <span className="risk"> • Risco de faltar {estimate.shortage} un. em 3 dias</span>
          )}
        </small>
      )}
      <div className="row">
        <form
          className="trade"
          onSubmit={(e) => {
            e.preventDefault()
            act({ type: remote ? 'order' : 'buy', id, qty })
          }}
        >
          <label>
            Unidades
            <input
              aria-label={'Quantidade de ' + catalog[id].name}
              type="number"
              required
              min={1}
              max={5000}
              value={qty || ''}
              onChange={(e) => set(+e.target.value)}
            />
          </label>
          <button className="primary">
            {remote ? 'Pedir' : 'Comprar'} {money(qty * unit)}
          </button>
        </form>
        <form
          className="trade"
          onSubmit={(e) => {
            e.preventDefault()
            act({
              type: 'price',
              id,
              price: Math.round(Number(new FormData(e.currentTarget).get('price')) * 100),
            })
          }}
        >
          <label>
            Preço (R$)
            <input
              aria-label={'Preço de ' + catalog[id].name}
              type="number"
              name="price"
              step=".01"
              min=".01"
              max="999.99"
              required
              defaultValue={p.price / 100}
            />
          </label>
          <button>Aplicar preço</button>
        </form>
      </div>
      {cashPart > 0 && <small className="risk">Saída imediata • {money(cashPart)}</small>}
      <small>
        Preço atual {money(p.price)} • Custo médio {money(Math.round(average(p.lots)))} • Margem na
        compra {money(p.price - unit)}
      </small>
      {p.lots.length > 0 && (
        <details>
          <summary>Lotes disponíveis</summary>
          {p.lots.map((l, i) => (
            <small key={i}>
              {date(l.hour!)} • {l.supplier} • {l.qty} × {money(l.purchase!)} • Valor contábil unitário{' '}
              {money(l.unit)}
            </small>
          ))}
        </details>
      )}
    </div>
  )
}

export function Trade(props: Props) {
  const { g, act, tips } = props
  const [remote, select] = useState(false)
  const deal = contracted(g)
  const free = space(g) - stock(g) - reserved(g)
  const amount = Math.min(Math.floor(Math.min(free, remote ? quota(g) : Infinity) / catalog.length), 300)
  const total = catalog.reduce((s, _, i) => s + (remote ? deliveredCost : quote)(g, i) * amount, 0)
  const savings = catalog.reduce((s, _, i) => s + (quote(g, i) - deliveredCost(g, i)) * amount, 0)
  return (
    <>
      <div className="between">
        <strong>{money(g.book.balances.cash)}</strong>
        <b>
          {free} vagas de {space(g)}
        </b>
      </div>
      <div className="vendors">
        <button aria-pressed={!remote} className={!remote ? 'active' : ''} onClick={() => select(false)}>
          <Store />
          <div>
            Atacado Serra<small>Receba agora</small>
          </div>
        </button>
        <button aria-pressed={remote} className={remote ? 'active' : ''} onClick={() => select(true)}>
          <Truck />
          <div>
            {supplier}
            <small>2 a 3 dias • com frete</small>
          </div>
        </button>
      </div>
      {!remote && deal && (
        <p>
          Serra • {deal.discount}% de desconto aplicado • {deal.volume}/{deal.minimum} un.{' '}
          {deal.deferred
            ? ' • Limite restante ' +
              money(supplierLimit + g.book.balances.suppliers) +
              ' até ' +
              date(deal.end) +
              '. A diferença é paga à vista.'
            : ' • À vista'}
        </p>
      )}
      {remote && (
        <p>
          Pagamento à vista • Frete de {money(freight)}/un. incluído • Cota de hoje disponível para{' '}
          {quota(g)} un. Chegada prevista em {date(g.hour + lead)}. Há 20% de chance de atraso de um dia.
        </p>
      )}
      {tips && (
        <small>
          {g.method} • A previsão usa até 7 dias de procura e os pedidos pendentes. Fica disponível após
          12 horas de loja aberta.
        </small>
      )}
      {amount > 0 ? (
        <button
          className="full"
          onClick={() => {
            act({ type: 'mix', remote, qty: amount })
          }}
          disabled={!canBuy(g, total, remote)}
        >
          {remote ? 'Pedir mix' : 'Comprar mix'} • {amount} de cada por {money(total)}
        </button>
      ) : (
        <p>
          {free < 3
            ? 'Sem vagas para o mix. Instale mais prateleiras ou libere espaço com vendas.'
            : 'Cota de entrega insuficiente para o mix.'}
        </p>
      )}
      {!remote && deal?.deferred && total > supplierLimit + g.book.balances.suppliers && (
        <small className="risk">
          Mix • {money(total - supplierLimit - g.book.balances.suppliers)} à vista
        </small>
      )}
      {remote && amount > 0 && (
        <small>
          {savings < 0 ? 'Custo adicional' : 'Economia'} no mix •{' '}
          <strong>{money(Math.abs(savings))}</strong> em relação à entrega imediata.
        </small>
      )}
      {reserved(g) > 0 && (
        <small>
          <Truck /> {reserved(g)} unidades a caminho. O espaço delas está reservado.
        </small>
      )}
      {catalog.map((p, id) => (
        <Product {...props} key={p.name} id={id} remote={remote} />
      ))}
    </>
  )
}

export function Deliveries({ g, go }: { g: Game; go: (label: string) => void }) {
  const booked = g.received + bookedVale(g)
  const groups = new Map<number, Game['shipments']>()
  for (const r of [...g.shipments].sort((a, b) => a.due - b.due)) {
    if (!groups.has(r.ordered)) groups.set(r.ordered, [])
    groups.get(r.ordered)!.push(r)
  }
  const all = booked + g.serraUnits
  return (
    <>
      {g.world.incoming && (
        <div className="card">
          <h4>Importação • {markets[g.world.incoming.market].country}</h4>
          <p>
            {g.world.incoming.qty} × {catalog[g.world.incoming.id].name} • {date(g.world.incoming.due)}
          </p>
          <progress
            max={g.world.incoming.due - g.world.incoming.start}
            value={g.hour - g.world.incoming.start}
          />
          <button className="full" onClick={() => go('Exterior')}>
            Ver rotas internacionais
          </button>
          {!g.shipments.length && !g.cargo && (
            <button className="full primary" onClick={() => go('Próxima entrega')}>
              Avançar até a próxima entrega
            </button>
          )}
        </div>
      )}
      {g.cargo && (
        <div className="card">
          <h4>
            <Truck />
            Centro de distribuição
          </h4>
          <p>
            {g.cargo.own ? 'Utilitário próprio' : 'Transportadora'} • {g.cargo.km} km{' '}
            {g.cargo.delayed && ' • Trânsito intenso (+3h)'}
          </p>
          {g.cargo.load.map(
            (n, i) =>
              n > 0 && (
                <div className="line" key={i}>
                  {catalog[i].name}
                  <b>{n} un.</b>
                </div>
              ),
          )}
          <progress value={g.hour - g.cargo.start} max={g.cargo.due - g.cargo.start} />
          <small>Chegada • {date(g.cargo.due)}</small>
          <button className="full" onClick={() => go('Fábrica')}>
            Gerenciar fábrica
          </button>
          {!g.shipments.length && (
            <button className="full primary" onClick={() => go('Próxima entrega')}>
              Avançar até a próxima entrega
            </button>
          )}
        </div>
      )}
      <h4>
        <Truck /> {supplier}
      </h4>
      {g.shipments.length === 0 ? (
        <p>Nenhuma entrega pendente. Selecione a cooperativa em Estoque para programar uma compra.</p>
      ) : (
        <>
          <p>
            {bookedVale(g)} unidades a caminho •{' '}
            {money(g.shipments.reduce((sum, r) => sum + r.qty * r.unit, 0))} pagos
          </p>
          {[...groups.values()].map((group) => {
            const r = group[0]
            return (
              <div key={r.ordered} className="card">
                <h4>
                  {r.delayed ? (
                    <>
                      <AlertTriangle />
                      Atraso de um dia
                    </>
                  ) : (
                    <>
                      <Truck />
                      Em viagem
                    </>
                  )}
                </h4>
                {group.map((item, i) => (
                  <div key={i} className="between">
                    <b>
                      {item.qty} × {catalog[item.id].name}
                    </b>
                    {money(item.unit * item.qty)}
                  </div>
                ))}
                <progress
                  aria-label="Progresso da entrega"
                  max={r.due - r.ordered}
                  value={g.hour - r.ordered}
                />
                <small>
                  Pedido em {date(r.ordered)}
                  <br />
                  Previsão para {date(r.due)}
                </small>
              </div>
            )
          })}
          <button className="primary full" onClick={() => go('Próxima entrega')}>
            {Math.floor(g.hour / 360) !== Math.floor(nextArrival(g) / 360)
              ? 'Avançar até o fechamento'
              : 'Avançar até a próxima entrega'}
          </button>
        </>
      )}
      <div className="line">
        <PackageCheck />
        Unidades recebidas<b>{g.received}</b>
      </div>
      <div className="line">
        Unidades que sofreram atraso<b>{g.delayedUnits}</b>
      </div>
      <div className="line">
        Participação nas compras por volume<b>{all ? Math.round((booked / all) * 100) + '%' : '—'}</b>
      </div>
      <button className="full" onClick={() => go('Estoque')}>
        Comparar fornecedores
      </button>
    </>
  )
}
