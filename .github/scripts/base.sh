#!/usr/bin/env bash
# Prints the commit to compare this run with, and fetches it. Prints nothing to mean "run everything".
#   pull request   the branch it merges into (the first parent of GitHub's test merge)
#   push to main   the last commit on main where this workflow passed, so a change whose own run
#                  was cancelled or failed is still tested by the next one
#   by hand        nothing
set -uo pipefail
case ${GITHUB_EVENT_NAME:-} in
  pull_request) git rev-parse --verify -q 'HEAD^2' >/dev/null && git rev-parse 'HEAD^1' ;;
  push)
    file=${GITHUB_WORKFLOW_REF%@*}; file=${file##*/}
    sha=$(gh api "repos/$GITHUB_REPOSITORY/actions/workflows/$file/runs?branch=$GITHUB_REF_NAME&event=push&status=success&per_page=1" --jq '.workflow_runs[0].head_sha // empty') || exit 0
    [ -n "$sha" ] && git fetch -q --depth=1 origin "$sha" && echo "$sha" ;;
esac
exit 0
