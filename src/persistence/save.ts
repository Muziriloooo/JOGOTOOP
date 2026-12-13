import { strategyActions } from '../systems/strategy'
import { worldActions } from '../systems/international'
import { marketActions } from '../systems/exchange'
import { groupActions } from '../systems/holding'
import { academyActions } from '../systems/academy'
import { industrialActions } from '../systems/industry'
import { z } from 'zod'
import { profile, action, historyLimit, create, run, type Game } from '../game/engine'
const format = z.object({
  version: z.union([
    z.literal(1),
    z.literal(2),
    z.literal(3),
    z.literal(4),
    z.literal(5),
    z.literal(6),
    z.literal(7),
    z.literal(8),
    z.literal(9),
  ]),
  player: profile,
  history: z.array(action).max(historyLimit),
  date: z.int().nonnegative(),
  checksum: z.string(),
})
type Save = z.infer<typeof format>
function checksum(data: string) {
  let n = 2166136261
  for (let i = 0; i < data.length; i++) n = Math.imul(n ^ data.charCodeAt(i), 16777619)
  return (n >>> 0).toString(16)
}
export function encode(g: Game, date = Date.now()): Save {
  const data = { version: 9 as const, player: g.player, history: structuredClone(g.history), date }
  return { ...data, checksum: checksum(JSON.stringify(data)) }
}
function* replay(input: unknown): Generator<number, Game> {
  const { checksum: hash, ...data } = format.parse(input)
  if (checksum(JSON.stringify(data)) !== hash) throw Error('Arquivo corrompido')
  if (data.version < 9 && data.player.difficulty !== undefined)
    throw Error('Dificuldade incompatível com versão anterior')
  const g = create(data.player)
  let index = 0,
    hours = 0
  for (const a of data.history) {
    if (data.version === 1 && (a.type === 'order' || a.type === 'borrow' || a.type === 'mix'))
      throw Error('Comando incompatível com v1')
    if (
      data.version < 3 &&
      (![
        'lease',
        'place',
        'move',
        'hire',
        'buy',
        'price',
        'toggle',
        'advance',
        'borrow',
        'order',
        'mix',
      ].includes(a.type) ||
        (a.type === 'hire' && a.id > 1))
    )
      throw Error('Comando incompatível com versão anterior')
    if (data.version < 4 && industrialActions.some((s) => s.shape.type.value === a.type))
      throw Error('Comando industrial incompatível com versão anterior')
    if (data.version < 5 && academyActions.some((s) => s.shape.type.value === a.type))
      throw Error('Comando educacional incompatível com versão anterior')
    if (
      data.version < 6 &&
      ((a.type === 'lease' && a.reserve !== undefined) ||
        [...marketActions, ...groupActions].some((s) => s.shape.type.value === a.type))
    )
      throw Error('Operação financeira incompatível com versão anterior')
    if (data.version < 7 && worldActions.some((s) => s.shape.type.value === a.type))
      throw Error('Comando internacional incompatível com versão anterior')
    if (data.version < 8 && strategyActions.some((s) => s.shape.type.value === a.type))
      throw Error('Comando de gestão incompatível com versão anterior')
    if (data.version < 9 && a.type === 'contribute')
      throw Error('Aporte incompatível com versão anterior')
    run(g, a)
    index++
    if (a.type === 'advance') hours += a.hours
    if (index % 128 === 0 || hours >= 720) {
      hours = 0
      yield index / data.history.length
    }
  }
  return g
}
export function decode(input: unknown) {
  const steps = replay(input)
  let result = steps.next()
  while (!result.done) result = steps.next()
  return result.value
}
// A reconstrução é local. Só expomos a carreira depois de validar o histórico inteiro.
export async function restore(input: unknown, progress: (percent: number) => void) {
  const steps = replay(input)
  let last = performance.now()
  for (;;) {
    const result = steps.next()
    if (result.done) return result.value
    if (performance.now() - last >= 12) {
      progress(Math.floor(result.value * 100))
      await new Promise((resolve) => setTimeout(resolve, 0))
      last = performance.now()
    }
  }
}
type Slot = { id: string; current: Save; previous?: Save }
let db: Promise<IDBDatabase> | undefined
function database() {
  return (db ??= new Promise((resolve, reject) => {
    const req = indexedDB.open('empire', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('slots', { keyPath: 'id' })
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  }))
}
export async function save(id: string, g: Game) {
  const current = encode(g)
  const conn = await database()
  return new Promise<void>((ok, fail) => {
    const tx = conn.transaction('slots', 'readwrite'),
      store = tx.objectStore('slots')
    const req = store.get(id)
    req.onsuccess = () => {
      const old: Slot | undefined = req.result
      store.put({ id, current, previous: old?.current })
    }
    tx.oncomplete = () => ok()
    tx.onabort = () => fail(tx.error)
  })
}
export async function slots(): Promise<Slot[]> {
  const conn = await database()
  return new Promise((ok, fail) => {
    const req = conn.transaction('slots').objectStore('slots').getAll()
    req.onsuccess = () =>
      ok(req.result.sort((a: Slot, b: Slot) => (b.current?.date ?? 0) - (a.current?.date ?? 0)))
    req.onerror = () => fail(req.error)
  })
}
