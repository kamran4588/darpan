#!/usr/bin/env bash
# Runs the browser tests on the built app, two browsers at a time.
#   npm run build && npm test            every suite
#   bash tests/run.sh flowA:1546,817     one suite at one window size
set -u; cd "$(dirname "$0")/.."
win() { command -v cygpath >/dev/null && cygpath -m "$1" || echo "$1"; }
B="${BROWSER_PATH:-}"; for b in "/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" "/c/Program Files/Google/Chrome/Application/chrome.exe" "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" "$(command -v google-chrome chromium chromium-browser 2>/dev/null | head -1)"; do [ -z "$B" ] && [ -f "$b" ] && B="$b"; done
[ -n "$B" ] || { echo "No Edge or Chrome found. Set BROWSER_PATH."; exit 1; }
[ -f dist/index.html ] || { echo "Run npm run build first."; exit 1; }
PY=$(command -v python3 || command -v python); "$PY" tests/make.py || exit 1
TMP=$(mktemp -d); URL="file://$(win "$PWD" | sed 's/ /%20/g; s#^\([A-Za-z]:\)#/\1#')/tests/built.html"
drop() { for _ in 1 2 3 4; do rm -rf -- "$1" 2>/dev/null && return; sleep 1; done; }
trap 'drop "$TMP"' EXIT
# A browser now and then hangs at the start, so a suite that gives no answer in 50 seconds is tried once more.
one() {
  IFS=: read -r suite size <<< "$1"; r=
  for _ in 1 2; do
    d=$(mktemp -d "$TMP/p.XXXXXX")
    r=$(timeout -k 5 50 "$B" --headless=new --force-prefers-reduced-motion --disable-gpu --no-first-run --disable-ipc-flooding-protection --user-data-dir="$(win "$d")" --window-size="$size" --virtual-time-budget=240000 --dump-dom "$URL?s=$suite" 2>/dev/null | grep -oE '#WJIRES#.*#WJIEND#' | sed 's/#WJI[A-Z]*#//g;s/&gt;/>/g;s/&lt;/</g;s/&amp;/\&/g')
    drop "$d"; [ -n "$r" ] && break
  done
  echo "${r:-{\"suite\":\"$suite\",\"out\":\"NO RESULT\"\}}" > "$TMP/$suite-${size%,*}.json"
}
export -f one win drop; export B URL TMP
[ $# -gt 0 ] || set -- flowA:1546,817 flowB:1546,817 ai:1546,817 team:1546,817 modes:1546,817 local:1546,817
printf '%s\n' "$@" | xargs -P "${JOBS:-2}" -I{} bash -c 'one "{}"'
"$PY" - "$(win "$TMP")" <<'PYEOF'
import glob, json, sys
bad = 0
for f in sorted(glob.glob(sys.argv[1] + '/*.json')):
    r = json.load(open(f, encoding='utf-8')); out = r['out']; errs = r.get('errs') or []
    if isinstance(out, dict) and out.get('total'): total, fails = out['total'], [str(x)[:300] for x in out['failed']]
    else: total, fails = 0, [str(out)[:900]]
    bad += len(fails) + len(errs); print(('ok  ' if not fails and not errs else 'FAIL'), r['suite'], f"{total - len(fails)}/{total} checks" if total else 'no result', *fails[:12], *errs[:5], sep='  ')
sys.exit(1 if bad else 0)
PYEOF
