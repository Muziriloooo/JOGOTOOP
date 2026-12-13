import { useRef, useLayoutEffect, type ReactNode } from 'react'
import { X } from 'lucide-react'
export const money = (c: number) =>
  ((c || 0) / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: c % 100 ? 2 : 0,
  })
const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']
export const month = (m: number) => months[m % 12] + ' ' + (2026 + Math.floor(m / 12))
export const date = (h: number) =>
  1 + (Math.floor(h / 12) % 30) + ' ' + month(Math.floor(h / 360)) + ' • ' + (8 + (h % 12)) + ':00'
export function Panel({
  title,
  close,
  children,
  wide = false,
}: {
  title: string
  close: () => void
  children: ReactNode
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={(e) => e.preventDefault()}
      aria-label={title}
      className="veil"
      onMouseDown={(e) => {
        if (e.currentTarget === e.target) close()
      }}
    >
      <section className={wide ? 'panel wide' : 'panel'}>
        <header>
          <h2>{title}</h2>
          <button aria-label="Fechar" onClick={close}>
            <X />
          </button>
        </header>
        <div className="content">{children}</div>
      </section>
    </dialog>
  )
}
let ctx: AudioContext | undefined
export function tone(freq = 500) {
  try {
    ctx ??= new AudioContext()
    const t = ctx.currentTime,
      osc = ctx.createOscillator(),
      gain = ctx.createGain()
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0.05, t)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.15)
    osc.connect(gain).connect(ctx.destination)
    osc.start()
    osc.stop(t + 0.16)
  } catch {
    /* Som opcional */
  }
}
