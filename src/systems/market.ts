import { catalog, random } from './economy'
import { eventAt } from './events'
export function wholesale(i: number, h: number, seed: number, profile: number) {
  return Math.round(
    catalog[i].cost *
      eventAt(h)[2] *
      (0.95 + random(seed, Math.floor(h / 12), i) * 0.1) *
      (profile === 2 ? 0.96 : 1),
  )
}
export function demand(
  seed: number,
  h: number,
  i: number,
  traffic: number,
  rep: number,
  profile: number,
  price: number,
  rival: number,
  season: number = eventAt(h)[1],
) {
  const rush = [4, 5, 9, 10].includes(h % 12) ? 1.52 : 0.86
  const potential = 0.43 * traffic * rush * season * (0.78 + rep / 200) * (profile === 1 ? 1.08 : 1)
  const factor = Math.max(0, Math.min(1.8, 1 + 2.8 * (1 - price / rival)))
  return Math.floor(random(seed, h, i + 10) + potential * factor)
}
