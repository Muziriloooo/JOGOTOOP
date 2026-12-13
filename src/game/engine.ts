import { levels, rules, shopRent, difficulty, seasonalDemand } from '../systems/difficulty'
import { strategy, strategyActions, strategyCommand, strategyTick } from '../systems/strategy'
import { observe } from '../systems/analysis'
import { abroad, arrivals, international, worldActions, worldClose } from '../systems/international'
import { marketActions, exchange, deal, settleMarket } from '../systems/exchange'
import { groupActions, group, restructure, operateGroup, groupClose } from '../systems/holding'
import { academyActions, notebook, learn } from '../systems/academy'
import {
  industrialActions,
  industrial,
  industrialRent,
  processPlant,
  receiveCargo,
  expansionCost,
  type Cargo,
  type Plant,
} from '../systems/industry'
import {
  order,
  receive,
  recordDemand,
  reserved,
  quota,
  deliveredCost,
  type Shipment,
} from '../systems/logistics'
import { activeStore, destination, moveFunds, moveGoods, stores } from '../systems/network'
import { localMarket } from '../systems/events'
import {
  supplierLimit,
  canBuy,
  contracted,
  sign,
  settleContract,
  recordPurchase,
  localQuote,
  running,
  launch,
  impressions,
  type Campaign,
  type Contract,
} from '../systems/commercial'
import { borrow, repay, accrueInterest, type Plan, type schedule } from '../systems/credit'
import { z } from 'zod'
import { blank, ledger, post, statement, type Balance } from '../systems/accounting'
import { catalog, districts } from '../systems/economy'
import { count, withdraw, type Lot } from '../systems/inventory'
import { trainingCost, capacity, payroll, staff } from '../systems/employees'
import { wholesale, demand } from '../systems/market'
import { rival } from '../systems/competitors'
export const profile = z.object({
  name: z.string().trim().min(1).max(32),
  age: z.int().min(18).max(90),
  profile: z.int().min(0).max(2),
  look: z.int().min(0).max(3),
  difficulty: z.enum(levels).optional(),
  seed: z.int().min(0).max(999999),
})
export const historyLimit = 100000
export const furniture = { Caixa: 120000, Prateleira: 60000 }
const item = z.int().min(0).max(2)
const employee = z
  .int()
  .min(0)
  .max(staff.length - 1)
export const action = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('lease'),
    reserve: z.int().min(0).max(1000000).optional(),
    site: item,
    method: z.enum(['PEPS', 'Média móvel']).optional(),
    name: z.string().trim().min(1).max(32),
  }),
  z.object({
    type: z.literal('place'),
    kind: z.enum(['Caixa', 'Prateleira']),
    cell: z.int().min(0).max(17),
  }),
  z.object({ type: z.literal('move'), from: z.int().min(0).max(17), cell: z.int().min(0).max(17) }),
  z.object({ type: z.literal('buy'), id: item, qty: z.int().min(1).max(5000) }),
  z.object({ type: z.literal('order'), id: item, qty: z.int().min(1).max(5000) }),
  z.object({ type: z.literal('borrow') }),
  z.object({ type: z.literal('mix'), remote: z.boolean(), qty: z.int().min(1).max(300) }),
  z.object({ type: z.literal('price'), id: item, price: z.int().min(1).max(99999) }),
  z.object({ type: z.literal('hire'), id: employee }),
  z.object({ type: z.literal('visit'), site: item }),
  z.object({ type: z.literal('expand'), site: item, amount: z.int().min(400000).max(100000000) }),
  z.object({ type: z.literal('transfer'), site: item, amount: z.int().min(1).max(100000000) }),
  z.object({ type: z.literal('ship'), site: item, id: item, qty: z.int().min(1).max(5100) }),
  z.object({ type: z.literal('relocate'), site: item, id: employee }),
  z.object({ type: z.literal('train'), id: employee }),
  z.object({ type: z.literal('campaign'), channel: z.int().min(0).max(1), id: item }),
  z.object({
    type: z.literal('contract'),
    minimum: z.int().min(150).max(600),
    discount: z.int().min(1).max(20),
    deferred: z.boolean(),
  }),
  z.object({ type: z.literal('finance'), plan: z.enum(['sac', 'price']) }),
  z.object({ type: z.literal('toggle') }),
  z.object({ type: z.literal('contribute'), amount: z.int().min(1).max(100000000) }),
  ...strategyActions,
  ...worldActions,
  ...marketActions,
  ...groupActions,
  ...academyActions,
  ...industrialActions,
  z.object({ type: z.literal('advance'), hours: z.int().min(1).max(360) }),
])
export type Action = z.infer<typeof action>
export type Player = z.infer<typeof profile>
function initial(player: Player) {
  return {
    player: profile.parse(player),
    personal: rules[player.difficulty ?? 'Normal'].capital,
    academy: notebook(),
    strategy: strategy(),
    world: international(),
    exchange: exchange(),
    group: group(),
    plant: null as Plant | null,
    cargo: null as Cargo | null,
    isBranch: false,
    expanded: false,
    activeSite: -1,
    opened: 0,
    priced: false,
    trained: [] as number[],
    serraUnits: 0,
    plan: 'emergency' as Plan,
    amortization: [] as ReturnType<typeof schedule>,
    contract: null as Contract | null,
    fulfilled: 0,
    campaigns: [] as Campaign[],
    site: -1,
    method: 'PEPS' as 'PEPS' | 'Média móvel',
    name: '',
    hour: 0,
    open: false,
    book: ledger(),
    months: [] as Balance[],
    peakCash: 0,
    units: 0,
    missed: 0,
    creditMonth: null as number | null,
    shipments: [] as Shipment[],
    dispatched: 0,
    dispatchDay: -1,
    delayedUnits: 0,
    received: 0,
    lastDelivery: -1,

    rep: 50,
    workers: [] as number[],
    furniture: [] as { cell: number; kind: keyof typeof furniture; month: number }[],
    products: catalog.map((p) => ({
      price: p.price,
      rival: p.price,
      lots: [] as Lot[],
      sold: 0,
      recent: [] as number[],
    })),
    history: [] as Action[],
    last: [] as { id: number; qty: number; total: number }[],
  }
}
export type Game = ReturnType<typeof initial> & { branches: Game[] }
export const create = (player: Player): Game => ({ ...initial(player), branches: [] })
export const stock = (g: Game) => g.products.reduce((s, p) => s + count(p.lots), 0)
export const space = (g: Game) => g.furniture.filter((f) => f.kind === 'Prateleira').length * 300
export const quote = localQuote
export const rent = shopRent
export const tax = (revenue: number) => Math.round(revenue * 0.04)
function pay(g: Game, closing = false) {
  const a = g.book.balances,
    v = Math.min(a.cash, -a.due)
  if (v > 0) post(g.book, g.hour, 'Pagamento de obrigações', 'due', 'cash', v)
  repay(g, closing)
}
function close(g: Game) {
  const b = g.book,
    m = g.months.length
  const expense = (account: 'pay' | 'rent' | 'tax', name: string, v: number) => {
    if (v) post(b, g.hour, name, account, 'due', v)
  }
  expense('rent', 'Aluguel do mês', rent(g))
  expense('rent', 'Galpão industrial', industrialRent(g))
  if (g.plant && g.plant.expandedAt >= 0 && m - g.plant.expandedAt < 24)
    post(b, g.hour, 'Uso das estantes do CD', 'wear', 'loss', expansionCost / 24)
  expense('pay', 'Folha do mês', payroll(g.workers))
  expense('tax', 'Imposto simulado', tax(statement(b.balances, g.months[m - 1]).revenue))
  const wear = g.furniture.reduce((sum, f) => sum + (m - f.month < 24 ? furniture[f.kind] / 24 : 0), 0)
  if (wear) post(b, g.hour, 'Uso dos móveis', 'wear', 'loss', wear)
  accrueInterest(g)
  pay(g, true)
  groupClose(g)
  g.months.push({ ...b.balances })
}
function tick(g: Game) {
  const h = g.hour,
    seed = g.player.seed
  g.last = []
  if (h % 12 === 0)
    g.products.forEach((p, i) => {
      p.rival = Math.round(
        rival(i, h, seed, p.price, wholesale(i, h, seed, g.player.profile)) * difficulty(g).rival,
      )
    })
  const ad = running(g),
    leads = impressions(g)
  if (g.open) {
    const season = seasonalDemand(g)
    let limit = capacity(g)
    for (let j = 0; j < 3; j++) {
      const id = (j + h) % 3,
        p = g.products[id]
      const organic = demand(
        seed,
        h,
        id,
        districts[g.site].traffic * localMarket(g)[1],
        g.rep,
        g.player.profile,
        p.price,
        p.rival,
        season,
      )
      const want = organic + (ad?.id === id ? leads : 0)
      recordDemand(g, id, want)
      const qty = Math.min(limit, count(p.lots), want)
      observe(g.strategy.observations[id], h, want, qty, p.price)
      g.missed += want - qty
      if (want > 0) g.rep = Math.max(0, Math.min(100, g.rep + (qty === want ? 0.12 : -0.19)))
      if (!qty) continue
      limit -= qty
      const total = qty * p.price,
        name = catalog[id].name + ' × ' + qty
      post(g.book, h, 'Venda • ' + name, 'cash', 'sales', total)
      g.peakCash = Math.max(g.peakCash, g.book.balances.cash)
      // PEPS e média móvel respeitam a mesma sequência física de saída.
      let remaining = qty
      const origin = g.academy.sale
        ? undefined
        : p.lots.find((l) => {
            if (remaining <= 0) return false
            remaining -= l.qty
            return !!l.delivery
          })?.delivery
      const cost = withdraw(p.lots, qty, g.method)
      if (origin) g.academy.sale = { hour: h, id, qty, total, cost, delivery: origin }
      post(g.book, h, g.method + ' • ' + name, 'cost', 'stock', cost)
      if (ad?.id === id && qty > organic) {
        const converted = qty - organic
        ad.sold += converted
        ad.revenue += converted * p.price
        ad.cost += Math.round((cost * converted) / qty)
      }
      g.units += qty
      p.sold += qty
      g.last.push({ id, qty, total })
    }
  }
  if (!g.isBranch) {
    strategyTick(g)
    worldClose(g)
    settleMarket(g)
    if (g.group.name && h % 12 === 11) operateGroup(g)
  }
  const expires = g.contract?.end === h + 1
  settleContract(g)
  if (g.open || expires) pay(g)
  if (h % 360 === 359) close(g)
  g.hour++
  receive(g)
  if (!g.isBranch) arrivals(g)
}
export function run(root: Game, input: Action) {
  const g = activeStore(root)
  const a = action.parse(input)
  if (g.site < 0 && a.type !== 'lease' && !academyActions.some((s) => s.shape.type.value === a.type))
    throw Error('Escolha um ponto')
  if (root.history.length >= historyLimit)
    throw Error('Limite de ações da carreira atingido. Exporte seu histórico.')
  const b = g.book
  switch (a.type) {
    case 'contribute':
      if (g.isBranch) throw Error('Faça o aporte na matriz.')
      if (a.amount > root.personal) throw Error('Reserva pessoal insuficiente.')
      post(b, g.hour, 'Aporte do titular', 'cash', 'capital', a.amount)
      root.personal -= a.amount
      break
    case 'stage':
    case 'bake':
    case 'pilot':
    case 'scenario':
    case 'retry':
      strategyCommand(root, a)
      break
    case 'import':
    case 'export':
    case 'overseas':
    case 'remit':
    case 'supplyAbroad':
    case 'markup':
    case 'board':
    case 'appoint':
    case 'delegate':
    case 'revoke':
      abroad(root, a)
      break
    case 'trade':
    case 'invest':
    case 'redeem':
      deal(root, a)
      break
    case 'payout':
    case 'liquidation':
    case 'holding':
    case 'audit':
    case 'acquire':
    case 'dividend':
    case 'inject':
    case 'merge':
    case 'dispose':
      restructure(root, a)
      break
    case 'work':
    case 'study':
    case 'solve':
    case 'chapter':
      learn(root, a)
      break
    case 'expand': {
      if (!g.months.length) throw Error('Conclua o primeiro mês antes de expandir.')
      if (stores(root).some((s) => s.site === a.site)) throw Error('Já existe uma unidade neste bairro.')
      const unit = create({ ...root.player, seed: (root.player.seed + 10007 * (a.site + 1)) % 1000000 })
      unit.site = a.site
      unit.name = root.name
      unit.personal = 0
      unit.method = root.method
      unit.hour = g.hour
      unit.opened = g.hour
      unit.isBranch = true
      unit.months = Array.from({ length: g.months.length }, () => blank())
      moveFunds(g, unit, a.amount)
      root.branches.push(unit)
      root.activeSite = a.site
      for (const shop of stores(root)) shop.expanded = true
      break
    }
    case 'visit':
      destination(root, a.site)
      root.activeSite = a.site
      break
    case 'transfer':
      moveFunds(g, destination(root, a.site), a.amount)
      break
    case 'ship':
      moveGoods(g, destination(root, a.site), a.id, a.qty)
      break
    case 'campaign':
      launch(g, a.channel, a.id)
      break
    case 'contract':
      sign(g, { discount: a.discount, minimum: a.minimum, deferred: a.deferred })
      break
    case 'finance':
      borrow(g, a.plan)
      break
    case 'train': {
      if (!g.workers.includes(a.id) || g.trained.includes(a.id)) throw Error('Treinamento indisponível.')
      post(b, g.hour, 'Treinamento • ' + staff[a.id].name, 'training', 'cash', trainingCost)
      g.trained.push(a.id)
      break
    }
    case 'relocate': {
      const target = destination(root, a.site)
      if (!g.workers.includes(a.id) || target.workers.length >= 2)
        throw Error('Verifique a equipe e as vagas da unidade.')
      if (g.isBranch && g.open && g.workers.length === 1)
        throw Error('Feche a filial antes de retirar o último atendente.')
      g.workers = g.workers.filter((id) => id !== a.id)
      target.workers.push(a.id)
      if (g.trained.includes(a.id)) {
        g.trained = g.trained.filter((id) => id !== a.id)
        target.trained.push(a.id)
      }
      break
    }
    case 'lease':
      if (g.site >= 0) throw Error('Já existe uma empresa')
      post(b, 0, 'Integralização', 'cash', 'capital', g.personal - (a.reserve ?? 0))
      g.site = a.site
      root.activeSite = a.site
      g.method = a.method ?? 'PEPS'
      g.name = a.name
      g.personal = a.reserve ?? 0
      break
    case 'place':
    case 'move': {
      if (g.furniture.some((f) => f.cell === a.cell)) throw Error('Espaço ocupado')
      if (a.type === 'move') {
        const f = g.furniture.find((f) => f.cell === a.from)
        if (!f) throw Error('Selecione um móvel')
        f.cell = a.cell
        break
      }
      if (a.kind === 'Caixa' && g.furniture.some((f) => f.kind === 'Caixa'))
        throw Error('A loja já tem caixa')
      post(b, g.hour, a.kind, 'fixed', 'cash', furniture[a.kind])
      g.furniture.push({ kind: a.kind, cell: a.cell, month: g.months.length })
      break
    }
    case 'borrow':
      borrow(g)
      break
    case 'mix':
    case 'order':
    case 'buy': {
      const ids = a.type === 'mix' ? catalog.map((_, id) => id) : [a.id]
      const remote = a.type === 'mix' ? a.remote : a.type === 'order'
      const volume = a.qty * ids.length
      if (volume + stock(g) + reserved(g) > space(g))
        throw Error('Sem espaço. As entregas já têm espaço reservado.')
      if (remote && volume > quota(g)) throw Error('Cota diária da cooperativa insuficiente.')
      const total = ids.reduce((sum, id) => sum + (remote ? deliveredCost : quote)(g, id) * a.qty, 0)
      const deferred = !remote && contracted(g)?.deferred
      if (!canBuy(g, total, remote))
        throw Error(
          deferred ? 'O caixa não cobre a parte acima do limite da Serra.' : 'Caixa insuficiente',
        )
      for (const id of ids) {
        if (remote) {
          order(g, id, a.qty)
          continue
        }
        const unit = quote(g, id)
        const due = deferred ? Math.min(unit * a.qty, supplierLimit + b.balances.suppliers) : 0
        const reason = 'Compra • ' + catalog[id].name + ' × ' + a.qty
        if (due) post(b, g.hour, reason, 'stock', 'suppliers', due)
        if (unit * a.qty > due) post(b, g.hour, reason, 'stock', 'cash', unit * a.qty - due)
        recordPurchase(g, id, a.qty, unit)
        g.products[id].lots.push({
          qty: a.qty,
          unit,
          purchase: unit,
          hour: g.hour,
          supplier: 'Atacado Serra',
        })
      }
      break
    }
    case 'hire':
      if (stores(root).some((u) => u.workers.includes(a.id))) throw Error('Já contratado')
      if (g.workers.length >= 2) throw Error('Sem vagas nesta unidade.')
      if (b.balances.cash < staff[a.id].salary) throw Error('Reserve ao menos um salário em caixa')
      g.workers.push(a.id)
      break
    case 'price':
      g.priced = true
      g.products[a.id].price = a.price
      break
    case 'toggle':
      if (!g.open && !capacity(g)) throw Error('A filial precisa de um atendente.')
      if (!g.open && (!g.furniture.some((f) => f.kind === 'Caixa') || !stock(g)))
        throw Error('Instale um caixa e abasteça a loja')
      g.open = !g.open
      break
    case 'advance':
      if (g.hour + a.hours > 432000) throw Error('Fim da simulação de 100 anos')
      const units = stores(root)
      for (let i = 0; i < a.hours; i++) {
        for (const unit of units) tick(unit)
        if (root.plant) {
          processPlant(root)
          for (const unit of units) receiveCargo(root, unit)
        }
      }
      break
    default:
      industrial(root, a)
  }
  const prev = root.history.at(-1)
  if (a.type === 'advance' && prev?.type === 'advance' && prev.hours + a.hours <= 360)
    prev.hours += a.hours
  else root.history.push(a)
}
