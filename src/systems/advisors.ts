import type { Game } from '../game/engine'
import { activeStore, stores, networkBalance } from './network'
import { statement } from './accounting'
import { catalog, districts } from './economy'
import { industrialRent } from './industry'
import { capacity, payroll } from './employees'
import { interestOn, scheduled } from './credit'
import { average, count } from './inventory'
import { localQuote } from './commercial'
import { forecast } from './logistics'
import { eventAt, localMarket } from './events'

export const specialists = [
  ['Lia Prado', 'Contabilidade', 'Como o custo chega à venda?', 'Finanças'],
  ['Bruno Lins', 'Economia', 'O que mudou na procura?', 'Jornal'],
  ['Nina Alves', 'Finanças', 'Consigo pagar o fechamento?', 'Crédito'],
  ['Rui Melo', 'Logística', 'Qual produto pode faltar?', 'Estoque'],
  ['Bia Rocha', 'Marketing', 'Meu preço é competitivo?', 'Marketing'],
  ['Davi Cruz', 'Recursos humanos', 'Há espaço para atender mais?', 'Equipe'],
  ['Rosa Reis', 'Estratégia', 'Posso investir em outra unidade?', 'Rede'],
] as const
export const instruments = [
  [
    'Reserva operacional',
    'Meses de cobertura',
    'Aluguel e folha',
    'Saldo após reserva',
    'Planejamento',
    'Controle',
  ],
  [
    'Ponto de equilíbrio',
    'Preço de venda em reais',
    'Margem por item',
    'Itens para cobrir fixos',
    'Custos',
    'Análise de margem',
  ],
  [
    'Teste de desconto',
    'Desconto em %',
    'Preço com desconto',
    'Unidades para manter a receita de 100 vendas',
    'Preço',
    'Volume',
  ],
  [
    'Limite para investir',
    'Reserva mínima em reais',
    'Caixa após compromissos',
    'Valor livre para investir',
    'Liquidez',
    'Gestão de riscos',
  ],
  [
    'Ponto de pedido',
    'Dias até a entrega',
    'Procura estimada',
    'Reposição com 1 dia de segurança',
    'Compras',
    'Estoque de segurança',
  ],
  [
    'Escala da equipe',
    'Horas de atendimento',
    'Capacidade atual',
    'Com mais 1 item por hora',
    'Organização',
    'Produtividade',
  ],
] as const
export function fixed(g: Game) {
  if (g.site < 0) return 0
  return (
    Math.round(districts[g.site].rent * (g.player.profile === 0 ? 0.9 : 1)) +
    payroll(g.workers) +
    industrialRent(g)
  )
}
export function obligations(g: Game) {
  const b = g.book.balances
  const interest =
    g.creditMonth !== null && g.months.length > g.creditMonth ? interestOn(-b.loan, g.plan) : 0
  return (
    fixed(g) -
    b.due -
    b.foreignDue -
    b.suppliers +
    scheduled(g) +
    interest +
    Math.round(statement(b, g.months.at(-1)).revenue * 0.04)
  )
}
export function projection(root: Game, field: number, id: number, x: number) {
  const g = activeStore(root),
    p = g.products[id]
  const unit = Math.round(average(p.lots)) || localQuote(g, id)
  const available = g.book.balances.cash - obligations(g)
  const margin = x * 100 - unit - Math.round(x * 4)
  const price = Math.round((p.price * (100 - x)) / 100)
  const demand = forecast(g, id)?.daily
  const results = [
    {
      a: fixed(g) * x,
      b: g.book.balances.cash - fixed(g) * x,
      currency: [true, true],
      note: 'Simulação sem novas vendas, tributos, dívidas ou reposições.',
    },
    {
      a: margin,
      b: margin > 0 ? Math.ceil(fixed(g) / margin) : null,
      currency: [true, false],
      note: 'Considera 4% de imposto e custo médio ou cotação Serra. Apenas este produto paga aluguel e folha. Sem margem positiva, não há equilíbrio.',
    },
    {
      a: price,
      b: price > 0 ? Math.ceil((100 * p.price) / price) : null,
      currency: [true, false],
      note: 'Mantém a receita bruta. A quantidade necessária não é uma previsão da procura.',
    },
    {
      a: available,
      b: Math.max(0, available - x * 100),
      currency: [true, true],
      note: 'Reserva aluguel, folha, tributos atuais, contas a pagar, principal previsto, juros e todo o saldo da Serra.',
    },
    {
      a: demand === undefined ? null : Math.ceil(demand * x),
      b: demand === undefined ? null : Math.max(0, Math.ceil(demand * (x + 1)) - count(p.lots)),
      currency: [false, false],
      note: 'Exige 12 horas de loja aberta. Desconta apenas o estoque físico. Confira as entregas em andamento.',
    },
    {
      a: capacity(g) * x,
      b: (capacity(g) + 1) * x,
      currency: [false, false],
      note: 'Capacidade máxima se houver demanda e mercadorias. O ganho equivale a um treinamento.',
    },
  ]
  return results[field]
}
export function coach(root: Game, index: number, id: number, brl: (v: number) => string) {
  const g = activeStore(root),
    b = g.book.balances,
    p = g.products[id],
    s = statement(b, g.months.at(-1))
  const title = catalog[id].name,
    last = g.campaigns.at(-1),
    delta = p.price - p.rival
  const data = forecast(g, id),
    season = eventAt(g.hour),
    local = localMarket(g)
  const network = networkBalance(root),
    commitments = stores(root).reduce((n, u) => n + obligations(u), 0)
  const reserve = b.cash - obligations(g)
  const free = districts.findIndex((_, i) => !stores(root).some((u) => u.site === i))
  return [
    'As vendas deste mês somam ' +
      brl(s.revenue) +
      '. Os produtos vendidos custaram ' +
      brl(s.cmv) +
      ', deixando ' +
      brl(s.gross) +
      ' de lucro bruto. O custo de um lote só entra na DRE quando a mercadoria é vendida.',
    season[0] +
      ' altera a procura da cidade em ' +
      Math.round((season[1] - 1) * 100) +
      '%. ' +
      local[0] +
      ' no bairro. Juntos, os dois fatores levam a procura a ' +
      Math.round(season[1] * local[1] * 100) +
      '% da base, antes de preço e reputação.',
    'Com ' +
      brl(b.cash) +
      ' em caixa, reservar ' +
      brl(obligations(g)) +
      ' para despesas, dívidas e o saldo da Serra ' +
      (reserve >= 0
        ? 'deixa ' + brl(reserve) + ' disponíveis.'
        : 'gera uma falta de ' + brl(-reserve) + '. Compare o prazo da reposição com os vencimentos.'),
    title +
      ' tem ' +
      count(p.lots) +
      ' unidades disponíveis. ' +
      (!data
        ? 'Abra por 12 horas para estimar a cobertura.'
        : data.shortage
          ? 'A previsão aponta falta de ' +
            data.shortage +
            ' unidades em três dias. Compare os prazos dos fornecedores.'
          : 'Não há falta prevista nos próximos três dias com a procura observada.'),
    title +
      ' custa ' +
      brl(p.price) +
      ' aqui e ' +
      brl(p.rival) +
      ' no rival. ' +
      (delta > 0
        ? 'Teste o efeito de baixar o preço na margem.'
        : 'Confira se a margem justifica anunciar.') +
      (last ? ' A última campanha gerou ' + last.sold + ' vendas atribuídas.' : ''),
    'A equipe atende até ' +
      capacity(g) +
      ' itens por hora. A folha soma ' +
      brl(payroll(g.workers)) +
      ' por mês. ' +
      (g.missed
        ? 'Dos pedidos acumulados, ' +
          g.missed +
          ' não foram atendidos. Confira faltas antes de ampliar a equipe.'
        : 'Ainda não houve procura perdida.'),
    'A rede tem ' +
      brl(network.cash) +
      ' em caixa. Depois de reservar os compromissos das lojas, o saldo estimado é ' +
      brl(network.cash - commitments) +
      '. ' +
      (free < 0
        ? 'Compare o resultado de cada bairro.'
        : 'Para abrir em ' +
          districts[free].name +
          ', separe pelo menos R$ 4.000 em uma loja após o primeiro fechamento.'),
  ][index]
}
export const practiceTips = [
  'Abrir a empresa e uma filial',
  'Fechar um mês e vender produção própria',
  'Definir preço e encerrar uma campanha',
  'Obter lucro mensal e quitar um empréstimo',
  'Receber da Vale e entregar pelo CD',
  'Contratar e treinar a equipe',
]
