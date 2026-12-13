import { useState } from 'react'
import {
  BookOpen,
  BriefcaseBusiness,
  Check,
  ChevronRight,
  Flag,
  GraduationCap,
  LockKeyhole,
  MessagesSquare,
  SlidersHorizontal,
  Star,
  FlaskConical,
  Trophy,
} from 'lucide-react'
import { type Action, type Game } from '../game/engine'
import { Portrait } from '../game/World'
import { campaign, experience, million, skills } from '../systems/academy'
import { cases } from '../systems/cases'
import { assignment, courses, jobCount, fields, type Exercise } from '../systems/curriculum'
import { coach, instruments, practiceTips, projection, specialists } from '../systems/advisors'
import { activeStore, networkBalance, stores } from '../systems/network'
import { statement } from '../systems/accounting'
import { catalog, districts } from '../systems/economy'
import { date, money } from './common'
import './academy.css'

type Context = { root: Game; act: (a: Action) => boolean; go: (label: string) => void }
type Learn = { root?: Game; act?: (a: Action) => boolean }
const tabs = [
  ['Campanha', Flag],
  ['Cursos', BookOpen],
  ['Mentoria', MessagesSquare],
  ['Habilidades', SlidersHorizontal],
  ['Cenários', FlaskConical],
  ['Empregos', BriefcaseBusiness],
] as const
type Tab = (typeof tabs)[number][0]
function Campus() {
  return (
    <svg className="campus" viewBox="0 0 216 70" aria-hidden="true" shapeRendering="crispEdges">
      <circle cx="166" cy="32" r="24" fill="#ffd373" />
      <path
        fill="#f8d9b6"
        d="M12 16h35v-3H35v-3H24v3H12zM122 25h24v-3h-6v-3h-12v3h-6zM180 10h28v3h-28z"
      />
      {Array.from({ length: 13 }, (_, i) => (
        <g key={i} transform={'translate(' + i * 18 + ' ' + (20 + ((i * 13) % 22)) + ')'}>
          <rect width="16" height="48" fill={i % 2 ? '#38567d' : '#4b6792'} />
          {[0, 1, 2].map((k) => (
            <path
              key={k}
              d={'M3 ' + (k * 6 + 4) + 'h3v2H3zM10 ' + (k * 6 + 4) + 'h3v2h-3z'}
              fill="#e4b986"
            />
          ))}
        </g>
      ))}
      <path d="M0 64h216v6H0z" fill="#0e2941" />
      <path d="M60 36h128v29H60z" fill="#cb7456" />
      <path d="M57 31h134v6H57z" fill="#1c324c" />
      {Array.from({ length: 12 }, (_, i) => (
        <g key={i}>
          <rect x={65 + i * 10} y="40" width="6" height="19" fill="#693e43" />
          <rect x={66 + i * 10} y="42" width="4" height="6" fill="#ffe1a0" />
          <rect x={66 + i * 10} y="52" width="4" height="6" fill="#ffb759" />
        </g>
      ))}
      <path d="M96 31h55v34H96z" fill="#904739" />
      <path d="M90 32l33-20 34 20z" fill="#19334d" />
      <path d="M92 32l31-16 32 16zM91 32h65v5H91zM94 61h59v4H94zM89 65h69v3H89z" fill="#ffe4b5" />
      <path d="M100 30l23-11 23 11z" fill="#d77f4e" />
      <circle cx="123" cy="26" r="3" fill="#fff9db" />
      {[98, 108, 134, 144].map((x) => (
        <path key={x} d={'M' + x + ' 37h5v24h-5z'} fill="#fff1c4" />
      ))}
      <path d="M117 43h13v18h-13z" fill="#143851" />
      <path d="M123 13V2h14v7h-13v4z" fill="#57efc6" />
      {[45, 59, 185, 198].map((x, i) => (
        <g key={x} transform={'translate(' + x + ' ' + (i % 2 ? 5 : 0) + ')'}>
          <rect y="44" width="3" height="21" fill="#492f41" />
          <path d="M-10 53V40h4v-6H7v5h5v14z" fill="#096254" />
          <path d="M-10 46v-7h4v-6H6v5h4v4H0v4z" fill="#44c291" />
        </g>
      ))}
    </svg>
  )
}
function Challenge({
  item,
  complete,
  submit,
  button,
}: {
  item: Exercise
  complete: boolean
  submit: (answer: number) => boolean
  button: string
}) {
  const [error, failed] = useState(false),
    [done, finish] = useState(false)
  return (
    <div className="challenge">
      <b>{item.prompt}</b>
      {complete || done ? (
        <p>
          <strong>Correto • {item.answer.toLocaleString('pt-BR')}</strong> {item.explanation}
        </p>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const n = Number(new FormData(e.currentTarget).get('answer'))
            if (n !== item.answer) {
              failed(true)
              return
            }
            if (submit(n)) finish(true)
          }}
        >
          <div className="row">
            <input
              name="answer"
              aria-label="Sua resposta"
              placeholder="Resposta numérica"
              type="number"
              step="1"
              min={0}
              required
            />
            <button className="primary">{button}</button>
          </div>
          {error && (
            <p role="status" className="risk">
              Revise o cálculo. {item.explanation}
            </p>
          )}
        </form>
      )}
    </div>
  )
}
export function Lab({ root, act, initial = 0 }: Learn & { initial?: number }) {
  const [id, select] = useState(initial)
  const c = cases[id],
    solved = root?.academy.solved.find((s) => s.id === id)
  const [x, change] = useState(solved?.value ?? c.start)
  const result = c.run(x)
  const format = (v: number, unit: string) => (unit === 'R$' ? money(v * 100) : v + ' ' + unit)
  return (
    <div className="lab">
      <label>
        Caso empresarial
        <select
          value={id}
          onChange={(e) => {
            const n = +e.target.value
            select(n)
            change(root?.academy.solved.find((s) => s.id === n)?.value ?? cases[n].start)
          }}
        >
          {cases.map((s, i) => (
            <option key={i} value={i}>
              {root?.academy.solved.some((r) => r.id === i) ? '✓ ' : ''}
              {s.title}
            </option>
          ))}
        </select>
      </label>
      <p>{c.brief}</p>
      <label>
        {c.control} <strong>{format(x, c.unit)}</strong>
        <input
          type="range"
          min={c.min}
          max={c.max}
          step={c.step}
          value={x}
          onChange={(e) => change(+e.target.value)}
        />
      </label>
      <div className="metrics">
        {result.metrics.map(([k, v, unit]) => (
          <div key={k}>
            {k}
            <b className={v < 0 ? 'negative' : ''}>{format(v, unit)}</b>
          </div>
        ))}
      </div>
      {result.ok ? (
        <p>
          <strong>Meta atingida. </strong>
          {c.lesson}
        </p>
      ) : (
        <small>
          Ajuste a decisão até cumprir todas as condições. O laboratório usa valores próprios e preserva
          o caixa da carreira.
        </small>
      )}
      {act &&
        (solved ? (
          <p>
            <Check /> Caso registrado • {fields[c.field]} • +50 XP
          </p>
        ) : (
          <button
            className="full primary"
            disabled={!result.ok}
            onClick={() => act({ type: 'solve', id, value: x })}
          >
            Registrar solução • +50 XP
          </button>
        ))}
    </div>
  )
}
function Courses({ root, act, initial }: Learn & { initial: number }) {
  const [id, pick] = useState(initial)
  const course = courses[id]
  return (
    <>
      <label>
        Curso • {root ? root.academy.studied.length + ' de ' : ''}
        {courses.length}
        <select value={id} onChange={(e) => pick(+e.target.value)}>
          {courses.map((c, i) => (
            <option value={i} key={i}>
              {root?.academy.studied.includes(i) ? '✓ ' : ''}
              {c.title}
            </option>
          ))}
        </select>
      </label>
      <h4>
        {fields[course.field]} • Capítulo {course.chapter}
      </h4>
      <p>{course.theory}</p>
      <Challenge
        key={id}
        item={course}
        complete={!!root?.academy.studied.includes(id)}
        button={act ? 'Concluir • +50 XP' : 'Conferir'}
        submit={(answer) => act?.({ type: 'study', id, answer }) ?? true}
      />
      <p>
        <strong>Na prática • </strong>
        {course.practice}
      </p>
      <button className="full" onClick={() => pick((id + 1) % courses.length)}>
        Próximo curso <ChevronRight />
      </button>
    </>
  )
}
// Cada projeto aproxima o jogador de um especialista e de uma área de estudo.
const contacts = [
  [3, 6],
  [0, 1],
  [6, 0],
  [3, 12],
  [2, 9],
  [3, 4],
  [6, 18],
  [5, 7],
  [5, 13],
  [4, 5],
  [1, 3],
  [0, 10],
] as const
function Employment({
  root,
  act,
  go,
  connect,
}: Context & { connect: (person: number, course: number) => void }) {
  const a = root.academy,
    n = a.jobs
  const task = n < jobCount ? assignment(n, root.player.seed) : null
  return (
    <>
      <div className="metrics">
        <div>
          Projetos
          <b>
            {n}/{jobCount}
          </b>
        </div>
        <div>
          Economia pessoal<strong>{money(a.earnings)}</strong>
        </div>
        <div>
          {root.site < 0 ? 'Capital pessoal' : 'Aporte inicial'}
          <b>{money(root.site < 0 ? root.personal : -root.book.balances.capital)}</b>
        </div>
      </div>
      {n > 0 && (
        <p className="positive">
          <Check /> {assignment(n - 1, root.player.seed).title} •{' '}
          {assignment(n - 1, root.player.seed).explanation} Você guardou{' '}
          {money(assignment(n - 1, root.player.seed).saving)}.
        </p>
      )}
      {root.site >= 0 ? (
        <p>
          A etapa de emprego termina com a abertura da empresa. Você continua evoluindo por experiência
          na rede e pelos estudos.
        </p>
      ) : task ? (
        <>
          <div className="row">
            <Portrait look={5} />
            <div>
              <h4>Mercado Aurora • Projeto {n + 1}</h4>
              <h3>{task.title}</h3>
            </div>
          </div>
          <p>
            Remuneração de {money(task.salary)} pelo projeto. Após despesas pessoais, você guarda 20% (
            {money(task.saving)}). Cada entrega libera o próximo cargo.
          </p>
          <Challenge
            key={n}
            item={task}
            complete={false}
            button="Entregar projeto"
            submit={(answer) => act({ type: 'work', id: n, answer })}
          />
        </>
      ) : (
        <h3>Trajetória concluída • CEO contratado</h3>
      )}
      {n > 0 && (
        <details>
          <summary>Contatos profissionais</summary>
          <small>
            {root.site < 0
              ? 'Veja os cursos indicados pela equipe.'
              : 'Consulte seus contatos sobre a loja atual.'}
          </small>
          {contacts.slice(0, n).map(([person, course], i) => (
            <button key={i} className="full between" onClick={() => connect(person, course)}>
              <Portrait look={person + 1} />
              <span>
                {specialists[person][0]}
                <small>
                  {assignment(i, root.player.seed).title} •{' '}
                  {root.site < 0 ? courses[course].title : specialists[person][2]}
                </small>
              </span>
              <ChevronRight />
            </button>
          ))}
        </details>
      )}
      <details>
        <summary>Trajetória profissional</summary>
        {Array.from({ length: jobCount }, (_, i) => {
          const j = assignment(i, root.player.seed)
          return (
            <div className="line" key={i}>
              {i < n ? <Check /> : i > n ? <LockKeyhole /> : <BriefcaseBusiness />}
              {j.title}
              <b>{money(j.salary)}</b>
            </div>
          )
        })}
      </details>
      {root.site < 0 && (
        <button className="full" onClick={() => go('Cidade')}>
          Escolher ponto comercial <ChevronRight />
        </button>
      )}
    </>
  )
}
function Trace({ root }: { root: Game }) {
  const shops = stores(root),
    shop = shops.find((u) => u.academy.sale),
    sale = shop?.academy.sale
  const r =
    sale?.delivery ??
    shops.find((s) => s.academy.delivery)?.academy.delivery ??
    shops.find((s) => s.cargo)?.cargo?.receipt
  if (!r)
    return (
      <p>
        Despache um lote da fábrica. Vou comparar a remessa com a cotação da Serra e acompanhar o
        lançamento na venda.
      </p>
    )
  const saving = r.alternative - r.cost - r.expense
  return (
    <div className="card">
      <h4>Da fábrica à venda • {r.qty} itens</h4>
      <small>
        {districts[r.from].name} → {districts[r.to].name} • {date(r.due)}
      </small>
      <div className="metrics">
        <div>
          Produção<b>{money(r.cost)}</b>
        </div>
        <div>
          Distribuição<b>{money(r.expense)}</b>
        </div>
        <div>
          Serra no despacho<b>{money(r.alternative)}</b>
        </div>
      </div>
      <p>
        {saving < 0 ? 'Custo extra' : 'Economia'} de {money(Math.abs(saving))} frente à compra local, sem
        aluguel ou manutenção.
      </p>
      {sale && shop ? (
        <p>
          Em {date(sale.hour)}, a venda de {sale.qty} × {catalog[sale.id].name} em{' '}
          {districts[shop.site].name} incluiu produção própria. A receita foi {money(sale.total)}. O
          estoque caiu {money(sale.cost)} e o CMV aumentou pelo mesmo valor ({shop.method}). A margem
          bruta dessa venda foi {money(sale.total - sale.cost)}.
        </p>
      ) : (
        <small>
          Acompanhe a primeira venda que inclua um item da fábrica. As unidades mais antigas saem antes.
        </small>
      )}
    </div>
  )
}
function ProductPicker({ id, select }: { id: number; select: (n: number) => void }) {
  return (
    <label>
      Produto
      <select value={id} onChange={(e) => select(+e.target.value)}>
        {catalog.map((p, i) => (
          <option key={i} value={i}>
            {p.name}
          </option>
        ))}
      </select>
    </label>
  )
}
function Mentors({ root, go, initial }: Context & { initial: number }) {
  const [i, choose] = useState(initial),
    [id, pick] = useState(0)
  const g = activeStore(root),
    [name, area, question, link] = specialists[i]
  if (g.site < 0)
    return (
      <>
        <p>
          Assim que você alugar um ponto, sete especialistas poderão analisar os dados da empresa. Antes
          disso, experimente os cursos ou um projeto remunerado.
        </p>
        <button onClick={() => go('Cidade')}>Explorar cidade</button>
      </>
    )
  return (
    <>
      <div className="experts">
        {specialists.map(([person, field], j) => (
          <button title={person} key={j} aria-pressed={i === j} onClick={() => choose(j)}>
            <Portrait look={j + 1} />
            {field}
          </button>
        ))}
      </div>
      <h4>
        {name} • {districts[g.site].name}
      </h4>
      <h3>{question}</h3>
      {[3, 4].includes(i) && <ProductPicker id={id} select={pick} />}
      <p>{coach(root, i, id, money)}</p>
      {i === 0 && <Trace root={root} />}
      <button className="full" onClick={() => go(link)}>
        Abrir {link}
        <ChevronRight />
      </button>
    </>
  )
}
function Skills({ root }: Context) {
  const [field, choose] = useState([0, 2, 4][root.player.profile])
  const [id, pick] = useState(0)
  const limits = [
    [1, 6, 1],
    [1, 100, 1],
    [0, 40, 1],
    [0, 10000, 500],
    [1, 7, 1],
    [1, 12, 1],
  ]
  const initial = [2, 37, 10, 2000, 3, 8]
  const [x, set] = useState(initial[field])
  const stats = skills(root),
    s = stats[field],
    tool = instruments[field]
  const [min, max, step] = limits[field]
  const result = projection(root, field, id, x)
  const show = (v: number | null, currency: boolean) =>
    v === null ? 'Indisponível' : currency ? money(v) : v.toLocaleString('pt-BR') + ' un.'
  return (
    <>
      <div className="skillGrid">
        {stats.map((stat, i) => (
          <button
            key={i}
            aria-pressed={i === field}
            onClick={() => {
              choose(i)
              set(initial[i])
            }}
          >
            {stat.name}
            <span>{stat.level}/2</span>
          </button>
        ))}
      </div>
      <div className="row skillPath">
        {[1, 2].map((k) => (
          <div key={k}>
            {s.level >= k ? <Check /> : <LockKeyhole />}
            {tool[3 + k]}
          </div>
        ))}
      </div>
      <small>
        Formação {s.base} • Prática {s.applied} • Cursos {s.learned} • Projetos e casos {s.projects}
      </small>
      <p>Ganhe um ponto por atividade inédita. Na empresa • {practiceTips[field]}.</p>
      <h4>{tool[0]}</h4>
      {!s.level || root.site < 0 ? (
        <p>
          Para usar o simulador, abra uma empresa e ganhe um ponto nesta área. O segundo ponto libera a
          análise completa.
        </p>
      ) : (
        <>
          {[1, 2, 4].includes(field) && <ProductPicker id={id} select={pick} />}
          <label>
            {tool[1]} • {x}
            <input
              type="range"
              min={min}
              max={max}
              step={step}
              value={x}
              onChange={(e) => set(+e.target.value)}
            />
          </label>
          <div className="line">
            {tool[2]}
            <strong>{show(result.a, result.currency[0])}</strong>
          </div>
          <div className="line">
            {tool[3]}
            <b>{s.level > 1 ? show(result.b, result.currency[1]) : 'Nível 2'}</b>
          </div>
          <small>
            {result.note} Os testes não alteram a loja de {districts[activeStore(root).site].name}.
          </small>
        </>
      )}
    </>
  )
}
export function Academy(props: Learn & { go?: (s: string) => void; start?: Tab; mentor?: number }) {
  const { root, act, go } = props,
    live = !!root && !!act && !!go
  const [tab, set] = useState<Tab>(props.start ?? (live ? 'Campanha' : 'Cenários'))
  const [courseId, recommend] = useState(0)
  const [mentor, consult] = useState(props.mentor ?? 0)
  const [caseId, choose] = useState(0)
  const [view, select] = useState(Math.min(root?.academy.chapters.length ?? 0, 7))
  const xp = root && experience(root),
    path = root && campaign(root),
    chapter = path?.[view]
  const count = root?.academy.chapters.length ?? 0
  function follow(label: string) {
    if (label.startsWith('Caso ')) {
      choose(+label.slice(5))
      set('Cenários')
    } else if (label === 'Mentoria') {
      consult(0)
      set('Mentoria')
    } else if (label === 'Empregos') set('Empregos')
    else go?.(label)
  }
  return (
    <div className="academy">
      <div className="campusHero">
        <Campus />
        <div>
          <h4>
            <GraduationCap /> Instituto Aurora
          </h4>
          <h3>{xp ? xp.title + ' • ' + xp.xp + ' XP' : 'Laboratório aberto'}</h3>
          {xp && <progress value={xp.next ? xp.xp % 300 : 300} max={300} />}
          <small>
            {xp
              ? xp.next
                ? 'Próximo nível em ' + (xp.next - xp.xp) + ' XP'
                : 'Nível máximo'
              : 'Prática livre • sem salvar progresso'}
          </small>
        </div>
      </div>
      <div className="row tabs">
        {tabs
          .filter(([t]) => live || t === 'Cursos' || t === 'Cenários')
          .map(([t, Icon]) => (
            <button key={t} aria-pressed={tab === t} onClick={() => set(t)}>
              <Icon />
              {t}
            </button>
          ))}
      </div>
      {tab === 'Cenários' && <Lab root={root} act={act} initial={caseId} />}
      {tab === 'Cursos' && <Courses initial={courseId} root={root} act={act} />}
      {live && tab === 'Empregos' && (
        <Employment
          root={root}
          act={act}
          go={go}
          connect={(person, course) => {
            if (root.site < 0) {
              recommend(course)
              set('Cursos')
            } else {
              consult(person)
              set('Mentoria')
            }
          }}
        />
      )}
      {live && tab === 'Mentoria' && <Mentors initial={mentor} root={root} act={act} go={go} />}
      {live && tab === 'Habilidades' && <Skills root={root} act={act} go={go} />}
      {live && tab === 'Campanha' && chapter && path && (
        <>
          <div className="between">
            <h3>Do Zero ao Primeiro Milhão</h3>
            <strong>
              {count}/{path.length}
            </strong>
          </div>
          <div className="chapters">
            {path.map((c, i) => (
              <button
                key={i}
                title={c.title}
                aria-label={'Capítulo ' + (i + 1) + ' • ' + c.title}
                disabled={i > count}
                aria-pressed={i === view}
                onClick={() => select(i)}
              >
                {i < count ? <Check /> : i > count ? <LockKeyhole /> : i + 1}
              </button>
            ))}
          </div>
          <h4>
            Capítulo {view + 1} • {chapter.title}
          </h4>
          <p>{chapter.story}</p>
          {view === 7 && (
            <>
              <progress value={Math.max(0, statement(networkBalance(root)).equity)} max={million} />
              <p>Patrimônio atual • {money(statement(networkBalance(root)).equity)}</p>
            </>
          )}
          {chapter.goals.map(([label, ok, link]) => (
            <button
              key={label}
              className="full between objective"
              disabled={ok || view < count || (root.site < 0 && view === 1 && link !== 'Cidade')}
              onClick={() => follow(link)}
            >
              {label}
              {ok || view < count ? <Check /> : <ChevronRight />}
            </button>
          ))}
          {view < count ? (
            <p>
              <Trophy /> Capítulo concluído • +100 XP
            </p>
          ) : (
            chapter.goals.every((g) => g[1]) && (
              <button
                className="full primary"
                onClick={() => {
                  if (act({ type: 'chapter', id: view })) select(Math.min(view + 1, 7))
                }}
              >
                Concluir capítulo • +100 XP
              </button>
            )
          )}
          {view === 0 && root.site < 0 && (
            <button className="full" onClick={() => set('Empregos')}>
              Ver oportunidades de trabalho
            </button>
          )}
          {view === 2 && root.months.length > 0 && <Closing root={root} />}
          {view === 5 && <Trace root={root} />}
          {count === path.length && (
            <h4>
              <Star /> Campanha concluída
            </h4>
          )}
        </>
      )}
    </div>
  )
}

function Closing({ root }: { root: Game }) {
  const index = root.months.length - 1
  const a = networkBalance(root, index),
    s = statement(a, networkBalance(root, index - 1))
  return (
    <div className="card">
      <h4>Último fechamento da rede</h4>
      <div className="metrics">
        <div>
          Resultado<b>{money(s.net)}</b>
        </div>
        <div>
          Variação de caixa<b>{money(s.change)}</b>
        </div>
        <div>
          Patrimônio<b>{money(s.equity)}</b>
        </div>
      </div>
      <small>
        Dos {money(s.assets)} em ativos, {money(s.liabilities)} são financiados por terceiros. Compras de
        produtos e equipamentos podem consumir caixa antes de virar despesa.
      </small>
    </div>
  )
}
