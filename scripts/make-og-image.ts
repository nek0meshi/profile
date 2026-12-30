// OG 画像（public/og.jpg、1200x630）を、ヒーロー画像に名前を重ねて作る
// 使い方: bun scripts/make-og-image.ts
import sharp from 'sharp'

const WIDTH = 1200
const HEIGHT = 630

const text = Buffer.from(`
<svg width="${WIDTH}" height="${HEIGHT}" xmlns="http://www.w3.org/2000/svg">
  <text x="50%" y="50%" text-anchor="middle" dominant-baseline="middle"
    font-family="Courier New, monospace" font-size="96" font-weight="bold" fill="#fff">YUSHI WATANABE</text>
</svg>`)

await sharp('src/assets/hero.jpg')
  .resize(WIDTH, HEIGHT, { fit: 'cover' })
  .composite([{ input: text }])
  .jpeg({ quality: 85, mozjpeg: true })
  .toFile('public/og.jpg')

console.log('public/og.jpg')
