#!/bin/bash
# setup.sh で作ったワークツリーを消す。
# 使い方: scripts/worktree/teardown.sh <ブランチ名>
# - commit していない変更があれば、消さずに止まる
# - ブランチが origin/master にマージ済み（rebase でのマージも含む）なら、ローカルのブランチも消す。まだなら残す
# macOS の bash 3.2 で動くように書く。
set -euo pipefail

[[ $# -eq 1 ]] || {
	sed -n '2,/^# macOS/p' "$0" >&2
	exit 1
}
branch="$1"

main=$(git worktree list --porcelain | sed -n '1s/^worktree //p')
dir="$(dirname "$main")/${branch//\//-}"
[[ "$dir" == "$main" ]] && {
	echo "本体の clone は消さない: $dir" >&2
	exit 1
}

git -C "$main" fetch -q origin
# setup.sh が書いた枠のファイルは、変更として扱わずに消す
rm -f "$dir/.worktree-slot"
git -C "$main" worktree remove "$dir"
echo "ワークツリーを消した: $dir"

# マージ済みかは、ブランチの commit がすべて同じ変更として origin/master にあるかで見る。
# rebase でマージすると commit の SHA が変わるため、merge-base --is-ancestor では見分けられない。
# git cherry は、origin/master に同じ変更（patch-id）がある commit を「-」、ない commit を「+」で出す
if ! cherry=$(git -C "$main" cherry origin/master "$branch"); then
	echo "ブランチは残した: ${branch}（マージ済みか調べられなかった）" >&2
	exit 1
fi
if ! grep -q '^+' <<<"$cherry"; then
	git -C "$main" branch -q -D "$branch"
	echo "ブランチを消した: ${branch}（origin/master にマージ済み）"
else
	echo "ブランチは残した: ${branch}（origin/master に入っていない commit がある）"
fi
