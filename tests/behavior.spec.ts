import { expect, type Page, test } from '@playwright/test'

// 動きのテスト。見た目は vrt.spec.ts で確かめる
// island が動き出すまで待つ（動き出すと ssr 属性が外れる）
const waitForIslands = async (page: Page) => {
  await page.waitForFunction(
    () => document.querySelectorAll('astro-island[ssr]').length === 0,
  )
}

test('写真が photos.yaml の順に並ぶ', async ({ page }) => {
  await page.goto('./')
  const srcs = await page
    .locator('section:has(#photos) li img')
    .evaluateAll((imgs) => imgs.map((img) => (img as HTMLImageElement).src))

  expect(srcs).toHaveLength(9)
  expect(srcs[0]).toContain('DSC03381')
  expect(srcs[1]).toContain('DSC04099')
  expect(srcs[8]).toContain('DSC00278')
})

test('写真の alt が、一覧のボタンの名前と拡大した写真に入る', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('./')
  const thumbs = page.getByRole('button', { name: /拡大する/ })
  await expect(thumbs).toHaveCount(9)
  await expect(thumbs.first()).toHaveAccessibleName('花畑（1/9、拡大する）')
  await expect(thumbs.last()).toHaveAccessibleName(
    'ヴィクトリア・ピークの夕景（9/9、拡大する）',
  )

  await thumbs.nth(1).scrollIntoViewIfNeeded()
  await thumbs.nth(1).click()
  await expect(page.locator('dialog img')).toHaveAttribute(
    'alt',
    'シャボン玉が舞う公園',
  )
})

test('ライトボックスを、クリック・矢印キー・Esc で操作できる', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('./')
  const thumbs = page.getByRole('button', { name: /拡大する/ })
  await thumbs.first().scrollIntoViewIfNeeded()
  await thumbs.first().click()

  const dialog = page.locator('dialog')
  await expect(dialog).toBeVisible()
  await expect(dialog.locator('img')).toHaveAttribute('src', /DSC03381/)

  await page.keyboard.press('ArrowRight')
  await expect(dialog.locator('img')).toHaveAttribute('src', /DSC04099/)
  await page.keyboard.press('ArrowLeft')
  await expect(dialog.locator('img')).toHaveAttribute('src', /DSC03381/)
  // 最初の写真より前には戻らない
  await page.keyboard.press('ArrowLeft')
  await expect(dialog.locator('img')).toHaveAttribute('src', /DSC03381/)

  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
})

test('ライトボックスは、写真の外のクリックで閉じ、写真のクリックでは閉じない', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('./')
  const thumb = page.getByRole('button', { name: /拡大する/ }).nth(2)
  await thumb.scrollIntoViewIfNeeded()
  await thumb.click()

  const dialog = page.locator('dialog')
  await dialog.locator('img').click()
  await page.waitForTimeout(700)
  await expect(dialog).toBeVisible()

  await page.mouse.click(640, 10)
  await expect(dialog).toBeHidden()
})

test('キーボードで写真を開ける', async ({ page }) => {
  await page.goto('./')
  await waitForIslands(page)
  const thumb = page.getByRole('button', { name: /拡大する/ }).first()
  await thumb.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('dialog')).toBeVisible()
})

test('ヘッダーのリンクで、見出しがヘッダーに隠れない位置へ移る', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./')
  await page
    .locator('header ul')
    .first()
    .getByRole('link', { name: 'SKILLS' })
    .click()

  await expect(page).toHaveURL(/#skills$/)
  const top = await page
    .locator('#skills')
    .evaluate((e) => e.getBoundingClientRect().top)
  expect(Math.round(top)).toBe(80)
})

test('モバイルのメニューを、ボタンで開き、Esc とリンクで閉じる', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 800 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./')
  const button = page.getByRole('button', { name: 'メニュー' })
  const menu = page.locator(
    `[id="${await button.getAttribute('aria-controls')}"]`,
  )

  await expect(button).toHaveAttribute('aria-expanded', 'false')
  // 閉じている間は、メニューのリンクにフォーカスが移らない
  await expect(menu).toHaveAttribute('inert')

  await button.click()
  await expect(button).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('Escape')
  await expect(button).toHaveAttribute('aria-expanded', 'false')

  await button.click()
  await expect(menu).not.toHaveAttribute('inert')
  await menu.getByRole('link', { name: 'HISTORY' }).click()
  await expect(button).toHaveAttribute('aria-expanded', 'false')
  await expect(page).toHaveURL(/#history$/)
})

test('カードは画面に入るとフェードインする', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('./')
  const card = page.locator('.skill-card-fade-in').first()

  await expect(card).not.toHaveClass(/show/)
  await card.scrollIntoViewIfNeeded()
  await expect(card).toHaveClass(/show/)
})

test('動きを減らす設定では、フェードインせずに表示する', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./')
  const opacity = await page
    .locator('.skill-card-fade-in')
    .first()
    .evaluate((e) => getComputedStyle(e).opacity)
  expect(opacity).toBe('1')
})
