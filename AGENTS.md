# Profile

個人のプロフィールページ（https://nek0meshi.github.io/profile/）。Astro で作っている。作り直しの計画と、その後の課題は `plans/astro-rebuild.md` にある。過去の版（v1〜v3）のコードは tag `v3-final` にある。

## コマンド

ツールのバージョンは proto（`.prototools`）で固定している。

- `bun install`: 依存を入れる
- `bun run dev`: dev サーバー（http://localhost:4321/profile/）
- `bun run build`: `dist/` に静的なファイルを出力する
- `bun run check`: `astro check`（型検査）
- `bun run lint` / `bun run lint:fix`: Biome（lint と整形）
- `bun run test:vrt`: build して、Playwright で基準のスクリーンショットと画素まで比べる（VRT）
  - 基準は commit していない。見た目を変える前に `bun run test:vrt:baseline` で作る
  - 初めて動かすときは `bunx playwright install chromium` も要る
- `bun run test:e2e`: build して、Playwright で動き（ライトボックス・メニュー・フェードインなど）を確かめる
- `bun scripts/pr-screenshots.ts <名前> [--path <ページ>] [--selector <セレクタ>] [--base <ref>]`: PR に貼る before / after のスクリーンショットを撮る
  - before は `origin/master`（撮る前に fetch する。`--base` で変えられる）のビルド、after は今の作業ツリーのビルド。どちらもモバイル（375px）とデスクトップ（1280px）で、アニメーションを止めて撮る
  - `--selector` を付けると、その要素だけを撮る（例: `--selector footer`、`--selector '.link-card:has-text("将棋盤")'`）。なければページ全体
  - 出力は `.pr-screenshots/<名前>-<mobile|desktop>-<before|after>.png`（commit しない）
- `bun scripts/check-self-contained.ts`: エージェントの定義・スクリプト・CI・AGENTS.md が、repo の外（個人の環境の道具・設定・スキル）に依存していないかを確かめる。CI でも動く

## 構成

- `src/pages/`: ページ
- `src/layouts/`: レイアウト（meta・OG のタグ）
- `src/components/`: セクションごとの `.astro` と、React の island（`.tsx`）
- `src/scripts/`: ブラウザで動く小さなスクリプト（フェードインなど）
- `scripts/`: 手元で使うスクリプト（写真を縮める、OG 画像を作る、PR に貼るスクリーンショットを撮る）
  - `scripts/worktree/`: ワークツリーを作る・消す
  - `scripts/agents/`: 管理のセッションと作業のセッションが使う見張りと設定（`wait-change.sh`・`wait-pr.sh`・`config`）
- `.claude/agents/`: issue を進めるセッションの定義（`issue-manager`・`issue-worker`）と、作業のセッションが呼ぶレビュー担当のサブエージェント（`pr-reviewer`）
- `src/content/`: 経歴・スキル・作品・写真のデータ
- `src/assets/`: 画像（`<Image>` で最適化する）
- `src/styles/global.css`: Tailwind の読み込みと `@theme`
- `public/`: 加工せずに配信するファイル（favicon など）

## 決まり

- 対象はモダンブラウザ。レスポンシブにする（モバイル・タブレット・デスクトップ）
- コンポーネントは `.astro` を基本にし、動く部分だけを React の island にする
- 経歴・スキル・作品・写真は `src/content/*.yaml` に書き、コンポーネントに埋め込まない。表示の順は YAML に書いた順で、読むときは `src/content.ts` の `getOrderedData` を使う（`getCollection` は id の順に返す）
- 画像は `src/assets/` に置き、`<Image>` で表示する
- 写真は `bun scripts/resize-photos.ts <ファイル>... --out <ディレクトリ>` で縮めてから足す（長辺 2400px、JPEG の品質 85、EXIF を残す）。原本は commit しない
- 色などのトークンは `src/styles/global.css` の `@theme` に置く
- アニメーションは控えめにし、`prefers-reduced-motion` のときは止める
- アクセシビリティに配慮する（リンクは `<a href>`、ボタンは `<button>`、`:focus-visible` を消さない）
- 依存は `bun add`（開発用は `bun add -d`）で足す。`package.json` を手で編集しない
- 実装のたびに `bun run lint:fix` を実行する
- 見た目が変わる PR には、before / after のスクリーンショットを貼る
  1. `bun scripts/pr-screenshots.ts` で撮る。変わる所が小さいときは、`--selector` でその所だけを撮る
  2. PR の本文に before / after の表を書き、画像は `![<説明>](./.pr-screenshots/<ファイル名>)` で参照する
  3. `gh pr edit <番号> --body-file <本文> --attach ./.pr-screenshots/<ファイル名> ...` で貼る。`--attach` で上げた画像の URL に、本文の参照が自動で書き換わる（gh 2.99 以降が要る）
- エージェントの定義（`.claude/agents/`）・スクリプト・CI・この文書は、repo の中のファイルと、`.prototools` のツール・`gh`・`git`・`jq`・`claude` だけで動くように書く。個人の環境にある道具・設定・スキルを参照しない
  - 要るものは repo の中に置く（手順は `.claude/agents/`、見張りは `scripts/agents/`、PR の本文の形は `.github/pull_request_template.md`）
  - 例外は herdr だけ（管理のセッションが作業のセッションを起動するのに使う）。例外を足すときは、`scripts/check-self-contained.ts` の `ALLOW` に理由と一緒に足す
  - 守れているかは `bun scripts/check-self-contained.ts` が確かめる。ただし、repo の外のパス・個人の設定の置き場の名前・スキル・知っている道具の名前で探すだけなので、それ以外の依存は見逃す

## Git

- ブランチは `master` から切り、PR で `master` にマージする（`develop` や `release/` のブランチは使わない）
- ブランチ名の接頭辞は Git Flow の命名に `chore/` を足した4つ
  - `feature/`: 機能の追加・変更
  - `bugfix/`: 不具合の修正
  - `hotfix/`: 公開中のページの急ぎの修正
  - `chore/`: 依存の更新、設定、ドキュメントなど、上の3つに当たらないもの
- issue から作るブランチは、接頭辞の後に issue の番号を入れる: `<接頭辞>/<issue の番号>-<内容>`（例: `bugfix/12-footer-year`）
- コミットメッセージは Conventional Commits にする。type は英語、説明は日本語で書く（例: `feat: 写真のライトボックスを追加`）
  - type は `feat`・`fix`・`docs`・`style`・`refactor`・`perf`・`test`・`chore`・`ci`・`build`
- PR は squash せずにマージする。ブランチのコミットがそのまま `master` に残るので、各コミットを上の形式で書く
- 作業は、`scripts/worktree/setup.sh <ブランチ名>` で作ったワークツリーで行う。本体の clone ではファイルを変えない。`git worktree add` を直接使わない
  - ワークツリーは、本体の clone と同じ階層の `<ブランチ名の / を - にしたもの>` にできる
  - setup.sh は、ワークツリーに枠の番号を割り当てる（`.worktree-slot`）。port は枠から決まる: dev・preview は 4321 + 枠、テストのサーバーは 4401 + 枠（本体の clone は枠 0）
  - 終わったら `scripts/worktree/teardown.sh <ブランチ名>` で消す

## issue

- 改善や修正は、1件1課題の issue にする（テンプレート `.github/ISSUE_TEMPLATE/task.md`。目的・やること・やらないこと・受け入れ条件）
- 状態はラベルで持つ
  - `status: discussion`: 方針を話している
  - `status: ready`: 方針が決まり、作業のセッションが着手してよい。付けるのはユーザー
  - `status: in-progress`: 作業のセッションが進めている
  - `status: blocked`: 作業のセッションが聞きたいことがある（issue のコメントにある）。着手の前でも途中でも付く。ユーザーが答えたら `status: ready` に戻す
- 管理のセッション（本体の clone で `claude --agent issue-manager`。モデルは Sonnet）が `status: ready` の issue を見つけ、issue ごとに作業のセッション（`claude --agent issue-worker '#<番号> を進めて'`）を起動する。PR の本文には `Closes #<番号>` を書く
