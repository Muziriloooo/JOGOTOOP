import { type Game, stock, space } from '../game/engine'
import { eligible } from './credit'
import { catalog } from './economy'
import { count } from './inventory'
import { statement } from './accounting'
export function guide(g: Game): [string, string] {
  if (!stock(g) && (g.world.incoming || g.world.outgoing))
    return ['Exterior', 'Confira a data de chegada e o valor da fatura internacional antes de repor.']
  if (!stock(g) && (g.shipments.length || g.cargo))
    return ['Entregas', 'Você já pagou por mercadorias. Avance até a chegada para abastecer a loja.']
  if (g.plant && !stock(g))
    return ['Fábrica', 'Confira o centro de distribuição antes de comprar mais produtos.']
  if (g.expanded && !stock(g) && g.book.balances.cash === 0)
    return ['Rede', 'Visite outra loja para enviar mercadorias ou dinheiro a esta unidade.']
  if (!stock(g) && (g.book.balances.deposit || g.book.balances.portfolio || g.book.balances.stake))
    return ['Mercado', 'Confira a liquidez dos investimentos antes de repor o estoque.']
  if (!stock(g) && eligible(g))
    return ['Crédito', 'O caixa está baixo. Confira as parcelas antes de financiar a reposição.']
  if (!stock(g) && g.creditMonth !== null && g.book.balances.cash === 0)
    return [
      'Fim da operação',
      'A loja não tem recursos para continuar. Revise o resultado e planeje sua próxima tentativa.',
    ]
  if (!g.furniture.some((f) => f.kind === 'Caixa'))
    return ['Construção', 'Posicione um caixa para atender clientes.']
  if (!space(g)) return ['Construção', 'Instale uma prateleira para guardar 300 unidades.']
  if (!stock(g)) return ['Estoque', 'Compre produtos no atacado. Diversifique para perder menos vendas.']
  if (!g.priced && !g.units)
    return ['Estoque', 'Compare o preço com o rival. Aplique o valor que deseja testar e abra a loja.']
  if (g.isBranch && !g.workers.length)
    return ['Equipe', 'Contrate ou transfira um atendente para a filial.']
  if (!g.open) return ['Abrir loja', 'Tudo pronto! Abra as portas e inicie o relógio.']
  if (!g.workers.length)
    return ['Equipe', 'Contrate um atendente para vender mais de uma unidade por hora.']
  if (g.products.some((p) => p.price > p.rival * 1.3))
    return ['Estoque', 'Seu preço está alto em relação à concorrência. Teste uma redução.']
  const missing = g.products.findIndex((p) => !count(p.lots))
  if (missing !== -1)
    return ['Estoque', catalog[missing].name + ' em falta. A procura não atendida reduz a reputação.']
  if (stock(g) < 60)
    return ['Estoque', 'Poucos itens nas prateleiras. Reponha antes de perder clientes.']
  if (!g.months.length) return ['Tempo', 'Avance uma semana para testar a sua margem.']
  if (!g.expanded)
    return ['Rede', 'Confira o caixa e escolha outro bairro para abrir sua primeira filial.']
  return ['Finanças', 'Confira o resultado e reserve caixa para as despesas.']
}
export function lesson(s: ReturnType<typeof statement>) {
  if (!s.revenue)
    return 'Sem vendas, os custos fixos consomem o caixa. Confira estoque, preços e abertura da loja.'
  if (s.gross <= 0)
    return 'A receita não cobre o custo dos itens vendidos. Verifique os preços antes de repor.'
  if (s.net < 0)
    return 'A margem bruta não cobriu todas as despesas. Venda mais por hora ou aumente a margem sem perder demanda.'
  if (s.change < s.net)
    return 'O caixa cresceu menos que o lucro. Compras de estoque e móveis usam dinheiro antes de virar despesa.'
  return 'A margem pagou as despesas. Compare o caixa com o lucro antes de investir em mais estoque.'
}
