import { z } from 'zod'

// As séries abaixo são parâmetros inventados do exercício em fichas.
export const eras = [
  {
    name: '1980–89 • Inflação alta',
    fact: 'O Brasil viveu inflação elevada durante os anos 1980.',
    source: 'IBGE • IPCA, série histórica, SIDRA 1737',
    task: 'Antecipe compras antes da alta dos custos.',
    cost: [5, 8, 12],
    reference: [8, 11, 15],
    orders: [18, 17, 14],
    credit: 40,
  },
  {
    name: '1986 • Plano Cruzado',
    fact: 'O Plano Cruzado estabeleceu o congelamento de preços.',
    source: 'Decreto-Lei 2.284/1986, art. 35',
    task: 'Com teto de 9 fichas, planeje a margem do último lote.',
    cost: [5, 6, 8],
    reference: [9, 9, 9],
    orders: [18, 20, 23],
    credit: 30,
    cap: 9,
  },
  {
    name: '1990 • Plano Collor',
    fact: 'O plano restringiu temporariamente o acesso a parte dos ativos financeiros.',
    source: 'Lei 8.024/1990, arts. 5º e 6º',
    task: 'Comece com 60 das 100 fichas retidas até o fim. Preserve liquidez.',
    cost: [5, 6, 7],
    reference: [8, 9, 11],
    orders: [10, 12, 18],
    credit: 10,
    held: 60,
  },
  {
    name: '1994 • Plano Real',
    fact: 'A URV precedeu a entrada do real em circulação em julho de 1994.',
    source: 'Leis 8.880/1994 e 9.069/1995',
    task: 'Ajuste o estoque para custos estáveis e procura crescente.',
    cost: [6, 6, 6],
    reference: [9, 9, 9],
    orders: [12, 17, 22],
    credit: 45,
  },
  {
    name: '1999 • Câmbio',
    fact: 'O Brasil adotou o regime de câmbio flutuante em janeiro de 1999.',
    source: 'Banco Central • Comunicado 6.565/1999',
    task: 'Prepare-se para o encarecimento do insumo importado.',
    cost: [5, 10, 9],
    reference: [9, 12, 12],
    orders: [15, 12, 17],
    credit: 25,
  },
  {
    name: '2008 • Crise financeira',
    fact: 'A crise financeira internacional afetou as condições de crédito no Brasil.',
    source: 'Banco Central • Relatório de Inflação, dez. 2008',
    task: 'Compre o estoque apenas com o caixa disponível.',
    cost: [6, 7, 7],
    reference: [10, 10, 10],
    orders: [15, 9, 11],
    credit: 0,
  },
  {
    name: '2015–16 • Recessão',
    fact: 'A economia brasileira registrou queda do PIB em 2015 e em 2016.',
    source: 'IBGE • Sistema de Contas Nacionais, Brasil 2016',
    task: 'Reduza lotes diante da retração de pedidos.',
    cost: [6, 6, 6],
    reference: [10, 9, 9],
    orders: [19, 12, 8],
    credit: 20,
  },
  {
    name: '2020 • Pandemia',
    fact: 'A pandemia atingiu a atividade econômica brasileira em 2020.',
    source: 'Banco Central • Relatório de Inflação, jun. 2020',
    task: 'Enfrente uma interrupção de entregas na segunda rodada.',
    cost: [5, 6, 8],
    reference: [9, 10, 11],
    orders: [16, 12, 17],
    credit: 40,
    interruption: true,
  },
]
export const caseAction = z.object({
  type: z.literal('scenario'),
  era: z
    .int()
    .min(0)
    .max(eras.length - 1),
  qty: z.int().min(0).max(40),
  price: z.int().min(1).max(20),
})
type Choice = z.infer<typeof caseAction>
export function newCase(index: number) {
  return {
    cash: 100 - (eras[index].held ?? 0),
    stock: 0,
    rounds: [] as {
      qty: number
      price: number
      sold: number
      lost: number
      interest: number
      cash: number
    }[],
    best: null as number | null,
  }
}
export function playCase(game: ReturnType<typeof newCase>, a: Choice) {
  const era = eras[a.era],
    i = game.rounds.length
  if (i === 3 || game.cash < 0) throw Error('Reinicie o cenário.')
  if (a.price > (era.cap ?? 20)) throw Error('O preço excede o teto.')
  if (era.interruption && i === 1 && a.qty) throw Error('Entregas suspensas nesta rodada.')
  const funds = game.cash - a.qty * era.cost[i]
  if (funds < -era.credit) throw Error('Compra acima do crédito disponível.')
  const interest = Math.ceil(Math.max(0, -funds) / 10)
  const demand = Math.max(0, era.orders[i] + (era.reference[i] - a.price) * 3)
  const sold = Math.min(game.stock + a.qty, demand)
  game.stock += a.qty - sold
  game.cash = funds + a.price * sold - interest - 18
  if (i === 2) game.cash += era.held ?? 0
  game.rounds.push({ qty: a.qty, price: a.price, sold, lost: demand - sold, interest, cash: game.cash })
  if (i === 2) game.best = Math.max(game.best ?? -Infinity, game.cash)
}
