// Career content: the three championship cups (each a run of circuits) and the six garage upgrade lines,
// five tiers each. Upgrade effects are multipliers applied to a car class in race/raceSetup.js.

export const CUPS = [
  { id: 'spark', name: 'Spark Cup', tier: 'Bronze', color: '#cd7f4a', entry: 0, aiPace: 0.94, tracks: ['harbour-hook', 'saltwind-ridge', 'pinewood-ring'] },
  { id: 'kerb', name: 'Kerb Series', tier: 'Silver', color: '#c9d3df', entry: 6000, aiPace: 0.975, tracks: ['copper-canyon', 'glacier-switch', 'harbour-hook', 'neon-viaduct'] },
  { id: 'inferno', name: 'Inferno Trophy', tier: 'Gold', color: '#ffc23d', entry: 15000, aiPace: 1.0, tracks: ['neon-viaduct', 'pinewood-ring', 'glacier-switch', 'saltwind-ridge', 'copper-canyon'] },
];

export const UPGRADES = [
  { id: 'engine', name: 'Engine', stat: 'topSpeed', perTier: 0.035, costs: [1200, 2400, 4200, 6800, 10000], color: '#ff5a1f' },
  { id: 'turbo', name: 'Turbo', stat: 'accel', perTier: 0.05, costs: [1000, 2000, 3600, 5800, 8800], color: '#ffc23d' },
  { id: 'tyres', name: 'Tyres', stat: 'grip', perTier: 0.03, costs: [900, 1800, 3200, 5200, 8000], color: '#3ddc84' },
  { id: 'brakes', name: 'Brakes', stat: 'brake', perTier: 0.06, costs: [800, 1600, 2800, 4600, 7000], color: '#3fb6ff' },
  { id: 'aero', name: 'Aero', stat: 'aero', perTier: 0.04, costs: [1100, 2200, 3800, 6000, 9200], color: '#b46cff' },
  { id: 'boost', name: 'Boost tank', stat: 'boost', perTier: 0.15, costs: [700, 1400, 2600, 4200, 6400], color: '#ff3b7a' },
];

export const UPGRADE_TIERS = 5;

/** A fresh career save. */
export function newCareer() {
  return {
    credits: 3000,
    carId: 'vanta-gt',
    upgrades: Object.fromEntries(UPGRADES.map((u) => [u.id, 0])),
    cupIndex: 0,
    round: 0,
    standings: {},
    cupsWon: [],
    records: {},
    races: 0,
    wins: 0,
    podiums: 0,
  };
}
