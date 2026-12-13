import { useEffect, useRef } from 'react'
import { person } from './World'
import { type Plant, serviceInfo, volume } from '../systems/industry'
import { catalog } from '../systems/economy'

export function FactoryFloor({
  plant: f,
  hour,
  reduce,
}: {
  plant: Plant | null
  hour: number
  reduce: boolean
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current!.getContext('2d')!
    const broken = f && serviceInfo(f, false).broken
    const live = f?.job && !broken && hour >= f.machine.ready
    const ink = '#142639',
      steel = '#4d7283',
      gold = '#ffbe49',
      cream = '#fff1b4',
      teal = '#10b294'
    const r = (x: number, y: number, w: number, h: number, color: string) => {
      c.fillStyle = color
      c.fillRect(Math.round(x), Math.round(y), w, h)
    }
    function box(x: number, y: number) {
      r(x, y, 16, 14, ink)
      r(x + 1, y + 1, 14, 12, '#b96536')
      r(x + 1, y + 1, 12, 10, '#e99e51')
      r(x + 1, y + 1, 13, 2, '#ffcf81')
      r(x + 6, y + 1, 3, 6, cream)
      r(x + 2, y + 8, 4, 2, '#805342')
    }
    function worker(x: number, y: number, look: number, step: number) {
      person(c, x, y, look, step, 1.5)
      r(x - 8, y - 33, 17, 6, '#c66d1c')
      r(x - 6, y - 35, 13, 5, gold)
      r(x - 10, y - 30, 21, 3, gold)
      r(x - 4, y - 35, 3, 5, cream)
    }
    let frame = 0,
      previous = 0
    function draw(now: number) {
      if (now && now - previous < 50) {
        frame = requestAnimationFrame(draw)
        return
      }
      previous = now
      const t = live && !reduce ? now / 1000 : 0
      r(0, 0, 480, 112, '#44617a')
      for (let x = -10; x < 480; x += 80) {
        r(x, 0, 6, 72, ink)
        r(x + 1, 0, 2, 72, steel)
        r(x + 14, 7, 58, 38, ink)
        r(x + 16, 9, 54, 33, '#70c3cf')
        r(x + 16, 20, 54, 22, '#f6ce8d')
        for (let j = 0; j < 6; j++) r(x + 16 + j * 9, 42, 9, -(8 + ((x + j * 17) % 15)), '#74929c')
        for (let j = 1; j < 5; j++) r(x + 14 + j * 11, 9, 2, 34, '#2f5267')
        r(x + 14, 24, 58, 2, '#2f5267')
        r(x + 12, 44, 62, 3, steel)
      }
      r(0, 47, 480, 23, '#284257')
      for (const y of [49, 55]) {
        r(0, y, 480, 4, ink)
        r(0, y, 480, 2, '#89aebb')
      }
      r(0, 70, 480, 42, '#829798')
      for (let x = 0; x < 480; x += 40) r(x, 70, 1, 42, '#708789')
      for (const y of [82, 96, 110]) r(0, y, 480, 1, '#6a8189')
      r(0, 102, 480, 3, gold)
      for (let x = 0; x < 480; x += 12) r(x, 102, 5, 3, ink)
      for (const x of [10, 397]) {
        r(x, 20, 73, 68, ink)
        for (let y = 23; y < 87; y += 21) {
          r(x + 3, y, 67, 16, '#263e4e')
          r(x, y + 16, 73, 3, '#e58736')
        }
        const n = f ? Math.ceil(((x === 10 ? volume(f.raw) : volume(f.goods)) * 12) / f.capacity) : 8
        for (let i = 0; i < n; i++) box(x + 4 + (i % 4) * 16, 67 - Math.floor(i / 4) * 21)
      }
      r(99, 83, 280, 7, '#26334657')
      for (const x of [108, 205, 269, 361]) r(x, 70, 6, 17, ink)
      r(97, 62, 285, 15, ink)
      r(98, 64, 283, 10, steel)
      for (let i = 0; i < 28; i++) r(100 + i * 10 + (Math.floor(t * 25) % 10), 65, 5, 6, '#94bfc7')
      r(97, 74, 285, 2, gold)
      if (live || !f) {
        for (let i = 0; i < 3; i++) {
          const x = 101 + ((Math.floor(t * 24) + i * 36) % 108)
          r(x, 48, 14, 14, ink)
          r(x + 1, 49, 12, 12, '#ffe3a5')
          r(x + 2, 52, 10, 6, catalog[f?.job?.id ?? 0].color)
          box(x + 159, 48)
        }
      }
      for (const x of f?.model === 1 ? [176, 237] : [206]) {
        r(x, 13, 57, 70, ink)
        r(x + 3, 16, 51, 64, '#106866')
        r(x + 3, 16, 48, 48, teal)
        r(x + 1, 11, 55, 6, ink)
        r(x + 2, 12, 53, 3, '#74e8bf')
        r(x + 7, 23, 32, 33, ink)
        r(x + 9, 25, 28, 29, steel)
        r(x + 11, 27, 24, 25, '#163546')
        for (let i = 0; i < 4; i++) {
          const angle = t * 3 + (i * Math.PI) / 2
          r(x + 21 + Math.cos(angle) * 7, 37 + Math.sin(angle) * 7, 5, 5, cream)
        }
        r(x + 42, 23, 6, 8, broken ? '#ff5951' : live ? '#bfff81' : gold)
        for (let j = 0; j < 4; j++) r(x + 42, 37 + j * 4, 6, 2, ink)
        r(x + 7, 60, 42, 2, cream)
        r(x + 10, 68, 36, 7, ink)
      }
      if (live || !f) {
        worker(147, 94, 1, 0)
        worker(329 + Math.sin(t * 2) * 21, 94, 3, t ? Math.sin(t * 8) : 0)
      }
      if (live && !reduce) frame = requestAnimationFrame(draw)
    }
    draw(0)
    return () => cancelAnimationFrame(frame)
  }, [f, hour, reduce, f?.job, f?.model, f?.machine.ready, f && volume(f.goods), f && volume(f.raw)])
  return (
    <canvas
      ref={ref}
      className="floor"
      width={480}
      height={112}
      role="img"
      aria-label="Linha de produção entre o estoque de insumos e o centro de distribuição"
    />
  )
}
