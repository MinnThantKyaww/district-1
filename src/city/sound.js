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
