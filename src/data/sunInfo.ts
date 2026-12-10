/**
 * Die Sonne in Liste, Suche und Infofeld. Sie ist kein Körper mit Bahn; wie die
 * Heliosphäre steht sie deshalb als Eintrag mit festen Fakten da.
 *
 * Quelle: NASA Sun Fact Sheet (Durchmesser, Masse, Temperaturen, Drehung) und NASA
 * Science (Alter, Masseanteil, Fusion).
 */
import type { Feature } from './outer';

export const SUN_COLOR = '#ffd27a';

export const sunInfo: Feature = {
  id: 'sun',
  kind: 'star',
  name: 'Sonne',
  nameEn: 'Sun',
  hint: 'Stern',
  description:
    'Ein gewöhnlicher Stern, einer von mehr als hundert Milliarden in der Milchstraße. Die Sonne hält 99,86 Prozent der Masse des Sonnensystems. In ihrem Kern verschmelzen jede Sekunde rund 600 Millionen Tonnen Wasserstoff zu Helium; die Energie braucht Zehntausende Jahre bis an die Oberfläche und von dort gut acht Minuten bis zur Erde.',
  display: { color: SUN_COLOR },
  facts: [
    { icon: '📏', label: 'Durchmesser', value: '1.391.400 km' },
    { icon: '⚖️', label: 'Masse', value: '333.000 Erden' },
    { icon: '🌡️', label: 'Oberfläche', value: '5.500 °C' },
    { icon: '🔥', label: 'Kern', value: '15 Mio. °C' },
    { icon: '🌀', label: 'Eigendrehung', value: '25 Tage am Äquator, 35 an den Polen', wide: true },
    { icon: '⏳', label: 'Alter', value: '4,6 Mrd. Jahre' },
  ],
  source: {
    name: 'NASA Sun Fact Sheet',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html',
  },
};
