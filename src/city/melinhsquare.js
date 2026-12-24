// The two buildings on the south-west of Công trường Mê Linh, rebuilt from a drone photo of the square and the owner's street photo of
// Melinh Point (Art Deco: red-brown granite, pale arched portals, a clock, a curved glass bay and an arched crown).
// The Renaissance Riverside beside it is in renaissance.js.
import * as THREE from 'three';
import { coatedGlass } from './materials.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { box, cyl, ball, merge, mesh, paint, canvasTexture, batch, instances, rng } from './kit.js';
import { shrub, leafMaterial } from './plants.js';
import { glowAtNight, lightWindows } from './paint.js';

export const clean = (p) => { const f = p.index ? p.toNonIndexed() : p; f.deleteAttribute('uv'); return f; };
export const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, ...o });

// an arched opening: a rectangle w wide up to the spring line, then a half circle; `rim` > 0 gives just the frame round it
function arch(w, h, depth, color, u, y, out, rim = 0) {
  const path = (p, ww, hh) => { const r = ww / 2; p.moveTo(-r, 0); p.lineTo(r, 0); p.lineTo(r, hh - r); p.absarc(0, hh - r, r, 0, Math.PI, false); p.lineTo(-r, 0); return p; };
  const shape = path(new THREE.Shape(), w + rim * 2, h + rim);
  if (rim) shape.holes.push(path(new THREE.Path(), w, h));
  return paint(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 14 }).translate(u, y, out), color);
}

// build one face in its own space (u along the wall, y up, out from the middle), then turn it to side k of the building
export function onFaces(lists, w, d, fill) {
  for (let k = 0; k < 4; k++) {
    const part = lists.map(() => []), wide = k % 2 ? d : w, half = (k % 2 ? w : d) / 2;
    fill(part, wide, half, k);
    part.forEach((list, i) => { for (const g of list) lists[i].push(g.rotateY(k * Math.PI / 2)); });
  }
}

export function sign(text, w, h, ink, x, y, z) {
  const map = canvasTexture(1024, Math.round(1024 * h / w), (c, cw, ch) => {
    c.clearRect(0, 0, cw, ch);
    c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle';
    let size = ch * 0.8; c.font = `600 ${size}px Georgia, serif`;
    size = Math.min(size, size * cw * 0.94 / c.measureText(text).width); c.font = `600 ${size}px Georgia, serif`;
    c.fillText(text, cw / 2, ch / 2);
  });
  const mat = glowAtNight(new THREE.MeshStandardMaterial({ map, transparent: true, alphaTest: 0.35, roughness: 0.4 }), 0xffe2a8, 1.6);
  mat.emissiveMap = map;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(x, y, z);
  return m;
}

function board(w, h, u, y, z, draw, glow = 1.0) {
  const map = canvasTexture(1024, Math.round(1024 * h / w), draw);
  const mat = glowAtNight(new THREE.MeshStandardMaterial({ map, transparent: true, alphaTest: 0.35, roughness: 0.45 }), 0xfff0d0, glow);
  mat.emissiveMap = map;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(u, y, z);
  return m;
}
const words = (c, text, x, y, size, ink, font = 'Arial, sans-serif', weight = 700) => { c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${weight} ${size}px ${font}`; c.fillText(text, x, y); };

// The front on the square, from the Street View picture: a tall middle arch with a fan window and the gold clock over the name plate,
// two lower arches filled with terracotta panels, shop signs under them, tall slit windows between, and planters on the pavement.
// the shops behind the ground-floor glass, painted: a counter with people-high shelves of goods, hanging lamps, a tiled floor. Twelve rooms
// in one picture (4 x 3); shopPane() picks one. Own design.
export const shopPane = (w, h, u, y, z, k) => { const g = new THREE.PlaneGeometry(w, h).translate(u, y, z), uv = g.attributes.uv, n = Math.abs(Math.round(k)) % 12; for (let i = 0; i < 4; i++) uv.setXY(i, (uv.getX(i) * 0.98 + 0.01 + (n % 4)) / 4, (uv.getY(i) * 0.98 + 0.01 + 2 - Math.floor(n / 4)) / 3); return g; };
let shopMat = null;
export function shopMaterial() {
  if (shopMat) return shopMat;
  const map = canvasTexture(2048, 1536, (c) => {
    const r = rng(733);
    for (let n = 0; n < 4; n++) {
      const s = n % 2, X = n * 512, wall = c.createLinearGradient(0, 0, 0, 512); wall.addColorStop(0, ['#6b5a48', '#5a4030', '#3f5a4c', '#5b4a5c'][n]); wall.addColorStop(0.75, ['#cbb083', '#b98a58', '#a9bf9a', '#d3b3ab'][n]); c.fillStyle = wall; c.fillRect(X, 0, 512, 512);
      c.fillStyle = '#6a513c'; c.beginPath(); c.moveTo(X, 512); c.lineTo(X + 70, 420); c.lineTo(X + 442, 420); c.lineTo(X + 512, 512); c.fill();
      c.strokeStyle = 'rgba(40,26,16,0.5)'; c.lineWidth = 2; for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(X + 70 + i * 46.5, 420); c.lineTo(X + i * 64, 512); c.stroke(); }
      if (n === 3) { for (const y of [150, 262]) { c.fillStyle = '#2b2226'; c.fillRect(X + 84, y, 344, 5); for (let x = X + 92; x < X + 412; x += 21 + r() * 5) { const h = 66 + r() * 26; c.fillStyle = r.pick(['#efe6d8', '#b5483f', '#33506b', '#d9a441', '#6d8a72', '#d58f9c', '#2f2f36']); c.beginPath(); c.moveTo(x + 3, y + 8); c.lineTo(x + 13, y + 8); c.lineTo(x + 18, y + h); c.lineTo(x - 2, y + h); c.fill(); } } }
      else if (n === 2) { for (let k = 0; k < 3; k++) { const y = 190 + k * 66; c.fillStyle = '#3a4a34'; c.fillRect(X + 84, y + 36, 344, 6); for (let x = X + 98; x < X + 412; x += 27) { c.fillStyle = r.pick(['#a9603f', '#e9e0cf', '#5f7f86']); c.fillRect(x, y + 16, 17, 20); c.fillStyle = r.pick(['#4f8a3c', '#77a548', '#3d6f3a']); c.beginPath(); c.arc(x + 8, y + 6, 12 + r() * 4, 0, 7); c.fill(); c.fillStyle = r.pick(['#ef7a62', '#f6d25c', '#ffffff', '#e06a9a']); for (let q = 0; q < 5; q++) { c.beginPath(); c.arc(x + r() * 18, y - 4 + r() * 16, 3.2, 0, 7); c.fill(); } } } }
      else for (let k = 0; k < 4; k++) { const y = 150 + k * 52; c.fillStyle = '#3a271a'; c.fillRect(X + 84, y + 38, 344, 6); for (let x = X + 90; x < X + 418;) { const w = 9 + r() * 15, h = 14 + r() * 22; c.fillStyle = r.pick(s ? ['#7c3b2c', '#c9a15a', '#e7dcc2', '#46604a', '#3c4e63'] : ['#ece3cf', '#8aa0a5', '#b0704a', '#5f7355', '#d6bd84']); c.fillRect(x, y + 38 - h, w, h); x += w + 3 + r() * 5; } }
      c.fillStyle = s ? '#4b2f20' : '#e9e0cf'; c.fillRect(X + 120, 366, 260, 74); c.fillStyle = s ? '#c8a873' : '#8d6a48'; c.fillRect(X + 112, 358, 276, 11);
      for (const x of [150, 256, 362]) { c.strokeStyle = '#1d1712'; c.lineWidth = 2; c.beginPath(); c.moveTo(X + x, 0); c.lineTo(X + x, 70); c.stroke(); const l = c.createRadialGradient(X + x, 86, 4, X + x, 86, 74); l.addColorStop(0, 'rgba(255,232,180,0.95)'); l.addColorStop(1, 'rgba(255,214,140,0)'); c.fillStyle = l; c.fillRect(X + x - 74, 10, 148, 150); c.fillStyle = '#fff0cc'; c.beginPath(); c.arc(X + x, 84, 13, 0, 7); c.fill(); }
      c.fillStyle = '#241a14'; c.beginPath(); c.arc(X + 300, 306, 14, 0, 7); c.fill(); c.fillStyle = s ? '#ddd3bf' : '#37495a'; c.fillRect(X + 282, 320, 36, 42);   // someone behind the counter
    }
    // the other eight rooms: bakery, restaurant, flower shop, bookshop, lamp shop, gallery, barber, tea room
    const R = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); }, O = (col, x, y, a, b = a) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.fill(); };
    const glow = (x, y, q, k = 0.9) => { const l = c.createRadialGradient(x, y, 3, x, y, q); l.addColorStop(0, `rgba(255,234,186,${k})`); l.addColorStop(1, 'rgba(255,214,140,0)'); c.fillStyle = l; c.fillRect(x - q, y - q, q * 2, q * 2); };
    const guest = (x, y, col, k = 1) => { O('#2a1c14', x, y, 13 * k, 15 * k); O('#c99a78', x, y + 5 * k, 9 * k, 10 * k); R(col, x - 19 * k, y + 17 * k, 38 * k, 50 * k); O(col, x, y + 19 * k, 19 * k, 9 * k); };
    const WALLS = [['#7a4a2c', '#e6c08a'], ['#3b2a2c', '#a5705a'], ['#4c6a5a', '#cfe0c4'], ['#4a3526', '#b88d5e'], ['#2e3440', '#8e8a86'], ['#cfcac0', '#f1ece2'], ['#2f4b57', '#b9c7c4'], ['#5b3a24', '#d2a672']];
    for (let n = 0; n < 8; n++) {
      c.save(); c.translate((n % 4) * 512, 512 + Math.floor(n / 4) * 512); c.beginPath(); c.rect(0, 0, 512, 512); c.clip();
      const side = c.createLinearGradient(0, 0, 0, 512); side.addColorStop(0, WALLS[n][0]); side.addColorStop(1, WALLS[n][1]); c.fillStyle = side; c.fillRect(0, 0, 512, 512);
      const back = c.createLinearGradient(0, 60, 0, 400); back.addColorStop(0, WALLS[n][1]); back.addColorStop(1, WALLS[n][0]); c.fillStyle = back; c.fillRect(84, 52, 344, 352);   // the back wall, smaller than the front: a room with depth
      c.fillStyle = 'rgba(20,12,8,0.42)'; c.beginPath(); c.moveTo(0, 0); c.lineTo(512, 0); c.lineTo(428, 52); c.lineTo(84, 52); c.fill();
      c.fillStyle = ['#a87b50', '#5a3a28', '#b9b3a2', '#7c5635', '#6b6763', '#bda98c', '#d8d6cf', '#8a5c36'][n]; c.beginPath(); c.moveTo(0, 512); c.lineTo(84, 404); c.lineTo(428, 404); c.lineTo(512, 512); c.fill();
      c.strokeStyle = 'rgba(30,18,10,0.35)'; c.lineWidth = 2; for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(84 + i * 43, 404); c.lineTo(i * 64, 512); c.stroke(); } for (const y of [424, 452, 486]) { c.beginPath(); c.moveTo(0, y); c.lineTo(512, y); c.stroke(); }
      if (n === 0) { for (const y of [150, 210, 270]) { R('#5a351e', 104, y, 304, 7); for (let x = 116; x < 396; x += 25) O(r.pick(['#d99a4e', '#b9702f', '#e8bd76', '#8f4f22']), x, y - 9, 12, 9); } R('#f2e4c8', 70, 330, 372, 92); R('#8c5a34', 62, 322, 388, 12); for (let x = 88; x < 430; x += 32) { O(r.pick(['#f6e6d2', '#d98a9a', '#7a4326', '#f0c257']), x, 366, 12, 10); R('#fff', x - 13, 376, 26, 3); } guest(300, 254, '#f0ece2'); }
      if (n === 1) { for (const x of [130, 220, 310]) { R('#e2c27a', x, 110, 62, 74); R('#6d8f86', x + 5, 115, 52, 64); O('#e0a35c', x + 31, 146, 16, 12); } for (const [x, y, k] of [[150, 300, 0.9], [350, 296, 0.9], [256, 344, 1.15]]) { guest(x - 48 * k, y - 28 * k, r.pick(['#b8473c', '#e9e2d2', '#41617a']), k); guest(x + 48 * k, y - 28 * k, r.pick(['#547a58', '#d9a65a', '#33323a']), k); R('#f4ead8', x - 54 * k, y + 26 * k, 108 * k, 34 * k); O('#fffaf0', x, y + 27 * k, 54 * k, 10 * k); O('#d65c3a', x - 14 * k, y + 24 * k, 9 * k, 4 * k); glow(x, y + 10, 50, 0.4); } }
      if (n === 2) for (let row = 0; row < 3; row++) { const y = 236 + row * 78, k = 1 + row * 0.22; R('#6a4a30', 70 - row * 26, y + 34 * k, 372 + row * 52, 9); for (let x = 96 - row * 22; x < 430 + row * 22; x += 44 * k) { R(r.pick(['#8c9aa0', '#d8d0bf', '#a86a48']), x - 12 * k, y + 8 * k, 24 * k, 27 * k); for (let j = 0; j < 9; j++) O(j < 3 ? '#4d8a3a' : r.pick(['#e2557a', '#f6c945', '#ffffff', '#e8803e', '#a56bd0']), x + (r() - 0.5) * 34 * k, y - r() * 26 * k, 7 * k); } }
      if (n === 3) { for (let y = 78; y < 390; y += 52) { R('#3a2415', 92, y + 42, 328, 7); for (let x = 96; x < 412;) { const w = 6 + r() * 9, h = 27 + r() * 13; R(r.pick(['#a33b2e', '#2e5876', '#d8b25a', '#e9dfc8', '#3e6a4c', '#6a3e62', '#c8743a']), x, y + 42 - h, w, h); x += w + 1; } } for (const x of [84, 214, 344]) R('#4a2e1a', x, 70, 9, 330); R('#5e3c22', 150, 396, 212, 60); for (let x = 164; x < 340; x += 40) for (let j = 0; j < 3; j++) R(r.pick(['#d95c46', '#e8dcc0', '#3f7e93', '#e6b548']), x + r() * 4, 388 - j * 8, 32, 7); }
      if (n === 4) for (let k = 0; k < 16; k++) { const x = 60 + (k % 6) * 78 + (k > 5 ? 34 : 0) + r() * 14, y = 90 + Math.floor(k / 6) * 84 + r() * 34, q = 17 + r() * 13; R('#16181d', x - 1, 0, 2, y); glow(x, y, q * 3.2, 0.55); if (k % 3 === 0) O(r.pick(['#ffdf9c', '#ff9f6a', '#ffe9c4']), x, y, q, q * 1.15); else if (k % 3 === 1) { c.fillStyle = r.pick(['#ffcf80', '#ffe3ae', '#f79a72']); c.beginPath(); c.moveTo(x - q * 0.5, y - q); c.lineTo(x + q * 0.5, y - q); c.lineTo(x + q * 1.1, y + q * 0.7); c.lineTo(x - q * 1.1, y + q * 0.7); c.fill(); } else R('#ffe2a4', x - q * 0.6, y - q, q * 1.2, q * 2); }
      if (n === 5) { [[104, 120, 96, 124], [222, 104, 74, 96], [316, 126, 92, 116], [226, 222, 70, 64]].forEach(([x, y, w, h], i) => { R('#2c2622', x - 5, y - 5, w + 10, h + 10); R(['#d9824a', '#33617a', '#e9d9b0', '#7c9a5c'][i], x, y, w, h); O(['#f3d27c', '#e8ecea', '#b84a3c', '#f5e6c4'][i], x + w * 0.6, y + h * 0.35, w * 0.17); R(['#7b3a2a', '#1f3f52', '#5e7f72', '#3f5e36'][i], x, y + h * 0.62, w, h * 0.38); glow(x + w / 2, y - 6, 60, 0.4); }); R('#a9835c', 166, 392, 180, 13); for (const x of [178, 324]) R('#6a4a30', x, 404, 9, 40); guest(396, 300, '#2f3a48', 1.1); }
      if (n === 6) for (const x of [106, 218, 330]) { R('#e9e2d0', x - 4, 116, 84, 132); R('#a9c6cc', x + 2, 122, 72, 120); c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); c.moveTo(x + 8, 236); c.lineTo(x + 46, 124); c.lineTo(x + 62, 124); c.lineTo(x + 24, 236); c.fill(); R('#5a3a24', x - 6, 256, 88, 9); for (let j = 0; j < 4; j++) R(r.pick(['#c9743c', '#e8e2d4', '#3f6f7a']), x + 6 + j * 18, 240, 9, 16); O('#7c2a24', x + 38, 344, 32, 30); R('#8e3128', x + 8, 348, 60, 40); R('#c9ced0', x + 33, 388, 10, 46); O('#a9b0b2', x + 38, 436, 26, 7); }
      if (n === 7) { for (let y = 100; y < 260; y += 50) { R('#3a2114', 100, y + 36, 312, 6); for (let x = 112; x < 400; x += 28) { R(r.pick(['#b23a2c', '#d8ab4e', '#3d6b58', '#e9dcc0']), x, y + 12, 19, 24); R('#2a1c12', x + 3, y + 8, 13, 5); } } R('#6d4326', 76, 316, 360, 96); R('#a8703e', 68, 306, 376, 12); for (const x of [120, 190, 340, 400]) { O('#efe9dc', x, 298, 14, 9); R('#efe9dc', x - 4, 284, 8, 6); } guest(262, 238, '#7d2f3a'); for (const x of [130, 256, 382]) { O('#8a5a34', x, 440, 30, 9); R('#4a2e1a', x - 5, 444, 10, 44); } }
      for (const x of n === 4 ? [] : [150, 256, 362]) { R('#1d1712', x - 1, 0, 2, 58); glow(x, 74, 78); O(n % 2 ? '#ffe7b8' : '#fff0cc', x, 70, 12, 10); }
      c.fillStyle = 'rgba(210,232,244,0.10)'; c.beginPath(); c.moveTo(60, 0); c.lineTo(190, 0); c.lineTo(40, 512); c.lineTo(-90, 512); c.fill();
      c.restore();
    }
  }, { repeat: false });
  const m = glowAtNight(new THREE.MeshStandardMaterial({ map, roughness: 0.35 }), 0xffe2b8, 0.75); m.emissiveMap = map; return (shopMat = m);
}

const r0 = (w) => w / 2;
export const PIERS = [[-15.95, 2.1], [-6.75, 3.1], [6.75, 3.1], [15.95, 2.1]];   // [middle, width] of the piers along the front
// a flat plate with round corners
function plaque(w, h, d, color, u, y, z, q = 0.35) {
  const s = new THREE.Shape(), a = w / 2 - q, b = h / 2 - q;
  s.absarc(a, b, q, 0, Math.PI / 2); s.absarc(-a, b, q, Math.PI / 2, Math.PI); s.absarc(-a, -b, q, Math.PI, Math.PI * 1.5); s.absarc(a, -b, q, Math.PI * 1.5, Math.PI * 2);
  return paint(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 5 }).translate(u, y, z), color);
}
// one cream arch of the base: a terracotta panel with fine joints in the round part, a ledge under it, and stepped "fingers" where the ledge meets the legs
function portal(st, u, w, spring, out, surround) {
  const r = w / 2, y0 = 8.5, IVORY = 0xeee6d6;
  surround(u, w, spring + r - 0.6);
  st.push(arch(w, spring + r - y0, 0.2, 0xc0704e, u, y0, out), arch(w - 0.5, spring + r - y0 - 0.25, 0.28, 0xb96546, u, y0, out));
  for (let x = -r + 0.9; x < r - 0.7; x += 0.9) { const top = spring + Math.sqrt(r * r - x * x) - 0.35; st.push(box(0.035, top - y0, 0.03, 0x99502f, u + x, (y0 + top) / 2, out + 0.29)); }
  for (let y = y0 + 0.75; y < spring + r - 0.5; y += 0.75) { const half = y <= spring ? r - 0.3 : Math.sqrt(r * r - (y - spring) ** 2) - 0.3; st.push(box(half * 2, 0.035, 0.03, 0x99502f, u, y, out + 0.29)); }
  st.push(box(w + 2.2, 0.42, 1.3, IVORY, u, 8.3, out + 0.55), box(w + 1.8, 0.18, 1.15, 0xe0d3bd, u, 7.99, out + 0.5));
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) st.push(box(0.26, 1.5 - i * 0.42, 0.24, IVORY, u + s * (r + 0.24 + i * 0.36), 7.9 - (1.5 - i * 0.42) / 2, out + 1.0));
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) st.push(box(0.34, 2.1 - i * 0.6, 0.26 + i * 0.1, IVORY, u + s * (r + 1.05 - i * 0.36), (2.1 - i * 0.6) / 2 + 0.3, out + 1.0));
  for (const s of [-1, 1]) st.push(box(1.35, 0.62, 1.35, 0x5f3a30, u + s * (r + 0.68), 0.31, out + 0.6));
}

const PLANTERS = [-16.2, -10.8, -8.3, -1.25, 1.25, 8.3, 10.8, 16.2];   // black boxes standing in pairs, as in the photo
const DEEPIN = 4;   // the open arcade along the front: how far the ground-floor wall stands back
function frontage(st, gl, lamps, out, ag = gl, pics = []) {
  const IVORY = 0xeee6d6, WARM = 0xe0d3bd, TERRA = 0xc0643c, BRICK = 0x9d4c30, BROWN = 0x6e463d, MAUVE = 0x8d5f58, PINK = 0xb9a096, DARK = 0x241c1a, BLUE = 0x44708c, BAR = 0x2c3a45, GILT = 0xc9a457;
  // stepped ivory surrounds: three mouldings, each a little further out and narrower
  const surround = (u, w, h) => st.push(arch(w, h, 0.7, IVORY, u, 0.6, out, 1.3), arch(w + 0.5, h + 0.25, 0.95, WARM, u, 0.6, out, 0.3), arch(w + 1.7, h + 0.85, 0.9, IVORY, u, 0.6, out, 0.28), arch(w, h, 1.1, IVORY, u, 0.6, out, 0.14));

  // the glass wall behind the middle arch
  gl.push(box(13.6, 9.0, 0.14, BLUE, 0, 15.9, out + 0.02));
  for (let u = -6.8; u <= 6.81; u += 1.36) st.push(box(0.09, 9.0, 0.08, BAR, u, 15.9, out + 0.1));
  for (let y = 13; y <= 20; y += 1.45) st.push(box(13.6, 0.09, 0.08, BAR, 0, y, out + 0.1));

  // the middle arch: fan window above, the deep entrance below
  surround(0, 10.4, 18.6);
  ag.push(arch(10.4, 7.6, 0.22, BLUE, 0, 11.6, out + 0.04));
  const cy = 14.0;
  for (let k = 0; k <= 12; k++) { const a = k * Math.PI / 12; st.push(box(2.0, 0.09, 0.1, BAR, Math.cos(a) * 4.15, cy + Math.sin(a) * 4.15, out + 0.3, 0, 0, a)); }
  for (const r of [3.15, 4.2]) st.push(paint(new THREE.TorusGeometry(r, 0.055, 4, 48, Math.PI).translate(0, cy, out + 0.3), BAR));
  for (let u = -4.33; u <= 4.34; u += 1.24) st.push(box(0.09, cy - 11.6, 0.1, BAR, u, (cy + 11.6) / 2, out + 0.3));
  st.push(box(10.4, 0.09, 0.1, BAR, 0, 12.8, out + 0.3));

  // the deep entrance under the name plate: an ivory lintel, a dark glazed canopy, the screen on a rust granite wall, stairs up on both sides of it
  const back = out - DEEPIN;
  st.push(box(11.4, 0.55, 1.5, IVORY, 0, 9.2, out + 0.6), box(10.8, 0.22, 1.2, WARM, 0, 8.82, out + 0.5));
  st.push(box(10.4, 8.6, 0.1, DARK, 0, 4.3, back + 0.06), box(10.4, 1.5, 2.0, 0x1b1c20, 0, 6.9, back + 1.4), box(10.4, 0.12, 2.1, 0x6d6f70, 0, 7.7, back + 1.4), box(10.4, 0.1, 2.1, 0x6d6f70, 0, 6.12, back + 1.4));
  for (let u = -4.4; u <= 4.41; u += 1.76) st.push(box(0.07, 1.5, 0.06, 0x55585c, u, 6.9, back + 2.42));
  st.push(box(4.6, 1.75, 1.1, 0x7a4634, 0, 0.88, back + 0.6), box(4.8, 0.12, 1.3, 0x9a6550, 0, 1.8, back + 0.6), box(4.3, 3.1, 0.3, 0x101316, 0, 3.75, back + 0.25));
  for (const u of [-1.5, 0, 1.5]) st.push(box(0.03, 1.6, 0.02, 0x5a3022, u, 0.9, back + 1.16));
  for (const u of [-3.8, 3.8]) {
    for (let i = 0; i < 6; i++) st.push(box(2.7, 0.17, 2.4 - i * 0.36, 0xa39a8e, u, 0.12 + i * 0.17, back + (2.4 - i * 0.36) / 2 + 0.1));
    st.push(box(0.06, 0.9, 0.06, GILT, u - 1.25, 1.3, back + 0.7), box(0.06, 0.9, 0.06, GILT, u + 1.25, 0.9, back + 2.2), box(0.1, 3.9, 0.12, 0x3a3d40, u, 3.1, back + 0.2));
  }
  pics.push(shopPane(2.4, 3.9, -3.8, 3.1, back + 0.14, 1), shopPane(2.4, 3.9, 3.8, 3.1, back + 0.14, 0));
  for (const z of [back + 2.9, back + 3.6]) lamps.push(box(9, 0.06, 0.12, 0xffd9a0, 0, 8.55, z));

  // the two side arches: smooth terracotta panels over an open bay, the shop sign hanging in a black frame
  for (const s of [-1, 1]) {
    const u = s * 11.6, w = 6.6;
    portal(st, u, w, 9.8, out, surround);
    st.push(box(w, 0.9, 0.5, TERRA, u, 7.5, out + 0.1), plaque(5.3, 2.05, 0.22, 0x17181a, u, 5.75, out + 0.12), plaque(4.85, 1.65, 0.24, GILT, u, 5.75, out + 0.13));
    for (const du of [-1.9, 1.9]) st.push(box(0.09, 0.6, 0.09, 0x17181a, u + du, 6.95, out + 0.2));
    st.push(box(w, 8.6, 0.1, 0x33251f, u, 4.3, back + 0.05), box(0.12, 5, 0.14, 0x3a3d40, u, 2.8, back + 0.2));
    pics.push(shopPane(w - 0.6, 4.9, u, 2.75, back + 0.14, s > 0 ? 1 : 0));
    lamps.push(box(w - 1.4, 0.06, 0.12, 0xffd9a0, u, 8.55, back + 2.6));
    for (const side of [-1, 1]) lamps.push(box(0.1, 1.1, 0.12, 0xffe2b0, u + side * (r0(w) + 0.65), 4.6, out + 1.02));   // slim wall lights on the legs
  }
  // brown granite piers carry the front across the arcade, wider at the foot
  for (const [u, w] of PIERS) st.push(box(w, 8.6, DEEPIN, 0x7a4634, u, 4.3, out - DEEPIN / 2), box(w + 0.35, 0.95, DEEPIN + 0.9, 0x5f3a30, u, 0.48, out - DEEPIN / 2 + 0.35));

  // the brown granite wall between the arches, with pairs of tall slit windows and a crossed panel between them
  for (const u of [-9.0, 9.0]) {
    for (const du of [-0.95, 0.95]) st.push(box(0.55, 7.0, 0.3, PINK, u + du, 17.0, out + 0.12));
    for (const y of [15.5, 19.0]) { gl.push(box(1.25, 2.3, 0.16, BLUE, u, y, out + 0.06)); st.push(box(0.08, 2.3, 0.1, BAR, u, y, out + 0.18), box(1.45, 0.14, 0.34, IVORY, u, y - 1.22, out + 0.12)); }
    st.push(box(1.25, 0.95, 0.16, BRICK, u, 17.25, out + 0.06));
    for (const a of [0.64, -0.64]) st.push(box(1.45, 0.09, 0.08, GILT, u, 17.25, out + 0.18, 0, 0, a));
  }
  for (const u of [-14.6, 14.6]) for (const y of [15.5, 19.0]) { st.push(box(1.7, 2.6, 0.2, PINK, u, y, out + 0.04)); gl.push(box(1.25, 2.2, 0.16, BLUE, u, y, out + 0.14)); }

  // planters with grey-green bushes along the pavement
  for (const u of PLANTERS) {
    st.push(box(2.4, 0.95, 1.1, 0x252526, u, 0.475, out + 3.4), box(2.5, 0.12, 1.2, 0x3a3a3c, u, 0.98, out + 3.4));
  }
  return MAUVE;
}

// the signs that belong to the front
function frontSigns(out) {
  const plate = board(11.4, 1.85, 0, 10.55, out + 1.35, (c, w, h) => {
    c.fillStyle = '#b4b8b6'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#e6e8e4'; c.lineWidth = 6; c.strokeRect(5, 5, w - 10, h - 10);
    words(c, 'M', w * 0.135, h * 0.5, h * 0.82, '#2c2f31', 'Georgia, serif', 400);
    words(c, 'ELINH', w * 0.335, h * 0.56, h * 0.58, '#2c2f31', 'Georgia, serif', 400);
    words(c, 'P', w * 0.585, h * 0.52, h * 0.78, '#2c2f31', 'Georgia, serif', 400);
    words(c, 'OINT', w * 0.755, h * 0.56, h * 0.58, '#2c2f31', 'Georgia, serif', 400);
  }, 0.8);
  const frasers = board(4.6, 1.42, -11.6, 5.75, out + 0.4, (c, w, h) => {
    c.fillStyle = '#f4f2ec'; c.fillRect(0, 0, w, h); c.strokeStyle = '#3c2f22'; c.lineWidth = 16; c.strokeRect(8, 8, w - 16, h - 16);
    c.fillStyle = '#b8232f'; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(w * 0.08, h * (0.36 + i * 0.12)); c.lineTo(w * 0.24, h * (0.2 + i * 0.14)); c.lineTo(w * 0.25, h * (0.28 + i * 0.14)); c.fill(); }
    words(c, 'FRASERS', w * 0.62, h * 0.4, h * 0.3, '#2b2b2b'); words(c, 'PROPERTY', w * 0.62, h * 0.68, h * 0.2, '#2b2b2b', 'Arial, sans-serif', 500);
  }, 0.25);   // a white board: only a little glow, or it blooms away
  const vib = (w, h, u, y, z, round) => board(w, h, u, y, z, (c, cw, ch) => {
    c.fillStyle = '#1763b6'; if (round) { c.beginPath(); c.arc(cw / 2, ch / 2, ch / 2, 0, 7); c.fill(); } else c.fillRect(0, 0, cw, ch);
    words(c, 'VIB', cw * (round ? 0.45 : 0.44), ch * 0.54, ch * (round ? 0.34 : 0.62), '#ffffff');
    const sx = cw * (round ? 0.75 : 0.71), sy = ch * (round ? 0.34 : 0.34), len = ch * (round ? 0.12 : 0.22);
    c.strokeStyle = '#f59a22'; c.lineWidth = ch * 0.06; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; c.beginPath(); c.moveTo(sx - Math.cos(a) * len, sy - Math.sin(a) * len); c.lineTo(sx + Math.cos(a) * len, sy + Math.sin(a) * len); c.stroke(); }
  });
  const coffee = board(2.6, 0.46, -3.8, 5.5, out - DEEPIN + 0.4, (c, w, h) => { words(c, 'STARBUCKS', w / 2, h / 2, h * 0.78, '#ffffff'); });
  const screen = board(3.9, 2.7, 0, 3.75, out - DEEPIN + 0.45, (c, w, h) => {
    const sky = c.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#7fb4d8'); sky.addColorStop(1, '#e8d9bd'); c.fillStyle = sky; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#3f6f7a' : '#2f5560'; const hh = h * (0.3 + ((i * 37) % 10) / 25); c.fillRect(i * w / 9, h - hh, w / 9 - 6, hh); }
  }, 1.4);
  return [plate, frasers, vib(4.6, 1.42, 11.6, 5.75, out + 0.4), vib(2.1, 2.1, 17.0, 6.2, out + 1.5, true), coffee, screen];
}

// The satellite shows a long block running back from the square nearly to Hotel Grand Saigon: a tower on a five-floor base, then a lower rear wing.
export const MELINH = { deep: 44, wing: 13, sx: 0.83, sy: 0.93, sz: 0.9 };
export const melinhWide = (v) => 1 + 0.17 * Math.max(0, Math.min(1, (20 - v) / 52));   // how much wider than the front, v metres along
export function melinhPoint({ x, z }, ry) {
  const g = new THREE.Group(), stone = [], glass = [], lit = [], arched = [], pics = [], roofGreen = [];
  const W = 32, D = MELINH.deep, BASE = 21, TOP = 74, FL = 3.5;
  const bays = (wide) => (wide > 40 ? [-16, -8, 0, 8, 16] : wide < 20 ? [-3.4, 3.4] : [-12, -4, 4, 12]);
  const RED = 0x9a4a37, DEEP = 0x946c61, CREAM = 0xead9bd, TERRA = 0xc96f45, PANE = 0x39545e, TEAL = 0x4d8f93, COPPER = 0xc98548;

  // the five-floor base and the shaft
  stone.push(box(W + 2, BASE - 8.6, D + 2, DEEP, 0, (BASE + 8.6) / 2, 0), box(W + 2, 8.6, D + 2 - DEEPIN, DEEP, 0, 4.3, -DEEPIN / 2), box(W + 2.7, 0.5, D + 2.7 - DEEPIN, 0x5f3a30, 0, 0.25, -DEEPIN / 2 - 0.05), box(W + 2, 0.1, DEEPIN + 0.6, 0x9d958a, 0, 0.05, D / 2 + 1 - DEEPIN / 2 + 0.3));
  stone.push(box(W, TOP - BASE, D, RED, 0, (BASE + TOP) / 2, 0));
  for (const [y, over, h, color] of [[BASE, 3.8, 0.8, 0x7d4238], [BASE + 0.5, 3.4, 0.25, CREAM], [BASE + 14, 0.9, 0.5, CREAM], [TOP - 10.5, 1.2, 0.6, CREAM], [TOP, 2.2, 0.9, CREAM]]) stone.push(box(W + over, h, D + over, color, 0, y, 0));
  lit.push(box(W + 3.5, 0.14, D + 3.5, 0xffc27a, 0, BASE - 0.5, 0));   // the warm line under the cornice
  // the open loggia floor over the base: pink granite piers, rust panels, gaps at the corners, a second cornice
  stone.push(box(W + 1.2, 5.2, D + 1.2, 0x9d4c30, 0, BASE + 3.0, 0), box(W + 2.8, 0.8, D + 2.8, 0x7d4238, 0, BASE + 5.8, 0), box(W + 2.4, 0.22, D + 2.4, CREAM, 0, BASE + 6.3, 0));
  onFaces([stone], W, D, ([st], wide, half) => {
    for (const u of [-wide / 2 - 0.3, -wide / 2 + 4.6, -8.6, -2.9, 2.9, 8.6, wide / 2 - 4.6, wide / 2 + 0.3, ...(wide > 40 ? [-13.2, 13.2] : [])]) st.push(box(1.3, 5.2, 0.5, 0xb9a096, u, BASE + 3.0, half + 0.75));
    for (const s of [-1, 1]) st.push(box(3.4, 2.6, 0.14, 0x1f2a33, s * (wide / 2 - 2.15), BASE + 2.4, half + 0.65), box(3.6, 0.3, 0.45, CREAM, s * (wide / 2 - 2.15), BASE + 1.0, half + 0.75));
  });

  const shops = (st, gl, lamps, pc, wide, out, k) => {
      // the long sides (corner photo): a row of cream arches with terracotta panels, a shop under each with a dark board or a striped awning
      const rim = (u, w, h) => st.push(arch(w, h, 0.7, 0xeee6d6, u, 0.6, out, 0.95), arch(w + 0.4, h + 0.2, 0.9, 0xe0d3bd, u, 0.6, out, 0.25), arch(w, h, 1.0, 0xeee6d6, u, 0.6, out, 0.14));
      bays(wide).forEach((u, n) => {
        const w = 5.8;
        portal(st, u, w, 9.8, out, rim);
        st.push(box(w, 7.4, 0.1, 0x33251f, u, 4.2, out + 0.03), box(0.1, 4.4, 0.1, 0x3a3d40, u - 0.95, 2.85, out + 0.2), box(0.1, 4.4, 0.1, 0x3a3d40, u + 0.95, 2.85, out + 0.2), box(w, 0.55, 0.4, 0x6b4439, u, 0.5, out + 0.15));
        pc.push(shopPane(w - 0.4, 4.4, u, 2.95, out + 0.14, k + n));
        if ((n + k) % 2) for (let i = 0; i < 11; i++) st.push(box(w / 11, 0.07, 1.5, i % 2 ? 0x3f5f57 : 0xefe6d2, u - w / 2 + (i + 0.5) * w / 11, 5.75, out + 0.85, 0.42), box(w / 11, 0.34, 0.04, i % 2 ? 0x3f5f57 : 0xefe6d2, u - w / 2 + (i + 0.5) * w / 11, 5.27, out + 1.54));
        else st.push(plaque(4.7, 1.25, 0.2, 0x17181a, u, 6.3, out + 0.1), plaque(4.35, 0.95, 0.22, 0xe9dfc8, u, 6.3, out + 0.1, 0.25));
        lamps.push(box(w - 1.2, 0.07, 0.1, 0xffd9a0, u, 7.4, out + 0.3));
      });
      // over the arches: beige and mauve granite strips, tall windows in two rows with a crossed panel between
      for (let u = 2 - wide / 2; u <= wide / 2 - 1.9; u += wide < 20 ? 3 : 4) {
        for (const du of [-1.15, 1.15]) st.push(box(0.6, 7.0, 0.28, 0xcdb9a6, u + du, 17.0, out + 0.08));
        for (const y of [15.5, 19.0]) { gl.push(box(1.45, 2.3, 0.14, PANE, u, y, out + 0.06)); st.push(box(0.08, 2.3, 0.1, 0x2c3a45, u, y, out + 0.16), box(1.6, 0.14, 0.3, 0xcdb9a6, u, y - 1.22, out + 0.1)); }
        for (const a of [0.6, -0.6]) st.push(box(1.45, 0.08, 0.07, 0x4a3530, u, 17.25, out + 0.14, 0, 0, a));
      }
  };
  onFaces([stone, glass, lit, arched, pics], W, D, ([st, gl, lamps, ag, pc], wide, half, k) => {
    const out = half + 1.0;
    if (k === 0) frontage(st, gl, lamps, out, ag, pc);
    else if (k !== 2) shops(st, gl, lamps, pc, wide, out, k);
    // the shaft: deep-set square windows with pale sills, brick piers between pairs
    for (let y = BASE + 8.1; y < TOP - 1.5; y += FL) for (let u = -wide / 2 + 1.9; u <= wide / 2 - 1.8; u += 2.85) {
      gl.push(box(1.55, 1.95, 0.16, PANE, u, y, half + 0.04));
      st.push(box(1.9, 0.18, 0.34, CREAM, u, y - 1.08, half + 0.1), box(1.75, 0.16, 0.22, DEEP, u, y + 1.06, half + 0.08));
    }
    for (const u of [-wide / 2 + 0.45, -wide / 2 + 6.2, wide / 2 - 6.2, wide / 2 - 0.45]) st.push(box(0.75, TOP - BASE, 0.4, DEEP, u, (BASE + TOP) / 2, half + 0.12));
  });

  // the lower rear wing: the same arches and granite strips, a roof garden on top
  { const L = MELINH.wing, back = -(D / 2 + 1) - L / 2, w = W - 1, H = BASE - 2.6, part = [[], [], [], [], []];
    part[0].push(box(w, H, L, DEEP, 0, H / 2, 0), box(w + 0.7, 0.5, L + 0.7, 0x5f3a30, 0, 0.25, 0), box(w + 2.4, 0.8, L + 1.4, 0x7d4238, 0, H + 0.4, 0), box(w + 1.6, 1.0, L + 0.6, 0x9d4c30, 0, H + 1.2, 0), box(w + 2, 0.2, L + 1, CREAM, 0, H + 1.8, 0));
    onFaces(part, w - 1, L - 1, ([st, gl, lamps, , pc], wide, half, k) => { if (k) shops(st, gl, lamps, pc, wide, half + 0.5, k); });
    [stone, glass, lit, arched, pics].forEach((to, i) => { for (const q of part[i]) to.push(q.translate(0, 0, back)); });
    roofGreen.push([w / 2 - 1.4, L / 2 - 1.2, H + 1.9, back]);
    for (const s of [-1, 1]) for (let u = 0; u < 7; u++) stone.push(box(0.16, 0.2, 5.4, 0x9a6a3c, s * 8 + (u - 3) * 0.8, H + 4.7, back));
    for (const s of [-1, 1]) for (const a of [-2.8, 2.8]) for (const b of [-2.4, 2.4]) stone.push(box(0.2, 2.8, 0.2, 0x8a5d34, s * 8 + a, H + 3.3, back + b));
    for (const s of [-1, 1]) stone.push(box(4.6, 0.5, 0.9, 0xc9b48f, s * 8, H + 2.1, back), box(1.5, 0.5, 0.9, 0xefe6d2, s * 8, H + 2.55, back)); }
  // the tower roof: a parapet, cooling towers, a stair house and louvres, so it is not a bare slab from the air
  { const y = TOP + 12.9, w = W - 13, d = D - 13;
    for (const s of [-1, 1]) stone.push(box(0.3, 1.1, d, RED, s * w / 2, y + 0.55, 0), box(w, 1.1, 0.3, RED, 0, y + 0.55, s * d / 2));
    stone.push(box(w - 0.6, 0.06, d - 0.6, 0x9f9a90, 0, y + 0.06, 0), box(6, 3.4, 7, DEEP, -4.6, y + 1.7, -8), box(6.6, 0.3, 7.6, CREAM, -4.6, y + 3.5, -8));
    for (let i = 0; i < 3; i++) stone.push(box(4, 2.2, 4, 0xc3c8c9, 5, y + 1.3, -10 + i * 5.2), cyl(1.5, 1.6, 0.6, 0x7d868a, 5, y + 2.7, -10 + i * 5.2, 20), cyl(1.2, 1.2, 0.05, 0x3c4347, 5, y + 3.02, -10 + i * 5.2, 20));
    for (let i = 0; i < 9; i++) stone.push(box(0.14, 1.8, 5, 0xb4aca0, -7.4 + i * 0.75, y + 0.95, 3)); }

  // the curved glass bay up the front, ringed every third floor, with slim mullions
  const R = 7.4, Z = D / 2, BOW = 0.36, bay = (r, y0, y1, color) => paint(new THREE.CylinderGeometry(r, r, y1 - y0, 40, 1, false, -Math.PI / 2, Math.PI).scale(1, 1, BOW).translate(0, (y0 + y1) / 2, Z), color);
  const BAY = BASE + 6.4;
  glass.push(bay(R, BAY, TOP + 6, TEAL));
  for (let y = BAY; y <= TOP + 6; y += FL) stone.push(bay(R + 0.14, y - 0.09, y + 0.09, CREAM));
  for (let y = BASE + 15; y < TOP; y += FL * 3) stone.push(bay(R + 0.55, y - 0.45, y + 0.45, RED), bay(R + 0.62, y + 0.45, y + 0.62, CREAM));
  for (let k = 0; k <= 10; k++) { const t = -Math.PI / 2 + k * Math.PI / 10; stone.push(box(0.14, TOP + 6 - BAY, 0.14, 0xb9c8c6, Math.sin(t) * (R + 0.06), (BAY + TOP + 6) / 2, Z + Math.cos(t) * (R * BOW + 0.06))); }
  for (const s of [-1, 1]) stone.push(box(1.3, TOP + 7 - BAY, 3.2, RED, s * (R + 0.55), (BAY + TOP + 7) / 2, D / 2 - 0.9), cyl(0.5, 0.5, 3, CREAM, s * (R + 0.55), TOP + 8.5, D / 2 - 0.2, 8), ball(0.6, COPPER, s * (R + 0.55), TOP + 10.3, D / 2 - 0.2, 1));

  // stepped shoulders, then the round crown with its arched cap over the bay
  stone.push(box(W - 6, 7, D - 6, RED, 0, TOP + 3.5, 0), box(W - 4.8, 0.6, D - 4.8, CREAM, 0, TOP + 7.2, 0), box(W - 13, 5, D - 13, DEEP, 0, TOP + 10, 0), box(W - 11.8, 0.55, D - 11.8, CREAM, 0, TOP + 12.7, 0));
  for (let u = -11; u <= 11; u += 2.75) if (Math.abs(u) > R + 1.4) glass.push(box(1.5, 3.4, 0.16, PANE, u, TOP + 3.6, (D - 6) / 2 + 0.05));
  stone.push(bay(R + 1.1, TOP + 6, TOP + 7.4, CREAM), bay(R + 0.5, TOP + 7.4, TOP + 11.6, RED), bay(R + 1.0, TOP + 11.6, TOP + 12.4, CREAM));
  stone.push(paint(new THREE.SphereGeometry(R + 0.2, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.55, 1).scale(1, 1, 0.55).translate(0, TOP + 12.4, Z), COPPER), cyl(0.16, 0.3, 5, COPPER, 0, TOP + 18.5, Z, 8), ball(0.45, COPPER, 0, TOP + 21, Z, 1));

  // the gold clock in the fan window: a lattice face with Roman numerals
  const clock = canvasTexture(512, 512, (c) => {
    c.clearRect(0, 0, 512, 512);
    c.fillStyle = '#e9ebe4'; c.beginPath(); c.arc(256, 256, 250, 0, 7); c.fill();
    c.strokeStyle = 'rgba(110,140,165,0.6)'; c.lineWidth = 3;
    for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12; c.beginPath(); c.arc(256 + Math.cos(a) * 82, 256 + Math.sin(a) * 82, 82, 0, 7); c.stroke(); }
    c.strokeStyle = '#c2ab78'; c.lineWidth = 12; for (const r of [242, 168]) { c.beginPath(); c.arc(256, 256, r, 0, 7); c.stroke(); }
    ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, k) => { c.save(); c.translate(256, 256); c.rotate(k * Math.PI / 6); words(c, n, 0, -205, 48, '#8a6a30', 'Georgia, serif'); c.restore(); });
    c.fillStyle = '#4a4a4c';
    for (const [a, len, wd] of [[-0.55, 120, 16], [0.62, 180, 11]]) { c.save(); c.translate(256, 256); c.rotate(a); c.fillRect(-wd / 2, -len, wd, len + 30); c.restore(); }
    c.beginPath(); c.arc(256, 256, 18, 0, 7); c.fill();
  });
  const face = glowAtNight(new THREE.MeshStandardMaterial({ map: clock, alphaTest: 0.5, roughness: 0.3, metalness: 0.35 }), 0xffe6b0, 0.55);
  face.emissiveMap = clock;
  const dial = new THREE.Mesh(new THREE.CircleGeometry(2.75, 56), face);
  dial.position.set(0, 14.7, D / 2 + 1.42);

  g.add(mesh(merge(stone.map(clean)), std({ roughness: 0.62 })),
    mesh(merge(arched.map(clean)), glowAtNight(coatedGlass({ vertexColors: true, roughness: 0.05, color: 0xd2d8de, mirror: 1.6 }), 0xffc878, 0.3)),   // big arched glass: an even warm lobby glow, not the room grid (which drew lit squares inside the arches)
    mesh(merge(glass.map(clean)), lightWindows(coatedGlass({ vertexColors: true, roughness: 0.05, color: 0xd2d8de, mirror: 1.6 }), 2.85, FL)),
    new THREE.Mesh(merge(lit.map(clean)), glowAtNight(std({ roughness: 0.5, emissive: 0x000000 }), 0xffb860, 1.1)),
    dial, sign('MELINH POINT', 12, 1.8, '#f6dfa4', 0, TOP + 9.5, Z + (R + 0.5) * BOW + 0.3), ...frontSigns(D / 2 + 1.0));
  g.add(new THREE.Mesh(mergeGeometries(pics), shopMaterial()));
  // names on the dark boards along the sides (own design: plain Vietnamese shop words, no brands)
  const NAMES = { 2: 'CÂY CẢNH', 4: 'TIỆM BÁNH', 6: 'HOA TƯƠI' };   // plants, bakery, flowers: the painted room behind the glass is number k + n
  const names = (k, us, out, dz) => {
    const side = new THREE.Group(); side.rotation.y = k * Math.PI / 2; const row = new THREE.Group(); row.position.z = dz;
    us.forEach((u, n) => { if ((n + k) % 2 === 0) side.add(board(4.2, 0.85, u, 6.3, out + 0.35, (c, w, h) => { c.fillStyle = '#efe6d2'; c.fillRect(0, 0, w, h); words(c, NAMES[n + k], w / 2, h * 0.54, h * 0.6, '#3c2a20', 'Georgia, serif', 600); }, 0.35)); });
    row.add(side); g.add(row);
  };
  const back = -(D / 2 + 1) - MELINH.wing / 2;
  for (const k of [1, 3]) { names(k, bays(D), W / 2 + 1, 0); names(k, bays(MELINH.wing - 1), W / 2 - 0.5, back); }
  names(2, bays(W - 2), MELINH.wing / 2, back);
  // grey-green bushes in the planters
  const r = rng(735), green = [];
  for (const u of PLANTERS) for (let e = -1; e <= 1.01; e += 0.4) for (const f of [-0.28, 0.28]) green.push({ x: u + e + r.range(-0.08, 0.08), y: 1.0, z: D / 2 + 4.4 + f, ry: r() * 6, s: r.range(1.1, 1.5) });
  for (const [a, b, y, z0] of roofGreen) for (let u = -a; u <= a; u += 1) for (const s of [-1, 1]) green.push({ x: u, y, z: z0 + s * b, ry: r() * 6, s: r.range(1.0, 1.35) });
  g.add(instances(shrub(736, [0x47663f, 0x5f7f55, 0x7a9670]), leafMaterial, green, false));
  batch(g);
  // the plot is wider at the back than at the square: the plan opens out towards the hotel, the front keeps its width
  g.updateMatrixWorld(true);
  { const p = new THREE.Vector3(), back = new THREE.Matrix4(), m = new THREE.Matrix4();
    g.traverse((o) => {
      back.copy(o.matrixWorld).invert();
      if (o.isInstancedMesh) { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); p.setFromMatrixPosition(m).applyMatrix4(o.matrixWorld); p.x *= melinhWide(p.z * MELINH.sz); m.setPosition(p.applyMatrix4(back)); o.setMatrixAt(i, m); } o.instanceMatrix.needsUpdate = true; }
      else if (o.isMesh) { const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { p.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld); p.x *= melinhWide(p.z * MELINH.sz); p.applyMatrix4(back); a.setXYZ(i, p.x, p.y, p.z); } a.needsUpdate = true; o.geometry.computeBoundingSphere(); o.geometry.computeBoundingBox(); }
    }); }
  g.position.set(x, 0, z); g.rotation.y = ry; g.scale.set(MELINH.sx, MELINH.sy, MELINH.sz);   // the plinth stays inside the mapped plot, a pavement's width off Ngô Đức Kế and Huấn Nghiệp streets
  return g;
}
