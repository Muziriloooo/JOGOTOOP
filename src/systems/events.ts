import type { Game } from '../game/engine'
import { random } from './economy'
export const events = [
  ['Verão na cidade', 1.08, 1],
  ['Feriados de carnaval', 0.83, 1.02],
  ['Volta às aulas', 1.12, 1.04],
  ['Safra abundante', 1, 0.88],
  ['Dia das mães', 1.25, 1.04],
  ['Festas juninas', 1.16, 1],
  ['Férias de inverno', 0.9, 0.96],
  ['Frete em alta', 1, 1.14],
  ['Feira de bairro', 1.22, 0.97],
  ['Obras na avenida', 0.7, 1.05],
  ['Festival de ofertas', 1.28, 0.93],
  ['Compras de Natal', 1.48, 1.12],
] as const
export const eventAt = (h: number) => events[Math.floor(h / 360) % 12]
export const pct = (n: number) => (n > 1 ? '+' : '') + Math.round((n - 1) * 100) + '%'

const localEvents = [
  ['Festival gastronômico', 1.22],
  ['Reforma da estação', 0.81],
  ['Feira de produtores', 1.12],
  ['Comércio estável', 1],
] as const
export function localMarket(g: Game) {
  if (!g.expanded) return localEvents[3]
  return localEvents[
    Math.floor(random(g.player.seed, Math.floor(g.hour / 360), 90 + g.site) * localEvents.length)
  ]
}
