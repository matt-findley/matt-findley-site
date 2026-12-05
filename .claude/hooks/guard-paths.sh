#!/usr/bin/env bash
# PreToolUse guard for Edit/Write/MultiEdit. Reads the tool call JSON on stdin.
# Exit 2 blocks the edit and shows stderr to the agent.
set -uo pipefail
input=$(cat)
file=$(printf '%s' "$input" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{process.stdout.write(JSON.parse(s).tool_input?.file_path??"")}catch{}})')
[ -z "$file" ] && exit 0
root="${CLAUDE_PROJECT_DIR:-$(pwd)}"
rel="${file#"$root"/}"

block() { echo "Blocked by .claude/hooks/guard-paths.sh: $1" >&2; exit 2; }

# 1. Never write env files.
case "$rel" in
  .env|.env.*|*/.env|*/.env.*) block "never write $rel." ;;
esac

# 2. Existing tests may not be edited to make a change pass. New test files are fine.
#    Matt can allow it for one session by starting Claude Code with MFSITE_ALLOW_TEST_EDIT=1.
if [ "${MFSITE_ALLOW_TEST_EDIT:-}" != "1" ] && [ -f "$file" ]; then
  case "$rel" in
    tests/*|*.test.mjs|*.test.js|*.test.sh)
      block "$rel is an existing test. Add a new test file, or ask Matt in the PR if this test is wrong: he signs off with the test-edit-approved label, and CI's test-guard check enforces it." ;;
  esac
fi

exit 0
