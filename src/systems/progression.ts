import type { Game } from '../game/engine'
import { statement } from './accounting'
export function milestones(g: Game) {
  return [
    ['Primeira empresa', g.site >= 0],
    ['Loja montada', g.furniture.length >= 2 && g.furniture.some((f) => f.kind === 'Caixa')],
    ['Primeiro cliente', g.units > 0],
    ['Equipe formada', g.workers.length > 0],
    ['Mil produtos vendidos', g.units >= 1000],
    ['Mês no azul', g.months.some((m, i) => statement(m, g.months[i - 1]).net > 0)],
    ['Um ano no varejo', g.months.length >= 12],
    ['Caixa de seis dígitos', g.peakCash >= 10000000],
    ['Primeira entrega da cooperativa', g.received > 0],
    ['Crédito quitado', g.creditMonth !== null && g.book.balances.loan === 0],
  ] as const
}
