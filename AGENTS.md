# Profile

個人のプロフィールページ（https://nek0meshi.github.io/profile/）。Astro で作り直している途中で、計画と進み具合は `plans/astro-rebuild.md` にある。

## コマンド

ツールのバージョンは proto（`.prototools`）で固定している。

- `bun install`: 依存を入れる
- `bun run dev`: dev サーバー（http://localhost:4321/profile/）
- `bun run build`: `dist/` に静的なファイルを出力する
- `bun run check`: `astro check`（型検査）
- `bun run lint` / `bun run lint:fix`: Biome（lint と整形）

## 構成

- `src/pages/`: ページ
- `src/layouts/`: レイアウト（meta・OG のタグ）
- `src/components/`: セクションごとの `.astro` と、React の island（`.tsx`）
- `src/content/`: 経歴・スキル・作品・写真のデータ
- `src/assets/`: 画像（`<Image>` で最適化する）
- `src/styles/global.css`: Tailwind の読み込みと `@theme`
- `public/`: 加工せずに配信するファイル（favicon など）
- `v1/`〜`v3/`: 過去の版。作り直しの間は手を付けない。片付けで消す

## 決まり

- 対象はモダンブラウザ。レスポンシブにする（モバイル・タブレット・デスクトップ）
- コンポーネントは `.astro` を基本にし、動く部分だけを React の island にする
- 経歴・スキル・作品・写真は `src/content/` に書き、コンポーネントに埋め込まない
- 画像は `src/assets/` に置き、`<Image>` で表示する
- 色などのトークンは `src/styles/global.css` の `@theme` に置く
- アニメーションは控えめにし、`prefers-reduced-motion` のときは止める
- アクセシビリティに配慮する（リンクは `<a href>`、ボタンは `<button>`、`:focus-visible` を消さない）
- 依存は `bun add`（開発用は `bun add -d`）で足す。`package.json` を手で編集しない
- 実装のたびに `bun run lint:fix` を実行する
- 「2. 移植」の間は、見た目を v3 と同じに保つ（`plans/astro-rebuild.md`）

## Git

- ブランチは `master` から切り、PR で `master` にマージする（`develop` や `release/` のブランチは使わない）
- ブランチ名の接頭辞は Git Flow の命名に `chore/` を足した4つ
  - `feature/`: 機能の追加・変更
  - `bugfix/`: 不具合の修正
  - `hotfix/`: 公開中のページの急ぎの修正
  - `chore/`: 依存の更新、設定、ドキュメントなど、上の3つに当たらないもの
- コミットメッセージは Conventional Commits にする。type は英語、説明は日本語で書く（例: `feat: 写真のライトボックスを追加`）
  - type は `feat`・`fix`・`docs`・`style`・`refactor`・`perf`・`test`・`chore`・`ci`・`build`
- PR は squash せずにマージする。ブランチのコミットがそのまま `master` に残るので、各コミットを上の形式で書く
