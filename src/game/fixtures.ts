import { count } from '../systems/inventory'
import type { Game } from './engine'
export const point = (cell: number) => ({ x: 90 + (cell % 6) * 108, y: 158 + Math.floor(cell / 6) * 78 })
type Fixture = Game['furniture'][number]
export function fixture(c: CanvasRenderingContext2D, f: Fixture, g: Game) {
  const { x, y } = point(f.cell)
  function r(a: number, b: number, w: number, h: number, color: string) {
    c.fillStyle = color
    c.fillRect(x + a, y + b, w, h)
  }
  const dark = '#43212a',
    gold = '#ffc668',
    shine = '#ffebad'
  r(-37, -12, 90, 21, '#662f2324')
  r(-40, -7, 86, 12, '#56251745')
  r(-39, -45, 78, 47, dark)
  r(-36, -4, 72, 4, '#6c3526')
  if (f.kind === 'Caixa') {
    r(-37, -43, 74, 40, '#134c48')
    for (let i = -35; i < 35; i += 10) {
      r(i, -23, 9, 18, '#107459')
      r(i, -22, 2, 16, '#349473')
    }
    r(-37, -6, 74, 2, gold)
    r(-41, -41, 82, 18, dark)
    r(-39, -40, 78, 15, '#b86331')
    r(-39, -39, 78, 10, '#fdc46f')
    r(-39, -29, 78, 2, shine)
    r(-30, -37, 30, 7, dark)
    r(-28, -36, 26, 3, '#778498')
    r(-26, -54, 22, 18, '#202334')
    r(-24, -52, 18, 12, '#215467')
    r(-23, -51, 16, 9, '#63baad')
    r(-22, -50, 10, 2, '#fff')
    r(-22, -46, 6, 1, shine)
    r(10, -43, 19, 11, dark)
    r(11, -42, 17, 8, '#5e3b2c')
    r(11, -40, 17, 1, gold)
    for (let i = 0; i < 3; i++) {
      r(12 + i * 5, -49, 5, 9, '#305530')
      r(12 + i * 5, -49 + i, 3, 7, '#8ac744')
      r(13 + i * 5, -50 + i, 1, 3, shine)
    }
    r(-9, -21, 18, 12, '#084737')
    for (let i = 0; i < 3; i++) r(-6 + i * 5, -14 - i * 2, 3, 3 + i * 2, gold)
    return
  }
  r(-37, -45, 74, 39, '#66322b')
  r(-39, -46, 3, 45, '#be753a')
  r(36, -46, 3, 45, '#be753a')
  r(-41, -53, 82, 8, dark)
  r(-39, -52, 78, 5, '#d48b46')
  r(-39, -51, 78, 2, gold)
  const shelves = g.furniture.filter((m) => m.kind === 'Prateleira')
  const index = shelves.indexOf(f)
  for (let j = 0; j < 3; j++) {
    const base = -6 - j * 14
    r(-37, base, 74, 4, dark)
    r(-37, base, 74, 3, '#c47138')
    r(-37, base, 74, 1, gold)
    const n = count(g.products[j].lots)
    // Distribute the physical stock across displays, keeping the last unit visible.
    const shown = Math.ceil(Math.max(0, n - index) / shelves.length / 14)
    for (let i = 0; i < Math.min(7, shown); i++) {
      const a = -34 + i * 10,
        b = base - 10
      if (j === 0) {
        r(a, b, 8, 10, '#381e26')
        r(a + 1, b + 1, 6, 8, '#b4522e')
        r(a + 1, b + 1, 6, 1, '#e08138')
        r(a + 1, b + 3, 5, 4, shine)
        r(a + 3, b + 4, 2, 2, '#833927')
      } else if (j === 1) {
        r(a, b + 2, 8, 8, '#7c3e22')
        r(a + 1, b, 6, 2, '#e54a2e')
        r(a + 1, b + 2, 6, 7, '#ffa519')
        r(a + 1, b + 4, 6, 3, shine)
        r(a + 2, b + 2, 1, 6, '#fff2cd')
      } else {
        r(a + 1, b + 2, 7, 8, '#213a28')
        r(a + 3, b - 2, 3, 5, '#324623')
        r(a + 3, b - 2, 3, 2, gold)
        r(a + 2, b + 3, 4, 6, '#759436')
        r(a + 2, b + 5, 5, 3, shine)
        r(a + 2, b + 3, 1, 4, '#fff6a1')
      }
    }
    r(21, base, 10, 4, shine)
    r(23, base + 1, 6, 1, '#945534')
  }
}

// Caminhão da cooperativa e carrinho de carga no recebimento.
export function delivery(c: CanvasRenderingContext2D, t: number) {
  const x = Math.round(t < 0.3 ? -104 + t * 1180 : t > 0.73 ? 250 + (t - 0.73) * 1800 : 250)
  const r = (dx: number, dy: number, w: number, h: number, color: string) => {
    c.fillStyle = color
    c.fillRect(x + dx, 447 + dy, w, h)
  }
  const ink = '#13253a'
  r(2, 5, 102, 9, '#0004')
  r(0, -37, 74, 41, ink)
  r(2, -35, 70, 36, '#fff6c8')
  r(3, -32, 68, 25, '#087056')
  r(3, -9, 68, 3, '#36b189')
  r(72, -25, 23, 29, ink)
  r(74, -23, 19, 24, '#f59921')
  r(94, -11, 8, 16, ink)
  r(94, -9, 6, 11, '#e28825')
  r(77, -21, 15, 12, ink)
  r(79, -20, 12, 9, '#94d7f3')
  r(97, -7, 4, 4, '#fffbad')
  for (const dx of [10, 52, 78]) {
    r(dx, -3, 13, 14, ink)
    r(dx + 3, 0, 7, 8, '#a8a4a4')
    r(dx + 5, 2, 3, 4, ink)
  }
  c.fillStyle = '#ffefac'
  c.font = 'bold 12px Manrope'
  c.fillText('VALE', x + 21, 431)
  if (t > 0.3 && t < 0.78) {
    const y = Math.round(425 - (t - 0.3) * 174)
    c.fillStyle = '#77462c'
    c.fillRect(350, y, 22, 16)
    c.fillStyle = '#d9914f'
    c.fillRect(352, y + 2, 18, 12)
    c.fillStyle = '#ffdf91'
    c.fillRect(359, y + 2, 4, 12)
  }
}
