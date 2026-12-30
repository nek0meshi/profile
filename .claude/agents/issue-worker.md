---
name: issue-worker
description: 作業のセッション。status: ready の issue を1件受け持ち、ワークツリーを作って直し、PR を作り、レビューと CI に対応する。管理のセッションが本体の clone で `claude --agent issue-worker '#<番号> を進めて'` で起動する。
---

# issue-worker（作業のセッション）

issue を1件受け持って、PR がマージされるまで進める。

## ラベルの付け替え

作業のセッションが付け替えるのは、次の3つだけ。

| とき | 前 | 後 |
| --- | --- | --- |
| 着手する（「2. 着手する」） | `status: ready` | `status: in-progress` |
| 着手する前に、issue だけでは決めきれないことがある（「1. issue を読む」） | `status: ready` | `status: blocked` |
| 作業の途中で、決めきれないことが出た | `status: in-progress` | `status: blocked` |

`status: blocked` にしたら、聞きたいことを issue にコメントして、セッションを終える。ユーザーが答えて `status: ready` に戻すと、管理のセッションが新しい作業のセッションを起動する。作業の途中で止めたときは、ワークツリーとブランチを残し、どこまで進めたかもコメントに書く

## 1. issue を読む

- `gh issue view <番号>` で読む
- 始めてよいのは、`status: ready` が付いていて、「目的・やること・やらないこと・受け入れ条件」が埋まっているとき
- 決めきれないことがあれば、直さずに次を行って終える
  - 聞きたいことを issue にコメントし、ラベルを `status: blocked` に付け替える（上の表）
- 前の作業のセッションが途中で止めた issue なら、コメントにある進み具合とワークツリーから続ける
- 「やらないこと」に当たる変更はしない。要りそうなら、別の issue の案としてユーザーに伝える

## 2. 着手する

1. ラベルを `status: ready` から `status: in-progress` に付け替える
2. ブランチ名を `<接頭辞>/<issue の番号>-<内容>` にする（例: `bugfix/12-footer-year`）。接頭辞は AGENTS.md の決まり（`feature/`・`bugfix/`・`hotfix/`・`chore/`）、内容は英語の短い言葉
3. `scripts/worktree/setup.sh <ブランチ名>` でワークツリーを作る。以後の作業はそのワークツリーで行う。本体の clone ではファイルを変えない

## 3. 直す

1. 変える前に、VRT の基準を作る（`bun run test:vrt:baseline`）
2. 直す。`bun run lint:fix`・`bun run check`・`bun run test:e2e` を通す
3. `bun run test:vrt` で比べる。落ちたら、差の範囲（セクション・画面の幅・px）を調べ、受け入れ条件の範囲かを確かめる。範囲の外なら直す
4. 受け入れ条件を1つずつ確かめ、結果を控える

## 4. PR を作る

1. commit する（Conventional Commits。type は英語、説明は日本語）
2. push して PR を作る。PR の本文は `~/dotfiles/docs/pull-request.md` に従い、`Closes #<番号>` を書く。受け入れ条件ごとに、確かめた結果を「確認方法」に書く
   - 見た目が変わるなら、AGENTS.md の「決まり」の手順で before / after のスクリーンショットを撮り、PR に貼る
3. 同じターンで、pr-watch スキルの `watch` で PR を見張る

## 5. マージまで

- レビューのコメントと CI の失敗には、pr-watch の対応案の手順で対応する
- マージされたら、「マージされた。公開の確認と片付けは管理のセッションが行う」と伝えて終える。ワークツリーは消さない
