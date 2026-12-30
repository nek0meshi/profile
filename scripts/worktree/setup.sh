#!/bin/bash
# 作業用のワークツリーを作る。
# 使い方: scripts/worktree/setup.sh <ブランチ名>
# - origin/master から <ブランチ名> を切り、本体の clone と同じ階層の <ブランチ名の / を - にしたもの> に置く
#   例: 本体が ~/private/profile/main なら、feature/foo → ~/private/profile/feature-foo
# - bun install を流す
# - 枠の番号（1 から）を、ほかのワークツリーと重ならないように選び、.worktree-slot に書く
#   port は枠の番号から決まる（本体の clone は枠 0）。astro.config.ts と playwright.config.ts が読む
#   - dev・preview: 4321 + 枠
#   - テストのサーバー: 4401 + 枠
# macOS の bash 3.2 で動くように書く。
set -euo pipefail

[[ $# -eq 1 ]] || {
	sed -n '2,/^# macOS/p' "$0" >&2
	exit 1
}
branch="$1"

# 本体の clone（git worktree list の先頭）
main=$(git worktree list --porcelain | sed -n '1s/^worktree //p')
dir="$(dirname "$main")/${branch//\//-}"
[[ -e "$dir" ]] && {
	echo "もうある: $dir" >&2
	exit 1
}

git -C "$main" fetch -q origin
git -C "$main" worktree add -q -b "$branch" "$dir" origin/master
# origin/master を追跡させない。誤って master に push しないため（push するときに -u で付ける）
git -C "$dir" branch -q --unset-upstream

# ほかのワークツリーの枠と、使われている port を避ける
used=" 0 "
while read -r wt; do
	f="$wt/.worktree-slot"
	if [[ -f "$f" ]]; then used="$used$(cat "$f") "; fi
done < <(git -C "$main" worktree list --porcelain | sed -n 's/^worktree //p')
busy() { lsof -iTCP:"$1" -sTCP:LISTEN >/dev/null 2>&1; }
slot=1
while [[ "$used" == *" $slot "* ]] || busy $((4321 + slot)) || busy $((4401 + slot)); do
	slot=$((slot + 1))
done
echo "$slot" >"$dir/.worktree-slot"

(cd "$dir" && bun install --frozen-lockfile >/dev/null)

echo "ワークツリー: $dir"
echo "ブランチ: ${branch}（origin/master から）"
echo "枠: ${slot}（dev・preview は http://localhost:$((4321 + slot))/profile/、テストは $((4401 + slot))）"
