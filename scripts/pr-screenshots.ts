// PR に貼る before / after のスクリーンショットを撮る
// before は base（既定は origin/master）のビルド、after は今の作業ツリーのビルド。同じ viewport・同じ条件で撮る
//
// 使い方: bun scripts/pr-screenshots.ts <名前> [--path <ページ>] [--selector <セレクタ>] [--base <ref>]
//   <名前>      出力のファイル名に使う（例: footer）
//   --path      /profile/ からのページのパス（既定: ./）
//   --selector  その要素だけを撮る（Playwright のセレクタ。例: 'footer'、'.card-content:has-text("将棋盤")'）。
//               なければページ全体を撮る
//   --base      before にする ref（既定: origin/master。origin/ で始まるときは、先に fetch する）
//
// 出力: .pr-screenshots/<名前>-<viewport>-before.png / -after.png（viewport は mobile・desktop）
// port はテストのサーバーと同じ 4401 + 枠（.worktree-slot。本体の clone は枠 0）
import { spawn, spawnSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { type Browser, chromium } from '@playwright/test'

const { values, positionals } = parseArgs({
  args: process.argv.slice(2),
  allowPositionals: true,
  options: {
    path: { type: 'string', default: './' },
    selector: { type: 'string' },
    base: { type: 'string', default: 'origin/master' },
  },
})

const name = positionals[0]

if (!name) {
  console.error(
    'usage: bun scripts/pr-screenshots.ts <name> [--path <page>] [--selector <selector>] [--base <ref>]',
  )
  process.exit(1)
}

const ROOT = resolve(import.meta.dir, '..')
const OUT = join(ROOT, '.pr-screenshots')
const SLOT = existsSync(join(ROOT, '.worktree-slot'))
  ? Number(readFileSync(join(ROOT, '.worktree-slot'), 'utf8').trim())
  : 0
const PORT = 4401 + SLOT

const viewports = [
  { name: 'mobile', width: 375, height: 800 },
  { name: 'desktop', width: 1280, height: 800 },
]

const run = (cmd: string, args: string[], cwd: string) => {
  const result = spawnSync(cmd, args, { cwd, stdio: 'inherit' })

  if (result.status !== 0) {
    throw new Error(`failed: ${cmd} ${args.join(' ')}（${cwd}）`)
  }
}

const build = (cwd: string, outDir: string) =>
  run('bun', ['--bun', 'astro', 'build', '--outDir', outDir], cwd)

// base の ref を一時ディレクトリに書き出して build する（git worktree は使わない）
const buildBase = (ref: string, outDir: string) => {
  // 手元の追跡ブランチが古いと、before が今の base とずれるので、先に最新にする
  if (ref.startsWith('origin/')) {
    run('git', ['fetch', 'origin', ref.slice('origin/'.length)], ROOT)
  }

  const dir = mkdtempSync(join(tmpdir(), 'pr-screenshots-'))

  try {
    const archive = spawnSync('git', ['archive', ref], {
      cwd: ROOT,
      maxBuffer: 1024 * 1024 * 1024,
    })

    if (archive.status !== 0) {
      throw new Error(`git archive ${ref} に失敗した: ${archive.stderr}`)
    }

    const tar = spawnSync('tar', ['-x', '-C', dir], { input: archive.stdout })

    if (tar.status !== 0) {
      throw new Error(`tar に失敗した: ${tar.stderr}`)
    }

    // 依存は今の作業ツリーのものを使う（base と依存が違うと、before が base の本当の見た目とずれうる）
    symlinkSync(join(ROOT, 'node_modules'), join(dir, 'node_modules'))
    build(dir, outDir)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

// VRT と同じく、スクロールするまで opacity: 0 のカードを表示した状態にする
const SHOW_FADE_IN = `
  .history-card-fade-in, .skill-card-fade-in {
    opacity: 1 !important;
    animation: none !important;
  }
`

const capture = async (browser: Browser, dist: string, label: string) => {
  const server = spawn('bun', ['tests/serve.ts', dist, String(PORT)], {
    cwd: ROOT,
    stdio: 'ignore',
  })

  try {
    const url = new URL(
      values.path,
      `http://localhost:${PORT}/profile/`,
    ).toString()

    for (let i = 0; ; i++) {
      try {
        await fetch(url)
        break
      } catch (e) {
        if (i >= 50) throw e
        await Bun.sleep(100)
      }
    }

    for (const viewport of viewports) {
      const context = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
        reducedMotion: 'reduce',
      })
      const page = await context.newPage()

      await page.goto(url, { waitUntil: 'load' })
      await page.addStyleTag({ content: SHOW_FADE_IN })
      // loading="lazy" の画像も読み込んでから撮る
      await page.evaluate(async () => {
        const images = [...document.querySelectorAll('img')]
        for (const img of images) {
          img.loading = 'eager'
        }
        await Promise.all(
          images.map((img) =>
            img.complete
              ? null
              : new Promise((r) =>
                  img.addEventListener('load', r, { once: true }),
                ),
          ),
        )
        await document.fonts.ready
      })

      const file = join(OUT, `${name}-${viewport.name}-${label}.png`)
      const options = { path: file, animations: 'disabled' } as const

      if (values.selector) {
        await page.locator(values.selector).first().screenshot(options)
      } else {
        await page.screenshot({ ...options, fullPage: true })
      }

      console.log(file)
      await context.close()
    }
  } finally {
    // 次のビルドを同じ port で配信するので、止まるまで待つ
    const exited = new Promise((r) => server.once('exit', r))
    server.kill()
    await exited
  }
}

mkdirSync(OUT, { recursive: true })

const work = mkdtempSync(join(tmpdir(), 'pr-screenshots-dist-'))

try {
  const beforeDist = join(work, 'before')
  const afterDist = join(work, 'after')

  buildBase(values.base, beforeDist)
  build(ROOT, afterDist)

  const browser = await chromium.launch()

  try {
    await capture(browser, beforeDist, 'before')
    await capture(browser, afterDist, 'after')
  } finally {
    await browser.close()
  }
} finally {
  rmSync(work, { recursive: true, force: true })
}
