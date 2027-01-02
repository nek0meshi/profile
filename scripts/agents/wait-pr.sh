#!/bin/bash
# 作業のセッションが PR を見張るためのスクリプト。PR の状態が変わるまで待ち、変わったら差を出して終わる。
# 使い方: scripts/agents/wait-pr.sh <PR の番号>
# - 見るもの: PR の状態（open・merged・closed）、レビュー（誰の・どの状態）、コメントと行へのコメント（id と書いた人）、
#   CI の結果（check ごとの結果。終わっていないものは pending）
# - 中身（コメントの本文など）は出さない。差を見たら gh pr view <番号> --comments や gh api で読む
# - 前回の状態は .agents/pr-<番号>.json に置く。初めて動かしたときは、今の状態を置いて待ち始める
# - PR がマージされたか閉じられたら、差を出して終わる（それより後は見張らない）
# - 間隔は scripts/agents/config の PR_INTERVAL
# macOS の bash 3.2 で動くように書く。
set -uo pipefail
cd "$(dirname "$0")/../.."
# shellcheck source=config
source scripts/agents/config

pr=${1:-}
if [[ ! "$pr" =~ ^[0-9]+$ ]]; then
	echo "usage: scripts/agents/wait-pr.sh <PR の番号>" >&2
	exit 2
fi

mkdir -p .agents
snap=.agents/pr-$pr.json

take() {
	local view inline
	view=$(gh pr view "$pr" --json state,reviews,comments,statusCheckRollup --jq '{
		state,
		reviews: [.reviews[] | {id, author: .author.login, state}],
		comments: [.comments[] | {id, author: .author.login}],
		checks: ([.statusCheckRollup[] | {
			name: (.name // .context),
			result: ((.conclusion // .state // "") | if . == "" or . == "PENDING" or . == "EXPECTED" then "pending" else . end)
		}] | sort_by(.name))
	}') || return 1
	inline=$(gh api "repos/{owner}/{repo}/pulls/$pr/comments" --paginate \
		--jq '.[] | {id, author: .user.login, in_reply_to: .in_reply_to_id}' | jq -s .) || return 1
	jq -nS --argjson v "$view" --argjson i "$inline" '$v + {inline_comments: $i}'
}

if [[ ! -f "$snap" ]]; then
	take >"$snap" || exit 1
	echo "PR #$pr を見張り始めた。今の状態:"
	cat "$snap"
fi

while true; do
	if now=$(take); then
		if ! diff -q <(echo "$now") "$snap" >/dev/null; then
			echo "PR #$pr が変わった（- が前回、+ が今）:"
			diff -u "$snap" <(echo "$now") | tail -n +3
			echo "$now" >"$snap"
			exit 0
		fi
	else
		echo "gh で取れなかった。$PR_INTERVAL 秒後に試し直す" >&2
	fi
	sleep "$PR_INTERVAL"
done
