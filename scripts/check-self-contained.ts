// repo の手順とスクリプトが、repo の外（個人の環境の道具・設定・スキル）に依存していないかを確かめる。CI で動かす
// 使い方: bun scripts/check-self-contained.ts
// - 見るのは、git で管理しているファイルのうち、エージェントの定義・スクリプト・CI・AGENTS.md
//   （plans/ は計画と記録の文書なので見ない）
// - 見つけたら、ファイル・行・理由を出して 1 で終わる
// - 依存を認めるものは ALLOW に足す。足すときは、なぜ認めるかを書く

import { readFileSync } from 'node:fs'

type Rule = { pattern: RegExp; reason: string; only?: RegExp }

const TARGETS =
  /^(\.claude\/|scripts\/|\.github\/|AGENTS\.md$|CLAUDE\.md$|package\.json$)/

const RULES: Rule[] = [
  { pattern: /~\/|\$HOME|\/Users\//, reason: 'repo の外のパスを参照している' },
  { pattern: /dotfiles/i, reason: '個人の dotfiles を参照している' },
  {
    pattern: /スキル|\bskills?\b/i,
    reason:
      'repo にないスキルに頼っている（repo に置くなら .claude/skills/ に置き、ALLOW に足す）',
    only: /^\.claude\/agents\//,
  },
  {
    // 個人の環境にある道具の名前（2027-01 時点）。手順に書くと、その道具のない環境で動かない
    // herdr は依存を認めているので入れない（ALLOW も参照）
    pattern: /pr-watch|\binbox\b|yomiyasu|\bcritl?\b/i,
    reason: '個人の環境にある道具に頼っている',
  },
]

const ALLOW: { pattern: RegExp; reason: string }[] = [
  // 作業のセッションを新しいタブで起動するのに herdr を使う。2027-01 に、今は herdr への依存を認めると決めた
  { pattern: /~\/\.local\/bin\/herdr-run/, reason: 'herdr' },
  // 写真を縮めるスクリプトの使い方の例。手元の写真のパスを渡すだけで、依存ではない
  { pattern: /^\/\/ 例: .*~\/Pictures\//, reason: '使い方の例' },
]

const SELF = 'scripts/check-self-contained.ts'

// まだ commit していないファイルも見る（手元で動かしたとき）
const files = Bun.spawnSync([
  'git',
  'ls-files',
  '--cached',
  '--others',
  '--exclude-standard',
])
  .stdout.toString()
  .split('\n')
  .filter((f) => f && f !== SELF && TARGETS.test(f))

const found: string[] = []

for (const file of files) {
  const lines = readFileSync(file, 'utf8').split('\n')
  lines.forEach((line, i) => {
    if (ALLOW.some((a) => a.pattern.test(line.trim()))) {
      return
    }
    for (const rule of RULES) {
      if (rule.only && !rule.only.test(file)) {
        continue
      }
      if (rule.pattern.test(line)) {
        found.push(`${file}:${i + 1}: ${rule.reason}\n  ${line.trim()}`)
      }
    }
  })
}

if (found.length > 0) {
  console.error(
    `repo の外への依存が ${found.length} か所ある（AGENTS.md の「決まり」を参照）:\n`,
  )
  console.error(found.join('\n'))
  process.exit(1)
}

console.log(`repo の外への依存はない（${files.length} ファイルを確かめた）`)
