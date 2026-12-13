import { z } from 'zod'
import type { Game } from '../game/engine'
import { catalog, random } from './economy'
import { eventAt } from './events'
import { ledger, post, type Balance } from './accounting'
import { count, withdraw, takeLots, type Lot } from './inventory'
import { available } from './network'
import { localQuote } from './commercial'
import { estimate } from './industry'

// Câmbio fictício em milionésimos de real por unidade da moeda de origem.
export const markets = [
  {
    country: 'Argentina',
    city: 'Buenos Aires',
    currency: 'ARS',
    base: 4500,
    vol: 17,
    days: 3,
    freight: 120,
    duty: 6,
    supplier: 'Pampa Sul',
    best: 1,
    setup: 70000,
    rent: 1950,
    demand: 4,
  },
  {
    country: 'Chile',
    city: 'Santiago',
    currency: 'CLP',
    base: 5700,
    vol: 11,
    days: 4,
    freight: 160,
    duty: 7,
    supplier: 'Costa Andina',
    best: 2,
    setup: 85000,
    rent: 2200,
    demand: 4,
  },
  {
    country: 'Estados Unidos',
    city: 'Miami',
    currency: 'USD',
    base: 5200000,
    vol: 9,
    days: 6,
    freight: 230,
    duty: 12,
    supplier: 'Palm Trading',
    best: 0,
    setup: 150000,
    rent: 3950,
    demand: 7,
  },
  {
    country: 'Alemanha',
    city: 'Hamburgo',
    currency: 'EUR',
    base: 5800000,
    vol: 8,
    days: 8,
    freight: 275,
    duty: 10,
    supplier: 'Elbe Handel',
    best: 1,
    setup: 145000,
    rent: 3730,
    demand: 6,
  },
  {
    country: 'Portugal',
    city: 'Lisboa',
    currency: 'EUR',
    base: 5800000,
    vol: 8,
    days: 7,
    freight: 210,
    duty: 8,
    supplier: 'Douro Atlântico',
    best: 2,
    setup: 99000,
    rent: 2600,
    demand: 5,
  },
  {
    country: 'China',
    city: 'Xangai',
    currency: 'CNY',
    base: 730000,
    vol: 12,
    days: 10,
    freight: 310,
    duty: 13,
    supplier: 'Jade Port',
    best: 0,
    setup: 128000,
    rent: 3650,
    demand: 8,
  },
]
export const roles = [
  'CEO',
  'CFO',
  'COO',
  'CMO',
  'Direção de Supply Chain',
  'Direção de RH',
  'Presidência do conselho',
]
export const directors = [
  { name: 'Ana Braga', strategy: 'Preservar caixa', pay: 24000, lot: 30, buffer: 35, threshold: 12 },
  { name: 'Caio Vidal', strategy: 'Equilibrar estoque', pay: 32000, lot: 50, buffer: 20, threshold: 24 },
  { name: 'Lara Dias', strategy: 'Expandir vendas', pay: 41000, lot: 80, buffer: 5, threshold: 38 },
]
const market = z
    .int()
    .min(0)
    .max(markets.length - 1),
  id = z.int().min(0).max(2),
  qty = z.int().min(10).max(150)
export const worldActions = [
  z.object({ type: z.literal('import'), market, id, qty, lock: z.boolean() }),
  z.object({ type: z.literal('export'), market, id, qty, lock: z.boolean() }),
  z.object({ type: z.literal('overseas'), market, amount: z.int().min(100000).max(5000000) }),
  z.object({ type: z.literal('remit'), market, amount: z.int().min(1).max(5000000), back: z.boolean() }),
  z.object({ type: z.literal('supplyAbroad'), market, id, qty }),
  z.object({ type: z.literal('markup'), market, percent: z.int().min(80).max(140) }),
  z.object({
    type: z.literal('board'),
    role: z
      .int()
      .min(0)
      .max(roles.length - 1),
  }),
  z.object({
    type: z.literal('appoint'),
    director: z
      .int()
      .min(0)
      .max(directors.length - 1),
  }),
  z.object({ type: z.literal('delegate'), market, id, limit: z.int().min(10000).max(300000) }),
  z.object({ type: z.literal('revoke') }),
] as const
type Command = z.infer<(typeof worldActions)[number]>
type Cargo = { id: number; qty: number; start: number; due: number; lots: Lot[]; cost: number }
function office() {
  return {
    opened: -1,
    ended: -1,
    book: ledger(),
    months: [] as Balance[],
    lots: catalog.map(() => [] as Lot[]),
    cargo: null as Cargo | null,
    percent: 100,
    units: 0,
    lost: 0,
  }
}
type Office = ReturnType<typeof office>
export const inventory = (o: Office) => o.lots.reduce((n, l) => n + count(l), 0)
export const capacityAbroad = 300
export const boardFee = 30000
type Mandate = { market: number; id: number; limit: number; spent: number; loads: number }
type Contract = {
  market: number
  id: number
  qty: number
  lock: boolean
  start: number
  due: number
  foreign: number
  original: number
  current: number
  cost: number
  fee: number
}
export const international = () => ({
  incoming: null as Contract | null,
  outgoing: null as Contract | null,
  imported: 0,
  exported: 0,
  locked: 0,
  offices: markets.map(office),
  settlements: [] as {
    kind: string
    market: number
    hour: number
    paid: number
    fx: number
    lock: boolean
    qty: number
    id: number
  }[],
  board: {
    role: -1,
    director: -1,
    until: 0,
    mandate: null as Mandate | null,
    loads: 0,
    log: [] as { hour: number; text: string }[],
  },
})
export function fx(seed: number, i: number, h: number) {
  const m = markets[i],
    d = Math.floor(h / 12),
    stream = i === 4 ? 3 : i
  const wave = (period: number) => random(seed, Math.floor(d / period), 710 + stream) - 0.5
  return Math.round(m.base * (1 + (m.vol / 100) * (wave(1) * 0.3 + wave(7) * 0.6 + wave(30))))
}
export const convert = (foreign: number, rate: number) => Math.round((foreign * rate) / 1e6)
export function offer(g: Game, i: number, id: number, qty: number, buy: boolean, lock: boolean) {
  const m = markets[i],
    p = catalog[id],
    rate = fx(g.player.seed, i, g.hour)
  const volume = qty >= 10 && qty <= 150 && Number.isInteger(qty) ? qty : 10
  const change = 0.94 + random(g.player.seed, Math.floor(g.hour / 84), 730 + 3 * i + id) * 0.12
  const base = buy ? p.cost * (m.best === id ? 0.64 : 0.81) : p.price * (m.demand / 40 + 0.86)
  const foreign = Math.round((base * change * 1e6) / m.base) * volume
  const original = convert(foreign, rate)
  const freight = 2400 + volume * m.freight,
    insurance = Math.ceil(original / 100)
  const duty = buy ? Math.round(((original + freight + insurance) * m.duty) / 100) : 0
  const fee = lock ? Math.ceil(original * 0.015) : 0
  const extra = freight + insurance + duty
  const cost = original + extra
  const stock = g.products[id].lots
  const basis =
    count(stock) >= volume
      ? withdraw(
          stock.map((l) => ({ ...l })),
          volume,
          g.method,
        )
      : null
  const plan = g.plant ? estimate(g, id, volume) : null
  const factory = plan ? Math.round(plan.total / plan.good) : null
  const local = localQuote(g, id) * volume
  const due = g.hour + m.days * 12
  return {
    market: i,
    id,
    qty: volume,
    lock,
    rate,
    foreign,
    original,
    freight,
    insurance,
    duty,
    fee,
    extra,
    cost,
    basis,
    local,
    factory,
    due,
  }
}
function bookTrade(g: Game, a: Extract<Command, { type: 'import' | 'export' }>) {
  const w = g.world,
    buy = a.type === 'import',
    book = g.book
  const q = offer(g, a.market, a.id, a.qty, buy, a.lock)
  if (buy ? w.incoming : w.outgoing) throw Error('Aguarde a chegada da carga anterior.')
  if (q.due > 432000) throw Error('Sem prazo para concluir a viagem.')
  if (buy && available(g) < a.qty) throw Error('Espaço insuficiente na matriz.')
  if (!buy && q.basis === null) throw Error('Estoque insuficiente na matriz.')
  if (buy && book.balances.due < 0) throw Error('Regularize as contas vencidas antes de importar.')
  if (book.balances.cash < q.extra + q.fee) throw Error('Falta caixa para as despesas de embarque.')
  const label = markets[a.market].country + ' • ' + catalog[a.id].name + ' × ' + a.qty
  const c: Contract = {
    market: a.market,
    id: a.id,
    qty: a.qty,
    lock: a.lock,
    start: g.hour,
    due: q.due,
    foreign: q.foreign,
    original: q.original,
    current: q.original,
    cost: q.cost,
    fee: q.fee,
  }
  if (a.lock) {
    post(book, g.hour, 'Proteção cambial • ' + label, 'fees', 'cash', q.fee)
    w.locked++
  }
  if (buy) {
    post(book, g.hour, 'Importação • ' + label, 'transit', 'foreignDue', q.original)
    post(book, g.hour, 'Frete, seguro e tarifa • ' + label, 'transit', 'cash', q.extra)
    w.incoming = c
  } else {
    const cost = withdraw(g.products[a.id].lots, a.qty, g.method)
    post(book, g.hour, 'Exportação • ' + label, 'receivable', 'sales', q.original)
    post(book, g.hour, 'CMV exportado • ' + label, 'cost', 'stock', cost)
    post(book, g.hour, 'Frete e seguro • ' + label, 'freight', 'cash', q.extra)
    w.outgoing = c
  }
}
export function exposure(g: Game, c: Contract, h = g.hour) {
  return c.lock ? c.original : convert(c.foreign, fx(g.player.seed, c.market, h))
}
function revalue(g: Game, c: Contract, buy: boolean, h: number) {
  const current = exposure(g, c, h)
  const diff = current - c.current
  if (!diff) return
  const account = buy ? 'foreignDue' : 'receivable'
  const gain = buy ? diff < 0 : diff > 0
  post(
    g.book,
    g.hour,
    'Variação cambial • ' + markets[c.market].currency,
    gain ? account : 'fxResult',
    gain ? 'fxResult' : account,
    Math.abs(diff),
  )
  c.current = current
}
function settle(g: Game, c: Contract, buy: boolean) {
  revalue(g, c, buy, g.hour)
  const m = markets[c.market],
    w = g.world
  if (buy) {
    post(g.book, g.hour, 'Desembaraço • ' + m.country, 'stock', 'transit', c.cost)
    const unit = Math.floor(c.cost / c.qty),
      extra = c.cost % c.qty
    for (const [qty, price] of [
      [extra, unit + 1],
      [c.qty - extra, unit],
    ])
      if (qty)
        g.products[c.id].lots.push({
          qty,
          unit: price,
          purchase: price,
          hour: g.hour,
          supplier: m.supplier,
        })
    post(g.book, g.hour, 'Fatura convertida • ' + m.country, 'foreignDue', 'due', c.current)
    w.imported += c.qty
    w.incoming = null
  } else {
    post(g.book, g.hour, 'Recebimento • ' + m.country, 'cash', 'receivable', c.current)
    w.exported += c.qty
    w.outgoing = null
  }
  w.settlements.unshift({
    kind: buy ? 'Importação' : 'Exportação',
    market: c.market,
    hour: g.hour,
    paid: c.current,
    fx: buy ? c.original - c.current : c.current - c.original,
    lock: c.lock,
    qty: c.qty,
    id: c.id,
  })
  w.settlements.length = Math.min(w.settlements.length, 12)
}
export function foreignPrice(g: Game, i: number, id: number) {
  const m = markets[i],
    o = g.world.offices[i]
  const foreign = Math.round(
    (((catalog[id].price * (1.18 + m.demand / 50) * o.percent) / 100) * 1e6) / m.base,
  )
  return convert(foreign, fx(g.player.seed, i, g.hour))
}
export function shipment(g: Game, i: number, id: number, qty: number) {
  const m = markets[i],
    o = g.world.offices[i]
  const price = 2400 + qty * m.freight + Math.ceil((qty * catalog[id].cost * (m.duty + 1)) / 100)
  const due = g.hour + m.days * 12
  const reason =
    o.opened < 0
      ? 'Abra a filial.'
      : o.cargo
        ? 'Aguarde a entrega.'
        : due > 432000
          ? 'Prazo insuficiente.'
          : inventory(o) + qty > capacityAbroad
            ? 'Filial sem espaço.'
            : count(g.products[id].lots) < qty
              ? 'Falta estoque na matriz.'
              : price > g.book.balances.cash
                ? 'Falta caixa na matriz.'
                : ''
  return { price, due, reason }
}
function send(g: Game, i: number, id: number, qty: number) {
  const o = g.world.offices[i],
    q = shipment(g, i, id, qty)
  if (q.reason) throw Error(q.reason)
  const { total, moved } = takeLots(g.products[id].lots, qty, g.method, g.hour, 'Matriz')
  const label = 'Remessa • ' + markets[i].city
  post(g.book, g.hour, label, 'internalStock', 'stock', total)
  post(o.book, g.hour, label, 'transit', 'internalStock', total)
  post(g.book, g.hour, 'Transporte, seguro e tarifa • ' + markets[i].city, 'freight', 'cash', q.price)
  o.cargo = { id, qty, start: g.hour, due: q.due, lots: moved, cost: total }
}
function transfer(g: Game, i: number, amount: number, back: boolean) {
  const o = g.world.offices[i]
  const from = back ? o.book : g.book,
    to = back ? g.book : o.book
  const label = (back ? 'Retorno • ' : 'Envio • ') + markets[i].city
  if (back && o.book.balances.due < 0) throw Error('Quite as obrigações da filial antes de repatriar.')
  post(from, g.hour, label, 'internalCash', 'cash', amount)
  post(to, g.hour, label, 'cash', 'internalCash', amount)
}
function operate(g: Game, o: Office, i: number) {
  const m = markets[i],
    b = o.book,
    h = g.hour
  for (const [id, lots] of o.lots.entries()) {
    const demand = Math.max(
      0,
      Math.floor(
        m.demand *
          eventAt(h)[1] *
          (1.2 + random(g.player.seed, Math.floor(h / 12), 760 + i * 3 + id)) *
          (1 + (100 - o.percent) * 0.02),
      ),
    )
    const qty = Math.min(count(lots), demand)
    o.lost += demand - qty
    if (!qty) continue
    const label = catalog[id].name + ' × ' + qty
    post(b, h, label, 'cash', 'sales', foreignPrice(g, i, id) * qty)
    post(b, h, 'CMV • ' + label, 'cost', 'stock', withdraw(lots, qty, g.method))
    o.units += qty
  }
  post(b, h, 'Operação local • ' + m.city, 'rent', 'due', m.rent)
  if (h % 360 === 359) {
    const sales = (o.months[g.months.length - 1]?.sales ?? 0) - b.balances.sales
    const tax = Math.round(sales * 0.04)
    if (tax) post(b, h, 'Tributo simulado', 'tax', 'due', tax)
  }
  const paid = Math.min(-b.balances.due, b.balances.cash)
  if (paid) post(b, h, 'Obrigações locais', 'due', 'cash', paid)
  if (h % 360 === 359) o.months[g.months.length] = { ...b.balances }
}

function record(g: Game, text: string) {
  const log = g.world.board.log
  if (log[0]?.text === text && log[0].hour === g.hour) return
  log.unshift({ hour: g.hour, text })
  if (log.length > 12) log.pop()
}
export function proposal(g: Game, i: number, id: number) {
  const b = g.world.board,
    d = directors[b.director],
    office = g.world.offices[i]
  const q = shipment(g, i, id, d.lot)
  const left = count(g.products[id].lots) - d.lot
  return {
    ...q,
    left,
    local: count(office.lots[id]),
    reason: q.reason || (left < d.buffer ? 'Reserva mínima da matriz.' : ''),
  }
}
function delegate(g: Game) {
  const b = g.world.board
  if (b.director < 0) return
  if (g.hour >= b.until) {
    b.director = -1
    b.mandate = null
    record(g, 'Contrato encerrado. Delegação suspensa.')
    return
  }
  const a = b.mandate
  if (!a || g.hour % 12 !== 0) return
  const d = directors[b.director],
    o = g.world.offices[a.market]
  if (o.cargo || count(o.lots[a.id]) > d.threshold) return
  const q = proposal(g, a.market, a.id)
  const reason = q.reason || (q.price + a.spent > a.limit ? 'Limite de transporte atingido.' : '')
  if (reason) {
    if (b.log[0]?.text !== reason) record(g, reason)
    return
  }
  send(g, a.market, a.id, d.lot)
  a.loads++
  b.loads++
  a.spent += q.price
  record(
    g,
    d.name +
      ' enviou ' +
      d.lot +
      ' un. de ' +
      catalog[a.id].name +
      ' para ' +
      markets[a.market].city +
      '.',
  )
}
export function abroad(g: Game, a: Command) {
  const w = g.world,
    b = w.board
  switch (a.type) {
    case 'import':
    case 'export':
      bookTrade(g, a)
      return
    case 'board':
      if (!g.months.length || b.role >= 0)
        throw Error('O conselho exige um mês fechado e só pode ser fundado uma vez.')
      post(g.book, g.hour, 'Constituição do conselho', 'fees', 'cash', boardFee)
      b.role = a.role
      record(g, 'Conselho constituído • ' + roles[a.role])
      return
    case 'appoint':
      if (b.role < 0 || b.director >= 0 || g.hour + 360 > 432000)
        throw Error('Contratação indisponível.')
      post(
        g.book,
        g.hour,
        'Contrato executivo • ' + directors[a.director].name,
        'advance',
        'cash',
        directors[a.director].pay,
      )
      b.director = a.director
      b.until = g.hour + 360
      record(g, 'Mandato de 30 dias • ' + directors[b.director].name)
      return
    case 'revoke':
      if (!b.mandate) throw Error('Sem delegação ativa.')
      b.mandate = null
      record(g, 'Delegação revogada.')
      return
  }
  const i = a.market,
    o = w.offices[i],
    m = markets[i]
  if (a.type === 'overseas') {
    if (!g.months.length || o.opened >= 0)
      throw Error('Conclua o primeiro mês e selecione um mercado livre.')
    if (g.book.balances.cash < a.amount + m.setup)
      throw Error('Caixa insuficiente para instalação e capital.')
    post(g.book, g.hour, 'Instalação • ' + m.city, 'fees', 'cash', m.setup)
    transfer(g, i, a.amount, false)
    o.opened = g.hour
    return
  }
  if (o.opened < 0) throw Error('Abra a filial internacional.')
  switch (a.type) {
    case 'supplyAbroad':
      send(g, i, a.id, a.qty)
      break
    case 'markup':
      o.percent = a.percent
      break
    case 'remit':
      transfer(g, i, a.amount, a.back)
      break
    case 'delegate':
      if (b.director < 0 || b.mandate)
        throw Error('Contrate a diretoria e encerre a delegação anterior.')
      b.mandate = { market: i, id: a.id, limit: a.limit, spent: 0, loads: 0 }
      record(g, 'Comitê aprovou reposição de ' + catalog[a.id].name + ' em ' + m.city + '.')
      break
  }
}
// A última hora do mês reconhece a exposição ainda aberta antes de gerar os balanços.
export function worldClose(g: Game) {
  const w = g.world,
    b = w.board
  if (b.director >= 0 && (b.until - g.hour - 1) % 12 === 0) {
    const elapsed = 30 - (b.until - g.hour - 1) / 12,
      pay = directors[b.director].pay
    post(
      g.book,
      g.hour,
      'Honorários da diretoria',
      'pay',
      'advance',
      Math.round((pay * elapsed) / 30) - Math.round((pay * (elapsed - 1)) / 30),
    )
  }
  if (g.hour % 12 === 11)
    w.offices.forEach((o, i) => {
      if (o.opened >= 0) operate(g, o, i)
    })
  if (g.hour % 360 !== 359) return
  if (w.incoming) revalue(g, w.incoming, true, g.hour + 1)
  if (w.outgoing) revalue(g, w.outgoing, false, g.hour + 1)
}
export function arrivals(g: Game) {
  const w = g.world
  const arriving = w.outgoing?.due === g.hour || w.incoming?.due === g.hour
  if (w.outgoing?.due === g.hour) settle(g, w.outgoing, false)
  if (w.incoming?.due === g.hour) settle(g, w.incoming, true)
  if (arriving) {
    const paid = Math.min(-g.book.balances.due, g.book.balances.cash)
    if (paid) post(g.book, g.hour, 'Liquidação • obrigações em reais', 'due', 'cash', paid)
  }
  for (const o of w.offices) {
    const c = o.cargo
    if (!c || c.due !== g.hour) continue
    post(o.book, g.hour, 'Chegada da matriz', 'stock', 'transit', c.cost)
    o.lots[c.id].push(...c.lots)
    o.cargo = null
  }
  delegate(g)
}
export const nextWorld = (g: Game) =>
  Math.min(
    g.world.incoming?.due ?? Infinity,
    g.world.outgoing?.due ?? Infinity,
    ...g.world.offices.map((o) => o.cargo?.due ?? Infinity),
  )
