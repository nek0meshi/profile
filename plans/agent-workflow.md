# issue と agent で改善を進める仕組み（下書き）

## 要点

- 目的: 人の判断が要る課題はこのセッション（議論）で決め、決まったものから agent が1件ずつ別のセッションで進める
- 現在地
  - 済: 進め方を決めた（2026-12-30）
  - 済: ⓪ の仕組みを作った（ブランチ `chore/agent-workflow`）。setup.sh・teardown.sh と port の割り当て、見張りのスクリプトの初回を手元で確かめた
  - 未: ⓪ をマージする。ラベルを作り、課題を issue にする。管理のセッションを起動する

## 決めたこと

| 項目 | 決定 |
| --- | --- |
| 課題の置き場所 | GitHub の issue。1件1課題 |
| 状態 | ラベル `status: discussion` → `status: ready` → `status: in-progress`。聞きたいことがあれば `status: blocked` |
| `status: ready` を付けるのは | ユーザー |
| 管理のセッション | 1つ。`status: ready` の issue と PR のマージを見張り、作業のセッションを起動し、公開の確認と片付けをする。中身は読まない |
| 作業のセッション | issue ごとに1つ。herdr の新しいタブで、本体の clone のディレクトリで起動する。ワークツリーを作って直し、PR を作り、レビューと CI に対応する。マージされたら終える |
| 並行の上限 | 2件（`scripts/agents/config` の `MAX_WORKERS`） |
| 確認 | 今は、ワークツリーの作成・commit・push・PR の作成をその都度確認する。緩めるかは、何件か回してから決める |
| 待ち方 | 待つのはスクリプトに任せ、変わったときだけ Claude を起こす |
| 置き場所 | 本体の clone を `~/private/profile/main` に移し、ワークツリーは `~/private/profile/<ブランチ名>` に置く |
| port | setup.sh がワークツリーに枠の番号を割り当てる。dev・preview は 4321 + 枠、テストは 4401 + 枠（本体は枠 0） |

## ⓪ で作るもの（ブランチ `chore/agent-workflow`）

| ファイル | 中身 |
| --- | --- |
| `scripts/worktree/setup.sh <ブランチ名>` | `git fetch` し、origin/master から `../<ブランチ名の / を - にしたもの>` にワークツリーを作る。`bun install` を流す。ほかのワークツリーと重ならない枠の番号を 1 から選び、`.worktree-slot` に書く |
| `scripts/worktree/teardown.sh <ブランチ名>` | ワークツリーを消す。ブランチがマージ済みならローカルのブランチも消す |
| `astro.config.ts`・`playwright.config.ts` | `.worktree-slot` の枠から port を決める。dev・preview は 4321 + 枠、テストは 4401 + 枠（ファイルがなければ枠 0） |
| `.gitignore` | `.worktree-slot` と `.agents/`（管理のセッションの状態）を足す |
| `.github/ISSUE_TEMPLATE/task.md` | 目的・やること・やらないこと・受け入れ条件 |
| `scripts/agents/config` | `MAX_WORKERS=2`、見張りの間隔（5分） |
| `scripts/agents/wait-change.sh` | `status:` のラベルの付いた issue と、issue を閉じる PR の状態を数分おきに見る。前回の記録（`.agents/snapshot.json`）から変わったら、差を出して終わる |
| `.claude/agents/issue-manager.md` | 管理のセッションの定義。モデルは Sonnet、道具は Bash と Read だけ。本体の clone で `claude --agent issue-manager` で起動する |
| `.claude/agents/issue-worker.md` | 作業のセッションの定義。モデルは指定しない。`claude --agent issue-worker '#<番号> を進めて'` |
| `AGENTS.md` | ワークツリーは setup.sh で作る、本体の clone ではファイルを変えない、issue とラベルの決まり |

ラベルの作成（`gh label create` で4つ）は、⓪ をマージしたあとに行う。

### 本体の clone を移す手順

⓪ をマージしたあと、`~/private/profile` で動いている Claude のセッションを全部閉じてから、ユーザーが行う。

```sh
cd ~/private
mv profile profile-main
mkdir profile
mv profile-main profile/main
mv chore-agent-workflow profile/   # ⓪ のワークツリーが残っていれば
cd profile/main && git worktree repair ../chore-agent-workflow
# メモリを新しい場所に移す
mv ~/.claude/projects/-Users-yushiw-private-profile/memory ~/.claude/projects/-Users-yushiw-private-profile-main/
```

- 今までの会話は、新しい場所からは `/resume` に出てこない見込み（推測）

### 管理のセッションの手順（`.claude/agents/issue-manager.md`）

1. `scripts/agents/wait-change.sh` をバックグラウンドで動かす。終わったら差を読み、下の対応をしてから、また動かす
2. `status: ready` の issue があり、作業中が `MAX_WORKERS` より少なければ、herdr の新しいタブで `claude --agent issue-worker '#<番号> を進めて'` を起動し、`.agents/workers.json` に記録する（issue・ブランチ・ワークツリー・起動した時刻）
3. PR がマージされたら、master の「Pages」の run を `gh run watch` で見張り、公開されたページが 200 で返ることを確かめる。そのあと `teardown.sh` で片付ける
4. ユーザーに聞かれたら、`.agents/workers.json` と issue の一覧から進み具合を表にする

### 作業のセッションの手順（`.claude/agents/issue-worker.md`）

1. issue を読む。4つの章が埋まっていない、または読んでも決めきれないことがあれば、issue にコメントで聞き、`status: blocked` にして終える。作業の途中で決めきれないことが出たときも同じ（`status: in-progress` → `status: blocked`）
2. `status: in-progress` にする
3. `scripts/worktree/setup.sh <ブランチ名>` でワークツリーを作る（ブランチ名は `<接頭辞>/<issue の番号>-<内容>`）
4. VRT の基準を作り（`bun run test:vrt:baseline`）、直し、`lint:fix`・`check`・`test:e2e`・`test:vrt` を通す。VRT が落ちたら、差が受け入れ条件の範囲かを確かめる
5. commit・push して PR を作る。PR の本文に `Closes #<番号>` を書く
6. `scripts/agents/wait-pr.sh` で PR を見張り、レビューと CI の失敗に対応する。マージされたら終える

## 課題の issue（下書き）

### 状態 `status: ready`（作業のセッションに任せられる）

#### 1. 作品の一覧の誤字と、フッターの年を直す

目的
- 表示の誤りをなくす

やること
- 作品の一覧（`src/content/works.yaml`）の「TypeScriptやVue3のの学習」を「TypeScriptやVue3の学習」にする
- フッター（`src/components/AppFooter.astro`）の「©︎ 2021-2025」の終わりの年を、build したときの年にする。始まりの 2021 はそのまま

やらないこと
- スキルの「実務N年」の更新（別の issue）
- 期間の「〜」と「~」のそろえ（別の issue）

受け入れ条件
- 上の2か所が直っている
- VRT で変わるのは、作品の一覧の該当の行とフッターだけ

#### 2. `<html lang="ja">` を付け、モバイルのメニューに見出しが透ける不具合を直す

目的
- 日本語のページとして正しく扱われるようにする
- モバイルでメニューを開いたときに、メニューが読めるようにする

やること
- `src/layouts/Base.astro` の `<html>` に `lang="ja"` を付け、`biome.json` で `useHtmlLang` を外している override を消す
- モバイルの幅でメニューを開くと、ヒーローの見出し（YUSHI WATANABE）がメニューの上に透けて重なる。原因を確かめてから直す

やらないこと
- ほかの見た目の調整

受け入れ条件
- メニューを開いたとき、ヒーローの見出しが見えない
- `lang` による折り返しやフォントの変化は受け入れる。VRT で変わったセクションと画面の幅を、PR の本文に書く

#### 4. ヒーロー画像を画面の幅に合った大きさで読む

目的
- モバイルで、要るより大きな画像を読まないようにする

やること
- `src/components/HeroSection.astro` の背景の画像を、画面の幅に合わせた複数の大きさにし、合うものを読むようにする（`image-set()` など）

やらないこと
- 見た目の変更

受け入れ条件
- VRT が7件とも一致する
- モバイルの幅で読む画像が、今より小さい（大きさを PR の本文に書く）

### 状態 `status: discussion`（このセッションで決める）

#### 3. CI で動きのテストも走らせる

目的
- ライトボックスやメニューの動きが壊れたら、PR の時点で気づけるようにする

やること
- `.github/workflows/ci.yml` で `bun run test:e2e` を走らせる。Playwright の Chromium を入れる

やらないこと
- VRT を CI で走らせること（基準を commit していないため）

受け入れ条件
- PR の CI で、動きのテストの8件が通る

#### 5. スキルの「実務N年」を自動で更新する

目的
- 年が変わるたびに、スキルの年数を手で直さなくて済むようにする

やること
- 未定。案: `src/content/skills.yaml` に、スキルごとの始まりの年月を持たせ、build したときに年数を計算する

やらないこと
- スキルの文言の見直し（「経歴とスキルを最新にする」の issue）

受け入れ条件
- 未定（始まりの年月を決めてから書く）

#### 6. 期間の表記の「〜」と「~」をそろえる

目的
- 経歴の期間の表記をそろえる

やること
- 未定。今は `src/content/history.yaml` に「〜」と「~」が混ざっている。どちらにそろえるかを決める

やらないこと
- 期間の中身の変更

受け入れ条件
- 未定

#### 7. 経歴とスキルを最新にする

目的
- 2024/09 以降の経歴を載せ、スキルの文言を今に合わせる

やること
- 未定。足す経歴と、見直すスキルを決める

やらないこと
- 見た目の変更

受け入れ条件
- 未定

#### 8. Twitter のリンクとロゴを X にする

目的
- 今の名前とロゴに合わせる

やること
- 未定。フッターのリンクとロゴを X のものにするかを決める（ロゴは X の利用の決まりに従う）

やらないこと
- ほかの SNS のリンクの変更

受け入れ条件
- 未定

#### 9. 写真に alt を付ける

目的
- 画面読み上げで、写真の中身が分かるようにする

やること
- 未定。Claude が写真を見て下書きを作り、ユーザーが言葉を決める（`src/content/photos.yaml` の `alt`）

やらないこと
- 写真の入れ替え

受け入れ条件
- 未定

#### 10. TypeScript 7 への更新（#46）の扱いを決める

目的
- Dependabot が、入れられない更新の PR を作り続けないようにする

やること
- 未定。案: `@astrojs/check` が TypeScript 7 に対応するまで、`dependabot.yml` で 7 系を外し、#46 を閉じる

やらないこと
- TypeScript 7 への更新そのもの

受け入れ条件
- 未定
