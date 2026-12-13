// Package the current single-entry Vite build for local desktop browsers.
import { readFileSync, writeFileSync } from 'node:fs'
import { extname } from 'node:path'
const read = (path) => readFileSync('dist' + path, 'utf8')
const mime = {
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
}
function data(path) {
  const type = mime[extname(path)]
  if (!type) throw Error('Formato desconhecido: ' + path)
  return 'data:' + type + ';base64,' + readFileSync('dist' + path).toString('base64')
}
const deps = [
  'react',
  'react-dom',
  'scheduler',
  'lucide-react',
  'zod',
  '@fontsource/barlow',
  '@fontsource/manrope',
]
const notices = deps
  .map((n) => n + '\n' + readFileSync('node_modules/' + n + '/LICENSE', 'utf8'))
  .join('\n\n')
const html = read('/index.html')
  .replace('href="/mark.svg"', () => 'href="' + data('/mark.svg') + '"')
  .replace(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/, (_, path) => {
    const css = read(path).replace(
      /url\(["']?(\/[^"')]+)["']?\)/g,
      (_, file) => 'url(' + data(file) + ')',
    )
    return '<style>' + css + '</style>'
  })
  .replace(
    /<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/,
    (_, path) =>
      '<script type="module">' + read(path).replace(/<\/script/gi, '<\\/script') + '</script>',
  )
  .replace(
    '</body>',
    () => '<pre hidden>' + notices.replaceAll('&', '&amp;').replaceAll('<', '&lt;') + '</pre></body>',
  )
if (
  !html.includes('<style>') ||
  !html.includes('<script type="module">') ||
  html.includes('src="/assets/')
)
  throw Error('Verifique o formato da saída do Vite')
writeFileSync('dist/Business-Empire.html', html)
