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
  - 済: 「1. 雛形」〜「4. 切り替え」。2026-12-30 に PR #44 をマージし、Astro のサイトを公開した
  - 未: 「5. 片付け」（ブランチ `chore/cleanup-v1-v3`）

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
│   ├── content.config.ts  # zod でスキーマを定義する（content.ts は YAML の順に並べる関数）
│   ├── content/           # history.yaml, skills.yaml, skill-others.yaml, works.yaml, photos.yaml
│   ├── assets/            # hero.jpg, photos/, links/（<Image> で最適化する）
│   ├── layouts/Base.astro # meta・OG のタグ
│   ├── components/        # セクションごとの *.astro、AppHeader.tsx（メニュー）、Photos.tsx（ライトボックス）
│   ├── styles/global.css  # Tailwind と @theme
│   └── pages/index.astro
├── public/                # favicon, icon, og.png。片付けの後は凍結した v1・v3 も置く
├── playwright.config.ts
├── tests/                 # vrt.spec.ts、serve.ts（/profile/ の下で配信するサーバー）
├── plans/                 # このドキュメント
└── v1/ v2/ v3/            # 片付けで消す
```

- 写真は「2. 移植」で縮めた（「2. 移植」の結果）。「3.」で `src/assets/photos/` に移す
- 移行の間は v1〜v3 と Astro のサイトの設定ファイルが直下に並ぶ。Biome と TypeScript の対象から `v1/`〜`v3/` を外す
- `docs/` は使わない。今のデプロイ（`.github/workflows/pages.yml` と `Makefile`）が、`docs/` を build の出力先にしたり消したりしているため

## 進め方

1つのブランチ（`chore/astro-scaffold`）で進め、段階ごとに commit する。

### 1. 雛形

- 雛形を作る（Astro・React・Tailwind・Bun・Biome・proto）
- CI で lint を動かす
- AI 向けの指示（CLAUDE.md など）を書く（「AI 向けの指示」の節）
- 終わったと判断する条件: `bun run dev`・`bun run build`・`bun run lint` が通る

### 2. 移植

- v3 のセクション（Header・Hero・About・History・Skills・Links・Photos・Footer）を、見た目を変えずに Astro に移す
- VRT を用意し、v3 と Astro のサイトを画面の幅ごと（スマートフォン・タブレット・デスクトップ）に比べる
- 終わったと判断する条件: すべての幅で、VRT で v3 との差がない
- 結果（2026-12-30）: VRT の7件（トップページの3つの幅、スクロールしたあとのヘッダー、モバイルのメニュー、ライトボックスの2つの幅）で、v3 と画素まで一致した（`maxDiffPixels: 0`）
  - v3 のクラス名と DOM の構造を保った。Vue の scoped CSS と詳細度を揃えるため、`scopedStyleStrategy: 'attribute'` にした
  - v3 の CSS は Tailwind v3（layer なし）が前提なので、`global.css` の v3 の CSS は `@layer base` に入れ、Tailwind v4 の utilities が勝つようにした
  - `<html lang="ja">` を付けると、経歴の説明文の折り返しが v3 と変わった。v3 には `lang` がないので外した。付けるのは「その後の課題」に回す
  - 作品・ロゴの画像は、v3 と同じく `public/` から加工せずに配信している。ヒーロー画像だけは `src/assets/` から読み込んでいる（加工はしない）
  - 写真は `scripts/resize-photos.ts` で縮めてから `public/photos/` に置いた（6000x4000 → 2400x1600、12 枚で 97MB → 5.3MB）。v3 との画素の差が出るので、VRT では写真を mask している。長辺を 2400px にしたのは、3:2 の縦横比がずれず、表示の高さが v3 と一致するため（2560px では 2560x1707 になり、表示が 1px ずれた）
  - v3 のままの不具合: モバイルのメニューを開くと、ヒーローの見出しがメニューの上に透けて重なる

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
- 移植の間だけ外した Biome の a11y のルール（`biome.json` の `overrides`）を戻す。`useHtmlLang` は `lang` を付けるまで外したままにする
- 終わったと判断する条件: VRT で v3 との差がない（画像の部分を除く）
- 結果（2026-12-30）: VRT の7件が通った（写真と作品の画像は mask）。動きのテスト（`tests/behavior.spec.ts`、8件）も足して通った
  - 内容は `src/content/*.yaml` に移した。`getCollection` は id の順に返すので、loader で YAML の順を `order` として持たせ、`src/content.ts` の `getOrderedData` で並べている
  - 画像: 作品の画像と写真は `src/assets/` に移して WebP に変換した。写真の一覧は 600px と 1200px、ライトボックスは 2400px。ヒーロー画像は背景なので `getImage` で WebP にした
    - 写真の幅は、3:2 の縦横比が整数で保てる幅にした（400px にすると 400x267 になり、表示の高さが 0.3px ずれた）
  - 出力の容量は 5.2MB（v3 は 103MB）。JS は 244KB で、大半はヘッダーと写真の island が使う React
  - 写真の island は `client:idle` にした。`client:visible` だと、Tab で写真に移ってすぐ Enter を押したときに、まだ動いていなかった
  - ナビのリンクは `<a href="#…">` と `.section-title` の `scroll-margin-top: 80px` にし、v3 の JS のスクロールをやめた。スムーズスクロールは `prefers-reduced-motion: no-preference` のときだけ
  - メニューは、閉じている間に `inert` を付け、Esc でも閉じるようにした
  - ライトボックスは `<dialog>` にし、Esc と左右の矢印キーで操作できるようにした
  - フェードインは `IntersectionObserver` にした（`src/scripts/fade-in.ts`）。v3 と違い、読み込んだ時点で画面に入っているカードも表示される
  - OG 画像は `scripts/make-og-image.ts` でヒーロー画像に名前を重ねて作った（`public/og.jpg`）

### 4. 切り替え

- デプロイを `actions/deploy-pages` に変え、`gh-pages` ブランチへの force push をやめる（`.github/workflows/pages.yml`）
- Dependabot を入れる（`.github/dependabot.yml`。bun と GitHub Actions を、週1回、それぞれまとめて1つの PR に）
- v1 の配信をやめ、作品の一覧から「Profile v1」を消す（2026-12-30 に決めた。「v1〜v3 の扱い」の節）
  - そのため、トップページの VRT は v3 と一致しなくなった（LINKS のカード1枚分だけ短い）。v3 との比較は「3.」までで役目を終えた
- 公開する手順
  1. push して PR を作る
  2. リポジトリの持ち主が、Settings → Pages の配信元を「Deploy from a branch」から「GitHub Actions」に変える
  3. リポジトリの持ち主が、PR を master にマージする。マージで `pages.yml` が動いて公開される
- 終わったと判断する条件: `https://nek0meshi.github.io/profile/` で Astro のサイトが表示される
- 結果（2026-12-30）: PR #44 をマージし、`pages.yml` の build と deploy が通って公開された。モバイルとデスクトップの幅で、読み込みのエラーがないことを確かめた
  - Pages の配信元を「GitHub Actions」に変えた。使われなくなった `gh-pages` ブランチは消した
  - Netlify の GitHub App がこのリポジトリにつながっていて、PR ごとにプレビューを作っていた。使っていなかったので外した
  - Dependabot の初回で、PR が2件できた。TypeScript 7 への更新（#46）は、`@astrojs/check` が対応するまで入れない。扱いは後で決める

### 5. 片付け

公開して問題がないと確かめた後に行う。Astro のサイトに問題が出たときに、すぐ v3 に戻せるようにするため。

- tag `v3-final` を打つ（「v1〜v3 の扱い」の節）
- `v1/`〜`v3/`、`Makefile`、`v2-ci.yml`・`v3-ci.yml` を消す
- README を Astro のサイトに合わせる
- 終わったと判断する条件: CI とデプロイが Astro のサイトだけを build する

## v1〜v3 の扱い

- 作業の間は v1〜v3 に手を付けない
- 片付けで、次を行う
  1. tag `v3-final` を打つ。v1〜v3 のコードへのリンク先にする
  2. ソースを消す。git の履歴と tag から戻せる
  3. README のリンクを tag の URL に変える
- v1〜v3 は、build 済みのファイルを凍結して配信することはしない（2026-12-30 に決めた）
  - v1 は「4. 切り替え」で配信をやめ、作品の一覧からも消した
  - v3 は出力が 103MB あり、大半が原本の写真なので、置くと写真を縮めた方針と食い違う。コードは tag から見られる
  - v2 は、切り替えの前から配信されていなかった
- VRT は、v3 と比べる代わりに、Astro のサイト自身の画面を基準にする。見た目を変える前に基準を作り直し、変えたくない所が変わっていないかを確かめる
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

- `<html lang="ja">` を付ける（日本語の折り返しとフォントの選び方が変わる）
- モバイルのメニューの上に、ヒーローの見出しが透けて重なる不具合を直す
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
