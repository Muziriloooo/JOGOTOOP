import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { decode, encode } from '../src/persistence/save'

const click = (p: Page, name: string | RegExp) =>
  p.getByRole('button', { name, exact: true }).first().click()
async function furnish(p: Page, name: string) {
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
}
async function start(p: Page, name: string) {
  await furnish(p, name)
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
  await expect(p.locator('aside').getByText('Itens vendidos').locator('b')).toHaveText(/^[1-9]\d*$/, {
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
  await p.locator('input[type=file]').setInputFiles({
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

test('reserva um mix, informa atraso e entrega tudo uma única vez após recarga', async ({ page: p }) => {
  await furnish(p, 'Sofia')
  await click(p, 'Estoque')
  await click(p, /Cooperativa Vale/)
  await click(p, /Pedir mix/)
  await expect(p.getByRole('dialog')).toContainText('0 vagas de 300')
  await click(p, 'Fechar')
  const cash = await p.locator('.hud strong').innerText()
  await click(p, 'Entregas')
  await click(p, 'Avançar até a próxima entrega')
  await click(p, 'Entregas')
  await expect(p.getByRole('dialog')).toContainText('Atraso de um dia')
  await p.reload()
  await click(p, 'Continuar')
  await click(p, 'Entregas')
  await click(p, 'Avançar até a próxima entrega')
  await expect(p.locator('aside')).toContainText('300 / 300')
  await expect(p.locator('.hud strong')).toHaveText(cash)
  await click(p, 'Finanças')
  await click(p, 'Balanço')
  await expect(p.getByText('Mercadorias em trânsito').locator('b')).toHaveText(/R\$\s*0$/)
  await click(p, 'Fechar')
  await click(p, 'Abrir loja')
  await click(p, 'Avançar')
  await click(p, 'Fechar mês')
  await click(p, 'Onde ficou o dinheiro?')
  await click(p, 'Comparar caixa e lucro')
  await expect(p.getByRole('dialog')).toContainText('O caixa variou')
})
test('recuperação com crédito e retomada de vendas', async ({ page: p }) => {
  await furnish(p, 'Bruno')
  await click(p, 'Crédito')
  await expect(p.getByRole('button', { name: /Contratar crédito/ })).toBeDisabled()
  await click(p, 'Fechar')
  for (let i = 0; i < 12; i++) {
    await click(p, 'Avançar')
    await click(p, 'Fechar mês')
    await click(p, 'Fechar')
  }
  await click(p, 'Crédito')
  await click(p, /Contratar crédito/)
  await expect(p.getByRole('dialog')).toContainText('Saldo do empréstimo')
  await click(p, 'Fechar')
  await click(p, 'Estoque')
  await p.getByLabel('Quantidade de Café especial').fill('50')
  await click(p, /^Comprar R\$/)
  await click(p, 'Fechar')
  await click(p, 'Abrir loja')
  await click(p, 'Avançar')
  await click(p, 'Uma semana')
  await expect(p.locator('aside').getByText('Itens vendidos').locator('b')).toHaveText(/^[1-9]\d*$/)
  await click(p, 'Estoque')
  await expect(
    p
      .getByRole('dialog')
      .getByText(/Risco de faltar/)
      .first(),
  ).toBeVisible()
  await click(p, 'Fechar')
  for (let i = 0; i < 5; i++) {
    await click(p, 'Avançar')
    await click(p, 'Fechar mês')
    await click(p, 'Fechar')
  }
  await click(p, 'Sem capital para operar')
  await expect(p.getByRole('dialog')).toContainText('Dívidas')
  await click(p, 'Salvar e voltar ao início')
  await expect(p.getByRole('button', { name: 'Nova carreira' })).toBeVisible()
})
test('importa a versão 0.1.0 e preserva a data e o caixa', async ({ page: p }) => {
  await p.goto('/')
  await click(p, 'Carregar jogo')
  await p.locator('input[type=file]').setInputFiles('tests/fixtures/carreira-v1.json')
  await expect(p.locator('.hud strong')).toHaveText(/R\$\s*19\.678/)
  await expect(p.locator('.clock')).toContainText('2 Fev 2026')
  await expect(p.locator('aside')).toContainText('14 / 300')
})
test('expansão com negociação, campanha, transferência e retomada na filial', async ({ page: p }) => {
  await start(p, 'Iara')
  await click(p, 'Pausar')
  await click(p, 'Marketing')
  await click(p, /Lançar campanha/)
  await expect(p.getByRole('dialog')).toContainText('Restam 84h')
  await click(p, 'Fechar')
  await click(p, 'Avançar')
  await click(p, 'Fechar mês')
  await click(p, 'Fechar')
  await click(p, 'Negociar')
  await p.getByLabel('Desconto (%)').fill('20')
  await click(p, 'Enviar proposta')
  await expect(p.getByRole('dialog')).toContainText('Não consigo')
  await p.getByLabel('Desconto (%)').fill('1')
  await click(p, 'Enviar proposta')
  await click(p, 'Assinar contrato')
  await expect(p.getByRole('dialog')).toContainText('Contrato em vigor')
  await click(p, 'Fechar')
  await click(p, 'Estoque')
  await click(p, /Comprar mix/)
  await click(p, 'Fechar')
  await click(p, 'Rede')
  await click(p, 'Escolher ponto para filial')
  await click(p, 'Vila das Flores')
  await click(p, 'Abrir filial')
  await click(p, /^Caixa/)
  await click(p, 'Espaço 11')
  await click(p, 'Construção')
  await click(p, /^Prateleira/)
  await click(p, 'Espaço 8')
  await click(p, 'Rede')
  await click(p, 'Visitar Centro')
  await click(p, 'Equipe')
  await click(p, /Treinar Ana Lima/)
  await click(p, 'Realocar para Vila das Flores')
  await click(p, 'Fechar')
  await click(p, 'Rede')
  await p.getByRole('combobox', { name: 'Recurso' }).selectOption('0')
  await p.getByLabel('Unidades', { exact: true }).fill('30')
  await click(p, 'Transferir para Vila das Flores')
  await click(p, 'Visitar Vila das Flores')
  await click(p, 'Abrir loja')
  await click(p, 'Avançar')
  await click(p, 'Um dia')
  await click(p, 'Finanças')
  await p.getByLabel('Visão financeira').selectOption('-1')
  await click(p, 'Balanço')
  const d = p.getByRole('dialog')
  await expect(d.getByText('Passivo + PL').locator('b')).toHaveText(
    await d.getByText('Ativo total').locator('b').innerText(),
  )
  await click(p, 'Fechar')
  await click(p, 'Menu')
  const download = p.waitForEvent('download')
  await click(p, 'Exportar')
  const game = decode(JSON.parse(await readFile(await (await download).path(), 'utf8')))
  expect(game.activeSite).toBe(0)
  expect(game.branches[0].units).toBeGreaterThan(0)
  expect(game.branches[0].trained).toEqual([0])
  expect(game.contract?.volume).toBeGreaterThan(0)
  expect(game.campaigns[0].spent).toBe(16800)
  await click(p, 'Salvar e voltar ao início')
  await p.reload()
  await click(p, 'Continuar')
  await expect(p.locator('.hud')).toContainText('Vila das Flores')
  await click(p, 'Rede')
  await click(p, 'Ver consolidado')
  await expect(p.getByLabel('Visão financeira')).toHaveValue('-1')
})
test('compara bancos e aceita uma contraproposta com crédito da Serra', async ({ page: p }) => {
  await p.goto('/')
  await click(p, 'Carregar jogo')
  await p.locator('input[type=file]').setInputFiles('tests/fixtures/carreira-v1.json')
  await click(p, 'Crédito')
  await expect(p.getByRole('button', { name: 'Contratar SAC' })).toBeEnabled()
  await click(p, 'Contratar Price')
  await expect(p.getByRole('dialog')).toContainText('Banco Aurora')
  await click(p, 'Fechar')
  await expect(p.locator('.hud strong')).toHaveText(/29\.678/)
  await click(p, 'Negociar')
  await p.getByRole('combobox', { name: 'Pagamento' }).selectOption('1')
  await click(p, 'Enviar proposta')
  await click(p, 'Aceitar contraproposta')
  await expect(p.getByRole('dialog')).toContainText('5% de desconto')
  await click(p, 'Fechar')
  await click(p, 'Estoque')
  await click(p, /^Comprar R\$/)
  await click(p, 'Fechar')
  await expect(p.locator('.hud strong')).toHaveText(/29\.678/)
  await click(p, 'Finanças')
  await click(p, 'Balanço')
  await expect(p.getByRole('dialog').getByText('Fornecedores').locator('b')).not.toHaveText(/R\$\s*0$/)
})
