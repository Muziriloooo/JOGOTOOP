import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { decode } from '../src/persistence/save'
const click = (p: Page, name: string | RegExp) =>
  p.getByRole('button', { name, exact: true }).first().click({ timeout: 7500 })
async function example(p: Page, save = 'Ipe-Realista') {
  await p.goto('/')
  await click(p, 'Carregar jogo')
  await p.locator('input[type=file]').setInputFiles('examples/' + save + '.json')
  await expect(p.locator('.scene')).toBeVisible()
}
async function backup(p: Page) {
  await click(p, 'Menu')
  const download = p.waitForEvent('download')
  await click(p, 'Exportar')
  return decode(JSON.parse(await readFile(await (await download).path(), 'utf8')))
}
test('dificuldade, navegação dos móveis e atalhos respeitam o foco e o cancelamento', async ({
  page: p,
}) => {
  await p.goto('/')
  await click(p, 'Nova carreira')
  await p.getByLabel('Dificuldade').selectOption('Iniciante')
  await expect(p.getByRole('dialog')).toContainText(/25\.000/)
  await p.getByPlaceholder('Seu nome').fill('Gisele')
  await click(p, 'Explorar cidade')
  await click(p, 'Centro')
  await click(p, 'Alugar e abrir empresa')
  await click(p, /^Caixa/)
  await expect(p.getByLabel('Espaço 1', { exact: true })).toBeFocused()
  await p.keyboard.press('ArrowDown')
  await p.keyboard.press('ArrowRight')
  await expect(p.getByLabel('Espaço 8', { exact: true })).toBeFocused()
  await p.keyboard.press('Enter')
  await p.keyboard.press('c')
  await click(p, /^Prateleira/)
  await p.keyboard.press('Escape')
  await expect(p.locator('.cell')).toHaveCount(0)
  await expect(p.getByRole('dialog')).toHaveCount(0)
  await p.keyboard.press('e')
  await expect(p.getByRole('dialog', { name: 'Estoque' })).toBeVisible()
  await p.keyboard.press('g')
  await expect(p.getByRole('dialog', { name: 'Estoque' })).toBeVisible()
  await p.keyboard.press('Escape')
  const g = await backup(p)
  expect(g.player.difficulty).toBe('Iniciante')
  expect(g.book.balances.capital).toBe(-2500000)
  expect(g.furniture).toMatchObject([{ kind: 'Caixa', cell: 7 }])
})
test('configura som, texto e contraste, persiste preferências e respeita movimento reduzido', async ({
  page: p,
}) => {
  const errors: string[] = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await p.addInitScript(() => {
    const original = AudioContext.prototype.createOscillator
    AudioContext.prototype.createOscillator = function () {
      document.documentElement.dataset.notes = String(
        Number(document.documentElement.dataset.notes ?? 0) + 1,
      )
      return original.call(this)
    }
  })
  await p.goto('/')
  await click(p, 'Configurações')
  await expect(p.getByLabel('Reduzir animações')).toBeChecked()
  await p.getByLabel('Alto contraste').check()
  await p.getByLabel('Tamanho do texto').selectOption('120')
  await click(p, 'Áudio')
  await p.getByLabel('Música', { exact: true }).press('Home')
  await click(p, 'Testar aviso')
  await expect
    .poll(() => p.evaluate(() => Number(document.documentElement.dataset.notes)))
    .toBeGreaterThan(2)
  await p.getByRole('checkbox', { name: 'Ativar som', exact: true }).uncheck()
  await expect(p.getByRole('button', { name: 'Testar aviso' })).toBeDisabled()
  await click(p, 'Controles')
  await p.getByLabel('Atalhos de gestão').uncheck()
  await p.reload()
  await expect(p.locator('html')).toHaveCSS('font-size', '18px')
  await expect(p.locator('.contrast.reduce')).toBeVisible()
  await expect(p.getByRole('button', { name: 'Ativar som' })).toBeVisible()
  await click(p, 'Configurações')
  await click(p, 'Áudio')
  await expect(p.getByLabel('Música', { exact: true })).toHaveValue('0')
  await click(p, 'Fechar')
  await example(p)
  await p.keyboard.press('g')
  await expect(p.getByRole('dialog')).toHaveCount(0)
  expect(errors).toEqual([])
})
test('portátil carrega os cenários sem rede e o aporte preserva o caixa combinado', async ({
  page: p,
}) => {
  const html = await readFile('dist/Business-Empire.html')
  const requests: string[] = []
  await p.route('**/*', (r) => {
    if (r.request().isNavigationRequest()) return r.fulfill({ contentType: 'text/html', body: html })
    requests.push(r.request().url())
    return r.abort()
  })
  await example(p)
  const scene = () =>
    p.locator('.scene').evaluate(async (el) => {
      const url = getComputedStyle(el).backgroundImage
      if (!url.startsWith('url("data:image/png')) return 0
      const image = new Image()
      image.src = url.slice(5, -2)
      await image.decode()
      return image.naturalWidth
    })
  expect(await scene()).toBeGreaterThan(700)
  await click(p, 'Cidade')
  expect(await scene()).toBeGreaterThan(700)
  await click(p, 'Loja')
  await click(p, 'Usar reserva pessoal')
  await p.getByLabel('Aporte em reais').fill('2000')
  await expect(p.getByRole('dialog')).toContainText(/97,52/)
  await click(p, 'Aportar na matriz')
  await click(p, 'Fechar')
  const g = await backup(p)
  expect(g.book.balances.cash).toBe(387320)
  expect(g.personal).toBe(160000)
  expect(requests).toEqual([])
})
test('explora por teclado as séries de demanda, câmbio e ações sem avançar a simulação', async ({
  page: p,
}) => {
  await example(p, 'Ipe-Estrategia')
  await p.keyboard.press('g')
  const demand = p.getByLabel('Dia da procura')
  await demand.press('Home')
  await expect(demand).toHaveValue('0')
  await expect(demand).toHaveAttribute('aria-valuetext', /vendas/)
  await p.keyboard.press('Escape')
  await click(p, 'Exterior')
  await p.getByText('Histórico do câmbio • 30 dias').click()
  const fx = p.getByLabel('Dia do câmbio')
  await fx.press('ArrowLeft')
  await expect(fx).toHaveValue('29')
  await p.keyboard.press('Escape')
  await click(p, 'Mercado')
  const price = p.getByLabel('Dia da cotação')
  await price.press('Home')
  await expect(price).toHaveValue('0')
  await p.keyboard.press('Escape')
  expect((await backup(p)).hour).toBe(420)
})
test('pausa ao perder visibilidade e suspende o desenho do mapa sob as janelas', async ({ page: p }) => {
  await p.addInitScript(() => {
    const clear = CanvasRenderingContext2D.prototype.clearRect
    CanvasRenderingContext2D.prototype.clearRect = function (x, y, w, h) {
      if (w === 720) this.canvas.dataset.frames = String(Number(this.canvas.dataset.frames ?? 0) + 1)
      return clear.call(this, x, y, w, h)
    }
  })
  await example(p)
  await p.keyboard.press('1')
  await expect(p.getByRole('button', { name: 'Pausar' })).toBeVisible()
  await p.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect(p.getByRole('button', { name: 'Retomar' })).toBeVisible()
  await p.evaluate(() => {
    Reflect.deleteProperty(document, 'hidden')
    document.dispatchEvent(new Event('visibilitychange'))
  })
  const frame = () => p.locator('.scene canvas').getAttribute('data-frames')
  await expect.poll(async () => Number(await frame())).toBeGreaterThan(2)
  await click(p, 'Gestão')
  await expect(p.getByRole('dialog')).toBeVisible()
  const count = await frame()
  await p.waitForTimeout(160)
  expect(await frame()).toEqual(count)
  await click(p, 'Fechar')
  await expect.poll(async () => Number(await frame())).toBeGreaterThan(Number(count))
})
