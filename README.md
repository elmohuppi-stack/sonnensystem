# Sonnensystem

Interaktive Simulation unseres Sonnensystems im Browser, auf Deutsch.

> **Stand:** 2D-Prototyp auf einer Canvas. Der Ausbau zu einer 3D-Simulation
> mit echten Planetenpositionen ist in [PLAN.md](PLAN.md) beschrieben.

## Funktionen

- Sonne und acht Planeten kreisen animiert auf ihren Bahnen.
- Fährt die Maus über einen Planeten, werden er und seine Bahn hervorgehoben.
- Ein Klick auf einen Planeten öffnet ein Infofeld mit Beschreibung,
  Durchmesser, Entfernung zur Sonne und Umlaufzeit.
- Unten gibt es Play/Pause, einen Geschwindigkeitsregler von 0,1× bis 5× und
  die Stufen 0,5×, 1×, 2× und 5×.
- Links steht eine Planetenliste zur Auswahl. Sie erscheint erst ab mittlerer
  Bildschirmbreite.

Abstände, Größen und Umlaufgeschwindigkeiten sind **nicht maßstabsgetreu**.

## Schnellstart

Voraussetzung: Node.js 20.19 oder neuer (22 LTS empfohlen).

```bash
npm install
npm run dev         # Entwicklungsserver auf http://localhost:3000
npm run build       # Produktionsbuild nach dist/
npm run typecheck   # TypeScript prüfen
npx vite preview    # Produktionsbuild lokal ansehen
```

Der Entwicklungsserver lauscht auf `0.0.0.0` und ist damit auch von anderen
Geräten im lokalen Netz erreichbar, zum Beispiel zum Testen auf dem Handy. Ist
Port 3000 belegt, bricht er ab, statt einen anderen Port zu wählen.

## Aufbau

| Datei | Inhalt |
| --- | --- |
| [index.html](index.html) | HTML-Einstieg |
| [src/main.tsx](src/main.tsx) | Bindet die App in die Seite ein |
| [src/App.tsx](src/App.tsx) | Planetendaten, Zeichnen auf der Canvas, Bedienelemente |
| [src/index.css](src/index.css) | Tailwind und einige globale Stile |
| [vite.config.js](vite.config.js) | Vite mit React- und Tailwind-Plugin |

## Technik

**Heute:** React 18, TypeScript 5, Vite 6, Tailwind CSS 4. Gezeichnet wird mit
der Canvas-2D-API.

**Geplant:** Three.js über React Three Fiber für die 3D-Szene,
`astronomy-engine` für echte Planetenpositionen, zustand für den App-Zustand,
Vitest für Tests, Biome für Lint und Formatierung. Begründung und Alternativen
stehen in [PLAN.md, Abschnitt 2](PLAN.md#2-technikentscheidung).

## Bekannte Schwächen

Alle werden in [Phase 0 des Plans](PLAN.md#phase-0--fundament) behoben.

- Die Umlaufgeschwindigkeiten stehen nicht im richtigen Verhältnis zueinander,
  vor allem bei den äußeren Planeten.
- Die Animation hängt von der Bildwiederholrate ab und läuft auf 120-Hz-Displays
  doppelt so schnell.
- Die Bahnradien sind feste Pixelwerte. Auf kleinen Bildschirmen liegen Uranus
  und Neptun außerhalb des Bildes.
- Auf hochauflösenden Displays ist das Bild unscharf.
- Auf dem Handy fehlt die Planetenliste. Per Tastatur ist die App nicht bedienbar.
- `index.html` und `package.json` enthalten Reste der Generator-Vorlage,
  `package.json` außerdem neun Pakete, die nicht benutzt werden.

## Daten

Die Planetendaten stehen fest im Code ([src/App.tsx](src/App.tsx)) und haben
noch keine Quellenangabe. Mit dem Umbau ziehen sie mit Quelle in eine eigene
Datei um.

## Lizenz

Noch keine Lizenz festgelegt.
