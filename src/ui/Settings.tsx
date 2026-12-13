import { useState } from 'react'
import { SlidersHorizontal, Volume2, Keyboard } from 'lucide-react'
import { channels, mix, cue, unlock } from './audio'

const defaults = {
  ...mix,
  tips: true,
  contrast: false,
  reduce: false,
  low: false,
  text: 100,
  autopause: true,
  shortcuts: true,
}
export type Preferences = typeof defaults
export function readSettings() {
  const prefs = { ...defaults, reduce: window.matchMedia('(prefers-reduced-motion: reduce)').matches }
  try {
    const saved = JSON.parse(localStorage.getItem('preferences') || '{}')
    for (const k of Object.keys(prefs) as (keyof Preferences)[]) {
      const n = saved?.[k]
      if (typeof prefs[k] === 'boolean' && typeof n === 'boolean') Object.assign(prefs, { [k]: n })
      if (
        typeof prefs[k] === 'number' &&
        Number.isInteger(n) &&
        (k === 'text' ? [100, 110, 120].includes(n) : n >= 0 && n <= 100)
      )
        Object.assign(prefs, { [k]: n })
    }
  } catch {
    /* Preferências padrão em armazenamento indisponível */
  }
  return prefs
}
export function Settings({
  prefs,
  change,
}: {
  prefs: Preferences
  change: (patch: Partial<Preferences>) => void
}) {
  const [tab, choose] = useState(0)
  function toggle(
    k: 'contrast' | 'tips' | 'sound' | 'low' | 'reduce' | 'shortcuts' | 'autopause',
    label: string,
  ) {
    return (
      <label className="line">
        {label}
        <input type="checkbox" checked={prefs[k]} onChange={() => change({ [k]: !prefs[k] })} />
      </label>
    )
  }
  const labels = { volume: 'Volume geral', ...channels }
  return (
    <div className="preferences">
      <div className="tabs row">
        {['Tela', 'Áudio', 'Controles'].map((name, i) => {
          const Icon = [SlidersHorizontal, Volume2, Keyboard][i]
          return (
            <button
              key={name}
              className={tab === i ? 'active' : ''}
              aria-pressed={tab === i}
              onClick={() => choose(i)}
            >
              <Icon />
              {name}
            </button>
          )
        })}
      </div>
      {tab === 0 && (
        <>
          <label>
            Tamanho do texto
            <select value={prefs.text} onChange={(e) => change({ text: +e.target.value })}>
              {[100, 110, 120].map((n) => (
                <option key={n} value={n}>
                  {n}%
                </option>
              ))}
            </select>
          </label>
          {toggle('contrast', 'Alto contraste')}
          {toggle('reduce', 'Reduzir animações')}
          {toggle('low', 'Modo econômico • até 20 quadros/s')}
          {toggle('tips', 'Assistência educacional')}
          <small>
            O cenário se adapta à janela. Use os botões de zoom para aproximar ou centralizar. A
            dificuldade é escolhida ao criar a carreira.
          </small>
        </>
      )}
      {tab === 1 && (
        <>
          {toggle('sound', 'Ativar som')}
          {(Object.keys(labels) as (keyof typeof labels)[]).map((k) => (
            <label key={k} className="audio-level">
              {labels[k]}
              <input
                type="range"
                aria-label={labels[k]}
                min="0"
                max="100"
                value={prefs[k]}
                onChange={(e) => change({ [k]: +e.target.value })}
              />
              <b>{prefs[k]}%</b>
            </label>
          ))}
          <small>Use zero para silenciar cada categoria. A música muda ao entrar na carreira.</small>
          <button
            className="full"
            disabled={!prefs.sound || !prefs.volume}
            onClick={() => {
              unlock()
              cue('notice')
            }}
          >
            Testar aviso
          </button>
        </>
      )}
      {tab === 2 && (
        <>
          {toggle('autopause', 'Pausar ao sair da aba')}
          {toggle('shortcuts', 'Atalhos de gestão')}
          {[
            ['Espaço', 'Pausar ou retomar'],
            ['Esc', 'Voltar ou cancelar construção'],
            ['Setas ou WASD', 'Andar'],
            ['Tab / Enter', 'Navegar e selecionar'],
            ['Setas na planta', 'Escolher espaço'],
            ['E / F / G', 'Estoque, Finanças, Gestão'],
            ['T / C', 'Tempo, Construção'],
            ['1 / 2 / 3 / 4', 'Velocidade 1×, 2×, 5× e 10×'],
          ].map(([key, label]) => (
            <div key={key} className="line">
              <strong>{key}</strong>
              <span>{label}</span>
            </div>
          ))}
          <small>
            Os atalhos de letras e números da gestão só funcionam fora das janelas. O relógio fica
            pausado durante a construção.
          </small>
        </>
      )}
    </div>
  )
}
