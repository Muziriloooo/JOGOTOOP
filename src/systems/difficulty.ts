import type { Game } from '../game/engine'
import { districts } from './economy'
import { eventAt } from './events'

// Parâmetros da economia v9. O modo normal também reproduz as carreiras v1–v8.
export const levels = ['Iniciante', 'Normal', 'Realista', 'Especialista'] as const
export const rules = {
  Iniciante: { capital: 2500000, rent: 0.85, rival: 1.04, volatility: 0.55, equity: 800000 },
  Normal: { capital: 2000000, rent: 1, rival: 1, volatility: 1, equity: 1000000 },
  Realista: { capital: 1800000, rent: 1.08, rival: 0.96, volatility: 1.15, equity: 1300000 },
  Especialista: { capital: 1600000, rent: 1.15, rival: 0.93, volatility: 1.35, equity: 1600000 },
}
export const difficulty = (g: Game) => rules[g.player.difficulty ?? 'Normal']
export const shopRent = (g: Game, site = g.site) =>
  Math.round(districts[site].rent * (g.player.profile === 0 ? 0.9 : 1) * difficulty(g).rent)
export function seasonalDemand(g: Game) {
  const factor = eventAt(g.hour)[1]
  const volatility = difficulty(g).volatility
  return volatility === 1 ? factor : 1 + (factor - 1) * volatility
}
