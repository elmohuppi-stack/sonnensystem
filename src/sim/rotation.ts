/**
 * Eigendrehung der Himmelskörper.
 *
 * Solange es sich verfolgen lässt, zeigt die Szene den echten Drehwinkel: Bei Echtzeit
 * steht die Sonne über dem richtigen Ort der Erde. Bei schnellem Zeitraffer würde sich
 * die Erde dutzende Male pro Sekunde drehen und nur flimmern. Dann dreht sie sich mit
 * gedeckelter Geschwindigkeit in die richtige Richtung weiter, außer der Schalter
 * „Echte Drehung“ ist an.
 */
export const TWO_PI = Math.PI * 2;

/** Bis zu dieser Drehzahl zeigt die Szene den echten Winkel (Umdrehungen pro Sekunde). */
export const MAX_TRUE_SPIN_REV_PER_SECOND = 0.25;

/** Wie oft sich ein Körper bei diesem Zeitfaktor pro echter Sekunde dreht. */
export function revolutionsPerSecond(rotationPeriodHours: number, daysPerSecond: number): number {
  return (Math.abs(daysPerSecond) * 24) / Math.abs(rotationPeriodHours);
}

/**
 * Drehwinkel für die Anzeige in Radiant.
 *
 * @param previous     Winkel im letzten Frame
 * @param trueSpin     echter Winkel W zum aktuellen Datum
 * @param revPerSecond Drehzahl beim eingestellten Zeitfaktor
 * @param direction    +1 vorwärts, −1 rückwärts (Drehsinn mal Zeitrichtung)
 * @param deltaSeconds echte Zeit seit dem letzten Frame, 0 bei Pause
 * @param unlimited    immer den echten Winkel zeigen, auch wenn es flimmert
 */
export function displaySpin(
  previous: number,
  trueSpin: number,
  revPerSecond: number,
  direction: number,
  deltaSeconds: number,
  unlimited = false,
): number {
  if (unlimited || revPerSecond <= MAX_TRUE_SPIN_REV_PER_SECOND) return trueSpin;
  const angle = previous + direction * MAX_TRUE_SPIN_REV_PER_SECOND * TWO_PI * deltaSeconds;
  return angle % TWO_PI;
}

export function degToRad(degrees: number): number {
  return (degrees * Math.PI) / 180;
}
