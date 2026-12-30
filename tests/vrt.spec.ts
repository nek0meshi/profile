import { expect, type Page, test } from '@playwright/test'

const viewports = [
  { name: 'mobile', width: 375, height: 800 },
  { name: 'tablet', width: 800, height: 1000 },
  { name: 'desktop', width: 1280, height: 800 },
]

// v3 も Astro も、スクロールするまでカードが opacity: 0 のままなので、表示した状態で比べる
const SHOW_FADE_IN = `
  .history-card-fade-in, .skill-card-fade-in {
    opacity: 1 !important;
    animation: none !important;
  }
`

// 写真と作品の画像は Astro 側だけ縮めて変換しているので、画素は比べない。位置と大きさは比べる
const maskPhotos = (page: Page) => [
  page.locator('section:has(#photos) img'),
  page.locator('.card-content img'),
]

// loading="lazy" の画像も読み込んでから撮る
const loadAllImages = async (page: Page) => {
  await page.evaluate(async () => {
    const images = [...document.querySelectorAll('img')]
    for (const img of images) {
      img.loading = 'eager'
    }
    await Promise.all(
      images.map((img) =>
        img.complete
          ? null
          : new Promise((r) => img.addEventListener('load', r, { once: true })),
      ),
    )
  })
}

for (const viewport of viewports) {
  test(`トップページ（${viewport.name}）`, async ({ page }) => {
    await page.setViewportSize({
      width: viewport.width,
      height: viewport.height,
    })
    await page.goto('./', { waitUntil: 'load' })
    await page.addStyleTag({ content: SHOW_FADE_IN })
    await page.evaluate(() => document.fonts.ready)
    await loadAllImages(page)

    await expect(page).toHaveScreenshot(`top-${viewport.name}.png`, {
      fullPage: true,
      animations: 'disabled',
      mask: maskPhotos(page),
      timeout: 30_000,
    })
  })
}

test('スクロールしたあとのヘッダー（desktop）', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('./', { waitUntil: 'load' })
  await page.addStyleTag({ content: SHOW_FADE_IN })
  await page.mouse.wheel(0, 1200)
  await page.waitForFunction(() => window.scrollY >= 1200)
  // ヘッダーの背景の transition（1s）を待つ
  await page.waitForTimeout(1200)

  await expect(page).toHaveScreenshot('header-scrolled-desktop.png', {
    animations: 'disabled',
    mask: maskPhotos(page),
  })
})

test('メニューを開いた状態（mobile）', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 })
  await page.goto('./', { waitUntil: 'load' })
  await page.locator('nav a, nav button').click()
  // メニューの transition（0.5s）を待つ
  await page.waitForTimeout(800)

  await expect(page).toHaveScreenshot('nav-open-mobile.png', {
    animations: 'disabled',
  })
})

for (const viewport of [viewports[0], viewports[2]]) {
  test(`ライトボックス（${viewport.name}）`, async ({ page }) => {
    await page.setViewportSize({
      width: viewport.width,
      height: viewport.height,
    })
    await page.goto('./', { waitUntil: 'load' })
    const photo = page.locator('section:has(#photos) li img').nth(1)
    await photo.scrollIntoViewIfNeeded()
    // Astro の写真の一覧は、画面に入ってから動き出す（client:visible）
    await page.waitForTimeout(500)
    await photo.click()
    await page.waitForTimeout(800)

    await expect(page).toHaveScreenshot(`lightbox-${viewport.name}.png`, {
      animations: 'disabled',
      mask: maskPhotos(page),
    })
  })
}
