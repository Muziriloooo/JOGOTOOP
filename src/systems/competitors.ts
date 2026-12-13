import { catalog, random } from './economy'
export function rival(i: number, h: number, seed: number, price: number, cost: number) {
  const base = catalog[i].price
  const response = (price - base) * 0.24
  const discount = Math.floor(h / 84) % 4 === 2 ? 0.9 : 1
  return Math.round(
    Math.max(cost * 1.12, (base + response) * discount * (0.96 + 0.08 * random(seed, h, i + 5))),
  )
}
