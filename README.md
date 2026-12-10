# Sonnensystem

Interaktive 3D-Simulation unseres Sonnensystems im Browser, auf Deutsch.

> **Stand:** 3D-Szene mit Texturen, Kameraflug und echten Daten (Phase 1). Wie
> es weitergeht, steht in [PLAN.md](PLAN.md): als Nächstes echte
> Planetenpositionen zu jedem Datum.

## Funktionen

- Sonne und acht Planeten in 3D, mit Texturen, Eigendrehung und echter
  Achsneigung: Uranus liegt auf der Seite, Venus dreht sich rückwärts, Saturn
  trägt seinen Ring in den echten Proportionen. Die Milchstraße bildet den
  Hintergrund, die Sonne leuchtet.
- Die Umlaufzeiten stehen im echten Verhältnis zueinander: Bei 1× dauert ein
  Erdjahr etwa zehn Sekunden, ein Neptunjahr knapp eine halbe Stunde.
- Ziehen dreht die Ansicht, Mausrad oder zwei Finger zoomen.
- Ein Klick auf einen Planeten oder ein Eintrag in der Planetenliste lässt die
  Kamera zum Planeten fliegen und ihm folgen, auch bei 100×. Dazu öffnet sich
  ein Infofeld: Durchmesser, Entfernung zur Sonne, Umlaufzeit, Eigendrehung,
  Mitteltemperatur und Zahl der Monde. Escape, ein Klick ins Leere oder das ✕
  führen zurück zur Übersicht.
- Unten gibt es Play/Pause, einen Geschwindigkeitsregler von 0,1× bis 100× und
  die Stufen 0,5×, 1×, 10× und 100×.
- Auf dem Handy ist die Planetenliste eine waagerechte Leiste, und der gewählte
  Planet steht oberhalb des Infofelds.
- Auf schwachen Geräten schaltet sich das Leuchten der Sonne ab, und die
  Auflösung sinkt.

Abstände und Größen sind **nicht maßstabsgetreu**, die Eigendrehung ist stark
verlangsamt (sonst würde sich die Erde bei 1× 36-mal pro Sekunde drehen). Die
Startpositionen sind zufällig und entsprechen noch keinem echten Datum.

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
  data/bodies.ts      Planetendaten, Texturen, Quellen
  sim/                Rechenkern ohne React und Three.js: Zeit, Bahnwinkel, Eigendrehung
  scene/              3D-Szene (React Three Fiber): Sonne, Planeten, Ring, Bahnen, Kamera
    layout.ts           Wo steht was (Szeneneinheiten, Positionen)
    camera.ts           Kameraabstände und Anflug, ohne Three.js gerechnet
  ui/                 Oberfläche: Steuerung, Infofeld, Planetenliste, Ladeanzeige
  store.ts            Gemeinsamer Zustand (zustand) und Simulationszeit
  App.tsx             Setzt alles zusammen
public/textures/      Texturen (2K)
scripts/to-games.sh   Build in die Spielesammlung kopieren
```

Drei Regeln halten den Code übersichtlich:

- **Eine Uhr für alles.** Die Simulation zählt vergangene Tage. Positionen
  werden daraus berechnet und nicht Bild für Bild aufaddiert. So läuft sie auf
  60-Hz- und 120-Hz-Displays gleich schnell.
- **Pro Frame kein React-Rendern.** Positionen und Drehungen schreibt
  `useFrame` direkt in die Three.js-Objekte. React rendert nur, wenn sich in der
  Oberfläche etwas ändert, etwa die Auswahl.
- **`sim/`, `scene/layout.ts` und `scene/camera.ts` kennen kein Three.js.** Sie
  sind reine Rechnungen und deshalb getestet.

## Technik

React 19, TypeScript 7, Vite 8, Tailwind CSS 4, Three.js 0.187 über React Three
Fiber 9 mit drei und postprocessing, zustand, Vitest und Biome. Begründung und
Alternativen stehen in [PLAN.md, Abschnitt 2](PLAN.md#2-technikentscheidung).

## Daten und Texturen

- Die physikalischen Werte stammen aus dem
  [NASA Planetary Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/)
  (metrische Tabelle, Stand 13.11.2026) und sind unverändert übernommen. Die
  Beschreibungstexte sind eigene Formulierungen.
- Die Texturen stammen von
  [Solar System Scope](https://www.solarsystemscope.com/textures/) und stehen
  unter [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Sie liegen
  unverändert in `public/textures/`. Die Namensnennung steht im Infofeld und
  unten rechts auf großen Bildschirmen.
- Die Maße des Saturnrings (C-Ring innen bis A-Ring außen) sind aus den Radien in
  Kilometern berechnet, siehe `src/data/bodies.ts`.

## Lizenz

Noch keine Lizenz festgelegt.
