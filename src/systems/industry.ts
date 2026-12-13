import { impact } from './strategy'
import type { DeliveryRecord } from './academy'
import { localQuote } from './commercial'
import { z } from 'zod'
import type { Game } from '../game/engine'
import { post } from './accounting'
import { catalog, districts, random } from './economy'
import { count, withdraw, takeLots, type Lot } from './inventory'
import { wholesale } from './market'
import { available, stores } from './network'

export const recipes = [
  {
    raw: 'Café verde',
    portion: '300 g',
    steps: 'Torra e moagem',
    labor: 170,
    energy: 76,
    pack: 85,
    rate: 8,
  },
  {
    raw: 'Mel bruto',
    portion: '350 g',
    steps: 'Filtragem',
    labor: 115,
    energy: 34,
    pack: 108,
    rate: 12,
  },
  {
    raw: 'Azeite a granel',
    portion: '500 ml',
    steps: 'Decantação',
    labor: 155,
    energy: 61,
    pack: 159,
    rate: 10,
  },
]
export const lines = [
  { name: 'Compacta', price: 300000, speed: 1, limit: 600, dep: 30 },
  { name: 'Dupla', price: 540000, speed: 2, limit: 900, dep: 27 },
]
export const warehouseRent = [36000, 48000, 63000]
export const vanPrice = 240000,
  vanLimit = 480,
  expansionCost = 120000
const product = z.int().min(0).max(2),
  qty = z.int().min(0).max(300)
export const industrialActions = [
  z.object({ type: z.literal('plant'), site: product, model: z.int().min(0).max(1) }),
  z.object({
    type: z.literal('supply'),
    id: product,
    qty: z.int().min(1).max(500),
    direct: z.boolean(),
  }),
  z.object({ type: z.literal('produce'), id: product, qty: z.int().min(10).max(200) }),
  z.object({ type: z.literal('warehouse') }),
  z.object({ type: z.literal('van') }),
  z.object({ type: z.literal('service'), van: z.boolean() }),
  z.object({
    type: z.literal('dispatch'),
    site: product,
    load: z.tuple([qty, qty, qty]),
    own: z.boolean(),
  }),
] as const
type Command = z.infer<(typeof industrialActions)[number]>
type Supply = { id: number; qty: number; unit: number; due: number; delayed: boolean; ordered: number }
type Plan = {
  id: number
  qty: number
  waste: number
  good: number
  rework: number
  hours: number
  raw: number
  labor: number
  energy: number
  pack: number
  depreciation: number
  cash: number
  total: number
}
type Job = Plan & { start: number; elapsed: number; serial: number }
export type Cargo = {
  receipt: DeliveryRecord
  start: number
  due: number
  from: number
  own: boolean
  load: number[]
  costs: number[]
  lots: Lot[][]
  km: number
  delayed: boolean
}
const equipment = () => ({ wear: 0, ready: 0, depreciated: 0, services: 0 })
function plant(site: number, model: number) {
  return {
    site,
    model,
    machine: equipment(),
    van: null as ReturnType<typeof equipment> | null,
    expandedAt: -1,
    capacity: 600,
    raw: catalog.map(() => [] as Lot[]),
    goods: catalog.map(() => [] as Lot[]),
    pending: [] as Supply[],
    job: null as Job | null,
    last: null as Job | null,
    produced: 0,
    scrap: 0,
    deliveries: 0,
    km: 0,
  }
}
export type Plant = ReturnType<typeof plant>
export const volume = (lots: Lot[][]) => lots.reduce((sum, l) => sum + count(l), 0)
export const rawSpace = (f: Plant) =>
  f.capacity - volume(f.raw) - f.pending.reduce((n, r) => n + r.qty, 0)
export const rate = (f: Plant, id: number) => recipes[id].rate * lines[f.model].speed
export function materialPrice(g: Game, id: number, direct: boolean) {
  const base = wholesale(id, g.hour, g.player.seed, g.player.profile)
  return Math.round(base * (direct ? 0.53 : 0.42)) + (direct ? 0 : 65)
}
function baseline(wear: number, limit: number, qty: number) {
  return Math.floor(qty * (wear / limit >= 0.75 ? 0.06 : 0.02))
}
export function estimate(g: Game, id: number, qty: number): Plan {
  const f = g.plant!,
    line = lines[f.model],
    r = recipes[id]
  const stress = f.machine.wear / line.limit
  const normalWaste = baseline(f.machine.wear, line.limit, qty)
  const waste = g.strategy.done[3] ? Math.floor(normalWaste / 2) : normalWaste
  const rework = stress >= 0.75 ? Math.ceil(qty * 0.12) : 0
  const good = qty - waste
  const hours = 2 + Math.ceil((qty + rework) / rate(f, id))
  const raw =
    count(f.raw[id]) >= qty
      ? withdraw(
          f.raw[id].map((l) => ({ ...l })),
          qty,
          g.method,
        )
      : materialPrice(g, id, true) * qty
  const labor = (qty + rework) * r.labor,
    energy = Math.round((qty + rework) * r.energy * (g.strategy.done[2] ? 0.75 : 1)),
    pack = qty * r.pack
  const depreciation = Math.min(line.price - f.machine.depreciated, qty * line.dep)
  const cash = labor + energy + pack
  return {
    id,
    qty,
    waste,
    good,
    rework,
    hours,
    raw,
    labor,
    energy,
    pack,
    depreciation,
    cash,
    total: cash + raw + depreciation,
  }
}
export function serviceInfo(f: Plant, van: boolean) {
  const asset = van ? f.van : f.machine
  const limit = van ? vanLimit : lines[f.model].limit
  const broken = !!asset && asset.wear >= limit
  return {
    limit,
    broken,
    asset,
    hours: broken ? 24 : 6,
    price: (van ? 11000 : 16000) * (broken ? 3 : 1),
  }
}
export function route(from: number, to: number, own: boolean, units: number) {
  const km = [
    [6, 18, 36],
    [18, 6, 16],
    [36, 16, 6],
  ][from][to]
  const toll = km > 20 ? 950 : 0
  const fuel = km * 2 * 67
  return {
    km,
    hours: Math.ceil(km / 8) + (own ? 1 : 4),
    fuel,
    toll,
    limit: own ? 120 : 300,
    cash: own ? fuel + toll : 3900 + km * 120 + units * 45 + toll,
  }
}
function checkTime(g: Game, hours: number) {
  if (g.hour + hours > 432000) throw Error('Prazo maior que o tempo restante.')
}
// Mantém os centavos indivisíveis no primeiro sublote.
function addLots(lots: Lot[], qty: number, total: number, hour: number, supplier: string) {
  const base = Math.floor(total / qty),
    extra = total % qty
  if (extra) lots.push({ qty: extra, unit: base + 1, purchase: base + 1, hour, supplier })
  lots.push({ qty: qty - extra, unit: base, purchase: base, hour, supplier })
}
export function industrial(g: Game, a: Command) {
  const b = g.book,
    h = g.hour
  const f = g.plant
  if (a.type === 'plant') {
    if (f) throw Error('A rede já possui uma fábrica.')
    post(b, h, 'Instalação • ' + lines[a.model].name, 'equipment', 'cash', lines[a.model].price)
    g.plant = plant(a.site, a.model)
    return
  }
  if (!f) throw Error('Instale uma fábrica.')
  switch (a.type) {
    case 'warehouse':
      if (f.capacity !== 600) throw Error('Galpão já ampliado.')
      post(b, h, 'Ampliação • estantes do CD', 'fixed', 'cash', expansionCost)
      f.capacity = 1200
      f.expandedAt = g.months.length
      break
    case 'van':
      if (f.van) throw Error('A rede já possui um utilitário.')
      post(b, h, 'Utilitário de distribuição', 'equipment', 'cash', vanPrice)
      f.van = equipment()
      break
    case 'service': {
      const { asset, price, hours, broken } = serviceInfo(f, a.van)
      if (!asset || !asset.wear || asset.ready > h) throw Error('Equipamento indisponível para revisão.')
      checkTime(g, hours)
      post(
        b,
        h,
        (broken ? 'Corretiva' : 'Preventiva') + ' • ' + (a.van ? 'Utilitário' : 'Máquina'),
        'maintenance',
        'cash',
        price,
      )
      asset.wear = 0
      asset.ready = h + hours
      asset.services++
      break
    }
    case 'supply': {
      if (a.qty > rawSpace(f)) throw Error('Sem vagas para insumos no galpão.')
      const unit = materialPrice(g, a.id, a.direct)
      if (!a.direct) checkTime(g, 36)
      post(b, h, 'Insumo • ' + recipes[a.id].raw, a.direct ? 'raw' : 'inbound', 'cash', unit * a.qty)
      if (a.direct) addLots(f.raw[a.id], a.qty, unit * a.qty, h, 'Central')
      else f.pending.push({ id: a.id, qty: a.qty, unit, ordered: h, due: h + 24, delayed: false })
      break
    }
    case 'produce': {
      if (f.job) throw Error('Linha ocupada.')
      if (f.machine.ready > h || serviceInfo(f, false).broken)
        throw Error('A máquina precisa de manutenção.')
      if (count(f.raw[a.id]) < a.qty) throw Error('Faltam insumos para a ordem.')
      if (volume(f.goods) + a.qty > f.capacity) throw Error('Libere espaço no centro de distribuição.')
      const plan = estimate(g, a.id, a.qty)
      checkTime(g, plan.hours)
      if (b.balances.cash < plan.cash) throw Error('Caixa insuficiente para processar o lote.')
      const serial = (f.last?.serial ?? 0) + 1,
        reason = 'OP ' + serial + ' • '
      const raw = withdraw(f.raw[a.id], a.qty, g.method)
      post(b, h, reason + recipes[a.id].raw, 'wip', 'raw', raw)
      post(b, h, reason + 'Equipe por lote', 'wip', 'cash', plan.labor)
      post(b, h, reason + 'Energia', 'wip', 'cash', plan.energy)
      post(b, h, reason + 'Embalagens', 'wip', 'cash', plan.pack)
      if (plan.depreciation) post(b, h, reason + 'Uso da linha', 'wip', 'loss', plan.depreciation)
      impact(
        g,
        plan.energy,
        plan.waste,
        (a.qty + plan.rework) * recipes[a.id].energy,
        baseline(f.machine.wear, lines[f.model].limit, a.qty),
      )
      f.machine.depreciated += plan.depreciation
      f.job = { ...plan, serial, start: h, elapsed: 0 }
      break
    }
    case 'dispatch': {
      const target = stores(g).find((s) => s.site === a.site)
      if (!target || target.cargo) throw Error('Escolha uma loja com a doca livre.')
      const total = a.load.reduce((s, v) => s + v, 0)
      const trip = route(f.site, a.site, a.own, total)
      if (!total || total > trip.limit || total > available(target))
        throw Error('Confira a carga e o espaço reservado na loja.')
      if (a.load.some((n, i) => n > count(f.goods[i])))
        throw Error('Saldo insuficiente no centro de distribuição.')
      const van = f.van
      if (a.own && (!van || van.ready > h || van.wear >= vanLimit))
        throw Error('Utilitário indisponível.')
      checkTime(g, trip.hours * (a.own ? 2 : 1) + 3)
      post(b, h, 'Despacho • ' + districts[a.site].name, 'freight', 'cash', trip.cash)
      const delayed = random(g.player.seed, h, 510 + a.site) < trip.km / 200
      const due = h + trip.hours + (delayed ? 3 : 0)
      const batches = a.load.map((n, i) =>
        n
          ? takeLots(f.goods[i], n, g.method, due, 'Fábrica • ' + districts[f.site].name)
          : { total: 0, moved: [] },
      )
      const costs = batches.map((b) => b.total)
      const cost = costs.reduce((s, v) => s + v, 0)
      if (target === g) post(b, h, 'Saída do CD', 'transit', 'finished', cost)
      else {
        post(b, h, 'Remessa • ' + districts[a.site].name, 'internalStock', 'finished', cost)
        post(target.book, h, 'Remessa da fábrica', 'transit', 'internalStock', cost)
      }
      let expense = trip.cash
      if (a.own && van) {
        const dep = Math.min(vanPrice - van.depreciated, 2 * trip.km * 8)
        if (dep) post(b, h, 'Uso do utilitário', 'wear', 'loss', dep)
        expense += dep
        van.depreciated += dep
        van.ready = due + trip.hours
        van.wear += 2 * trip.km
        f.km += 2 * trip.km
      }
      target.cargo = {
        receipt: {
          from: f.site,
          to: a.site,
          start: h,
          due,
          qty: total,
          cost,
          expense,
          alternative: a.load.reduce((sum, n, i) => sum + n * localQuote(target, i), 0),
        },
        from: f.site,
        start: h,
        due,
        own: a.own,
        load: a.load,
        lots: batches.map((b) => b.moved),
        costs,
        km: trip.km,
        delayed,
      }
      break
    }
  }
}
export function industrialRent(g: Game) {
  return g.plant ? warehouseRent[g.plant.site] : 0
}
export function processPlant(g: Game) {
  const f = g.plant
  if (!f) return
  const h = g.hour
  if (f.pending.length) {
    f.pending = f.pending.filter((p) => {
      if (p.due > h) return true
      if (!p.delayed && random(g.player.seed, p.ordered, 491) < 0.28) {
        p.delayed = true
        p.due += 12
        return true
      }
      post(g.book, h, 'Recebimento • ' + recipes[p.id].raw, 'raw', 'inbound', p.qty * p.unit)
      addLots(f.raw[p.id], p.qty, p.qty * p.unit, h, 'Origem')
      return false
    })
  }
  const j = f.job
  if (!j || f.machine.ready >= h || serviceInfo(f, false).broken) return
  const progress = (t: number) => Math.floor((t * (j.qty + j.rework)) / j.hours)
  f.machine.wear += progress(j.elapsed + 1) - progress(j.elapsed)
  if (++j.elapsed < j.hours) return
  post(g.book, h, 'OP ' + j.serial + ' • ' + catalog[j.id].name, 'finished', 'wip', j.total)
  addLots(f.goods[j.id], j.good, j.total, h, 'OP ' + j.serial)
  f.last = j
  f.job = null
  f.produced += j.good
  f.scrap += j.waste
}
export function receiveCargo(root: Game, g: Game) {
  const c = g.cargo
  if (!c || g.hour < c.due) return
  for (const [i, n] of c.load.entries()) {
    if (!n) continue
    post(g.book, g.hour, 'Entrega do CD • ' + catalog[i].name, 'stock', 'transit', c.costs[i])
    g.products[i].lots.push(...c.lots[i].map((l) => ({ ...l, delivery: c.receipt })))
  }
  g.academy.delivery = c.receipt
  root.plant!.deliveries++
  g.cargo = null
  g.lastDelivery = g.hour
}
// O relógio para no primeiro evento, inclusive se o desgaste interromper uma ordem.
export function jobHoursLeft(f: Plant) {
  const j = f.job
  if (!j) return Infinity
  const remaining = lines[f.model].limit - f.machine.wear
  if (remaining <= 0) return Infinity
  const work = j.qty + j.rework
  const done = Math.floor((j.elapsed * work) / j.hours)
  const stop = Math.ceil(((done + remaining) * j.hours) / work)
  return Math.min(stop, j.hours) - j.elapsed
}
export function nextIndustrial(root: Game) {
  const f = root.plant
  if (!f) return Infinity
  const h = root.hour
  return Math.min(
    ...f.pending.map((p) => p.due),
    ...stores(root).map((u) => u.cargo?.due ?? Infinity),
    f.machine.ready > h ? f.machine.ready : Infinity,
    f.van && f.van.ready > h ? f.van.ready : Infinity,
    f.job && !serviceInfo(f, false).broken && f.machine.ready <= h ? h + jobHoursLeft(f) : Infinity,
  )
}
