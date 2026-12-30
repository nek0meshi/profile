#!/bin/bash
# 管理のセッションが待つためのスクリプト。issue と PR の状態が変わるまで待ち、変わったら差を出して終わる。
# 使い方: scripts/agents/wait-change.sh
# - 見るもの: status: のラベルが付いた open の issue（番号とラベル）、直近の PR のうち issue を閉じるもの（番号・状態・閉じる issue）
# - 前回の状態は .agents/snapshot.json に置く。初めて動かしたときは、今の状態を出して終わる
# - 間隔は scripts/agents/config の INTERVAL
# macOS の bash 3.2 で動くように書く。
set -uo pipefail
cd "$(dirname "$0")/../.."
# shellcheck source=config
source scripts/agents/config
mkdir -p .agents
snap=.agents/snapshot.json

take() {
	local issues prs
	issues=$(gh issue list --state open --limit 100 --json number,title,labels \
		--jq '[.[] | {number, title, status: ([.labels[].name | select(startswith("status: "))] | sort)} | select(.status | length > 0)] | sort_by(.number)') || return 1
	prs=$(gh pr list --state all --limit 30 --json number,state,headRefName,closingIssuesReferences \
		--jq '[.[] | {number, state, branch: .headRefName, closes: [.closingIssuesReferences[].number]} | select(.closes | length > 0)] | sort_by(.number)') || return 1
	jq -nS --argjson i "$issues" --argjson p "$prs" '{issues: $i, prs: $p}'
}

if [[ ! -f "$snap" ]]; then
	take >"$snap" || exit 1
	echo "初めての確認。今の状態:"
	cat "$snap"
	exit 0
fi

while true; do
	if now=$(take); then
		if ! diff -q <(echo "$now") "$snap" >/dev/null; then
			echo "変わった（- が前回、+ が今）:"
			diff -u "$snap" <(echo "$now") | tail -n +3
			echo "$now" >"$snap"
			exit 0
		fi
	else
		echo "gh で取れなかった。$INTERVAL 秒後に試し直す" >&2
	fi
	sleep "$INTERVAL"
done
