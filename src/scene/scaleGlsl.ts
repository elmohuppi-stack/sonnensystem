/**
 * `sceneDistance` aus layout.ts als GLSL, für Shader, die Punkte selbst an ihren Ort
 * rechnen (Gürtel, Heliosphäre, Oortsche Wolke). Die Uniforms kommen aus
 * `scaleUniforms()`; `uLevel` setzt jeder Frame auf `world.level`.
 */
import { KNOTS, SCENE_UNITS_PER_AU } from './layout';

export const SCALE_GLSL = /* glsl */ `
  const int KNOT_COUNT = ${KNOTS.length};
  uniform float uKnotAu[KNOT_COUNT];
  uniform float uKnotScene[KNOT_COUNT];
  uniform float uLevel;

  float schoenDistance(float au) {
    for (int k = 1; k < KNOT_COUNT; k++) {
      if (au <= uKnotAu[k] || k == KNOT_COUNT - 1) {
        float a0 = uKnotAu[k - 1];
        float d0 = uKnotScene[k - 1];
        return d0 + (au - a0) * (uKnotScene[k] - d0) / (uKnotAu[k] - a0);
      }
    }
    return 0.0;
  }

  /** Abstand zur Sonne in Szeneneinheiten für einen echten Abstand in AE. */
  float sceneDistance(float au) {
    float real = au * ${SCENE_UNITS_PER_AU.toFixed(1)};
    return uLevel >= 1.0 ? real : mix(schoenDistance(au), real, max(uLevel, 0.0));
  }
`;

export function scaleUniforms() {
  return {
    uKnotAu: { value: KNOTS.map(([au]) => au) },
    uKnotScene: { value: KNOTS.map(([, d]) => d) },
    uLevel: { value: 0 },
  };
}
