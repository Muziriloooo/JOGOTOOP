import { z } from 'zod'
import type { Game } from '../game/engine'
import { assignment, courses, fields, jobCount } from './curriculum'
import { cases } from './cases'
import { networkBalance, stores } from './network'
import { statement } from './accounting'

export const academyActions = [
  z.object({
    type: z.literal('work'),
    id: z
      .int()
      .min(0)
      .max(jobCount - 1),
    answer: z.int().nonnegative(),
  }),
  z.object({
    type: z.literal('study'),
    id: z
      .int()
      .min(0)
      .max(courses.length - 1),
    answer: z.int().nonnegative(),
  }),
  z.object({
    type: z.literal('solve'),
    id: z
      .int()
      .min(0)
      .max(cases.length - 1),
    value: z.int().nonnegative(),
  }),
  z.object({ type: z.literal('chapter'), id: z.int().min(0).max(7) }),
] as const
type Command = z.infer<(typeof academyActions)[number]>
export type DeliveryRecord = {
  from: number
  to: number
  start: number
  due: number
  qty: number
  cost: number
  expense: number
  alternative: number
}
export type SaleRecord = {
  hour: number
  id: number
  qty: number
  cost: number
  total: number
  delivery: DeliveryRecord
}
export const notebook = () => ({
  jobs: 0,
  earnings: 0,
  studied: [] as number[],
  solved: [] as { id: number; value: number }[],
  chapters: [] as number[],
  delivery: null as DeliveryRecord | null,
  sale: null as SaleRecord | null,
})
export function skills(root: Game) {
  const shops = stores(root),
    a = root.academy
  const practice = [
    [
      root.site >= 0,
      root.expanded,
      root.strategy.done.some(Boolean),
      root.strategy.cases.some((c) => (c.best ?? 0) >= 100),
    ],
    [root.months.length > 0, shops.some((s) => !!s.academy.sale)],
    [shops.some((s) => s.priced), shops.some((s) => s.campaigns.some((c) => c.end <= root.hour))],
    [
      root.months.some(
        (_, i) => statement(networkBalance(root, i), networkBalance(root, i - 1)).net > 0,
      ),
      shops.some((s) => s.creditMonth !== null && s.book.balances.loan === 0),
      root.world.locked > 0,
      root.exchange.company.matured > 0,
      root.exchange.company.orders > 0,
      root.group.companies.some((c) => c.acquired >= 0),
    ],
    [
      shops.some((s) => s.received > 0),
      !!root.plant?.deliveries,
      root.world.imported > 0,
      root.world.exported > 0,
      root.strategy.perfect,
    ],
    [shops.some((s) => s.workers.length > 0), shops.some((s) => s.trained.length > 0)],
  ]
  const jobFields = Array.from({ length: a.jobs }, (_, i) => assignment(i, root.player.seed).field)
  return fields.map((name, i) => {
    const applied = practice[i].filter(Boolean).length,
      learned = a.studied.filter((id) => courses[id].field === i).length
    const projects =
      jobFields.filter((field) => field === i).length +
      a.solved.filter((s) => cases[s.id].field === i).length
    const base = Number([0, 2, 4][root.player.profile] === i)
    const points = applied + learned + projects + base
    return { name, applied, learned, projects, base, points, level: Math.min(2, points) }
  })
}
export function experience(root: Game) {
  const points = skills(root).reduce((sum, s) => sum + s.points, 0)
  const xp = points * 50 + root.academy.chapters.length * 100
  const titles = ['Aprendiz', 'Assistente', 'Analista', 'Especialista', 'Gestor', 'Executivo']
  const level = Math.min(titles.length - 1, Math.floor(xp / 300))
  return { xp, title: titles[level], next: level < titles.length - 1 ? (level + 1) * 300 : null }
}
export const million = 100000000
type Goal = [string, boolean, string]
type Chapter = { title: string; story: string; goals: Goal[] }
export function campaign(root: Game): Chapter[] {
  const shops = stores(root),
    a = root.academy,
    b = networkBalance(root)
  const hired = shops.some((s) => s.workers.length > 0)
  const profitable = root.months.some(
    (_, i) => statement(networkBalance(root, i), networkBalance(root, i - 1)).net > 0,
  )
  return [
    {
      title: 'Primeiro emprego',
      story:
        'O Mercado Aurora procura ajuda. Resolva um projeto remunerado antes de empreender ou siga direto para o seu primeiro negócio.',
      goals: [['Concluir um projeto ou abrir a empresa', a.jobs > 0 || root.site >= 0, 'Empregos']],
    },
    {
      title: 'Primeiro negócio',
      story:
        'Escolha o ponto, monte o salão e teste o preço de um produto. Observe o que muda depois da primeira venda.',
      goals: [
        ['Alugar o primeiro ponto', root.site >= 0, 'Cidade'],
        [
          'Comprar mercadorias ou receber produção',
          shops.some(
            (s) =>
              s.serraUnits + s.received > 0 ||
              s.academy.delivery ||
              s.group.lastLot >= 0 ||
              s.world.imported > 0,
          ),
          'Estoque',
        ],
        ['Aplicar um preço', shops.some((s) => s.priced), 'Estoque'],
        ['Atender um cliente', shops.some((s) => s.units > 0), 'Loja'],
      ],
    },
    {
      title: 'Contabilidade na prática',
      story:
        'O caixa e o lucro contam partes diferentes da história. Confira as despesas e a posição patrimonial no primeiro fechamento.',
      goals: [
        ['Encerrar um mês', root.months.length > 0, 'Tempo'],
        [
          'Fechar um mês com lucro ou recuperar o patrimônio no laboratório',
          profitable || a.solved.some((s) => s.id === 6),
          'Caso 6',
        ],
      ],
    },
    {
      title: 'Expansão',
      story: 'Forme uma equipe, negocie o custo das compras e encontre outro bairro para a rede.',
      goals: [
        ['Contratar um atendente', hired, 'Equipe'],
        ['Assinar um contrato com a Serra', shops.some((s) => s.contract !== null), 'Negociar'],
        ['Abrir uma filial', root.expanded, 'Rede'],
      ],
    },
    {
      title: 'Crise financeira',
      story:
        'Uma empresa lucrativa ficou sem dinheiro. Teste a antecipação no laboratório e reforce a liquidez da sua rede.',
      goals: [
        ['Resolver o caso de falta de caixa', a.solved.some((s) => s.id === 0), 'Caso 0'],
        [
          'Manter R$ 2.000 em caixa na rede e contas a pagar em dia',
          b.cash >= 200000 && b.due === 0,
          'Finanças',
        ],
      ],
    },
    {
      title: 'Industrialização',
      story:
        'Compare fabricar e comprar na Serra. Entregue o lote e venda pelo menos uma unidade dele para seguir o custo até a DRE.',
      goals: [
        ['Concluir uma ordem de produção', !!root.plant?.produced, 'Fábrica'],
        ['Entregar uma carga do CD', !!root.plant?.deliveries, 'Fábrica'],
        ['Vender um item recebido da fábrica', shops.some((u) => !!u.academy.sale), 'Mentoria'],
      ],
    },
    {
      title: 'Mercado nacional',
      story:
        'Prepare a rede local para crescer. O desafio desta etapa acontece nos três bairros disponíveis.',
      goals: [
        ['Operar nos três bairros', shops.length === 3 && shops.every((u) => u.units > 0), 'Rede'],
        ['Treinar um atendente', shops.some((u) => u.trained.length > 0), 'Equipe'],
        ['Cumprir um contrato', shops.some((u) => u.fulfilled > 0), 'Negociar'],
      ],
    },
    {
      title: 'Primeiro milhão',
      story:
        'A meta considera os ativos menos as dívidas de todas as unidades. Transferências internas não criam riqueza.',
      goals: [
        [
          'Alcançar R$ 1 milhão de patrimônio líquido consolidado',
          statement(b).equity >= million,
          'Consolidado',
        ],
      ],
    },
  ]
}
export function learn(g: Game, a: Command) {
  const book = g.academy
  switch (a.type) {
    case 'work': {
      if (g.site >= 0 || a.id !== book.jobs) throw Error('Este projeto não está disponível.')
      const job = assignment(a.id, g.player.seed)
      if (job.answer !== a.answer) throw Error(job.explanation)
      book.jobs++
      book.earnings += job.saving
      g.personal += job.saving
      break
    }
    case 'study': {
      if (book.studied.includes(a.id)) throw Error('Curso já concluído.')
      if (courses[a.id].answer !== a.answer) throw Error('Revise a conta do exercício.')
      book.studied.push(a.id)
      break
    }
    case 'solve': {
      const c = cases[a.id]
      if (book.solved.some((s) => s.id === a.id)) throw Error('Caso já resolvido.')
      if (a.value < c.min || a.value > c.max || (a.value - c.min) % c.step !== 0 || !c.run(a.value).ok)
        throw Error('Confira as restrições do caso.')
      book.solved.push({ id: a.id, value: a.value })
      break
    }
    case 'chapter': {
      if (a.id !== book.chapters.length || !campaign(g)[a.id].goals.every((g) => g[1]))
        throw Error('Conclua os objetivos na ordem da campanha.')
      book.chapters.push(g.hour)
      break
    }
  }
}
