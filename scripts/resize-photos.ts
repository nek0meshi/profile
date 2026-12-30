// 写真を、配信に十分な大きさに縮める。EXIF と ICC プロファイルは残す
// 使い方: bun scripts/resize-photos.ts <入力のファイル>... --out <出力のディレクトリ>
// 例:     bun scripts/resize-photos.ts ~/Pictures/DSC09999.JPG --out public/photos
import { mkdir } from 'node:fs/promises'
import { basename, join } from 'node:path'
import sharp from 'sharp'

// 長辺の上限。ライトボックスで全画面に表示しても足りる大きさ。
// 3:2 の写真（6000x4000）が 2400x1600 になり、縦横比がずれない
const MAX_SIZE = 2400
const QUALITY = 85

const args = process.argv.slice(2)
const outIndex = args.indexOf('--out')

if (outIndex === -1 || !args[outIndex + 1] || outIndex === 0) {
  console.error(
    'usage: bun scripts/resize-photos.ts <files>... --out <directory>',
  )
  process.exit(1)
}

const outDir = args[outIndex + 1]
const inputs = args.filter((_, i) => i !== outIndex && i !== outIndex + 1)

await mkdir(outDir, { recursive: true })

for (const input of inputs) {
  // 同じファイルに書き戻せるよう、先にメモリに読み込む
  const source = await Bun.file(input).arrayBuffer()
  const output = join(outDir, basename(input))

  const info = await sharp(source)
    .rotate() // EXIF の向きに合わせる
    .resize(MAX_SIZE, MAX_SIZE, { fit: 'inside', withoutEnlargement: true })
    .keepExif()
    .keepIccProfile()
    .jpeg({ quality: QUALITY, mozjpeg: true })
    .toFile(output)

  console.log(
    `${output}: ${info.width}x${info.height}, ${Math.round(info.size / 1024)}KB`,
  )
}
