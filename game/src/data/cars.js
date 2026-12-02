// The five KERBFIRE car classes. Each plays differently (power, grip, braking, drift, weight, off-road
// tolerance) and has its own top-down silhouette, drawn by render/carSprites.js from `shape`.

export const CAR_CLASSES = [
  {
    id: 'vanta-gt',
    name: 'Vanta GT',
    kind: 'Grand tourer',
    shape: 'gt',
    length: 4.6, width: 2.0,
    topSpeed: 76, // m/s, about 274 km/h
    accel: 9.0, brake: 15, grip: 1.05, drift: 0.45, mass: 1.0, offroad: 0.6,
    blurb: 'Balanced and stable; the benchmark.',
  },
  {
    id: 'brisk-hatch',
    name: 'Brisk Hatch',
    kind: 'Rally hatch',
    shape: 'hatch',
    length: 3.9, width: 1.85,
    topSpeed: 63, accel: 11.2, brake: 14, grip: 0.98, drift: 0.85, mass: 0.85, offroad: 0.95,
    blurb: 'Short, punchy, loves to slide.',
  },
  {
    id: 'strider-muscle',
    name: 'Strider V8',
    kind: 'Muscle coupe',
    shape: 'muscle',
    length: 5.0, width: 2.1,
    topSpeed: 92, accel: 11, brake: 13, grip: 1.05, drift: 0.7, mass: 1.25, offroad: 0.55,
    blurb: 'Huge straight-line pace, heavy on the brakes.',
  },
  {
    id: 'mantis-open',
    name: 'Mantis 09',
    kind: 'Open-wheeler',
    shape: 'open',
    length: 4.8, width: 1.9,
    topSpeed: 67, accel: 9.0, brake: 17, grip: 1.12, drift: 0.2, mass: 0.75, offroad: 0.3,
    blurb: 'Brakes late, corners flat; hates the grass.',
  },
  {
    id: 'ridgeback-buggy',
    name: 'Ridgeback',
    kind: 'Desert buggy',
    shape: 'buggy',
    length: 4.0, width: 2.15,
    topSpeed: 64, accel: 10.8, brake: 13.5, grip: 0.94, drift: 0.75, mass: 0.95, offroad: 1.0,
    blurb: 'Slow on tarmac, untouchable on dirt and snow.',
  },
];

/** The car class with this id, else the first. */
export function carClassById(id) {
  return CAR_CLASSES.find((c) => c.id === id) ?? CAR_CLASSES[0];
}
