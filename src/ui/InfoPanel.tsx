import { useEffect, useState } from 'react';
import { playClip, stopClip } from '../audio/sound';
import {
  AU_KM,
  type Credit,
  FACT_SHEET,
  type HelioBody,
  planets,
  sun,
  TEXTURE_CREDIT,
} from '../data/bodies';
import { MOON_DATA_SOURCE, type Moon } from '../data/moons';
import type { Feature } from '../data/outer';
import { type CometInfo, SBDB_SOURCE, smallBodyById } from '../data/smallBodies';
import { clipById } from '../data/sounds';
import { DAYS_PER_YEAR, msFromUt } from '../sim/clock';
import { probeState } from '../sim/probe';
import { jumpTo, simTime, useSim } from '../store';
import { lightenColor } from './color';
import { comparableById, defaultPartner } from './compare';
import {
  formatAu,
  formatDate,
  formatKm,
  formatMioKm,
  formatOrbitalPeriod,
  formatRotationPeriod,
  formatSpeed,
  formatTemperature,
} from './format';
import { LightRow } from './LightRow';
import { YouSection } from './YouSection';

interface InfoPanelProps {
  body: HelioBody | Moon | Feature;
  onClose: () => void;
}

function isFeature(body: HelioBody | Moon | Feature): body is Feature {
  return (
    body.kind === 'region' ||
    body.kind === 'probe' ||
    body.kind === 'star' ||
    body.kind === 'nearStar' ||
    body.kind === 'galaxy'
  );
}

/** Zeile unter dem Namen: „Zwergplanet“, „Mond des Jupiter“, „Raumsonde“ … */
function kindLabel(body: HelioBody | Moon | Feature, parent: HelioBody | undefined) {
  if (isFeature(body)) return body.hint;
  if (parent) return `Mond ${genitive(parent)}`;
  if (body.kind === 'dwarf') return 'Zwergplanet';
  if (body.kind === 'asteroid') return 'Asteroid';
  if (body.kind === 'comet') return 'Komet';
  return undefined;
}

export function InfoPanel({ body, onClose }: InfoPanelProps) {
  const titleId = `info-${body.id}`;
  const { color } = body.display;
  const parent = body.kind === 'moon' ? parentOf(body) : undefined;
  const label = kindLabel(body, parent);
  const showEnglish = body.nameEn !== body.name;
  const texture = isFeature(body) ? undefined : body.display;
  const clip = clipById.get(body.id);

  return (
    <aside
      aria-labelledby={titleId}
      className="animate-fade-in absolute inset-x-2 bottom-[calc(var(--controls-h,7rem)+1.25rem)] z-20 max-h-[45%] overflow-y-auto rounded-2xl border border-white/10 bg-black/75 p-3 backdrop-blur-xl sm:inset-x-4 sm:p-5 md:inset-x-auto md:top-4 md:right-4 md:bottom-auto md:max-h-[calc(100%-var(--controls-h,7rem)-3rem)] md:w-80"
    >
      <div className="mb-2 flex items-center justify-between sm:mb-3">
        <div className="flex items-center gap-3">
          <div
            className="h-8 w-8 rounded-full shadow-lg sm:h-10 sm:w-10"
            style={{
              background: `radial-gradient(circle at 30% 30%, ${lightenColor(color, 40)}, ${color})`,
            }}
          />
          <div>
            <h2 id={titleId} className="text-lg font-bold sm:text-xl">
              {body.name}
            </h2>
            <p className="text-xs text-gray-400">
              {label}
              {label && showEnglish && ' · '}
              {showEnglish && <span lang="en">{body.nameEn}</span>}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Infofeld schließen"
          title="Schließen (Esc)"
          className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-sm transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-blue-400"
        >
          <span aria-hidden="true">✕</span>
        </button>
      </div>

      <p className="mb-3 text-xs leading-relaxed text-gray-300 sm:mb-4 sm:text-sm">
        {body.description}
      </p>

      {isFeature(body) ? (
        <FeatureFacts feature={body} />
      ) : body.kind === 'moon' ? (
        <MoonFacts moon={body} parent={parent} />
      ) : body.kind === 'comet' ? (
        <CometFacts comet={body} />
      ) : (
        <PlanetFacts planet={body} />
      )}

      {comparableById.has(body.id) && <CompareButton id={body.id} />}
      <YouSection key={body.id} id={body.id} name={body.name} {...youInput(body)} />
      <SoundRow id={body.id} />

      <p className="mt-3 text-[11px] text-gray-500 sm:mt-4">
        Quelle: <CreditLink credit={isFeature(body) ? body.source : sourceOf(body)} />
        {texture?.texture && (
          <>
            {' · Textur: '}
            <CreditLink credit={texture.textureCredit ?? TEXTURE_CREDIT} />
          </>
        )}
        {clip && (
          <>
            {' · Klang: '}
            <CreditLink credit={clip.credit} />
          </>
        )}
      </p>
    </aside>
  );
}

/**
 * Was „Du auf …“ braucht: Umlaufzeit um die Sonne für das Alter, Schwere für das
 * Gewicht. Kometen bleiben außen vor, Halleys Umlauf schwankt um Jahre.
 */
function youInput(body: HelioBody | Moon | Feature): { periodDays?: number; gravity?: number } {
  if (isFeature(body)) return body.id === 'sun' ? { gravity: sun.surfaceGravity } : {};
  if (body.kind === 'moon') return { gravity: body.surfaceGravity };
  if (body.kind === 'comet') return {};
  return { periodDays: body.orbitalPeriodDays, gravity: body.surfaceGravity };
}

function CompareButton({ id }: { id: string }) {
  const setComparison = useSim((s) => s.setComparison);
  return (
    <button
      type="button"
      onClick={() => setComparison({ a: id, b: defaultPartner(id) })}
      className="mt-2 flex w-full items-center justify-between gap-2 rounded-lg bg-white/5 px-2 py-1.5 text-left text-xs transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-blue-400 sm:mt-3 sm:px-3 sm:py-2 sm:text-sm"
    >
      <span>
        <span aria-hidden="true" className="mr-2 hidden sm:inline">
          ⚖️
        </span>
        Größe vergleichen
      </span>
      <span aria-hidden="true">→</span>
    </button>
  );
}

/** Planet oder Zwergplanet, um den der Mond kreist. */
function parentOf(moon: Moon): HelioBody | undefined {
  return planets.find((p) => p.id === moon.parentId) ?? smallBodyById.get(moon.parentId);
}

/** „der Erde“, „der Eris“, „des Jupiter“. */
function genitive(body: HelioBody): string {
  return body.id === 'earth' || body.id === 'eris' ? `der ${body.name}` : `des ${body.name}`;
}

/** Pluto steht im NASA Planetary Fact Sheet, die übrigen Kleinkörper in der SBDB. */
function sourceOf(body: HelioBody | Moon): Credit {
  if (body.kind === 'moon') return MOON_DATA_SOURCE;
  return body.kind === 'planet' || body.id === 'pluto' ? FACT_SHEET : SBDB_SOURCE;
}

function PlanetFacts({ planet }: { planet: HelioBody }) {
  return (
    <dl className="grid grid-cols-3 gap-1.5 sm:grid-cols-2 sm:gap-2">
      <InfoRow icon="📏" label="Durchmesser" value={formatKm(planet.diameterKm)} />
      <InfoRow
        icon="☀️"
        label="Entfernung zur Sonne"
        value={formatMioKm(planet.distanceFromSunMioKm)}
      />
      <InfoRow icon="🔄" label="Umlaufzeit" value={formatOrbitalPeriod(planet.orbitalPeriodDays)} />
      <InfoRow
        icon="🌀"
        label="Eigendrehung"
        value={formatRotationPeriod(planet.rotationPeriodHours)}
      />
      {planet.meanTemperatureC !== undefined ? (
        <InfoRow
          icon="🌡️"
          label="Mitteltemperatur"
          value={formatTemperature(planet.meanTemperatureC)}
        />
      ) : (
        planet.discovery && (
          <InfoRow
            icon="🔭"
            label="Entdeckt"
            value={`${planet.discovery.year}, ${planet.discovery.by}`}
          />
        )
      )}
      <InfoRow icon="🌙" label="Monde" value={String(planet.moons)} />
      <LightRow id={planet.id} />
    </dl>
  );
}

/** So lange vor der Sonnennähe landet der Sprung; der Schweif wächst dann noch. */
const JUMP_BEFORE_PERIHELION_DAYS = 45;

interface Perihelion {
  ut: number;
  /** `false`: Das Datum liegt hinter dem letzten bekannten Durchgang. */
  next: boolean;
}

/** Nächster Periheldurchgang nach `ut`, sonst der letzte. */
function findPerihelion(perihelia: readonly number[], ut: number): Perihelion | undefined {
  const next = perihelia.find((p) => p > ut);
  if (next !== undefined) return { ut: next, next: true };
  const last = perihelia.at(-1);
  return last === undefined ? undefined : { ut: last, next: false };
}

const NO_PERIHELIA: readonly number[] = [];

/** Das Datum läuft ohne React; die Anzeige fragt es deshalb zweimal pro Sekunde ab. */
function usePerihelion(perihelia: readonly number[]): Perihelion | undefined {
  const [perihelion, setPerihelion] = useState(() => findPerihelion(perihelia, simTime.ut));
  useEffect(() => {
    const update = () => {
      const found = findPerihelion(perihelia, simTime.ut);
      setPerihelion((current) =>
        current?.ut === found?.ut && current?.next === found?.next ? current : found,
      );
    };
    update();
    const timer = setInterval(update, 500);
    return () => clearInterval(timer);
  }, [perihelia]);
  return perihelion;
}

/** Spanne der Umlaufzeiten aus den Periheldurchgängen: „73 bis 77 Jahre“. */
function periodRange(perihelia: readonly number[]): string {
  const years = perihelia.slice(1).map((ut, k) => (ut - (perihelia[k] ?? ut)) / DAYS_PER_YEAR);
  const min = Math.round(Math.min(...years));
  const max = Math.round(Math.max(...years));
  return min === max ? `${min} Jahre` : `${min} bis ${max} Jahre`;
}

function CometFacts({ comet }: { comet: HelioBody }) {
  const info: CometInfo | undefined = smallBodyById.get(comet.id)?.comet;
  const orbit = smallBodyById.get(comet.id)?.orbit;
  const perihelion = usePerihelion(info?.perihelia ?? NO_PERIHELIA);
  if (!info || !orbit) return null;
  const [length, width] = info.nucleusKm;
  const mioKm = (au: number) => (au * AU_KM) / 1e6;
  const jump = (ut: number) => {
    jumpTo(ut - JUMP_BEFORE_PERIHELION_DAYS);
    // Bei einem Monat pro Sekunde wäre der Schweif nach wenigen Sekunden vorbei
    const { rate, setRate, refocus } = useSim.getState();
    if (rate > 1) setRate(1);
    // Die Kamera stand am Kern; jetzt den ganzen Kometen mit Schweif ins Bild nehmen
    refocus();
  };
  return (
    <dl className="grid grid-cols-3 gap-1.5 sm:grid-cols-2 sm:gap-2">
      <InfoRow icon="📏" label="Kern" value={`${length} × ${width} km`} />
      <InfoRow icon="🔄" label="Umlaufzeit" value={`${periodRange(info.perihelia)}, rückläufig`} />
      <InfoRow icon="☀️" label="Sonnennähe" value={formatMioKm(mioKm(orbit.a * (1 - orbit.e)))} />
      <InfoRow icon="🌌" label="Sonnenferne" value={formatMioKm(mioKm(orbit.a * (1 + orbit.e)))} />
      <InfoRow
        icon="🌀"
        label="Eigendrehung"
        value={formatRotationPeriod(comet.rotationPeriodHours)}
      />
      <InfoRow icon="🔭" label="Bekannt seit" value={info.knownSince} />
      {perihelion && (
        <div className="col-span-3 flex items-center justify-between gap-2 rounded-lg bg-white/5 px-2 py-1.5 sm:col-span-2 sm:px-3 sm:py-2">
          <div className="min-w-0">
            <dt className="text-[11px] text-gray-400 sm:text-xs">
              {perihelion.next ? 'Nächste Sonnennähe' : 'Letzte Sonnennähe'}
            </dt>
            <dd className="text-xs font-medium sm:text-sm">
              {formatDate(new Date(msFromUt(perihelion.ut)))}
            </dd>
          </div>
          <button
            type="button"
            onClick={() => jump(perihelion.ut)}
            title="Springt kurz vor die Sonnennähe, Tempo 1 Tag pro Sekunde"
            className="shrink-0 rounded-md bg-blue-500/80 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-blue-300"
          >
            Hinspringen
          </button>
        </div>
      )}
      <LightRow id={comet.id} />
    </dl>
  );
}

function MoonFacts({ moon, parent }: { moon: Moon; parent: HelioBody | undefined }) {
  const period = formatOrbitalPeriod(moon.orbitalPeriodDays);
  const feminine = parent?.id === 'earth' || parent?.id === 'eris';
  const distanceLabel = parent ? `Abstand zu${feminine ? 'r' : 'm'} ${parent.name}` : 'Abstand';
  return (
    <dl className="grid grid-cols-3 gap-1.5 sm:grid-cols-2 sm:gap-2">
      <InfoRow icon="📏" label="Durchmesser" value={formatKm(moon.diameterKm)} />
      <InfoRow icon="🪐" label={distanceLabel} value={formatKm(moon.semiMajorAxisKm)} />
      <InfoRow
        icon="🔄"
        label="Umlaufzeit"
        value={moon.retrograde ? `${period}, rückläufig` : period}
      />
      <InfoRow
        icon="🌀"
        label="Eigendrehung"
        value={moon.rotationUnknown ? 'unbekannt' : 'gebunden'}
      />
      <InfoRow
        wide
        icon="🔭"
        label="Entdeckt"
        value={moon.discovery ? `${moon.discovery.year}, ${moon.discovery.by}` : 'seit jeher'}
      />
    </dl>
  );
}

interface ProbeNow {
  au: number;
  kmPerSecond: number;
}

function probeNow(id: string): ProbeNow | undefined {
  const p = { x: 0, y: 0, z: 0 };
  const v = { x: 0, y: 0, z: 0 };
  if (!probeState(id, simTime.ut, p, v)) return undefined;
  return {
    au: Math.hypot(p.x, p.y, p.z),
    kmPerSecond: (Math.hypot(v.x, v.y, v.z) * AU_KM) / 86_400,
  };
}

/** Abstand und Tempo einer Sonde zum angezeigten Datum, zweimal pro Sekunde neu. */
function useProbeNow(id: string): ProbeNow | undefined {
  const [now, setNow] = useState(() => probeNow(id));
  useEffect(() => {
    const update = () => setNow(probeNow(id));
    update();
    const timer = setInterval(update, 500);
    return () => clearInterval(timer);
  }, [id]);
  return now;
}

function ProbeRows({ id }: { id: string }) {
  const now = useProbeNow(id);
  if (!now) return <InfoRow wide icon="🚀" label="Zu diesem Datum" value="noch nicht gestartet" />;
  return (
    <>
      <InfoRow icon="☀️" label="Entfernung zur Sonne" value={formatAu(now.au)} />
      <InfoRow icon="💨" label="Geschwindigkeit" value={formatSpeed(now.kmPerSecond)} />
      <LightRow id={id} />
    </>
  );
}

function FeatureFacts({ feature }: { feature: Feature }) {
  return (
    <dl className="grid grid-cols-3 gap-1.5 sm:grid-cols-2 sm:gap-2">
      {feature.kind === 'probe' && <ProbeRows id={feature.id} />}
      {feature.facts.map((fact) => (
        <InfoRow
          key={fact.label}
          icon={fact.icon}
          label={fact.label}
          value={fact.value}
          wide={fact.wide}
        />
      ))}
    </dl>
  );
}

/** Echte Aufnahme einer Raumsonde, falls es eine gibt; spielt auch bei ausgeschaltetem Ton. */
function SoundRow({ id }: { id: string }) {
  const playing = useSim((s) => s.playingClip === id);
  const clip = clipById.get(id);
  if (!clip) return null;
  return (
    <div className="mt-2 rounded-lg bg-white/5 px-2 py-1.5 sm:mt-3 sm:px-3 sm:py-2">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] text-gray-400 sm:text-xs">Klang aus dem All</p>
          <p className="text-xs font-medium sm:text-sm">{clip.title}</p>
        </div>
        <button
          type="button"
          onClick={() => (playing ? stopClip() : void playClip(id))}
          aria-pressed={playing}
          className="shrink-0 rounded-md bg-blue-500/80 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-blue-300"
        >
          {playing ? 'Stopp' : 'Anhören'}
        </button>
      </div>
      <p className="mt-1 text-[11px] leading-snug text-gray-400 sm:text-xs">{clip.detail}</p>
    </div>
  );
}

function CreditLink({ credit }: { credit: Credit }) {
  return (
    <>
      <a
        href={credit.url}
        target="_blank"
        rel="noreferrer"
        className="underline hover:text-gray-300"
      >
        {credit.name}
      </a>
      {credit.license && credit.licenseUrl && (
        <>
          {' ('}
          <a
            href={credit.licenseUrl}
            target="_blank"
            rel="noreferrer"
            className="underline hover:text-gray-300"
          >
            {credit.license}
          </a>
          )
        </>
      )}
    </>
  );
}

function InfoRow({
  icon,
  label,
  value,
  wide = false,
}: {
  icon: string;
  label: string;
  value: string;
  /** Über zwei Spalten, für lange Werte. */
  wide?: boolean;
}) {
  return (
    <div
      className={`flex items-center gap-2 rounded-lg bg-white/5 px-2 py-1.5 sm:px-3 sm:py-2 ${wide ? 'col-span-2' : ''}`}
    >
      <span className="hidden text-base sm:inline" aria-hidden="true">
        {icon}
      </span>
      <div className="min-w-0">
        <dt className="text-[11px] text-gray-400 sm:text-xs">{label}</dt>
        <dd className="text-xs font-medium sm:text-sm">{value}</dd>
      </div>
    </div>
  );
}
