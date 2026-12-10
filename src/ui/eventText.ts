import { planets } from '../data/bodies';
import { msFromUt } from '../sim/clock';
import type { SkyEvent } from '../sim/events';
import { formatDate, formatDuration, number } from './format';

/** Filter der Liste: Finsternisse samt Transits, oder Begegnungen der Planeten. */
export type EventGroup = 'finsternisse' | 'planeten';

export function eventGroup(event: SkyEvent): EventGroup {
  return event.kind === 'konjunktion' || event.kind === 'parade' ? 'planeten' : 'finsternisse';
}

/** Scheinbarer Durchmesser des Vollmonds in Grad, als Vergleich für enge Begegnungen. */
const MOON_DIAMETER_DEG = 0.52;
/** Paraden, die enger als das zusammenstehen, nennen ihren engsten Tag. */
const TIGHT_PARADE_DEG = 30;

function nameOf(id: string): string {
  return planets.find((p) => p.id === id)?.name ?? id;
}

function dateOf(ut: number): string {
  return formatDate(new Date(msFromUt(ut)));
}

function sky(side: 'abend' | 'morgen'): string {
  return side === 'abend' ? 'Abendhimmel' : 'Morgenhimmel';
}

/** 25.5, 33.2 → „25,5° N, 33,2° O“ */
export function formatLatLon(latitude: number, longitude: number): string {
  const lat = `${number(Math.abs(latitude), 1, 1)}° ${latitude >= 0 ? 'N' : 'S'}`;
  const lon = `${number(Math.abs(longitude), 1, 1)}° ${longitude >= 0 ? 'O' : 'W'}`;
  return `${lat}, ${lon}`;
}

export interface EventText {
  icon: string;
  title: string;
  detail: string;
}

export function eventText(event: SkyEvent): EventText {
  switch (event.kind) {
    case 'sonnenfinsternis': {
      const title = {
        total: 'Totale Sonnenfinsternis',
        ringförmig: 'Ringförmige Sonnenfinsternis',
        partiell: 'Partielle Sonnenfinsternis',
      }[event.type];
      const detail =
        event.latitude !== undefined && event.longitude !== undefined
          ? `Am längsten bei ${formatLatLon(event.latitude, event.longitude)}`
          : 'Der Kernschatten verfehlt die Erde, die Sonne wird nur teilweise bedeckt';
      return { icon: '🌑', title, detail };
    }
    case 'mondfinsternis':
      return event.type === 'total'
        ? {
            icon: '🌘',
            title: 'Totale Mondfinsternis',
            detail: 'Der Mond wird kupferrot, zu sehen auf der ganzen Nachtseite der Erde',
          }
        : {
            icon: '🌘',
            title: 'Partielle Mondfinsternis',
            detail: `${Math.round(event.obscuration * 100)} % des Monds im Kernschatten der Erde`,
          };
    case 'transit':
      return {
        icon: '☀️',
        title: `${nameOf(event.planet)} vor der Sonne`,
        detail: `${formatDuration(event.hours * 3600)} lang ein schwarzer Punkt vor der Sonnenscheibe, nur mit Sonnenfilter zu sehen`,
      };
    case 'konjunktion': {
      const [a, b] = event.pair;
      const degrees = number(event.separation, event.separation < 0.1 ? 2 : 1, 1);
      const close = event.separation < MOON_DIAMETER_DEG ? ', enger als der Vollmond breit' : '';
      return {
        icon: '✨',
        title: `${nameOf(a)} und ${nameOf(b)}`,
        detail: `${degrees}° auseinander${close}, am ${sky(event.side)}`,
      };
    }
    case 'parade': {
      const tight =
        event.span <= TIGHT_PARADE_DEG
          ? `; am ${dateOf(event.ut)} alle in ${number(event.span, 0)}°`
          : '';
      return {
        icon: '🪐',
        title: `Planetenparade am ${sky(event.side)}`,
        detail: `Alle fünf hellen Planeten zugleich, ${dateOf(event.start)} bis ${dateOf(event.end)}${tight}`,
      };
    }
  }
}
