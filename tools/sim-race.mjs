// Headless race check: every circuit, all eight cars driven by the AI, prints lap times, the spread of
// the field at the flag, wall hits and off-track time. Usage: node tools/sim-race.mjs [trackId]
import { TRACKS } from '../game/src/data/tracks.js';
import { STEP } from '../game/src/config.js';
import { createRace } from '../game/src/race/raceSetup.js';
import { stepRace } from '../game/src/race/raceDirector.js';

const only = process.argv[2];
for (const def of TRACKS) {
  if (only && def.id !== only) continue;
  const race = createRace({ trackId: def.id, carId: 'vanta-gt', laps: 3, gridSlot: 4, playerIsAI: true, seed: 3 });
  let off = 0, scrapes = 0, steps = 0;
  while (!race.classified && steps < 120 * 400) {
    stepRace(race, null, STEP);
    steps++;
    for (const c of race.cars) { if (!c.onAsphalt) off += STEP; if (c.scrape > 1) scrapes++; }
  }
  const r = race.results;
  if (!r) { console.log(def.name, 'did not finish', race.drivers.map((d) => d.timing.lapsDone)); continue; }
  const finishers = r.filter((x) => x.time);
  console.log(`${def.name.padEnd(15)} win ${r[0].time?.toFixed(1)}s by ${r[0].short}  last gap ${(finishers.at(-1).gap ?? 0).toFixed(1)}s  finishers ${finishers.length}/8  best ${Math.min(...r.map((x) => x.bestLap)).toFixed(2)}s  off ${(off / 8).toFixed(1)}s/car  scrapes ${scrapes}`);
  console.log('   ', r.map((x) => `${x.position}.${x.short}(${x.car.split(' ')[0]}) ${x.gap?.toFixed(1) ?? 'DNF'}`).join('  '));
}
