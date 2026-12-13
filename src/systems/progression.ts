import type { Game } from '../game/engine'
import { statement } from './accounting'
import { stores } from './network'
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
    ['Primeira filial', g.expanded],
    ['Três bairros', stores(g).length === 3],
    ['Equipe treinada', stores(g).some((u) => u.trained.length > 0)],
    ['Palavra cumprida', stores(g).some((u) => u.fulfilled > 0)],
    [
      'Campanha rentável',
      stores(g).some((u) =>
        u.campaigns.some(
          (c) => c.end <= g.hour && c.revenue - c.cost - c.spent - Math.round(c.revenue * 0.04) > 0,
        ),
      ),
    ],
    ['Primeira fábrica', !!g.plant],
    ['Primeiro lote', !!g.plant?.produced],
    ['Da fábrica à loja', !!g.plant?.deliveries],
    ['Mil itens fabricados', (g.plant?.produced ?? 0) >= 1000],
    ['Frota própria', !!g.plant?.km],
    ['Primeiro salário', g.academy.jobs > 0],
    ['Primeiro curso', g.academy.studied.length > 0],
    ['Laboratório completo', g.academy.solved.length === 8],
    ['Primeiro milhão', g.academy.chapters.length === 8],
    [
      'Primeiro investimento',
      [g.exchange.person, g.exchange.company].some((w) => w.orders + w.investments > 0),
    ],
    ['Primeiros proventos', g.exchange.company.dividends + g.exchange.person.dividends > 0],
    ['Primeira aquisição', g.group.companies.some((c) => c.acquired >= 0)],
    ['Dividendos da controlada', g.group.companies.some((c) => c.paid > 0)],
    ['Fusão por incorporação', g.group.companies.some((c) => c.status === 'merged')],
    ['Primeira importação', g.world.imported > 0],
    ['Primeira exportação', g.world.exported > 0],
    ['Risco protegido', g.world.locked > 0],
    ['Presença internacional', g.world.offices.some((o) => o.units > 0)],
    ['Gestão delegada', g.world.board.loads > 0],
    ['Seis destinos', g.world.offices.every((o) => o.units > 0)],
    ['Projeto entregue', g.strategy.done.some(Boolean)],
    ['Melhor combinação de encomendas', g.strategy.perfect],
    ['Receita recorrente', g.strategy.app.revenue > 0],
    ['Menos energia e resíduos', g.strategy.saved > 0 && g.strategy.recovered > 0],
    ['Reserva histórica', g.strategy.cases.some((c) => (c.best ?? 0) >= 100)],
  ] as const
}
