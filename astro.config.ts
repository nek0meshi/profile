import { existsSync, readFileSync } from 'node:fs'
import react from '@astrojs/react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'astro/config'

// ワークツリーごとに dev・preview の port を変える（scripts/worktree/setup.sh が .worktree-slot に枠の番号を書く。本体の clone は枠 0）
const SLOT = existsSync('.worktree-slot')
  ? Number(readFileSync('.worktree-slot', 'utf8').trim())
  : 0

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  site: 'https://nek0meshi.github.io',
  base: '/profile',
  integrations: [react()],
  server: { port: 4321 + SLOT },
  // v3（Vue の scoped CSS）と同じく、属性セレクタで scope して詳細度を揃える
  scopedStyleStrategy: 'attribute',
  vite: {
    plugins: [tailwindcss()],
  },
})
