// The rival field: invented drivers with a livery, a car class and a racecraft profile. `pace` scales
// how close to the limit they drive, `aggression` how readily they dive for a gap, `consistency` how
// much their pace wobbles lap to lap.

export const PLAYER_LIVERY = { name: 'YOU', short: 'YOU', color: '#ff5a1f', trim: '#ffd23d', number: 7 };

export const RIVALS = [
  { name: 'Ines Valcour', short: 'VAL', color: '#2f7bff', trim: '#e8f0ff', number: 3, carId: 'vanta-gt', pace: 0.985, aggression: 0.7, consistency: 0.92 },
  { name: 'Dario Kesk', short: 'KES', color: '#22c55e', trim: '#0b2b16', number: 11, carId: 'mantis-open', pace: 0.97, aggression: 0.8, consistency: 0.85 },
  { name: 'Mika Torvund', short: 'TOR', color: '#f5f5f5', trim: '#d11a2a', number: 21, carId: 'strider-muscle', pace: 0.975, aggression: 0.55, consistency: 0.9 },
  { name: 'Sol Arakawa', short: 'ARA', color: '#ffd400', trim: '#1a1a1a', number: 44, carId: 'brisk-hatch', pace: 0.965, aggression: 0.6, consistency: 0.95 },
  { name: 'Ruth Okafor', short: 'OKA', color: '#b46cff', trim: '#f3e8ff', number: 9, carId: 'vanta-gt', pace: 0.96, aggression: 0.5, consistency: 0.97 },
  { name: 'Lev Draganov', short: 'DRA', color: '#00c2c7', trim: '#062c2d', number: 16, carId: 'ridgeback-buggy', pace: 0.955, aggression: 0.75, consistency: 0.88 },
  { name: 'Pia Brennholt', short: 'BRE', color: '#ff3b7a', trim: '#2b0614', number: 28, carId: 'mantis-open', pace: 0.95, aggression: 0.65, consistency: 0.9 },
];
