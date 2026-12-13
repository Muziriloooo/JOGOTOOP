import { z } from 'zod'
import type { Game } from '../game/engine'
import { post } from './accounting'
import { catalog, random } from './economy'
import type { Observation } from './analysis'
import { eras, newCase, playCase, caseAction } from './history'

export const projects = [
  {
    name: 'Padaria artesanal',
    lead: 'Produção',
    goal: 'Atender encomendas diárias com um forno compartilhado.',
    steps: ['Alugar forno', 'Testar receitas', 'Abrir agenda'],
    budget: 90000,
  },
  {
    name: 'Agenda na Nuvem',
    lead: 'Produto',
    goal: 'Validar um software de reservas por assinatura (SaaS).',
    steps: ['Entrevistar lojistas', 'Criar protótipo', 'Publicar MVP'],
    budget: 150000,
  },
  {
    name: 'Eficiência energética',
    lead: 'Engenharia',
    goal: 'Reduzir 25% do consumo na padaria e nas ordens da fábrica.',
    steps: ['Medir consumo', 'Ajustar máquinas', 'Auditar uso'],
    budget: 60000,
  },
  {
    name: 'Desperdício mínimo',
    lead: 'Qualidade',
    goal: 'Cortar pela metade as perdas físicas e valorizar a marca (+4 de reputação).',
    steps: ['Mapear perdas', 'Treinar equipes', 'Validar processo'],
    budget: 45000,
  },
]
const index = z
    .int()
    .min(0)
    .max(projects.length - 1),
  lots = z.int().min(0).max(12)
export const strategyActions = [
  z.object({ type: z.literal('stage'), id: index, fast: z.boolean() }),
  z.object({ type: z.literal('bake'), mix: z.tuple([lots, lots, lots]) }),
  z.object({ type: z.literal('pilot'), tier: z.int().min(0).max(2), ads: z.boolean() }),
  caseAction,
  z.object({ type: z.literal('retry'), era: caseAction.shape.era }),
]
type Command = z.infer<(typeof strategyActions)[number]>
type Stage = { start: number; end: number; cost: number; late: number; fast: boolean; issue: boolean }
export const strategy = () => ({
  observations: catalog.map(() => [] as Observation[]),
  stages: projects.map(() => [] as Stage[]),
  done: projects.map(() => false),
  energy: 0,
  scrap: 0,
  saved: 0,
  recovered: 0,
  bakery: null as null | { day: number; mix: number[]; margin: number; best: number[]; optimum: number },
  perfect: false,
  app: {
    clients: 0,
    price: 0,
    due: 0,
    next: 0,
    cycles: 0,
    spent: 0,
    added: 0,
    lastAdded: 0,
    previous: 0,
    left: 0,
    revenue: 0,
  },
  cases: eras.map((_, id) => newCase(id)),
})
export const currentProject = (g: Game) =>
  g.strategy.stages.findIndex((steps, i) => steps.length && !g.strategy.done[i])
export const stageHours = [6, 12, 6]
export function projectQuote(g: Game, id: number, fast: boolean) {
  const steps = g.strategy.stages[id],
    base = projects[id].budget / 3
  const deadline = (steps[0]?.start ?? g.hour) + 30
  const hours = stageHours[steps.length] ?? 0
  const duration = fast ? hours / 2 : hours
  // Apenas a etapa final liquida a multa. O projeto pode esperar pelo caixa para a aprovação.
  const fine = (end: number) =>
    steps.length === 2 ? Math.ceil(Math.max(0, end - deadline) / 12) * 3000 : 0
  const cost = base + (fast ? base / 4 : 0)
  return {
    deadline,
    duration,
    cost,
    fine: fine(g.hour + duration),
    riskFine: fine(g.hour + duration + 6),
    maximum: cost + (fast ? 0 : 4500) + fine(g.hour + duration + (fast ? 0 : 6)),
  }
}
function approve(g: Game, id: number, fast: boolean) {
  const queue = g.strategy.stages[id],
    current = currentProject(g)
  if (current !== -1 && current !== id) throw Error('A equipe já está em outro projeto.')
  if (queue.length >= 3 || (queue.at(-1)?.end ?? 0) > g.hour) throw Error('Etapa indisponível.')
  const q = projectQuote(g, id, fast)
  const issue = !fast && random(g.player.seed, id, 810 + queue.length) < 0.2
  const end = g.hour + q.duration + (issue ? 6 : 0)
  if (end > 432000) throw Error('Sem tempo para essa etapa.')
  const late = issue ? q.riskFine : q.fine
  const cost = q.cost + (issue ? 4500 : 0)
  if (g.book.balances.cash < q.maximum) throw Error('Reserve o máximo previsto para a etapa.')
  post(g.book, g.hour, projects[id].steps[queue.length], 'serviceCost', 'cash', cost)
  if (late) post(g.book, g.hour, 'Atraso • ' + projects[id].name, 'penalties', 'cash', late)
  queue.push({ start: g.hour, end, cost, late, issue, fast })
}

export const menu = [
  { name: 'Pães', oven: 3, labor: 1, price: 3900, ingredients: 1900 },
  { name: 'Tortas', oven: 2, labor: 3, price: 6100, ingredients: 3100 },
  { name: 'Biscoitos', oven: 1, labor: 2, price: 3100, ingredients: 1450 },
]
export function bakery(g: Game) {
  const day = Math.floor(g.hour / 12),
    s = g.strategy
  const items = menu.map((p, i) => {
    const orders = 3 + Math.floor(random(g.player.seed, day, 840 + i) * 8)
    const energy = p.oven * (s.done[2] ? 150 : 200),
      scrap = s.done[3] ? 1 : 2
    const cost = p.ingredients + energy + scrap * 75
    return { ...p, orders, cost, energy, scrap }
  })
  return { day, items, cash: g.book.balances.cash, oven: 24, labor: 24 }
}
type Capacity = ReturnType<typeof bakery>
export function evaluate(cap: Capacity, mix: number[]) {
  const total = (key: 'oven' | 'labor' | 'price' | 'cost' | 'energy' | 'scrap') =>
    mix.reduce((s, q, i) => s + q * cap.items[i][key], 0)
  const oven = total('oven'),
    labor = total('labor'),
    revenue = total('price'),
    cost = total('cost')
  const valid =
    oven <= cap.oven &&
    labor <= cap.labor &&
    cost <= cap.cash &&
    mix.every((q, i) => Number.isInteger(q) && q >= 0 && q <= cap.items[i].orders)
  return {
    oven,
    labor,
    cost,
    revenue,
    margin: revenue - cost,
    valid,
    energy: total('energy'),
    scrap: total('scrap'),
  }
}
export function optimize(cap: Capacity) {
  let best = [0, 0, 0],
    optimum = 0
  // Fixados pães e tortas, a margem dos biscoitos é positiva. Só o maior
  // valor viável pode ser ótimo. Mantemos a ordem original de desempate.
  const [bread, pie, cookie] = cap.items
  for (let a = 0; a <= bread.orders; a++) {
    for (let b = 0; b <= pie.orders; b++) {
      const c = Math.min(
        cookie.orders,
        Math.floor((cap.oven - a * bread.oven - b * pie.oven) / cookie.oven),
        Math.floor((cap.labor - a * bread.labor - b * pie.labor) / cookie.labor),
        Math.floor((cap.cash - a * bread.cost - b * pie.cost) / cookie.cost),
      )
      if (c < 0) break
      const margin =
        a * (bread.price - bread.cost) + b * (pie.price - pie.cost) + c * (cookie.price - cookie.cost)
      if (margin > optimum) {
        best = [a, b, c]
        optimum = margin
      }
    }
  }
  return { best, optimum }
}
export function impact(
  g: Game,
  energy: number,
  scrap: number,
  standardEnergy: number,
  standardScrap: number,
) {
  const s = g.strategy
  s.energy += energy
  s.scrap += scrap
  s.saved += standardEnergy - energy
  s.recovered += standardScrap - scrap
}
export const plans = [
  { price: 1900, churn: 5 },
  { price: 2900, churn: 10 },
  { price: 4900, churn: 20 },
]
export const adCost = 18000,
  hosting = 600
export function canLaunch(g: Game) {
  const app = g.strategy.app
  return g.strategy.done[1] && app.next <= g.hour && (!app.due || app.due === g.hour + 360)
}
export function strategyCommand(g: Game, a: Command) {
  const s = g.strategy
  switch (a.type) {
    case 'stage':
      return approve(g, a.id, a.fast)
    case 'scenario':
      return playCase(s.cases[a.era], a)
    case 'retry': {
      const current = s.cases[a.era]
      if (current.cash >= 0 && current.rounds.length !== 3) throw Error('Termine a tentativa.')
      s.cases[a.era] = { ...newCase(a.era), best: current.best }
      return
    }
    case 'bake': {
      const cap = bakery(g),
        order = evaluate(cap, a.mix)
      if (!s.done[0] || s.bakery?.day === cap.day) throw Error('Agenda indisponível.')
      if (!order.valid || !order.cost) throw Error('Confira pedidos, caixa e capacidade.')
      const result = optimize(cap)
      post(g.book, g.hour, 'Encomendas • insumos, perdas e energia', 'serviceCost', 'cash', order.cost)
      post(g.book, g.hour, 'Encomendas • padaria', 'cash', 'services', order.revenue)
      impact(g, order.energy, order.scrap, order.oven * 200, 2 * a.mix.reduce((n, x) => n + x, 0))
      s.bakery = { day: cap.day, mix: a.mix, margin: order.margin, ...result }
      if (result.optimum === order.margin) s.perfect = true
      return
    }
    case 'pilot': {
      const app = s.app
      if (!canLaunch(g)) throw Error('Aguarde a próxima campanha.')
      if (g.hour + 360 > 432000) throw Error('Sem tempo para o ciclo.')
      const leads = (a.ads ? 36 : 9) + Math.floor(random(g.player.seed, app.cycles, 861) * 7)
      const added = Math.floor(leads * [0.65, 0.46, 0.23][a.tier])
      if (a.ads) post(g.book, g.hour, 'SaaS • aquisição', 'marketing', 'cash', adCost)
      app.spent += a.ads ? adCost : 0
      app.added += added
      app.lastAdded = added
      app.clients += added
      app.price = plans[a.tier].price
      app.next = g.hour + 360
      if (!app.due) app.due = app.next
      app.cycles++
      return
    }
  }
}
export function strategyTick(g: Game) {
  const s = g.strategy,
    id = currentProject(g),
    now = g.hour + 1
  if (id !== -1 && s.stages[id][2]?.end === now) {
    s.done[id] = true
    if (id === 3) g.rep = Math.min(100, g.rep + 4)
  }
  const app = s.app
  if (app.due !== now) return
  const revenue = app.price * app.clients
  post(g.book, g.hour, 'SaaS • mensalidades', 'cash', 'services', revenue)
  post(g.book, g.hour, 'SaaS • hospedagem', 'serviceCost', 'cash', hosting * app.clients)
  app.revenue += revenue
  app.previous = app.clients
  app.left = Math.ceil((app.clients * plans.find((p) => p.price === app.price)!.churn) / 100)
  app.clients -= app.left
  app.due = app.clients ? now + 360 : 0
}
