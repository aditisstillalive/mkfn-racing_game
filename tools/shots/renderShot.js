// Renders one ?shot= scene with the game's own state and renderer, then marks the page ready for capture.
// Served by tools/capture-shots.mjs next to game/ (game files at /, this folder at /shots/).

import { app, screen, render } from '/src/main.js';
import { stageRaceShot, stageFinishShot, stagedCareer, SHOT_SELECTION } from './shotScenes.js';

const params = new URLSearchParams(location.search);
const name = params.get('shot');

if (name === 'race') {
  const scene = stageRaceShot(screen.h, params.get('track') ?? undefined);
  Object.assign(app, { screen: 'race', race: scene.race, fx: scene.fx, cam: scene.cam });
} else if (name === 'finish') {
  const scene = stageFinishShot(screen.h);
  Object.assign(app, { screen: 'results', race: scene.race, fx: scene.fx, cam: scene.cam, mode: 'quick', resultsAt: -10 });
} else if (name === 'garage') {
  Object.assign(app, { screen: 'garage', career: stagedCareer(), garageIndex: 2, time: 1.1 });
} else {
  Object.assign(app, { screen: 'select', mode: params.get('mode') ?? 'quick', career: stagedCareer(), time: 0.4, ...SHOT_SELECTION });
}
render();
document.body.dataset.shot = 'ready';
