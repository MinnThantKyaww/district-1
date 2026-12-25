// Recorded sounds while you play (public/sounds, all CC0, see CREDITS.txt there): footsteps on stone and on grass, the dog's
// bark, and a quiet bed of nature that follows you: wind in the trees and (by day) birdsong near green, the river near the water, crickets and frogs
// after dark. The clips load once, when you first play; until then (or if one fails) sound.js uses its made-in-code sounds.
import { soundBus, bark as madeBark } from './sound.js';

const BEDS = ['river', 'trees', 'birds', 'night'], clips = {}, beds = {};
let asked = false;
const load = (ctx, name, ext) => fetch(`/sounds/${name}.${ext}`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
  .then((b) => ctx.decodeAudioData(b)).then((b) => { clips[name] = b; }).catch(() => {});
// lay the last seconds of a clip over its first ones, so it can go round without a gap or a jump
function looped(ctx, src, mix = 3) {
  const sr = src.sampleRate, skip = Math.floor(sr * 0.1), m = Math.floor(sr * mix), n = src.length - 2 * skip - m, out = ctx.createBuffer(src.numberOfChannels, n, sr);
  for (let c = 0; c < src.numberOfChannels; c++) {
    const a = src.getChannelData(c), o = out.getChannelData(c);
    for (let i = 0; i < n; i++) { const k = i < m ? i / m : 1; o[i] = i < m ? a[skip + i] * Math.sqrt(k) + a[skip + n + i] * Math.sqrt(1 - k) : a[skip + i]; }
  }
  return out;
}
function ready() {
  const bus = soundBus();
  if (!bus) return null;
  if (!asked) {
    asked = true;
    for (const k of ['stone', 'sand']) for (const f of ['l', 'r']) for (const i of [1, 2, 3]) load(bus.ctx, `${k}${f}${i}`, 'wav');
    for (const i of [1, 2, 3, 4]) load(bus.ctx, `bark${i}`, 'wav');
    for (const k of BEDS) load(bus.ctx, k, 'm4a');
    for (const i of [1, 2]) load(bus.ctx, `karaoke${i}`, 'm4a');
  }
  return bus;
}
function play(bus, name, vol, rate = 1, delay = 0) {
  const b = clips[name];
  if (!b) return false;
  const s = bus.ctx.createBufferSource(), g = bus.ctx.createGain();
  s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol;
  s.connect(g).connect(bus.master); s.start(bus.ctx.currentTime + delay);
  counts[name.replace(/[lr]?\d$/, '')] = (counts[name.replace(/[lr]?\d$/, '')] ?? 0) + 1;
  return true;
}
const counts = {};
let last = 0;
// one step: which foot (0, 1), on grass or on something hard, how hard (0..1)
export function footstep(foot, grass, force) {
  const bus = ready();
  if (!bus) return;
  let i; do { i = 1 + Math.floor(Math.random() * 3); } while (i === last); last = i;                       // never the same clip twice running
  play(bus, `${grass ? 'sand' : 'stone'}${foot ? 'r' : 'l'}${i}`, (grass ? 0.3 : 0.24) * (0.6 + 0.6 * force), 0.93 + Math.random() * 0.14);
}
let lastBark = -9, take = 0;
// the dog: one bark, now and then two. False when it has only just barked
export function dogBark() {
  const bus = ready();
  if (!bus || bus.ctx.currentTime - lastBark < 1.4) return false;
  lastBark = bus.ctx.currentTime;
  take = 1 + ((take + Math.floor(Math.random() * 3)) % 4);
  const rate = 0.9 + Math.random() * 0.08;
  if (!play(bus, `bark${take}`, 0.5, rate)) madeBark();
  else if (Math.random() < 0.35) play(bus, `bark${1 + (take % 4)}`, 0.42, rate * 0.98, 0.36);
  return true;
}
// The friends singing on the wharf (karaoke.js): a sung phrase of about four seconds, a rest, then the other phrase, for as long as you are near.
// near: 0 (out of hearing) to 1 (beside the mat). It follows your distance while it sounds, so it swells as you come and fades as you leave.
let song = null, singNext = 0, phrase = 0;
export function karaokeSong(near) {
  if (!near && !song) return;
  const bus = near ? ready() : soundBus();
  if (!bus) return;
  const now = bus.ctx.currentTime;
  if (!song) { song = bus.ctx.createGain(); song.gain.value = 0; song.connect(bus.master); }
  song.gain.setTargetAtTime(near * near * 0.5, now, 0.25);
  if (!near) { if (singNext > now + 1) singNext = now + 1; return; }   // walked away and back: it starts again soon
  if (now < singNext || near < 0.25 || !clips.karaoke1) return;   // no phrase is begun where you could hardly hear it
  const b = clips[phrase % 2 ? 'karaoke2' : 'karaoke1'] ?? clips.karaoke1, s = bus.ctx.createBufferSource();
  s.buffer = b; s.connect(song); s.start();
  phrase++; counts.karaoke = (counts.karaoke ?? 0) + 1; singNext = now + b.duration + 2.5 + Math.random() * 2;
}
// how loud each bed should be here, 0..1 each; null when you are not playing
export function nature(at) {
  const bus = at ? ready() : beds.river || beds.trees || beds.birds || beds.night ? soundBus() : null;
  if (!bus) return;
  const want = at ? { river: at.water * 0.2, trees: at.green * 0.24 * (1 - 0.45 * at.night) + 0.03, birds: (1 - at.night) * (0.03 + 0.17 * at.green), night: at.night * (0.05 + 0.13 * Math.max(at.green, at.water)) } : { river: 0, trees: 0, birds: 0, night: 0 };
  for (const k of BEDS) {
    if (!beds[k]) {
      if (!clips[k] || want[k] < 0.005) continue;
      const s = bus.ctx.createBufferSource(), g = bus.ctx.createGain();
      s.buffer = looped(bus.ctx, clips[k]); s.loop = true; g.gain.value = 0;
      s.connect(g).connect(bus.master); s.start();
      beds[k] = g;
    }
    beds[k].gain.setTargetAtTime(want[k], bus.ctx.currentTime, at ? 1.2 : 0.3);
  }
}
export const soundscapeState = () => ({ clips: Object.keys(clips).length, counts: { ...counts }, song: song ? +song.gain.value.toFixed(3) : 0, beds: Object.fromEntries(Object.entries(beds).map(([k, g]) => [k, +g.gain.value.toFixed(3)])) });   // for tests
