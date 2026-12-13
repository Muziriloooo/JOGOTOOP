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
import { Panel } from './ui/common'
import { slots, save } from './persistence/save'
import type { Game } from './game/engine'

import { readSettings, Settings, type Preferences } from './ui/Settings'
import { configure, unlock, cue, ambience } from './ui/audio'
function App() {
  const [session, play] = useState<{ g: Game; id: string }>()
  const [modal, set] = useState('')
  const [list, update] = useState<Slots>([])
  const [prefs, settings] = useState(readSettings)
  useEffect(() => {
    configure(prefs)
    document.documentElement.style.fontSize = (15 * prefs.text) / 100 + 'px'
  }, [prefs])
  useEffect(() => {
    if (!session) ambience('menu')
  }, [session])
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
      cue('notice')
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
  function change(patch: Partial<Preferences>) {
    const next = { ...prefs, ...patch }
    settings(next)
    configure(next)
    if (next.sound && next.volume) {
      unlock()
      if (patch.sound) cue('click')
    }
    try {
      localStorage.setItem('preferences', JSON.stringify(next))
    } catch {
      notify('Preferências válidas apenas nesta sessão.')
    }
  }
  useEffect(() => {
    function escape(e: KeyboardEvent) {
      if (!e.defaultPrevented && !e.repeat && e.key === 'Escape')
        set((m) => (m ? '' : session ? 'Menu' : ''))
    }
    document.addEventListener('keydown', escape)
    return () => document.removeEventListener('keydown', escape)
  }, [session])
  const props = { modal, set, sound: prefs.sound }
  return (
    <div
      className={(prefs.contrast ? 'contrast ' : '') + (prefs.reduce ? 'reduce' : '')}
      onKeyDownCapture={unlock}
      onClickCapture={(e) => {
        unlock()
        if ((e.target as Element).closest('button')) cue('click')
      }}
    >
      {session ? (
        <Career
          {...session}
          {...props}
          notify={notify}
          tips={prefs.tips}
          low={prefs.low}
          shortcuts={prefs.shortcuts}
          autopause={prefs.autopause}
          reduce={prefs.reduce}
          leave={() => {
            play(undefined)
            set('')
          }}
          failure={failure}
        />
      ) : (
        <Menu
          {...props}
          error={notify}
          list={list}
          enter={enter}
          toggle={() => change({ sound: !prefs.sound })}
        />
      )}
      {modal === 'Configurações' && (
        <Panel title={modal} close={() => set('')}>
          <Settings prefs={prefs} change={change} />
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
