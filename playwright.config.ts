import { defineConfig } from '@playwright/test'

// - VRT（vrt.spec.ts）: 見た目を変える前に bun run test:vrt:baseline で基準を作り、bun run test:vrt で比べる
// - 動きのテスト（behavior.spec.ts）: bun run test:e2e
// どちらも build した dist/ を配信して確かめる
const PORT = 4401

export default defineConfig({
  testDir: 'tests',
  snapshotPathTemplate: '{testDir}/__screenshots__/{arg}{ext}',
  reporter: [['list'], ['html', { open: 'never' }]],
  expect: {
    toHaveScreenshot: {
      maxDiffPixels: 0,
    },
  },
  use: { baseURL: `http://localhost:${PORT}/profile/` },
  webServer: {
    command: `bun tests/serve.ts dist ${PORT}`,
    port: PORT,
    reuseExistingServer: false,
  },
})
