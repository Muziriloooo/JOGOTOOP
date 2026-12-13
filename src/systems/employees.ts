export const staff = [
  { name: 'Ana Lima', salary: 160000 },
  { name: 'Caio Reis', salary: 180000 },
]
export const payroll = (workers: number[]) => workers.reduce((total, id) => total + staff[id].salary, 0)
export const capacity = (workers: number[]) => 1 + workers.reduce((n, id) => n + 2 + id, 0)
