#!/usr/bin/env bash
# Puts the built app on GitHub Pages: a branch named gh-pages that holds only index.html.
#   npm run deploy
set -euo pipefail; cd "$(dirname "$0")/.."
[ -f dist/index.html ] || { echo "Run npm run build first."; exit 1; }
page=$(git hash-object -w --no-filters dist/index.html); none=$(printf '' | git hash-object -w --stdin)   # .nojekyll: serve the file as it is
tree=$(printf '100644 blob %s\t.nojekyll\n100644 blob %s\tindex.html\n' "$none" "$page" | git mktree)
git fetch -q origin gh-pages 2>/dev/null && old=$(git rev-parse FETCH_HEAD) || old=
[ -n "$old" ] && [ "$(git rev-parse "$old^{tree}")" = "$tree" ] && { echo "The live app is already up to date."; exit 0; }
new=$(git commit-tree "$tree" ${old:+-p "$old"} -m "Publish the app from $(git rev-parse --short HEAD)")
git push origin "$new:refs/heads/gh-pages"
