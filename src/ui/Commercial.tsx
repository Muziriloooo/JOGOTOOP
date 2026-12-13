import { useState } from 'react'
import { Megaphone, Newspaper, Smartphone, Handshake } from 'lucide-react'
import { type Game, type Action, quote, tax } from '../game/engine'
import { Portrait } from '../game/World'
import { catalog, districts } from '../systems/economy'
import { average, count } from '../systems/inventory'
import {
  channels,
  potential,
  running,
  contracted,
  negotiate,
  supplierLimit,
  feePerUnit,
  campaignHours,
  type Campaign,
} from '../systems/commercial'
import { money, date } from './common'

type Props = { g: Game; act: (a: Action) => boolean }
function Results({ c, hour }: { c: Campaign; hour: number }) {
  const ad = channels[c.channel],
    left = Math.max(0, c.end - hour)
  const result = c.revenue - c.cost - c.spent - tax(c.revenue)
  return (
    <section className="card">
      <h4>
        <Megaphone />
        {ad.name} • {catalog[c.id].name}
      </h4>
      <p>
        {left ? 'Restam ' + left + 'h' : 'Encerrada'} • {date(c.end)}
      </p>
      <progress value={campaignHours - left} max={campaignHours} />
      <div className="metrics">
        <div>
          Procura extra<b>{c.leads} un.</b>
        </div>
        <div>
          Vendas atribuídas<b>{c.sold} un.</b>
        </div>
        <div>
          {left ? 'Retorno parcial' : 'Retorno final'}
          <b className={result < 0 ? 'negative' : ''}>{money(result)}</b>
        </div>
      </div>
      <small>
        Receita {money(c.revenue)} • Custo dos itens {money(c.cost)} • Mídia {money(c.spent)} • Imposto
        estimado {money(tax(c.revenue))}
      </small>
      <p>
        Conversão sobre o alcance previsto • {((100 * c.sold) / ad.reach).toFixed(2).replace('.', ',')}%{' '}
        {c.sold > 0 && ' • ' + money(Math.round(c.spent / c.sold)) + ' por venda'}
      </p>
    </section>
  )
}
export function Marketing({ g, act }: Props) {
  const [channel, set] = useState(0),
    [id, item] = useState(0)
  const ad = channels[channel],
    p = g.products[id],
    active = running(g)
  const leads = Math.round(potential(g, id, channel))
  const estimate = Math.round(
    leads * (p.price - (average(p.lots) || quote(g, id))) - tax(leads * p.price) - ad.budget,
  )
  const past = g.campaigns.slice(active ? -6 : -5, active ? -1 : undefined).reverse()
  return (
    <>
      <h4>
        <Megaphone />
        {districts[g.site].name} • 7 dias de campanha
      </h4>
      {active ? (
        <Results c={active} hour={g.hour} />
      ) : (
        <>
          <div className="vendors">
            {channels.map((c, i) => (
              <button
                key={i}
                className={channel === i ? 'active' : ''}
                aria-pressed={channel === i}
                onClick={() => set(i)}
              >
                {i ? <Smartphone /> : <Newspaper />}
                <div>
                  {c.name} • {money(c.budget)}
                  <small>{c.audience}</small>
                </div>
              </button>
            ))}
          </div>
          <label>
            Produto anunciado
            <select value={id} onChange={(e) => item(+e.target.value)}>
              {catalog.map((p, i) => (
                <option key={i} value={i}>
                  {p.name} • {money(g.products[i].price)} • {count(g.products[i].lots)} em estoque
                </option>
              ))}
            </select>
          </label>
          <div className="metrics">
            <div>
              Alcance previsto<b>{ad.reach} pessoas</b>
            </div>
            <div>
              Procura extra<b>≈ {leads} un.</b>
            </div>
            <div>
              Retorno estimado<b className={estimate < 0 ? 'negative' : ''}>{money(estimate)}</b>
            </div>
          </div>
          <small>
            Estimativa com preço e concorrência atuais, após custo dos produtos, imposto e mídia. A
            procura habitual tem prioridade. Falta de estoque ou de atendentes reduz o retorno.
          </small>
          <button
            className="primary full"
            disabled={!g.open || ad.budget > g.book.balances.cash || !count(p.lots)}
            onClick={() => act({ type: 'campaign', channel, id })}
          >
            Lançar campanha • {money(ad.budget)}
          </button>
          {!g.open ? (
            <p>Abra a loja para anunciar.</p>
          ) : !count(p.lots) ? (
            <p>Abasteça o produto antes de anunciar.</p>
          ) : (
            ad.budget > g.book.balances.cash && <p>Caixa insuficiente para a campanha.</p>
          )}
        </>
      )}
      <p>O orçamento é pago na contratação e consumido a cada hora, mesmo com a loja fechada.</p>
      {past.length > 0 && (
        <>
          <h4>Últimas campanhas</h4>
          {past.map((c) => (
            <Results key={c.end} c={c} hour={g.hour} />
          ))}
        </>
      )}
    </>
  )
}
export function Negotiation({ g, act }: Props) {
  const [minimum, volume] = useState(300),
    [discount, change] = useState(8),
    [deferred, term] = useState(false),
    [sent, send] = useState(false)
  const proposal = { minimum, discount, deferred },
    offer = negotiate(g, proposal)
  const c = contracted(g),
    last = g.contract
  return (
    <>
      <div className="row">
        <Portrait look={3} />
        <div>
          <h3>Helena • Atacado Serra</h3>
          <small>
            {districts[g.site].name} • {g.fulfilled} contratos cumpridos
          </small>
        </div>
      </div>
      {c ? (
        <section className="card">
          <h4>
            <Handshake />
            Contrato em vigor • {c.discount}% de desconto
          </h4>
          <p>
            Vence em {date(c.end)} • {c.deferred ? 'Pagamento no vencimento' : 'À vista'}
          </p>
          <progress value={Math.min(c.minimum, c.volume)} max={c.minimum} />
          <div className="line">
            Compras na Serra
            <b>
              {c.volume} / {c.minimum} un.
            </b>
          </div>
          <div className="line">
            Economia acumulada<strong>{money(c.saved)}</strong>
          </div>
          <div className="line">
            Multa se parar agora<b>{money(Math.max(0, c.minimum - c.volume) * feePerUnit)}</b>
          </div>
          {c.deferred && (
            <p>
              A pagar • {money(-g.book.balances.suppliers)} de {money(supplierLimit)} de limite.
            </p>
          )}
        </section>
      ) : (
        <>
          {last && (
            <p>
              Último contrato • {last.volume} unidades, economia de {money(last.saved)} e multa de{' '}
              {money(last.penalty)}.
            </p>
          )}
          <p>
            “Posso reduzir o preço se você garantir um volume em 30 dias. Considero sua reputação e nosso
            histórico no bairro.”
          </p>
          <form
            onChange={() => send(false)}
            onSubmit={(e) => {
              e.preventDefault()
              send(true)
            }}
          >
            <div className="fields">
              <label>
                Compra mínima
                <select value={minimum} onChange={(e) => volume(+e.target.value)}>
                  {[150, 225, 300, 450, 600].map((n) => (
                    <option key={n} value={n}>
                      {n} unidades
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Desconto (%)
                <input
                  min={1}
                  max={20}
                  type="number"
                  required
                  value={discount || ''}
                  onChange={(e) => change(+e.target.value)}
                />
              </label>
              <label>
                Pagamento
                <select value={Number(deferred)} onChange={(e) => term(!!+e.target.value)}>
                  <option value={0}>À vista</option>
                  <option value={1}>No vencimento</option>
                </select>
              </label>
            </div>
            <small>
              O desconto vale sobre o preço diário da Serra. Multa de {money(feePerUnit)} por unidade
              faltante.{' '}
              {deferred &&
                'Limite total de ' +
                  money(supplierLimit) +
                  ' até o vencimento. O excedente sai do caixa na compra.'}
            </small>
            <button disabled={g.book.balances.due < 0} className="full">
              Enviar proposta
            </button>
          </form>
          {g.book.balances.due < 0 && <p>Quite as obrigações vencidas antes de negociar.</p>}
          {sent && (
            <div className="advice" role="status">
              {offer.status === 'refused' ? (
                <p>“Não consigo conceder esse desconto. Reduza o percentual ou aumente a quantidade.”</p>
              ) : (
                <>
                  <p>
                    {offer.status === 'accepted'
                      ? '“Fechado! Posso garantir ' + discount + '% de desconto.”'
                      : '“Minha contraproposta é de ' + offer.ceiling + '% para esse volume.”'}
                  </p>
                  <button
                    className="full primary"
                    onClick={() =>
                      act({ type: 'contract', ...proposal, discount: Math.min(offer.ceiling, discount) })
                    }
                  >
                    {offer.status === 'accepted' ? 'Assinar contrato' : 'Aceitar contraproposta'}
                  </button>
                </>
              )}
            </div>
          )}
        </>
      )}
    </>
  )
}
