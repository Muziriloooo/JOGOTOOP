import { useState } from 'react'
import { type Game, type Action, stock, space, quote } from '../game/engine'
import { count, average } from '../systems/inventory'
import { catalog } from '../systems/economy'
import { money, date } from './common'
type Props = { g: Game; act: (a: Action) => boolean; tips: boolean }
function Product({ g, act, id }: Props & { id: number }) {
  const p = g.products[id],
    unit = quote(g, id)
  const [qty, set] = useState(100)
  return (
    <div className="card">
      <div className="between">
        <h3>{catalog[id].name}</h3>
        <strong>{count(p.lots)} un.</strong>
      </div>
      <p>
        Atacado {money(unit)} • Rival {money(p.rival)} • {p.sold} vendidos
      </p>
      <div className="row">
        <form
          className="trade"
          onSubmit={(e) => {
            e.preventDefault()
            act({ type: 'buy', id, qty })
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
          <button className="primary">Comprar {money(qty * unit)}</button>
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
      <small>
        Preço atual {money(p.price)} • Custo médio {money(Math.round(average(p.lots)))} • Margem sobre a
        próxima compra {money(p.price - unit)}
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
  const { g, tips, act } = props
  const amount = Math.min(Math.floor((space(g) - stock(g)) / 3), 300)
  return (
    <>
      <div className="between">
        <strong>{money(g.book.balances.cash)}</strong> Estoque {stock(g)} / {space(g)}
      </div>
      {tips && (
        <p>
          Atacado Serra • entrega imediata. Os preços mudam a cada dia. O Mercado Sol ajusta os preços
          conforme os seus. Método de custeio • {g.method}.
        </p>
      )}
      {amount > 0 && (
        <button
          className="full"
          onClick={() => {
            if (g.book.balances.cash < catalog.reduce((s, _, i) => s + quote(g, i) * amount, 0)) return
            catalog.forEach((_, id) => act({ type: 'buy', id, qty: amount }))
          }}
          disabled={g.book.balances.cash < catalog.reduce((s, _, i) => s + quote(g, i) * amount, 0)}
        >
          Comprar mix • {amount} de cada por{' '}
          {money(catalog.reduce((s, _, i) => s + quote(g, i) * amount, 0))}
        </button>
      )}
      {catalog.map((p, id) => (
        <Product {...props} key={p.name} id={id} />
      ))}
    </>
  )
}
