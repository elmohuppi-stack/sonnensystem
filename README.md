# Sonnensystem

Interaktive Simulation unseres Sonnensystems im Browser, auf Deutsch.

> **Stand:** 2D-Version auf einer Canvas, aufgeräumt und mit echten Daten
> (Phase 0). Der Ausbau zu einer 3D-Simulation mit echten Planetenpositionen
> ist in [PLAN.md](PLAN.md) beschrieben.

## Funktionen

- Sonne und acht Planeten kreisen animiert auf ihren Bahnen. Die
  Umlaufzeiten stehen im echten Verhältnis zueinander: Bei 1× dauert ein
  Erdjahr etwa zehn Sekunden, ein Neptunjahr knapp eine halbe Stunde.
- Fährt die Maus über einen Planeten, werden er und seine Bahn hervorgehoben.
  Der ausgewählte Planet bleibt markiert.
- Ein Klick auf einen Planeten oder ein Eintrag in der Planetenliste öffnet ein
  Infofeld: Durchmesser, Entfernung zur Sonne, Umlaufzeit, Eigendrehung,
  Mitteltemperatur und Zahl der Monde.
- Unten gibt es Play/Pause, einen Geschwindigkeitsregler von 0,1× bis 100× und
  die Stufen 0,5×, 1×, 10× und 100×.
- Das System passt sich jeder Bildschirmgröße an und bleibt auf Retina-Displays
  scharf. Auf dem Handy ist die Planetenliste eine waagerechte Leiste.
- Die App ist per Tastatur bedienbar. Escape schließt das Infofeld.

Abstände und Größen sind **nicht maßstabsgetreu**. Die Startpositionen sind
zufällig und entsprechen noch keinem echten Datum.

## Schnellstart

Voraussetzung: Node.js 20.19 oder neuer (22 LTS empfohlen).

```bash
npm install
npm run dev         # Entwicklungsserver auf http://localhost:3000
```

| Befehl | Zweck |
| --- | --- |
| `npm run dev` | Entwicklungsserver. Er lauscht auf `0.0.0.0` und ist damit auch vom Handy im selben Netz erreichbar. Ist Port 3000 belegt, bricht er ab. |
| `npm run build` | Produktionsbuild nach `dist/` |
| `npm run preview` | Produktionsbuild lokal ansehen |
| `npm test` | Tests einmal ausführen (`npm run test:watch` beobachtet Änderungen) |
| `npm run typecheck` | TypeScript prüfen |
| `npm run lint` | Lint und Formatierung prüfen |
| `npm run format` | Lint- und Formatierungsfehler automatisch beheben |
| `npm run to-games` | Prüfen, bauen und in die Spielesammlung kopieren (siehe unten) |

Vor einem Commit sollten `lint`, `typecheck` und `test` grün sein.

## In der Spielesammlung

Ausgeliefert wird das Sonnensystem in der Spielesammlung unter
[games.elmarhepp.de/games/sonnensystem/](https://games.elmarhepp.de/games/sonnensystem/),
genau wie Frontier. Dort liegt nur der fertige Build mit relativen Pfaden. Die
Links „← Alle Spiele“, Impressum und Datenschutz im Kopf zeigen deshalb auf die
Sammlung.

```bash
npm run to-games   # Lint, Typen, Tests, Build, dann ../games/games/sonnensystem/ komplett ersetzen
cd ../games
git add games/sonnensystem && git commit -m "Sonnensystem: … (sonnensystem <commit>)"
git push && ./deploy.sh main elmarhepp
```

Das Repo `games` muss dazu neben diesem liegen. Im Commit dort den Commit von
hier nennen.

## Aufbau

```
src/
  data/bodies.ts      Planetendaten mit Quelle
  sim/                Rechenkern ohne React: Simulationszeit, Bahnwinkel, Skalierung
  scene2d/            Zeichnen auf der Canvas (wird in Phase 1 durch 3D ersetzt)
  ui/                 Oberfläche: Steuerung, Infofeld, Planetenliste, Formatierung
  App.tsx             Setzt alles zusammen
  main.tsx            Einstieg
public/favicon.svg
scripts/to-games.sh   Build in die Spielesammlung kopieren
```

Zwei Regeln halten den Code übersichtlich:

- **Eine Uhr für alles.** Die Simulation zählt vergangene Tage. Positionen
  werden daraus berechnet und nicht Bild für Bild aufaddiert. So läuft sie auf
  60-Hz- und 120-Hz-Displays gleich schnell.
- **Pro Frame kein React-Rendern.** Die Animationsschleife startet einmal und
  liest Zeit, Hover und Einstellungen aus Refs.

## Technik

React 19, TypeScript 7, Vite 8, Tailwind CSS 4, Vitest und Biome. Gezeichnet
wird mit der Canvas-2D-API.

Für die nächsten Phasen sind Three.js über React Three Fiber,
`astronomy-engine` und zustand vorgesehen. Begründung und Alternativen stehen
in [PLAN.md, Abschnitt 2](PLAN.md#2-technikentscheidung).

## Daten

Die physikalischen Werte stammen aus dem
[NASA Planetary Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/)
(metrische Tabelle, Stand 13.11.2026) und sind unverändert übernommen. Die
Beschreibungstexte sind eigene Formulierungen.

## Lizenz

Noch keine Lizenz festgelegt.
