#!/bin/bash
# Prüft und baut das Sonnensystem und legt das Ergebnis in die Spielesammlung
# (../games/games/sonnensystem). Die Spielesammlung hat keinen Build-Schritt:
# Ausgeliefert wird dort genau diese Kopie.
# Danach in ../games committen (in der Nachricht den Commit von hier nennen) und dort deployen.
set -euo pipefail
cd "$(dirname "$0")/.."
TARGET="../games/games/sonnensystem"
test -d ../games/games || { echo "❌ ../games/games fehlt – Abbruch." >&2; exit 1; }
if [ -n "$(git status --porcelain)" ]; then
  echo "⚠️  Ungespeicherte Änderungen: Der Build entspricht nicht genau $(git rev-parse --short HEAD)." >&2
fi
npm run lint
npm run typecheck
npm test
npm run build
rm -rf "$TARGET"
mkdir -p "$TARGET"
cp -R dist/. "$TARGET/"
echo "✅ $(du -sh "$TARGET" | cut -f1) nach $TARGET kopiert ($(git rev-parse --short HEAD))"
