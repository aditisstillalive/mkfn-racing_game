// The career: credits, the chosen car, garage upgrade tiers, championship progress and standings, lap
// records and race stats, saved to localStorage. Applies a race's classification to the standings and
// pays out prize money.

import { SAVE_KEY } from '../config.js';
import { CUPS, UPGRADES, UPGRADE_TIERS, newCareer } from '../data/career.js';

export function loadCareer() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) return { ...newCareer(), ...JSON.parse(raw) };
  } catch {
    // storage blocked or corrupt: start fresh
  }
  return newCareer();
}

export function saveCareer(career) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(career));
  } catch {
    // storage unavailable: play on without saving
  }
}

/** Price of the next tier of an upgrade, or null when maxed. */
export function nextUpgradeCost(career, upgradeId) {
  const up = UPGRADES.find((u) => u.id === upgradeId);
  const tier = career.upgrades[upgradeId] ?? 0;
  return tier >= UPGRADE_TIERS ? null : up.costs[tier];
}

/** Buy the next tier if affordable; returns true on purchase. */
export function buyUpgrade(career, upgradeId) {
  const cost = nextUpgradeCost(career, upgradeId);
  if (cost === null || career.credits < cost) return false;
  career.credits -= cost;
  career.upgrades[upgradeId] = (career.upgrades[upgradeId] ?? 0) + 1;
  saveCareer(career);
  return true;
}

export function currentCup(career) {
  return CUPS[Math.min(career.cupIndex, CUPS.length - 1)];
}

/** Fold a race's results into the career (points, prize, records, progression). */
export function applyRaceResults(career, race, championship) {
  const results = race.results;
  const me = results.find((r) => r.isPlayer);
  career.races++;
  career.credits += me.prize;
  if (me.position === 1) career.wins++;
  if (me.position <= 3) career.podiums++;
  const trackId = race.track.def.id;
  const best = Math.min(...results.filter((r) => r.isPlayer).map((r) => r.bestLap));
  if (Number.isFinite(best) && (!career.records[trackId] || best < career.records[trackId])) career.records[trackId] = best;
  if (championship) {
    for (const r of results) career.standings[r.short] = (career.standings[r.short] ?? 0) + r.points;
    career.round++;
    const cup = currentCup(career);
    if (career.round >= cup.tracks.length) {
      const table = standingsTable(career);
      if (table[0].short === 'YOU' && !career.cupsWon.includes(cup.id)) career.cupsWon.push(cup.id);
      career.lastCupResult = { cup: cup.id, position: table.findIndex((r) => r.short === 'YOU') + 1 };
      career.cupIndex = Math.min(CUPS.length - 1, career.cupIndex + (table[0].short === 'YOU' ? 1 : 0));
      career.round = 0;
      career.standings = {};
    }
  }
  saveCareer(career);
  return me;
}

/** Standings sorted by points. */
export function standingsTable(career) {
  return Object.entries(career.standings)
    .map(([short, points]) => ({ short, points }))
    .sort((a, b) => b.points - a.points);
}
