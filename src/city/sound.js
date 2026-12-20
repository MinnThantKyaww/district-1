// Sounds for the game, all made in code with Web Audio (no sound files): the scooter's engine, which buzzes up with the
// throttle and the speed, its horn (H), a thump when you hit something, a car's horn when you block the traffic, and
// short chimes for deliveries. Browsers only allow sound after a key press or a click, so it wakes on the first one.
// M mutes and unmutes; the choice is remembered.
let ctx = null, master = null, engine = null, muted = false;
try { muted = localStorage.getItem('district1.mute') === '1'; } catch { /* storage may be blocked */ }

function wake() {
  if (ctx || !window.AudioContext) return ctx;
  ctx = new AudioContext();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.55;
  master.connect(ctx.destination);
  return ctx;
}
addEventListener('keydown', (e) => {
  wake();
  if (ctx?.state === 'suspended') ctx.resume();
  if (e.code === 'KeyM' && !e.repeat && !e.metaKey && !e.ctrlKey && document.body.classList.contains('in-play')) {
    muted = !muted;
    try { localStorage.setItem('district1.mute', muted ? '1' : '0'); } catch { /* ignore */ }
    if (master) master.gain.setTargetAtTime(muted ? 0 : 0.55, ctx.currentTime, 0.05);
  }
});
addEventListener('pointerdown', () => { wake(); if (ctx?.state === 'suspended') ctx.resume(); });

// a buzzy single-cylinder tone: many harmonics, falling off slowly, through a low-pass that opens with the throttle,
// and a gate that pulses at the firing rate so it putters at idle and blurs into a buzz at speed
function buildEngine() {
  const real = new Float32Array(16), imag = new Float32Array(16);
  for (let n = 1; n < 16; n++) imag[n] = (n % 2 ? 1 : 0.55) / Math.pow(n, 0.9);
  const wave = ctx.createPeriodicWave(real, imag);
  const osc = ctx.createOscillator();
  osc.setPeriodicWave(wave);
  osc.frequency.value = 30;
  const sub = ctx.createOscillator();
  sub.type = 'triangle';
  sub.frequency.value = 15;
  const subGain = ctx.createGain();
  subGain.gain.value = 0.5;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 500;
  filter.Q.value = 2.5;
  const pulse = ctx.createGain();
  pulse.gain.value = 0.7;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 15;
  const lfoDepth = ctx.createGain();
  lfoDepth.gain.value = 0.3;
  lfo.connect(lfoDepth).connect(pulse.gain);
  const out = ctx.createGain();
  out.gain.value = 0;
  osc.connect(filter);
  sub.connect(subGain).connect(filter);
  filter.connect(pulse).connect(out).connect(master);
  for (const o of [osc, sub, lfo]) o.start();
  return { osc, sub, lfo, filter, out, lfoDepth };
}

// called every frame by player.js: on (riding), throttle 0..1, speed in m/s
export function engineSound(on, throttle, speed) {
  if (!ctx || ctx.state !== 'running') return;
  if (on && !engine) engine = buildEngine();
  if (!engine) return;
  const t = ctx.currentTime, v = Math.abs(speed);
  // a scooter's belt keeps the engine high while it pulls; it settles as you roll off
  const f = 26 + throttle * 26 + Math.min(1, v / 30) * 38;
  engine.osc.frequency.setTargetAtTime(f, t, 0.08);
  engine.sub.frequency.setTargetAtTime(f / 2, t, 0.08);
  engine.lfo.frequency.setTargetAtTime(f / 2, t, 0.08);
  engine.lfoDepth.gain.setTargetAtTime(0.32 - Math.min(0.22, v / 60), t, 0.2);
  engine.filter.frequency.setTargetAtTime(420 + throttle * 900 + v * 18, t, 0.1);
  engine.out.gain.setTargetAtTime(on ? 0.1 + throttle * 0.09 + Math.min(0.05, v / 600) : 0, t, on ? 0.08 : 0.25);
}

let horn = null;
// the scooter's horn while H is held: two close electric tones, a little rough
export function hornSound(on) {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime;
  if (on && !horn) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.16, t + 0.02);
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass'; band.frequency.value = 1400; band.Q.value = 0.8;
    const oscs = [415, 492].map((f) => { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = f; o.connect(band); o.start(t); return o; });
    band.connect(g).connect(master);
    horn = { g, oscs };
  } else if (!on && horn) {
    const h = horn;
    horn = null;
    h.g.gain.setTargetAtTime(0, t, 0.02);
    for (const o of h.oscs) o.stop(t + 0.15);
  }
}

// a short burst: a thump of low noise for a knock, a car's two-tone horn when you block a car
let noise = null;
function noiseBuffer() {
  if (noise) return noise;
  noise = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noise;
}
export function knockSound(strength) {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime, src = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = noiseBuffer();
  lp.type = 'lowpass'; lp.frequency.value = 380 + strength * 500;
  g.gain.setValueAtTime(0.5 * Math.min(1, 0.3 + strength), t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
  src.connect(lp).connect(g).connect(master);
  src.start(t); src.stop(t + 0.4);
}
let lastCarHorn = 0;
let honks = 0;
export function carHorn(distance) {
  if (!ctx || ctx.state !== 'running' || ctx.currentTime - lastCarHorn < 2.5) return;
  lastCarHorn = ctx.currentTime;
  honks++;
  const t = ctx.currentTime, g = ctx.createGain(), band = ctx.createBiquadFilter();
  band.type = 'bandpass'; band.frequency.value = 900; band.Q.value = 0.7;
  const loud = 0.22 * Math.max(0.25, 1 - distance / 25);   // a car horn is louder than the scooter's
  g.gain.setValueAtTime(0, t);
  for (const [a, b] of [[0, 0.22], [0.3, 0.62]]) { g.gain.setValueAtTime(loud, t + a); g.gain.setValueAtTime(0, t + b); }
  for (const f of [370, 440]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(band); o.start(t); o.stop(t + 0.7); }
  band.connect(g).connect(master);
}
// chimes: 'pickup' two notes up, 'done' three, 'late' two down, 'order' a soft ping
export function chime(kind) {
  if (!ctx || ctx.state !== 'running') return;
  const notes = { order: [880], pickup: [660, 990], done: [523, 659, 784, 1047], late: [523, 392] }[kind] ?? [880];
  const t = ctx.currentTime;
  notes.forEach((f, i) => {
    const o = ctx.createOscillator(), g = ctx.createGain(), at = t + i * 0.11;
    o.type = 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(0.13, at + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.5);
    o.connect(g).connect(master);
    o.start(at); o.stop(at + 0.55);
  });
}
// ---- the delivery game's sounds (sfx): short, quiet, each with its own job, built from a few tones and some noise ----
const now = () => ctx.currentTime;
const LOUD = 1.5;   // all of them together, against the engine
// one tone: a sine (or other wave) with a quick attack and an exponential fall, optionally sliding in pitch
function tone(f, at, dur, vol, type = 'sine', slide = 0) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, at);
  if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, at + dur * 0.6);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(vol * LOUD, at + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0008, at + dur);
  o.connect(g).connect(master);
  o.start(at); o.stop(at + dur + 0.02);
}
// a small bell: three inharmonic partials that die away at different speeds (notification, coins, the till)
function bell(f, at, dur, vol) {
  [[1, 1], [2.76, 0.45], [5.4, 0.22]].forEach(([k, v], i) => tone(f * k, at, dur / (1 + i * 0.8), vol * v));
}
let noiseBuf = null;
// a puff of filtered noise: a rustle, a swoosh, the "ch" of the till
function hiss(at, dur, vol, freq, q = 1, sweep = 0) {
  if (!noiseBuf) { noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const src = ctx.createBufferSource(), band = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = noiseBuf;
  band.type = 'bandpass'; band.Q.value = q;
  band.frequency.setValueAtTime(freq, at);
  if (sweep) band.frequency.exponentialRampToValueAtTime(freq * sweep, at + dur);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(vol * LOUD, at + Math.min(0.03, dur / 3));
  g.gain.exponentialRampToValueAtTime(0.0008, at + dur);
  src.connect(band).connect(g).connect(master);
  src.start(at, Math.random() * 0.5); src.stop(at + dur + 0.02);
}
// a phone buzzing on a table: a low hum pulsed on and off
function buzz(at, times = 2) {
  const o = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
  o.type = 'square'; o.frequency.value = 150;
  lp.type = 'lowpass'; lp.frequency.value = 420;
  g.gain.value = 0;
  for (let i = 0; i < times; i++) { g.gain.setValueAtTime(0.05, at + i * 0.42); g.gain.setValueAtTime(0, at + i * 0.42 + 0.26); }
  o.connect(lp).connect(g).connect(master);
  o.start(at); o.stop(at + times * 0.42 + 0.05);
}
// a rider's "woo-hoo!" on a bike jump, made in code like the rest, but sample by sample like a speech synthesiser
// (after Klatt's formant synthesiser), so it sounds like a person rather than a buzzer:
//   - the source is puffs of air from the vocal folds (a Rosenberg glottal pulse), not a sawtooth, with the tiny
//     random wobble in pitch (jitter) and loudness (shimmer) every real voice has, a slow drift, and vibrato late on
//   - breath is mixed in all through (stronger in each puff), and the "h" is breath alone going through the same
//     mouth, as it is in real speech
//   - the mouth is five resonances in a chain; the vowel is "oo" (Peterson & Barney: about 300, 870, 2240 Hz for a man),
//     opened up as people do when they shout (the first two higher); the "w" starts them lower, lips rounded
//   - a little room echo afterwards
// `pitch` is the rider's voice (Santa lower); the mouth scales a little with it, as a bigger body has a longer throat.
// Each rider gets three takes, made the first time they jump (a few milliseconds), and one is picked at random.
const WOO = [   // t (s), pitch (Hz), F1, F2, F3, voice, breath
  [0.00, 170, 280, 640, 2200, 0.00, 0.00],
  [0.05, 195, 320, 720, 2250, 0.75, 0.03],
  [0.14, 265, 410, 900, 2300, 1.00, 0.04],
  [0.23, 300, 440, 960, 2350, 0.95, 0.04],
  [0.275, 290, 430, 940, 2350, 0.10, 0.30],   // "h": the voice stops, breath through the same mouth
  [0.32, 330, 440, 950, 2350, 0.20, 0.40],
  [0.37, 385, 470, 990, 2400, 1.00, 0.06],    // "HOO", the big one
  [0.62, 415, 480, 1000, 2400, 0.95, 0.05],
  [0.86, 355, 445, 920, 2350, 0.55, 0.06],
  [1.04, 255, 390, 840, 2300, 0.00, 0.04],    // trails off on a breath
  [1.15, 235, 370, 820, 2300, 0.00, 0.00],
];
export function woohooSamples(sr, pitch = 1, seed = 1) {
  const n = Math.floor(sr * 1.15), out = new Float32Array(n);
  let s = (seed * 9301 + 49297) % 233280 || 1;
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const gauss = () => (rand() + rand() + rand() + rand() - 2) * 0.87;
  const tract = Math.pow(pitch, 0.3);            // formants scale a little with the voice
  const smooth = (u) => u * u * (3 - 2 * u);
  const at = (t) => {                           // the keyframes, eased in between
    let i = 0;
    while (i < WOO.length - 2 && WOO[i + 1][0] <= t) i++;
    const a = WOO[i], b = WOO[i + 1], u = smooth(Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))));
    return a.map((v, k) => v + (b[k] - v) * u);
  };
  // five resonators in a chain (the mouth); the top two do not move
  const F = [0, 0, 0, 3300 * tract, 3850 * tract], B = [75, 95, 110, 170, 230];
  const ry1 = new Float32Array(5), ry2 = new Float32Array(5), A = new Float32Array(5), Bc = new Float32Array(5), C = new Float32Array(5);
  const coef = () => {
    for (let k = 0; k < 5; k++) {
      const r = Math.exp(-Math.PI * B[k] / sr);
      C[k] = -r * r; Bc[k] = 2 * r * Math.cos(2 * Math.PI * Math.min(F[k], sr * 0.45) / sr); A[k] = 1 - Bc[k] - C[k];
    }
  };
  let phase = 0, f0 = WOO[0][1] * pitch, jit = 1, shim = 1, prevFlow = 0, drift = 0, driftV = 0, hp = 0, hpPrev = 0, lift = 0;
  let key = at(0);
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    if ((i & 15) === 0) {                         // every 16 samples: where the mouth and pitch are now
      key = at(t);
      F[0] = key[2] * tract; F[1] = key[3] * tract; F[2] = key[4] * tract;
      coef();
      driftV += (gauss() * 0.0009 - drift * 0.004); drift += driftV * 0.05;   // a slow wander in pitch
    }
    const vib = 1 + 0.022 * Math.sin(2 * Math.PI * 5.4 * t) * Math.min(1, Math.max(0, (t - 0.5) / 0.2));
    f0 = key[1] * pitch * jit * (1 + drift) * vib;
    phase += f0 / sr;
    if (phase >= 1) {                             // a new puff: new jitter and shimmer
      phase -= 1;
      jit = 1 + gauss() * 0.009;
      shim = 1 + gauss() * 0.07;
    }
    // Rosenberg glottal flow: opens over 40% of the cycle, snaps shut over 10% (a sharp close, as in a shout: brighter), closed for the rest
    const flow = phase < 0.4 ? 0.5 * (1 - Math.cos(Math.PI * phase / 0.4)) : phase < 0.5 ? Math.cos(0.5 * Math.PI * (phase - 0.4) / 0.1) : 0;
    const dflow = (flow - prevFlow) * sr / (f0 * 6);   // what leaves the lips is the change of flow
    prevFlow = flow;
    const noise = rand() * 2 - 1;
    let x = key[5] * shim * dflow + noise * (key[6] + 0.09 * key[5] * flow);
    for (let k = 0; k < 5; k++) {                 // through the mouth
      const y = A[k] * x + Bc[k] * ry1[k] + C[k] * ry2[k];
      ry2[k] = ry1[k]; ry1[k] = y; x = y;
    }
    hp = 0.995 * (hp + x - hpPrev); hpPrev = x;  // take off any slow offset
    out[i] = hp + 0.8 * (hp - lift); lift = hp;   // a gentle lift of the highs: the edge of a shout

  }
  // even loudness for every rider: the loudest 50 ms brought to the same level, then a soft fade at both ends
  const w = Math.floor(sr * 0.05);
  let best = 0, sum = 0;
  for (let i = 0; i < n; i++) { sum += out[i] * out[i]; if (i >= w) sum -= out[i - w] * out[i - w]; if (i >= w) best = Math.max(best, sum / w); }
  const g = 0.25 / Math.sqrt(best || 1);
  for (let i = 0; i < n; i++) out[i] *= g * Math.min(1, i / (sr * 0.01), (n - i) / (sr * 0.05));
  return out;
}
const takes = new Map();
let room = null;
function roomEcho() {                             // a small, soft room: decaying noise, darker as it fades
  if (room) return room;
  const sr = ctx.sampleRate, len = Math.floor(sr * 0.7), ir = ctx.createBuffer(2, len, sr);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    let lp = 0;
    for (let i = 0; i < len; i++) { const k = i / len; lp += (Math.random() * 2 - 1 - lp) * (0.5 - 0.42 * k); d[i] = lp * Math.pow(1 - k, 3); }
  }
  room = ctx.createConvolver();
  room.buffer = ir;
  const wet = ctx.createGain();
  wet.gain.value = 0.35;
  room.connect(wet).connect(master);
  return room;
}
export function cheer(pitch = 1) {
  if (!ctx || ctx.state !== 'running') return;
  if (!takes.has(pitch)) takes.set(pitch, [1, 2, 3].map((k) => {
    const b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 1.15), ctx.sampleRate);
    b.copyToChannel(woohooSamples(ctx.sampleRate, pitch, k * 7 + Math.round(pitch * 100)), 0);
    return b;
  }));
  const list = takes.get(pitch), src = ctx.createBufferSource(), g = ctx.createGain();
  src.buffer = list[Math.floor(Math.random() * list.length)];
  src.playbackRate.value = 0.97 + Math.random() * 0.06;   // never quite the same twice
  g.gain.value = 0.17 * LOUD;   // about as loud as before (loudest 50 ms near 0.064 RMS dry)
  src.connect(g);
  g.connect(master);
  g.connect(roomEcho());
  src.start(now() + 0.02);
}
const RING = [1319, 1568, 2093, 1568, 1319, 1760];   // a bright marimba-like phrase, played twice
export function sfx(kind, n = 0) {
  if (!ctx || ctx.state !== 'running') return;
  const t = now();
  switch (kind) {
    case 'ring':   // an order comes in: the phone buzzes and rings
      buzz(t, 2);
      for (let r = 0; r < 2; r++) RING.forEach((f, i) => { tone(f, t + r * 0.78 + i * 0.1, 0.32, 0.09); tone(f * 4, t + r * 0.78 + i * 0.1, 0.06, 0.012); });
      break;
    case 'tap':    // a button on the phone
      tone(2200, t, 0.035, 0.05); hiss(t, 0.02, 0.025, 4000, 2);
      break;
    case 'swoosh': // the phone slides up
      hiss(t, 0.22, 0.08, 900, 1.2, 3.5);
      break;
    case 'accept': // taken: a rising double pop
      tone(784, t, 0.12, 0.1, 'sine', 1.5); tone(1175, t + 0.09, 0.18, 0.09, 'sine', 1.33);
      break;
    case 'skip':   // let go: a soft fall
      tone(880, t, 0.14, 0.06, 'triangle', 0.7);
      break;
    case 'pickup': // the bag goes on the rack: a rustle and a bright two-note bell
      hiss(t, 0.2, 0.05, 2800, 0.8); hiss(t + 0.08, 0.12, 0.035, 3600, 0.8);
      bell(1568, t + 0.12, 0.5, 0.07); bell(2349, t + 0.24, 0.6, 0.06);
      break;
    case 'cash':   // the till: a "ch" and two bells, then coins
      hiss(t, 0.06, 0.08, 5200, 1.5);
      bell(2093, t + 0.03, 0.9, 0.08); bell(2637, t + 0.1, 1.0, 0.07);
      for (let i = 0; i < 5; i++) bell(3000 + Math.random() * 2600, t + 0.22 + i * 0.055 + Math.random() * 0.03, 0.18, 0.025);
      break;
    case 'star':   // each star as it lands (n: 0, 1, 2), a step higher
      bell([1319, 1661, 1976][n] ?? 1976, t, 0.55, 0.06); tone(([1319, 1661, 1976][n] ?? 1976) * 2, t, 0.15, 0.02);
      break;
    case 'streak': // a quick climb
      [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, t + i * 0.06, 0.2, 0.06, 'triangle'));
      break;
    case 'late':   // late: two soft falling notes, not harsh
      tone(523, t, 0.3, 0.07, 'triangle'); tone(392, t + 0.18, 0.45, 0.07, 'triangle');
      break;
    case 'tick':   // a clock tick in the last seconds (n = 1: the last three, higher)
      tone(n ? 1900 : 1500, t, 0.045, n ? 0.06 : 0.04); hiss(t, 0.015, 0.02, 3000, 3);
      break;
    case 'nope':   // too fast to stop: a short low double blip
      tone(330, t, 0.08, 0.05, 'square'); tone(330, t + 0.11, 0.08, 0.05, 'square');
      break;
    case 'goal':   // the day's goal: a little fanfare and a chord
      [523, 659, 784].forEach((f, i) => tone(f, t + i * 0.12, 0.25, 0.08, 'triangle'));
      [1047, 1319, 1568].forEach((f) => tone(f, t + 0.38, 1.1, 0.05, 'triangle'));
      bell(2093, t + 0.38, 1.2, 0.05);
      break;
    case 'online': // going online: a rising chime
      bell(1047, t, 0.5, 0.06); bell(1568, t + 0.12, 0.7, 0.06);
      break;
    case 'offline':
      bell(1568, t, 0.4, 0.05); bell(1047, t + 0.12, 0.6, 0.05);
      break;
    default: chime(kind);
  }
}
// for tests: is the sound running, and what the engine is doing
// for tests: how loud what is playing is now (RMS), and a recording of it (stop() gives a Blob)
let tap = null;
export function soundLevel() {
  if (!ctx) return 0;
  if (!tap) { tap = ctx.createAnalyser(); tap.fftSize = 2048; master.connect(tap); }
  const a = new Float32Array(tap.fftSize);
  tap.getFloatTimeDomainData(a);
  let s = 0;
  for (const v of a) s += v * v;
  return Math.sqrt(s / a.length);
}
export function soundRecord() {
  if (!ctx || !window.MediaRecorder) return null;
  const dest = ctx.createMediaStreamDestination(), rec = new MediaRecorder(dest.stream), parts = [];
  master.connect(dest);
  rec.ondataavailable = (e) => parts.push(e.data);
  rec.start();
  return () => new Promise((done) => { rec.onstop = () => { master.disconnect(dest); done(new Blob(parts, { type: rec.mimeType })); }; rec.stop(); });
}
export const soundState = () => ({ ctx: ctx?.state ?? 'none', muted, engine: !!engine, hz: engine ? +engine.osc.frequency.value.toFixed(1) : 0, gain: engine ? +engine.out.gain.value.toFixed(3) : 0, horn: !!horn, honks });
