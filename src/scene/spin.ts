import { Matrix4, type Object3D, Vector3 } from 'three';
import { moonOrientation, orientation, spinDirection } from '../sim/ephemeris';
import { displaySpin, revolutionsPerSecond } from '../sim/rotation';
import { simTime, useSim } from '../store';

/**
 * Richtet einen Körper jedes Frame aus: `pole` bekommt die echte Lage der Drehachse,
 * `body` dreht sich darin um seine Nordachse (lokal +y). Ringe gehören in `pole`,
 * damit sie sich nicht mitdrehen.
 */
export function createSpinner(id: string, rotationPeriodHours: number) {
  const o = orientation(id, simTime.ut);
  const x = new Vector3();
  const y = new Vector3();
  const z = new Vector3();
  const basis = new Matrix4();
  let angle = o.spin;

  return (pole: Object3D, body: Object3D, deltaSeconds: number) => {
    orientation(id, simTime.ut, o);
    basis.makeBasis(
      x.set(o.xAxis.x, o.xAxis.y, o.xAxis.z),
      y.set(o.yAxis.x, o.yAxis.y, o.yAxis.z),
      z.set(o.zAxis.x, o.zAxis.y, o.zAxis.z),
    );
    pole.quaternion.setFromRotationMatrix(basis);
    const { rate, reverse, playing, trueSpin } = useSim.getState();
    angle = displaySpin(
      angle,
      o.spin,
      revolutionsPerSecond(rotationPeriodHours, rate),
      spinDirection(id) * (reverse ? -1 : 1),
      playing ? deltaSeconds : 0,
      trueSpin,
    );
    body.rotation.y = angle;
  };
}

/** Richtet einen gebunden rotierenden Mond aus: Länge 0° zum Planeten, keine Eigendrehung. */
export function createMoonOrienter(id: string) {
  const o = moonOrientation(id, simTime.ut);
  const x = new Vector3();
  const y = new Vector3();
  const z = new Vector3();
  const basis = new Matrix4();

  return (pole: Object3D) => {
    moonOrientation(id, simTime.ut, o);
    basis.makeBasis(
      x.set(o.xAxis.x, o.xAxis.y, o.xAxis.z),
      y.set(o.yAxis.x, o.yAxis.y, o.yAxis.z),
      z.set(o.zAxis.x, o.zAxis.y, o.zAxis.z),
    );
    pole.quaternion.setFromRotationMatrix(basis);
  };
}
