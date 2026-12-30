import { defineConfig } from '@playwright/test'

// VRT: v3 の画面を基準のスクリーンショットにし、Astro の画面と比べる
// - 基準を作る: bun run test:vrt:baseline（v3/.output/public を使う）
// - 比べる: bun run test:vrt（dist/ を使う）
const V3_PORT = 4400
const ASTRO_PORT = 4401

export default defineConfig({
  testDir: 'tests',
  // 2つのプロジェクトで同じ基準を使うため、パスにプロジェクト名を入れない
  snapshotPathTemplate: '{testDir}/__screenshots__/{arg}{ext}',
  reporter: [['list'], ['html', { open: 'never' }]],
  expect: {
    toHaveScreenshot: {
      maxDiffPixels: 0,
    },
  },
  projects: [
    {
      name: 'v3',
      // v3 は VRT の基準を作るためだけに使う
      testMatch: 'vrt.spec.ts',
      use: { baseURL: `http://localhost:${V3_PORT}/profile/` },
    },
    {
      name: 'astro',
      use: { baseURL: `http://localhost:${ASTRO_PORT}/profile/` },
    },
  ],
  webServer: [
    {
      command: `bun tests/serve.ts v3/.output/public ${V3_PORT}`,
      port: V3_PORT,
      reuseExistingServer: false,
    },
    {
      command: `bun tests/serve.ts dist ${ASTRO_PORT}`,
      port: ASTRO_PORT,
      reuseExistingServer: false,
    },
  ],
})
