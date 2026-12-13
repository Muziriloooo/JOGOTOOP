import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { decode } from '../src/persistence/save'
import { networkBalance } from '../src/systems/network'
import { statement } from '../src/systems/accounting'

const click = (p: Page, name: string | RegExp) =>
  p.getByRole('button', { name, exact: true }).first().click()
async function open(p: Page, save = 'Grupo-Ipe') {
  await p.goto('/')
  await click(p, 'Carregar jogo')
  await p.locator('input[type=file]').setInputFiles('examples/' + save + '.json')
  await click(p, 'Exterior')
  return p.getByRole('dialog')
}
async function backup(p: Page) {
  await click(p, 'Fechar')
  await click(p, 'Menu')
  const download = p.waitForEvent('download')
  await click(p, 'Exportar')
  return decode(JSON.parse(await readFile(await (await download).path(), 'utf8')))
}
test('escolhe rota no mapa, trava câmbio na exportação e entrega a importação', async ({ page: p }) => {
  const d = await open(p)
  await click(p, 'Rota • Estados Unidos')
  await expect(d).toContainText('São Paulo ↔ Miami')
  await d.getByText('Histórico do câmbio • 30 dias').click()
  await expect(d.getByRole('img', { name: /Histórico de USD/ })).toBeVisible()
  await click(p, 'Cotar exportação')
  await d.getByLabel('Travar câmbio').check()
  await click(p, 'Confirmar exportação')
  await click(p, 'Rota • Chile')
  await click(p, 'Importar')
  await d.getByLabel('Produto da matriz').selectOption('2')
  await d.getByLabel('Unidades').fill('50')
  await click(p, 'Confirmar importação')
  await expect(d).toContainText('Importação • Santiago')
  await click(p, 'Fechar')
  await click(p, 'Entregas')
  await expect(d).toContainText('Importação • Chile')
  await click(p, 'Avançar até a próxima entrega')
  await click(p, 'Exterior')
  await click(p, 'Avançar até a chegada')
  await expect(d).toContainText('Travado')
  const g = await backup(p)
  expect(g.world).toMatchObject({
    imported: 50,
    exported: 30,
    locked: 1,
    incoming: null,
    outgoing: null,
  })
  expect(g.book.balances.receivable).toBe(0)
})
test('abre filial, manda estoque, delega reposição e revoga após retomar', async ({ page: p }) => {
  const d = await open(p)
  await click(p, 'Filiais')
  await click(p, /^Abrir filial • Buenos Aires/)
  await d.getByLabel('Enviar unidades').fill('15')
  await click(p, /Enviar da matriz/)
  await d.getByLabel('Preço da filial').selectOption('110')
  await click(p, 'Conselho')
  await d.getByLabel('Seu cargo').selectOption('1')
  await click(p, /Fundar conselho/)
  await click(p, /Contratar Caio Vidal/)
  await click(p, 'Aprovar reposição diária')
  await expect(d).toContainText('Delegação ativa')
  await click(p, 'Fechar')
  await click(p, 'Menu')
  await click(p, 'Salvar e voltar ao início')
  await p.reload()
  await click(p, 'Continuar')
  await click(p, 'Exterior')
  await click(p, 'Conselho')
  await click(p, 'Revogar delegação')
  await expect(d).toContainText('Delegação revogada')
  const g = await backup(p)
  expect(g.world.board).toMatchObject({ role: 1, director: 1, mandate: null })
  expect(g.world.offices[0]).toMatchObject({ percent: 110, cargo: { qty: 15 } })
})
test('HTML portátil sem rede, três chegadas, venda externa e consolidação', async ({ page: p }) => {
  const html = await readFile('dist/Business-Empire.html')
  const requests: string[] = []
  await p.route('**/*', (r) => {
    if (r.request().isNavigationRequest()) return r.fulfill({ body: html, contentType: 'text/html' })
    requests.push(r.request().url())
    return r.abort()
  })
  const d = await open(p, 'Ipe-Global')
  for (let n = 0; n < 3; n++) await click(p, 'Avançar até a chegada')
  await expect(d).toContainText('Importação • Argentina')
  await expect(d).toContainText('Exportação • Estados Unidos')
  await click(p, 'Filiais')
  await expect(d).toContainText('Buenos Aires • 10 vendas')
  await click(p, 'Ver balanços')
  await click(p, 'Balanço')
  await expect(d.getByText('Ativo total').locator('b')).toHaveText(
    await d.getByText('Passivo + PL').locator('b').innerText(),
  )
  await d.getByLabel('Visão financeira').selectOption('10')
  await expect(d).toContainText('Filial internacional')
  const g = await backup(p)
  expect(statement(networkBalance(g)).assets).toBe(2461847)
  expect(requests).toEqual([])
})
