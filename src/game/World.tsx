import { useEffect, useRef, useState } from 'react'
import { GraduationCap, Factory, Store, Plus, Minus, LocateFixed } from 'lucide-react'
import { running } from '../systems/commercial'
import { catalog, districts } from '../systems/economy'
import { fixture, point, delivery } from './fixtures'
import { type Game, stock } from './engine'
import { money } from '../ui/common'
type C = CanvasRenderingContext2D
function rect(c: C, x: number, y: number, w: number, h: number, color: string) {
  c.fillStyle = color
  c.fillRect(Math.round(x), Math.round(y), w, h)
}
const shirts = ['#fdfcf0', '#0cba99', '#ffb62f', '#629fed', '#f16b5c', '#9b77d4']
export function person(c: C, x: number, y: number, look: number, step = 0, scale = 2) {
  const skin = ['#edaa72', '#9f5b40', '#ffcc99', '#c67a4c'][look % 4],
    hair = ['#432923', '#291d2b', '#a35027', '#271f35'][look % 4]
  c.save()
  c.translate(Math.round(x), Math.round(y))
  c.scale(scale, scale)
  const r = (a: number, b: number, w: number, h: number, color: string) => rect(c, a, b, w, h, color)
  const navy = '#18233a',
    shirt = shirts[look % 6]
  r(-6, -1, 13, 2, '#361f254d')
  for (const d of [-1, 1]) {
    const lift = step * d > 0 ? 1 : 0
    r(d * 2 - 1, -6 - lift, 3, 5, navy)
    r(d * 2 - 1, -5 - lift, 2, 3, '#364565')
    r(d * 2 - 1, -2 - lift, 4, 2, '#322137')
    r(d * 5, -11 + lift, 2, 5, navy)
    r(d * 5, -11 + lift, 2, 3, shirt)
    r(d * 5, -8 + lift, 2, 2, skin)
  }
  if (step) c.translate(0, -1)
  r(-4, -12, 9, 7, navy)
  r(-3, -12, 7, 6, shirt)
  r(-3, -7, 7, 1, '#19294555')
  r(0, -11, 1, 4, look === 0 ? '#b44339' : navy)
  r(-5, -20, 11, 9, navy)
  r(-4, -21, 9, 2, navy)
  if (look % 2) r(-6, -18, 13, 9, hair)
  r(-4, -18, 9, 7, skin)
  r(-3, -11, 7, 1, skin)
  r(-5, -19, 11, 3, hair)
  r(-3, -20, 7, 2, hair)
  r(-5, -16, 2, 2, hair)
  r(4, -17, 2, 3, hair)
  r(-3, -19, 5, 1, '#ffffff33')
  r(-2, -15, 1, 2, navy)
  r(2, -15, 1, 2, navy)
  r(0, -12, 2, 1, '#933f35')
  c.restore()
}
export function Portrait({ look }: { look: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current!.getContext('2d')!
    c.clearRect(0, 0, 40, 48)
    person(c, 20, 45, look)
  }, [look])
  return <canvas ref={ref} width={40} height={48} />
}
function car(c: C, x: number, y: number, color: string) {
  rect(c, x - 15, y - 6, 32, 15, '#152235')
  rect(c, x - 17, y - 5, 36, 11, color)
  rect(c, x - 9, y - 9, 21, 14, '#243047')
  rect(c, x - 7, y - 8, 17, 11, '#86c5e3')
  rect(c, x - 5, y - 9, 12, 12, color)
  rect(c, x + 15, y - 4, 3, 3, '#fff9a1')
  rect(c, x + 15, y + 2, 3, 3, '#fff9a1')
  for (const offset of [-11, 9]) rect(c, x + offset, y + 5, 6, 4, '#17202c')
}
type Props = {
  root: Game
  academy: () => void
  factory: () => void
  interact: (kind: 'Finanças' | 'Estoque') => void
  reduce: boolean
  low: boolean
  g: Game
  owned: number[]
  city: boolean
  build: string
  select: (id: number) => void
  place: (i: number) => void
  paused: boolean
  speed: number
  modal: string
}
export function World({
  root,
  academy,
  factory,
  owned,
  interact,
  reduce,
  low,
  g,
  city,
  build,
  select,
  place,
  paused,
  speed,
  modal,
}: Props) {
  const ref = useRef<HTMLCanvasElement>(null),
    frame = useRef<HTMLDivElement>(null)
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const drag = useRef<number[]>([])
  const dest = useRef({ x: 360, y: city ? 209 : 340 }),
    actor = useRef({ ...dest.current })
  const latest = useRef({ paused, speed, modal, build, low })
  latest.current = { paused, speed, modal, build, low }
  const wake = useRef(() => {})
  useEffect(() => {
    wake.current()
  })
  useEffect(() => {
    if (build) frame.current?.querySelector<HTMLButtonElement>('.cell')?.focus({ preventScroll: true })
  }, [build])
  useEffect(() => {
    let animation = 0,
      last = performance.now(),
      clock = 0,
      phase = 0,
      tick = g.hour
    let lastDelivery = g.lastDelivery,
      unloading = 1
    const keys = new Set<string>()
    let furniture = g.furniture.map((f) => f.cell).join(','),
      placed = -1,
      settle = 1
    let units = stock(g),
      restock = 0,
      received = 0
    const schedule = () => {
      if (!animation && !document.hidden) animation = requestAnimationFrame(draw)
    }
    wake.current = schedule
    const clear = () => {
      keys.clear()
      schedule()
    }
    window.addEventListener('blur', clear)
    document.addEventListener('visibilitychange', clear)
    const walk = (v: number, to: number, dt: number) =>
      v + Math.sign(to - v) * Math.min(dt * 0.13, Math.abs(v - to))
    function marker(c: C, x: number, y: number) {
      c.fillStyle = '#ffda45'
      c.beginPath()
      c.moveTo(x - 6, y - 44)
      c.lineTo(x + 6, y - 44)
      c.lineTo(x, y - 37)
      c.fill()
    }
    const down = (e: KeyboardEvent) => {
      if (
        e.defaultPrevented ||
        latest.current.modal ||
        latest.current.build ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey
      )
        return
      const key = e.key.toLowerCase()
      if (!['a', 's', 'd', 'w', 'arrowup', 'arrowdown', 'arrowright', 'arrowleft'].includes(key)) return
      e.preventDefault()
      keys.add(key)
      schedule()
    }
    const up = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase())
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    function draw(t: number) {
      animation = 0
      if (latest.current.modal || document.hidden) {
        keys.clear()
        return
      }
      if (t - last < (latest.current.low ? 49 : 15)) {
        schedule()
        return
      }
      const dt = Math.min(65, t - last)
      last = t
      if (!reduce && !latest.current.modal) clock += dt
      const c = ref.current!.getContext('2d')!
      c.clearRect(0, 0, 720, 480)
      if (tick !== g.hour) {
        phase = 0
        tick = g.hour
      }
      if (!latest.current.paused) phase = Math.min(1, phase + (dt * latest.current.speed) / 2000)
      const evening = Math.max(0, ((g.hour % 12) + (reduce ? 0 : phase) - 8) / 4)
      if (city) {
        if (evening) {
          c.fillStyle = 'rgba(27,28,85,' + evening * 0.38 + ')'
          c.fillRect(0, 0, 720, 480)
        }
        for (let i = 0; i < 4; i++) {
          const x = ((clock * 0.035 + 210 * i) % 850) - 60
          c.save()
          c.translate(i % 2 ? 720 - x : x, i % 2 ? 227 : 244)
          if (i % 2) c.scale(-1, 1)
          if (evening > 0) {
            const beam = c.createLinearGradient(17, 0, 74, 0)
            beam.addColorStop(0, 'rgba(255,249,157,' + evening * 0.85 + ')')
            beam.addColorStop(1, 'rgba(255,249,157,0)')
            c.fillStyle = beam
            c.beginPath()
            c.moveTo(16, -5)
            c.lineTo(72, -11)
            c.lineTo(72, 12)
            c.lineTo(16, 5)
            c.fill()
          }
          car(c, 0, 0, ['#eaac22', '#db4737', '#3c84ba', '#dddedd'][i])
          c.restore()
        }
        for (const u of [root, ...root.branches]) {
          const trip = u.cargo
          if (!trip) continue
          const start = districts[trip.from].x * 7.2,
            end = districts[u.site].x * 7.2
          const p = (g.hour - trip.start + (reduce ? 0 : phase)) / (trip.due - trip.start)
          const x = start + (end - start) * p + (start === end ? Math.sin(p * Math.PI) * 72 : 0)
          c.save()
          c.translate(Math.round(x), start > end ? 223 : 245)
          c.scale(start > end ? -1 : 1, 1)
          rect(c, -21, -14, 43, 19, '#17263c')
          rect(c, -20, -13, 27, 15, trip.own ? '#3dd4a4' : '#ffb836')
          rect(c, -19, -12, 25, 3, '#fcf3bb')
          rect(c, 9, -11, 9, 8, '#9de5f0')
          rect(c, 9, -2, 13, 5, '#ef6835')
          for (const n of [-13, 13]) {
            rect(c, n - 4, 1, 8, 7, '#1c2034')
            rect(c, n - 2, 3, 4, 3, '#9fb4cf')
          }
          c.restore()
        }
        for (let i = 0; i < 10; i++)
          person(
            c,
            (i % 2 ? 720 : 0) + (i % 2 ? -1 : 1) * ((i * 97 + clock * 0.014) % 720),
            i % 2 ? 212 : 265,
            i,
            Math.sin(clock / 140 + i),
            1,
          )
        const a = actor.current,
          d = dest.current
        if (!latest.current.modal) {
          const dx =
            Number(keys.has('d') || keys.has('arrowright')) -
            Number(keys.has('a') || keys.has('arrowleft'))
          if (dx) d.x = Math.min(706, Math.max(14, a.x + dx * 12))
          const dy =
            Number(keys.has('s') || keys.has('arrowdown')) - Number(keys.has('w') || keys.has('arrowup'))
          if (dy) d.y = dy > 0 ? 268 : 209
        }
        const prev = a.x + a.y

        if (a.y !== d.y) {
          const crossing = a.x < 360 ? 204 : 515
          if (a.x !== crossing) a.x = walk(a.x, crossing, dt)
          else a.y = walk(a.y, d.y, dt)
        } else a.x = walk(a.x, d.x, dt)
        person(c, a.x, a.y, g.player.look, prev === a.x + a.y ? 0 : Math.sin(clock / 100), 1.5)
        marker(c, a.x, a.y)
      } else {
        const ad = running(g)
        if (ad || g.expanded) {
          const text = ad
            ? catalog[ad.id].name + ' • ' + money(g.products[ad.id].price)
            : (g.isBranch ? 'Filial' : 'Matriz') + ' • ' + districts[g.site].name
          const trim = ad ? '#ffd471' : '#75eac4'
          c.save()
          c.font = 'bold 13px Manrope'
          c.textAlign = 'center'
          const w = Math.ceil(c.measureText(text).width / 2) + 14
          for (const x of [368 - w, 352 + w]) rect(c, x, 8, 3, 56, '#714429')
          rect(c, 357 - w, 51, 2 * w + 6, 31, '#673c28')
          rect(c, 359 - w, 53, 2 * w + 2, 27, trim)
          rect(c, 361 - w, 55, 2 * w - 2, 23, '#102e39')
          c.fillStyle = trim
          c.fillText(text, 360, 71)
          c.restore()
        }
        const cashier = g.furniture.find((f) => f.kind === 'Caixa')
        const shelves = g.furniture.filter((f) => f.kind === 'Prateleira')
        const target = cashier ? point(cashier.cell) : { x: 360, y: 248 }
        const people = g.workers.map((id) => id + 1)
        const layout = g.furniture.map((f) => f.cell).join(',')
        if (layout !== furniture) {
          const old = furniture ? furniture.split(',').map(Number) : []
          placed = g.furniture.find((f) => !old.includes(f.cell))?.cell ?? -1
          furniture = layout
          settle = reduce ? 1 : 0
        }
        const onHand = stock(g)
        if (units < onHand) {
          received = onHand - units
          restock = reduce ? 0 : 1
        }
        units = onHand
        const draws = g.furniture.map((f) => ({
          y: point(f.cell).y,
          fn: () => {
            if (f.cell !== placed || settle >= 1) return fixture(c, f, g)
            c.save()
            const lift =
              -28 * (1 - settle) ** 3 - Math.max(0, Math.sin((settle - 0.38) * Math.PI * 2)) * 5
            c.translate(0, Math.round(lift))
            fixture(c, f, g)
            c.restore()
          },
        }))
        settle = Math.min(1, settle + dt / 380)
        const a = actor.current,
          d = dest.current
        const prev = a.x + a.y
        if (!latest.current.modal) {
          const dx =
            Number(keys.has('d') || keys.has('arrowright')) -
            Number(keys.has('a') || keys.has('arrowleft'))
          if (dx) d.x = Math.min(665, Math.max(55, a.x + dx * 12))
          const dy =
            Number(keys.has('s') || keys.has('arrowdown')) - Number(keys.has('w') || keys.has('arrowup'))
          if (dy && a.y === d.y) d.y = Math.max(184, Math.min(340, d.y + dy * 78))
          // Os corredores passam em frente às três fileiras de móveis.
          if (a.y !== d.y) {
            const aisle = 144 + Math.max(0, Math.min(4, Math.round((a.x - 144) / 108))) * 108
            if (a.x !== aisle) a.x = walk(a.x, aisle, dt)
            else a.y = walk(a.y, d.y, dt)
          } else a.x = walk(a.x, d.x, dt)
        }
        draws.push({
          y: a.y,
          fn: () => {
            person(c, a.x, a.y, g.player.look, prev === a.x + a.y ? 0 : Math.sin(clock / 100))
            marker(c, a.x, a.y - 8)
          },
        })
        people.forEach((look, i) => {
          const x = cashier ? target.x + 16 - i * 30 : 360 - i * 43,
            y = cashier ? target.y - 32 : 260
          draws.push({ y, fn: () => person(c, x, y, look, Math.sin(clock / 420) > 0.94 ? 1 : 0) })
        })
        if (g.open && shelves.length && stock(g) + g.last.length > 0) {
          g.last.forEach((sale, i) => {
            const s = point(shelves[(g.hour + i) % shelves.length].cell)
            // Cada cliente ganha um intervalo próprio no balcão.
            const progress = reduce ? 0.7 : (phase - 0.095 * i) / (1 - 0.095 * (g.last.length - 1))
            if (progress < 0 || progress >= 1) return
            const lane = 348 + i * 12
            const queue = target.x - 28 + i * 28
            const route = [
              [lane, 413],
              [lane, s.y + 26],
              [s.x - 26 + i * 26, s.y + 26],
              [lane, s.y + 26],
              [lane, target.y + 26],
              [queue, target.y + 26],
              [queue, target.y + 26],
              [lane, target.y + 26],
              [lane, 413],
            ]
            const k = progress * 8,
              n = Math.floor(k),
              f = k - n
            const eased = f * f * (3 - 2 * f)
            const [x, y] = route[n].map((v, j) => v + (route[n + 1][j] - v) * eased)
            draws.push({
              y,
              fn: () => {
                person(c, x, y, 3 + ((g.hour + i) % 3), n === 5 ? 0 : Math.sin(progress * 36), 1.5)
                if (n >= 2) {
                  rect(c, x + 8, y - 15, 7, 9, '#71431e')
                  rect(c, x + 9, y - 14, 5, 7, '#ffe592')
                  rect(c, x + 6, y - 12, 11, 13, '#854520')
                  rect(c, x + 7, y - 11, 9, 11, '#eba84c')
                }
                if (n >= 5) {
                  c.font = 'bold 12px Manrope'
                  const text = '+' + money(sale.total),
                    width = Math.ceil(c.measureText(text).width) + 14
                  const left = target.x - width / 2,
                    top = target.y - 73 - i * 18 - (reduce ? 0 : Math.round((k - 5) * 6))
                  rect(c, left, top, width, 17, '#054b3a')
                  c.fillStyle = '#c1ffcd'
                  c.fillText(text, left + 7, top + 13)
                }
              },
            })
          })
        }
        draws.sort((a, b) => a.y - b.y).forEach((d) => d.fn())
        if (g.lastDelivery !== lastDelivery) {
          unloading = 0
          lastDelivery = g.lastDelivery
        }
        if (unloading < 1 && !reduce) {
          delivery(c, unloading)
          if (!latest.current.modal) unloading += dt / 3100
        }
        if (restock > 0 && shelves.length) {
          const p = point(shelves[0].cell),
            top = p.y - 78 - Math.round(22 * (1 - restock))
          c.save()
          c.globalAlpha = Math.min(1, restock * 3)
          rect(c, p.x - 40, top, 80, 21, '#0c263d')
          c.font = 'bold 13px Manrope'
          c.fillStyle = '#8cffe1'
          c.textAlign = 'center'
          c.fillText('+' + received + ' un.', p.x, top + 15)
          c.restore()
          restock = Math.max(0, restock - dt / 1600)
        }
        if (evening > 0) {
          const lights = c.createLinearGradient(0, 0, 0, 480)
          lights.addColorStop(0, 'rgba(255,181,69,' + evening * 0.19 + ')')
          lights.addColorStop(1, 'rgba(33,26,95,' + evening * 0.29 + ')')
          c.fillStyle = lights
          c.fillRect(0, 0, 720, 480)
        }
      }
      if (
        !reduce ||
        keys.size ||
        dest.current.x !== actor.current.x ||
        dest.current.y !== actor.current.y
      )
        schedule()
    }
    schedule()
    return () => {
      cancelAnimationFrame(animation)
      window.removeEventListener('blur', clear)
      document.removeEventListener('visibilitychange', clear)
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [city, g, reduce])
  const limit = (n: number, size: number) =>
    Math.sign(n) * Math.min(Math.abs(n), (size * (zoom - 1)) / 2)
  return (
    <div className="world">
      <div
        className={'scene ' + (city ? 'city' : 'shop')}
        ref={frame}
        style={{ transform: 'translate(' + pan.x + 'px,' + pan.y + 'px) scale(' + zoom + ')' }}
        onPointerDown={(e) => {
          if (e.target !== ref.current) return
          drag.current = [e.clientX, e.clientY, pan.x, pan.y]
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          if (!drag.current.length || !e.buttons || zoom === 1) return
          const [x, y, a, b] = drag.current
          setPan({
            x: limit(a + e.clientX - x, frame.current!.clientWidth),
            y: limit(b + e.clientY - y, frame.current!.clientHeight),
          })
        }}
        onPointerUp={(e) => {
          const [x, y] = drag.current
          drag.current = []
          if (build || Math.abs(e.clientX - x) + Math.abs(e.clientY - y) > 6 || x === undefined) return
          const r = frame.current!.getBoundingClientRect()
          const px = ((x - r.left) * 720) / r.width,
            py = ((y - r.top) * 480) / r.height
          wake.current()
          if (city) dest.current = { x: px, y: py > 240 ? 268 : 209 }
          else {
            const item = g.furniture.find((f) => {
              const pos = point(f.cell)
              return Math.abs(px - pos.x) < 42 && py >= pos.y - 53 && py <= pos.y
            })
            if (item) return interact(item.kind === 'Caixa' ? 'Finanças' : 'Estoque')
            dest.current = {
              x: Math.max(55, Math.min(665, px)),
              y: 184 + 78 * Math.max(0, Math.min(2, Math.round((py - 184) / 78))),
            }
          }
        }}
      >
        <canvas
          ref={ref}
          width={720}
          height={480}
          role="img"
          aria-label={
            city
              ? 'Mapa de São Paulo. Selecione um bairro pelos botões.'
              : g.name +
                ' • ' +
                (g.open ? 'aberta' : 'fechada') +
                ' • ' +
                stock(g) +
                ' unidades em estoque.'
          }
        />
        {city && (
          <button
            className="pin campusPin"
            style={{ left: root.plant?.site === 0 ? '49.5%' : '15%' }}
            onClick={academy}
          >
            <GraduationCap />
            Instituto Aurora
          </button>
        )}
        {city && root.plant && (
          <button
            className="pin plantPin"
            style={{ left: districts[root.plant.site].x + '%' }}
            onClick={factory}
          >
            <Factory />
            Fábrica e CD
          </button>
        )}
        {city
          ? districts.map((d, i) => (
              <button
                key={i}
                aria-label={d.name}
                className={owned.includes(i) ? 'pin owned' : 'pin'}
                style={{ left: d.x + '%' }}
                onClick={() => select(i)}
              >
                <Store />
                {d.name}
                {owned.includes(i) && (i === g.site ? ' • Aqui' : ' • Visitar')}
              </button>
            ))
          : build &&
            Array.from({ length: 18 }, (_, i) => {
              const p = point(i)
              return (
                <button
                  key={i}
                  className="cell"
                  aria-label={'Espaço ' + (i + 1)}
                  aria-description={
                    'Linha ' +
                    (Math.floor(i / 6) + 1) +
                    ', coluna ' +
                    ((i % 6) + 1) +
                    ', ' +
                    (g.furniture.find((f) => f.cell === i)?.kind ?? 'livre')
                  }
                  onKeyDown={(e) => {
                    const delta =
                      e.key === 'ArrowLeft' && i % 6 !== 0
                        ? -1
                        : e.key === 'ArrowRight' && i % 6 !== 5
                          ? 1
                          : e.key === 'ArrowUp'
                            ? -6
                            : e.key === 'ArrowDown'
                              ? 6
                              : 0
                    if (e.key.startsWith('Arrow')) {
                      e.preventDefault()
                      frame.current
                        ?.querySelectorAll<HTMLButtonElement>('.cell')
                        [i + delta]?.focus({ preventScroll: true })
                    }
                  }}
                  style={{ left: p.x / 7.2 + '%', top: (p.y - 18) / 4.8 + '%' }}
                  onClick={() => place(i)}
                >
                  {!g.furniture.some((f) => f.cell === i) && <Plus />}
                </button>
              )
            })}
      </div>
      <div className="zoom">
        {[Plus, Minus, LocateFixed].map((Icon, i) => (
          <button
            key={i}
            aria-label={['Ampliar', 'Reduzir', 'Centralizar'][i]}
            onClick={() => {
              setZoom(i === 2 ? 1 : Math.min(2, Math.max(1, zoom + (i ? -0.25 : 0.25))))
              if (i) setPan({ x: 0, y: 0 })
            }}
          >
            <Icon />
          </button>
        ))}
      </div>
    </div>
  )
}
