// Executar na raiz com node scripts/balance.mjs. Nenhuma carreira é gravada.
import { createServer } from 'vite'
import { deepStrictEqual, equal, ok } from 'node:assert/strict'
const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
})
try {
  const { create, run } = await server.ssrLoadModule('/src/game/engine.ts')
  const { levels } = await server.ssrLoadModule('/src/systems/difficulty.ts')
  const { decode, encode } = await server.ssrLoadModule('/src/persistence/save.ts')
  const { statement } = await server.ssrLoadModule('/src/systems/accounting.ts')
  const { count } = await server.ssrLoadModule('/src/systems/inventory.ts')
  const { reserved } = await server.ssrLoadModule('/src/systems/logistics.ts')
  function simulate(difficulty, policy, seed) {
    const g = create({ name: 'Lia', seed, age: 22, profile: 2, look: 1, difficulty })
    const play = (a) => run(g, a)
    const advance = (hours) => play({ type: 'advance', hours })
    play({ type: 'lease', site: 0, name: 'Teste' })
    play({ type: 'place', kind: 'Caixa', cell: 0 })
    play({ type: 'place', kind: 'Prateleira', cell: 1 })
    play({ type: 'hire', id: 0 })
    play({ type: 'mix', qty: 55, remote: false })
    play({ type: 'toggle' })
    if (policy === 'SaaS')
      for (const hours of [3, 6, 3]) {
        play({ type: 'stage', id: 1, fast: true })
        advance(hours)
      }
    for (let day = 0; day < 360; day++) {
      if (day % 30 === 1 && policy === 'SaaS') play({ type: 'pilot', tier: 1, ads: true })
      if (day % 5 === 0) {
        for (let id = 0; id < 3; id++) {
          const qty = 55 - count(g.products[id].lots) - reserved(g, id)
          if (qty > 0) play({ type: policy === 'Vale' ? 'order' : 'buy', qty, id })
        }
      }
      if (g.hour < (day + 1) * 12) advance((day + 1) * 12 - g.hour)
    }
    for (const b of g.months) {
      const s = statement(b)
      equal(s.assets, s.equity + s.liabilities)
      equal(s.change, s.operating + s.investing + s.financing + s.transfers)
      ok(b.cash >= 0)
    }
    equal(g.months.length, 12)
    deepStrictEqual(decode(encode(g)), g)
    return statement(g.book.balances).net
  }
  for (const difficulty of levels)
    for (const policy of ['Serra', 'Vale', 'SaaS']) {
      const results = [1, 42, 1234].map((seed) => simulate(difficulty, policy, seed))
      console.log(difficulty, policy, results.join(' '), 'centavos')
    }
} finally {
  await server.close()
}
