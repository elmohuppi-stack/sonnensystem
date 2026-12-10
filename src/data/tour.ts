/**
 * Geführte Tour von der Sonne bis Pluto: an jeder Station fliegt die Kamera hin, und
 * eine Tafel erzählt das Wichtigste. Zahlen nach NASA Planetary Fact Sheet und NASA
 * Science.
 */

export interface TourStop {
  /** Körper, den die Kamera anfliegt (Liste, Suche und Infofeld kennen ihn). */
  id: string;
  title: string;
  text: string;
}

/** So lange bleibt die Tour bei einer Station, wenn sie von selbst weiterläuft. */
export const TOUR_STOP_SECONDS = 20;

export const TOUR: readonly TourStop[] = [
  {
    id: 'sun',
    title: 'Ein ganz gewöhnlicher Stern',
    text: 'Die Sonne hält 99,86 Prozent der Masse des Sonnensystems. In ihrem Kern verschmelzen jede Sekunde rund 600 Millionen Tonnen Wasserstoff zu Helium. Ihr Licht ist gut acht Minuten unterwegs, bis es die Erde erreicht.',
  },
  {
    id: 'mercury',
    title: 'Glühend heiß und eiskalt',
    text: 'Merkur braucht nur 88 Tage für eine Runde um die Sonne. Weil er kaum Luft hat, wird es am Tag 430 °C heiß und in der Nacht −180 °C kalt. Von einem Sonnenaufgang zum nächsten vergehen dort 176 Erdtage, zwei Merkurjahre.',
  },
  {
    id: 'venus',
    title: 'Unter den Wolken der Venus',
    text: 'Venus ist fast so groß wie die Erde. Unter ihren Wolken aus Schwefelsäure herrschen 465 °C und ein 90-mal so hoher Luftdruck. Sie dreht sich rückwärts und so langsam, dass eine Drehung länger dauert als ein Umlauf um die Sonne.',
  },
  {
    id: 'earth',
    title: 'Unser Zuhause',
    text: 'Der einzige Ort, von dem wir wissen, dass es dort Leben gibt. Flüssiges Wasser bedeckt 71 Prozent der Oberfläche. Der Mond ist für einen Planetenmond ungewöhnlich groß und hält die Erdachse ruhig, und damit die Jahreszeiten.',
  },
  {
    id: 'mars',
    title: 'Der rote Wüstenplanet',
    text: 'Rost färbt den Staub des Mars rot. Hier steht Olympus Mons, mit rund 22 km der höchste bekannte Vulkan im Sonnensystem. Ausgetrocknete Flusstäler zeigen, dass einmal Wasser floss. Hinter dem Mars beginnt der Asteroidengürtel.',
  },
  {
    id: 'jupiter',
    title: 'Der Riese',
    text: 'Jupiter hat zweieinhalbmal so viel Masse wie alle anderen Planeten zusammen. Der Große Rote Fleck ist ein Wirbelsturm, größer als die Erde, und wird seit fast 200 Jahren beobachtet. Seine vier großen Monde entdeckte Galileo Galilei 1610.',
  },
  {
    id: 'saturn',
    title: 'Ringe aus Eis',
    text: 'Saturns Hauptringe sind von Rand zu Rand rund 270.000 km breit, aber meist nur zehn Meter bis einen Kilometer dick. Sie bestehen fast ganz aus Eis, vom Staubkorn bis zum Brocken so groß wie ein Haus. Saturn selbst ist leichter als Wasser.',
  },
  {
    id: 'uranus',
    title: 'Der gekippte Planet',
    text: 'Uranus liegt auf der Seite, seine Achse ist um 98 Grad geneigt. So scheint die Sonne an jedem Pol 42 Jahre lang ohne Pause, dann folgen 42 Jahre Nacht. 1781 fand Wilhelm Herschel ihn als ersten Planeten mit dem Fernrohr.',
  },
  {
    id: 'neptune',
    title: 'Erst berechnet, dann gefunden',
    text: 'Kleine Abweichungen in der Bahn des Uranus verrieten Neptun, bevor ihn jemand sah; 1846 stand er fast genau dort, wo die Rechnung ihn vermutete. Seine Winde erreichen 2.000 km/h, schneller als irgendwo sonst. Für eine Runde braucht er 165 Jahre.',
  },
  {
    id: 'pluto',
    title: 'Ein Herz aus Eis',
    text: 'Seit 2006 gilt Pluto als Zwergplanet. Als New Horizons 2015 vorbeiflog, zeigte sich ein helles Gebiet in Form eines Herzens, seine eine Hälfte eine Ebene aus gefrorenem Stickstoff. Sein Mond Charon ist halb so groß wie er; beide kreisen um einen Punkt zwischen sich.',
  },
];
