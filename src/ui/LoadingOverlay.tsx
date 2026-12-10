import { useProgress } from '@react-three/drei';

/** Zeigt den Ladefortschritt der Texturen. */
export function LoadingOverlay() {
  const { progress, total, loaded } = useProgress();
  if (total > 0 && loaded >= total) return null;
  return (
    <div
      role="status"
      className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
    >
      <div className="rounded-xl border border-white/10 bg-black/70 px-5 py-3 text-sm text-gray-300 backdrop-blur-md">
        Lade Planeten … {Math.round(progress)} %
      </div>
    </div>
  );
}
