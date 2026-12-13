import type { Field } from './curriculum'
type Metric = [string, number, string]
type Scenario = {
  title: string
  field: Field
  brief: string
  control: string
  unit: string
  min: number
  max: number
  step: number
  start: number
  lesson: string
  run: (x: number) => { metrics: Metric[]; ok: boolean }
}
// Laboratório isolado. Cada decisão usa valores inteiros e retorna indicadores para comparação.
export const cases: Scenario[] = [
  {
    title: 'A empresa lucrativa sem dinheiro',
    field: 3,
    brief:
      'A DRE mostra lucro de R$ 900, mas só há R$ 400 em caixa. Há R$ 2.000 a receber e R$ 1.500 vencem hoje. Antecipe recebíveis a 5% e deixe ao menos R$ 40 livres, pagando no máximo R$ 65 de tarifa.',
    control: 'Valor antecipado',
    unit: 'R$',
    min: 0,
    max: 2000,
    step: 100,
    start: 0,
    lesson:
      'Antecipar tudo aumenta o caixa, mas também consome margem. A tarifa reduz o lucro do período.',
    run: (x) => {
      const fee = x / 20,
        cash = x - fee - 1100
      return {
        metrics: [
          ['Caixa final', cash, 'R$'],
          ['Tarifa', fee, 'R$'],
          ['Lucro', 900 - fee, 'R$'],
        ],
        ok: cash >= 40 && fee <= 65,
      }
    },
  },
  {
    title: 'O estoque milionário',
    field: 4,
    brief:
      'Há 500 itens parados e cada venda libera R$ 20. Recupere R$ 6.000 sem deixar menos de 175 unidades para o próximo pedido.',
    control: 'Itens liquidados',
    unit: 'un.',
    min: 0,
    max: 500,
    step: 25,
    start: 0,
    lesson:
      'Vender libera dinheiro, mas liquidar demais pode deixar a loja sem produtos para o próximo cliente.',
    run: (x) => ({
      metrics: [
        ['Caixa liberado', 20 * x, 'R$'],
        ['Estoque final', 500 - x, 'un.'],
        ['Reserva mínima', 175, 'un.'],
      ],
      ok: x >= 300 && x <= 325,
    }),
  },
  {
    title: 'O fornecedor mais barato',
    field: 4,
    brief:
      'Você precisa de 100 itens. A entrega imediata custa R$ 12 por item e a econômica custa R$ 8. A econômica atrasou e você precisa de 40 itens hoje. Atenda a urgência por até R$ 980 no total.',
    control: 'Compra imediata',
    unit: 'un.',
    min: 0,
    max: 100,
    step: 5,
    start: 0,
    lesson: 'Dividir o pedido entre fornecedores equilibra prazo e custo de aquisição.',
    run: (x) => ({
      metrics: [
        ['Custo total', 800 + 4 * x, 'R$'],
        ['Em falta hoje', Math.max(0, 40 - x), 'un.'],
        ['Em trânsito', 100 - x, 'un.'],
      ],
      ok: x >= 40 && 800 + 4 * x <= 980,
    }),
  },
  {
    title: 'A fábrica ineficiente',
    field: 0,
    brief:
      'A fábrica tem 12 horas. Cada hora de produção entrega 20 itens. A linha perde 16% sem revisão, e cada hora de revisão reduz 4 pontos percentuais. Entregue 165 itens bons com perdas de até 6%.',
    control: 'Tempo de revisão',
    unit: 'h',
    min: 0,
    max: 8,
    step: 1,
    start: 0,
    lesson: 'Parar a linha pode reduzir o desperdício. Parar por tempo demais compromete a entrega.',
    run: (x) => {
      const rate = Math.max(0, 16 - 4 * x),
        good = Math.floor(((12 - x) * 20 * (100 - rate)) / 100)
      return {
        metrics: [
          ['Aprovados', good, 'un.'],
          ['Taxa de perda', rate, '%'],
          ['Produção', 12 - x, 'h'],
        ],
        ok: good >= 165 && rate <= 6,
      }
    },
  },
  {
    title: 'O empréstimo perigoso',
    field: 3,
    brief:
      'A dívida é R$ 12.000. A cada mês você amortiza uma parte igual e paga 2% de juros sobre o saldo. Escolha um prazo que limite a primeira parcela a R$ 1.500 e os juros totais a R$ 1.400.',
    control: 'Prazo no SAC',
    unit: 'meses',
    min: 4,
    max: 20,
    step: 1,
    start: 4,
    lesson:
      'Prazos maiores aliviam a primeira parcela e aumentam a soma dos juros. Valores arredondados em reais.',
    run: (x) => {
      const first = Math.ceil(12000 / x) + 240,
        cost = 120 * (x + 1)
      return {
        metrics: [
          ['Primeira parcela', first, 'R$'],
          ['Juros totais', cost, 'R$'],
          ['Total pago', 12000 + cost, 'R$'],
        ],
        ok: first <= 1500 && cost <= 1400,
      }
    },
  },
  {
    title: 'O preço errado',
    field: 2,
    brief:
      'O produto custa R$ 18 e a loja paga R$ 450 fixos. A R$ 18 há 140 pedidos. Cada real a mais reduz a procura em 6 pedidos. Obtenha pelo menos R$ 350 de lucro e atenda 65 clientes.',
    control: 'Preço unitário',
    unit: 'R$',
    min: 18,
    max: 40,
    step: 1,
    start: 18,
    lesson:
      'O preço mais alto dá mais margem por item, mas pode derrubar o volume vendido. A procura linear vale só para este caso.',
    run: (x) => {
      const sales = 140 - 6 * (x - 18),
        profit = sales * (x - 18) - 450
      return {
        metrics: [
          ['Lucro', profit, 'R$'],
          ['Pedidos', sales, 'un.'],
          ['Receita', sales * x, 'R$'],
        ],
        ok: profit >= 350 && sales >= 65,
      }
    },
  },
  {
    title: 'O patrimônio líquido negativo',
    field: 1,
    brief:
      'Ativos de R$ 8.000 e dívidas de R$ 10.000. Os sócios têm R$ 4.000 disponíveis. Faça um aporte para atingir patrimônio de pelo menos R$ 500, preservando R$ 1.000 pessoais.',
    control: 'Aporte dos sócios',
    unit: 'R$',
    min: 0,
    max: 4000,
    step: 250,
    start: 0,
    lesson: 'Um aporte aumenta o ativo e o patrimônio. O resultado de vendas permanece igual.',
    run: (x) => ({
      metrics: [
        ['Patrimônio', x - 2000, 'R$'],
        ['Saldo pessoal', 4000 - x, 'R$'],
        ['Ativo', 8000 + x, 'R$'],
      ],
      ok: x >= 2500 && x <= 3000,
    }),
  },
  {
    title: 'O concorrente gigante',
    field: 5,
    brief:
      'Uma rede rival chegou. Você tem 10 pessoas. Cada atendente mantém 15 clientes e cada pessoa na reposição abastece 25 pedidos. Organize a equipe para atender ao menos 85 clientes sem falta.',
    control: 'Pessoas no atendimento',
    unit: 'pessoas',
    min: 0,
    max: 10,
    step: 1,
    start: 3,
    lesson:
      'O resultado depende da capacidade conjunta de atendimento e reposição. Transferir toda a equipe para o balcão paralisa a loja.',
    run: (x) => {
      const n = Math.min(15 * x, 25 * (10 - x))
      return {
        metrics: [
          ['Atendidos', n, 'clientes'],
          ['Balcão', 15 * x, 'vagas'],
          ['Reposição', 25 * (10 - x), 'itens'],
        ],
        ok: n >= 85,
      }
    },
  },
]
