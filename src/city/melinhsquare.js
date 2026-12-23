// The two buildings on the south-west of Công trường Mê Linh, rebuilt from a drone photo of the square and the owner's street photo of
// Melinh Point (Art Deco: red-brown granite, pale arched portals, a clock, a curved glass bay and an arched crown).
// Renaissance Riverside: a cream hotel slab with a tight grid of small windows on a rose-granite base. Sizes are judged from the photos.
import * as THREE from 'three';
import { coatedGlass } from './materials.js';
import { box, cyl, ball, merge, mesh, paint, canvasTexture, batch } from './kit.js';
import { glowAtNight, lightWindows } from './paint.js';

const clean = (p) => { const f = p.index ? p.toNonIndexed() : p; f.deleteAttribute('uv'); return f; };
const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, ...o });

// an arched opening: a rectangle w wide up to the spring line, then a half circle; `rim` > 0 gives just the frame round it
function arch(w, h, depth, color, u, y, out, rim = 0) {
  const path = (p, ww, hh) => { const r = ww / 2; p.moveTo(-r, 0); p.lineTo(r, 0); p.lineTo(r, hh - r); p.absarc(0, hh - r, r, 0, Math.PI, false); p.lineTo(-r, 0); return p; };
  const shape = path(new THREE.Shape(), w + rim * 2, h + rim);
  if (rim) shape.holes.push(path(new THREE.Path(), w, h));
  return paint(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 14 }).translate(u, y, out), color);
}

// build one face in its own space (u along the wall, y up, out from the middle), then turn it to side k of the building
function onFaces(lists, w, d, fill) {
  for (let k = 0; k < 4; k++) {
    const part = lists.map(() => []), wide = k % 2 ? d : w, half = (k % 2 ? w : d) / 2;
    fill(part, wide, half, k);
    part.forEach((list, i) => { for (const g of list) lists[i].push(g.rotateY(k * Math.PI / 2)); });
  }
}

function sign(text, w, h, ink, x, y, z) {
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
// two lower arches filled with terracotta lattice, shop signs under them, tall slit windows between, and planters on the pavement.
function frontage(st, gl, lamps, out, ag = gl) {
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

  st.push(box(10.4, 9.2, 0.1, DARK, 0, 5.2, out + 0.04));
  for (let u = -4.4; u <= 4.41; u += 1.76) st.push(box(1.5, 1.6, 0.12, 0xd9d3c4, u, 8.0, out + 0.1));
  for (let i = 0; i < 26; i++) st.push(box(0.41, 0.55, 0.3, i % 2 ? 0x8d8778 : IVORY, -5.2 + 0.2 + i * 0.4, 9.35, out + 0.75, 0, 0.35));   // striped awning edge
  for (const u of [-2.7, 2.7]) st.push(box(0.95, 6.6, 0.55, 0xa79a8a, u, 3.9, out + 0.35), box(1.15, 0.35, 0.7, BROWN, u, 1.0, out + 0.4), box(1.15, 0.3, 0.7, BROWN, u, 7.2, out + 0.4));
  st.push(box(4.4, 1.5, 0.4, BROWN, 0, 1.4, out + 0.35), box(4.2, 2.9, 0.2, 0x0f1416, 0, 3.75, out + 0.3));
  for (const u of [-4.1, 4.1]) for (let i = 0; i < 4; i++) st.push(box(2.3, 0.2, 1.3 - i * 0.3, 0x8b8079, u, 0.7 + i * 0.2, out + 0.65 - i * 0.15));
  lamps.push(box(2.0, 2.6, 0.05, 0x8c7a62, -4.1, 2.9, out + 0.12), box(2.0, 2.6, 0.05, 0x8c7a62, 4.1, 2.9, out + 0.12), box(10.2, 0.12, 0.1, 0xffd9a0, 0, 8.95, out + 0.4));

  // the two side arches: terracotta lattice over a brown shop front
  for (const s of [-1, 1]) {
    const u = s * 11.6, w = 6.6, r = w / 2, y0 = 8.5, spring = 9.8;
    surround(u, w, spring + r - 0.6);
    st.push(arch(w, spring + r - y0, 0.2, TERRA, u, y0, out));
    for (let x = -r + 0.3; x < r - 0.1; x += 0.42) { const top = spring + Math.sqrt(r * r - x * x) - 0.15; st.push(box(0.07, top - y0, 0.06, BRICK, u + x, (y0 + top) / 2, out + 0.23)); }
    for (let y = y0 + 0.4; y < spring + r - 0.2; y += 0.42) { const half = y <= spring ? r : Math.sqrt(r * r - (y - spring) ** 2); st.push(box(half * 2 - 0.2, 0.07, 0.06, BRICK, u, y, out + 0.24)); }
    st.push(box(w + 2.6, 0.45, 1.35, IVORY, u, 8.3, out + 0.55), box(w + 2.2, 0.2, 1.2, WARM, u, 7.95, out + 0.5));
    st.push(box(w, 7.4, 0.12, BROWN, u, 4.3, out + 0.05), box(w - 1.2, 3.5, 0.16, DARK, u, 2.35, out + 0.12), box(w - 1.0, 2.5, 0.2, DARK, u, 5.6, out + 0.2));
    st.push(box(0.14, 3.5, 0.2, 0x8b8079, u, 2.35, out + 0.2));
    lamps.push(box(w - 2.0, 2.2, 0.05, 0x8c7a62, u, 1.9, out + 0.22));
    for (const side of [-1, 1]) lamps.push(box(0.16, 0.7, 0.16, 0xffe2b0, u + side * (r + 0.7), 5.2, out + 1.15));   // wall lanterns
  }

  // the brown granite wall between the arches, with pairs of tall slit windows and a crossed panel between them
  for (const u of [-9.0, 9.0]) {
    for (const du of [-0.95, 0.95]) st.push(box(0.55, 7.0, 0.3, PINK, u + du, 17.0, out + 0.12));
    for (const y of [15.5, 19.0]) { gl.push(box(1.25, 2.3, 0.16, BLUE, u, y, out + 0.06)); st.push(box(0.08, 2.3, 0.1, BAR, u, y, out + 0.18), box(1.45, 0.14, 0.34, IVORY, u, y - 1.22, out + 0.12)); }
    st.push(box(1.25, 0.95, 0.16, BRICK, u, 17.25, out + 0.06));
    for (const a of [0.64, -0.64]) st.push(box(1.45, 0.09, 0.08, GILT, u, 17.25, out + 0.18, 0, 0, a));
  }
  for (const u of [-14.6, 14.6]) for (const y of [15.5, 19.0]) { st.push(box(1.7, 2.6, 0.2, PINK, u, y, out + 0.04)); gl.push(box(1.25, 2.2, 0.16, BLUE, u, y, out + 0.14)); }

  // planters with grey-green bushes along the pavement
  for (const u of [-14.2, -10.2, -6.2, 6.2, 10.2, 14.2]) {
    st.push(box(2.4, 0.95, 1.1, 0x252526, u, 0.475, out + 3.4), box(2.5, 0.12, 1.2, 0x3a3a3c, u, 0.98, out + 3.4));
    for (const [du, dy, rr, c] of [[-0.75, 1.35, 0.55, 0x8b9c78], [0, 1.6, 0.68, 0x99aa85], [0.75, 1.35, 0.55, 0x7f916d], [-0.35, 1.8, 0.4, 0xaab896], [0.45, 1.85, 0.38, 0x8b9c78]]) st.push(ball(rr, c, u + du, dy, out + 3.4, 1));
  }
  return MAUVE;
}

// the signs that belong to the front
function frontSigns(out) {
  const plate = board(11.4, 1.85, 0, 10.55, out + 1.35, (c, w, h) => {
    c.fillStyle = '#343d3b'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#8a8c80'; c.lineWidth = 6; c.strokeRect(5, 5, w - 10, h - 10);
    words(c, 'M', w * 0.135, h * 0.5, h * 0.82, '#d9d2b8', 'Georgia, serif', 400);
    words(c, 'ELINH', w * 0.335, h * 0.56, h * 0.58, '#d9d2b8', 'Georgia, serif', 400);
    words(c, 'P', w * 0.585, h * 0.52, h * 0.78, '#d9d2b8', 'Georgia, serif', 400);
    words(c, 'OINT', w * 0.755, h * 0.56, h * 0.58, '#d9d2b8', 'Georgia, serif', 400);
  }, 0.8);
  const frasers = board(5.0, 1.8, -11.6, 5.6, out + 0.34, (c, w, h) => {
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
  const coffee = board(4.0, 0.7, -3.4, 4.9, out + 0.9, (c, w, h) => { words(c, 'STARBUCKS', w / 2, h / 2, h * 0.78, '#ffffff'); });
  const screen = board(3.9, 2.6, 0, 3.75, out + 0.42, (c, w, h) => {
    const sky = c.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#7fb4d8'); sky.addColorStop(1, '#e8d9bd'); c.fillStyle = sky; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#3f6f7a' : '#2f5560'; const hh = h * (0.3 + ((i * 37) % 10) / 25); c.fillRect(i * w / 9, h - hh, w / 9 - 6, hh); }
  }, 1.4);
  return [plate, frasers, vib(5.4, 1.8, 11.6, 5.6, out + 0.34), vib(2.1, 2.1, 17.0, 6.2, out + 1.5, true), coffee, screen];
}

export function melinhPoint({ x, z }, ry) {
  const g = new THREE.Group(), stone = [], glass = [], lit = [], arched = [];
  const W = 32, D = 32, BASE = 21, TOP = 74, FL = 3.5;
  const RED = 0x9a4a37, DEEP = 0x7e3a2c, CREAM = 0xead9bd, TERRA = 0xc96f45, PANE = 0x39545e, TEAL = 0x4d8f93, COPPER = 0xc98548;

  // the five-floor base and the shaft
  stone.push(box(W + 2, BASE, D + 2, DEEP, 0, BASE / 2, 0), box(W + 3, 0.6, D + 3, CREAM, 0, 0.3, 0));
  stone.push(box(W, TOP - BASE, D, RED, 0, (BASE + TOP) / 2, 0));
  for (const [y, over, h, color] of [[BASE, 3.8, 0.8, 0x8a3b30], [BASE + 0.5, 3.4, 0.25, CREAM], [BASE + 14, 0.9, 0.5, CREAM], [TOP - 10.5, 1.2, 0.6, CREAM], [TOP, 2.2, 0.9, CREAM]]) stone.push(box(W + over, h, D + over, color, 0, y, 0));
  lit.push(box(W + 3.5, 0.14, D + 3.5, 0xffc27a, 0, BASE - 0.5, 0));   // the warm line under the cornice
  // the open loggia floor over the base: pink granite piers, rust panels, gaps at the corners, a second cornice
  stone.push(box(W + 1.2, 5.2, D + 1.2, 0x9d4c30, 0, BASE + 3.0, 0), box(W + 2.8, 0.8, D + 2.8, 0x8a3b30, 0, BASE + 5.8, 0), box(W + 2.4, 0.22, D + 2.4, CREAM, 0, BASE + 6.3, 0));
  onFaces([stone], W, D, ([st], wide, half) => {
    for (const u of [-wide / 2 - 0.3, -wide / 2 + 4.6, -8.6, -2.9, 2.9, 8.6, wide / 2 - 4.6, wide / 2 + 0.3]) st.push(box(1.3, 5.2, 0.5, 0xb9a096, u, BASE + 3.0, half + 0.75));
    for (const s of [-1, 1]) st.push(box(3.4, 2.6, 0.14, 0x1f2a33, s * (wide / 2 - 2.15), BASE + 2.4, half + 0.65), box(3.6, 0.3, 0.45, CREAM, s * (wide / 2 - 2.15), BASE + 1.0, half + 0.75));
  });

  onFaces([stone, glass, lit, arched], W, D, ([st, gl, lamps, ag], wide, half, k) => {
    const out = half + 1.0;
    if (k === 0) frontage(st, gl, lamps, out, ag);
    else {
      // ground-floor portals: a tall middle arch and two lower ones, pale surrounds with a terracotta ring
      for (const [u, aw, ah] of [[0, 7.4, 15.4], [-9.6, 5.6, 11.6], [9.6, 5.6, 11.6]]) {
        st.push(arch(aw, ah, 0.55, CREAM, u, 0.6, out, 0.95), arch(aw - 0.9, ah - 0.45, 0.75, TERRA, u, 0.6, out, 0.45));
        ag.push(arch(aw - 0.9, ah - 0.45, 0.2, PANE, u, 0.6, out));
        for (const du of [-aw / 6, aw / 6]) st.push(box(0.12, ah - 2.2, 0.12, CREAM, u + du, (ah - 2.2) / 2 + 0.6, out + 0.28));
        st.push(box(aw - 0.6, 0.75, 0.5, DEEP, u, 6.2, out + 0.3), box(aw - 0.6, 0.1, 0.55, COPPER, u, 6.65, out + 0.3));
        lamps.push(box(aw - 1.4, 3.6, 0.05, 0x8c7a62, u, 2.6, out + 0.22));   // the lit shopfront
      }
      // cream pilasters and the small windows above the portals
      for (const u of [-wide / 2 - 0.4, -13.6, -5.4, 5.4, 13.6, wide / 2 + 0.4]) st.push(box(0.9, 13, 0.55, CREAM, u, 6.8, out + 0.2), box(1.25, 0.5, 0.8, CREAM, u, 13.2, out + 0.3));
      for (let u = -wide / 2 + 2.2; u <= wide / 2 - 2; u += 2.9) for (const y of [15.6, 18.7]) { st.push(box(2.0, 2.45, 0.14, CREAM, u, y, out + 0.03)); gl.push(box(1.55, 2.0, 0.14, PANE, u, y, out + 0.1)); }
      st.push(box(wide + 1.2, 0.5, 0.6, CREAM, 0, 13.4, out + 0.2));
    }
    // the shaft: deep-set square windows with pale sills, brick piers between pairs
    for (let y = BASE + 8.1; y < TOP - 1.5; y += FL) for (let u = -wide / 2 + 1.9; u <= wide / 2 - 1.8; u += 2.85) {
      gl.push(box(1.55, 1.95, 0.16, PANE, u, y, half + 0.04));
      st.push(box(1.9, 0.18, 0.34, CREAM, u, y - 1.08, half + 0.1), box(1.75, 0.16, 0.22, DEEP, u, y + 1.06, half + 0.08));
    }
    for (const u of [-wide / 2 + 0.45, -wide / 2 + 6.2, wide / 2 - 6.2, wide / 2 - 0.45]) st.push(box(0.75, TOP - BASE, 0.4, DEEP, u, (BASE + TOP) / 2, half + 0.12));
  });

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
    c.fillStyle = '#d9c48c'; c.beginPath(); c.arc(256, 256, 250, 0, 7); c.fill();
    c.strokeStyle = 'rgba(120,88,36,0.55)'; c.lineWidth = 3;
    for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12; c.beginPath(); c.arc(256 + Math.cos(a) * 82, 256 + Math.sin(a) * 82, 82, 0, 7); c.stroke(); }
    c.strokeStyle = '#8a6426'; c.lineWidth = 14; for (const r of [242, 168]) { c.beginPath(); c.arc(256, 256, r, 0, 7); c.stroke(); }
    ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, k) => { c.save(); c.translate(256, 256); c.rotate(k * Math.PI / 6); words(c, n, 0, -205, 48, '#5a3d14', 'Georgia, serif'); c.restore(); });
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
  batch(g);
  g.position.set(x, 0, z); g.rotation.y = ry;
  return g;
}

export function renaissance({ x, z }, ry) {
  const g = new THREE.Group(), stone = [], glass = [], lit = [], arched = [];
  const W = 33, D = 26, BASE = 15, TOP = 76, FL = 3.3;
  const CREAM = 0xf1e7d2, SHADE = 0xd9c9ab, ROSE = 0xb4745f, DARK = 0x4a3b36, PANE = 0x40606c, GOLD = 0xc9a15a;
  stone.push(box(W + 3, BASE, D + 3, ROSE, 0, BASE / 2, 0), box(W + 4, 0.7, D + 4, SHADE, 0, 0.35, 0), box(W + 4.2, 0.9, D + 4.2, CREAM, 0, BASE, 0), box(W + 3.6, 0.4, D + 3.6, CREAM, 0, 6.6, 0));
  stone.push(box(W, TOP - BASE, D, CREAM, 0, (BASE + TOP) / 2, 0));
  for (let y = BASE + FL * 4; y < TOP - 4; y += FL * 4) stone.push(box(W + 1.1, 0.42, D + 1.1, SHADE, 0, y + 0.1, 0));
  stone.push(box(W + 2, 1.1, D + 2, CREAM, 0, TOP + 0.2, 0), box(W - 7, 5.6, D - 7, CREAM, 0, TOP + 3.4, 0), box(W - 4.5, 0.8, D - 4.5, DARK, 0, TOP + 6.5, 0), box(W - 16, 2.6, D - 14, SHADE, 0, TOP + 8, 0));
  lit.push(box(W + 4.4, 0.14, D + 4.4, 0xffd9a0, 0, BASE - 0.55, 0), box(W + 2.2, 0.12, D + 2.2, 0xffd9a0, 0, TOP - 0.4, 0));
  onFaces([stone, glass, lit, arched], W, D, ([st, gl, lamps, ag], wide, half) => {
    const out = half + 1.5;
    const bays = Math.floor((wide - 1) / 4.6), pitch = wide / bays;
    for (let i = 0; i < bays; i++) {   // arched shopfronts, then two floors of tall windows in the rose base
      const u = -wide / 2 + (i + 0.5) * pitch;
      st.push(arch(pitch - 1.5, 5.6, 0.3, SHADE, u, 0.7, out, 0.35));
      ag.push(arch(pitch - 1.5, 5.6, 0.12, PANE, u, 0.7, out));
      lamps.push(box(pitch - 2.1, 2.6, 0.04, 0x8c7a62, u, 2.1, out + 0.14));
      for (const y of [8.9, 12.3]) { st.push(box(2.3, 2.7, 0.16, CREAM, u, y, out + 0.02)); gl.push(box(1.8, 2.2, 0.16, PANE, u, y, out + 0.09)); }
    }
    for (let y = BASE + 2.2; y < TOP - 1.4; y += FL) for (let u = -wide / 2 + 1.7; u <= wide / 2 - 1.6; u += 2.48) {
      gl.push(box(1.35, 1.9, 0.14, PANE, u, y, half + 0.04));
      st.push(box(1.7, 0.16, 0.3, SHADE, u, y - 1.04, half + 0.1));
    }
    for (const u of [-wide / 2 + 0.4, -wide / 6, wide / 6, wide / 2 - 0.4]) st.push(box(0.55, TOP - BASE, 0.36, CREAM, u, (BASE + TOP) / 2, half + 0.14));
    for (let u = -(wide - 7) / 2 + 1.6; u <= (wide - 7) / 2 - 1.4; u += 2.6) gl.push(box(1.7, 3.6, 0.14, PANE, u, TOP + 3.2, half - 3.45));
  });
  g.add(mesh(merge(stone.map(clean)), std({ roughness: 0.66 })),
    mesh(merge(arched.map(clean)), glowAtNight(coatedGlass({ vertexColors: true, roughness: 0.05, color: 0xd2d8de, mirror: 1.6 }), 0xffc878, 0.3)),   // big arched glass: an even warm lobby glow, not the room grid (which drew lit squares inside the arches)
    mesh(merge(glass.map(clean)), lightWindows(coatedGlass({ vertexColors: true, roughness: 0.05, color: 0xd2d8de, mirror: 1.6 }), 2.48, FL)),
    new THREE.Mesh(merge(lit.map(clean)), glowAtNight(std({ roughness: 0.5 }), 0xffc878, 1.0)));
  for (let k = 0; k < 4; k++) {
    const half = (k % 2 ? W : D) / 2 - 2.2, name = sign('RENAISSANCE', 15, 2.1, '#8a6427', 0, TOP + 5.2, 0), turn = k * Math.PI / 2;
    name.position.set(Math.sin(turn) * (half - 1.2), TOP + 5.2, Math.cos(turn) * (half - 1.2)); name.rotation.y = turn; g.add(name);
  }
  stone.length = 0;
  g.add(mesh(merge([box(W - 18, 0.5, D - 16, GOLD, 0, TOP + 9.5, 0)].map(clean)), std({ roughness: 0.3, metalness: 0.7 })));
  batch(g);
  g.position.set(x, 0, z); g.rotation.y = ry;
  return g;
}
