# Plan: Sonnensystem 2.0

Stand: 10.12.2026

## Ziel

Eine 3D-Simulation, die gut aussieht **und** stimmt: Die Planeten stehen zu
jedem Datum an ihrer echten Position, man kann das System frei erkunden, und es
gibt Modi zum Lernen und Spielen. Sie läuft im Browser auf Laptop, Tablet und
Handy und funktioniert auch offline.

Jede Phase endet mit einer lauffähigen App. Man kann also nach jeder Phase
aufhören oder die Reihenfolge ändern.

---

## 1. Prüfung der aktuellen Implementierung

| Bereich | Befund | Folge |
| --- | --- | --- |
| Rendering | Canvas 2D, Planeten sind Kreise mit Farbverlauf | Es gibt kein 3D, kein Licht, keine Texturen und keine Kamera. Jede Erweiterung müsste man von Grund auf selbst bauen. **Wird ersetzt.** |
| Zeitmodell | Pro Frame `angle += speed` | Hängt von der Bildrate ab, kennt kein Datum, keine echten Positionen und kein Zurückspulen. **Wird ersetzt.** |
| Daten | Werte als Text im Code (`'57,9 Mio. km'`), Geschwindigkeiten frei gewählt | Damit lässt sich nicht rechnen, und es gibt keine Quelle. **Werden Zahlen mit Einheit in eigener Datei.** |
| React-Einbindung | Der Animations-Effect hängt von `hoveredPlanet` ab | Die Schleife startet bei jedem Hover neu. |
| Darstellung | Bahnradien in festen Pixeln, `devicePixelRatio` fehlt | Auf kleinen Bildschirmen fehlen Planeten, auf Retina ist das Bild unscharf. |
| Bedienung | Auf dem Handy keine Liste, keine Tastaturbedienung, fehlende ARIA-Labels | Kaum nutzbar ohne Maus. |
| Projekt | Reste der Vorlage, 9 ungenutzte Pakete, kein Lint, keine Tests | Erschwert jeden weiteren Schritt. |

**Was bleibt:** React, TypeScript, Vite und Tailwind für die Oberfläche, die
deutschen Texte und die Aufteilung der Oberfläche (Infofeld rechts, Liste links,
Steuerung unten).

**Fazit:** Die Oberfläche ist brauchbar. Den Simulationskern und das Rendering
bauen wir neu. Den Canvas-Code schrittweise umzubauen lohnt sich nicht, weil
davon am Ende nichts übrig bliebe.

---

## 2. Technikentscheidung

### Anforderungen

1. Echtes 3D mit Licht, Schatten, Texturen, eigenen Shadern und Nachbearbeitung
   (Bloom für die Sonne)
2. Ein riesiger Größenbereich: von der Mondbahn (384.000 km) bis zum
   Kuipergürtel (rund 7 Mrd. km)
3. Tausende Objekte (Asteroiden) bei flüssiger Darstellung
4. Astronomisch korrekte Positionen für beliebige Daten und Suche nach
   Ereignissen (Finsternisse, Konjunktionen)
5. Eine React-Oberfläche neben der Szene (Panels, Regler, Listen)
6. Statisch auslieferbar, offline nutzbar, auf dem Handy brauchbar

### Rendering: Three.js mit React Three Fiber

| Option | Bewertung |
| --- | --- |
| Canvas 2D (heute) | Erfüllt die Anforderungen 1 bis 3 nicht. Ausgeschieden. |
| Three.js direkt | Volle Kontrolle, aber man braucht viel Code, um die Szene von Hand mit dem React-Zustand zu verbinden. |
| **React Three Fiber + drei + postprocessing** | Ist Three.js, nur deklarativ als React-Komponenten. Kostet zur Laufzeit nichts extra, weil `useFrame` direkt auf die Three-Objekte schreibt. drei bringt fertige Bausteine mit: `CameraControls` für Kameraflüge, `Stars`, `Instances`, `PerformanceMonitor`, `StatsGl`. Gleiches Ökosystem wie zustand. **Gewählt.** |
| Babylon.js | Starke, vollständige Engine. Sie ist aber schwerer, die React-Anbindung ist weniger verbreitet, und Funktionen wie Physik oder Editor brauchen wir nicht. |
| Reines WebGPU / TSL | Die Zukunft, aber die R3F-Version mit WebGPU als Standard (v10) ist erst seit 05.12.2026 in Beta, und `postprocessing` kann nur WebGL. **Später** (siehe unten). |
| Unity oder Godot mit Web-Export | Große Downloads, schwache Integration mit HTML-Oberflächen, schlecht für Mobilgeräte. Ausgeschieden. |

**WebGL2 jetzt, WebGPU später:** Wir starten mit dem `WebGLRenderer`. Sobald
R3F 10 stabil ist, betrifft der Umstieg nur die Einrichtung der Canvas und die
Nachbearbeitung. Die Szenen-Komponenten bleiben gleich.

### Astronomie: astronomy-engine

| Option | Bewertung |
| --- | --- |
| Eigene Kepler-Bahnelemente (JPL-Näherung) | Einfach und klein, aber ohne Monde, Rotationsachsen und Ereignissuche. Für Kleinkörper trotzdem nötig (siehe unten). |
| **astronomy-engine 2.1** | MIT-Lizenz, keine Abhängigkeiten, rund 135 KB minifiziert, Genauigkeit laut Projekt ±1 Bogenminute. Bringt fertig mit: `HelioVector` (alle Planeten, Pluto, Mond), `JupiterMoons`, `RotationAxis` (Achsneigung und Drehwinkel nach IAU 2015), `SearchLunarEclipse`, `SearchGlobalSolarEclipse`, `SearchTransit`, `SearchRelativeLongitude` (Konjunktionen), `Constellation`, `LagrangePoint`, `GravitySimulator` (Kleinkörper unter dem Einfluss von Sonne und Planeten). **Gewählt.** |
| JPL Horizons (Online-API) | Die genauesten Daten, aber online, mit Anfragelimit und ohne Offline-Betrieb. **Nur in einem Build-Skript**, um Bahnelemente für Kometen und Asteroiden einmalig zu holen. |

**Risiko:** Das letzte Release von astronomy-engine ist von Dezember 2023. Die
Bibliothek rechnet aber nur und nutzt keine Browser-APIs, das Risiko ist also
gering. Wir kapseln sie trotzdem in `src/sim/ephemeris.ts`, damit sie sich
austauschen lässt.

**Was fehlt:** Monde von Mars, Saturn, Uranus und Neptun. Sie bekommen
vereinfachte Kreisbahnen, angepasst an JPL Horizons (umgesetzt in Phase 3a). Kometen und
Asteroiden rechnen wir aus Bahnelementen mit dem Zweikörperproblem
(`src/sim/kepler.ts`, umgesetzt in Phase 3b).

### Weitere Bausteine

Versionen: Stand 10.12.2026.

| Zweck | Wahl | Version | Warum |
| --- | --- | --- | --- |
| Oberfläche | React | 19.3 | R3F 9 verlangt `react >=19 <19.4`. React wird deshalb auf `~19.3` festgelegt. |
| Build | Vite + `@vitejs/plugin-react` | 8.4 / 6.3 | Baut mit Rolldown, schnell. Braucht Node `^20.19` oder `>=22.12`. |
| Sprache | TypeScript | 7.0 | Der native Compiler macht die Typprüfung deutlich schneller. Gibt es Probleme mit Werkzeugen, gehen wir auf 6.0 zurück. |
| Styling | Tailwind CSS | 4.3 | Ist schon im Projekt. |
| 3D | three, @react-three/fiber, @react-three/drei, @react-three/postprocessing | 0.187 / 9.8 / 10.7 / 3.2 | Siehe oben. |
| Zustand | zustand | 5.1 | Gleiches Ökosystem wie R3F. `useFrame` liest per `getState()`, ohne dass React neu rendert. |
| Astronomie | astronomy-engine | 2.1.19 | Siehe oben. |
| Icons | lucide-react | aktuell | Ersetzt Inline-SVGs und Emojis. |
| Tests | Vitest | 5.1 | Nutzt die Vite-Konfiguration mit. |
| Lint + Format | Biome | 2.6 | Ein Werkzeug statt ESLint und Prettier. |
| Offline | vite-plugin-pwa | 2.0 | Service Worker und Manifest. |
| Debug | leva, drei `StatsGl` | – | Regler für Shader-Parameter und eine FPS-Anzeige, beides nur im Entwicklungsmodus. |
| Ton | Web Audio API, drei `PositionalAudio` | – | Braucht keine eigene Bibliothek. |
| n-Körper-Sandkasten | Eigener Leapfrog-Integrator im Web Worker | – | Physik-Engines wie Rapier sind für Kollisionen und starre Körper gebaut, nicht für Gravitation zwischen vielen Körpern. |

**Entfernt werden:** `@dnd-kit/*`, `@supabase/supabase-js`, `canvas-confetti`,
`date-fns` (wird durch `Intl.DateTimeFormat` ersetzt), `framer-motion`
(Oberfläche per CSS, Kamera per `CameraControls`), `react-router-dom` (es gibt
nur eine Ansicht, der Zustand steht direkt in den URL-Parametern), `recharts`,
`uuid` (wird durch `crypto.randomUUID()` ersetzt).

**Bewusst nicht:** Backend, Benutzerkonten, Router, Game-Engine.

### Architektur

```
src/
  data/
    bodies.ts        Physikalische Daten und Texte je Körper, mit Quelle
    smallBodies.json Bahnelemente von Kometen und Asteroiden (per Skript aus JPL)
  sim/               Reines TypeScript, ohne React und Three, vollständig getestet
    clock.ts         Simulationszeit, Zeitfaktor (auch rückwärts), „Jetzt“
    ephemeris.ts     Kapselt astronomy-engine
    kepler.ts        Positionen aus Bahnelementen
    scale.ts         Umrechnung von km in Szeneneinheiten je Maßstabsmodus
    orbits.ts        Bahnlinien als Punktfolgen
    events.ts        Finsternisse, Konjunktionen, Planetenparaden
    nbody/           Sandkasten-Integrator (läuft im Worker)
  scene/             R3F-Komponenten
    SolarSystem.tsx, Sun.tsx, Planet.tsx, Rings.tsx, Orbit.tsx,
    Moon.tsx, AsteroidBelt.tsx, Comet.tsx, Starfield.tsx, CameraRig.tsx
    shaders/         Erde Tag/Nacht, Atmosphäre, Sonnenoberfläche
  ui/                React + Tailwind
    InfoPanel.tsx, BodyList.tsx, TimeControls.tsx, ScaleSwitch.tsx, …
  store.ts           zustand: Auswahl, Zeit, Zeitfaktor, Maßstab, Qualität
  App.tsx
public/textures/     2k als Standard, 8k wird bei Bedarf nachgeladen
scripts/             Datenabruf (JPL), Texturen verkleinern
```

**Grundregeln**

1. **Pro Frame kein React-State.** Positionen werden in `useFrame` direkt auf
   die Three-Objekte geschrieben. React rendert nur, wenn sich in der
   Oberfläche etwas ändert.
2. **`sim/` kennt weder React noch Three.** So ist der Code testbar und läuft
   auch im Worker.
3. **Eine Uhr für alles.** Positionen werden aus der Simulationszeit berechnet
   und nicht als Winkel aufaddiert. Damit funktionieren Sprünge und
   Rückwärtslauf, und die Bildrate spielt keine Rolle.
4. **Einheiten:** Intern rechnen wir mit AE und Tagen seit J2000. In
   Szeneneinheiten umgerechnet wird nur in `scene/layout.ts`.
5. **Präzision bei großen Abständen:** Die Szene wird relativ zum Kameraziel
   verschoben (floating origin), dazu kommt ein logarithmischer Tiefenpuffer.
6. **Daten nennen ihre Quelle**, zum Beispiel das NASA Planetary Fact Sheet.

---

## 3. Phasen

### Phase 0 – Fundament ✅ erledigt am 10.12.2026

Ziel: ein sauberes Projekt auf aktuellem Stand. Die App sieht noch aus wie heute.

- [x] Vorlagenreste aus `index.html` entfernen: `lang="de"`, echter Titel, kein
      Font Awesome, keine Sandbox-Skripte, Einstieg `main.tsx`, Favicon
- [x] `package.json`: Namen ändern, ungenutzte Pakete entfernen, Skripte für
      `lint`, `format`, `test` und `preview` ergänzen
- [x] Auf React 19.3, Vite 8, TypeScript 7 und Tailwind 4.3 aktualisieren,
      `StrictMode` einschalten
- [x] Biome und Vitest einrichten
- [x] Ordnerstruktur anlegen und die Daten nach `src/data/bodies.ts`
      verschieben (Zahlen mit Einheit, mit Quelle)
- [x] Schnellkorrekturen am 2D-Stand: Zeitbasis über Delta-Zeit,
      Geschwindigkeit aus der Umlaufzeit berechnen, Hover per Ref,
      `devicePixelRatio`, Bahnen skalieren
- [x] Erste Tests: Umlaufzeiten stehen im richtigen Verhältnis, Formatierung
      der Zahlen

**Fertig, wenn:** `build`, `typecheck`, `lint` und `test` grün sind und die App
auf Handy und Retina-Display korrekt aussieht.

**Ergebnis und Abweichungen**

- Alle vier Prüfungen sind grün (25 Tests). Desktop (1440×900, 2×) und
  Handy (390×844, 3×) wurden per Screenshot geprüft.
- Weil die Umlaufzeiten jetzt echt sind, bewegen sich die äußeren Planeten
  kaum. Der Regler reicht deshalb logarithmisch von 0,1× bis 100×, die Stufen
  sind 0,5×, 1×, 10× und 100×. Bei 1× dauert ein Erdjahr etwa zehn Sekunden.
- Mehr erledigt als geplant: Die Planetenliste ist auch auf dem Handy
  sichtbar, Tastaturbedienung und ARIA sind ergänzt, und das Infofeld zeigt
  zusätzlich Eigendrehung, Mitteltemperatur und Zahl der Monde. Diese Punkte
  stehen in Phase 1 als erledigt.
- Das Zeichnen liegt vorerst in `src/scene2d/`. Der Ordner wird in Phase 1
  durch `src/scene/` ersetzt.
- Das JS-Bundle ist durch React 19 von 154 auf 234 KB gewachsen (gzip 74 KB).
- Offen für Phase 1: Auf dem Handy verdeckt das Infofeld die untere Hälfte des
  Systems. In 3D löst das die Kamera, die zum ausgewählten Planeten fliegt.

### Phase 1 – 3D-Szene ✅ umgesetzt am 10.12.2026 (Leistung auf echten Geräten noch offen)

Ziel: die gleiche App in 3D, aber deutlich schöner.

- [x] R3F-Canvas mit `CameraControls`, Milchstraße als Hintergrund
- [x] Sonne: leuchtendes Material, Punktlicht, Bloom
- [x] Planeten als Kugeln mit Texturen, Eigenrotation, Achsneigung
- [x] Saturnringe mit Transparenz-Textur
- [x] Bahnlinien, hervorgehoben bei Hover und Auswahl
- [x] Klick: Die Kamera fliegt weich zum Planeten und folgt ihm. Escape, ein
      Klick ins Leere oder ✕ bringen sie zurück in die Übersicht
- [x] Infofeld, Liste und Steuerung aus der 2D-Version übernehmen. Liste auf
      dem Handy, Tastaturbedienung und ARIA gibt es seit Phase 0
- [x] Qualitätsstufen mit `PerformanceMonitor` (automatisch weniger Effekte auf
      schwachen Geräten)

**Fertig, wenn:** 60 fps auf einem Laptop mit integrierter Grafik, flüssige
Bedienung auf einem Mittelklasse-Handy, alle Funktionen der 2D-Version
vorhanden.

**Ergebnis und Abweichungen**

- Alle Funktionen der 2D-Version sind da. Desktop (1440×900, 2×) und Handy
  (390×844, 3×) sind per Screenshot geprüft, auch der Anflug auf Merkur bei 10×.
- **Noch nicht belegt: 60 fps.** Gemessen ist nur in Headless-Chrome auf einem
  M2 (schwankend 34–60 fps bei doppelter Pixeldichte). Das ist kein
  verlässlicher Wert. Offen: Messung in einem normalen Browserfenster und auf
  einem Mittelklasse-Handy.
- **Texturen:** Entschieden für Solar System Scope (CC BY 4.0), 2K, lokal in
  `public/textures/`. Namensnennung im Infofeld und unten rechts.
- **Eigendrehung** ist um den Faktor 180 verlangsamt und auf eine Umdrehung pro
  Sekunde begrenzt. In echter Zeit würde sich die Erde bei 1× 36-mal pro
  Sekunde drehen. Das Verhältnis zwischen den Planeten bleibt erhalten.
- **Drehrichtung:** Rückläufige Planeten (Venus, Uranus) ergeben sich allein aus
  der Achsneigung über 90°. Das negative Vorzeichen der Rotationsperiode wird
  deshalb ignoriert, sonst wäre die Richtung doppelt umgekehrt.
- **Planetengröße:** Planeten sind 1,3-mal größer gezeichnet als im Maßstab der
  Bahnen, damit sie in der Übersicht erkennbar sind. Ein Test stellt sicher,
  dass sich benachbarte Planeten (Jupiter und Saturn mit Ring) nicht berühren.
- **Kamera:** Der Anflug blendet in 1,2 s zur *aktuellen* Planetenposition über,
  danach folgt die Kamera starr. Eine gedämpfte Verfolgung hing bei schnellen
  Planeten so weit hinterher, dass sie aus dem Bild liefen. Die Verfolgung läuft
  vor dem Update von CameraControls, sonst hinge sie einen Frame hinterher.
- **Floating origin und logarithmischer Tiefenpuffer** sind noch nicht nötig:
  Die Szene ist nur rund 90 Einheiten groß. Sie kommen mit dem echten Maßstab
  in Phase 2.
- **Kein 2D-Ersatz:** `src/scene2d/` ist entfernt. Ohne WebGL erscheint ein
  Hinweis statt der Szene.
- **Datenmenge über Budget:** JS 1,36 MB (379 KB gzip) und Texturen 4,2 MB. Das
  Ziel aus Phase 7 (unter 3 MB beim ersten Laden) ist damit verfehlt. Neu
  komprimieren bringt bei diesen JPEGs nichts. Vorschlag für Phase 7: 1K-Texturen
  für die Übersicht und 2K erst nach dem Anflug, Three.js als eigener Chunk.
- Hinweis in der Konsole „THREE.Clock … deprecated“ kommt aus React Three Fiber,
  nicht aus unserem Code.

### Phase 2 – Echte Zeit, echte Bahnen ✅ umgesetzt am 10.12.2026

Ziel: aus der Animation wird ein Werkzeug.

- [x] `clock.ts`: Simulationsdatum, Zeitfaktor vorwärts und rückwärts, Pause,
      „Jetzt“-Taste, Datumswahl
- [x] `ephemeris.ts`: Planetenpositionen aus `HelioVector`, Rotation aus
      `RotationAxis`
- [x] Elliptische Bahnlinien: Positionen über eine Umlaufzeit abtasten
- [x] Maßstabsmodi: **Schön** (Abstände gestaucht, Körper vergrößert),
      **Echte Abstände**, **Echte Größen**, mit weichem Übergang
- [x] Pluto dazu
- [x] Anzeige des Datums (statt „Tage seit Start“: Abstand zu heute)
- [x] Tests gegen Referenzwerte: Erde Anfang Januar im Perihel bei rund 0,983 AE,
      Mars-Opposition am 16.01.2025

**Fertig, wenn:** Die Positionen für ein beliebiges Datum zwischen 1900 und 2100
auf 1 % genau mit JPL Horizons übereinstimmen.

**Ergebnis und Abweichungen**

- **Genauigkeit:** Gegen JPL Horizons (heliozentrisch, Ekliptik J2000, sechs
  Daten von 1900 bis 2100, alle neun Körper) weicht astronomy-engine um höchstens
  0,0095 % ab. Der Test prüft 0,1 %, damit eine Verschlechterung früh auffällt.
  Die Referenzwerte liegen in `src/sim/fixtures/horizons.json`.
- **Zeitfaktor:** von Echtzeit bis zehn Jahre pro Sekunde (statt ±1 Jahr/s),
  logarithmischer Regler, Stufen Echtzeit, 1 Tag/s, 1 Monat/s und 1 Jahr/s.
  Rückwärts ist ein eigener Schalter. Start: heute, 1 Monat/s. Erlaubt ist 1600
  bis 2400; am Rand hält die Uhr an.
- **Datumsanzeige:** Das Datumsfeld ist zugleich Anzeige und Auswahl. Daneben
  stehen Uhrzeit (Ortszeit) und der Abstand zu heute („in 5 Monaten“). Datum und
  Uhrzeit schreibt eine eigene Schleife direkt ins DOM, ohne React zu rendern.
- **Ausrichtung:** Pol und Drehwinkel kommen aus `RotationAxis` nach IAU. Bis
  0,25 Umdrehungen pro Sekunde zeigt die Szene den echten Winkel: Bei Echtzeit
  steht die Sonne über dem richtigen Ort der Erde (Test: um 12 Uhr UT über
  Greenwich). Schneller dreht sich jeder Körper mit 0,25 Umdrehungen pro Sekunde
  weiter. Das ersetzt die Verlangsamung um den Faktor 180 aus Phase 1.
- **Maßstab:** Übergänge laufen über eine Stufe von 0 bis 2, Schön → Echte
  Größen also über Echte Abstände. Abstände werden linear, Größen logarithmisch
  überblendet, 1,6 s pro Stufe. Die Kamera nimmt den eigenen Zoom im selben
  Verhältnis mit. Bei „Schön“ werden die echten Entfernungen stückweise linear
  auf die bisherigen Bahnradien abgebildet; die Richtung bleibt echt. Saturn,
  Uranus und Neptun liegen dafür etwas weiter außen (33, 41, 45 statt 31, 37,
  42), sonst berührten sich Jupiter und Saturn mit Ring auf den elliptischen
  Bahnen. Ein Test prüft das für „Schön“ und „Echte Abstände“.
- **Floating origin und logarithmischer Tiefenpuffer** sind jetzt nötig und
  eingebaut: Bei echten Größen misst die Erde 0,0004 Einheiten, Pluto ist 400
  entfernt. Die Kamera blickt immer auf den Nullpunkt, der Ursprung wandert zum
  gewählten Körper.
- **Bahnlinien** werden alle zehn Jahre Simulationszeit neu abgetastet (512
  Punkte) und blenden aus, wenn die Kamera so nah ist, dass man die Abweichung
  des Linienzugs von der echten Bahn sähe.
- **Kleine Körper sichtbar halten:** Jeder Körper hat einen Punkt in seiner
  Farbe, der auch bei Größen unter einem Pixel sichtbar bleibt, und eine
  Trefferfläche von mindestens 3 % des Kameraabstands. Außer bei „Schön“
  stehen die Namen dauerhaft im Bild, außer wenn der Planet zu nah an der Sonne
  erscheint.
- **Pluto:** Daten aus dem NASA Pluto Fact Sheet. Textur: globale Farbkarte von
  New Horizons (NASA/JHUAPL/SwRI). Der damals dunkle Süden ist mit einem
  neutralen Ton gefüllt, die Karte auf Länge 0° verschoben.
- **Datenmenge:** JS 1,42 MB (405 KB gzip, +26 KB für astronomy-engine),
  Texturen 4,5 MB.
- **Noch offen:** Messung der Bildrate auf echten Geräten (siehe Phase 1). In
  Headless-Chrome lief es diesmal mit 60 fps, auch bei echten Größen.

### Phase 3 – Mehr Himmelskörper

In drei Schritten, jeder für sich lieferbar.

#### Phase 3a – Monde ✅ umgesetzt am 10.12.2026

- [x] Erdmond (`GeoMoon`) mit gebundener Rotation
- [x] Galileische Monde (`JupiterMoons`), Titan, Triton, Phobos und Deimos
      vereinfacht

**Ergebnis und Abweichungen**

- **Bahnen:** Erdmond und Galileische Monde rechnet astronomy-engine; gegen
  JPL Horizons (1950, 2000, 2026, 2050) weichen sie um höchstens 0,05 % ab.
  Titan, Triton, Phobos und Deimos laufen auf Kreisbahnen in fester Ebene. Lage,
  Bahnnormale und Umlaufzeit sind an Horizons angepasst
  (`scripts/fit-moons.py`), nicht aus der JPL-Tabelle der mittleren
  Bahnelemente übernommen: Deren Titan-Zeile passte nicht zu Horizons, und
  Umlaufzeiten mit vier Stellen laufen über Jahrzehnte davon. Fehler gegen
  Horizons: höchstens 3° zwischen 2000 und 2050, bis 12° im Jahr 1950, weil die
  Bahnebenen langsam präzedieren. Der Abstand stimmt auf die Exzentrizität genau
  (Titan 2,9 %). Die Referenzwerte liegen in
  `src/sim/fixtures/horizons-moons.json`.
- **Gebundene Rotation:** Länge 0° zeigt zum Planeten, die Achse steht senkrecht
  auf der Bahn; Nord ist die Seite nördlich der Ekliptik. Triton läuft rückwärts.
  Phobos und Deimos sind Ellipsoide mit ihren echten Achsverhältnissen, die
  lange Achse zum Mars.
- **Maßstab:** Bis „Echte Abstände“ wächst und schrumpft ein Mondsystem mit
  seinem Planeten; die Abstände bei „Schön“ sind von Hand gewählt (wie bei den
  Planeten). Bis „Echte Größen“ wachsen die Abstände dann logarithmisch auf ihren
  echten Wert, beim Erdmond auf 60 Erdradien. Ein Test prüft auf jeder Stufe,
  dass sich Monde, Planet und Saturnring nicht berühren. Bei „Schön“ reichen die
  Mondsysteme dagegen bis an die Nachbarbahnen: Damit sie innen blieben, müsste
  Kallisto näher als 1,7 Jupiterradien stehen.
- **Sichtbarkeit:** Monde und ihre Bahnen blenden ein, wenn die Kamera näher als
  zwölf Mondabstände am Planeten ist, und sind in der Übersicht unsichtbar und
  nicht anklickbar. Die Bahnlinie wird alle halben Umläufe um das aktuelle Datum
  herum neu abgetastet, damit auch der gestörte Erdmond genau auf ihr liegt.
- **Oberfläche:** Die Liste zeigt die Monde eingerückt unter dem gewählten
  Planeten. Das Infofeld nennt Durchmesser, Abstand zum Planeten, Umlaufzeit,
  „gebunden“ und die Entdeckung. Umlaufzeiten unter zwei Tagen stehen in
  Stunden.
- **Texturen (1K):** Erdmond von Solar System Scope (verkleinert), Io, Europa,
  Ganymed, Kallisto und Triton als gemeinfreie Karten von NASA/USGS. Die
  Lücken an den Polen sind aufgefüllt, bei Triton der ganze unbekannte Norden
  mit einem neutralen Ton. Titan (nur Dunst), Phobos und Deimos sind einfarbig.
- **Kamera:** `near` jetzt 1e-7, weil die Kamera Phobos bei echten Größen bis auf
  wenige Millionstel Einheiten nahe kommt.
- **Datenmenge:** JS 1,44 MB (412 KB gzip), Texturen 5,3 MB (+0,8 MB).

#### Phase 3b – Gürtel ✅ umgesetzt am 10.12.2026

- [x] Asteroidengürtel mit 5.000 bis 20.000 Körpern, Ceres und Vesta
      hervorgehoben
- [x] Kuipergürtel, Eris, Haumea, Makemake

**Ergebnis und Abweichungen**

- **Echte Körper statt Zufallspunkte:** 32.953 Bahnen aus der JPL Small-Body
  Database (`scripts/fetch-small-bodies.py`): 20.172 Hauptgürtel (Helligkeit
  H < 14, innen H < 15), 4.511 Jupiter-Trojaner (H < 14) und 8.270
  transneptunische Objekte (a < 150 AE). Sie liegen kompakt in
  `public/data/small-bodies.bin` (494 KB, 15 Byte pro Körper) und werden erst
  nach dem Start nachgeladen.
- **Shader statt `InstancedMesh`:** Ein einziges `Points`-Objekt; die Position
  rechnet der Vertex-Shader per Kepler-Gleichung aus den Bahnelementen und bildet
  sie mit denselben Stützstellen wie `layout.ts` auf den Maßstab ab. Die CPU tut
  pro Frame nichts. `src/sim/belt.ts` rechnet dasselbe in TypeScript für die
  Tests. Die Trojaner laufen mit Jupiters mittlerer Bewegung, sonst drifteten
  die Schwärme über die Jahrhunderte von L4 und L5 weg; ein Test prüft, dass sie
  1600, 2026 und 2400 bei ±60° von Jupiter liegen.
- **Ceres, Vesta, Eris, Haumea und Makemake** sind eigene Körper wie die
  Planeten, mit Bahn, Infofeld und Listeneintrag. Ihre Bahnelemente sind an
  JPL Horizons von 1600 bis 2400 angepasst (`scripts/fit-small-bodies.py`):
  Die oskulierenden Elemente aus der SBDB lagen bei Ceres um bis zu 39°
  daneben. Fehler jetzt: Ceres 1,1°, Vesta 0,7°, Haumea 0,2°, Makemake 0,07°,
  Eris 0,01°. Die Referenzwerte liegen in `src/sim/fixtures/horizons-small.json`.
- **Form und Drehung:** Pole und Drehwinkel nach IAU für Ceres (Neigung 4°) und
  Vesta (27,5°); die übrigen drehen sich senkrecht zu ihrer Bahn. Vesta und
  Haumea sind Ellipsoide, Haumea mit ihrem Ring. Eris dreht sich in 15,8 Tagen,
  gebunden an ihren Mond Dysnomia (der nicht gezeigt wird).
- **Texturen (1K):** Ceres und Vesta aus den Karten der Dawn-Mission
  (NASA/JPL-Caltech/UCLA/MPS/DLR/IDA, USGS), Lücken an den Polen aufgefüllt.
  Eris, Haumea und Makemake sind einfarbig, weil es keine Karten gibt.
- **Oberfläche:** Die Liste heißt jetzt „Himmelskörper“, ist nach Abstand zur
  Sonne sortiert und scrollt auf kleinen Bildschirmen. Das Infofeld zeigt bei
  den neuen Körpern die Entdeckung statt der Temperatur.
- **Bahnlinien aus der Nähe:** Nicht gewählte Bahnen sind gestrichelt. Vom
  Kuipergürtel aus sieht man die Bahnen von Neptun, Pluto, Makemake und Eris
  deshalb als parallele Striche im Hintergrund. Das ist so gewollt.
- **Neu:** `@types/node` als Entwicklungsabhängigkeit, nur für den Test, der die
  Binärdatei liest.
- **Datenmenge:** JS 1,45 MB (416 KB gzip), Texturen 5,6 MB (+0,3 MB), dazu
  0,5 MB Gürteldaten. In Headless-Chrome 60 fps, auch mit allen Gürteln.

#### Phase 3c – Komet und Suche ✅ umgesetzt am 10.12.2026

- [x] Komet Halley aus Bahnelementen. Der Schweif (Partikel oder Shader) zeigt
      immer von der Sonne weg und wächst in Sonnennähe
- [x] Suche („Ganymed“) mit Kameraflug

**Ergebnis und Abweichungen**

- **Bahn je Umlauf:** Eine einzige Ellipse trägt bei Halley nicht über 800
  Jahre, Jupiter und Saturn ändern die Umlaufzeit zwischen 72,7 und 76,7 Jahren.
  `scripts/fit-halley.py` holt JPL-Horizons-Vektoren alle fünf Tage (Lösung
  JPL#75), teilt sie an den Aphelien in elf Umläufe und passt für jeden eine
  eigene Ellipse an, gewichtet nach dem Winkel von der Sonne aus. An den Grenzen
  wird über ±5 Jahre übergeblendet, sonst spränge der Komet um bis zu 0,5 AE.
  Fehler von 1600 bis 2400: höchstens 0,30° und 1,4 % im Abstand. Die Werte
  stehen in `src/data/halleyOrbit.ts`, die Referenzwerte in
  `src/sim/fixtures/horizons-halley.json`.
- **Bahnlinie:** Kometen werden gleichmäßig in der exzentrischen Anomalie
  abgetastet statt in der Zeit; sonst läge im Perihel nur alle 54 Tage ein Punkt.
- **Schweif** (`src/sim/comet.ts`, `src/scene/CometTail.tsx`): Ionenschweif
  (blau, gerade von der Sonne weg) und Staubschweif (weißlich, gebogen gegen die
  Bewegung) als 8.000 Teilchen, die der Shader entlang des Schweifs fließen
  lässt, dazu die Koma als weicher Leuchtfleck. Er beginnt innerhalb von 3 AE und
  ist ab 0,7 AE voll: Ionenschweif 0,2 AE, Staubschweif 0,12 AE. Bei „Schön“
  ist er dreimal so lang, sonst wäre er kaum länger als die vergrößerte Erde.
  Teilchen, die größer als 14 Pixel erschienen, blenden aus; aus der Nähe gab es
  sonst grobe Flecken.
- **Kamera:** Bei einem Kometen mit Schweif rahmt sie den ganzen Schweif ein und
  blickt von der Seite darauf. Ohne Schweif (weit draußen) zeigt sie den Kern.
- **Infofeld:** Kern 16 × 8 km, Umlaufzeit 73 bis 77 Jahre, Sonnennähe und
  -ferne, die nächste Sonnennähe mit „Hinspringen“: Das springt 45 Tage davor,
  setzt das Tempo auf 1 Tag/s und richtet die Kamera neu aus. In der Liste steht
  Halley am Ende, nicht nach mittlerem Abstand zwischen Saturn und Uranus.
- **Suche** (`src/ui/Search.tsx`, `src/ui/bodySearch.ts`): Feld über der Liste,
  auf dem Handy neben dem Maßstab; „/“ springt hinein. Deutsche und englische
  Namen, ohne Rücksicht auf Akzente, ein Tippfehler oder vertauschte Nachbarn
  erlaubt. Pfeiltasten, Enter, Escape; als ARIA-Combobox.
- **Bildrate:** Headless-Chrome schwankte während der Arbeit zwischen 34 und
  60 fps, die Live-Version von 3b zur selben Zeit genauso; der Komet kostet
  nichts Messbares.
- **Datenmenge:** JS 1,47 MB (422 KB gzip), keine neuen Texturen.

#### Phase 3d – Weiter hinaus (Wünsche vom 10.12.2026) ✅ umgesetzt am 10.12.2026

- [x] Eigendrehung: Grenze von einer Umdrehung in 4 Sekunden anheben oder als
      Schalter „echte Drehung“ anbieten (Flimmern bei schnellem Zeitraffer)
- [x] Heliosphäre (Heliopause bei etwa 120 AE, Voyager 1 und 2) und Oortsche
      Wolke (2.000 bis über 100.000 AE); braucht eine eigene Außenansicht
- [x] Planet Neun, deutlich als hypothetisch gekennzeichnet: Band der möglichen
      Bahnen statt eines Punkts
- [x] Mehr Monde: Saturn (Mimas bis Iapetus), Uranus (Miranda bis Oberon),
      Charon, Nereid, Dysnomia

**Ergebnis und Abweichungen (Schalter und Monde)**

- **Schalter „Echte Drehung“** neben den Tempostufen, aus beim Start. Er hebt
  die Grenze von einer Umdrehung in vier Sekunden auf; bei schnellem Zeitraffer
  flimmert es dann, wie erwartet. Er ist bernsteinfarben statt blau, damit er
  nicht wie eine weitere Tempostufe aussieht, und bricht auf schmalen Handys in
  eine eigene Zeile um.
- **13 neue Monde, 22 insgesamt:** Mimas, Enceladus, Tethys, Dione, Rhea,
  Iapetus, Miranda, Ariel, Umbriel, Titania, Oberon, Charon und Dysnomia.
  Dysnomia kreist um Eris, die bei den Kleinkörpern steht und nicht bei den
  Planeten; Liste, Infofeld („Mond der Eris“) und Szene suchen den Mutterkörper
  deshalb in beiden.
- **Nereid fehlt.** Ihre Bahn ist so exzentrisch (e = 0,75), dass sie bei
  „Schön“ weiter als 97 Einheiten von Neptun hinausreichen und die Bahn von
  Uranus schneiden müsste, damit die Abstände der Monde zueinander stimmen.
- **Bahnen:** `scripts/fit-moon-ellipses.py` holt Horizons-Vektoren an 360
  Zeitpunkten von 2000 bis 2050 (Dysnomia bis 2029, weiter reicht Horizons
  nicht) und passt je Mond eine Ellipse an, beginnend bei den oskulierenden
  Elementen und mit schrittweise längerem Zeitfenster; sonst liefen die
  Anpassungen bei Mimas, Enceladus, Tethys, Dione und Miranda weg. Mimas und
  Tethys stehen in Resonanz und schwingen mit 70,8 Jahren um ihre mittlere
  Position (Mimas 44°, Tethys 2°); das steckt als Sinusglied im Bahnwinkel
  (`libration` in `src/sim/kepler.ts`). Größte Fehler: Mimas 3,5° und 1,7 % im
  Abstand, Miranda 4,9° (ihre geneigte Bahn wandert), alle anderen unter 1,1°.
  Werte in `src/sim/moonOrbits.ts`, Referenzwerte in
  `src/sim/fixtures/horizons-moons-3d.json`.
- **Darstellung bei „Schön“:** Die Saturnmonde liegen außerhalb des Rings
  zwischen 35,6 und 59 Einheiten, Titan dafür jetzt bei 51 statt 50.
- **Texturen:** Cassini-Karten für Enceladus, Tethys, Dione, Rhea und Iapetus,
  New-Horizons-Karte für Charon (Süden gefüllt), jeweils über USGS. Die Karten
  sind photometrisch ausgeglichen und waren zu dunkel; sie sind aufgehellt. Die
  zwei Farben von Iapetus sind deshalb nur schwach zu sehen. Mimas, die
  Uranusmonde und Dysnomia sind einfarbig. Monde haben jetzt 48 × 24 statt
  32 × 16 Segmente, aus der Nähe war der Rand sonst kantig.
- **Datenmenge:** JS 1,48 MB (421 KB gzip), Texturen 6,4 MB (+0,8 MB).

**Ergebnis und Abweichungen (Heliosphäre, Voyager, Oortsche Wolke)**

- **Außenansicht über die Liste:** Unter „Weiter draußen“ stehen Heliosphäre,
  Voyager 1, Voyager 2 und die Oortsche Wolke, auch in der Suche („Heliopause“,
  „Oort“, „Voyager“). Ein Klick fliegt hinaus. Ein eigener Datentyp `Feature`
  (`src/data/outer.ts`) trägt Text, Kacheln und Quelle; Infofeld, Liste, Suche
  und Kamera kennen ihn neben den Himmelskörpern. Mit dem Mausrad lässt sich
  jetzt bis zur ganzen Oortschen Wolke herauszoomen; die Kamera sieht dafür bis
  10⁷ statt 10⁵ Einheiten weit.
- **Heliosphäre** (`src/sim/heliosphere.ts`, `src/scene/Heliosphere.tsx`):
  Heliopause (blau) und Termination Shock (orange) als durchscheinende Hüllen,
  die am Rand leuchten. Die Nase zeigt gegen den interstellaren Wind
  (Ekliptik 255,7° / 5,1°, IBEX). Die Form ist ein einfaches Modell: bis etwa
  55° um die Nase fast eine Kugel, dahinter ein Schweif bis zum 3-Fachen, der
  Süden etwas näher. Es trifft die vier Durchgänge der Voyagers (94 und 84 AE,
  121,6 und 119 AE) auf 3 AE. Die Länge des Schweifs ist offen; er wird nach
  hinten blasser. Aus der Übersicht über die Planeten ist die Heliosphäre
  ausgeblendet, sie erscheint beim Herauszoomen oder bei Auswahl.
- **Voyager 1 und 2** (`scripts/fetch-voyager.py`, `src/sim/probe.ts`,
  `src/scene/Probe.tsx`): Bahnen von JPL Horizons vom Start 1977 bis 2100,
  danach unter der Schwerkraft der Sonne weitergerechnet bis Ende 2400. Von
  24.000 Vektoren bleiben 83 und 100 Stützstellen, zwischen denen kubisch
  interpoliert wird, auf 0,0001 AE genau. Gezeichnet wird der Weg seit dem
  Start; vor dem Start fehlt die Sonde. Das Infofeld zeigt Entfernung,
  Lichtlaufzeit und Tempo zum angezeigten Datum. Die Kamera zeigt eine Sonde
  von der Seite; von oben sähe Voyager 1, die 35° nördlich fliegt, aus wie
  innerhalb der Heliopause. In „Schön“ fliegen die Sonden beim Vorbeiflug durch
  den vergrößerten Planeten.
- **Oortsche Wolke** (`src/scene/OortCloud.tsx`): 40.000 Punkte von 2.000 bis
  100.000 AE, innen zur Ekliptik hin abgeflacht (Hills-Wolke), außen eine Kugel.
  Der Abstand ist logarithmisch gleichverteilt, sonst sähe man außen fast
  nichts. Die Punkte zeigen nur, wo die Wolke vermutet wird; das sagt auch das
  Infofeld. Sie erscheint erst, wenn die Kamera weit draußen ist.
- **Maßstab im Shader:** `src/scene/scaleGlsl.ts` enthält `sceneDistance` als
  GLSL für Gürtel, Heliosphäre und Wolke.
- **Nebenbei:** Die Suche nennt Dysnomia jetzt „Mond der Eris“ statt nur „Mond“.
- **Datenmenge:** JS 1,51 MB (435 KB gzip), keine neuen Texturen. 60 fps in
  Headless-Chrome, auch mit Heliosphäre und Wolke im Bild.

**Ergebnis und Abweichungen (Planet Neun)**

- **Werte** aus Brown & Batygin (2021), „The Orbit of Planet Nine“: Masse 6,2
  Erdmassen (+2,2/−1,3), große Halbachse 380 AE (300 bis 520), Perihel 300 AE
  (240 bis 385), Neigung 16° ± 5°, Länge des Perihels 246,7° ± 15°, Knoten
  96,9° (+17,3/−15,5); Median mit 16. und 84. Perzentil. Stand Dezember 2026 ist
  er nicht gefunden; der Infrarot-Kandidat von 2025 passt nach Brown nicht.
- **Darstellung** (`src/sim/planetNine.ts`, `src/scene/PlanetNine.tsx`): 160
  mögliche Bahnen, je Element aus einer geteilten Normalverteilung gezogen
  (fester Startwert, immer dieselben), überlagern sich zu einem violetten Band;
  dazu die Medianbahn gestrichelt mit „Planet Neun?“. Keine Kugel, denn wo er
  stünde, sagt die Arbeit nicht. Abhängigkeiten zwischen den Elementen sind
  vernachlässigt.
- **Kennzeichnung:** Liste und Suche „hypothetisch“, der Text sagt, dass ihn
  niemand gesehen hat und manche die Häufung der Bahnen für einen Zufall der
  Beobachtung halten. Die Suche findet ihn auch als „Planet X“, „Planet 9“,
  „Neunter Planet“, „Persephone“ und „Caelus“; offizielle Namen gibt es nicht.
- **Sichtbarkeit:** Das Band erscheint bei Auswahl oder ab dem 5- bis 7-Fachen
  des Perihels als Kameraabstand; die Ansicht der Heliosphäre steht beim
  4-Fachen und bleibt so frei davon. Die Oortsche Wolke blendet jetzt erst ab
  dem 0,8- bis 1,6-Fachen ihres inneren Rands ein.
- **Nebenbei:** Die Namen an Heliosphäre und Planet Neun werden jetzt am
  Element selbst ausgeblendet; drei `Html` beachtet `visible` nicht. Der
  Zufallsgenerator mit festem Startwert liegt in `src/sim/random.ts`.

### Phase 4 – Erlebnis

Aufgeteilt wie Phase 3, jede Teilphase wird für sich fertig und deployt.

#### Phase 4a – Licht und Oberflächen ✅ umgesetzt am 10.12.2026

- [x] Erde: Shader für Tag und Nacht mit Stadtlichtern, Wolkenschicht,
      Atmosphärenrand
- [x] Sonne: Shader für die brodelnde Oberfläche, Korona
- [x] Schatten zwischen Saturn und seinen Ringen

**Ergebnis und Abweichungen**

- **Erde** (`src/scene/Earth.tsx`): eigener Shader statt Standardmaterial,
  beleuchtet wie die anderen Planeten (Lambert, gleiches Umgebungslicht). Die
  Sonnenrichtung kommt pro Pixel aus der Lage der Sonne im Kameraraum, gesetzt
  in `onBeforeRender`. Auf der Nachtseite leuchten die Städte aus der
  Nachtkarte, hinter Wolken gedämpft. Im Meer spiegelt sich die Sonne; Meer
  ist, wo in der Tageskarte Blau deutlich überwiegt (eine Glanzkarte gibt es
  nicht). Die Wolken liegen als eigene Kugel 0,8 % über dem Boden, werfen
  einen leichten Schatten und ziehen mit 4 % der Eigendrehung gegen den
  Boden, also nur, wenn die Zeit läuft. An der Tag-Nacht-Grenze färben sie
  sich rötlich. Die Lufthülle ist ein Saum bis 3,5 % über dem Boden, blau auf
  der Tagseite, orange an der Grenze, aus auf der Nachtseite. Bei Echtzeit
  stimmt die Beleuchtung mit der Uhrzeit (geprüft: 18:30 Uhr Weltzeit, Sonne
  über Mexiko, Europa nachts beleuchtet).
- **Texturen:** Nacht- und Wolkenkarte von Solar System Scope (CC BY 4.0),
  wie die übrigen.
- **Sonne** (`src/scene/Sun.tsx`): Die Karte wird von bewegtem Rauschen
  überlagert, großräumige Zellen, die sich langsam verziehen, dazu feine
  Granulation. Zum Rand hin wird sie dunkler und röter (Randverdunkelung).
  Die Korona ist eine Scheibe, die immer zur Kamera zeigt, mit Strahlen aus
  Rauschen nach Richtung und einem schmalen rötlichen Saum. Sie reicht
  2,5 Sonnenradien weit, damit sie bei „Schön“ die Merkurbahn frei lässt. Das
  Brodeln läuft in echter Zeit und steht bei Pause still. Das Leuchten macht
  weiter der Bloom-Effekt.
- **Saturnring** (`src/scene/ringShadow.ts`, `Ring.tsx`): Schatten in beide
  Richtungen, gerechnet im lokalen Raum der Kugel, wo sie eine Einheitskugel
  ist. Der Ring prüft für jedes Pixel, ob die Linie zur Sonne die Kugel
  trifft (weicher Rand). Die Kugel prüft, wo die Linie zur Sonne die
  Ringebene schneidet; die Deckkraft der Ringkarte dort bestimmt den Schatten,
  so wirft die Cassini-Teilung einen hellen Streifen. Gilt auch für Haumea,
  die sich als dreiachsiges Ellipsoid unter ihrem Ring dreht. Der Ring bleibt
  sonst unbeleuchtet wie bisher. Im Dezember 2026 steht die Sonne 8,7° unter
  der Ringebene: Der Schatten ist ein schmales Band knapp nördlich des
  Äquators. 2017 (+26,7°) und 2003 (−26,4°) liegt er breit auf einer
  Halbkugel.
- **Offen:** Die Sonne lässt sich weder auswählen noch suchen; für die Tour
  in 4c braucht es das. (Behoben in 4c; dass die Kamera bei einer Auswahl
  während eines Maßstabswechsels in der Übersicht stehen blieb, in 4b.)

#### Phase 4b – Zeit und Ereignisse ✅ umgesetzt am 10.12.2026

- [x] Lichtlaufzeit: Ein Lichtstrahl läuft mit echter Geschwindigkeit von der
      Sonne zu einem gewählten Planeten
- [x] Ereignisse (`events.ts`): kommende Finsternisse, Konjunktionen und
      Planetenparaden als Liste, ein Klick springt zum Datum

**Ergebnis und Abweichungen**

- **Lichtstrahl** (`src/scene/LightBeam.tsx`, `src/ui/LightRow.tsx`): Im
  Infofeld jedes Planeten, Zwergplaneten, Kometen und jeder gestarteten Sonde
  steht die Lichtlaufzeit zum angezeigten Datum, auf die Sekunde („8 Min. 10
  Sek.“). „Losschicken“ startet einen Strahl, der in echter Zeit läuft, nicht
  im Zeitraffer; bei Pause steht er. Wahlweise 10- oder 100-mal so schnell,
  sonst dauert Neptun gut vier Stunden. Fortschrittsbalken, am Ziel pulsiert
  die Spitze, dann blendet der Strahl aus. Monde haben keinen eigenen Knopf,
  ihr Licht braucht so lange wie das ihres Planeten.
- **Ereignisse** (`src/sim/events.ts`, Liste in `src/ui/EventsPanel.tsx`):
  Knopf „Ereignisse“ in der Zeitleiste, die Liste nimmt den Platz des
  Infofelds ein. Sie zeigt fünf Jahre ab dem angezeigten Datum, „Weitere 5
  Jahre“ hängt an; Filter Alle, Finsternisse, Planeten.
  - Sonnenfinsternisse mit Ort der größten Finsternis, Mondfinsternisse ohne
    Halbschattenfinsternisse (kaum zu sehen), Merkur- und Venustransits: aus
    astronomy-engine.
  - Konjunktionen: zwei der fünf hellen Planeten näher als 1°, beide
    mindestens 12° von der Sonne, mit Abend- oder Morgenhimmel. Tag für Tag
    abgetastet, das Minimum per goldenem Schnitt verfeinert.
  - Planetenparaden: alle fünf hellen Planeten mindestens 15° von der Sonne
    und auf derselben Seite, also zugleich am Abend- oder Morgenhimmel,
    mindestens drei Tage lang; dazu der Tag, an dem sie am engsten stehen.
    Das trifft die Paraden vom Juni 2022 und Dezember 2022 und die enge
    Gruppe vom 8. September 2040 (9°).
  - Gerechnet wird heliozentrisch minus Erde, ohne Lichtlaufzeit und
    Aberration (2,5 µs statt 60 µs pro Position); fünf Jahre brauchen unter
    einer halben Sekunde, ein Worker ist nicht nötig.
  - Tests gegen bekannte Ereignisse: totale Sonnenfinsternis 02.08.2027 bei
    25,5° N, 33,2° O; totale Mondfinsternis 31.12.2028; Merkurtransit
    13.11.2032; Jupiter und Saturn 21.12.2020 (0,1°); Venus und Jupiter
    02.03.2023; die Paraden oben.
- **Klick auf ein Ereignis:** springt zum Höhepunkt, hält an, wählt die Erde
  und zeigt Sichtlinien von der Erde zu den beteiligten Körpern, alle gleich
  lang (`src/scene/SightLines.tsx`). Fallen Linien zusammen, stehen die
  Körper am selben Fleck des Himmels; bei einer Mondfinsternis zeigen Sonne
  und Mond in entgegengesetzte Richtungen. Bei Konjunktionen und Paraden
  schaltet die Ansicht von „Schön“ auf „Echte Abstände“, weil der gestauchte
  Maßstab die Winkel von der Erde aus verfälscht. Mit der Liste verschwinden
  die Linien.
- **Kamera:** Ein Maßstabswechsel brach einen laufenden Anflug ab, die
  Kamera blieb in der Übersicht (bekannt seit 3d). `CameraRig` skaliert jetzt
  aktuellen Abstand und Ziel getrennt.
- **Nebenbei:** Der weiche runde Leuchtpunkt der Kometenkoma liegt jetzt in
  `src/scene/glowTexture.ts` und dient auch der Spitze des Lichtstrahls.

#### Phase 4c – Tour und Ton ✅ umgesetzt am 10.12.2026

- [x] Geführte Tour von der Sonne bis Pluto mit Texttafeln und automatischer
      Kamera
- [x] Ton: Ambient-Klang, NASA-„Planetenklänge“ beim Auswählen, stummschaltbar

**Ergebnis und Abweichungen**

- **Sonne wählbar:** Sie steht oben in der Liste, in der Suche und ist
  anklickbar. Ihr Infofeld zeigt Durchmesser, Masse, Temperaturen, Drehung und
  Alter nach dem NASA Sun Fact Sheet (`src/data/sunInfo.ts`). Technisch ist sie
  ein Eintrag der neuen Art `star` neben Heliosphäre und Sonden; die Kamera
  rahmt sie mit etwas Korona.
- **Tour** (`src/data/tour.ts`, `src/ui/TourPanel.tsx`): Knopf „Tour“ in der
  Zeitleiste. Zehn Stationen von der Sonne über alle Planeten bis Pluto, je
  eine Tafel mit Überschrift und zwei, drei Sätzen. Die Tafel nimmt den Platz
  des Infofelds ein. Nach 20 Sekunden geht es von selbst weiter, ein Balken
  zeigt die Restzeit; anhalten, zurück, weiter. Die Kamera fliegt hin und
  kreist dann langsam um den Körper, einmal in gut zwei Minuten; wer selbst
  dreht oder zoomt, hat fünf Sekunden Ruhe. Bei „reduzierter Bewegung“ im
  System kreist sie nicht.
  - Die Tour bremst die Zeit auf höchstens einen Tag pro Sekunde, sonst rast
    jeder Planet während seiner Station ein gutes Stück um die Sonne.
  - Wer selbst etwas wählt oder die Ereignisse öffnet, verlässt die Tour. Esc
    beendet sie, der Körper bleibt gewählt; „Tour beenden, Steckbrief zeigen“
    ebenso.
- **Ton** (`src/audio/sound.ts`): Knopf mit Lautsprecher in der Zeitleiste,
  standardmäßig aus, die Wahl bleibt im Browser gespeichert.
  - Der Hintergrundklang wird im Browser erzeugt, ohne Datei: tiefe, leicht
    verstimmte Quinten, die langsam atmen, unter einem wandernden Tiefpass,
    dazu leises Rauschen. Während eine Aufnahme spielt, wird er leiser.
  - Statt „NASA-Planetenklängen“ für jeden Planeten gibt es echte Aufnahmen
    nur, wo es welche gibt. Sie stammen von der University of Iowa, die die
    Plasmawellen-Instrumente vieler NASA-Sonden baut, und stehen unter CC BY
    4.0 (Saturn: CC BY 3.0); unverändert in `public/audio/`, zusammen 1,4 MB,
    geladen erst beim Abspielen. Sonne: Funkausbrüche nach der Eruption vom
    28.10.2003 (Cassini). Erde: Chorus aus den Strahlungsgürteln (Injun 3).
    Jupiter: Blitz-Whistler (Voyager 1, 1979). Saturn: Funkwellen der
    Polarlichter (Cassini). Heliosphäre und Voyager 1: Funkwellen von der
    Heliopause, 1982 bis 2003. Merkur, Venus, Mars, Uranus, Neptun und Pluto
    bleiben stumm; für Uranus und Neptun gibt es nur Videos, keine Dateien.
  - Bei eingeschaltetem Ton spielt die Aufnahme, sobald der Körper gewählt
    wird, auch in der Tour. Im Infofeld steht sie als „Klang aus dem All“ mit
    „Anhören“ und einer Erklärung, was zu hören ist und was gerafft oder
    verschoben wurde; das geht auch bei ausgeschaltetem Ton.
  - Kein `PositionalAudio`: Die Aufnahmen gehören zu einem Körper, nicht zu
    einem Ort im Raum, und ein Klang, der beim Drehen wandert, würde nur
    verwirren.

### Phase 5 – Über das Sonnensystem hinaus (Wunsch vom 10.12.2026)

Der Zoom geht über die Oortsche Wolke hinaus bis zur Lokalen Gruppe. Von der
Erdoberfläche bis dorthin sind es etwa 16 Zehnerpotenzen, heute deckt die App
etwa 10 ab. Floating Origin und logarithmischer Tiefenpuffer reichen dafür.
Weiter als bis zur Lokalen Gruppe geht es bewusst nicht: Die Zeitsimulation
bewegt dort nichts mehr sichtbar, und das Sonnensystem ist nur noch eine
Markierung.

#### Phase 5a – Nachbarsterne ✅ umgesetzt am 10.12.2026

- [x] **Nachbarsterne** bis etwa 20 bis 50 Lichtjahre, mit gemessenen
      3D-Positionen aus dem HYG-Katalog (CC BY-SA 4.0; die daraus gezogene
      Sternliste steht dann unter derselben Lizenz), Farbe nach Spektraltyp,
      Namen wie Proxima Centauri, Alpha Centauri, Barnards Stern und Sirius.
      Der Sternhimmel (Panoramafoto von der Erde aus) blendet dabei aus und
      macht echten Sternen im Raum Platz.
- [x] **Bedienung:** Sprungknöpfe für die Stufen (das Mausrad bräuchte rund
      90 Rasten), Maßstabsanzeige in Lichtjahren; die drei Maßstäbe gelten nur
      im Sonnensystem, draußen ist alles maßstabsgetreu. Umgesetzt bis zu den
      Nachbarsternen; Milchstraße und Lokale Gruppe folgen mit 5b und 5c.

**Ergebnis und Abweichungen**

- **Sterne** (`src/data/nearStars.ts`, erzeugt von `scripts/fetch-hyg.py`; Szene
  in `src/scene/NearStars.tsx`): alle 981 Sterne des HYG-Katalogs v4.1 im
  Umkreis von 50 Lichtjahren, an ihrem gemessenen Ort, in Ekliptik-Koordinaten
  umgerechnet wie der Rest der App. Die Entfernung kommt aus den Koordinaten
  selbst; die Spalte `dist` des Katalogs weicht bei 55 Gliese-Sternen um bis zu
  0,04 Lichtjahre davon ab. Farbe aus dem Farbindex B-V über die Temperatur,
  Größe und Helligkeit nach der absoluten Helligkeit: Arktur und Wega sind
  große, helle Punkte, Rote Zwerge wie Proxima glimmen nur. Wo B-V fehlt (meist
  schwache Rote Zwerge), gilt ein Wert nach der Spektralklasse. Die Liste steht
  wie der Katalog unter CC BY-SA 4.0.
- **17 bekannte Sterne** (`src/data/stars.ts`) haben einen Namen im Raum, ein
  Infofeld und stehen in der Suche: Proxima, Alpha Centauri A und B, Barnards
  Pfeilstern, Wolf 359, Sirius, Epsilon Eridani, Prokyon, Tau Ceti, 61 Cygni,
  Van Maanens Stern, Atair, Wega, Fomalhaut, Pollux, Arktur, Kapella. Deutsche
  Namen und Beschreibungen sind eigene Texte; HYG kennt Tau Ceti und 61 Cygni
  nicht unter diesen Namen und hat bei Capella und Sirius unbrauchbare
  Spektraltypen, deshalb steht im Infofeld eine Art auf Deutsch. Fakten:
  Entfernung, Leuchtkraft im sichtbaren Licht und das Jahr, in dem das Licht
  losging, das heute ankommt. Ein Klick auf den Namen fliegt hin.
- **Namen entflechten:** Jedes Frame werden die Namen auf den Bildschirm
  projiziert; wer einen wichtigeren überdeckt, bleibt aus (gewählter Stern,
  Sonne, Alpha Centauri A, Proxima, Sirius, Wega, Arktur, dann nach
  Entfernung). Aus 50 Lichtjahren steht so „Alpha Centauri A“ für das ganze
  System, aus der Nähe kommen Proxima und B dazu. Die Namen im Sonnensystem
  (Planeten, Monde, Sonden, Heliosphäre) blenden ab 0,2 Lichtjahren aus.
- **Übergang:** Die Sterne blenden zwischen 0,15 und 1 Lichtjahr Abstand der
  Kamera zur Sonne ein, das Panorama des Sternhimmels zwischen 1,5 und 8
  Lichtjahren aus; es zeigt den Himmel von der Erde aus, draußen stehen die
  Sterne im Raum. Die Oortsche Wolke wird weit draußen schwächer, sonst
  addieren sich ihre Punkte zu einem grellen Fleck. Ringe in der Ekliptik bei
  10, 25 und 50 Lichtjahren geben Halt.
- **Maßstab:** Abweichend vom Plan gilt „Schön“ auch draußen, aber linear:
  Jenseits von Pluto staucht „Schön“ jeden Abstand gleich, um den Faktor 19.
  Oortsche Wolke und Sterne stehen so in jedem Maßstab im echten Verhältnis
  zueinander, und es gibt keinen Sprung, wenn die Kamera hinausfliegt.
- **Bedienung** (`src/ui/StageSwitch.tsx`, `src/ui/ScaleBar.tsx`): Sprungknöpfe
  Planeten, Oortsche Wolke und Nachbarsterne unter dem Maßstab; Esc nach einem
  Stern führt zurück zu den Sternen. Mit dem Mausrad sind es von den Planeten
  bis 50 Lichtjahre gut 20 Rasten. Die Maßstabsleiste unten links zeigt
  Kilometer, AE oder Lichtjahre, je nach Zoom; bei „Schön“ erst weit draußen,
  wo der Maßstab linear ist.
- **Kamera:** Die ferne Schnittebene liegt jetzt bei 10¹² statt 10⁷ Einheiten.
  Ein Klick auf einen Namen (HTML über der Leinwand) zählt nicht mehr als Klick
  ins Leere, der die Auswahl löschte.

#### Phase 5b – Milchstraße ✅ umgesetzt am 10.12.2026

- [x] **Milchstraße** als deutlich gekennzeichnetes Modell, denn ein Bild von
      außen gibt es nicht: Spiralarme, Zentrum, „Sie sind hier“ in 8.178 pc
      (rund 26.700 Lichtjahre) Abstand zum Zentrum (GRAVITY 2019). Als Scheibe
      eignet sich die ESA-Ansicht nach Gaia-Daten von 2025 (CC BY-SA 3.0 IGO)
      oder ein eigenes Modell.

**Ergebnis und Abweichungen**

- **Eigenes Modell statt ESA-Bild** (`src/data/milkyWay.ts`, `src/sim/galaxy.ts`,
  Szene in `src/scene/MilkyWay.tsx`): eine Punktwolke, die die App selbst
  erzeugt, mit festem Zufallsstartwert. Sie ist dreidimensional, lässt sich
  drehen und braucht weder Bilddatei noch Lizenz. Die Spiralarme folgen Reid
  u. a. 2019 (ApJ 885, 131, Tabelle 2): sechs Arme als logarithmische Spiralen
  mit Knick, gemessen über die Parallaxen von rund 200
  Sternentstehungsgebieten. Der kleine 3-kpc-Arm liegt im Balken und fehlt.
  Der Abstand der Sonne zum Zentrum ist der von GRAVITY 2019 (8,178 kpc, rund
  26.700 Lichtjahre), der Balken folgt Wegg, Gerhard & Portail 2015 (halbe
  Länge 5 kpc, 27° zur Linie Sonne–Zentrum). Dazu kommen eine
  Exponentialscheibe mit 2,6 kpc Skalenlänge und eine Bulge.
- **Ergänzte Arme:** Jenseits des vermessenen Bereichs, vor allem hinter dem
  Zentrum, laufen die fünf Hauptarme mit 12° Steigung weiter, nach innen
  höchstens 70°, nach außen höchstens 100°. Ihre Dichte fällt dabei ab (auf
  1/e nach 45°). So sieht man, wo gemessen und wo ergänzt ist.
- **Darstellung:** Zwei Sorten Punkte, insgesamt 140.000 (bei niedriger
  Qualität 70.000). Weiche Lichtflecken mit einer Größe in kpc wachsen beim
  Heranzoomen mit und ergeben übereinander das Leuchten. Kleine helle Punkte
  stehen für einzelne Sterne, rötliche für Sternentstehungsgebiete in den
  Armen. Die Arme sind bläulich, Bulge und Balken gelblich.
- **Lage im Raum:** Die Galaxie steht richtig zur Ekliptik, umgerechnet über
  den galaktischen Nordpol und die Richtung zum Zentrum (Hipparcos-Matrix).
  Wer von der Sonne aus herauszoomt, sieht sie deshalb schräg von der Seite.
- **Bedienung:** Neuer Sprungknopf „Milchstraße“; die vier Knöpfe stehen auf
  dem Desktop als 2 × 2-Raster, auf dem Handy in einer Zeile. Die Übersicht
  blickt aufs Zentrum, 65° über der Scheibe von der Seite der Sonne. „Oben“ ist
  dort der galaktische Nordpol, damit die Scheibe gerade im Bild liegt und
  Ziehen um ihre Achse dreht. Zurück im Sonnensystem gilt wieder die gewohnte
  Blickrichtung. Namen: sechs Arme, „Zentrum · Sagittarius A*“ (öffnet das
  Infofeld) und „Sonne · Sie sind hier“ (fliegt zu den Nachbarsternen).
- **Als Modell gekennzeichnet:** Solange die Milchstraße zu sehen ist, steht
  oben der Hinweis „Modell nach Messungen, kein Foto“; ein Klick öffnet das
  Infofeld mit Erklärung, Fakten und Quelle. Die Milchstraße ist auch über
  die Suche zu finden („Galaxis“, „Milky Way“, „Sagittarius A*“).
- **Übergang:** Die Nachbarsterne blenden zwischen 1.500 und 6.000
  Lichtjahren Abstand der Kamera zur Sonne aus, die Milchstraße zwischen 1.500
  und 8.000 Lichtjahren ein.
- **Behoben:** Bei Abständen um 10¹⁰ Szeneneinheiten rundete die projizierte
  Tiefe auf genau 1, und Namen fielen zufällig weg. Ob ein Name vor der Kamera
  liegt, wird jetzt im Kameraraum geprüft (`src/scene/labelLayout.ts`), für
  Sterne und Milchstraße.
#### Phase 5c – Lokale Gruppe ✅ umgesetzt am 10.12.2026

- [x] **Lokale Gruppe:** Andromeda, Dreiecksnebel, Magellansche Wolken und die
      Zwerggalaxien mit Entfernungen aus dem McConnachie-Katalog.

**Ergebnis und Abweichungen**

- **Katalog** (`src/data/localGroup.ts`, erzeugt von
  `scripts/fetch-local-group.py`): McConnachie 2012 (AJ 144, 4), fortgeführt
  bis Januar 2021, als FITS-Tabelle vom kanadischen Datenzentrum CADC. Das
  Skript liest sie ohne Abhängigkeiten. Übernommen sind 95 Galaxien bis
  1.500 kpc (4,9 Mio. Lichtjahre) von der Sonne: Ort aus RA, Dek und
  Entfernungsmodul, umgerechnet in Ekliptik-Koordinaten wie der Rest der App,
  dazu Helligkeit, Halblichtradius, Elliptizität und Positionswinkel. Einträge
  mit „*“ (noch nicht sicher als Galaxie bestätigt) fehlen.
- **Abweichungen im Katalog:** Die Andromeda-Galaxie selbst fehlt in der
  Tabelle; Ort und Entfernung (783 kpc) stehen von Hand im Skript, nach den
  Tabellen 1 und 2 des Papers. Für M31, M33, LMC und SMC misst die Rötung
  E(B−V) auch den eigenen Staub der Galaxie; ihre absolute Helligkeit kommt
  deshalb aus Tabelle 3 (M31: aus V = 3,44 mit der Vordergrund-Rötung 0,062).
- **Form:** Andromeda, die Dreiecksgalaxie und die Große Magellansche Wolke
  sind geneigte Scheiben mit Bulge und leichten Spiralarmen (Neigung 77°, 54°
  und 35°; Skalenlängen 5,3, 1,5 und 1,5 kpc). Diese Werte stehen nicht im
  Katalog und sind gerundet. Die Kleine Magellansche Wolke ist ein länglicher
  Haufen, die übrigen 91 Zwerggalaxien sind Ellipsoide mit ihrer gemessenen
  Größe, Elliptizität und Lage am Himmel.
- **Darstellung** (`src/scene/LocalGroup.tsx`, Shader gemeinsam mit der
  Milchstraße in `src/scene/glowPoints.ts`): wie die Milchstraße aus weichen
  Flecken und einzelnen Sternen. Die Helligkeit je Fleck folgt aus einer
  Flächenhelligkeit, die mit der Leuchtkraft wächst; beim Herauszoomen wird
  eine Galaxie so von selbst kleiner und schwächer. Ferne Zwerge bleiben als
  Punkte sichtbar.
- **Bedienung:** Fünfter Sprungknopf „Lokale Gruppe“; auf dem Handy tragen die
  Knöpfe kurze Namen (Oort, Sterne, Lok. Gruppe), damit alle in eine Zeile
  passen. Die Übersicht blickt auf die Mitte zwischen Milchstraße und
  Andromeda, quer zu ihrer Verbindungslinie. Elf Galaxien haben einen Namen,
  ein Infofeld und stehen in der Suche: Andromeda, Dreiecksgalaxie, Große und
  Kleine Magellansche Wolke, Sagittarius-Zwerggalaxie, M32, M110, Barnards
  Galaxie, Leo I, Fornax und Sculptor. Fakten: Entfernung, Art, Leuchtkraft
  und wie lange ihr Licht unterwegs war. Ein Klick auf einen Namen fliegt hin
  und zeigt die Galaxie so, wie wir sie von hier aus sehen.
  „Milchstraße · Sie sind hier“ führt zurück zur Milchstraße.
- **Übergang:** Die Lokale Gruppe blendet zwischen 250.000 und 600.000
  Lichtjahren Abstand der Kamera zur Sonne ein, in ihrer eigenen Stufe immer
  (sonst blieben die nahen Magellanschen Wolken unsichtbar). In der Übersicht
  der Milchstraße bleibt sie aus; die Sagittarius-Zwerggalaxie stünde dort als
  heller Fleck über dem Zentrum. Die Namen der Spiralarme weichen ab 300.000
  Lichtjahren denen der Galaxien.
- **Kamera und Maßstab:** Die ferne Schnittebene liegt jetzt bei 10¹⁵
  Einheiten; die Übersicht steht bei echten Größen gut 10¹² Einheiten weit
  draußen. Die Maßstabsleiste zeigt dort „Mio. Lichtjahre“. Namen, die am
  rechten Rand nicht mehr passen, stehen links vom Punkt.
- **Layout bei mittlerer Breite:** Zwischen 768 und 1280 Pixeln lag die
  Zeitleiste über der linken Spalte, und die Quellenzeile lag unter der
  Zeitleiste. Die Zeitleiste rückt dort jetzt rechts neben die Spalte, die
  Quellen stehen in einer eigenen Zeile unter der Szene, und Info-, Tour- und
  Ereignisfeld richten ihre Höhe nach der gemessenen Höhe der Zeitleiste.

### Phase 6 – Spielen und Lernen

#### Phase 6a – Ich und die anderen Welten ✅ umgesetzt am 10.12.2026

- [x] **Wie alt wäre ich auf …?** und **Wie viel wiege ich auf …?**
- [x] **Vergleich:** zwei Körper nebeneinander in echter Größe

**Ergebnis und Abweichungen**

- **Du auf …** (`src/ui/YouSection.tsx`, Rechnung in `src/sim/you.ts`): Im
  Infofeld steht ein Abschnitt „Du auf dem Mars“. Nach Geburtstag und Gewicht
  zeigt er das Alter in Jahren des Körpers, den nächsten Geburtstag dort und
  was eine Waage anzeigen würde. Die Angaben bleiben im `localStorage` dieses
  Browsers. Auf der Erde zählt das Kalenderjahr, sonst der siderische Umlauf.
  Kometen bekommen kein Alter, Halleys Umlauf schwankt um Jahre.
- **Schwere:** Die Werte für Planeten, Pluto und Mond stehen unverändert aus dem
  NASA Planetary Fact Sheet in den Daten, die der Sonne (274 m/s²) aus dem Sun
  Fact Sheet. Die Waage rechnet mit 9,8 m/s² für die Erde, damit sie dort genau
  das eigene Gewicht zeigt. Bei den Gasplaneten gilt der Wert in der Höhe mit
  1 bar, darauf weist ein Satz hin. Ceres, Vesta und die übrigen Zwergplaneten
  bekommen nur das Alter; ihre Schwere steht nicht im Fact Sheet.
- **Größenvergleich** (`src/ui/ComparePanel.tsx`, `src/ui/compare.ts`,
  `src/scene/CompareView.tsx`): „Größe vergleichen“ im Infofeld öffnet ihn an
  dessen Stelle. Zwei Auswahlfelder mit Sonne, Planeten, Kleinkörpern und
  Monden, eine eigene kleine Szene mit orthografischer Kamera (eine Einheit pro
  Pixel), beide Körper unten bündig im selben Maßstab, Saturn mit Ring. Was
  kleiner als drei Pixel wird, markiert ein gestrichelter Kreis. Darunter ein
  Satz („Die Sonne ist 109-mal so breit wie die Erde. Die Erde passt rund
  1,3 Millionen Mal hinein.“) und eine Tabelle mit Durchmesser, Schwerkraft,
  Eigendrehung und Umlauf. Die Szene wird erst geladen, wenn jemand vergleicht.
  Esc, eine andere Auswahl, die Ereignisliste und die Tour schließen ihn.

#### Phase 6b – Quiz

- [ ] **Quiz:** Die Frage erscheint, die Antwort ist ein Klick auf den
      richtigen Körper

#### Phase 6c – Gravitations-Sandkasten

- [ ] **Gravitations-Sandkasten:** Körper mit Masse und Startgeschwindigkeit
      hineinwerfen, Integrator im Worker, Bahnspuren

#### Phase 6d – Missionsspiel

- [ ] **Missionsspiel:** Sonde zum Mars, Startfenster und Treibstoff, Hohmann-
      Transfer zum Sehen, Bahn mit `GravitySimulator` berechnet

### Phase 7 – Teilen und Ausliefern

- [ ] Zustand in der URL (`?body=saturn&date=2030-01-01&scale=real`)
- [ ] PWA: offline nutzbar, installierbar
- [ ] Deployment als statische Seite
- [ ] Leistungsbudget prüfen: erster Download ohne hochaufgelöste Texturen
      unter 3 MB, Szene sichtbar in unter 2 s
- [ ] Barrierefreiheit prüfen: Tastatur, Screenreader-Texte für die
      ausgewählten Körper, reduzierte Bewegung (`prefers-reduced-motion`)

---

## 4. Offene Entscheidungen

| Frage | Optionen | Vorschlag |
| --- | --- | --- |
| ~~Texturen~~ | Entschieden in Phase 1: Solar System Scope (CC BY 4.0), 2K | – |
| Hosting | GitHub Pages · Cloudflare Pages · Netlify | GitHub Pages, wenn das Repo dort liegt |
| Sprache | Nur Deutsch · Deutsch und Englisch | Erst nur Deutsch, Texte aber gesammelt in einer Datei |
| Zielgeräte | Handy gleichwertig · Handy eingeschränkt | Gleichwertig, aber mit Qualitätsstufen |
| Projektlizenz | MIT · keine | Selbst entscheiden |

## 5. Risiken

| Risiko | Gegenmaßnahme |
| --- | --- |
| Leistung auf dem Handy (Shader, Partikel, große Texturen) | Qualitätsstufen, `PerformanceMonitor`, 2k-Texturen als Standard |
| Rechenungenauigkeit bei großen Abständen | Floating origin und logarithmischer Tiefenpuffer, eingebaut in Phase 2 |
| astronomy-engine wird nicht mehr gepflegt | Gekapselt in `ephemeris.ts`, Ergebnisse durch Tests abgesichert |
| R3F 9 bindet React an `<19.4` | React auf `~19.3` festlegen, zusammen mit R3F aktualisieren |
| TypeScript 7 ist neu | Nur für die Typprüfung genutzt, zur Not zurück auf 6.0 |
| Der Umfang wächst | Jede Phase ist für sich lieferbar, die Phasen 4 und 5 sind frei kombinierbar |
