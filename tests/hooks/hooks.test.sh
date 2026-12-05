#!/usr/bin/env bash
# Checks the guardrail hooks in .claude/hooks. Run: bash tests/hooks/hooks.test.sh
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
export CLAUDE_PROJECT_DIR="$ROOT"
pass=0; fail=0

bash_call() { printf '{"tool_name":"Bash","tool_input":{"command":%s}}' "$(node -e 'process.stdout.write(JSON.stringify(process.argv[1]))' "$1")"; }
edit_call() { printf '{"tool_name":"Edit","tool_input":{"file_path":"%s"}}' "$1"; }

expect() { # expect <block|allow> <hook> <json> <label>
  printf '%s' "$3" | bash "$ROOT/.claude/hooks/$2" 2>/dev/null; code=$?
  want=0; [ "$1" = block ] && want=2
  if [ "$code" = "$want" ]; then pass=$((pass+1)); echo "ok    $1  $4"; else fail=$((fail+1)); echo "FAIL  $1  $4 (exit $code)"; fi
}

B=guard-bash.sh
expect block $B "$(bash_call 'gh pr merge 12 --squash')" "gh pr merge"
expect block $B "$(bash_call 'gh api -X PUT repos/x/y/pulls/3/merge')" "merge via API"
expect block $B "$(bash_call 'git push origin main')" "push to main"
expect block $B "$(bash_call 'git push origin HEAD:main')" "push HEAD:main"
expect block $B "$(bash_call 'git push --force origin MFSITE-1-setup')" "force push"
expect block $B "$(bash_call 'npx vercel --prod')" "vercel deploy"
expect block $B "$(bash_call 'cat .env.local')" "read .env.local"
expect block $B "$(bash_call 'gh pr edit 4 --add-label test-edit-approved')" "add the sign-off label"
expect allow $B "$(bash_call 'git push -u origin MFSITE-1-setup')" "push a feature branch"
expect allow $B "$(bash_call 'npm test')" "run the checks"
expect allow $B "$(bash_call 'gh pr create --title "MFSITE-1: Setup" --body x')" "open a pull request"

P=guard-paths.sh
expect block $P "$(edit_call "$ROOT/tests/facts.test.mjs")" "edit an existing test"
expect block $P "$(edit_call "$ROOT/.env")" "write .env"
expect allow $P "$(edit_call "$ROOT/tests/new-check.test.mjs")" "add a new test file"
expect allow $P "$(edit_call "$ROOT/site/index.html")" "edit the page"

echo "$pass passed, $fail failed"
[ "$fail" = 0 ]
