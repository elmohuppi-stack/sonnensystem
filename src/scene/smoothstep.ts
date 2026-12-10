/** 0 unterhalb von `edge0`, 1 oberhalb von `edge1`, dazwischen weich. */
export function smoothstep(x: number, edge0: number, edge1: number): number {
  const t = Math.min(Math.max((x - edge0) / (edge1 - edge0), 0), 1);
  return t * t * (3 - 2 * t);
}
