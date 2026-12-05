#!/usr/bin/env bash
# PreToolUse guard for Bash. Reads the tool call JSON on stdin.
# Exit 2 blocks the command and shows stderr to the agent.
set -uo pipefail
input=$(cat)
cmd=$(printf '%s' "$input" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{process.stdout.write(JSON.parse(s).tool_input?.command??"")}catch{}})')
[ -z "$cmd" ] && exit 0

block() { echo "Blocked by .claude/hooks/guard-bash.sh: $1" >&2; exit 2; }

# 1. Agents never merge.
printf '%s' "$cmd" | grep -Eq 'gh +pr +merge' && block "agents never merge; Matt merges."
printf '%s' "$cmd" | grep -Eq 'gh +api .*pulls/[0-9]+/merge' && block "agents never merge; Matt merges."

# 2. Agents never push to main, and never force-push.
printf '%s' "$cmd" | grep -Eq 'git +push.*(:| )(refs/heads/)?(main|master)( |$)' && block "never push to main; open a pull request."
printf '%s' "$cmd" | grep -Eq 'git +push.*(--force([^-]|$)|-f( |$)|--force-with-lease)' && block "no force-pushes."

# 3. Agents never deploy or touch Vercel settings.
printf '%s' "$cmd" | grep -Eq '(^|[;&| ])(npx +)?vercel( |$)' && block "agents never deploy or change Vercel."

# 4. The test-edit-approved label is Matt's sign-off. Agents never add or remove it.
if printf '%s' "$cmd" | grep -Eiq 'test-edit-approved'; then
  printf '%s' "$cmd" | grep -Eiq -- '--(add|remove)-label|/labels|(^|[^a-z])gh[[:space:]]+label[[:space:]]' \
    && block "only Matt adds or removes the test-edit-approved label. Ask him on the PR."
fi

# 5. Never read env files through the shell.
printf '%s' "$cmd" | grep -Eq '(cat|less|more|head|tail|grep|sed|awk|source|\.) +[^|;&]*\.env(\.local|\.production)?( |$)' && block "never read .env files."

exit 0
