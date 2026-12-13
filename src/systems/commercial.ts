import type { Game } from '../game/engine'
import { post } from './accounting'
import { random } from './economy'
import { wholesale } from './market'
import { localMarket } from './events'

export type Offer = { minimum: number; discount: number; deferred: boolean }
export type Contract = Offer & { end: number; volume: number; saved: number; penalty: number }
export const supplierLimit = 350000
export const feePerUnit = 200
export function negotiate(g: Game, offer: Offer) {
  const ceiling = Math.min(
    12,
    2 +
      Math.floor(offer.minimum / 75) +
      Math.floor(g.rep / 30) +
      Math.min(2, g.fulfilled) -
      (offer.deferred ? 2 : 0),
  )
  const status =
    offer.discount <= ceiling ? 'accepted' : offer.discount <= ceiling + 4 ? 'counter' : 'refused'
  return { status, ceiling }
}
export function contracted(g: Game) {
  return g.contract && g.hour < g.contract.end ? g.contract : null
}
export function sign(g: Game, offer: Offer) {
  if (contracted(g)) throw Error('Contrato em vigor.')
  if (g.book.balances.due < 0 || g.book.balances.suppliers < 0)
    throw Error('Regularize as obrigações antes de negociar.')
  if (negotiate(g, offer).status !== 'accepted') throw Error('A proposta precisa da aceitação da Serra.')
  if (g.hour + 360 > 432000) throw Error('Prazo maior que o tempo restante.')
  g.contract = { ...offer, end: g.hour + 360, volume: 0, saved: 0, penalty: 0 }
}
export function localQuote(g: Game, id: number) {
  const base = wholesale(id, g.hour, g.player.seed, g.player.profile)
  return Math.round((base * (100 - (contracted(g)?.discount ?? 0))) / 100)
}
export function canBuy(g: Game, total: number, remote: boolean) {
  if (!remote && contracted(g)?.deferred)
    return total <= supplierLimit + g.book.balances.suppliers + g.book.balances.cash
  return total <= g.book.balances.cash
}
export function recordPurchase(g: Game, id: number, qty: number, unit: number) {
  const c = contracted(g)
  if (c) {
    c.saved += (wholesale(id, g.hour, g.player.seed, g.player.profile) - unit) * qty
    c.volume += qty
  }
  g.serraUnits += qty
}
export function settleContract(g: Game) {
  const c = g.contract
  if (!c || g.hour + 1 !== c.end) return
  const a = g.book.balances
  if (a.suppliers < 0) post(g.book, g.hour, 'Vencimento • Serra', 'suppliers', 'due', -a.suppliers)
  c.penalty = Math.max(0, c.minimum - c.volume) * feePerUnit
  if (c.penalty) post(g.book, g.hour, 'Volume mínimo • Serra', 'penalties', 'due', c.penalty)
  else g.fulfilled++
}
export const channels = [
  {
    name: 'Panfletos',
    audience: 'Moradores do bairro',
    budget: 16800,
    reach: 700,
    rate: 0.034,
    fit: [1.35, 1, 0.8],
  },
  {
    name: 'Redes sociais',
    audience: 'Compradores digitais',
    budget: 33600,
    reach: 2100,
    rate: 0.021,
    fit: [0.85, 1.2, 1.25],
  },
] as const
export const campaignHours = 84
export type Campaign = {
  channel: number
  id: number
  end: number
  revenue: number
  cost: number
  sold: number
  leads: number
  spent: number
}
export function potential(g: Game, id: number, channel: number) {
  const c = channels[channel],
    p = g.products[id]
  const response = Math.max(0, Math.min(1.5, 1 + 2 * (1 - p.price / p.rival)))
  return c.reach * c.rate * c.fit[g.site] * response * localMarket(g)[1]
}
export function running(g: Game) {
  const c = g.campaigns.at(-1)
  return c && c.end > g.hour ? c : null
}
export function launch(g: Game, channel: number, id: number) {
  if (running(g)) throw Error('Aguarde o fim da campanha atual.')
  if (!g.open) throw Error('Abra a loja para lançar a campanha.')
  if (!g.products[id].lots.length) throw Error('Abasteça o produto antes de anunciar.')
  if (g.hour + campaignHours > 432000) throw Error('Sem tempo para concluir a campanha.')
  post(
    g.book,
    g.hour,
    'Reserva • ' + channels[channel].name,
    'advance',
    'cash',
    channels[channel].budget,
  )
  g.campaigns.push({
    channel,
    id,
    end: g.hour + campaignHours,
    revenue: 0,
    cost: 0,
    sold: 0,
    leads: 0,
    spent: 0,
  })
}
export function impressions(g: Game) {
  const c = running(g)
  if (!c) return 0
  const cost = channels[c.channel].budget / campaignHours
  post(g.book, g.hour, 'Veiculação • ' + channels[c.channel].name, 'marketing', 'advance', cost)
  c.spent += cost
  if (!g.open) return 0
  const leads = Math.floor(
    potential(g, c.id, c.channel) / campaignHours + random(g.player.seed, g.hour, 200 + g.site),
  )
  c.leads += leads
  return leads
}
