import { FACT_SHEET, type Planet, TEXTURE_CREDIT } from '../data/bodies';
import { lightenColor } from './color';
import {
  formatKm,
  formatMioKm,
  formatOrbitalPeriod,
  formatRotationPeriod,
  formatTemperature,
} from './format';

interface InfoPanelProps {
  planet: Planet;
  onClose: () => void;
}

export function InfoPanel({ planet, onClose }: InfoPanelProps) {
  const titleId = `info-${planet.id}`;
  const { color } = planet.display;
  const credit = planet.display.textureCredit ?? TEXTURE_CREDIT;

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
              {planet.name}
            </h2>
            <p className="text-xs text-gray-400">
              {planet.kind === 'dwarf' && 'Zwergplanet · '}
              <span lang="en">{planet.nameEn}</span>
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
        {planet.description}
      </p>

      <dl className="grid grid-cols-3 gap-1.5 sm:grid-cols-2 sm:gap-2">
        <InfoRow icon="📏" label="Durchmesser" value={formatKm(planet.diameterKm)} />
        <InfoRow
          icon="☀️"
          label="Entfernung zur Sonne"
          value={formatMioKm(planet.distanceFromSunMioKm)}
        />
        <InfoRow
          icon="🔄"
          label="Umlaufzeit"
          value={formatOrbitalPeriod(planet.orbitalPeriodDays)}
        />
        <InfoRow
          icon="🌀"
          label="Eigendrehung"
          value={formatRotationPeriod(planet.rotationPeriodHours)}
        />
        <InfoRow
          icon="🌡️"
          label="Mitteltemperatur"
          value={formatTemperature(planet.meanTemperatureC)}
        />
        <InfoRow icon="🌙" label="Monde" value={String(planet.moons)} />
      </dl>

      <p className="mt-3 text-[11px] text-gray-500 sm:mt-4">
        Quelle:{' '}
        <a
          href={FACT_SHEET.url}
          target="_blank"
          rel="noreferrer"
          className="underline hover:text-gray-300"
        >
          {FACT_SHEET.name}
        </a>
        {' · Textur: '}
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
      </p>
    </aside>
  );
}

function InfoRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2 rounded-lg bg-white/5 px-2 py-1.5 sm:px-3 sm:py-2">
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
