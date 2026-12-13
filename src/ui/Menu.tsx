import { levels, rules } from '../systems/difficulty'
import { Academy } from './Academy'
import {
  GraduationCap,
  Play,
  FolderOpen,
  Settings,
  Users,
  ChevronRight,
  Volume2,
  VolumeX,
  Plus,
  Upload,
  Download,
} from 'lucide-react'
import { useState } from 'react'
import { profiles } from '../systems/economy'
import { create, type Game } from '../game/engine'
import { slots, restore, encode } from '../persistence/save'
import { Panel, money } from './common'
import { Portrait } from '../game/World'
export type Slots = Awaited<ReturnType<typeof slots>>
type Props = {
  list: Slots
  enter: (g: Game, id?: string) => void
  modal: string
  set: (m: string) => void
  sound: boolean
  toggle: () => void
  error: (s: string) => void
}
export function Menu({ list, enter, modal, set, sound, toggle, error }: Props) {
  const [look, change] = useState(0)
  const [seed] = useState(() => Math.floor(Math.random() * 1000000))
  const [level, choose] = useState<(typeof levels)[number]>('Normal')
  const [progress, report] = useState<number | null>(null)
  async function load(candidates: Slots) {
    report(0)
    for (const slot of candidates) {
      try {
        return enter(await restore(slot.current, report), slot.id)
      } catch {
        try {
          const restored = await restore(slot.previous, report)
          enter(restored)
          error('Cópia anterior recuperada em uma nova carreira.')
          return
        } catch {
          continue
        }
      }
    }
    report(null)
    error('Não foi possível recuperar o salvamento.')
  }
  if (progress !== null)
    return (
      <main className="cover">
        <section className="card loading" role="status">
          <h3>Restaurando carreira</h3>
          <p>Conferindo o histórico e reconstruindo a empresa…</p>
          <progress aria-label="Histórico processado" value={progress} max={100} />
          <strong>{progress}%</strong>
        </section>
      </main>
    )
  const options = [
    ...(list.length ? [{ icon: Play, label: 'Continuar', click: () => load(list) }] : []),
    { icon: list.length ? Plus : Play, label: 'Nova carreira', click: () => set('Nova carreira') },
    { icon: FolderOpen, label: 'Carregar jogo', click: () => set('Carregar jogo') },
    { icon: GraduationCap, label: 'Academia empresarial', click: () => set('Academia empresarial') },
    { icon: Settings, label: 'Configurações', click: () => set('Configurações') },
    { icon: Users, label: 'Créditos', click: () => set('Créditos') },
  ]
  return (
    <main className="cover">
      <div className="menu">
        <div className="brand" role="img" aria-label="Business Empire — From Zero to Billionaire">
          <svg viewBox="0 0 440 301" aria-hidden="true">
            <defs>
              <linearGradient id="gold" x2="0" y2="1">
                <stop stopColor="#fff2a8" />
                <stop offset=".4" stopColor="#ffd258" />
                <stop offset="1" stopColor="#f6a313" />
              </linearGradient>
              <linearGradient id="white" x2="0" y2="1">
                <stop stopColor="#fff" />
                <stop offset="1" stopColor="#dae7f5" />
              </linearGradient>
            </defs>
            <g fill="url(#gold)">
              <path d="M180 62h-69l-12 -3h81zm80 0h69l12 -3h-81zM174 53h-34l-13 -2h47zm92 0h34l13 -2h-47z" />
              <path d="M188 45l17 -7v24h-17zm23-10 17-11v38h-17zm23-15 17-14v56h-17z" />
            </g>
            <g fontFamily="Barlow" fontWeight="900" textAnchor="middle" x="220" letterSpacing="-2">
              <text
                x="220"
                y="158"
                fontSize="116"
                textLength="425"
                lengthAdjust="spacingAndGlyphs"
                fill="url(#white)"
              >
                BUSINESS
              </text>
              <text
                x="220"
                y="260"
                fontSize="139"
                textLength="425"
                lengthAdjust="spacingAndGlyphs"
                fill="url(#gold)"
              >
                EMPIRE
              </text>
            </g>
            <path stroke="#f5be4d" strokeWidth="2" d="M13 287h35m344 0h35" />
            <text
              x="222"
              y="294"
              textAnchor="middle"
              fontFamily="Barlow"
              fontWeight="700"
              fontSize="19"
              letterSpacing="3.3"
              fill="#fff"
            >
              FROM ZERO TO BILLIONAIRE
            </text>
          </svg>
        </div>
        <nav className="choices">
          {options.map(({ label, icon: Icon, click }, i) => (
            <button key={label} onClick={click}>
              <Icon fill={!i ? 'currentColor' : 'none'} />
              {label}
              <ChevronRight />
            </button>
          ))}
        </nav>
      </div>
      <small className="version">v0.9.0</small>
      <button className="speaker" aria-label={sound ? 'Desativar som' : 'Ativar som'} onClick={toggle}>
        {sound ? <Volume2 /> : <VolumeX />}
      </button>
      {modal === 'Academia empresarial' && (
        <Panel title={modal} wide close={() => set('')}>
          <Academy />
        </Panel>
      )}
      {modal === 'Nova carreira' && (
        <Panel title="Nova carreira" close={() => set('')}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const data = new FormData(e.currentTarget)
              const name = String(data.get('name')).trim()
              if (!name) return error('Informe seu nome.')
              enter(
                create({
                  name,
                  age: Number(data.get('age')),
                  look,
                  difficulty: level,
                  seed: Number(data.get('seed')),
                  profile: Number(data.get('profile')),
                }),
              )
            }}
          >
            <h4>São Paulo, Brasil • Janeiro de 2026</h4>
            <div className="row avatars">
              {[0, 1, 2, 3].map((i) => (
                <button
                  key={i}
                  type="button"
                  className={look === i ? 'active' : ''}
                  aria-pressed={look === i}
                  aria-label={'Aparência ' + (i + 1)}
                  onClick={() => change(i)}
                >
                  <Portrait look={i} />
                </button>
              ))}
            </div>
            <div className="row">
              <label className="grow">
                Nome
                <input name="name" autoFocus required maxLength={32} placeholder="Seu nome" />
              </label>
              <label>
                Idade
                <input type="number" min="18" max="90" defaultValue={18} name="age" required />
              </label>
            </div>
            <label>
              Formação inicial
              <select name="profile">
                {profiles.map((p, i) => (
                  <option key={p} value={i}>
                    {p} • {['−10% aluguel', '+8% demanda', '−4% compras'][i]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Dificuldade
              <select value={level} onChange={(e) => choose(levels[e.target.selectedIndex])}>
                {levels.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
            <small>
              Aluguel base a {Math.round(rules[level].rent * 100)}% • concorrência{' '}
              {['moderada', 'equilibrada', 'forte', 'intensa'][levels.indexOf(level)]} • patrimônio de{' '}
              {money(rules[level].equity)} para crédito de expansão. Nível fixo nesta carreira.
            </small>
            <details>
              <summary>Semente do cenário</summary>
              <input type="number" min={0} max={999999} defaultValue={seed} name="seed" required />
            </details>
            <p className="between">
              Capital pessoal <strong>{money(rules[level].capital)}</strong>
            </p>
            <button className="primary full">
              Explorar cidade <ChevronRight />
            </button>
          </form>
        </Panel>
      )}
      {modal === 'Carregar jogo' && (
        <Panel title={modal} close={() => set('')}>
          {!list.length && (
            <p>Nenhuma carreira salva neste navegador. Comece uma nova ou importe um arquivo.</p>
          )}
          {list.map((s) => (
            <button key={s.id} className="full between" onClick={() => load([s])}>
              {s.current?.player?.name ?? 'Recuperar carreira'}
              <small>{new Date(s.current?.date).toLocaleString('pt-BR')}</small>
              <ChevronRight />
            </button>
          ))}
          <label className="file">
            <Upload />
            Importar carreira
            <input
              type="file"
              accept=".json"
              onChange={async (e) => {
                const file = e.target.files?.[0]
                if (!file) return
                try {
                  report(0)
                  enter(await restore(JSON.parse(await file.text()), report))
                } catch {
                  report(null)
                  error('Arquivo inválido ou incompatível.')
                }
                e.target.value = ''
              }}
            />
          </label>
        </Panel>
      )}
      {modal === 'Créditos' && (
        <Panel title={modal} close={() => set('')}>
          <h3>Business Empire</h3>
          <p>From Zero to Billionaire • JOGOTOOP</p>
          <p>
            Design e programação com Codex. Cenários originais gerados com OpenAI. Personagens, móveis e
            efeitos sonoros e trilha instrumental originais sintetizados no navegador.
          </p>
          <p>
            Fontes Barlow e Manrope • SIL OFL
            <br />
            Ícones Lucide • ISC
          </p>
        </Panel>
      )}
    </main>
  )
}
export function Export({ game }: { game: Game }) {
  return (
    <button
      onClick={() => {
        const a = document.createElement('a')
        a.download = 'empire-' + game.player.name + '.json'
        a.href = URL.createObjectURL(
          new Blob([JSON.stringify(encode(game))], { type: 'application/json' }),
        )
        a.click()
        setTimeout(() => URL.revokeObjectURL(a.href), 5000)
      }}
    >
      <Download />
      Exportar
    </button>
  )
}
