# The ny command. Load it from ~/.zshrc or ~/.bashrc; ny init prints the line.
# A function that finds codenny next to this file, so it keeps working when
# Node or npm's global folder changes, and can move your terminal afterwards.
# Works in zsh and in bash (Git Bash on Windows).

_codenny_dir=$(cd "$(dirname "${BASH_SOURCE[0]:-${(%):-%x}}")" && pwd)

ny() {
  local cd_file code
  if [ ! -f "$_codenny_dir/dist/cli.js" ]; then
    echo "ny isn't built yet. Run: cd \"$_codenny_dir\" && npm install && npm run build" >&2
    return 1
  fi
  cd_file=$(mktemp) || return
  CODENNY_CD_FILE="$cd_file" node "$_codenny_dir/dist/cli.js" "$@"
  code=$?
  [ -s "$cd_file" ] && cd "$(cat "$cd_file")"
  rm -f "$cd_file"
  return $code
}
