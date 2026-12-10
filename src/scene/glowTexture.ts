import { CanvasTexture, SRGBColorSpace } from 'three';

/**
 * Weicher, radialer Verlauf: hell in der Mitte, nach außen ausklingend. Für runde,
 * leuchtende Punkte wie die Koma eines Kometen oder die Spitze des Lichtstrahls.
 */
export function createGlowTexture(): CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.08, 'rgba(255,255,255,0.75)');
    g.addColorStop(0.3, 'rgba(255,255,255,0.22)');
    g.addColorStop(0.65, 'rgba(255,255,255,0.05)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
