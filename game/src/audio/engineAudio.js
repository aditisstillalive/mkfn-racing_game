// Synthesised sound, no audio files: an engine note (two detuned saws through a low-pass filter, pitched
// by revs), tyre squeal (filtered noise, loud while sliding), scrape grind, and start-light beeps. Audio
// starts on the first key press or click, as browsers require.

let ac = null;
let engine = null;

export function startAudio() {
  if (ac) return;
  try {
    ac = new AudioContext();
  } catch {
    ac = null;
    return;
  }
  const master = ac.createGain();
  master.gain.value = 0.35;
  master.connect(ac.destination);
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  const engGain = ac.createGain();
  engGain.gain.value = 0;
  const o1 = ac.createOscillator(), o2 = ac.createOscillator();
  o1.type = 'sawtooth';
  o2.type = 'sawtooth';
  o1.connect(filter);
  o2.connect(filter);
  filter.connect(engGain);
  engGain.connect(master);
  o1.start();
  o2.start();
  const noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const data = noiseBuf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const noise = ac.createBufferSource();
  noise.buffer = noiseBuf;
  noise.loop = true;
  const squealFilter = ac.createBiquadFilter();
  squealFilter.type = 'bandpass';
  squealFilter.frequency.value = 1800;
  squealFilter.Q.value = 6;
  const squealGain = ac.createGain();
  squealGain.gain.value = 0;
  noise.connect(squealFilter);
  squealFilter.connect(squealGain);
  squealGain.connect(master);
  const grindFilter = ac.createBiquadFilter();
  grindFilter.type = 'highpass';
  grindFilter.frequency.value = 2500;
  const grindGain = ac.createGain();
  grindGain.gain.value = 0;
  noise.connect(grindFilter);
  grindFilter.connect(grindGain);
  grindGain.connect(master);
  noise.start();
  engine = { o1, o2, filter, engGain, squealGain, grindGain, master };
}

/** Update the engine and tyre sounds from the player's car; `active` false silences them. */
export function updateCarAudio(car, active) {
  if (!ac || !engine) return;
  const t = ac.currentTime;
  if (!active) {
    engine.engGain.gain.setTargetAtTime(0, t, 0.1);
    engine.squealGain.gain.setTargetAtTime(0, t, 0.05);
    engine.grindGain.gain.setTargetAtTime(0, t, 0.05);
    return;
  }
  const speed = Math.hypot(car.u, car.v);
  const top = car.stats.topSpeed * 1.12;
  const band = top / 6.4;
  const gearPos = (speed % band) / band;
  const rpm = 0.25 + gearPos * 0.65 + car.throttle * 0.1;
  const f = 55 + rpm * 160;
  engine.o1.frequency.setTargetAtTime(f, t, 0.03);
  engine.o2.frequency.setTargetAtTime(f * 1.505, t, 0.03);
  engine.filter.frequency.setTargetAtTime(500 + car.throttle * 1400 + rpm * 600, t, 0.05);
  engine.engGain.gain.setTargetAtTime(0.12 + car.throttle * 0.12, t, 0.05);
  engine.squealGain.gain.setTargetAtTime(car.skidding ? Math.min(0.25, car.slip * 0.03) : 0, t, 0.04);
  engine.grindGain.gain.setTargetAtTime(Math.min(0.3, car.scrape * 0.25), t, 0.03);
}

/** A short beep; `high` for lights-out. */
export function beep(high = false) {
  if (!ac) return;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = 'square';
  o.frequency.value = high ? 1320 : 660;
  g.gain.value = 0.12;
  g.gain.setTargetAtTime(0, ac.currentTime + (high ? 0.35 : 0.15), 0.05);
  o.connect(g);
  g.connect(engine ? engine.master : ac.destination);
  o.start();
  o.stop(ac.currentTime + 0.6);
}
