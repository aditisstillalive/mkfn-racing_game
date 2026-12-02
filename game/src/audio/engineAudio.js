// Synthesised sound, no files: engine note pitched by revs, tyre squeal, scrape grind, start beeps.

let ac = null;
let voices = null;

/** Sources through a filter into a gain (silent until driven) on the master bus: one synthesised voice. */
function voice(sources, type, frequency, master, q = 1) {
  const filter = ac.createBiquadFilter(), gain = ac.createGain();
  filter.type = type;
  filter.frequency.value = frequency;
  filter.Q.value = q;
  gain.gain.value = 0;
  for (const s of sources) s.connect(filter);
  filter.connect(gain).connect(master);
  return { filter, gain: gain.gain };
}

/** Create the audio graph on the first input, and resume a context the browser started suspended. */
export function startAudio() {
  if (ac) {
    if (ac.state === 'suspended') ac.resume();
    return;
  }
  try {
    ac = new AudioContext();
  } catch {
    return;
  }
  const master = ac.createGain();
  master.gain.value = 0.35;
  master.connect(ac.destination);
  const saws = [ac.createOscillator(), ac.createOscillator()];
  for (const o of saws) {
    o.type = 'sawtooth';
    o.start();
  }
  const noise = ac.createBufferSource();
  noise.buffer = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  noise.buffer.getChannelData(0).forEach((_, i, data) => (data[i] = Math.random() * 2 - 1));
  noise.loop = true;
  noise.start();
  voices = {
    saws, master,
    engine: voice(saws, 'lowpass', 900, master),
    squeal: voice([noise], 'bandpass', 1800, master, 6),
    grind: voice([noise], 'highpass', 2500, master),
  };
}

/** Drive the engine, squeal and grind from the player's car; `active` false fades them out. */
export function updateCarAudio(car, active) {
  if (!voices) return;
  const t = ac.currentTime;
  const set = (param, value, ease = 0.05) => param.setTargetAtTime(value, t, ease);
  const { engine, squeal, grind } = voices;
  if (!active) {
    for (const v of [engine, squeal, grind]) set(v.gain, 0);
    return;
  }
  // revs climb through each of six gears
  const band = (car.stats.topSpeed * 1.12) / 6.4;
  const rpm = 0.25 + ((Math.hypot(car.u, car.v) % band) / band) * 0.65 + car.throttle * 0.1;
  voices.saws.forEach((o, k) => set(o.frequency, (55 + rpm * 160) * (k ? 1.505 : 1), 0.03));
  set(engine.filter.frequency, 500 + car.throttle * 1400 + rpm * 600);
  set(engine.gain, 0.12 + car.throttle * 0.12);
  set(squeal.gain, car.skidding ? Math.min(0.25, car.slip * 0.03) : 0, 0.04);
  set(grind.gain, Math.min(0.3, car.scrape * 0.25), 0.03);
}

/** A short start-light beep; `high` for lights out. */
export function beep(high = false) {
  if (!ac) return;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = 'square';
  o.frequency.value = high ? 1320 : 660;
  g.gain.value = 0.12;
  g.gain.setTargetAtTime(0, ac.currentTime + (high ? 0.35 : 0.15), 0.05);
  o.connect(g).connect(voices ? voices.master : ac.destination);
  o.start();
  o.stop(ac.currentTime + 0.6);
}
