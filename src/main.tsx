import { createRoot } from 'react-dom/client'
import { useState, useEffect, useCallback, useRef } from 'react'
import '@fontsource/barlow/latin-900.css'
import '@fontsource/barlow/latin-700.css'
import '@fontsource/manrope/latin-500.css'
import '@fontsource/manrope/latin-700.css'
import '@fontsource/manrope/latin-800.css'
import './style.css'
import { Menu, type Slots } from './ui/Menu'
import { Career } from './ui/Career'
import { Panel, tone } from './ui/common'
import { slots, save } from './persistence/save'
import type { Game } from './game/engine'

const defaults = { sound: true, tips: true, contrast: false, reduce: false }
const labels = {
  sound: 'Efeitos sonoros',
  tips: 'Assistência educacional',
  contrast: 'Alto contraste',
  reduce: 'Reduzir animações',
}
function App() {
  const [session, play] = useState<{ g: Game; id: string }>()
  const [modal, set] = useState('')
  const [list, update] = useState<Slots>([])
  const [prefs, settings] = useState<typeof defaults>(() => {
    try {
      return { ...defaults, ...JSON.parse(localStorage.getItem('preferences') || '{}') }
    } catch {
      return defaults
    }
  })
  const [toast, notify] = useState('')
  const status = useRef<HTMLDivElement>(null)
  const failure = useCallback(
    () => notify('Não foi possível salvar localmente. Exporte a carreira pelo menu.'),
    [],
  )
  useEffect(() => {
    if (!session)
      slots()
        .then(update)
        .catch(() => notify('Armazenamento local indisponível. Use a exportação.'))
  }, [session])
  useEffect(() => {
    if (toast) {
      status.current?.showPopover?.()
      const timer = setTimeout(() => notify(''), 3600)
      return () => clearTimeout(timer)
    }
  }, [toast])
  function enter(
    g: Game,
    id: string = crypto.randomUUID?.() ?? crypto.getRandomValues(new Uint32Array(4)).join('-'),
  ) {
    set('')
    play({ g, id })
    if (!list.some((s) => s.id === id)) save(id, g).catch(failure)
  }
  function toggle(k: keyof typeof prefs) {
    const next = { ...prefs, [k]: !prefs[k] }
    settings(next)
    if (k === 'sound' && next.sound) tone()
    try {
      localStorage.setItem('preferences', JSON.stringify(next))
    } catch {
      notify('Preferências válidas apenas nesta sessão.')
    }
  }
  useEffect(() => {
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') set((m) => (m ? '' : session ? 'Menu' : ''))
    }
    document.addEventListener('keydown', escape)
    return () => document.removeEventListener('keydown', escape)
  }, [session])
  const props = { modal, set, sound: prefs.sound }
  return (
    <div
      className={(prefs.contrast ? 'contrast ' : '') + (prefs.reduce ? 'reduce' : '')}
      onClickCapture={(e) => {
        if (prefs.sound && (e.target as Element).closest('button')) tone(420)
      }}
    >
      {session ? (
        <Career
          {...session}
          {...props}
          notify={notify}
          tips={prefs.tips}
          reduce={prefs.reduce}
          leave={() => {
            play(undefined)
            set('')
          }}
          failure={failure}
        />
      ) : (
        <Menu {...props} error={notify} list={list} enter={enter} toggle={() => toggle('sound')} />
      )}
      {modal === 'Configurações' && (
        <Panel title={modal} close={() => set('')}>
          {(Object.keys(labels) as (keyof typeof prefs)[]).map((k) => (
            <label className="line" key={k}>
              {labels[k]}
              <input type="checkbox" checked={prefs[k]} onChange={() => toggle(k)} />
            </label>
          ))}
          <p>
            Espaço pausa ou retoma o relógio. Esc fecha janelas ou abre o menu. Use as setas ou WASD para
            andar. Na loja, clique na prateleira para comprar e no caixa para consultar as finanças. Com
            zoom, arraste o cenário.
          </p>
        </Panel>
      )}
      {toast && (
        <div popover="manual" ref={status} className="toast" role="status" onClick={() => notify('')}>
          {toast}
        </div>
      )}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
