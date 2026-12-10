# Sonnensystem

Interaktive 3D-Simulation unseres Sonnensystems im Browser, auf Deutsch.

> **Stand:** Echte Positionen zu jedem Datum zwischen 1600 und 2400, drei
> Maßstäbe, Pluto und die neun großen Monde (Phase 3a). Wie es weitergeht,
> steht in [PLAN.md](PLAN.md): als Nächstes Asteroiden- und Kuipergürtel, dann
> Komet Halley und eine Suche.

## Funktionen

- Sonne, acht Planeten und Pluto in 3D, mit Texturen. Die Milchstraße bildet
  den Hintergrund, die Sonne leuchtet.
- **Monde:** der Erdmond, Phobos und Deimos, die vier Galileischen Monde, Titan
  und Triton, jeder an seiner echten Position. Sie zeigen ihrem Planeten immer
  dieselbe Seite, und sie erscheinen mit ihren Bahnen, sobald man sich einem
  Planeten nähert. In der Liste stehen sie unter dem gewählten Planeten.
- **Echte Positionen:** Jeder Körper steht dort, wo er zum angezeigten Datum
  wirklich steht, auf seiner echten, elliptischen und geneigten Bahn. Die Werte
  stimmen mit JPL Horizons auf besser als 0,01 % überein.
- **Echte Ausrichtung:** Achsneigung und Drehwinkel nach IAU. Bei Echtzeit sieht
  man, über welchem Ort der Erde gerade die Sonne steht. Uranus liegt auf der
  Seite, Venus dreht sich rückwärts, Saturn trägt seinen Ring in den echten
  Proportionen.
- **Zeit:** Start ist heute. Unten stehen Datum, Uhrzeit und der Abstand zu
  heute. Über das Datumsfeld springt man zu einem beliebigen Tag, „Jetzt“ führt
  zurück. Das Tempo reicht von Echtzeit bis zehn Jahre pro Sekunde, auch
  rückwärts.
- **Drei Maßstäbe**, mit weichem Übergang:
  - *Schön:* Abstände gestaucht, Planeten stark vergrößert, alles auf einen Blick.
  - *Echte Abstände:* maßstabsgetreue Abstände, Planeten noch vergrößert.
  - *Echte Größen:* alles maßstabsgetreu. Die Planeten sind dann winzige Punkte;
    erst nach einem Klick sieht man sie, ruhig und scharf, aus der Nähe.
- Ziehen dreht die Ansicht, Mausrad oder zwei Finger zoomen.
- Ein Klick auf einen Körper oder ein Eintrag in der Liste lässt die Kamera zu
  ihm fliegen und ihm folgen. Dazu öffnet sich ein Infofeld: Durchmesser,
  Entfernung zur Sonne, Umlaufzeit, Eigendrehung, Mitteltemperatur und Zahl der
  Monde, bei Monden Abstand zum Planeten und Entdeckung. Escape, ein Klick ins Leere oder das ✕ führen zurück zur Übersicht.
- Auf dem Handy ist die Liste eine waagerechte Leiste, und der gewählte Körper
  steht oberhalb des Infofelds.
- Auf schwachen Geräten schaltet sich das Leuchten der Sonne ab, und die
  Auflösung sinkt.

Bei schnellem Zeitraffer dreht sich jeder Körper mit höchstens einer Umdrehung
in vier Sekunden; sonst würde sich die Erde schon bei einem Tag pro Sekunde
einmal pro Sekunde drehen und nur flimmern.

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
  data/bodies.ts      Daten von Sonne, Planeten und Pluto, Texturen, Quellen
  data/moons.ts       Daten der Monde
  sim/                Rechenkern ohne React und Three.js
    clock.ts            Datum (Tage seit J2000), Tempo, erlaubter Zeitraum
    ephemeris.ts        Positionen, Bahnen und Ausrichtung aus astronomy-engine,
                        dazu angepasste Bahnen für Titan, Triton, Phobos, Deimos
    rotation.ts         Eigendrehung für die Anzeige
    fixtures/           Referenzwerte von JPL Horizons für die Tests
  scene/              3D-Szene (React Three Fiber)
    layout.ts           Maßstäbe: wo steht was, wie groß ist es
    camera.ts           Kameraabstände und Anflug, ohne Three.js gerechnet
    world.ts            Zustand pro Frame und schwebender Ursprung
    SimClock.tsx        Rechnet jedes Frame Datum, Maßstab und Positionen
    …                   Sonne, Planeten, Monde, Ring, Bahnen, Kamera, Effekte
  ui/                 Oberfläche: Zeitleiste, Maßstab, Infofeld, Liste, Ladeanzeige
  store.ts            Gemeinsamer Zustand (zustand) und Simulationsdatum
  App.tsx             Setzt alles zusammen
public/textures/      Texturen (2K, Monde 1K)
scripts/
  to-games.sh           Build in die Spielesammlung kopieren
  fetch-moon-vectors.py Referenzwerte der Monde von JPL Horizons holen
  fit-moons.py          Kreisbahnen der Monde an JPL Horizons anpassen
```

Vier Regeln halten den Code übersichtlich:

- **Eine Uhr für alles.** Die Simulation führt ein Datum. Alle Positionen werden
  daraus berechnet und nicht Bild für Bild aufaddiert. So läuft sie auf 60-Hz-
  und 120-Hz-Displays gleich, und jedes Datum lässt sich direkt anspringen.
- **Pro Frame kein React-Rendern.** Positionen und Drehungen schreibt
  `useFrame` direkt in die Three.js-Objekte, die Datumsanzeige schreibt direkt
  ins DOM. React rendert nur, wenn sich in der Oberfläche etwas ändert.
- **Schwebender Ursprung.** Der betrachtete Körper liegt im Nullpunkt der Grafik.
  Bei echten Größen bliebe er sonst wegen der Rechengenauigkeit der Grafikkarte
  nicht ruhig. Dazu kommt ein logarithmischer Tiefenpuffer.
- **`sim/`, `scene/layout.ts` und `scene/camera.ts` kennen kein Three.js.** Sie
  sind reine Rechnungen und deshalb getestet.

## Technik

React 19, TypeScript 7, Vite 8, Tailwind CSS 4, Three.js 0.187 über React Three
Fiber 9 mit drei und postprocessing, astronomy-engine für die Positionen,
zustand, Vitest und Biome. Begründung und
Alternativen stehen in [PLAN.md, Abschnitt 2](PLAN.md#2-technikentscheidung).

## Daten und Texturen

- Die physikalischen Werte stammen aus dem
  [NASA Planetary Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/)
  (metrische Tabelle, Stand 13.11.2026) und sind unverändert übernommen. Die
  Beschreibungstexte sind eigene Formulierungen.
- Positionen und Ausrichtungen berechnet
  [astronomy-engine](https://github.com/cosinekitty/astronomy) (MIT). Geprüft
  wird gegen [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/). Titan, Triton,
  Phobos und Deimos fehlen in astronomy-engine; ihre Kreisbahnen sind an Horizons
  angepasst.
- Bahnen und Radien der Monde: [JPL Solar System Dynamics](https://ssd.jpl.nasa.gov/sats/phys_par/).
- Die Texturen stammen von
  [Solar System Scope](https://www.solarsystemscope.com/textures/) und stehen
  unter [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Sie liegen
  unverändert in `public/textures/`, nur die Karte des Erdmonds ist auf
  1024 × 512 Pixel verkleinert.
- Pluto: globale Farbkarte der Sonde New Horizons
  ([NASA/JHUAPL/SwRI](https://science.nasa.gov/resource/pluto-global-color-map/)).
  Der Süden lag beim Vorbeiflug im Dunkeln und ist in der Karte schwarz; er ist
  mit einem neutralen Ton gefüllt, und die Karte ist auf Länge 0° verschoben.
- Io, Europa, Ganymed, Kallisto und Triton: gemeinfreie Karten von
  [NASA/USGS Astrogeology](https://astrogeology.usgs.gov/search), auf
  1024 × 512 Pixel verkleinert. Lücken an den Polen sind aufgefüllt; bei Triton,
  dessen Norden Voyager 2 nie gesehen hat, mit einem neutralen Ton. Titan, Phobos
  und Deimos sind einfarbig.
- Die Namensnennung steht im Infofeld und unten rechts auf großen Bildschirmen.
- Die Maße des Saturnrings (C-Ring innen bis A-Ring außen) sind aus den Radien in
  Kilometern berechnet, siehe `src/data/bodies.ts`.

## Lizenz

Noch keine Lizenz festgelegt.
