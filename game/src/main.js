// KERBFIRE entry point: sizes the canvas, owns the app state and the screen flow (title → select or
// garage → race → results), runs the fixed-step race loop, and renders the ?shot= scenes for screenshots.

import { STEP, RACE_LAPS, START_LIGHTS } from './config.js';
import { TRACKS } from './data/tracks.js';
import { CAR_CLASSES } from './data/cars.js';
import { CUPS } from './data/career.js';
import { createRace } from './race/raceSetup.js';
import { resetToTrack } from './race/recovery.js';
import { stepRace } from './race/raceDirector.js';
import { createCamera, followCar } from './render/camera.js';
import { createEffects, emitRaceEffects, emitConfetti } from './render/effects.js';
import { drawRaceFrame } from './render/raceView.js';
import { installControls, takePressed, takeClicks, readDriving, createDrivingState } from './input/controls.js';
import { startAudio, updateCarAudio, beep } from './audio/engineAudio.js';
import { loadCareer, saveCareer, buyUpgrade, applyRaceResults, currentCup } from './career/careerStore.js';
import { useLayout, hitRegions, clearHitRegions, panel, text, button } from './ui/widgets.js';
import { drawTitle, TITLE_MENU } from './ui/titleScreen.js';
import { drawSelect } from './ui/selectScreen.js';
import { drawGarage } from './ui/garageScreen.js';
import { drawResults } from './ui/resultsScreen.js';
import { stageRaceShot, stageFinishShot, stagedCareer, SHOT_SELECTION } from './shots/shotScenes.js';
import { UPGRADES } from './data/career.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d', { alpha: false });
const status = document.getElementById('status');
const screen = { w: 0, h: 0, dpr: 1 };

function resize() {
  screen.dpr = Math.min(2, window.devicePixelRatio || 1);
  screen.w = window.innerWidth;
  screen.h = window.innerHeight;
  canvas.width = Math.round(screen.w * screen.dpr);
  canvas.height = Math.round(screen.h * screen.dpr);
}
resize();
window.addEventListener('resize', resize);

const app = {
  screen: 'title',
  career: loadCareer(),
  mode: 'quick',
  trackIndex: 0,
  carIndex: 0,
  laps: RACE_LAPS,
  menuIndex: 0,
  garageIndex: 0,
  race: null,
  cam: createCamera(),
  fx: createEffects(1),
  paused: false,
  driving: createDrivingState(),
  time: 0,
  attract: null,
  layoutScale: 1,
};

/** A background race for the title screen, everyone on autopilot. */
function startAttract() {
  const def = TRACKS[Math.floor(Math.random() * TRACKS.length)];
  app.attract = {
    race: createRace({ trackId: def.id, carId: 'brisk-hatch', laps: 99, gridSlot: 3, playerIsAI: true, seed: 2 }),
    fx: createEffects(2),
    cam: createCamera(),
  };
  followCar(app.attract.cam, app.attract.race.player, screen.h, 0, true);
}

function startRace() {
  const cupMode = app.mode === 'cup';
  const cup = currentCup(app.career);
  const trackId = cupMode ? cup.tracks[app.career.round] : TRACKS[app.trackIndex].id;
  const carId = cupMode ? app.career.carId : CAR_CLASSES[app.carIndex].id;
  app.race = createRace({
    trackId, carId,
    upgrades: app.mode === 'quick' ? {} : app.career.upgrades,
    laps: app.mode === 'trial' ? 5 : app.laps,
    gridSlot: app.mode === 'trial' ? 0 : cupMode ? 5 : 4,
    fieldSize: app.mode === 'trial' ? 1 : undefined,
    ghost: app.mode === 'trial',
    aiPace: cupMode ? cup.aiPace : 0.97,
    seed: Math.floor(Math.random() * 1000),
  });
  app.fx = createEffects(app.race.seed);
  app.cam = createCamera();
  followCar(app.cam, app.race.player, screen.h, 0, true);
  app.driving = createDrivingState();
  app.lastLights = 0;
  app.screen = 'race';
  app.paused = false;
  app.resultsQueued = false;
  status.textContent = `Race on ${TRACKS.find((t) => t.id === trackId).name}. Wait for the lights.`;
}

function finishRace() {
  const race = app.race;
  if (app.mode !== 'trial') applyRaceResults(app.career, race, app.mode === 'cup');
  app.screen = 'results';
  app.resultsAt = app.time;
  const me = race.results.find((r) => r.isPlayer);
  status.textContent = `Finished P${me.position}.`;
}

function act(action) {
  if (!action) return;
  startAudio();
  const [verb, arg] = action.split(':');
  if (verb === 'cup' || verb === 'quick' || verb === 'trial') {
    app.mode = verb;
    if (verb === 'cup') app.screen = 'garage';
    else app.screen = 'select';
  } else if (verb === 'garage') { app.mode = 'cup'; app.screen = 'garage'; }
  else if (verb === 'track') app.trackIndex = Number(arg);
  else if (verb === 'car') app.carIndex = Number(arg);
  else if (verb === 'start' || verb === 'cup-race') { if (verb === 'cup-race') app.mode = 'cup'; startRace(); }
  else if (verb === 'back') app.screen = 'title';
  else if (verb === 'buy') buyUpgrade(app.career, arg);
  else if (verb === 'class') { app.career.carId = arg; saveCareer(app.career); }
  else if (verb === 'continue') app.screen = app.mode === 'cup' ? 'garage' : 'select';
  else if (verb === 'retry') startRace();
  else if (verb === 'resume') app.paused = false;
  else if (verb === 'quit') { app.paused = false; app.screen = 'title'; }
}

function handleKeys(keys) {
  for (const k of keys) {
    startAudio();
    if (app.screen === 'title') {
      if (k === 'ArrowDown' || k === 'KeyS') app.menuIndex = (app.menuIndex + 1) % TITLE_MENU.length;
      if (k === 'ArrowUp' || k === 'KeyW') app.menuIndex = (app.menuIndex + TITLE_MENU.length - 1) % TITLE_MENU.length;
      if (k === 'Enter' || k === 'Space') act(TITLE_MENU[app.menuIndex].action);
    } else if (app.screen === 'select') {
      if (k === 'ArrowRight' || k === 'KeyD') app.trackIndex = (app.trackIndex + 1) % TRACKS.length;
      if (k === 'ArrowLeft' || k === 'KeyA') app.trackIndex = (app.trackIndex + TRACKS.length - 1) % TRACKS.length;
      if (k === 'ArrowDown' || k === 'KeyS') app.carIndex = (app.carIndex + 1) % CAR_CLASSES.length;
      if (k === 'ArrowUp' || k === 'KeyW') app.carIndex = (app.carIndex + CAR_CLASSES.length - 1) % CAR_CLASSES.length;
      if (k === 'Enter') act('start');
      if (k === 'Escape') act('back');
    } else if (app.screen === 'garage') {
      if (k === 'ArrowDown' || k === 'KeyS') app.garageIndex = (app.garageIndex + 1) % UPGRADES.length;
      if (k === 'ArrowUp' || k === 'KeyW') app.garageIndex = (app.garageIndex + UPGRADES.length - 1) % UPGRADES.length;
      if (k === 'Enter') buyUpgrade(app.career, UPGRADES[app.garageIndex].id);
      if (k === 'KeyC') {
        const i = CAR_CLASSES.findIndex((c) => c.id === app.career.carId);
        app.career.carId = CAR_CLASSES[(i + 1) % CAR_CLASSES.length].id;
        saveCareer(app.career);
      }
      if (k === 'KeyR') act('cup-race');
      if (k === 'Escape') act('back');
    } else if (app.screen === 'race') {
      if (k === 'Escape' || k === 'KeyP') app.paused = !app.paused;
      if (app.paused && k === 'KeyQ') act('quit');
      if (app.paused && k === 'KeyR') act('retry');
      else if (!app.paused && (k === 'KeyR' || k === 'Backspace') && app.race.started) resetToTrack(app.race, app.race.player);
    } else if (app.screen === 'results') {
      if (k === 'Enter' || k === 'Space') act('continue');
      if (k === 'KeyR') act('retry');
    }
  }
}

function handleClicks(clicks) {
  for (const c of clicks) {
    const x = c.x / app.layoutScale, y = c.y / app.layoutScale;
    for (let i = hitRegions.length - 1; i >= 0; i--) {
      const r = hitRegions[i];
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        act(r.action);
        break;
      }
    }
  }
}

let acc = 0;
function updateRace(dt) {
  const race = app.race;
  if (app.paused) return;
  acc = Math.min(acc + dt, 0.1);
  while (acc >= STEP) {
    const input = readDriving(app.driving, STEP);
    stepRace(race, input, STEP);
    emitRaceEffects(app.fx, race, STEP, race.track.def.night ? '150,150,190' : '225,225,225');
    acc -= STEP;
  }
  if (race.lightsOn !== app.lastLights) {
    if (race.lightsOn > app.lastLights && race.lightsOn <= START_LIGHTS) beep(false);
    else if (race.lightsOn === 0 && race.started) beep(true);
    app.lastLights = race.lightsOn;
  }
  if (race.player.scrape > 0.8 || race.contacts.some(() => true)) app.cam.shake = Math.min(1, app.cam.shake + 0.15);
  followCar(app.cam, race.player, screen.h, dt);
  updateCarAudio(race.player, true);
  if (race.phase === 'finished' && !app.confetti) {
    app.confetti = true;
    emitConfetti(app.fx, race.track.xs[0], race.track.ys[0]);
  }
  if (race.classified && !app.resultsQueued) {
    app.resultsQueued = true;
    app.confetti = false;
    setTimeout(finishRace, 1800);
  }
}

function render() {
  clearHitRegions();
  const { w, h, dpr } = screen;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#0b0e16';
  ctx.fillRect(0, 0, w, h);
  if (app.screen === 'race' || app.screen === 'results') {
    drawRaceFrame(ctx, screen, app.race, app.cam, app.fx, { hud: app.screen === 'race', tags: app.screen === 'race' });
  } else if (app.screen === 'title' && app.attract) {
    drawRaceFrame(ctx, screen, app.attract.race, app.attract.cam, app.attract.fx, { hud: false, tags: false });
  }
  const { W, H, u } = useLayout(ctx, w, h, dpr);
  app.layoutScale = u;
  if (app.screen === 'title') drawTitle(ctx, W, H, app, app.time);
  else if (app.screen === 'select') drawSelect(ctx, W, H, app, app.time);
  else if (app.screen === 'garage') drawGarage(ctx, W, H, app, app.time);
  else if (app.screen === 'results') drawResults(ctx, W, H, app, app.time);
  else if (app.screen === 'race' && app.paused) drawPause(W, H);
}

function drawPause(W, H) {
  ctx.fillStyle = 'rgba(5,6,10,0.6)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 180, H / 2 - 140, 360, 280);
  text(ctx, 'PAUSED', W / 2, H / 2 - 90, { size: 32, weight: 900, align: 'center', spacing: 4 });
  button(ctx, 'RESUME', W / 2 - 140, H / 2 - 60, 280, 50, { action: 'resume', active: true });
  button(ctx, 'RESTART  (R)', W / 2 - 140, H / 2 + 0, 280, 50, { action: 'retry' });
  button(ctx, 'QUIT TO TITLE  (Q)', W / 2 - 140, H / 2 + 60, 280, 50, { action: 'quit' });
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  app.time += dt;
  handleKeys(takePressed());
  handleClicks(takeClicks());
  if (app.screen === 'race') updateRace(dt);
  else {
    updateCarAudio(null, false);
    if (app.screen === 'title' && app.attract) {
      const a = app.attract;
      for (let k = 0; k < Math.round(dt / STEP); k++) {
        stepRace(a.race, null, STEP);
        emitRaceEffects(a.fx, a.race, STEP);
      }
      followCar(a.cam, a.race.player, screen.h, dt);
    }
  }
  render();
  requestAnimationFrame(frame);
}

/** Render a ?shot= scene once and stop: the frame the screenshot tool captures. */
function renderShot(name) {
  if (name === 'race') {
    const scene = stageRaceShot(screen.h, params.get('track') ?? undefined);
    Object.assign(app, { screen: 'race', race: scene.race, fx: scene.fx, cam: scene.cam });
  } else if (name === 'finish') {
    const scene = stageFinishShot(screen.h);
    Object.assign(app, { screen: 'results', race: scene.race, fx: scene.fx, cam: scene.cam, mode: 'quick', resultsAt: -10 });
  } else if (name === 'garage') {
    Object.assign(app, { screen: 'garage', career: stagedCareer(), garageIndex: 2, time: 1.1 });
  } else {
    Object.assign(app, { screen: 'select', mode: 'quick', career: stagedCareer(), time: 0.4, ...SHOT_SELECTION });
  }
  render();
  document.body.dataset.shot = 'ready';
}

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) renderShot(shot);
else {
  installControls(canvas);
  startAttract();
  requestAnimationFrame(frame);
}
void CUPS;
