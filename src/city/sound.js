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
// a rider's "woo-hoo!" on a bike jump, made in code like the rest: a buzzy voice through three vowel resonances (an
// "oo" as it is shouted), scooping up on "woo", a breath for the "h", then a higher, longer "hoo" with a little
// vibrato that falls away at the end. `pitch` gives each rider a voice (Santa lower); a small random change each time.
export function cheer(pitch = 1) {
  if (!ctx || ctx.state !== 'running') return;
  if (!noiseBuf) { noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t = now() + 0.02, p = pitch * (0.96 + Math.random() * 0.08), end = t + 1.0;
  // the voice: a sawtooth (the vocal folds) whose pitch draws the "woo-HOO" contour
  const src = ctx.createOscillator(), f = src.frequency;
  src.type = 'sawtooth';
  f.setValueAtTime(185 * p, t);
  f.exponentialRampToValueAtTime(285 * p, t + 0.2);
  f.exponentialRampToValueAtTime(300 * p, t + 0.27);
  f.exponentialRampToValueAtTime(365 * p, t + 0.42);
  f.exponentialRampToValueAtTime(395 * p, t + 0.6);
  f.exponentialRampToValueAtTime(265 * p, t + 0.93);
  const vib = ctx.createOscillator(), vibDepth = ctx.createGain();
  vib.frequency.value = 5.6;
  vibDepth.gain.setValueAtTime(0, t);
  vibDepth.gain.linearRampToValueAtTime(8 * p, t + 0.55);
  vib.connect(vibDepth).connect(f);
  const soft = ctx.createBiquadFilter();
  soft.type = 'lowpass'; soft.frequency.value = 3200;
  // breath: a little all the way through, a puff for the "h"
  const air = ctx.createBufferSource(), airGain = ctx.createGain();
  air.buffer = noiseBuf;
  airGain.gain.setValueAtTime(0.03, t);
  airGain.gain.setValueAtTime(0.03, t + 0.24);
  airGain.gain.linearRampToValueAtTime(0.5, t + 0.28);
  airGain.gain.linearRampToValueAtTime(0.04, t + 0.34);
  airGain.gain.linearRampToValueAtTime(0.0, end);
  // loudness: "woo" swells and dips for the "h", "hoo" is the big one
  const voice = ctx.createGain(), g = voice.gain;
  g.setValueAtTime(0.0001, t);
  g.linearRampToValueAtTime(0.85, t + 0.07);
  g.linearRampToValueAtTime(0.7, t + 0.21);
  g.linearRampToValueAtTime(0.06, t + 0.28);
  g.linearRampToValueAtTime(1.0, t + 0.36);
  g.linearRampToValueAtTime(0.8, t + 0.68);
  g.exponentialRampToValueAtTime(0.0001, t + 0.97);
  src.connect(soft).connect(voice);
  air.connect(airGain).connect(voice);
  // the mouth: three resonances; the "w" starts them low and they open into the shouted "oo"
  const out = ctx.createGain();
  out.gain.value = 0.15 * LOUD / (p * p * p);   // a low voice puts less into the resonances: keep every rider about as loud
  [[[300, 430], 4, 1.6], [[620, 950], 6, 1.0], [[2400, 2450], 9, 0.35]].forEach(([[from, to], q, v]) => {
    const band = ctx.createBiquadFilter(), lvl = ctx.createGain();
    band.type = 'bandpass'; band.Q.value = q;
    band.frequency.setValueAtTime(from, t);
    band.frequency.linearRampToValueAtTime(to, t + 0.1);
    band.frequency.setValueAtTime(to, t + 0.25);
    band.frequency.linearRampToValueAtTime(to * 0.88, t + 0.3);   // the "h" closes a little
    band.frequency.linearRampToValueAtTime(to, t + 0.38);
    lvl.gain.value = v;
    voice.connect(band).connect(lvl).connect(out);
  });
  out.connect(master);
  for (const o of [src, vib]) { o.start(t); o.stop(end); }
  air.start(t, Math.random() * 0.4); air.stop(end);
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
