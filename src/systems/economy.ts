export const districts = [
  { name: 'Vila das Flores', rent: 90000, traffic: 0.76, x: 15, desc: 'Residencial • menor custo fixo' },
  { name: 'Centro', rent: 165000, traffic: 1, x: 49.5, desc: 'Comércio • fluxo equilibrado' },
  { name: 'Jardim Paulista', rent: 280000, traffic: 1.36, x: 86, desc: 'Empresarial • alto movimento' },
]
export const catalog = [
  { name: 'Café especial', cost: 2200, price: 3700, color: '#ac5736' },
  { name: 'Mel silvestre', cost: 1600, price: 2800, color: '#f39621' },
  { name: 'Azeite extra', cost: 3300, price: 5300, color: '#578546' },
]
export const profiles = ['Administração', 'Vendas', 'Logística']
export function random(seed: number, hour: number, stream: number) {
  let x = seed + Math.imul(hour + 1, 0x9e3779b1) + Math.imul(stream + 1, 0x85ebca6b)
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}
