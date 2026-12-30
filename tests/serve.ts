// VRT 用の静的なサーバー。GitHub Pages と同じく /profile/ の下で配信する
// 使い方: bun tests/serve.ts <ディレクトリ> <ポート>
import { join, normalize } from 'node:path'

const [dir, port] = process.argv.slice(2)

if (!dir || !port) {
  console.error('usage: bun tests/serve.ts <dir> <port>')
  process.exit(1)
}

const BASE = '/profile'

Bun.serve({
  port: Number(port),
  async fetch(req) {
    const { pathname } = new URL(req.url)

    if (!pathname.startsWith(BASE)) {
      return new Response('Not Found', { status: 404 })
    }

    let rel = normalize(decodeURIComponent(pathname.slice(BASE.length)))

    if (rel.includes('..')) {
      return new Response('Bad Request', { status: 400 })
    }

    if (rel === '' || rel.endsWith('/')) {
      rel = join(rel, 'index.html')
    }

    const file = Bun.file(join(dir, rel))

    if (!(await file.exists())) {
      return new Response('Not Found', { status: 404 })
    }

    return new Response(file)
  },
})

console.log(`serving ${dir} at http://localhost:${port}${BASE}/`)
