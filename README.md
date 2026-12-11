# Sonnensystem

Interaktive 3D-Simulation unseres Sonnensystems im Browser, auf Deutsch.

> **Stand:** Echte Positionen zu jedem Datum zwischen 1600 und 2400, drei
> Maßstäbe, Pluto, 22 Monde, Asteroiden- und Kuipergürtel mit Ceres, Vesta,
> Eris, Haumea und Makemake, Komet Halley mit Schweif, eine Suche, ein
> Schalter für die echte Eigendrehung, die Heliosphäre mit Voyager 1 und 2, die
> Oortsche Wolke und der hypothetische Planet Neun (Phase 3d), dazu eine Erde
> mit Tag und Nacht, eine brodelnde Sonne mit Korona und Schatten am
> Saturnring (Phase 4a), ein Lichtstrahl in echter Lichtgeschwindigkeit und
> eine Liste kommender Himmelsereignisse (Phase 4b), eine geführte Tour von der
> Sonne bis Pluto und echte Klänge von Raumsonden (Phase 4c), die
> Nachbarsterne bis 50 Lichtjahre (Phase 5a), ein Modell der Milchstraße
> nach Messungen (Phase 5b), die Lokale Gruppe mit Andromeda und 94
> weiteren Galaxien (Phase 5c), dazu „Du auf …“ mit dem eigenen Alter und
> Gewicht auf anderen Welten und ein Größenvergleich zweier Körper (Phase 6a).
> Wie es weitergeht, steht in [PLAN.md](PLAN.md).

## Funktionen

- Sonne, acht Planeten und Pluto in 3D, mit Texturen. Die Milchstraße bildet
  den Hintergrund.
- **Erde:** Tag- und Nachtseite mit Stadtlichtern, ziehende Wolken, ein blauer
  Saum der Lufthülle und die Sonne, die sich im Meer spiegelt. Bei Echtzeit
  liegt die Tag-Nacht-Grenze dort, wo sie gerade wirklich liegt.
- **Sonne:** brodelnde Oberfläche, zum Rand hin dunkler, mit Korona.
- **Saturn:** Der Ring wirft seinen Schatten auf den Planeten und der Planet
  seinen auf den Ring, je nach Datum (die Lage ändert sich über 29 Jahre).
- **Monde:** der Erdmond, Phobos und Deimos, die vier Galileischen Monde, die
  sieben großen Saturnmonde von Mimas bis Iapetus, die fünf großen Uranusmonde
  von Miranda bis Oberon, Triton, Charon und Dysnomia (der Mond von Eris), jeder
  an seiner echten Position. Sie zeigen ihrem Planeten immer
  dieselbe Seite, und sie erscheinen mit ihren Bahnen, sobald man sich einem
  Planeten nähert. In der Liste stehen sie unter dem gewählten Planeten.
- **Gürtel:** rund 33.000 echte Asteroiden und transneptunische Objekte, jedes
  auf seiner eigenen Bahn: der Hauptgürtel zwischen Mars und Jupiter, die
  Trojaner-Schwärme 60° vor und hinter Jupiter und der Kuipergürtel jenseits
  von Neptun.
- **Zwergplaneten und Asteroiden:** Ceres und Vesta mit den Karten der Sonde
  Dawn, dazu Eris, Haumea (eiförmig, mit Ring) und Makemake, jeweils mit Bahn
  und Infofeld.
- **Komet Halley** auf seiner echten Bahn, Umlauf für Umlauf an JPL Horizons
  angepasst. In Sonnennähe wachsen Koma und zwei Schweife: der bläuliche
  Ionenschweif genau von der Sonne weg, der weißliche Staubschweif gebogen.
  „Hinspringen“ im Infofeld springt kurz vor die nächste Sonnennähe (28.07.2061)
  und zeigt den Kometen von der Seite.
- **Weiter draußen:** Die Heliosphäre, die Blase des Sonnenwinds, mit
  Heliopause und Termination Shock; Voyager 1 und 2 auf ihren echten Bahnen seit
  1977, mit Entfernung, Lichtlaufzeit und Tempo zum angezeigten Datum; die
  Oortsche Wolke bis 100.000 AE, deutlich als vermutet gekennzeichnet. Ein
  Klick in der Liste fliegt hinaus, das Mausrad zoomt bis zur ganzen Wolke.
- **Planet Neun, hypothetisch:** kein Punkt, sondern ein Band aus Bahnen, die
  zu den Beobachtungen passen, mit der wahrscheinlichsten Bahn gestrichelt.
  Gefunden ist er nicht.
- **Lichtlaufzeit:** Im Infofeld steht, wie lange das Licht der Sonne bis zum
  Körper braucht. „Losschicken“ schickt einen Lichtstrahl los, der in echter
  Zeit dorthin läuft, auf Wunsch 10- oder 100-mal so schnell.
- **Ereignisse:** kommende Sonnen- und Mondfinsternisse, Merkur- und
  Venustransits, enge Begegnungen der hellen Planeten und Planetenparaden,
  jeweils fünf Jahre ab dem angezeigten Datum. Ein Klick springt hin, und
  Linien zeigen, wohin man von der Erde aus blickt.
- **Nachbarsterne:** Über die Oortsche Wolke hinaus stehen alle 981 bekannten
  Sterne im Umkreis von 50 Lichtjahren an ihrem echten Ort, gefärbt nach ihrer
  Temperatur. 17 bekannte wie Proxima Centauri, Sirius und Wega haben einen
  Namen und ein Infofeld. Sprungknöpfe führen zu Planeten, Oortscher Wolke und
  Nachbarsternen; eine Leiste unten links zeigt den Maßstab in Kilometern, AE
  oder Lichtjahren.
- **Milchstraße:** ein Modell nach Messungen, kein Foto, denn von außen hat
  sie niemand gesehen. Die Spiralarme folgen den Entfernungen von rund 200
  Sternentstehungsgebieten, die Sonne liegt im Orion-Arm, 26.700 Lichtjahre
  vom Zentrum. Wo nicht gemessen ist, sind die Arme blasser.
- **Lokale Gruppe:** 95 Galaxien bis 4,9 Millionen Lichtjahre an ihrem
  gemessenen Ort, darunter Andromeda, die Dreiecksgalaxie, die Magellanschen
  Wolken und viele Zwerggalaxien. Elf bekannte haben ein Infofeld; ein Klick
  zeigt sie so, wie wir sie von hier aus sehen.
- **Du auf …:** Mit Geburtstag und Gewicht zeigt das Infofeld, wie viele
  Mars- oder Jupiterjahre man alt ist, wann der nächste Geburtstag dort ist und
  was die Waage auf Planeten, Pluto, Mond und Sonne anzeigt. Die Angaben
  bleiben nur im Browser.
- **Größenvergleich:** zwei beliebige Körper, von der Sonne bis Halley,
  maßstabsgetreu nebeneinander, mit einem Satz wie „Die Erde passt rund
  1.400-mal hinein“ und den wichtigsten Werten im Vergleich.
- **Tour:** zehn Stationen von der Sonne bis Pluto, je mit einer kurzen Tafel.
  Die Kamera fliegt hin und kreist langsam; die Tour läuft von selbst weiter
  oder auf Knopfdruck.
- **Ton:** ein leiser Hintergrundklang und echte Aufnahmen von Raumsonden, die
  Plasma- und Funkwellen hörbar machen: Sonne, Erde, Jupiter, Saturn und die
  Heliopause. Standardmäßig aus; „Anhören“ im Infofeld geht immer.
- **Suche:** „/“ oder ein Tipp ins Suchfeld, dann zum Beispiel „Ganymed“.
  Deutsche und englische Namen, ohne Umlaute und mit einem Tippfehler; Enter
  fliegt hin.
- **Echte Positionen:** Jeder Körper steht dort, wo er zum angezeigten Datum
  wirklich steht, auf seiner echten, elliptischen und geneigten Bahn. Bei den
  Planeten stimmen die Werte mit JPL Horizons auf besser als 0,01 % überein,
  bei Ceres und den anderen neuen Körpern auf etwa 1° oder besser.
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
  Monde, bei Monden Abstand zum Planeten und Entdeckung, bei Zwergplaneten und
  Asteroiden die Entdeckung statt der Temperatur. Escape, ein Klick ins Leere
  oder das ✕ führen zurück zur Übersicht.
- Auf dem Handy ist die Liste eine waagerechte Leiste, und der gewählte Körper
  steht oberhalb des Infofelds.
- Auf schwachen Geräten schaltet sich das Leuchten der Sonne ab, und die
  Auflösung sinkt.

Bei schnellem Zeitraffer dreht sich jeder Körper mit höchstens einer Umdrehung
in vier Sekunden; sonst würde sich die Erde schon bei einem Tag pro Sekunde
einmal pro Sekunde drehen und nur flimmern. Der Schalter „Echte Drehung“ neben
den Tempostufen hebt diese Grenze auf.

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
| `npm run to-science` | Prüfen, bauen und nach Science & Fun kopieren (siehe unten) |

Vor einem Commit sollten `lint`, `typecheck` und `test` grün sein.

## In Science & Fun

Ausgeliefert wird das Sonnensystem auf Science & Fun unter
[science.elmarhepp.de/apps/sonnensystem/](https://science.elmarhepp.de/apps/sonnensystem/).
Die Übersicht dort zeigt es als eigene Kachel. Dort liegt nur der fertige Build
mit relativen Pfaden. Die Links „← Science & Fun“, Impressum und Datenschutz im
Kopf zeigen deshalb auf die Übersicht von Science & Fun. Bis Dezember 2026 lag
es in der Spielesammlung; alte Links auf `games.elmarhepp.de/games/sonnensystem/`
werden dorthin weitergeleitet.

```bash
npm run to-science   # Lint, Typen, Tests, Build, dann ../science-and-fun/apps/sonnensystem/ komplett ersetzen
cd ../science-and-fun
git add apps/sonnensystem && git commit -m "Sonnensystem: … (sonnensystem <commit>)"
git push && ./deploy.sh main elmarhepp
```

Das Repo `science-and-fun` muss dazu neben diesem liegen. Im Commit dort den
Commit von hier nennen.

## Aufbau

```
src/
  data/bodies.ts      Daten von Sonne, Planeten und Pluto, Texturen, Quellen
  data/moons.ts       Daten der Monde
  data/smallBodies.ts Ceres, Vesta, Eris, Haumea, Makemake, Halley mit angepassten Bahnen
  data/halleyOrbit.ts Halleys Bahn je Umlauf (erzeugt von scripts/fit-halley.py)
  data/outer.ts       Heliosphäre, Oortsche Wolke, Voyager 1 und 2: Texte und Maße
  data/sunInfo.ts     Die Sonne für Liste, Suche und Infofeld
  data/tour.ts        Stationen und Texte der Tour
  data/sounds.ts      Klänge aus dem All: Datei, Erklärung, Quelle
  data/nearStars.ts   Sterne bis 50 Lichtjahre (erzeugt von scripts/fetch-hyg.py)
  data/stars.ts       Bekannte Nachbarsterne: Namen, Texte, Infofeld
  data/milkyWay.ts    Milchstraße: Spiralarme (Reid u. a. 2019), Balken, Infofeld
  data/localGroup.ts  Galaxien der Lokalen Gruppe (erzeugt von scripts/fetch-local-group.py)
  data/localGroupInfo.ts Bekannte Galaxien: Namen, Texte, Infofeld
  audio/sound.ts      Ton: Hintergrundklang (Web Audio) und Aufnahmen
  data/voyagerPath.ts Bahnen der Voyagers (erzeugt von scripts/fetch-voyager.py)
  sim/                Rechenkern ohne React und Three.js
    clock.ts            Datum (Tage seit J2000), Tempo, erlaubter Zeitraum
    ephemeris.ts        Positionen, Bahnen und Ausrichtung aus astronomy-engine,
                        dazu angepasste Bahnen für Titan, Triton, Phobos, Deimos
    moonOrbits.ts       Ellipsen für Saturn- und Uranusmonde, Charon, Dysnomia
                        (erzeugt von scripts/fit-moon-ellipses.py)
    kepler.ts           Positionen aus Bahnelementen (Zweikörperproblem), auch je Umlauf
    comet.ts            Länge und Richtung der Kometenschweife
    probe.ts            Ort und Tempo der Raumsonden
    heliosphere.ts      Form von Heliopause und Termination Shock
    planetNine.ts       Mögliche Bahnen von Planet Neun
    belt.ts             Liest die Gürteldaten und rechnet wie der Shader
    rotation.ts         Eigendrehung für die Anzeige
    starColor.ts        Sternfarbe aus dem Farbindex B-V
    galaxy.ts           Spiralarme, galaktische Koordinaten, Punktwolke der Milchstraße
    localGroup.ts       Form und Punktwolke der Galaxien der Lokalen Gruppe
    events.ts           Finsternisse, Transits, Konjunktionen, Planetenparaden
    light.ts            Lichtlaufzeit von der Sonne
    you.ts              Alter, nächster Geburtstag und Gewicht auf anderen Welten
    fixtures/           Referenzwerte von JPL Horizons für die Tests
  scene/              3D-Szene (React Three Fiber)
    layout.ts           Maßstäbe: wo steht was, wie groß ist es
    camera.ts           Kameraabstände und Anflug, ohne Three.js gerechnet
    world.ts            Zustand pro Frame und schwebender Ursprung
    SimClock.tsx        Rechnet jedes Frame Datum, Maßstab und Positionen
    Belts.tsx           Gürtel als Punkte, Positionen im Vertex-Shader
    CometTail.tsx       Koma und Schweife als Teilchen im Shader
    cometView.ts        Schweif in Szeneneinheiten, für Schweif und Kamera
    scaleGlsl.ts        Maßstab als GLSL, für Gürtel, Heliosphäre und Wolke
    Heliosphere.tsx     Heliopause und Termination Shock als leuchtende Hüllen
    OortCloud.tsx       Oortsche Wolke als Punkte
    Probe.tsx           Raumsonde mit ihrem Weg seit dem Start
    PlanetNine.tsx      Band der möglichen Bahnen von Planet Neun
    Earth.tsx           Erde: Tag und Nacht, Wolken, Lufthülle (Shader)
    Sun.tsx             Sonne: brodelnde Oberfläche und Korona (Shader)
    ringShadow.ts       Schatten zwischen Körper und Ring, als GLSL
    glowTexture.ts      Weicher runder Leuchtpunkt für Koma und Lichtstrahl
    LightBeam.tsx       Lichtstrahl von der Sonne zum gewählten Körper
    SightLines.tsx      Sichtlinien von der Erde zu einem Ereignis
    NearStars.tsx       Nachbarsterne, ihre Namen und die Abstandsringe
    MilkyWay.tsx        Milchstraße als Punktwolke mit Namen der Arme
    LocalGroup.tsx      Galaxien der Lokalen Gruppe mit ihren Namen
    glowPoints.ts       Shader für Lichtflecken und Sterne, für beide Galaxienansichten
    CompareView.tsx     Eigene kleine Szene für den Größenvergleich
    labelLayout.ts      Namen entflechten und auf den Bildschirm projizieren
    outerLayout.ts      Kamerarahmen für Heliosphäre, Wolke, Sonden, Sterne, Galaxien
    …                   Planeten, Monde, Ring, Bahnen, Kamera, Effekte
  ui/                 Oberfläche: Zeitleiste, Maßstab, Infofeld, Liste, Suche, Ladeanzeige
    bodySearch.ts       Trefferlogik der Suche
    EventsPanel.tsx     Liste der Ereignisse mit Filter, ein Klick springt hin
    eventText.ts        Titel und Beschreibung der Ereignisse
    LightRow.tsx        Lichtlaufzeit im Infofeld, startet den Lichtstrahl
    TourPanel.tsx       Tafel der Tour mit Weiter, Zurück und Restzeit
    YouSection.tsx      „Du auf …“ im Infofeld: Alter und Gewicht
    ComparePanel.tsx    Größenvergleich; Auswahl, Satz und Anordnung in compare.ts
    StageSwitch.tsx     Sprung zu Planeten, Oortscher Wolke, Nachbarsternen, Milchstraße, Lokaler Gruppe
    GalaxyNote.tsx      Hinweis „Modell nach Messungen, kein Foto“
    ScaleBar.tsx        Maßstabsleiste; die Länge rechnet scaleBarLength.ts
  store.ts            Gemeinsamer Zustand (zustand) und Simulationsdatum
  App.tsx             Setzt alles zusammen
public/textures/      Texturen (2K, Monde, Ceres und Vesta 1K)
public/audio/         Aufnahmen von Raumsonden (University of Iowa)
public/data/          Bahnen der Gürtelkörper (small-bodies.bin, 15 Byte je Körper)
scripts/
  to-science.sh               Build nach Science & Fun kopieren
  fetch-moon-vectors.py       Referenzwerte der Monde von JPL Horizons holen
  fit-moons.py                Kreisbahnen der Monde an JPL Horizons anpassen
  fit-moon-ellipses.py        Ellipsen der Monde aus Phase 3d an Horizons anpassen
  fetch-small-bodies.py       Gürtelkörper aus der JPL Small-Body Database holen
  fetch-small-body-vectors.py Referenzwerte für Ceres und Co. von JPL Horizons holen
  fit-small-bodies.py         Bahnelemente von Ceres und Co. an Horizons anpassen
  fit-halley.py               Halleys Bahn je Umlauf an Horizons anpassen
  fetch-voyager.py            Bahnen der Voyagers von Horizons holen und ausdünnen
  fetch-hyg.py                Sterne bis 50 Lichtjahre aus dem HYG-Katalog ziehen
  fetch-local-group.py        Galaxien der Lokalen Gruppe aus dem Katalog von McConnachie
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
  (metrische Tabelle, Stand 13.11.2026) und sind unverändert übernommen, auch
  die Schwerebeschleunigung für „Du auf …“; die der Sonne stammt aus dem
  [NASA Sun Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html). Die
  Beschreibungstexte sind eigene Formulierungen.
- Positionen und Ausrichtungen berechnet
  [astronomy-engine](https://github.com/cosinekitty/astronomy) (MIT). Geprüft
  wird gegen [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/). Titan, Triton,
  Phobos und Deimos fehlen in astronomy-engine; ihre Kreisbahnen sind an Horizons
  angepasst. Für die Monde von Saturn (außer Titan) und Uranus, für Charon und
  Dysnomia sind Ellipsen an Horizons von 2000 bis 2050 angepasst, bei Mimas und
  Tethys mit ihrer gegenseitigen Resonanz als Schwingung im Bahnwinkel. Fehler:
  meist unter 1°, bei Mimas 3,5°, bei Miranda 4,9°, weil ihre geneigte Bahn
  wandert.
- Bahnen und Radien der Monde: [JPL Solar System Dynamics](https://ssd.jpl.nasa.gov/sats/phys_par/).
- Gürtel, Zwergplaneten und Asteroiden: Bahnen und Maße aus der
  [JPL Small-Body Database](https://ssd.jpl.nasa.gov/tools/sbdb_query.html).
  Für Ceres, Vesta, Eris, Haumea und Makemake sind die Bahnelemente an Horizons
  von 1600 bis 2400 angepasst, weil die Elemente zu einem einzelnen Datum über
  Jahrhunderte um bis zu 39° abweichen.
- Komet Halley: JPL Horizons (Lösung JPL#75). Jupiter und Saturn ändern seine
  Umlaufzeit von 73 bis 77 Jahren; deshalb gilt je Umlauf eine eigene Ellipse,
  zwischen denen im Aphel über fünf Jahre übergeblendet wird. Fehler von 1600 bis
  2400: höchstens 0,3° und 1,4 % im Abstand. Der Schweif ist vereinfacht und bei
  „Schön“ dreimal so lang wie echt.
- Voyager 1 und 2: JPL Horizons vom Start bis 2100 (Bahnlösung von 2022),
  danach unter der Schwerkraft der Sonne weitergerechnet.
- Heliosphäre: Richtung des interstellaren Winds von IBEX (McComas u. a. 2015),
  Durchgänge durch Termination Shock und Heliopause von der
  [NASA](https://science.nasa.gov/mission/voyager/interstellar-mission/). Die Form
  ist ein einfaches Modell, das diese vier Durchgänge trifft; wie lang der
  Schweif ist, weiß niemand genau.
- Planet Neun: Bahnelemente aus Brown & Batygin,
  [„The Orbit of Planet Nine“](https://arxiv.org/abs/2108.09868), AJ 162, 219
  (2021). Ob es ihn gibt, ist offen.
- Oortsche Wolke: Ausdehnung nach
  [NASA Science](https://science.nasa.gov/solar-system/oort-cloud/). Sie ist nie
  beobachtet worden; die Punkte zeigen nur, wo sie vermutet wird.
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
- Enceladus, Tethys, Dione, Rhea und Iapetus: gemeinfreie Karten der Sonde
  Cassini (NASA/JPL/SSI, über
  [USGS Astrogeology](https://astrogeology.usgs.gov/search)), auf
  1024 × 512 Pixel verkleinert und aufgehellt. Die Karten sind auf gleichmäßige
  Helligkeit gerechnet; die zwei Farben von Iapetus sind darin nur schwach zu
  sehen. Charon: Karte der Sonde New Horizons (NASA/JHUAPL/SwRI, über USGS),
  Süden mit einem neutralen Ton gefüllt. Mimas, die Uranusmonde und Dysnomia
  sind einfarbig.
- Ceres und Vesta: Karten der Mission Dawn
  (NASA/JPL-Caltech/UCLA/MPS/DLR/IDA, über
  [USGS Astrogeology](https://astrogeology.usgs.gov/search)), auf
  1024 × 512 Pixel verkleinert, Lücken an den Polen aufgefüllt. Eris, Haumea und
  Makemake sind einfarbig, weil es von ihnen keine Karten gibt.
- Nachbarsterne: [HYG-Datenbank v4.1](https://github.com/astronexus/HYG-Database)
  unter [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Die
  daraus erzeugte Liste `src/data/nearStars.ts` steht unter derselben Lizenz.
- Milchstraße: eigenes Modell. Spiralarme nach
  [Reid u. a. 2019](https://arxiv.org/abs/1910.03357) (ApJ 885, 131),
  Abstand zum Zentrum nach GRAVITY Collaboration 2019, Balken nach Wegg,
  Gerhard & Portail 2015.
- Lokale Gruppe: Katalog von A. W. McConnachie,
  [„The Observed Properties of Dwarf Galaxies in and around the Local Group“](https://www.cadc-ccda.hia-iha.nrc-cnrc.gc.ca/en/community/nearby/)
  (AJ 144, 4, 2012; Stand Januar 2021). Die Formen von Andromeda, Dreiecksgalaxie
  und Magellanschen Wolken sind ein eigenes Modell.
- Klänge: Aufnahmen der Plasmawellen-Instrumente von Cassini, Voyager 1 und
  Injun 3, bereitgestellt von NASA und der
  [University of Iowa](https://space-audio.org/) unter
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (Saturn:
  [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)). Sie liegen
  unverändert in `public/audio/`.
- Die Namensnennung steht im Infofeld und unten rechts auf großen Bildschirmen.
- Die Maße des Saturnrings (C-Ring innen bis A-Ring außen) sind aus den Radien in
  Kilometern berechnet, siehe `src/data/bodies.ts`.

## Lizenz

Noch keine Lizenz festgelegt.
