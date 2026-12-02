// The six original KERBFIRE circuits. Each is a closed loop of control points in metres (driven in list
// order; the first point is the start/finish line) plus its surface, palette and scenery. trackGeometry.js
// turns the points into a smooth sampled circuit.

export const TRACKS = [
  {
    id: 'harbour-hook',
    name: 'Harbour Hook',
    region: 'Coastal street circuit',
    surface: 'Tarmac',
    grip: 1.0,
    offroadGrip: 0.55,
    night: false,
    points: [
      [0, 0], [300, 0], [420, -20], [480, -90], [470, -180], [400, -230], [320, -200], [300, -130],
      [240, -110], [120, -160], [20, -260], [-80, -280], [-180, -230], [-230, -130], [-200, -40], [-120, 0],
    ],
    palette: {
      ground: '#2f6b3a', groundAlt: '#2a6234', runoff: '#cdb98b', asphalt: '#3a3d44', line: '#f2f2f2',
      kerbA: '#e0322b', kerbB: '#f5f5f5', barrier: '#2e8bd8', tree: '#1f4d2a', water: '#1d6fa5',
    },
    scenery: { trees: 90, stands: 3, water: true, rocks: 0, lamps: 0, containers: 34, blocks: 12 },
  },
  {
    id: 'saltwind-ridge',
    name: 'Saltwind Ridge',
    region: 'High desert sweepers',
    surface: 'Sun-baked tarmac',
    grip: 0.96,
    offroadGrip: 0.6,
    night: false,
    points: [
      [0, 0], [260, 0], [420, 40], [520, 140], [500, 260], [380, 300], [260, 240], [160, 260],
      [60, 340], [-80, 320], [-160, 220], [-150, 100], [-90, 20],
    ],
    palette: {
      ground: '#c9a66b', groundAlt: '#c19d62', runoff: '#e3cf9f', asphalt: '#45403c', line: '#fff6dd',
      kerbA: '#d9472b', kerbB: '#fff2d6', barrier: '#e8e1d0', tree: '#6f7a3a', water: '#4fa3c8',
    },
    scenery: { trees: 30, stands: 2, water: false, rocks: 90, lamps: 0, cacti: 120, mesas: 6 },
  },
  {
    id: 'pinewood-ring',
    name: 'Pinewood Ring',
    region: 'Tight forest technical',
    surface: 'Tarmac',
    grip: 1.02,
    offroadGrip: 0.5,
    night: false,
    points: [
      [0, 0], [160, 0], [225, 30], [290, 5], [360, -20], [420, -100], [380, -180], [280, -160],
      [220, -220], [120, -260], [40, -200], [60, -120], [-20, -80], [-120, -120], [-180, -60], [-120, 0],
    ],
    palette: {
      ground: '#24522c', groundAlt: '#204a28', runoff: '#3b6b3a', asphalt: '#383a3f', line: '#ececec',
      kerbA: '#2a7de1', kerbB: '#f0f0f0', barrier: '#c8312b', tree: '#123a1f', water: '#1d6fa5',
    },
    scenery: { trees: 420, stands: 2, water: false, rocks: 0, lamps: 0 },
  },
  {
    id: 'glacier-switch',
    name: 'Glacier Switch',
    region: 'Icy switchbacks',
    surface: 'Packed snow',
    grip: 0.72,
    offroadGrip: 0.45,
    night: false,
    points: [
      [0, 0], [240, 0], [320, -60], [280, -130], [140, -130], [100, -180], [140, -230], [320, -240],
      [400, -300], [340, -370], [100, -370], [-60, -320], [-120, -220], [-100, -100], [-60, -30],
    ],
    palette: {
      ground: '#e6eef5', groundAlt: '#dbe6ef', runoff: '#f6fbff', asphalt: '#8c99a8', line: '#2b6fd6',
      kerbA: '#2b6fd6', kerbB: '#ffffff', barrier: '#ff7b1a', tree: '#2d5a48', water: '#9fd3ef',
    },
    scenery: { trees: 260, stands: 1, water: false, rocks: 40, lamps: 0 },
  },
  {
    id: 'neon-viaduct',
    name: 'Neon Viaduct',
    region: 'Night city grid',
    surface: 'Wet asphalt',
    grip: 0.9,
    offroadGrip: 0.5,
    night: true,
    points: [
      [0, 0], [140, 0], [275, 0], [338, -20], [365, -75], [365, -180], [347, -228], [300, -245], [225, -245],
      [180, -262], [162, -305], [160, -340], [142, -388], [95, -405], [-40, -405], [-88, -387],
      [-105, -340], [-105, -130], [-112, -75], [-90, -22], [-45, -2],
    ],
    palette: {
      ground: '#161a2b', groundAlt: '#141828', runoff: '#262b40', asphalt: '#22252f', line: '#7ef9ff',
      kerbA: '#ff2bd6', kerbB: '#2af5ff', barrier: '#ff2bd6', tree: '#0f2a2a', water: '#10223d',
    },
    scenery: { trees: 0, stands: 2, water: false, rocks: 0, lamps: 90, blocks: 90 },
  },
  {
    id: 'copper-canyon',
    name: 'Copper Canyon',
    region: 'Red-dirt rally loop',
    surface: 'Loose dirt',
    grip: 0.8,
    offroadGrip: 0.62,
    night: false,
    points: [
      [0, 0], [200, -20], [300, -100], [320, -200], [260, -280], [160, -280], [120, -220], [60, -200],
      [0, -260], [-100, -280], [-200, -220], [-220, -120], [-160, -40], [-80, -5],
    ],
    palette: {
      ground: '#a4532f', groundAlt: '#9b4c2a', runoff: '#c26b3e', asphalt: '#7a4a32', line: '#f5d9b8',
      kerbA: '#f0d04a', kerbB: '#3a2418', barrier: '#f0d04a', tree: '#4f6b2a', water: '#3f8fb0',
    },
    scenery: { trees: 40, stands: 1, water: false, rocks: 160, lamps: 0, mesas: 22, cacti: 40 },
  },
];

/** The circuit with this id, else the first. */
export function trackById(id) {
  return TRACKS.find((t) => t.id === id) ?? TRACKS[0];
}
