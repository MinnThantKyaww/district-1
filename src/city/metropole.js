// The three towers behind The Galleria on the Thủ Thiêm bank: The Hallmark and The METT (offices) and The Crest (flats), part of The Metropole Thủ Thiêm.
// Known: The Hallmark has 30 floors, the lowest four for shops; The METT 23 floors, about 1,200 m2 each; The Crest 24 floors, shops below, a garden
// floor on the podium, flats above and penthouses on top. Outlines: see layout.js.
// What the photos show (aerials from the river side and the boulevard, street shots): The Hallmark is the tall one, dark blue glass cut by a deep slot in
// each long face, fine vertical fins, the name in gold on a bronze panel at the top corner; The METT the same family, lower and slimmer; The Crest
// cream piers running the full height with stacked balconies between them, three blocks of different heights under dark bronze crowns, the tallest toward
// the river. All three stand on four-storey glass podiums with planting on the roof.
// Judged by eye: floor heights (metres are not published), where each tower sits on its podium, the slot depths, the crowns, the roof gardens.
// Prettier than real: lit slots and crowns at night, fuller roof gardens, a planted forecourt.
import * as THREE from 'three';
import { box, cyl, canvasTexture, instances, rng, inside } from './kit.js';
import { shadeTree, youngTree, plant, shrub, flowerClump, leafMaterial } from './plants.js';
import { HALLMARK, METT, CREST } from './layout.js';
import { glowAtNight } from './paint.js';
import { coatedGlass } from './materials.js';
import { pavers } from './residence.js';
import { metroGarden, inMetroGarden } from './metroGarden.js';
import { orient, sides, inset, walls, ribbon, floor, ringSlab, beside, shell, flat, slabMat, railMat, towerWall } from './galleria.js';

const random = rng(2030);
const std = (o) => new THREE.MeshStandardMaterial(o);
const CREAM = 0xe9e0cf, BRONZE = 0x6b4a35, DARK = 0x23282d;

// the block's own directions: u runs along the boulevard away from the river, v toward the bridge road
const U = [0.8757, 0.4829], V = [-0.4829, 0.8757], RY = Math.atan2(-U[1], U[0]);
const frame = (cx, cz) => (a, b) => [cx + U[0] * a + V[0] * b, cz + U[1] * a + V[1] * b];

// ---- glass: 16 panes by 8 floors to a sheet; every pane its own tone, clusters of lit offices at night ----
function curtainWall({ tints, frameColour, spandrel = 0.14, lit = 0.45, glow = 1.0, metalness = 0.55 }) {
  const W = 64, H = 96, COLS = 16, ROWS = 8;
  const cells = [];
  for (let r = 0; r < ROWS; r++) {
    let on = random() < lit, run = 0;
    for (let c = 0; c < COLS; c++) {
      if (run-- <= 0) { on = random() < lit; run = 1 + Math.floor(random() * 5); }
      cells.push({ c, r, tint: random.pick(tints), l: random.range(-0.035, 0.035), blind: random() < 0.14 ? random.range(0.2, 0.6) : 0, on: on && random() < 0.9, warm: random.pick(['#ffe3b4', '#fff0d4', '#ffd79a', '#eaf1ff']), rough: random.range(0.02, 0.08) });
    }
  }
  const tone = (hex, l) => new THREE.Color(hex).offsetHSL(0, 0, l).getStyle();
  const spH = Math.round(H * spandrel);
  const each = (c, f) => { for (const k of cells) f(k, k.c * W, k.r * H); };
  const map = canvasTexture(W * COLS, H * ROWS, (c) => each(c, (k, x, y) => {
    const g = c.createLinearGradient(x, y, x + W * 0.4, y + H);
    g.addColorStop(0, tone(k.tint, 0.07 + k.l)); g.addColorStop(1, tone(k.tint, -0.05 + k.l));
    c.fillStyle = g; c.fillRect(x, y, W, H);
    if (k.blind) { c.fillStyle = 'rgba(205,212,214,0.22)'; c.fillRect(x + 2, y, W - 4, (H - spH) * k.blind); }
    c.fillStyle = tone(k.tint, -0.13); c.fillRect(x, y + H - spH, W, spH);
    c.fillStyle = frameColour; c.fillRect(x, y + H - spH, W, 2); c.fillRect(x, y, 2, H); c.fillRect(x + W - 1, y, 1, H);
  }));
  const emissiveMap = canvasTexture(W * COLS, H * ROWS, (c) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, W * COLS, H * ROWS);
    each(c, (k, x, y) => {
      if (!k.on) return;
      const g = c.createLinearGradient(0, y, 0, y + H - spH);   // brightest at the ceiling lights, dimmer at the desk line
      g.addColorStop(0, k.warm); g.addColorStop(1, '#5a4a34');
      c.fillStyle = g; c.fillRect(x + 4, y + 3, W - 7, H - spH - 6);
    });
  });
  const roughnessMap = canvasTexture(W * COLS, H * ROWS, (c) => each(c, (k, x, y) => {
    const v = Math.round(k.rough * 255);
    c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(x, y, W, H);
    c.fillStyle = 'rgb(120,120,120)'; c.fillRect(x, y + H - spH, W, spH);
  }), { srgb: false });
  // each pane sits a hair off true, so the mirrored sky breaks pane by pane like a real curtain wall
  const hash = (n) => { const v = Math.sin(n * 91.7) * 43758.5; return v - Math.floor(v) - 0.5; };
  const normalMap = canvasTexture(W * COLS, H * ROWS, (c) => each(c, (k, x, y) => {
    const i = k.r * COLS + k.c;
    c.fillStyle = 'rgb(128,128,255)'; c.fillRect(x, y, W, H);
    c.fillStyle = `rgb(${Math.round(128 + hash(i) * 8)},${Math.round(128 + hash(i + 50) * 8)},252)`; c.fillRect(x + 2, y, W - 3, H - spH);
  }), { srgb: false });
  // real glass: a clear reflection that grows toward grazing angles (Fresnel), not a tinted metal
  return glowAtNight(coatedGlass({ map, emissiveMap, roughnessMap, normalMap, vertexColors: true, color: 0x868f9a, mirror: 2.4, ...(metalness < 0.5 ? { specularColor: new THREE.Color(1.8, 1.95, 2.1) } : {}) }), 0xffffff, glow);
}
const hallGlass = curtainWall({ tints: ['#5f9cc4', '#5894bc', '#69a6cc', '#528bb2'], frameColour: '#233b4c' });
const mettGlass = curtainWall({ tints: ['#5c8f9f', '#6499a8', '#548594', '#6da2b0'], frameColour: '#24363c', spandrel: 0.2 });
const podGlass = curtainWall({ tints: ['#6d98aa', '#7aa5b5', '#628b9d', '#86b0bf'], frameColour: '#241d18', lit: 0.6, glow: 0.8, metalness: 0.4 });
// the shop fronts: eight bays of 3 m, each looking into its own room (a back wall, shelves or a counter, pendant lamps, people), under a dark sign band
function shopFront() {
  const W = 160, H = 300, N = 8, rooms = [];
  for (let i = 0; i < N; i++) rooms.push({ wall: random.pick(['#8a735a', '#6f7f7a', '#9a8264', '#5f6a72', '#a08a6c']), kind: i % 4, lamps: 2 + Math.floor(random() * 2), man: random() < 0.6 ? random.range(0.25, 0.75) : 0, coat: random.pick(['#34495a', '#7a3f38', '#e6ded0', '#4a5a3c']) });
  const draw = (night) => (c) => {
    rooms.forEach((k, i) => {
      const x = i * W, shade = (hex, l) => new THREE.Color(hex).offsetHSL(0, 0, l).getStyle();
      const bg = c.createLinearGradient(0, 40, 0, H);
      bg.addColorStop(0, shade(k.wall, night ? 0.24 : 0.02)); bg.addColorStop(1, shade(k.wall, night ? 0.02 : -0.14));
      c.fillStyle = bg; c.fillRect(x, 0, W, H);
      c.fillStyle = night ? 'rgba(120,80,40,0.7)' : 'rgba(40,34,28,0.75)'; c.fillRect(x, H - 34, W, 34);             // the floor inside
      if (k.kind === 0) for (let j = 0; j < 4; j++) {                                                          // shelves with goods
        c.fillStyle = night ? '#6a4a2c' : '#3a2c20'; c.fillRect(x + 22, 100 + j * 42, W - 44, 4);
        for (let m = 0; m < 9; m++) { c.fillStyle = ['#d8b070', '#b8604a', '#e8e0cc', '#6f8f86'][(m * 3 + j) % 4]; c.fillRect(x + 26 + m * 12, 100 + j * 42 - 10 - ((m * 7 + j * 5) % 14), 8, 10 + ((m * 7 + j * 5) % 14)); }
      } else if (k.kind === 1) { c.fillStyle = night ? '#7a5230' : '#4a3424'; c.fillRect(x + 18, 206, W - 36, 62); c.fillStyle = '#d9cfbb'; c.fillRect(x + 14, 200, W - 28, 7); c.fillStyle = '#1f2224'; c.fillRect(x + 40, 92, 84, 46); }   // a counter and a menu board
      else if (k.kind === 2) for (const t of [34, 94]) { c.fillStyle = '#2c2420'; c.fillRect(x + t + 14, 224, 4, 44); c.fillStyle = '#c9a878'; c.fillRect(x + t, 218, 34, 6); c.fillStyle = '#7d4a34'; c.fillRect(x + t - 12, 226, 10, 42); c.fillRect(x + t + 38, 226, 10, 42); }   // cafe tables
      else { c.fillStyle = '#d8cdb8'; c.fillRect(x + 34, 96, 92, 70); c.fillStyle = '#5f8a7a'; c.fillRect(x + 40, 102, 80, 58); c.fillStyle = '#3f5f34'; c.beginPath(); c.ellipse(x + 36, 226, 18, 34, 0, 0, 7); c.fill(); }   // a lobby with a picture and a plant
      if (k.man) { const mx = x + k.man * W; c.fillStyle = k.coat; c.fillRect(mx - 9, 200, 18, 40); c.fillStyle = '#2b2a2c'; c.fillRect(mx - 8, 238, 7, 34); c.fillRect(mx + 1, 238, 7, 34); c.fillStyle = '#b98a68'; c.beginPath(); c.arc(mx, 191, 8, 0, 7); c.fill(); }
      for (let j = 0; j < k.lamps; j++) {
        const lx = x + ((j + 0.5) * W) / k.lamps;
        c.fillStyle = '#1c1a18'; c.fillRect(lx - 1, 40, 2, 34);
        if (night) { const g = c.createRadialGradient(lx, 80, 2, lx, 80, 46); g.addColorStop(0, 'rgba(255,236,190,1)'); g.addColorStop(1, 'rgba(255,200,120,0)'); c.fillStyle = g; c.fillRect(lx - 46, 40, 92, 92); }
        c.fillStyle = night ? '#fff4d8' : '#d8c08c'; c.beginPath(); c.arc(lx, 79, 6, 0, 7); c.fill();
      }
      if (!night) { const g = c.createLinearGradient(x, 0, x + W, H); g.addColorStop(0, 'rgba(150,185,200,0.4)'); g.addColorStop(0.45, 'rgba(120,150,165,0.12)'); g.addColorStop(1, 'rgba(90,120,135,0.26)'); c.fillStyle = g; c.fillRect(x, 40, W, H - 40); }   // the street in the glass
      c.fillStyle = night ? '#1a120a' : '#2a2420'; c.fillRect(x, 0, W, 40);
      if (night) { c.fillStyle = '#ffcf8a'; c.fillRect(x + 44, 16, W - 88, 8); } else { c.fillStyle = '#c9b48a'; c.fillRect(x + 44, 16, W - 88, 8); }   // a plain lit sign bar, no names
      c.fillStyle = night ? '#000' : '#2c231c'; c.fillRect(x - 3, 0, 6, H); c.fillRect(x + W / 2 - 2, 40, 4, H); c.fillRect(x, 38, W, 4); c.fillRect(x, H - 8, W, 8);
    });
  };
  return glowAtNight(std({ map: canvasTexture(W * N, H, draw(false)), emissiveMap: canvasTexture(W * N, H, draw(true)), roughness: 0.14, metalness: 0.25, envMapIntensity: 1.1 }), 0xffffff, 1.0);
}
const shopGlass = shopFront();
const crestWall = towerWall('tower', 6, 0.65);   // its own sheet, six floors deep, so the lit flats do not repeat floor by floor
const neckGlass = glowAtNight(coatedGlass({ color: 0x4d5a5e, roughness: 0.06, mirror: 2.0 }), 0xffc078, 0.35);
const bronze = std({ vertexColors: true, roughness: 0.38, metalness: 0.65, envMapIntensity: 1.2 });
const cream = std({ vertexColors: true, roughness: 0.62 });
const warmLine = glowAtNight(std({ color: 0xe8d8b4, roughness: 0.35 }), 0xffc878, 1.5);

// a glass skin: the sky it mirrors is darker near the street and opens toward the top, and the slots sit in shade
function skin(ring, y0, y1, tileW, tileH, slots = false) {
  const STEPS = 6, pos = [], uv = [], col = [], idx = [];
  let along = 0;
  for (const s of sides(ring)) {
    const deep = slots && s.len < 4.5;
    for (let k = 0; k <= STEPS; k++) {
      const t = k / STEPS, y = y0 + (y1 - y0) * t, shade = (deep ? 0.4 : 1) * (0.72 + 0.6 * t);
      for (const e of [0, 1]) {
        pos.push(e ? s.x2 : s.x, y, e ? s.z2 : s.z);
        uv.push((along + e * s.len) / tileW, (y - y0) / tileH);
        col.push(shade, shade * (1 + 0.03 * t), shade * (1 + 0.06 * t));
      }
      if (k < STEPS) { const n = pos.length / 3 - 2; idx.push(n, n + 1, n + 3, n, n + 3, n + 2); }
    }
    along += s.len;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// letters on a wall: [x, y, z] is the middle, (nx, nz) the way it faces
function letters(text, w, h, [x, y, z], [nx, nz], colour, glow, font = '500 150px Georgia, "Times New Roman", serif') {
  const cw = 1024, ch = Math.round((1024 * h) / w), lines = text.split('\n');
  const tex = canvasTexture(cw, ch, (c) => {
    c.clearRect(0, 0, cw, ch);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = colour;
    const size = Math.floor((ch / lines.length) * 0.8);
    c.font = font.replace('150px', `${size}px`);
    c.letterSpacing = `${Math.round(size * 0.12)}px`;
    lines.forEach((l, i) => c.fillText(l, cw / 2 + size * 0.06, (ch * (i + 0.53)) / lines.length, cw * 0.96));
  }, { repeat: false });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glowAtNight(std({ map: tex, transparent: true, depthWrite: false, roughness: 0.5, emissiveMap: tex, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 0xffffff, glow));
  m.position.set(x, y, z);
  m.rotation.y = Math.atan2(nx, nz);
  return m;
}

const terraceMap = pavers(0xb9b0a0, 128, 64, 0.05, '#8d877c');
terraceMap.repeat.set(1 / 4.8, 1 / 2.4);
const terraceMat = std({ map: terraceMap, roughness: 0.85 });
const apronMap = pavers(0xc9c3b6, 128, 64, 0.04, '#9a9488');
apronMap.repeat.set(1 / 4.8, 1 / 2.4);
const apronMat = std({ map: apronMap, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });

// ---- the shared podium: a set-back ground floor of lit shops behind columns, three floors of glass over it, a planted roof ----
const GF = 5.6, POD = 19;
function podium(out, ring, hole, { fins = true, trim = DARK, apron = 4.2 } = {}) {
  const { g, solid, metal, lines, rails, bushes, flowers } = out;
  const back = inset(ring, 2.4), face = inset(ring, 0.3);
  g.add(shell(walls(back, 0, GF, 24, GF), shopGlass, false), shell(skin(face, GF, POD, 24, 4.45 * 8), podGlass));
  solid.push(ringSlab(inset(ring, -0.35), inset(ring, 2.5), GF + 0.45, 0.9, trim));                 // the deep band over the shops
  solid.push(ringSlab(inset(ring, -0.35), inset(ring, 0.9), POD + 1.0, 1.35, trim));               // the roof edge
  for (const k of [1, 2]) solid.push(ringSlab(inset(ring, 0.05), inset(ring, 0.5), GF + k * 4.45 + 0.2, 0.4, trim));
  lines.push(ribbon(inset(ring, -0.37), POD + 0.82, POD + 0.94), ribbon(inset(ring, 0.5), GF - 0.5, GF - 0.42));
  solid.push(ringSlab(ring, inset(ring, 2.5), 0.16, 0.2, 0xb8b2a4));
  g.add(shell(floor(inset(ring, -apron), 0.04, [inset(ring, 2.4)]), apronMat, false));
  g.add(shell(floor(inset(ring, 0.8), POD + 0.1, [hole]), terraceMat, false));
  rails.push(ribbon(inset(ring, 0.1), POD + 1.0, POD + 1.75));
  for (const s of sides(ring)) {
    if (s.len < 4) continue;
    const n = Math.max(1, Math.round(s.len / 8.4));
    for (let i = 0; i <= n; i++) { const [x, z] = beside(s, Math.min(s.len - 0.7, Math.max(0.7, (i * s.len) / n)), -0.7); metal.push(box(0.6, GF - 0.4, 0.6, BRONZE, x, (GF - 0.4) / 2, z, s.ry)); }
    const m = Math.floor(s.len / 1.25);                                                              // shop doors and panes: thin bronze uprights
    for (let i = 1; i < m; i += 2) { const [x, z] = beside(s, (i * s.len) / m, -2.34); metal.push(box(0.1, GF - 0.5, 0.16, BRONZE, x, (GF - 0.5) / 2, z, s.ry)); }
    if (fins) for (let i = 0; i <= m; i++) {                                                         // fins in groups, with open stretches between
      if (Math.floor(i / 9) % 3 === 2) continue;
      const [x, z] = beside(s, (i * s.len) / m, 0.02);
      metal.push(box(0.1, POD - GF - 1.0, 0.5, BRONZE, x, (POD + GF) / 2, z, s.ry));
    }
    // long raised beds and benches on the open part of the roof, two steps in from the edge
    for (let d = 7; d < s.len - 7; d += 9) {
      const [x, z] = beside(s, d, -4.6);
      if (inside(inset(hole, -1.6), x, z) || !inside(inset(ring, 3.4), x, z)) continue;
      solid.push(box(5.6, 0.55, 1.5, 0xcdc6b6, x, POD + 0.38, z, s.ry), box(2.0, 0.42, 0.5, 0x9a6b40, x + s.tx * 4.4, POD + 0.31, z + s.tz * 4.4, s.ry));
      for (let i = -2; i <= 2; i++) (Math.round(d / 9) % 2 ? bushes : flowers).push({ x: x + s.tx * i * 1.1, y: POD + 0.62, z: z + s.tz * i * 1.1, s: random.range(0.9, 1.25), ry: random() * 6 });
    }
    // the planted edge of the roof
    const b = Math.floor(s.len / 1.5);
    for (let i = 0; i <= b; i++) { const [x, z] = beside(s, (s.len * (i + 0.5)) / (b + 1), -1.6); (Math.floor(i / 6) % 4 === 1 ? flowers : bushes).push({ x, y: POD + 0.2, z, s: random.range(0.95, 1.45), ry: random() * 6 }); }
  }
}

// ---- an office tower: a neck set back over the podium, the glass shaft with its slots, fins, a glass crown and a plant deck ----
function office(out, plan, { y1, glass, tileH, finStep, finOut, finColour }) {
  const { g, metal, solid, lines } = out;
  const ring = orient(plan), neck = inset(ring, 1.6), y0 = POD + 3.2, crown = 5.2;
  g.add(shell(walls(neck, POD, y0, 6, 3.2), neckGlass, false), shell(skin(ring, y0, y1 + crown, 24, tileH * 8, true), glass));
  solid.push(ringSlab(inset(ring, -0.15), neck, y0 + 0.15, 0.4, DARK));
  lines.push(ribbon(inset(ring, 0.6), y0 - 0.32, y0 - 0.24));
  g.add(shell(floor(inset(ring, 0.05), y1, []), terraceMat, false));
  solid.push(ringSlab(inset(ring, -0.12), inset(ring, 0.45), y1 + crown + 0.3, 0.5, DARK));
  lines.push(ribbon(inset(ring, -0.16), y1 + crown - 0.06, y1 + crown + 0.1));
  const inner = skin(inset(ring, 0.4).slice().reverse(), y1, y1 + crown, 24, tileH * 8);               // the inside of the crown, seen from above
  g.add(shell(inner, glass, false));
  for (const s of sides(ring)) {
    if (s.len < 4.5) continue;
    const n = Math.round(s.len / finStep);
    for (let i = 0; i <= n; i++) { const [x, z] = beside(s, Math.min(s.len - 0.06, Math.max(0.06, (i * s.len) / n)), finOut / 2); metal.push(box(0.15, y1 + crown - y0, finOut, finColour, x, (y0 + y1 + crown) / 2, z, s.ry)); }
  }
}
// cooling towers, a lift house and a cleaning crane on an office roof
function plantDeck(out, at, y) {
  out.solid.push(box(13, 3.6, 9, 0xb9b6ad, ...put3(at(0, 0), y + 1.8), RY));
  for (let i = 0; i < 4; i++) { const p = at(-9 + i * 6, 9.5); out.solid.push(box(4.2, 2.6, 3.6, 0x9aa0a2, ...put3(p, y + 1.5), RY), cyl(1.3, 1.3, 0.5, 0x5c6266, p[0], y + 3.0, p[1], 18)); }
  const c = at(11, -7);
  out.solid.push(box(2.2, 2.4, 2.2, 0xd8d2c4, ...put3(c, y + 1.2), RY), box(11, 0.5, 0.6, 0xd8d2c4, ...put3(at(8, -7), y + 2.9), RY));
}
const put3 = ([x, z], y) => [x, y, z];

export function metropole(onRoad = () => false) {
  const g = new THREE.Group();
  const out = { g, solid: [], metal: [], lines: [], rails: [], bushes: [], flowers: [], creamy: [] };
  const roofTrees = [];
  const hall = orient(HALLMARK), mett = orient(METT), crest = orient(CREST);

  // ---- 1 The Hallmark: 30 floors ----
  {
    const at = frame(466, 221), y1 = POD + 3.2 + 26 * 4.05;
    const plan = [[-23, -17], [2, -17], [2, -14.4], [5.5, -14.4], [5.5, -17], [23, -17], [23, 17], [5.5, 17], [5.5, 14.4], [2, 14.4], [2, 17], [-23, 17], [-23, 4.5], [-20.6, 4.5], [-20.6, 1], [-23, 1]].map(([a, b]) => at(a, b));
    podium(out, hall, inset(orient(plan), 1.7));
    office(out, plan, { y1, glass: hallGlass, tileH: 4.05, finStep: 3, finOut: 0.45, finColour: 0x7d8f9b });
    plantDeck(out, at, y1);
    // a thin line of light down each slot
    for (const [a, b] of [[3.75, -14.5], [3.75, 14.5], [-20.7, 2.75]]) { const [x, z] = at(a, b); out.lines.push(strip(0.18, y1 - POD - 6, 0.18, x, (y1 + POD + 6) / 2, z)); }
    // the name: gold on a bronze lattice at the top corner, toward the river and toward the bridge road
    const river = [-U[0], -U[1]], road = V;
    for (const [p, q, n] of [[at(-23.75, -8), at(-24.1, -8), river], [at(-14, 17.75), at(-14, 18.1), road]]) {
      out.metal.push(box(13, 8.4, 0.3, BRONZE, p[0], y1 - 2.2, p[1], Math.atan2(n[0], n[1])));
      for (let i = -6; i <= 6; i++) out.metal.push(box(0.14, 8.4, 0.5, 0x8a6446, p[0] + n[1] * i, y1 - 2.2, p[1] - n[0] * i, Math.atan2(n[0], n[1])));
      g.add(letters('THE\nHALLMARK', 11.4, 5.4, [q[0], y1 - 2.2, q[1]], n, '#f2cf7c', 1.5));
    }
    // the drop-off canopy on the bridge road, on bronze posts, with the name over it
    const c0 = frame(470.7, 223.4);
    const [cx, cz] = c0(-6, 23.2);
    out.metal.push(box(26, 0.55, 7.2, BRONZE, cx, GF + 0.1, cz, RY), box(26.4, 0.2, 7.6, 0x8a6446, cx, GF + 0.46, cz, RY));
    for (let i = 0; i < 4; i++) { const [x, z] = c0(-17.4 + i * 7.6, 25.9); out.metal.push(cyl(0.2, 0.2, GF - 0.2, BRONZE, x, (GF - 0.2) / 2, z, 14)); }
    for (let i = -3; i <= 3; i++) { const [x, z] = c0(-6 + i * 3.6, 23.4); out.lines.push(strip(0.14, 0.06, 5.6, x, GF - 0.2, z, RY)); }
    const [sx, sz] = c0(-6, 27.05); g.add(letters('THE HALLMARK', 16, 1.5, [sx, GF + 1.35, sz], road, '#f2cf7c', 1.3));
    for (const [a, b] of [[28, -12], [28, 0], [27, 12], [33, -6], [33, 7]]) { const [x, z] = at(a + 1, b); if (inside(inset(hall, 3), x, z)) roofTrees.push({ x, y: POD + 0.1, z, s: random.range(0.6, 0.8), ry: random() * 6 }); }
  }

  // ---- 2 The METT: 23 floors, lower and slimmer, a step down at the boulevard end ----
  {
    const at = frame(509.2, 175.2), y1 = POD + 3.2 + 19 * 4.05;
    const plan = [[-21, -12.6], [6, -12.6], [6, -10.6], [9, -10.6], [9, -12.6], [21, -12.6], [21, 12.6], [-4, 12.6], [-4, 10.6], [-7, 10.6], [-7, 12.6], [-21, 12.6]].map(([a, b]) => at(a, b));
    podium(out, mett, inset(orient(plan), 1.7), { apron: 2.6 });
    office(out, plan, { y1, glass: mettGlass, tileH: 4.05, finStep: 3.0, finOut: 0.35, finColour: 0x8a999d });
    plantDeck(out, (a, b) => at(a * 0.85, b * 0.72), y1);
    for (const [a, b] of [[7.5, -10.7], [-5.5, 10.7]]) { const [x, z] = at(a, b); out.lines.push(strip(0.16, y1 - POD - 6, 0.16, x, (y1 + POD + 6) / 2, z)); }
    const [bx, bz] = at(-21.5, 0); out.metal.push(box(0.3, 4.4, 19, 0x2b3236, bx, y1 + 2.5, bz, RY));
    const [nx, nz] = at(-21.95, 0); g.add(letters('THE METT', 17, 3.2, [nx, y1 + 2.5, nz], [-U[0], -U[1]], '#f4efe6', 1.4, '400 150px "Helvetica Neue", Arial, sans-serif'));
    for (const [a, b] of [[29, -10], [31, 2], [28, 12]]) { const [x, z] = at(a, b); if (inside(inset(mett, 2), x, z)) roofTrees.push({ x, y: POD + 0.1, z, s: 0.65, ry: random() * 6 }); }
  }

  // ---- 3 The Crest: 24 floors of flats in three blocks, the tallest toward the river ----
  {
    const at = frame(536, 123), F = 3.45, BAY = 4.5;
    // [from, to, half depth, floors over the podium]
    const blocks = [[-27, -11, 13.4, 20], [-11, 8, 12, 19], [8, 26, 12.8, 18]];
    podium(out, crest, orient([at(-25, -11), at(24, -11), at(24, 11), at(-25, 11)]), { fins: false, trim: 0x3a3d40, apron: 2.4 });
    const decks = [], glassRails = [], pots = [];
    for (const [a0, a1, hd, floors] of blocks) {
      const top = POD + floors * F, ring = orient([at(a0 + 0.3, -hd + 1.3), at(a1 - 0.3, -hd + 1.3), at(a1 - 0.3, hd - 1.3), at(a0 + 0.3, hd - 1.3)]);
      g.add(shell(walls(ring, POD, top, 3.6 * 8, F * 6), crestWall));
      const n = Math.round((a1 - a0) / BAY), w = (a1 - a0) / n, mid = (a0 + a1) / 2;
      for (const s of [-1, 1]) {
        // full-height cream piers, thick at the edges of each block
        for (let i = 0; i <= n; i++) {
          const edge = i === 0 || i === n, pw = edge ? 1.5 : 0.75, a = a0 + i * w + (i === 0 ? pw / 2 : i === n ? -pw / 2 : 0);
          const [x, z] = at(a, s * (hd - 0.75));
          out.creamy.push(box(pw, top - POD + (edge ? 1.2 : 0), 1.7, CREAM, x, (top + POD + (edge ? 1.2 : 0)) / 2, z, RY));
        }
        for (let f = 1; f < floors; f++) {
          const y = POD + f * F;
          for (let i = 0; i < n; i++) {
            const [x, z] = at(a0 + (i + 0.5) * w, s * (hd - 0.55));
            const long = (i + (a0 < 0 ? 0 : 1)) % 2 === 0;                                           // deep balconies in every other bay, shallow ledges between
            decks.push({ x: long ? x : at(a0 + (i + 0.5) * w, s * (hd - 0.9))[0], y: y + 0.1, z: long ? z : at(a0 + (i + 0.5) * w, s * (hd - 0.9))[1], ry: RY, sx: w - 0.5, sy: 0.26, sz: long ? 1.9 : 0.9 });
            if (!long) continue;
            const [rx, rz] = at(a0 + (i + 0.5) * w, s * (hd + 0.36));
            glassRails.push({ x: rx, y: y + 0.75, z: rz, ry: RY, sx: w - 0.6, sy: 1.05, sz: 0.05 });
            if (random() < 0.3) { const [px, pz] = at(a0 + (i + 0.25 + random() * 0.5) * w, s * (hd + 0.05)); pots.push({ x: px, y: y + 0.2, z: pz, s: random.range(0.5, 0.75), ry: random() * 6 }); }
          }
        }
      }
      // the crown: a dark bronze frame standing over the roof, open at the sides, a light under its lip
      const roofRing = orient([at(a0 + 0.1, -hd), at(a1 - 0.1, -hd), at(a1 - 0.1, hd), at(a0 + 0.1, hd)]);
      g.add(shell(floor(roofRing, top + 0.05), terraceMat, false));
      out.metal.push(ringSlab(inset(roofRing, -0.4), inset(roofRing, 1.5), top + 4.6, 0.5, BRONZE));
      for (const s of sides(roofRing)) { const k = Math.max(2, Math.round(s.len / 4.5)); for (let i = 0; i <= k; i++) { const [x, z] = beside(s, Math.min(s.len - 0.3, Math.max(0.3, (i * s.len) / k)), -0.35); out.metal.push(box(0.4, 4.3, 0.5, BRONZE, x, top + 2.1, z, s.ry)); } }
      out.lines.push(ribbon(inset(roofRing, -0.42), top + 4.18, top + 4.28));
      out.solid.push(box((a1 - a0) * 0.5, 3.1, 8, 0xd8d2c4, ...put3(at(mid, 0), top + 1.6), RY));
      const rr = inset(roofRing, 1.9);
      for (const s of sides(rr)) for (let d = 1.2; d < s.len; d += 2.2) { const [x, z] = beside(s, d, 0); out.bushes.push({ x, y: top + 0.1, z, s: random.range(0.7, 1.05), ry: random() * 6 }); }
    }
    // the river end of the tall block: cream walls either side of a glass strip with short balconies
    const [a0, , hd, floors] = blocks[0], top = POD + floors * F;
    for (const b of [-1, 1]) { const [x, z] = at(a0 - 0.15, b * (hd - 3.4)); out.creamy.push(box(0.9, top - POD + 1.2, 6.2, CREAM, x, (top + POD + 1.2) / 2, z, RY)); }
    for (const b of [-1, 1]) { const [x, z] = at(26.15, b * (12.8 - 3.2)); const t2 = POD + 18 * F; out.creamy.push(box(0.9, t2 - POD + 1.2, 5.8, CREAM, x, (t2 + POD + 1.2) / 2, z, RY)); }
    // those end walls are not blank: a column of tall windows in bronze frames, a full-height groove and a joint at every floor
    const panes = [];
    for (const [e, n, half] of [[a0 - 0.6, floors, hd], [26.6, 18, 12.8]]) for (const b of [-1, 1]) {
      const y1 = POD + n * F, side = Math.sign(e), [gx, gz] = at(e, b * (half - 4.9));
      out.metal.push(box(0.08, y1 - POD + 1, 0.35, 0x8d7a64, gx, (y1 + POD + 1) / 2, gz, RY));
      for (let f = 0; f < n; f++) {
        const [wx, wz] = at(e, b * (half - 2.5)), [px, pz] = at(e + side * 0.07, b * (half - 2.5)), [jx, jz] = at(e, b * (half - 3.3));
        out.metal.push(box(0.16, 2.5, 1.9, BRONZE, wx, POD + f * F + 1.75, wz, RY), box(0.05, 0.07, 5.6, 0xb9ab94, jx, POD + (f + 1) * F, jz, RY));
        panes.push({ x: px, y: POD + f * F + 1.75, z: pz, ry: RY, sx: 0.08, sy: 2.3, sz: 1.7, lit: random() < 0.4 });
      }
    }
    for (const on of [true, false]) g.add(instances(new THREE.BoxGeometry(1, 1, 1), on ? glowAtNight(coatedGlass({ color: 0x4f7488, roughness: 0.05, mirror: 2.4 }), 0xffd9a0, 0.9) : coatedGlass({ color: 0x48697c, roughness: 0.05, mirror: 2.4 }), panes.filter((q) => q.lit === on), false));
    for (let f = 1; f < floors; f++) {
      const y = POD + f * F, [x, z] = at(a0 - 0.5, 0), [rx, rz] = at(a0 - 1.25, 0);
      decks.push({ x, y: y + 0.1, z, ry: RY, sx: 1.6, sy: 0.26, sz: 7.2 });
      glassRails.push({ x: rx, y: y + 0.75, z: rz, ry: RY, sx: 0.05, sy: 1.05, sz: 7.0 });
    }
    const cube = new THREE.BoxGeometry(1, 1, 1);
    g.add(instances(cube, std({ color: 0xddd5c6, roughness: 0.65 }), decks), instances(cube, railMat, glassRails, false));
    out.bushes.push(...pots);
    const [nx, nz] = at(-35.45, 0); g.add(letters('THE CREST', 13, 1.5, [nx, GF + 0.05, nz], [-U[0], -U[1]], '#f4efe6', 1.2));
    // the garden floor: trees round a pool deck at the river end
    for (const [a, b] of [[-31, -16], [-31, 15], [-20, -17.5], [-8, 17.5], [4, -17.5], [16, 17.5], [30, -14], [30, 13]]) { const [x, z] = at(a, b); roofTrees.push({ x, y: POD + 0.1, z, s: random.range(0.55, 0.75), ry: random() * 6 }); }
  }

  // ---- the ground: street trees and a planted forecourt, always clear of the roads and the buildings ----
  const all = [hall, mett, crest], trees = [];
  const door = frame(470.7, 223.4)(-6, 26), atDoor = (x, z) => Math.abs((x - door[0]) * U[0] + (z - door[1]) * U[1]) < 16.5 && Math.abs((x - door[0]) * V[0] + (z - door[1]) * V[1]) < 8;   // The Hallmark's canopy stays clear
  const free = (x, z, pad) => !onRoad(x, z, pad) && !atDoor(x, z) && !all.some((r) => inside(inset(r, -2.2), x, z)) && !trees.some((t) => Math.hypot(t.x - x, t.z - z) < 7);
  for (const ring of all) for (const s of sides(ring)) {
    if (s.len < 10) continue;
    const n = Math.floor(s.len / 10);
    for (let i = 0; i < n; i++) {
      const [x, z] = beside(s, ((i + 0.5) * s.len) / n, 3.6);
      if (free(x, z, 1.6)) trees.push({ x, z, ry: random() * 6, s: random.range(0.95, 1.3) });
    }
    // clipped hedge and one colour of flowers along the kerb side of the paving
    for (let d = 1; d < s.len - 1; d += 1.5) {
      const [x, z] = beside(s, d, 5.2), [fx, fz] = beside(s, d, 6.1);
      if (atDoor(x, z)) continue;
      if (free(x, z, 1.2) || trees.some((t) => Math.hypot(t.x - x, t.z - z) < 7) && !onRoad(x, z, 1.2) && !all.some((r) => inside(inset(r, -2.2), x, z))) { out.bushes.push({ x, y: 0.02, z, s: random.range(1.1, 1.4), ry: random() * 6 }); if (!onRoad(fx, fz, 1.2) && !all.some((r) => inside(inset(r, -1), fx, fz))) out.flowers.push({ x: fx, y: 0.02, z: fz, s: random.range(1.0, 1.35), ry: random() * 6 }); }
    }
  }
  // the lawn between The METT, The Crest and the street behind The Galleria
  for (let i = 0; i < 60; i++) { const t = random(), x = 466 + t * 32 + random.range(-5, 5), z = 166 - t * 42 + random.range(-5, 5); const ry = random() * 6, s = random.range(1.0, 1.35); if (free(x, z, 3) && !inMetroGarden(x, z) && !trees.some((t) => Math.hypot(t.x - x, t.z - z) < 8.5)) trees.push({ x, z, ry, s }); }
  for (const k of ['bushes', 'flowers']) out[k] = out[k].filter((p) => p.y > 1 || !inMetroGarden(p.x, p.z));
  g.add(metroGarden());
  for (let i = trees.length - 1; i >= 0; i--) if (inMetroGarden(trees[i].x, trees[i].z, 1.8)) trees.splice(i, 1);
  g.add(plant(shadeTree(97, [0x4a9a22, 0x6aa828]), trees, false));
  if (roofTrees.length) g.add(plant(youngTree(98), roofTrees, false));

  const add = (list, mat, cast = true) => { if (list.length) g.add(shell(flat(list), mat, cast)); };
  add(out.solid, slabMat); add(out.metal, bronze); add(out.creamy, cream); add(out.lines, warmLine, false);
  if (out.rails.length) g.add(new THREE.Mesh(flat(out.rails), railMat));
  const small = new THREE.Group();
  small.userData.noMirror = true;
  small.add(instances(shrub(141, [0x4f9a28, 0x66aa2c, 0x7fb432]), leafMaterial, out.bushes, false), instances(flowerClump(143, 0xf47a6a), leafMaterial, out.flowers, false));
  g.add(small);
  return g;
}
// a bar of light: only positions and normals, like the ribbons it is merged with
function strip(w, h, d, x, y, z, ry = 0) {
  const b = box(w, h, d, 0xffffff, x, y, z, ry);
  b.deleteAttribute('color');
  return b;
}
