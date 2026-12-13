import { ambience, cue } from './audio'
import { seasonalDemand } from '../systems/difficulty'
import { International } from './International'
import { Strategy } from './Strategy'
import { Globe2, ChartSpline } from 'lucide-react'
import { Exchange } from './Exchange'
import { ChartCandlestick } from 'lucide-react'
import { Academy } from './Academy'
import { specialists } from '../systems/advisors'
import { campaign, experience } from '../systems/academy'
import { Industry } from './Industry'
import { nextIndustrial, serviceInfo } from '../systems/industry'
import { useState, useEffect, useReducer, useRef } from 'react'
import {
  GraduationCap,
  BriefcaseBusiness,
  Factory,
  Map,
  Building2,
  Handshake,
  Megaphone,
  Store,
  Truck,
  Landmark,
  Hammer,
  Boxes,
  Users,
  ChartNoAxesCombined,
  Trophy,
  CalendarClock,
  Play,
  Pause,
  Menu,
  Save,
  Settings,
  DoorOpen,
  ChevronRight,
  Star,
  MapPin,
  Check,
  Clock3,
  Newspaper,
  Flag,
  ShoppingBag,
  Wallet,
} from 'lucide-react'
import { World, Portrait } from '../game/World'
import { run, rent, space, stock, furniture, type Game, type Action } from '../game/engine'
import { districts, catalog, profiles } from '../systems/economy'
import { staff, payroll } from '../systems/employees'
import { Network, Team } from './Network'
import { Marketing, Negotiation } from './Commercial'
import { activeStore, stores } from '../systems/network'
import { running, contracted } from '../systems/commercial'
import { eventAt, pct, localMarket } from '../systems/events'
import { milestones } from '../systems/progression'
import { guide } from '../systems/education'
import { statement } from '../systems/accounting'
import { save } from '../persistence/save'
import { Reports } from './Reports'
import { Export } from './Menu'
import { Credit } from './Credit'
import { reserved, nextArrival, forecast } from '../systems/logistics'
import { eligible } from '../systems/credit'
import { Trade, Deliveries } from './Trade'
import { Panel, money, date, month } from './common'
type Props = {
  g: Game
  id: string
  modal: string
  set: (s: string) => void
  low: boolean
  shortcuts: boolean
  autopause: boolean
  reduce: boolean
  tips: boolean
  notify: (s: string) => void
  leave: () => void
  failure: () => void
}
type Tool = keyof typeof furniture | 'Mover' | ''
const tools: Tool[] = ['Caixa', 'Prateleira', 'Mover']
export function Career({
  g: root,
  id,
  modal,
  set,
  low,
  shortcuts,
  autopause,
  tips,
  reduce,
  notify,
  leave,
  failure,
}: Props) {
  const g = activeStore(root),
    shops = stores(root),
    local = localMarket(g)
  const [, refresh] = useReducer((n) => n + 1, 0)
  const [reserve, keep] = useState(0)
  const [site, select] = useState(0)
  const [city, visit] = useState(g.site < 0)
  const [build, tool] = useState<Tool>('')
  const [from, pick] = useState(-1)
  const [speed, rate] = useState(1)
  const [paused, pause] = useState(true)
  const insolvent =
    !root.personal &&
    !root.plant &&
    !root.strategy.app.due &&
    !root.strategy.done[1] &&
    !root.world.incoming &&
    !root.world.outgoing &&
    !root.world.offices.some((o) => o.opened >= 0) &&
    !root.group.name &&
    !root.book.balances.deposit &&
    !root.book.balances.portfolio &&
    shops.every(
      (u) =>
        u.creditMonth !== null &&
        u.book.balances.cash === 0 &&
        !stock(u) &&
        !u.shipments.length &&
        !u.cargo &&
        !contracted(u)?.deferred,
    )
  const suspended = paused || !!modal || !!build
  const [expanded, expand] = useState(false)
  const district = districts[site],
    a = g.book.balances,
    ev = eventAt(g.hour)
  const empty = shops.find((u) => u !== g && u.open && !stock(u))
  const [expert, chooseExpert] = useState(0)
  const context: Record<string, number> = {
    Finanças: 0,
    Jornal: 1,
    Crédito: 2,
    Estoque: 3,
    Marketing: 4,
    Equipe: 5,
    Rede: 6,
    Fábrica: 0,
  }
  const growth = experience(root)
  const chapter = campaign(root)[root.academy.chapters.length]
  const goals = milestones(root),
    [task, tip] = guide(g)
  const arrival = nextArrival(g)
  const risk = g.products.findIndex((_, id) => (forecast(g, id)?.shortage ?? 0) > 0)
  const close = () => set('')
  function act(input: Action) {
    try {
      run(root, input)
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Operação inválida')
      return false
    }
    refresh()
    if (input.type === 'place' || input.type === 'move' || input.type === 'stage') cue('build')
    if (input.type === 'produce') cue('machine')
    if (input.type === 'bake') cue('sale')
    if (input.type === 'contribute') notify('Aporte recebido • ' + money(input.amount))
    if (input.type === 'price') notify('Preço atualizado.')
    if (input.type === 'hire') notify(staff[input.id].name + ' entrou na equipe!')
    if (input.type === 'order' || (input.type === 'mix' && input.remote))
      notify('Pedido confirmado • ' + reserved(g) + ' unidades em trânsito.')
    if (input.type === 'contract') notify('Contrato assinado. Confira o desconto em Estoque.')
    if (input.type === 'transfer' || input.type === 'ship') notify('Transferência concluída.')
    if (input.type === 'relocate')
      notify(staff[input.id].name + ' agora trabalha em ' + districts[input.site].name + '.')
    if (input.type === 'borrow' || input.type === 'finance')
      notify('Crédito recebido. Confira os próximos vencimentos.')
    if (input.type === 'buy' || (input.type === 'mix' && !input.remote))
      notify('Mercadorias recebidas • ' + stock(g) + ' unidades na loja')
    save(id, root).catch(failure)
    return true
  }
  function advance(hours: number) {
    const n = Math.min(hours, 360 - (g.hour % 360))
    const stocked = shops.filter((u) => u.open && stock(u))
    const previousLot = root.plant?.last,
      previousCargo = g.cargo
    const before = stock(g),
      received = g.received,
      delayed = g.delayedUnits,
      sold = g.units
    if (!act({ type: 'advance', hours: n })) {
      pause(true)
      return
    }
    if ((previousCargo && !g.cargo) || g.received > received) cue('arrival')
    else if (root.plant?.last !== previousLot) cue('machine')
    else if (sold < g.units) cue('sale')
    if (g.hour % 360 === 0) cue('notice')
    if (previousCargo && !g.cargo && modal !== 'Fábrica') notify('Entrega da fábrica recebida.')
    else if (modal !== 'Fábrica' && root.plant?.last !== previousLot)
      notify('Lote concluído. Abra Fábrica para despachar.')
    else if (g.received > received)
      notify('Entrega recebida • ' + (g.received - received) + ' unidades.')
    else if (g.delayedUnits > delayed) notify('A cooperativa atrasou um dia. Confira Entregas.')
    if (g.hour % 360 === 0) {
      pause(true)
      set('Fechamento mensal')
    } else if (modal === 'Fábrica' || modal === 'Exterior' || modal === 'Gestão') {
      pause(true)
    } else if (stocked.some((u) => u !== g && !stock(u))) {
      pause(true)
      set('Rede')
    } else if (before && !stock(g)) {
      pause(true)
      notify('Estoque esgotado! Compre mais para continuar vendendo.')
    }
  }
  useEffect(() => {
    ambience(
      modal === 'Fábrica' && root.plant?.job
        ? 'factory'
        : modal
          ? 'office'
          : city
            ? 'city'
            : g.open
              ? 'shop'
              : 'office',
    )
  }, [city, modal, g.open, root.plant?.job])
  useEffect(() => {
    if (!autopause) return
    const hidden = () => {
      if (document.hidden) pause(true)
    }
    document.addEventListener('visibilitychange', hidden)
    return () => document.removeEventListener('visibilitychange', hidden)
  }, [autopause])
  const step = useRef(advance)
  step.current = advance
  useEffect(() => {
    if (suspended || g.site < 0) return
    const timer = setInterval(() => step.current(1), 2000 / speed)
    return () => clearInterval(timer)
  }, [suspended, speed, g.site])
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (
        e.defaultPrevented ||
        e.repeat ||
        modal ||
        g.site < 0 ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        e.shiftKey
      )
        return
      if (build) {
        if (e.key === 'Escape') {
          e.preventDefault()
          tool('')
          pick(-1)
        }
        return
      }
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement ||
        e.target instanceof HTMLTextAreaElement
      )
        return
      if (shortcuts) {
        const key = e.key.toLowerCase()
        const panels: Record<string, string> = {
          e: 'Estoque',
          f: 'Finanças',
          g: 'Gestão',
          t: 'Tempo',
          c: 'Construção',
        }
        if (Object.hasOwn(panels, key)) {
          e.preventDefault()
          set(panels[key])
          return
        }
        if (/^[1-4]$/.test(key)) {
          e.preventDefault()
          rate([1, 2, 5, 10][Number(key) - 1])
          pause(false)
          return
        }
      }
      if (
        e.code === 'Space' &&
        !modal &&
        g.site >= 0 &&
        !build &&
        !(e.target instanceof HTMLButtonElement)
      ) {
        e.preventDefault()
        pause((v) => !v)
      }
    }
    window.addEventListener('keydown', keys, true)
    return () => window.removeEventListener('keydown', keys, true)
  }, [modal, build, g.site, shortcuts, set])
  function inspect(i: number) {
    if (shops.some((u) => u.site === i)) {
      if (i !== g.site && !act({ type: 'visit', site: i })) return
      pause(true)
      close()
      visit(false)
      tool('')
      return
    }
    select(i)
    set('Ponto comercial')
  }
  function place(i: number) {
    if (!build) return
    if (build === 'Mover') {
      if (from === -1) {
        if (!g.furniture.find((f) => f.cell === i)) return notify('Selecione um móvel.')
        pick(i)
        return
      }
      if (!act({ type: 'move', from, cell: i })) return
    } else if (!act({ type: 'place', kind: build, cell: i })) return
    pick(-1)
    tool('')
  }
  function open() {
    if (!act({ type: 'toggle' })) return
    pause(!g.open)
    if (g.open) {
      visit(false)
      tool('')
    }
  }
  function go(label: string) {
    if (label === 'Próxima entrega') {
      pause(true)
      close()
      advance(nextArrival(g) - g.hour)
      return
    }
    if (label === 'Abrir loja') return open()
    if (label === 'Cidade' || label === 'Loja') {
      close()
      visit(label === 'Cidade')
      tool('')
      return
    }
    if (label === 'Construção') visit(false)
    set(label)
  }
  async function manual(exit = false) {
    try {
      await save(id, root)
      if (exit) leave()
      else notify('Carreira salva.')
    } catch {
      failure()
    }
  }
  const actions = [
    { name: city ? 'Loja' : 'Cidade', icon: city ? Store : Map },
    { name: 'Rede', icon: Building2 },
    { name: 'Construção', icon: Hammer },
    { name: 'Estoque', icon: Boxes },
    { name: 'Entregas', icon: Truck },
    { name: 'Fábrica', icon: Factory },
    { name: 'Equipe', icon: Users },
    { name: 'Marketing', icon: Megaphone },
    { name: 'Negociar', icon: Handshake },
    { name: 'Crédito', icon: Landmark },
    { name: 'Finanças', icon: ChartNoAxesCombined },
    { name: 'Mercado', icon: ChartCandlestick },
    { name: 'Exterior', icon: Globe2 },
    { name: 'Gestão', icon: ChartSpline },
    { name: 'Jornal', icon: Newspaper },
    { name: 'Conquistas', icon: Trophy },
    { name: 'Academia', icon: GraduationCap },
  ]
  const ticker = statement(a, g.months.at(-1))
  return (
    <main
      className="game"
      onClick={(e) => {
        if (e.detail > 0) (e.target as Element).closest('button')?.blur()
      }}
    >
      <header className="hud">
        <button aria-label="Menu" onClick={() => set('Menu')}>
          <Menu />
        </button>
        <div className="identity">
          <Portrait look={g.player.look} />
          <div>
            <b>{g.player.name}</b>
            <small>
              {g.site < 0
                ? 'Pessoal • ' + money(root.personal)
                : growth.title + ' • ' + growth.xp + ' XP'}
            </small>
          </div>
        </div>
        {g.site >= 0 && (
          <>
            <div>
              <small>{g.expanded ? districts[g.site].name : 'Caixa da empresa'}</small>
              <strong>{money(a.cash)}</strong>
            </div>
            <div>
              <small>Patrimônio líquido</small>
              {money(ticker.equity)}
            </div>
            <span>
              <Star />
              {Math.round(g.rep)}
            </span>
            <span>
              <Users />
              {g.workers.length}
            </span>
          </>
        )}
        <span className="clock">
          <Clock3 />
          {date(g.hour)}
        </span>
        <button aria-label="Salvar" onClick={() => manual()}>
          <Save />
        </button>
      </header>
      <div className="playfield">
        {g.site >= 0 && (
          <nav className={'rail ' + (expanded ? 'expanded' : '')}>
            {actions.map(({ name, icon: Icon }) => (
              <button key={name} onClick={() => go(name)}>
                <Icon />
                {name}
              </button>
            ))}
            <button aria-label="Alternar menu" onClick={() => expand(!expanded)}>
              <ChevronRight />
            </button>
          </nav>
        )}
        <World
          root={root}
          academy={() => go('Academia')}
          factory={() => go('Fábrica')}
          interact={set}
          key={String(city) + g.site}
          owned={shops.map((u) => u.site)}
          g={g}
          city={city}
          build={build}
          select={inspect}
          place={place}
          low={low}
          paused={suspended}
          speed={speed}
          modal={modal}
          reduce={reduce}
        />
        <aside>
          {g.site < 0 ? (
            <>
              <h4>
                <MapPin />
                São Paulo • Brasil
              </h4>
              <h2>Sua primeira loja</h2>
              <button className="full" onClick={() => set('Empregos')}>
                <BriefcaseBusiness />
                {root.academy.jobs ? 'Trajetória profissional' : 'Primeiro emprego'}
              </button>
              <button className="full" onClick={() => set('Academia')}>
                <GraduationCap />
                Academia
              </button>
              <small>O emprego é opcional. Você pode investir {money(root.personal)} agora.</small>
              <p>Escolha um ponto comercial. Compare o aluguel com o movimento de cada bairro.</p>
              {districts.map((d, i) => (
                <button key={i} className="full between district" onClick={() => inspect(i)}>
                  <div>
                    {d.name}
                    <small>{money(rent(g, i))} / mês</small>
                  </div>
                  <ChevronRight />
                </button>
              ))}
              <p>
                Ande pela cidade com as setas ou clique nas calçadas. Selecione uma placa para visitar.
              </p>
            </>
          ) : (
            <>
              <h4>
                <MapPin />
                {districts[g.site].name}
              </h4>
              <h2>{g.name}</h2>
              {city && <p>Selecione uma placa no mapa para visitar sua loja ou montar uma filial.</p>}
              {g.expanded && (
                <button className="full" onClick={() => go('Rede')}>
                  <Building2 />
                  {g.isBranch ? 'Filial' : 'Matriz'} • {shops.length} lojas
                </button>
              )}
              {empty && (
                <button className="full risk" onClick={() => go('Rede')}>
                  Sem estoque • {districts[empty.site].name}
                </button>
              )}
              {running(g) && (
                <button className="full" onClick={() => go('Marketing')}>
                  <Megaphone />
                  Campanha • {running(g)!.end - g.hour}h
                </button>
              )}
              {contracted(g) && (
                <button className="full" onClick={() => go('Negociar')}>
                  <Handshake />
                  Serra • {g.contract!.volume}/{g.contract!.minimum} un.
                </button>
              )}
              <button className={'full ' + (g.open ? 'active' : 'primary')} onClick={open}>
                <Store />
                {g.open ? 'Fechar loja' : 'Abrir loja'}
              </button>
              <button className="full between" onClick={() => go('Estoque')}>
                <Boxes />
                Estoque{' '}
                <b>
                  {stock(g)} / {space(g)}
                </b>
              </button>
              {root.plant && (
                <button className="full" onClick={() => go('Fábrica')}>
                  <Factory />
                  {serviceInfo(root.plant, false).broken
                    ? 'Linha parada • Revisar'
                    : root.plant.job
                      ? 'Produção • ' + root.plant.job.elapsed + '/' + root.plant.job.hours + 'h'
                      : 'Centro de distribuição'}
                </button>
              )}
              {reserved(g) > 0 && (
                <button className="full" onClick={() => go('Entregas')}>
                  <Truck />
                  {reserved(g)} em trânsito • {arrival - g.hour}h até a próxima
                </button>
              )}
              {g.open && risk >= 0 && (
                <button className="full risk" onClick={() => go('Estoque')}>
                  Risco de falta • {catalog[risk].name}
                </button>
              )}
              {insolvent && (
                <button className="full risk" onClick={() => go('Fim da operação')}>
                  Sem capital para operar
                </button>
              )}
              {!g.isBranch && root.personal > 0 && a.cash < 200000 && (
                <button className="full" onClick={() => go('Crédito')}>
                  <Wallet />
                  Usar reserva pessoal
                </button>
              )}
              {eligible(g) && (
                <button className="full risk" onClick={() => go('Crédito')}>
                  Avaliar capital de giro
                </button>
              )}
              {a.due < 0 && (
                <p className="negative">
                  Em aberto • {money(-a.due)}. As próximas vendas pagam essa dívida.
                </p>
              )}
              <div className="line">
                Vendas no mês <strong>{money(ticker.revenue)}</strong>
              </div>
              <div className="line">
                Itens vendidos <b>{g.units}</b>
              </div>
              <div className="line">
                Demanda perdida <b>{g.missed}</b>
              </div>
              {tips && (
                <div className="advice">
                  <h4>
                    <Flag />
                    Próximo passo
                  </h4>
                  <p>{tip}</p>
                  <button className="full between" onClick={() => go(task)}>
                    {task}
                    <ChevronRight />
                  </button>
                </div>
              )}
              {tips && chapter && (
                <button className="full between questLink" onClick={() => set('Academia')}>
                  <GraduationCap />
                  <div>
                    {chapter.title}
                    <small>
                      {chapter.goals.every((v) => v[1])
                        ? 'Concluir capítulo • +100 XP'
                        : 'Capítulo ' +
                          (root.academy.chapters.length + 1) +
                          ' • ' +
                          chapter.goals.filter((v) => v[1]).length +
                          '/' +
                          chapter.goals.length +
                          ' objetivos'}
                    </small>
                  </div>
                  <ChevronRight />
                </button>
              )}
              <button className="news" onClick={() => set('Jornal')}>
                <Newspaper />
                {ev[0]}
                {g.expanded && ' • ' + local[0] + ' ' + pct(local[1])}
              </button>
              <h4>
                <ShoppingBag />
                Última hora
              </h4>
              {g.last.length ? (
                g.last.map((s) => (
                  <div key={s.id} className="line">
                    {s.qty} × {catalog[s.id].name}
                    <strong>+{money(s.total)}</strong>
                  </div>
                ))
              ) : (
                <p>Nenhuma venda nesta hora.</p>
              )}
            </>
          )}
        </aside>
      </div>
      <footer>
        {g.site < 0 ? (
          <>
            <Map /> Escolha um dos três bairros no mapa
          </>
        ) : build ? (
          <>
            <Hammer />
            {build === 'Mover'
              ? from < 0
                ? 'Escolha o móvel'
                : 'Escolha o destino'
              : 'Posicione no salão • ' + build}
            <button onClick={() => tool('')}>Cancelar</button>
          </>
        ) : (
          <>
            <button
              aria-label={paused ? 'Retomar' : 'Pausar'}
              className="primary"
              onClick={() => pause(!paused)}
            >
              {paused ? <Play /> : <Pause />}
            </button>
            <b>{suspended ? 'Pausado' : 'Em curso'}</b>
            {[1, 2, 5, 10].map((n) => (
              <button
                key={n}
                aria-pressed={n === speed}
                className={n === speed ? 'active' : ''}
                onClick={() => {
                  rate(n)
                  pause(false)
                }}
              >
                {n}×
              </button>
            ))}
            <button onClick={() => set('Tempo')}>
              <CalendarClock />
              Avançar
            </button>
            <span>{g.open ? 'Loja aberta' : 'Loja fechada'}</span>
          </>
        )}
      </footer>
      {modal && modal !== 'Configurações' && (
        <Panel
          key={modal}
          title={modal === 'Empregos' || modal === 'Mentoria' ? 'Academia' : modal}
          close={close}
          wide={[
            'Exterior',
            'Gestão',
            'Mercado',
            'Academia',
            'Empregos',
            'Mentoria',
            'Fábrica',
            'Rede',
            'Marketing',
            'Negociar',
            'Equipe',
            'Consolidado',
            'Crédito',
            'Estoque',
            'Finanças',
            'Fechamento mensal',
          ].includes(modal)}
        >
          {tips && context[modal] !== undefined && (
            <button
              className="mentorLink"
              onClick={() => {
                chooseExpert(context[modal])
                set('Mentoria')
              }}
            >
              <GraduationCap />
              {specialists[context[modal]][0]} • {specialists[context[modal]][2]}
              <ChevronRight />
            </button>
          )}
          {modal === 'Mentoria' && (
            <Academy root={root} act={act} go={go} start="Mentoria" mentor={expert} />
          )}
          {(modal === 'Academia' || modal === 'Empregos') && (
            <Academy
              root={root}
              act={act}
              go={go}
              start={modal === 'Empregos' ? 'Empregos' : 'Campanha'}
            />
          )}
          {modal === 'Gestão' && <Strategy root={root} act={act} advance={advance} go={go} />}
          {modal === 'Exterior' && <International g={root} act={act} go={go} advance={advance} />}
          {modal === 'Mercado' && <Exchange root={root} act={act} go={go} />}
          {modal === 'Ponto comercial' && (
            <>
              <h3>{district.name}</h3>
              <p>{district.desc}</p>
              <div className="line">
                Fluxo relativo <b>{Math.round(district.traffic * 100)}%</b>
              </div>
              <div className="line">
                Aluguel mensal <b>{money(rent(g, site))}</b>
              </div>
              {g.site < 0 ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    const data = new FormData(e.currentTarget)
                    const name = String(data.get('name')).trim()
                    if (!name) return notify('Dê um nome à loja.')
                    if (
                      act({
                        type: 'lease',
                        site,
                        name,
                        reserve: reserve * 100,
                        method: data.get('method') as Game['method'],
                      })
                    ) {
                      visit(false)
                      set('Construção')
                    }
                  }}
                >
                  <label>
                    Nome da loja
                    <input name="name" required maxLength={32} defaultValue="Empório Paulista" />
                  </label>
                  <label>
                    Custeio do estoque
                    <select name="method">
                      <option>PEPS</option>
                      <option>Média móvel</option>
                    </select>
                  </label>
                  {tips && (
                    <p>
                      PEPS baixa primeiro o custo dos lotes antigos. A média móvel dilui o custo entre os
                      itens disponíveis. A política vale para toda a carreira.
                    </p>
                  )}
                  <label>
                    Reserva pessoal para investir • {money(reserve * 100)}
                    <input
                      type="range"
                      min="0"
                      max="10000"
                      step="100"
                      value={reserve}
                      onChange={(e) => keep(+e.target.value)}
                    />
                  </label>
                  <p>
                    A empresa receberá {money(root.personal - reserve * 100)}. A reserva fica na carteira
                    pessoal. O aluguel vence no fim de cada mês.
                  </p>
                  <button className="primary full">
                    Alugar e abrir empresa <ChevronRight />
                  </button>
                </form>
              ) : !g.months.length ? (
                <p>Conclua o primeiro mês para abrir uma filial.</p>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    const amount = Math.round(Number(new FormData(e.currentTarget).get('amount')) * 100)
                    if (act({ type: 'expand', site, amount })) {
                      visit(false)
                      tool('')
                      pause(true)
                      set('Construção')
                    }
                  }}
                >
                  <p>
                    Transfira o capital inicial de {districts[g.site].name}. Você tem {money(a.cash)}. A
                    filial precisa de móveis, estoque e um atendente. O aluguel do mês será integral.
                  </p>
                  <label>
                    Capital da filial (R$)
                    <input
                      type="number"
                      name="amount"
                      min={4000}
                      max={Math.min(1000000, a.cash / 100)}
                      step=".01"
                      required
                      defaultValue={Math.min(6000, a.cash / 100)}
                    />
                  </label>
                  <small>Repasse mínimo de R$ 4.000. O patrimônio da rede permanece igual.</small>
                  <button className="full primary" disabled={a.cash < 400000}>
                    Abrir filial
                  </button>
                </form>
              )}
            </>
          )}
          {modal === 'Construção' && (
            <>
              <p>
                Instale um caixa e ao menos uma prateleira. Escolha um móvel e clique no piso para
                posicioná-lo.
              </p>
              {tools.map(
                (k) =>
                  k && (
                    <button
                      key={k}
                      className="full between"
                      disabled={
                        k === 'Caixa'
                          ? g.furniture.some((f) => f.kind === k)
                          : k === 'Mover' && !g.furniture.length
                      }
                      onClick={() => {
                        pick(-1)
                        tool(k)
                        close()
                      }}
                    >
                      {k}
                      {k === 'Mover' ? ' móveis' : k === 'Prateleira' ? ' • 300 un.' : ''}
                      <strong>{k === 'Mover' ? 'Grátis' : money(furniture[k])}</strong>
                    </button>
                  ),
              )}
              {tips && <small>Móveis são ativos. A depreciação distribui o custo por 24 meses.</small>}
              <p>Caixa disponível • {money(a.cash)}</p>
            </>
          )}
          {modal === 'Fábrica' && (
            <Industry
              root={root}
              act={act}
              reduce={reduce}
              step={() => {
                pause(true)
                advance(nextIndustrial(root) - root.hour)
              }}
            />
          )}
          {modal === 'Estoque' && <Trade g={g} act={act} tips={tips} />}
          {modal === 'Entregas' && <Deliveries g={g} go={go} />}
          {modal === 'Crédito' && <Credit g={g} act={act} />}
          {modal === 'Equipe' && <Team root={root} act={act} />}
          {modal === 'Rede' && <Network root={root} act={act} go={go} inspect={inspect} />}
          {modal === 'Marketing' && <Marketing g={g} act={act} />}
          {modal === 'Negociar' && <Negotiation g={g} act={act} />}
          {modal === 'Tempo' && (
            <>
              {root.expanded &&
                shops.map((u) => (
                  <div key={u.site} className="line">
                    {districts[u.site].name} • {u.open ? 'Aberta' : 'Fechada'} <b>{stock(u)} un.</b>
                  </div>
                ))}
              <p>
                {date(g.hour)} • {g.open ? 'Loja aberta' : 'Loja fechada'}
              </p>
              <p>
                O tempo avança em todas as unidades e para no fim do mês. Sem estoque, você perde vendas
                e reputação. As despesas vencem mesmo se a loja estiver fechada.
              </p>
              {[
                ...(Number.isFinite(arrival) ? [['Próxima entrega', arrival - g.hour]] : []),
                ['Um dia', 12],
                ['Uma semana', 84],
                ['Fechar mês', 360],
              ].map(([name, n]) => (
                <button
                  className="full between"
                  key={name}
                  onClick={() => {
                    close()
                    pause(true)
                    advance(+n)
                  }}
                >
                  {name}
                  <ChevronRight />
                </button>
              ))}
            </>
          )}
          {modal === 'Fechamento mensal' && (
            <p>
              Novo mês • {ev[0]} • Demanda {pct(seasonalDemand(g))} • Custos {pct(ev[2])}
            </p>
          )}
          {['Finanças', 'Consolidado', 'Fechamento mensal'].includes(modal) && (
            <Reports
              root={root}
              consolidated={
                modal === 'Consolidado' ||
                (modal === 'Fechamento mensal' &&
                  (root.expanded || !!root.group.name || root.world.offices.some((o) => o.opened >= 0)))
              }
              g={g}
              tips={tips}
              closed={modal === 'Fechamento mensal'}
            />
          )}
          {modal === 'Jornal' && (
            <>
              <h4>{month(g.months.length)}</h4>
              <h2>{ev[0]}</h2>
              <p>
                Impacto na procura • {pct(seasonalDemand(g))}
                <br />
                Impacto no atacado • {pct(ev[2])}
              </p>
              {g.expanded &&
                shops.map((u) => (
                  <div key={u.site} className="line">
                    {districts[u.site].name} • {localMarket(u)[0]}
                    <b>{pct(localMarket(u)[1])}</b>
                  </div>
                ))}
              <h3>Mercado Sol</h3>
              <p>
                O concorrente revê preços a cada manhã.{' '}
                {Math.floor(g.hour / 84) % 4 === 2 ? 'Semana de descontos de 10%.' : ''}
              </p>
              {g.products.map((p, i) => (
                <div key={i} className="line">
                  {catalog[i].name}
                  <b>{money(p.rival)}</b>
                </div>
              ))}
            </>
          )}
          {modal === 'Conquistas' && (
            <>
              <p>
                Minha empresa • {goals.filter((x) => x[1]).length} / {goals.length}
              </p>
              {goals.map(([label, yes]) => (
                <div key={label} className="line">
                  {label}
                  {yes ? (
                    <strong>
                      <Check />
                      Concluído
                    </strong>
                  ) : (
                    'Pendente'
                  )}
                </div>
              ))}
            </>
          )}
          {modal === 'Fim da operação' && (
            <>
              <h3>{g.name}</h3>
              <p>
                Seu caixa e seu estoque acabaram. Não há entregas pendentes e você já usou o crédito
                disponível.
              </p>
              <div className="line">
                Meses encerrados <b>{g.months.length}</b>
              </div>
              <div className="line">
                Resultado acumulado <b>{money(ticker.retained)}</b>
              </div>
              <div className="line">
                Dívidas <b>{money(ticker.liabilities)}</b>
              </div>
              <p>
                Na próxima tentativa, reserve pelo menos {money(rent(g) + payroll(g.workers))} para
                aluguel e folha, além do dinheiro da reposição. Você pode consultar os relatórios ou
                salvar este histórico e iniciar outra carreira pelo menu.
              </p>
              <button className="full" onClick={() => go('Finanças')}>
                Revisar finanças
              </button>
              <button className="primary full" onClick={() => manual(true)}>
                Salvar e voltar ao início
              </button>
            </>
          )}
          {modal === 'Menu' && (
            <>
              <h4>
                <Wallet />
                {g.player.name} • {g.player.age + Math.floor(g.months.length / 12)} anos
              </h4>
              <p>
                {profiles[g.player.profile]} • {root.player.difficulty ?? 'Normal'} • Semente{' '}
                {root.player.seed}
              </p>
              <p>Salvamento automático local a cada ação.</p>
              <div className="row">
                <button onClick={() => manual()}>
                  <Save />
                  Salvar
                </button>
                <Export game={root} />
              </div>
              <button className="full" onClick={() => set('Configurações')}>
                <Settings />
                Configurações
              </button>
              <button className="full" onClick={() => manual(true)}>
                <DoorOpen />
                Salvar e voltar ao início
              </button>
            </>
          )}
        </Panel>
      )}
    </main>
  )
}
