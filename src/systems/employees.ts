import type { Game } from '../game/engine'
export const staff = [
  { name: 'Ana Lima', salary: 160000, skill: 2 },
  { name: 'Caio Reis', salary: 180000, skill: 3 },
  { name: 'Beatriz Luz', salary: 150000, skill: 2 },
  { name: 'Vitor Dias', salary: 195000, skill: 3 },
]
export const trainingCost = 45000
export const payroll = (workers: number[]) => workers.reduce((total, id) => total + staff[id].salary, 0)
export const capacity = (g: Game) =>
  (g.isBranch ? 0 : 1) +
  g.workers.reduce((n, id) => n + staff[id].skill + Number(g.trained.includes(id)), 0)
