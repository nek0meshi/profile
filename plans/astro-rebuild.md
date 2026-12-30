# プロフィールページの作り直し（Astro）

## 要点

- 目的: プロフィールページ（現在は v3、Nuxt 3）を Astro で作り直す。次の3つを満たす
  - 表示を軽くする: JS をほぼ配信せず、画像を最適化する
  - 更新しやすくする: 経歴・スキル・作品・写真を、データとしてコードから分ける
  - 運用の手間を減らす: デプロイを簡単にし、依存の更新を自動化し、v1〜v3 の build をやめる
- 範囲
  - 扱う: 見た目を v3 と同じにした作り直し、見た目の変わらない改善、デプロイの切り替え、v1〜v3 の片付け、AI 向けの指示（CLAUDE.md など）
  - 扱わない: 見た目の改善、内容（経歴・スキル・リンク）の更新。どちらも「その後の課題」に回す
- 現在地
  - 済: 方針（スタック・置き場所・ホスティング・進め方・Git の運用）を決めた。「1. 雛形」の作業をした（ブランチ `chore/astro-scaffold`、未 commit）
  - 未: 「2. 移植」以降

## 決定事項

| 項目 | 決定 | 理由 |
| --- | --- | --- |
| フレームワーク | Astro 7（静的出力） | 内容がほぼ静的なので、JS を配信しない Astro が合う。`<Image>` で画像を最適化できる |
| 動く部分（island） | React | ライトボックスとハンバーガーメニューだけに使う |
| CSS | Tailwind CSS v4（`@tailwindcss/vite`） | 情報と利用者が多く、無難。色などのトークンは `@theme` に置く |
| ランタイム・パッケージ管理 | Bun | |
| lint・format | Biome | ESLint と Prettier を1つにまとめる |
| ツールのバージョン | proto（`.prototools`） | 手元の環境が proto に統一されているため（初めは mise にしたが、手元では mise を無効にしていた） |
| 置き場所 | リポジトリの直下 | v1〜v3 は最後に消すので、`v4/` に分ける必要がない |
| ホスティング | GitHub Pages のまま。デプロイは `actions/deploy-pages` に変える | 移すことで得られるもの（PR ごとのプレビュー、ヘッダーの設定）は、今は要らない |
| 依存の更新 | Dependabot（週1回、まとめて1つの PR） | GitHub に組み込まれていて、設定が少ない |
| Git の運用 | `master` から切ったブランチを PR でマージする。ブランチ名は Git Flow の命名（`feature/`・`bugfix/`・`hotfix/`）に `chore/` を足す。コミットは Conventional Commits（説明は日本語） | ブランチ名は Git Flow の命名が広く浸透している。コミットの形式は Conventional Commits が広く使われている。詳細は `AGENTS.md` |
| 見た目の確認 | Playwright で v3 とスクリーンショットを比べる（VRT） | 見た目を変えずに作り直したことを確かめる |

## 構成

```
/
├── .prototools
├── package.json / bun.lock
├── astro.config.ts        # site, base: '/profile/', React, Tailwind
├── biome.json             # v1/〜v3/ を対象から外す
├── src/
│   ├── content.config.ts  # zod でスキーマを定義する
│   ├── content/           # history.yaml, skills.yaml, works.yaml, photos.yaml
│   ├── assets/            # hero.jpg, photos/, links/（<Image> で最適化する）
│   ├── layouts/Base.astro # meta・OG のタグ
│   ├── components/        # セクションごとの *.astro、Lightbox.tsx、NavMenu.tsx
│   ├── styles/global.css  # Tailwind と @theme
│   └── pages/index.astro
├── public/                # favicon, icon, og.png。片付けの後は凍結した v1・v3 も置く
├── tests/vrt.spec.ts
├── plans/                 # このドキュメント
└── v1/ v2/ v3/            # 片付けで消す
```

- 写真は `v3/public/photos/` から `src/assets/photos/` に移す。中身が同じファイルなので、git の容量は増えない
- 移行の間は v1〜v3 と Astro のサイトの設定ファイルが直下に並ぶ。Biome と TypeScript の対象から `v1/`〜`v3/` を外す
- `docs/` は使わない。今のデプロイ（`.github/workflows/pages.yml` と `Makefile`）が、`docs/` を build の出力先にしたり消したりしているため

## 進め方

ブランチと PR を段階ごとに分ける。

### 1. 雛形

- 雛形を作る（Astro・React・Tailwind・Bun・Biome・proto）
- CI で lint を動かす
- AI 向けの指示（CLAUDE.md など）を書く（「AI 向けの指示」の節）
- 終わったと判断する条件: `bun run dev`・`bun run build`・`bun run lint` が通る

### 2. 移植

- v3 のセクション（Header・Hero・About・History・Skills・Links・Photos・Footer）を、見た目を変えずに Astro に移す
- VRT を用意し、v3 と Astro のサイトを画面の幅ごと（スマートフォン・タブレット・デスクトップ）に比べる
- 終わったと判断する条件: すべての幅で、VRT で v3 との差がない

### 3. 見た目の変わらない改善

- 内容（経歴・スキル・作品・写真）を Content Collections に分ける
- `<Image>` で画像を最適化する（AVIF/WebP・srcset・lazy・width/height）
  - 圧縮で画素がわずかに変わるので、VRT では画像の部分のしきい値を緩めるか、比べる対象から外す
- アクセシビリティ
  - ナビを `<a href="#…">` と `scroll-margin-top` で書く（今は `<a @click>` と JS のスクロールで、キーボードで操作できない）
  - ハンバーガーメニューを `<button aria-expanded>` にする
  - `:focus-visible` の表示を付ける（フォーカスしたときだけ見た目が変わる）
- ライトボックスを `<dialog>` で書く
- フェードインを `IntersectionObserver` で書き、`prefers-reduced-motion` のときは動きを止める（今は各コンポーネントが `scroll` イベントを張っている）
- meta と OG のタグを付ける（OG 画像は手で作った1枚）
- 終わったと判断する条件: VRT で v3 との差がない（画像の部分を除く）

### 4. 切り替え

- デプロイを `actions/deploy-pages` に変え、`gh-pages` ブランチへの force push をやめる
- Dependabot を入れる
- 公開する
- 終わったと判断する条件: `https://nek0meshi.github.io/profile/` で Astro のサイトが表示される

### 5. 片付け

公開して問題がないと確かめた後に行う。Astro のサイトに問題が出たときに、すぐ v3 に戻せるようにするため。

- v1 と v3 を凍結する（「v1〜v3 の扱い」の節）
- `v1/`〜`v3/`、`Makefile`、`v2-ci.yml`・`v3-ci.yml` を消す
- README を Astro のサイトに合わせる
- 終わったと判断する条件: CI とデプロイが Astro のサイトだけを build する

## v1〜v3 の扱い

- 作業の間は v1〜v3 に手を付けない
- 片付けで、次を行う
  1. tag `v3-final` を打つ。v1〜v3 のコードへのリンク先にする
  2. v1 と v3 の build 済みのファイルを、`public/v1/`・`public/v3/` に置いて凍結する。URL は `/profile/v1/`・`/profile/v3/` にする
     - 各ページに `<meta name="robots" content="noindex">` を入れ、古い経歴が検索に出ないようにする
     - v1 は今も `/profile/v1/` で公開されていて、作品の一覧（`v3/components/page-parts/LinksSection.vue`）からリンクされている。また v1 は Node 16（サポート終了済み、`v1/.tool-versions`）で build していて、build を続けるといちばん壊れやすい
  3. ソースを消す。git の履歴と tag から戻せる
  4. 作品の一覧と README のリンクを、凍結したページか tag の URL に変える
- v2 は今のデプロイで build されておらず、配信されていない（`.github/workflows/pages.yml`）。凍結しない
- 写真（`v3/public/photos/`、97MB）は git の履歴に残るので、ソースを消してもリポジトリは軽くならない。履歴の書き換えはしない

## AI 向けの指示（CLAUDE.md・rules）

作り直す前は、Cursor 向けのルールが `.cursor/rules/` に4つあった（Vue・SCSS・npm が前提）。Cursor は今後使わないので、方針を `AGENTS.md` に移して `.cursor/` を消した。

- `AGENTS.md` を正とし、`CLAUDE.md` は `@AGENTS.md` の1行で読み込む。Claude Code の動作は `CLAUDE.md` に書いたときと変わらず、Codex など `AGENTS.md` を読むエージェントにも同じ指示が届く
- `.claude/rules/`（パスごとのルール）はこの規模では作らない
- 書いた時期は「1. 雛形」の最後。コマンドとディレクトリが決まってからでないと書けないため

### `AGENTS.md` に書く内容

- コマンド: `bun run dev`・`build`・`lint`・`lint:fix`・`test:vrt`
- 構成: 上の「構成」の節の要約と、このドキュメントへのリンク
- 決まり
  - コンポーネントは `.astro` を基本にし、動く部分だけ React の island にする
  - 経歴・スキル・作品・写真は `src/content/` に書き、コンポーネントに埋め込まない
  - 画像は `src/assets/` に置き、`<Image>` で表示する
  - 色などのトークンは `src/styles/global.css` の `@theme` に置く
  - 依存は `bun add` で足す。`package.json` を手で編集しない
  - 実装のたびに `bun run lint:fix` を実行する
  - 移植の間は VRT で v3 との差がないことを確かめる
- `develop.md` から引き継ぐ方針: モダンブラウザが対象、レスポンシブ、アニメーションは控えめ、アクセシビリティに配慮する

## 未確認の事項

- 確かめた: Astro を Bun（`bun --bun astro`）で動かしても、build・dev・`astro check`・sharp による画像の最適化が動く（2026-12-30、Bun 1.5.0・Astro 7.5.5）
  - `astro add` は、`src/styles/` がないと `mkdir` で失敗した。先にディレクトリを作れば通る
  - TypeScript は 6 系にした。`@astrojs/check` が 7 系に対応していない（peerDependencies が `^5.0.0 || ^6.0.0`）
- 確かめた: Biome（2.6.12）は、`html.experimentalFullSupportEnabled` と `html.formatter.enabled` を有効にすると、`.astro` の frontmatter とテンプレートを整形する。frontmatter には JS の設定（シングルクォート・セミコロンなし）が効く。frontmatter の lint もする
  - 実験的な扱いなので、移植でテンプレートを書くときに整形の結果を見る。壊れる例が出たら、`.astro` だけ Prettier と `prettier-plugin-astro` で整形する
- `actions/deploy-pages` に切り替えるには、リポジトリの Pages の設定（配信元を、ブランチから GitHub Actions に）を変える必要がある。リポジトリの持ち主が「4. 切り替え」で変える

## その後の課題

### 見た目の改善

- 見出しの大きさを `clamp()` で画面幅に合わせる
- 日本語の改行を整える（`text-wrap: balance`・`pretty`、`word-break: auto-phrase`）
- ヒーロー画像の srcset と、読み込み中の背景色

### 内容の修正

表示される文字が変わるので、VRT で v3 と比べ終えた後に行う。

- 実務の年数とフッターの年を、build 時に計算する
- 期間の表記の「〜」と「~」を揃える
- 誤字を直す（「Vue3のの学習」）

### 機能

- ダークモード
- View Transitions
- 写真のページを独立させ、EXIF を表示する
- 作品の詳細ページと、GitHub API による star 数などの表示
- はてなブログの RSS から最新記事を表示する
- OG 画像の自動生成
- 日英の2か国語
- Lighthouse CI

## 後で決めること

- 経歴を最新にするか（2024/09 以降）、スキルの文言を見直すか
- Twitter のリンクとロゴを X にするか
