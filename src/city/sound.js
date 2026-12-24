// Sounds for the game, made in code with Web Audio (footsteps, nature and the bark are recordings: soundscape.js): the scooter's engine, which buzzes up with the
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
// the running context and its main volume (M mutes it), for the recorded sounds in soundscape.js; null until sound is allowed
export const soundBus = () => (ctx && ctx.state === 'running' ? { ctx, master } : null);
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

// called every frame by player.js: on (riding), throttle 0..1, speed in m/s, air (true while the bike is off the ground)
export function engineSound(on, throttle, speed, air = false) {
  if (!ctx || ctx.state !== 'running') return;
  if (on && !engine) engine = buildEngine();
  if (!engine) return;
  const t = ctx.currentTime, v = Math.abs(speed);
  // a scooter's belt keeps the engine high while it pulls; it settles as you roll off. In the air the back wheel spins
  // free, so the engine flares up ("braaap") and drops back when the tyre bites again on landing.
  const rev = air ? 1.38 : 1;
  const f = (26 + throttle * 26 + Math.min(1, v / 30) * 38) * rev;
  const k = air ? 0.05 : 0.08;   // the flare comes on quicker than the engine settles
  engine.osc.frequency.setTargetAtTime(f, t, k);
  engine.sub.frequency.setTargetAtTime(f / 2, t, k);
  engine.lfo.frequency.setTargetAtTime(f / 2, t, k);
  engine.lfoDepth.gain.setTargetAtTime(0.32 - Math.min(0.22, v / 60), t, 0.2);
  engine.filter.frequency.setTargetAtTime((420 + throttle * 900 + v * 18) * (air ? 1.5 : 1), t, 0.1);
  engine.out.gain.setTargetAtTime(on ? (0.1 + throttle * 0.09 + Math.min(0.05, v / 600)) * (air ? 1.25 : 1) : 0, t, on ? 0.08 : 0.25);
}

// ---- the bike's jump: take-off, the air, the landing (the engine's flare in the air is in engineSound) ----
// take-off: the forks spring up (a soft low thump, a scuff of tyre), then wind past the helmet for as long as the jump
// lasts (airTime, seconds), rising and falling with the speed through the air
export function jumpSound(airTime, speed) {
  if (!ctx || ctx.state !== 'running') return;
  const t = now(), v = Math.min(1, Math.abs(speed) / 20);
  tone(95, t, 0.12, 0.05, 'sine', 0.6);                  // the forks unloading
  hiss(t, 0.07, 0.03, 700, 0.9);                         // the tyre leaving the road
  const dur = Math.max(0.35, airTime);
  hiss(t + 0.03, dur * 0.65, 0.035 + v * 0.05, 450, 0.5, 2.4);               // wind building...
  hiss(t + 0.03 + dur * 0.35, dur * 0.7, 0.03 + v * 0.045, 1080, 0.5, 0.45); // ...and falling away (they overlap)
}
// landing: strength 0..1. A dull tyre thud, the suspension bottoming out (a clunk), and for a hard landing a short rattle
// of the bike's loose bits (the number plate, the mirror stems)
export function landSound(strength) {
  if (!ctx || ctx.state !== 'running') return;
  const t = now(), s = Math.min(1, Math.max(0.15, strength));
  // the engine bogs for a moment as the tyre bites again (engineSound brings it back on the next frames)
  if (engine) { engine.out.gain.cancelScheduledValues(t); engine.out.gain.setValueAtTime(engine.out.gain.value * 0.45, t); }
  tone(120, t, 0.25, 0.14 + s * 0.14, 'sine', 0.45);      // the thud, through the tyres
  hiss(t, 0.12, 0.07 + s * 0.08, 320, 0.7);               // rubber slapping the road
  tone(170, t + 0.02, 0.07, 0.025 + s * 0.035, 'triangle', 0.8);   // the forks bottoming out
  hiss(t + 0.015, 0.05, 0.015 + s * 0.02, 1500, 3);       // a metal clack
  if (s > 0.45) for (let i = 0; i < 3; i++) hiss(t + 0.06 + i * 0.045 + Math.random() * 0.015, 0.03, 0.01 * s, 3200 + Math.random() * 900, 6);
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
// one soft button click for the whole game (the phone, the light buttons, the menus): a tiny burst of noise as the button
// goes down, and a quieter, brighter one as it comes back up
let clickBuf = null;
export function clickSound(ctx, out, at) {
  if (!clickBuf || clickBuf.sampleRate !== ctx.sampleRate) {
    clickBuf = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.02), ctx.sampleRate);
    const d = clickBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) {
      const s = i / ctx.sampleRate;
      d[i] = (Math.random() * 2 - 1) * Math.min(1, s / 0.0003) * Math.exp(-s / 0.0022);
    }
  }
  for (const [wait, vol, freq] of [[0, 0.3, 2300], [0.075, 0.16, 3100]]) {
    const src = ctx.createBufferSource(), band = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = clickBuf;
    band.type = 'bandpass'; band.frequency.value = freq; band.Q.value = 1.1;
    lp.type = 'lowpass'; lp.frequency.value = 5500;
    g.gain.value = vol;
    src.connect(band).connect(lp).connect(g).connect(out);
    src.start(at + wait);
    src.onended = () => g.disconnect();
  }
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
// the dog on the back seat barks when the bike jumps ("woof!", now and then "woof-woof!"), in place of the rider's
// "woo-hoo" (the owner did not like it). Made in code, sample by sample, like a voice (after Klatt's formant synthesiser),
// shaped like a big dog's bark: a short, rough burst about 0.2 s long that leaps up in pitch and drops;
//   - puffs of air from the voice box (a Rosenberg pulse) around 250 to 480 Hz, with big random wobble in timing and
//     loudness and every other puff weaker (period doubling): the roughness that makes it a bark, not a note
//   - a blast of breath at the start, and breath all through
//   - a big dog's open mouth: wide, low resonances (about 670, 1320 and 2520 Hz at the top of the bark)
//   - the room echo the voices use
const BARK = [   // t (s), pitch (Hz), F1, F2, F3, voice, breath
  [0.000, 290, 430, 980, 2300, 0.00, 0.55],    // the "w": a burst of breath
  [0.014, 400, 600, 1220, 2450, 1.00, 0.30],
  [0.050, 470, 670, 1320, 2520, 1.00, 0.22],   // the top
  [0.105, 390, 610, 1180, 2420, 0.85, 0.20],
  [0.165, 270, 500, 1020, 2330, 0.25, 0.16],   // the "f": it drops and runs out of breath
  [0.205, 230, 460, 960, 2300, 0.00, 0.00],
];
export function barkSamples(sr, seed = 1, twice = false) {
  const one = 0.21, gap = 0.27, n = Math.floor(sr * ((twice ? gap : 0) + one + 0.02)), out = new Float32Array(n);
  let s = (seed * 9301 + 49297) % 233280 || 1;
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const gauss = () => (rand() + rand() + rand() + rand() - 2) * 0.87;
  const smooth = (u) => u * u * (3 - 2 * u);
  const at = (t) => {
    let i = 0;
    while (i < BARK.length - 2 && BARK[i + 1][0] <= t) i++;
    const a = BARK[i], b = BARK[i + 1], u = smooth(Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))));
    return a.map((v, k) => v + (b[k] - v) * u);
  };
  const F = [0, 0, 0, 3400, 4200], B = [150, 190, 260, 320, 380];
  const ry1 = new Float32Array(5), ry2 = new Float32Array(5), A = new Float32Array(5), Bc = new Float32Array(5), C = new Float32Array(5);
  const coef = () => {
    for (let k = 0; k < 5; k++) {
      const r = Math.exp(-Math.PI * B[k] / sr);
      C[k] = -r * r; Bc[k] = 2 * r * Math.cos(2 * Math.PI * Math.min(F[k], sr * 0.45) / sr); A[k] = 1 - Bc[k] - C[k];
    }
  };
  // each bark: when it starts, its pitch, how long it lasts (the second is a little lower and shorter, as a dog's is)
  const barks = twice ? [[0, 1 + gauss() * 0.04, 1], [gap, 0.93 + gauss() * 0.04, 0.85]] : [[0, 1 + gauss() * 0.05, 1]];
  let phase = 0, jit = 1, shim = 1, odd = false, prevFlow = 0, hp = 0, hpPrev = 0, key = at(0);
  for (let i = 0; i < n; i++) {
    const T = i / sr, cur = T >= barks[barks.length - 1][0] ? barks[barks.length - 1] : barks[0], t = (T - cur[0]) / cur[2];
    if (t > BARK[BARK.length - 1][0]) { out[i] = 0; continue; }
    if ((i & 15) === 0) { key = at(t); F[0] = key[2]; F[1] = key[3]; F[2] = key[4]; coef(); }
    const f0 = key[1] * cur[1] * jit;
    phase += f0 / sr;
    if (phase >= 1) { phase -= 1; jit = 1 + gauss() * 0.045; shim = 1 + gauss() * 0.25; odd = !odd; }
    const flow = phase < 0.35 ? 0.5 * (1 - Math.cos(Math.PI * phase / 0.35)) : phase < 0.43 ? Math.cos(0.5 * Math.PI * (phase - 0.35) / 0.08) : 0;
    const dflow = (flow - prevFlow) * sr / (f0 * 6);
    prevFlow = flow;
    let x = key[5] * shim * (odd ? 0.55 : 1) * dflow + (rand() * 2 - 1) * (key[6] + 0.14 * key[5] * flow);
    for (let k = 0; k < 5; k++) { const y = A[k] * x + Bc[k] * ry1[k] + C[k] * ry2[k]; ry2[k] = ry1[k]; ry1[k] = y; x = y; }
    hp = 0.99 * (hp + x - hpPrev); hpPrev = x;   // no rumble below about 70 Hz
    out[i] = hp;
  }
  // the same loudness every time: the loudest 30 ms brought to one level, soft edges
  const w = Math.floor(sr * 0.03);
  let best = 0, sum = 0;
  for (let i = 0; i < n; i++) { sum += out[i] * out[i]; if (i >= w) sum -= out[i - w] * out[i - w]; if (i >= w) best = Math.max(best, sum / w); }
  const g = 0.25 / Math.sqrt(best || 1);
  for (let i = 0; i < n; i++) out[i] *= g * Math.min(1, i / (sr * 0.004), (n - i) / (sr * 0.02));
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
export function bark() {
  if (!ctx || ctx.state !== 'running') return;
  // six takes, made the first time the bike jumps (a few milliseconds): four single barks and two doubles
  if (!takes.has('bark')) takes.set('bark', [1, 2, 3, 4, 5, 6].map((k) => {
    const data = barkSamples(ctx.sampleRate, k * 11, k > 4), b = ctx.createBuffer(1, data.length, ctx.sampleRate);
    b.copyToChannel(data, 0);
    return b;
  }));
  const list = takes.get('bark'), src = ctx.createBufferSource(), g = ctx.createGain();
  src.buffer = list[Math.floor(Math.random() * list.length)];
  src.playbackRate.value = 0.95 + Math.random() * 0.1;   // never quite the same twice
  g.gain.value = 0.15 * LOUD;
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
      clickSound(ctx, master, t);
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
    // choosing a character (charselect.js): the cards slide in and out, a soft tick from card to card (n: which card), and each rider's own sound
    case 'cards':
      hiss(t, 0.26, 0.07, 700, 1.1, 3.2); tone(587, t + 0.06, 0.3, 0.035, 'triangle'); tone(880, t + 0.13, 0.4, 0.035, 'triangle');
      break;
    case 'cardsaway':
      hiss(t, 0.18, 0.05, 2000, 1.1, 0.35); tone(587, t + 0.02, 0.18, 0.025, 'triangle', 0.8);
      break;
    case 'card':
      tone([1175, 1319, 1568, 1760][n] ?? 1175, t, 0.06, 0.03); hiss(t, 0.015, 0.015, 3600, 2);
      break;
    case 'hiker':    // the Tourist: a camera, its shutter opening and closing, then a small happy note
      hiss(t, 0.03, 0.12, 3800, 1.6); tone(1900, t, 0.02, 0.04, 'square'); hiss(t + 0.075, 0.045, 0.1, 2400, 1.4); tone(1300, t + 0.075, 0.025, 0.035, 'square');
      bell(1568, t + 0.2, 0.5, 0.065);
      break;
    case 'avatar':   // Minn: a warm chord, plucked from low to high
      [392, 494, 587, 784].forEach((f, i) => { tone(f, t + i * 0.055, 0.7 - i * 0.06, 0.09, 'triangle'); tone(f * 2, t + i * 0.055, 0.25, 0.014); });
      break;
    case 'cyborg':   // the Cyborg: a servo winding up and two clean electronic blips
      tone(140, t, 0.3, 0.05, 'sawtooth', 3.4); hiss(t, 0.24, 0.025, 900, 4, 4);
      tone(988, t + 0.24, 0.07, 0.035, 'square'); tone(1480, t + 0.33, 0.13, 0.035, 'square');
      break;
    case 'santa':    // Santa: sleigh bells, two shakes, bright and many at once
      for (const [s, k] of [[0, 1], [0.17, 0.7], [0.34, 1]]) for (let i = 0; i < 6; i++) tone(3300 + i * 610 + Math.random() * 260, t + s + Math.random() * 0.035, 0.16 + Math.random() * 0.1, 0.018 * k);
      bell(1047, t + 0.36, 0.7, 0.04);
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
