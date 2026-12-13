import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { decode, encode } from '../src/persistence/save'

const click = (p: Page, name: string | RegExp) =>
  p.getByRole('button', { name, exact: true }).first().click()
async function start(p: Page, name: string) {
  await p.goto('/')
  await click(p, 'Nova carreira')
  await p.getByPlaceholder('Seu nome').fill(name)
  await p.locator('summary').click()
  await p.locator('[name=seed]').fill('42')
  await click(p, 'Explorar cidade')
  await click(p, 'Ampliar')
  await click(p, 'Centralizar')
  await click(p, 'Centro')
  await click(p, 'Alugar e abrir empresa')
  await click(p, /^Caixa/)
  await click(p, 'Espaço 11')
  await click(p, 'Construção')
  await click(p, /^Prateleira/)
  await click(p, 'Espaço 8')
  await click(p, 'Estoque')
  await click(p, /Comprar mix/)
  await p.getByLabel('Preço de Café especial').fill('38')
  await click(p, 'Aplicar preço')
  await expect(p.getByText(/Preço atual R\$\s*38/)).toBeVisible()
  await click(p, 'Fechar')
  await click(p, 'Equipe')
  await click(p, 'Contratar Ana Lima')
  await click(p, 'Fechar')
  await click(p, 'Abrir loja')
}
test('carreira de 12 meses, demonstrativos, recarga e arquivo', async ({ page: p }) => {
  const errors: string[] = []
  p.on('pageerror', (err) => errors.push(err.message))
  await start(p, 'Lia')
  await expect(p.locator('aside').getByText('Itens vendidos')).not.toHaveText('Itens vendidos0', {
    timeout: 10000,
  })
  await click(p, 'Pausar')
  for (let i = 0; i < 12; i++) {
    if (i) {
      await click(p, 'Estoque')
      await click(p, /Comprar mix/)
      await click(p, 'Fechar')
    }
    await click(p, 'Avançar')
    await click(p, 'Fechar mês')
    const d = p.getByRole('dialog', { name: 'Fechamento mensal' })
    await expect(d.getByText('Resultado líquido')).toBeVisible()
    await click(p, 'Balanço')
    const total = await d.getByText('Ativo total').locator('b').innerText()
    await expect(d.getByText('Passivo + PL').locator('b')).toHaveText(total)
    await click(p, 'Fluxo de caixa')
    await expect(d.getByText('Saldo final').locator('b')).toHaveText(
      await p.locator('.hud strong').innerText(),
    )
    await click(p, 'Fechar')
  }
  await expect(p.locator('.clock')).toContainText('Jan 2027')
  await click(p, 'Conquistas')
  await expect(p.getByText('Um ano no varejo')).toContainText('Concluído')
  await click(p, 'Fechar')
  const hud = (await p.locator('.hud').textContent()) ?? ''
  await click(p, 'Menu')
  const download = p.waitForEvent('download')
  await click(p, 'Exportar')
  const path = await (await download).path()
  const game = decode(JSON.parse(await readFile(path, 'utf8')))
  expect(game.months).toHaveLength(12)
  expect(game.units).toBeGreaterThan(2000)
  expect(game.products[0].price).toBe(3800)
  await click(p, 'Salvar e voltar ao início')
  await p.reload()
  await click(p, 'Continuar')
  await expect(p.locator('.hud')).toHaveText(hud)
  await click(p, 'Menu')
  await click(p, 'Salvar e voltar ao início')
  await click(p, 'Carregar jogo')
  await p
    .locator('input[type=file]')
    .setInputFiles({
      name: 'teste.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(encode(game))),
    })
  await expect(p.locator('.hud')).toHaveText(hud)
  await click(p, 'Menu')
  await click(p, 'Salvar e voltar ao início')
  await click(p, 'Carregar jogo')
  await expect(p.getByRole('button', { name: /Lia/ })).toHaveCount(2)
  expect(errors).toEqual([])
})
test('salvamento automático, cópia anterior e arquivo inválido', async ({ page: p }) => {
  await start(p, 'Marcelo')
  await p.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const r = indexedDB.open('empire')
      r.onsuccess = () => resolve(r.result)
    })
    const tx = db.transaction('slots', 'readwrite')
    const store = tx.objectStore('slots'),
      r = store.getAll()
    r.onsuccess = () => {
      const s = r.result[0]
      s.current.checksum = 'alterado'
      store.put(s)
    }
    await new Promise((resolve) => (tx.oncomplete = resolve))
  })
  await p.reload()
  await click(p, 'Continuar')
  await expect(p.getByRole('status')).toContainText('recuperada')
  await expect(p.locator('.hud')).toContainText('Marcelo')
  await click(p, 'Menu')
  await click(p, 'Salvar e voltar ao início')
  await click(p, 'Carregar jogo')
  await p
    .locator('input[type=file]')
    .setInputFiles({ name: 'erro.json', mimeType: 'application/json', buffer: Buffer.from('{}') })
  await expect(p.getByRole('status')).toContainText('inválido')
})
test('HTML portátil sem rede, interações no salão e nova sessão', async ({ page: p }) => {
  const html = await readFile('dist/Business-Empire.html')
  const requests: string[] = []
  await p.route('**/*', (route) => {
    if (route.request().isNavigationRequest())
      return route.fulfill({ body: html, contentType: 'text/html' })
    requests.push(route.request().url())
    return route.abort()
  })
  await start(p, 'Júlia')
  await click(p, 'Pausar')
  const canvas = p.locator('.scene canvas')
  const bounds = await canvas.boundingBox()
  const point = (x: number, y: number) => ({
    position: { x: (x * bounds!.width) / 720, y: (y * bounds!.height) / 480 },
  })
  await canvas.click(point(198, 210))
  await expect(p.getByRole('dialog', { name: 'Estoque' })).toBeVisible()
  await click(p, 'Fechar')
  await canvas.click(point(522, 210))
  await expect(p.getByRole('dialog', { name: 'Finanças' })).toBeVisible()
  await click(p, 'Fechar')
  await click(p, 'Salvar')
  await expect(p.getByRole('status')).toContainText('Carreira salva')
  const next = await p.context().newPage()
  await p.close()
  await next.route('**/*', (r) =>
    r.request().isNavigationRequest() ? r.fulfill({ body: html, contentType: 'text/html' }) : r.abort(),
  )
  await next.goto('/')
  await click(next, 'Continuar')
  await expect(next.locator('.hud')).toContainText('Júlia')
  await expect(next.locator('.scene')).toHaveCSS('background-image', /^url\("data:image\/png/)
  expect(requests).toEqual([])
})

test('retoma a carreira após encerrar e reabrir o Chromium', async ({
  playwright,
  baseURL,
  launchOptions,
}, info) => {
  const launch = () =>
    playwright.chromium.launchPersistentContext(info.outputPath('profile'), {
      ...launchOptions,
      baseURL,
    })
  const first = await launch()
  let hud = ''
  try {
    const page = await first.newPage()
    await start(page, 'Carolina')
    await click(page, 'Pausar')
    await click(page, 'Avançar')
    await click(page, 'Uma semana')
    await click(page, 'Salvar')
    await expect(page.getByRole('status')).toContainText('Carreira salva')
    hud = (await page.locator('.hud').textContent()) ?? ''
  } finally {
    await first.close()
  }
  const second = await launch()
  try {
    const page = await second.newPage()
    await page.goto('/')
    await click(page, 'Continuar')
    await expect(page.locator('.hud')).toHaveText(hud)
    await expect(page.locator('.clock')).toContainText('8 Jan 2026')
    await expect(page.locator('footer')).toContainText('Pausado')
  } finally {
    await second.close()
  }
})
