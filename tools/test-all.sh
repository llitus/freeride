#!/bin/bash
# Alle Tests, in zwei Runden nebeneinander, etwa 2 Minuten: bash tools/test-all.sh [Testordner]
# Läuft in einer Kopie außerhalb des Projekts, damit node_modules nie ins Projekt kommt. Fehlt der Ordner, legt npm ihn an.
export PATH="/c/Program Files/nodejs:$PATH"
D="${1:-${TMPDIR:-/tmp}/freeride-test}"; mkdir -p "$D/cloudflare"
[ -d "$D/node_modules/@napi-rs" ] || (cd "$D" && npm install --no-save --package-lock=false @napi-rs/canvas@0.1.100 faye-websocket@0.11.4)
for f in js/*.js tools/*.js tools/*.cjs tools/*.mjs; do node --check "$f" || echo "SYNTAX $f"; done
[ -d "$D/music" ] || cp -r music "$D/"
rm -rf "$D/js" "$D/css" "$D/tools"; cp -r css js tools index.html verbindung.html "$D/"; cp cloudflare/worker.js "$D/cloudflare/"; cd "$D" || exit 1
node tools/game-test.cjs >desktop.txt 2>&1 & node tools/game-test.cjs --mobile >mobile.txt 2>&1 & node tools/account-test.mjs >account.txt 2>&1 &
for q in 0 1; do MAP=zirbental PART=$q TEST_SCRIPT="$D/tools/zirbental.js" node tools/game-test.cjs >zirbental$q.txt 2>&1 & done; MAP=zirbental TEST_SCRIPT="$D/tools/zirbental.js" node tools/game-test.cjs --mobile >zirbental-mobile.txt 2>&1 &
(node tools/multiplayer-test.cjs >multiplayer.txt 2>&1; node tools/radio-test.cjs >radio.txt 2>&1) & wait
# Ein- und Aussteigen an jedem Lift beider Karten, dann Freunde an einer Gondel und an einem Sessellift.
TEST_SCRIPT="$D/tools/liftscenes.js" node tools/game-test.cjs >lifts.txt 2>&1 & MAP=zirbental TEST_SCRIPT="$D/tools/liftscenes.js" node tools/game-test.cjs >lifts-zirbental.txt 2>&1 &
node tools/friends.cjs Westgondel 0,1,2,3 0,.8,1.2,1.4 >friends-cabin.txt 2>&1 & node tools/friends.cjs Kesselbahn 0,1,0,3,2 0,.8,1.2,1.4,.3 >friends-chair.txt 2>&1 & wait
bad=0;for t in desktop mobile zirbental0 zirbental1 zirbental-mobile account multiplayer radio lifts lifts-zirbental friends-cabin friends-chair; do echo "$t: $(grep -c PASS $t.txt) bestanden"; grep -v "PASS\|INFO" $t.txt | head -6 | cut -c1-260; grep -v PASS $t.txt | grep -q "FAIL\|Error" && bad=1; done
exit $bad
