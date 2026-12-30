#!/bin/sh
# Every check that needs no PC, in one go: hidden text, licences, format, vet, Go tests, the Windows tests under Wine and the page tests.
# sh test/check.sh quick stops after the Go tests. WINE=skip leaves out the Wine tests, on a machine that has no Wine.
# Run from anywhere: sh test/check.sh. It ends with "CHECKS PASSED: True" or "CHECKS PASSED: False", after naming every test that skipped itself.
# Needs go, node with playwright and Chrome, and for the Windows tests wine64 and Xvfb (apt-get install wine64 xvfb). Tests of another
# program run when it is here (ffmpeg, libreoffice, tesseract, 7z, mpv, duckdb); DUCKDB and CHROMIUM can name theirs.
# Not in it: test/days.js (weeks of use, about 20 minutes, needs faketime), test/*real.js, and everything that needs the PC (test/pc*.js).
cd "$(dirname "$0")/.." || exit 1
bad=0
step() { echo "== $1"; }
fail() { echo "failed: $1"; bad=1; }

step "hidden things"; python3 -I test/hidden.py . || fail "test/hidden.py"
step licences; python3 -I test/licences.py . || fail "test/licences.py"
step format;   [ -z "$(gofmt -l .)" ] || fail "gofmt: $(gofmt -l . | tr '\n' ' ')"
step vet;     GOOS=windows go vet -unsafeptr=false ./... && GOOS=windows go vet -unsafeptr=false -tags faults . || fail vet
skipped() { grep -E '^ *--- SKIP' "$1" | sed -E 's/^ *--- SKIP: ([^ ]+).*/\1/' | sort -u | tr '\n' ' '; }
export CHROMIUM="${CHROMIUM:-$(command -v chromium || command -v google-chrome)}"
step go;      go test -count=1 -v ./... >/tmp/check-go.log 2>&1 || { grep -E -B8 '^ *--- FAIL|^FAIL|^panic' /tmp/check-go.log | head -60; fail "go test"; }
echo "skipped here: $(skipped /tmp/check-go.log)"

if [ "$1" = quick ]; then
  [ $bad = 0 ] && echo "CHECKS PASSED: True" || echo "CHECKS PASSED: False"
  exit $bad
fi

step "windows tests under Wine"
wine=${WINE:-/usr/lib/wine/wine64}
if [ "$wine" = skip ]; then
  echo "left out: WINE=skip"
elif [ -x "$wine" ]; then
  dir=$(mktemp -d)
  # Wine stops at once when some of a build machine's own settings reach it, so it is given a clean set
  printf '#!/bin/sh\nexec env -i HOME="%s" PATH=/usr/bin:/bin LANG=C.UTF-8 WINEDEBUG=-all WINEPREFIX="%s/prefix" "%s" "$@"\n' "$HOME" "$dir" "$wine" >"$dir/wine"
  chmod +x "$dir/wine"
  "$dir/wine" cmd /c ver >/dev/null 2>&1
  # Three tests are left out, each only in its own package, because Wine does not show a link as a link, or rename a file only in its capitals: these need real Windows
  win() { GOOS=windows go test -count=1 -v -p 2 -exec "$dir/wine" "$@" >>/tmp/check-win.log 2>&1 || bad_win=1; }
  : >/tmp/check-win.log; bad_win=0
  win $(go list ./... | grep -vE '/(addon|skill|rename)$')
  win -skip '^TestRefused$' ./addon ./skill
  win -skip '^TestRename$' ./rename
  [ $bad_win = 0 ] || { grep -E -B8 '^ *--- FAIL|^FAIL|^panic' /tmp/check-win.log | head -60; fail "windows tests"; }
  echo "skipped under Wine: $(skipped /tmp/check-win.log)"
else
  fail "no Wine, so the Windows tests did not run"
fi

step "page tests"
export TZ=Asia/Kolkata QUICK=1
[ -n "$CHROME" ] || [ -x /usr/bin/google-chrome ] || export CHROME="$(node -p "require('playwright').chromium.executablePath()")"
logs=$(mktemp -d)
export NODE_OPTIONS="--require $PWD/test/settle.js"   # a fixed wait also waits for what the page asked for
node test/words.js >"$logs/words" 2>&1 || { cat "$logs/words"; fail test/words.js; }
node test/ownwords.js >"$logs/ownwords" 2>&1 || { cat "$logs/ownwords"; fail test/ownwords.js; }
grep -l "require('playwright')" test/*.js | grep -vE '/pc[-.]|real\.js$|/(five|days)\.js$' | xargs -P 2 -I{} sh -c \
  'log="$1/$(basename "$2" .js)"; node "$2" "$1/pictures" >"$log" 2>&1 || touch "$log.failed"' _ "$logs" {}
for f in "$logs"/*.failed; do
  [ -e "$f" ] || continue
  grep -E 'WRONG|ERROR|FAIL|rror:' "${f%.failed}" | head -20
  fail "test/$(basename "$f" .failed).js"
done

step "the five everyday workflows, the real program under Wine"
if [ "$wine" = skip ]; then
  echo "left out: WINE=skip"
elif [ -x "$wine" ] && command -v Xvfb >/dev/null; then
  WINESERVER="${WINESERVER:-/usr/lib/wine/wineserver64}" node test/five.js "" "$logs" >"$logs/five" 2>&1 || { grep -E 'WRONG|rror' "$logs/five" | head -20; fail test/five.js; }
else
  fail "no Wine or Xvfb, so the five workflows did not run"
fi

[ $bad = 0 ] && echo "CHECKS PASSED: True" || echo "CHECKS PASSED: False"
exit $bad
