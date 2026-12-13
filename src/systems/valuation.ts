// Fluxos uniformes no fim de cada mês. Taxa informada em pontos-base mensais.
export function project(cost: number, flow: number, months: number, bps: number) {
  const pv = (r: number) => (r === 0 ? flow * months : (flow * (1 - (1 + r) ** -months)) / r)
  const npv = Math.round(pv(bps / 10000) - cost)
  let low = -1,
    high = Math.max(1, flow / cost)
  for (let i = 0; i < 60; i++) {
    const mid = (low + high) / 2
    if (pv(mid) > cost) low = mid
    else high = mid
  }
  let cumulative = 0,
    discounted = 0
  for (let i = 1; i <= months; i++) {
    cumulative += flow / (1 + bps / 10000) ** i
    if (!discounted && cumulative + 0.000001 >= cost) discounted = i
  }
  return {
    npv,
    irr: low,
    roi: (flow * months - cost) / cost,
    payback: Math.ceil(cost / flow),
    discounted,
  }
}
