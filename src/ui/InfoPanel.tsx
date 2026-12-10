import {
  type Credit,
  FACT_SHEET,
  type HelioBody,
  type Planet,
  planets,
  TEXTURE_CREDIT,
} from '../data/bodies';
import { MOON_DATA_SOURCE, type Moon } from '../data/moons';
import { SBDB_SOURCE } from '../data/smallBodies';
import { lightenColor } from './color';
import {
  formatKm,
  formatMioKm,
  formatOrbitalPeriod,
  formatRotationPeriod,
  formatTemperature,
} from './format';

interface InfoPanelProps {
  body: HelioBody | Moon;
  onClose: () => void;
}

export function InfoPanel({ body, onClose }: InfoPanelProps) {
  const titleId = `info-${body.id}`;
  const { color } = body.display;
  const parent = body.kind === 'moon' ? planets.find((p) => p.id === body.parentId) : undefined;

  return (
    <aside
      aria-labelledby={titleId}
      className="animate-fade-in absolute inset-x-2 bottom-[calc(var(--controls-h,7rem)+1.25rem)] z-20 max-h-[45%] overflow-y-auto rounded-2xl border border-white/10 bg-black/75 p-3 backdrop-blur-xl sm:inset-x-4 sm:p-5 md:inset-x-auto md:top-4 md:right-4 md:bottom-auto md:max-h-[calc(100%-8rem)] md:w-80"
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
              {body.kind === 'dwarf' && 'Zwergplanet · '}
              {body.kind === 'asteroid' && 'Asteroid · '}
              {parent && `Mond ${genitive(parent)} · `}
              <span lang="en">{body.nameEn}</span>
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

      {body.kind === 'moon' ? (
        <MoonFacts moon={body} parent={parent} />
      ) : (
        <PlanetFacts planet={body} />
      )}

      <p className="mt-3 text-[11px] text-gray-500 sm:mt-4">
        Quelle: <CreditLink credit={sourceOf(body)} />
        {body.display.texture && (
          <>
            {' · Textur: '}
            <CreditLink credit={body.display.textureCredit ?? TEXTURE_CREDIT} />
          </>
        )}
      </p>
    </aside>
  );
}

/** „der Erde“, „des Jupiter“: Die Erde ist der einzige weibliche Planet mit Mond. */
function genitive(planet: Planet): string {
  return planet.id === 'earth' ? 'der Erde' : `des ${planet.name}`;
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
    </dl>
  );
}

function MoonFacts({ moon, parent }: { moon: Moon; parent: Planet | undefined }) {
  const period = formatOrbitalPeriod(moon.orbitalPeriodDays);
  const distanceLabel = parent
    ? `Abstand zu${parent.id === 'earth' ? 'r' : 'm'} ${parent.name}`
    : 'Abstand';
  return (
    <dl className="grid grid-cols-3 gap-1.5 sm:grid-cols-2 sm:gap-2">
      <InfoRow icon="📏" label="Durchmesser" value={formatKm(moon.diameterKm)} />
      <InfoRow icon="🪐" label={distanceLabel} value={formatKm(moon.semiMajorAxisKm)} />
      <InfoRow
        icon="🔄"
        label="Umlaufzeit"
        value={moon.retrograde ? `${period}, rückläufig` : period}
      />
      <InfoRow icon="🌀" label="Eigendrehung" value="gebunden" />
      <InfoRow
        wide
        icon="🔭"
        label="Entdeckt"
        value={moon.discovery ? `${moon.discovery.year}, ${moon.discovery.by}` : 'seit jeher'}
      />
    </dl>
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
