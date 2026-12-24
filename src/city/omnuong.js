// OM Nướng Ba Son, from the user's photos (Dec 2026) and the Google Maps satellite view.
// A giant white umbrella: a round membrane (~34 m across) with radial seams, rising from a low silver
// tube rim to a soft crown, on slender leaning silver struts and a central mast. Underneath and around it:
// smooth pale concrete paths curving through grey gravel, long dark timber tables with benches and a
// charcoal grill on each, crape myrtles in purple bloom, terracotta pots of white flowers, pedestal fans,
// warm lamp posts. At the entrance by the riverside path: big marquee letters "OM" lined with warm bulbs,
// on a dark timber base with white "NƯỚNG" letters, in tall grass.
// The second canopy beside it is Sunday Game's, built the same way but smaller.
import * as THREE from 'three';
import { v3, box, cyl, rod, merge, mesh, solid, instances, canvasTexture, rng, distToLine, paint } from './kit.js';
import { boostAtNight } from './paint.js';
import { lightPools } from './glow.js';
import { youngTree, grassTuft, plant, grassMaterial, shrub, leafMaterial } from './plants.js';
import { ROAD, underBridge, OM_SIGN, OM_CRESCENT, inCrescent, SUNDAY } from './layout.js';

const SILVER = 0xd5dbe0, TIMBER = 0x4a3222, DARKWOOD = 0x3a271b;
const steel = new THREE.MeshStandardMaterial({ color: SILVER, metalness: 0.85, roughness: 0.25 });
const membrane = boostAtNight(new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.6, side: THREE.DoubleSide, emissive: 0xffd9a0, emissiveIntensity: 0.16 }), 0.16, 0.5); // lit from inside after dark
// the light is not even: bright by the rim lamps and the mast, dimmer along the seams between the cloth panels
membrane.onBeforeCompile = (shader) => {
  shader.vertexShader = 'varying vec2 vCloth;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vCloth = uv;');
  shader.fragmentShader = 'varying vec2 vCloth;\n' + shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    float panel = sin(3.14159 * fract(vCloth.x)), lampRing = pow(vCloth.y, 5.0), mastGlow = exp(-vCloth.y * 6.0);
    totalEmissiveRadiance *= (0.2 + 1.15 * lampRing * (0.55 + 0.45 * panel) + 0.55 * mastGlow) * (0.62 + 0.38 * smoothstep(0.0, 0.35, panel));`);
};
membrane.customProgramCacheKey = () => 'cloth-lit-from-inside';

// height of the membrane at polar (a, u), u = 0 at the crown, 1 at the rim
function canopyPoint(t, gores, eave, rise, a, u) {
  const lobe = Math.sin((a * gores) / 2) ** 2;          // 0 on a seam, 1 mid-panel
  const r = t.r * u * (1 - 0.01 * lobe * u);            // a barely scalloped edge
  // a full, smooth dome (photo 1): steep near the rim, broad and round over the top; the panels are
  // tensioned almost flat between seams, so only a whisper of sag
  const y = eave + rise * Math.pow(1 - Math.pow(u, 2.4), 0.62) - 0.1 * lobe * Math.sin(Math.PI * u) * u;
  return v3(t.x + Math.cos(a) * r, y, t.z + Math.sin(a) * r);
}

function canopy(t, gores, eave, rise) {
  const nu = gores * 16, nv = 40, pos = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const p = canopyPoint(t, gores, eave, rise, (i / nu) * Math.PI * 2, 0.03 + (j / nv) * 0.97);
    pos.push(p.x, p.y, p.z); uv.push(i / 16, 0.03 + (j / nv) * 0.97);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const skin = new THREE.Mesh(geo, membrane);
  skin.castShadow = skin.receiveShadow = true;

  // rim tube, seam cables on top, leaning struts, central mast and crown ring
  const rim = [], parts = [];
  const N = gores * 12;
  for (let i = 0; i < N; i++) {
    const p = canopyPoint(t, gores, eave, rise, (i / N) * Math.PI * 2, 1), q = canopyPoint(t, gores, eave, rise, ((i + 1) / N) * Math.PI * 2, 1);
    rim.push(rod(p, q, 0.13, 0.13, SILVER, 8));
  }
  for (let k = 0; k < gores; k++) {
    const a = (k / gores) * Math.PI * 2;
    for (let j = 0; j < 12; j++) {
      const p = canopyPoint(t, gores, eave, rise, a, 0.05 + (j / 12) * 0.95), q = canopyPoint(t, gores, eave, rise, a, 0.05 + ((j + 1) / 12) * 0.95);
      p.y += 0.03; q.y += 0.03;
      rim.push(rod(p, q, 0.025, 0.025, 0xe8ebee, 4));
    }
    // strut: foot 2.6 m inside the rim and a little to one side, head at the rim on the seam
    const head = canopyPoint(t, gores, eave, rise, a, 1);
    const fa = a + 0.06, fr = t.r - 2.6;
    const foot = v3(t.x + Math.cos(fa) * fr, 0, t.z + Math.sin(fa) * fr);
    rim.push(rod(foot, head, 0.11, 0.09, SILVER, 10));
    parts.push(box(0.6, 0.12, 0.6, 0x8d8f90, foot.x, 0.06, foot.z), cyl(0.16, 0.16, 0.3, 0x8d8f90, foot.x, 0.2, foot.z, 10));
    // a warm lamp at each strut head, shining down on the tables
    rim.push(cyl(0.09, 0.14, 0.18, 0x2c2c2c, head.x - Math.cos(a) * 0.4, head.y - 0.25, head.z - Math.sin(a) * 0.4, 10));
  }
  rim.push(cyl(0.22, 0.28, eave + rise, SILVER, t.x, (eave + rise) / 2, t.z, 14), cyl(0.9, 0.9, 0.22, SILVER, t.x, eave + rise + 0.05, t.z, 20));
  const warm = [];
  for (let k = 0; k < gores; k++) {
    const a = (k / gores) * Math.PI * 2, head = canopyPoint(t, gores, eave, rise, a, 1);
    warm.push(cyl(0.08, 0.08, 0.03, 0xffffff, head.x - Math.cos(a) * 0.4, head.y - 0.35, head.z - Math.sin(a) * 0.4, 10));
  }
  const g = new THREE.Group();
  g.add(skin, new THREE.Mesh(merge(rim), steel), mesh(merge(parts)),
    new THREE.Mesh(merge(warm), new THREE.MeshStandardMaterial({ color: 0xfff3d6, emissive: 0xffc977, emissiveIntensity: 2.2 })));
  return g;
}

// ground under and round a canopy: grey gravel, a pale concrete loop path and a path out to the entrance
function grounds(t, entryAngle, lift = 0) {
  const gravel = canvasTexture(256, 256, (c, w, h) => {
    c.fillStyle = '#9b978f'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = ['#b5b1a8', '#87837b', '#a8a49b', '#c4c0b7', '#77746d'][i % 5];
      c.beginPath(); c.arc(Math.random() * w, Math.random() * h, 0.6 + Math.random() * 1.4, 0, 7); c.fill();
    }
  });
  gravel.repeat.set(t.r / 1.5, t.r / 1.5);
  const g = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CircleGeometry(t.r + 4.5, 64).rotateX(-Math.PI / 2).translate(t.x, 0.07 + lift, t.z), new THREE.MeshStandardMaterial({ map: gravel, roughness: 1 }));
  const concrete = new THREE.MeshStandardMaterial({ color: 0xdcd7cd, roughness: 0.85 });
  const loop = new THREE.Mesh(new THREE.RingGeometry(t.r * 0.52, t.r * 0.52 + 2.6, 72).rotateX(-Math.PI / 2).translate(t.x, 0.095, t.z), concrete);
  const hub = new THREE.Mesh(new THREE.CircleGeometry(2.6, 32).rotateX(-Math.PI / 2).translate(t.x, 0.095, t.z), concrete);
  const len = t.r + 4.5, cx = t.x + Math.cos(entryAngle) * len / 2, cz = t.z + Math.sin(entryAngle) * len / 2;
  const spoke = new THREE.Mesh(new THREE.PlaneGeometry(2.8, len).rotateX(-Math.PI / 2).rotateY(-entryAngle + Math.PI / 2).translate(cx, 0.092, cz), concrete);
  for (const m of [disc, loop, hub, spoke]) { m.receiveShadow = true; g.add(m); }
  return g;
}

// the big "OM" marquee letters with bulbs, on a timber base reading NƯỚNG
function omSign(x, z, ry) {
  const g = new THREE.Group();
  const frame = new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.6 });
  const face = new THREE.MeshStandardMaterial({ color: 0xd9a35a, roughness: 0.5, emissive: 0x7a4a18, emissiveIntensity: 0.25 });
  const H = 2.6, D = 0.45;
  // O: a thick ring; M: an extruded outline
  const o = new THREE.Shape(); o.absarc(0, 0, H / 2, 0, Math.PI * 2, false);
  const hole = new THREE.Path(); hole.absarc(0, 0, H / 2 - 0.42, 0, Math.PI * 2, true); o.holes.push(hole);
  const w = 2.3, s = 0.42;
  const m = new THREE.Shape([[0, 0], [s, 0], [s, H - 0.9], [w / 2, H * 0.42], [w - s, H - 0.9], [w - s, 0], [w, 0], [w, H], [w - s, H], [w / 2, H * 0.62], [s, H], [0, H]].map(([a, b]) => new THREE.Vector2(a, b)));
  const ex = (shape) => new THREE.ExtrudeGeometry(shape, { depth: D, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1, curveSegments: 28 });
  const O = new THREE.Mesh(ex(o).translate(-1.75, 1.05 + H / 2, -D / 2), [face, frame]);
  const M = new THREE.Mesh(ex(m).translate(-0.3, 1.05, -D / 2), [face, frame]);
  // bulbs along the letters' centrelines, on the front face
  const bulbs = [];
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, r = H / 2 - 0.21; bulbs.push(v3(-1.75 + Math.cos(a) * r, 1.05 + H / 2 + Math.sin(a) * r, D / 2 + 0.05)); }
  const mLine = [[s / 2, 0.15], [s / 2, H - 0.2], [w / 2, H * 0.52], [w - s / 2, H - 0.2], [w - s / 2, 0.15]];
  for (let k = 1; k < mLine.length; k++) {
    const [ax, ay] = mLine[k - 1], [bx, by] = mLine[k], n = Math.round(Math.hypot(bx - ax, by - ay) / 0.32);
    for (let i = 0; i < n; i++) bulbs.push(v3(-0.3 + ax + (bx - ax) * i / n, 1.05 + ay + (by - ay) * i / n, D / 2 + 0.05));
  }
  const bulbMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 8, 6), new THREE.MeshStandardMaterial({ color: 0xfff4d8, emissive: 0xffc35a, emissiveIntensity: 2.2 }), bulbs.length);
  bulbs.forEach((p, i) => bulbMesh.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p.x, p.y, p.z)));
  // base with NƯỚNG
  const word = canvasTexture(1024, 192, (c, W, Hh) => {
    c.fillStyle = '#2e1f15'; c.fillRect(0, 0, W, Hh);
    for (let i = 0; i < 12; i++) { c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(0, i * 16, W, 1); }
    c.fillStyle = '#fff6e6'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '600 120px "Helvetica Neue", Arial, sans-serif';
    const letters = 'NƯỚNG'.split(''); letters.forEach((ch, i) => c.fillText(ch, W * (0.14 + i * 0.18), Hh * 0.56));
  }, { repeat: false });
  const baseMat = new THREE.MeshStandardMaterial({ color: DARKWOOD, roughness: 0.7 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.0, 0.8), [baseMat, baseMat, baseMat, baseMat, new THREE.MeshStandardMaterial({ map: word, emissive: 0xffffff, emissiveMap: word, emissiveIntensity: 0.45 }), baseMat]);
  base.position.set(0, 0.5, 0.05);
  for (const part of [O, M, base]) { part.castShadow = true; g.add(part); }
  g.add(bulbMesh);
  g.position.set(x, 0, z);
  g.rotation.y = ry;
  return g;
}

// a box turned about its own vertical axis (ry) and then tilted about its own x (tilt): roof slopes, boards
function tbox(w, h, d, color, x, y, z, ry, tilt = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tilt, ry, 0, 'YXZ')).setPosition(x, y, z));
  return paint(g, color);
}
const glowMat = (color, k = 1.2) => new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: color, emissiveIntensity: k });
function labelMat(text, bg, fg, w = 512, h = 128, font = 'bold 72px "Helvetica Neue", Arial, sans-serif', glow = 0.4) {
  const map = canvasTexture(w, h, (c) => {
    c.fillStyle = bg; c.fillRect(0, 0, w, h);
    c.fillStyle = fg; c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, w / 2, h * 0.55, w * 0.92);
  }, { repeat: false });
  return new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: glow, roughness: 0.6 });
}
function menuMat() {
  const map = canvasTexture(256, 160, (c, w, h) => {
    c.fillStyle = '#1e2420'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#f2e6c8'; c.font = 'bold 22px "Helvetica Neue", Arial'; c.fillText('MENU', 14, 28);
    c.fillStyle = 'rgba(242,230,200,0.75)';
    for (let i = 0; i < 6; i++) { c.fillRect(14, 44 + i * 18, 90 + (i * 37) % 60, 5); c.fillRect(150, 44 + i * 18, 30, 5); c.fillRect(196, 44 + i * 18, 30, 5); }
    c.fillStyle = '#d9a35a'; c.fillRect(w - 70, 10, 56, 26);
  }, { repeat: false });
  return new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.5 });
}

// the crescent of low kitchen and coffee rooms round OM's east side (photo 3, satellite): sand render with a
// darker plinth, a dark timber shopfront band, bays that are either open counters (warm-lit, menu board,
// pendant lamps, counter with cups) or closed timber-slat walls; pale roof with parapet, AC units and a
// teal awning ring toward the canopy rim; timber-clad end walls with an OM plaque; pots along the back
function crescent(t) {
  const { from, to, inner, outer } = OM_CRESCENT, r0 = t.r + inner, r1 = t.r + outer, H = 3.3;
  const parts = [], lit = [], panes = [], menus = [], plaques = [], vines = [], steps = 30;
  const g = new THREE.Group();
  const P = (a, r, y) => [t.x + Math.cos(a) * r, y, t.z + Math.sin(a) * r];
  for (let i = 0; i < steps; i++) {
    const a0 = from + (to - from) * (i / steps), a1 = from + (to - from) * ((i + 1) / steps), am = (a0 + a1) / 2;
    const rm = (r0 + r1) / 2, len = (a1 - a0) * r1 + 0.05, lenIn = (a1 - a0) * r0 + 0.03;
    parts.push(box(r1 - r0 - 0.6, H, len, 0xd9c4a2, ...P(am, rm + 0.3, H / 2), -am));             // body, set back from the front
    parts.push(box(r1 - r0 + 0.1, 0.35, len, 0xb9a283, ...P(am, rm, 0.175), -am));                  // plinth
    parts.push(box(r1 - r0 + 0.3, 0.12, len + 0.02, 0xeee8dc, ...P(am, rm, H + 0.06), -am), box(0.15, 0.45, len, 0xe2dccd, ...P(am, r1, H + 0.22), -am)); // roof + parapet
    parts.push(box(0.2, 0.5, lenIn, 0x3a271b, ...P(am, r0 + 0.25, H - 0.3), -am));                  // timber fascia band
    const open = i % 3 !== 1;
    if (open) {
      lit.push(box(0.04, 2.3, lenIn * 0.9, 0xffffff, ...P(am, r0 + 0.56, 1.5), -am));                 // warm-lit back of the bay
      parts.push(box(0.6, 1.0, lenIn * 0.86, 0x4a3222, ...P(am, r0 + 0.35, 0.5), -am), box(0.7, 0.05, lenIn * 0.9, 0xb8875a, ...P(am, r0 + 0.35, 1.03), -am)); // counter
      for (const k of [-0.3, 0.3]) { const [x, , z] = P(am + k * (a1 - a0), r0 + 0.35, 0); parts.push(cyl(0.05, 0.04, 0.12, 0xf4f1ea, x, 1.12, z, 8)); lit.push(cyl(0.09, 0.07, 0.12, 0xffffff, x, 2.4, z, 10)); parts.push(cyl(0.008, 0.008, 0.5, 0x222222, x, 2.7, z, 4)); }
      if (i % 3 === 0) menus.push(tbox(0.04, 0.62, Math.min(1.0, lenIn * 0.8), 0xffffff, ...P(am, r0 + 0.52, 2.25), -am));
    } else {
      for (let k = 0; k < 7; k++) { const [x, , z] = P(a0 + (a1 - a0) * (k + 0.5) / 7, r0 + 0.32, 0); parts.push(box(0.06, 2.4, 0.09, 0x5b3b26, x, 1.4, z, -am)); }
    }
    if (i % 5 === 2) parts.push(box(1.0, 0.6, 0.7, 0xdedede, ...P(am, rm + 0.8, H + 0.42), -am), cyl(0.22, 0.22, 0.04, 0x555555, ...P(am, rm + 0.8, H + 0.73), 14)); // AC units
    parts.push(box(inner + 0.4, 0.05, len, 0x5fa99a, ...P(am, r0 - inner / 2, 2.95), -am));          // awning
    // the back of the rooms (it was one blank wall): kitchen windows under small striped awnings, timber trellis with climbers, lamps, a door
    const back = (w, h, d, col, r, y, o = 0) => { const q = am + o / r1; return tbox(w, h, d, col, ...P(q, r, y), -q); };
    if (i === 14) parts.push(back(0.1, 2.3, 1.2, 0x3a271b, r1 + 0.03, 1.35), back(0.06, 2.1, 1.0, 0x6b4630, r1 + 0.08, 1.3), back(0.1, 0.05, 0.2, 0xd0b070, r1 + 0.13, 1.25, 0.35), back(0.9, 0.07, 1.6, 0x5fa99a, r1 + 0.45, 2.65));
    else if (i % 4 === 3) {
      parts.push(back(0.12, 1.2, 1.36, 0x3a271b, r1 + 0.02, 1.75)); panes.push(back(0.03, 1.02, 1.16, 0xffffff, r1 + 0.08, 1.75));
      parts.push(back(0.05, 1.04, 0.05, 0x3a271b, r1 + 0.1, 1.75), back(0.05, 0.05, 1.18, 0x3a271b, r1 + 0.1, 1.95), back(0.26, 0.06, 1.5, 0xeee8dc, r1 + 0.1, 1.12));
      for (let k = 0; k < 6; k++) { const o = (k - 2.5) * 0.25, q = am + o / r1; parts.push(box(0.75, 0.04, 0.25, k % 2 ? 0xf4efe2 : 0x5fa99a, 0, 0, 0, 0, 0, -0.42).rotateY(-q).translate(...P(q, r1 + 0.36, 2.56))); }
    } else if (i % 4 === 1) {
      for (const o of [-0.7, -0.35, 0, 0.35, 0.7]) parts.push(back(0.05, 2.5, 0.05, 0x7a5233, r1 + 0.09, 1.65, o)); for (let k = 0; k < 6; k++) parts.push(back(0.04, 0.05, 1.5, 0x7a5233, r1 + 0.13, 0.6 + k * 0.42));
      for (let k = 0; k < 9; k++) { const [x, , z] = P(am + (((k * 5) % 9) / 9 - 0.45) * 1.3 / r1, r1 + 0.16, 0); vines.push({ x, y: 0.5 + k * 0.24, z, ry: k * 2.1, s: 0.42 + (k % 3) * 0.08 }); }
    } else if (i % 4 === 0) { parts.push(back(0.16, 0.05, 0.1, 0x2c2c2c, r1 + 0.08, 2.5), cyl(0.12, 0.07, 0.16, 0x2c2c2c, ...P(am, r1 + 0.22, 2.44), 14)); lit.push(cyl(0.07, 0.07, 0.05, 0xffffff, ...P(am, r1 + 0.22, 2.35), 12)); }
    if (i % 4 === 1) { const [x, , z] = P(am, r1 + 0.6, 0); parts.push(cyl(0.3, 0.24, 0.55, 0xb8653a, x, 0.28, z, 12), cyl(0.27, 0.27, 0.03, 0x4a3828, x, 0.55, z, 12)); vines.push({ x, y: 0.5, z, ry: i, s: 0.95 }); }
  }
  // end walls: vertical timber cladding and an OM plaque
  for (const a of [from, to]) {
    const ry = -a + Math.PI / 2, tw = r1 - r0 - 0.6;
    for (let k = 0; k < 14; k++) { const [x, , z] = P(a, r0 + 0.3 + tw * (k + 0.5) / 14, 0); parts.push(tbox(tw / 14 - 0.03, H - 0.2, 0.08, k % 2 ? 0x5b3b26 : 0x4a3020, x, (H - 0.2) / 2 + 0.2, z, ry)); }
    const [x, , z] = P(a, (r0 + r1) / 2 + 0.3, 0), off = a === from ? -0.08 : 0.08;
    plaques.push(tbox(1.3, 0.7, 0.05, 0xffffff, x - Math.sin(a) * off * -1, 2.2, z + Math.cos(a) * off, ry));
  }
  g.add(instances(shrub(47), leafMaterial, vines, false), new THREE.Mesh(merge(panes), boostAtNight(new THREE.MeshStandardMaterial({ color: 0xc9a87c, emissive: 0xffb866, roughness: 0.25 }), 0.22, 0.9)));
  g.add(mesh(merge(parts)), new THREE.Mesh(merge(lit), glowMat(0xffc983, 0.9)), new THREE.Mesh(merge(menus), menuMat()),
    new THREE.Mesh(merge(plaques), labelMat('OM', '#2e1f15', '#f3c27a', 256, 128, 'bold 84px "Helvetica Neue", Arial', 0.6)));
  return g;
}
// the round coffee room at the end of the crescent: timber slats below, arched-top windows with a warm room behind, a striped awning
// all the way round and a dark lettered band
function kiosk(x, z) {
  const g = new THREE.Group(), parts = [], lit = [], R = 3.7, N = 12, at = (a, r) => [x + Math.cos(a) * r, z + Math.sin(a) * r];
  const on = (list, a, r, y, w, h, d, col) => { const [px, pz] = at(a, r); list.push(tbox(w, h, d, col, px, y, pz, -a)); };   // w: outward, d: along the wall
  parts.push(cyl(R + 0.12, R + 0.16, 0.24, 0xb9a283, x, 0.12, z, 48), cyl(R, R, 3.0, 0xf1efe8, x, 1.5, z, 48), cyl(R + 0.24, R + 0.24, 0.1, 0xe2dccd, x, 3.5, z, 48), cyl(R - 0.4, R + 0.1, 0.5, 0xf6f4ef, x, 3.8, z, 48), cyl(0.9, 1.0, 0.5, 0xdedede, x, 4.25, z, 24), cyl(1.15, 1.15, 0.08, 0x3a271b, x, 4.53, z, 24));
  for (let k = 0; k < 72; k++) on(parts, k / 72 * Math.PI * 2, R + 0.03, 0.62, 0.07, 0.8, 0.2, k % 2 ? 0x6b4630 : 0x5b3b26);
  parts.push(cyl(R + 0.2, R + 0.2, 0.06, 0xb8875a, x, 1.06, z, 48));
  for (let k = 0; k < N; k++) {
    const a = (k + 0.5) / N * Math.PI * 2;
    if (k % 6 === 1) { on(parts, a, R + 0.02, 1.2, 0.12, 2.2, 1.16, 0x3a271b); on(lit, a, R + 0.08, 1.45, 0.03, 1.5, 0.84, 0xffffff); on(parts, a, R + 0.11, 1.2, 0.04, 0.06, 0.9, 0x3a271b); on(parts, a, R + 0.13, 1.1, 0.05, 0.4, 0.04, 0xd0b070); continue; }
    on(parts, a, R + 0.02, 1.72, 0.12, 1.24, 1.36, 0x3a271b); on(lit, a, R + 0.08, 1.72, 0.03, 1.08, 1.2, 0xffffff);
    for (const o of [-0.2, 0.2]) on(parts, a + o / R, R + 0.1, 1.72, 0.04, 1.08, 0.045, 0x3a271b); on(parts, a, R + 0.1, 1.98, 0.04, 0.045, 1.2, 0x3a271b);
  }
  for (let k = 0; k < 48; k++) { const a0 = k / 48 * Math.PI * 2; parts.push(paint(new THREE.CylinderGeometry(R + 0.02, R + 0.95, 0.5, 2, 1, true, a0, Math.PI / 24).translate(x, 2.72, z), k % 2 ? 0xf4efe2 : 0x5fa99a), paint(new THREE.CylinderGeometry(R + 0.95, R + 0.95, 0.16, 2, 1, true, a0, Math.PI / 24).translate(x, 2.39, z), k % 2 ? 0xf4efe2 : 0x5fa99a)); }
  const band = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.06, R + 0.06, 0.5, 64, 1, true).translate(x, 3.2, z), labelMat('CÀ PHÊ  ·  TRÀ  ·  NƯỚC ÉP  ·  ', '#2e1f15', '#f3c27a', 1024, 64, 'bold 44px "Helvetica Neue", Arial', 0.6));
  if (band.material.map) { band.material.map.wrapS = THREE.RepeatWrapping; band.material.map.repeat.set(3, 1); if (band.material.emissiveMap) { band.material.emissiveMap.wrapS = THREE.RepeatWrapping; band.material.emissiveMap.repeat.set(3, 1); } }
  const body = mesh(merge(parts)); body.material = body.material.clone(); body.material.side = THREE.DoubleSide;
  g.add(body, new THREE.Mesh(merge(lit), boostAtNight(new THREE.MeshStandardMaterial({ color: 0xc9a87c, emissive: 0xffb866, roughness: 0.25 }), 0.22, 0.9)), band);
  return g;
}

// Sunday Game / GAME D-JOY (Google Maps photos, 2025): an indoor arcade in a pale green corrugated-metal hall
// with a low gable; GAME D-JOY in white on the west gable with a red D badge; a glazed front along the south
// side showing a pink floor, rows of glowing claw machines and a black-and-white checker ceiling under purple
// neon; a lane of booths with pink, purple and blue fascias and white awnings along the south side
function sundayGame() {
  const { x, z, w, d, ry } = SUNDAY, cs = Math.cos(ry), sn = Math.sin(ry);
  const at = (lx, lz) => [x + lx * cs + lz * sn, z - lx * sn + lz * cs];
  const parts = [], glass = [], neon = [], machines = [], ceiling = [];
  const E = 5.0, R = 6.8, tilt = Math.atan2(R - E, d / 2), slope = Math.hypot(R - E, d / 2) + 0.5;
  const G = 0xa9cdb8, GD = 0x8fb9a2, tones = [0x7ad3ff, 0xff7ac8, 0xffe066, 0x9b7aff, 0x6cf0b8];
  // corrugated walls: base panels plus thin ribs; north and east walls solid, south wall glazed
  for (let lx = -w / 2; lx <= w / 2 + 0.01; lx += 0.5) {
    for (const lz of [-d / 2]) { const [px, pz] = at(lx, lz); parts.push(box(0.06, E, 0.12, GD, px, E / 2, pz, ry)); }
  }
  { const [px, pz] = at(0, -d / 2); parts.push(box(w, E, 0.1, G, px, E / 2, pz, ry)); }
  for (const lx of [-w / 2, w / 2]) {
    const [px, pz] = at(lx, 0);
    parts.push(box(0.1, E, d, G, px, E / 2, pz, ry));
    // gable triangle above the eaves, as stacked strips
    for (let k = 0; k < 8; k++) { const y = E + (k + 0.5) * (R - E) / 8, half = (d / 2) * (1 - (k + 0.5) / 8); parts.push(box(0.1, (R - E) / 8 + 0.02, 2 * half, G, px, y, pz, ry)); }
    for (let lz = -d / 2; lz <= d / 2; lz += 0.5) { const [qx, qz] = at(lx + Math.sign(lx) * 0.06, lz), top = E + (R - E) * (1 - Math.abs(lz) / (d / 2)); parts.push(box(0.05, top, 0.06, GD, qx, top / 2, qz, ry)); }
  }
  // south side: dark frame and glazing, an entrance in the middle
  { const [px, pz] = at(0, d / 2); parts.push(box(w, 0.6, 0.15, 0x2c3034, px, E - 0.3, pz, ry), box(w, 0.4, 0.15, 0x2c3034, px, 0.2, pz, ry)); glass.push(box(w, E - 1.0, 0.05, 0xffffff, px, (E - 0.6) / 2 + 0.4, pz, ry)); }
  for (let lx = -w / 2; lx <= w / 2 + 0.01; lx += w / 10) { const [px, pz] = at(lx, d / 2 + 0.02); parts.push(box(0.18, E, 0.18, 0x2c3034, px, E / 2, pz, ry)); }
  neon.push(box(w, 0.08, 0.08, 0xffffff, ...[at(0, d / 2 + 0.12)].flatMap(([a, b]) => [a, E - 0.65, b]), ry));
  // roof: two slopes with ridges, eaves and a ridge cap
  for (const side of [-1, 1]) {
    const [px, pz] = at(0, side * d / 4);
    parts.push(tbox(w + 1.2, 0.12, slope, 0x9fc9b2, px, (E + R) / 2 + 0.08, pz, ry, side * tilt));
    for (let lx = -w / 2; lx <= w / 2; lx += 0.8) { const [qx, qz] = at(lx, side * d / 4); parts.push(tbox(0.06, 0.06, slope, 0x86b59c, qx, (E + R) / 2 + 0.17, qz, ry, side * tilt)); }
  }
  { const [px, pz] = at(0, 0); parts.push(box(w + 1.3, 0.2, 0.5, 0x86b59c, px, R + 0.15, pz, ry)); }
  // inside: pink floor, checker ceiling, rows of claw machines with glowing cabinets
  { const [px, pz] = at(0, 0); parts.push(box(w - 0.4, 0.05, d - 0.4, 0xd2566e, px, 0.04, pz, ry)); }
  for (let lx = -w / 2 + 1; lx < w / 2 - 0.5; lx += 2) for (let lz = -d / 2 + 1; lz < d / 2 - 0.5; lz += 2) {
    const [px, pz] = at(lx, lz); ceiling.push(box(1.0, 0.04, 1.0, 0x1a1a22, px, E - 0.05, pz, ry), box(1.0, 0.04, 1.0, 0xe8e4ff, ...[at(lx + 1, lz)].flatMap(([a, b]) => [a, E - 0.05, b]), ry), box(1.0, 0.04, 1.0, 0xe8e4ff, ...[at(lx, lz + 1)].flatMap(([a, b]) => [a, E - 0.05, b]), ry), box(1.0, 0.04, 1.0, 0x111111, ...[at(lx + 1, lz + 1)].flatMap(([a, b]) => [a, E - 0.05, b]), ry));
  }
  for (const lz of [-6, -1.5, 3]) for (let lx = -w / 2 + 2; lx < w / 2 - 1; lx += 1.3) {
    const [px, pz] = at(lx, lz), c = tones[Math.abs(Math.round(lx + lz * 3)) % tones.length];
    parts.push(box(1.1, 0.9, 1.0, 0xf2f2f2, px, 0.5, pz, ry));
    machines.push(paint(new THREE.BoxGeometry(1.05, 1.1, 0.95).applyMatrix4(new THREE.Matrix4().makeRotationY(ry).setPosition(px, 1.5, pz)), c));
    parts.push(box(1.1, 0.25, 1.0, c, px, 2.2, pz, ry));
  }
  // sign on the west gable: GAME D-JOY and a red D badge
  const [sx, sz] = at(-w / 2 - 0.12, 0);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(11, 1.4), labelMat('GAME D-JOY', 'rgba(0,0,0,0)', '#ffffff', 1024, 128, 'bold 104px "Helvetica Neue", Arial', 0.7));
  sign.material.transparent = true; sign.material.alphaTest = 0.3;
  sign.position.set(sx, E - 0.7, sz); sign.rotation.y = ry - Math.PI / 2;
  const badge = new THREE.Mesh(new THREE.CircleGeometry(0.9, 28), labelMat('D', '#e23b3b', '#ffffff', 256, 256, 'bold 190px "Helvetica Neue", Arial', 0.6));
  const [bx, bz] = at(-w / 2 - 0.13, 0); badge.position.set(bx, E + 0.85, bz); badge.rotation.y = ry - Math.PI / 2;
  // booth lane along the south side, east of the second canopy: white awnings over coloured fascias
  const fascias = [0xe0479a, 0x8a4fd8, 0x3f8fe0, 0xff8a3d, 0xe0479a, 0x2fb5a0];
  fascias.forEach((c, i) => {
    const lx = 2 + i * 3.1, lz = d / 2 + 3.4, [px, pz] = at(lx, lz);
    const [bkx, bkz] = at(lx, lz - 0.7), [lpx, lpz] = at(lx, lz + 0.35);
    parts.push(box(2.9, 2.6, 1.0, 0xf4f1ea, bkx, 1.3, bkz, ry), box(2.9, 0.12, 2.4, 0xf4f1ea, px, 2.62, pz, ry), ...[-1.42, 1.42].map((o) => { const [ox, oz] = at(lx + o, lz); return box(0.06, 2.6, 2.4, 0xf4f1ea, ox, 1.3, oz, ry); }));
    machines.push(paint(new THREE.BoxGeometry(2.7, 1.9, 0.04).applyMatrix4(new THREE.Matrix4().makeRotationY(ry).setPosition(lpx, 1.35, lpz)), 0xb8a898)); // lit back wall of the stall
    parts.push(tbox(3.1, 0.06, 1.6, 0xf7f7f4, ...[at(lx, lz + 1.9)].flatMap(([a, b]) => [a, 2.75, b]), ry, 0.25), box(2.9, 0.06, 0.06, 0xcfd3d6, ...[at(lx, lz + 2.6)].flatMap(([a, b]) => [a, 2.55, b]), ry));
    neon.push(box(2.9, 0.55, 0.06, c, ...[at(lx, lz + 1.23)].flatMap(([a, b]) => [a, 2.35, b]), ry));
    machines.push(paint(new THREE.BoxGeometry(2.6, 1.0, 0.45).applyMatrix4(new THREE.Matrix4().makeRotationY(ry).setPosition(...[at(lx, lz + 1.05)].flatMap(([a, b]) => [a, 0.5, b]))), c));
    for (let k = 0; k < 10; k++) { const [qx, qz] = at(lx - 1.3 + k * 0.29, lz + 1.25); machines.push(paint(new THREE.SphereGeometry(0.11, 8, 6).translate(qx, 1.75 + (k % 3) * 0.12, qz), tones[(k + i) % tones.length])); } // plush toys hanging
  });
  const g = new THREE.Group();
  g.add(mesh(merge(parts)), new THREE.Mesh(merge(glass), new THREE.MeshStandardMaterial({ color: 0xbfd6e6, transparent: true, opacity: 0.25, roughness: 0.05, metalness: 0.5, depthWrite: false })),
    new THREE.Mesh(merge(neon), new THREE.MeshBasicMaterial({ vertexColors: true })),
    new THREE.Mesh(merge(machines), new THREE.MeshBasicMaterial({ vertexColors: true })),
    new THREE.Mesh(merge(ceiling), new THREE.MeshBasicMaterial({ vertexColors: true })), sign, badge);
  // purple neon strip under the eaves outside
  g.add(new THREE.Mesh(merge([box(w, 0.08, 0.08, 0xffffff, ...[at(0, d / 2 + 0.14)].flatMap(([a, b]) => [a, E - 0.62, b]), ry)]), glowMat(0xb05cff, 1.6)));
  return g;
}

export function omNuong(TENTS, smoke, seats) {
  const g = new THREE.Group(), random = rng(1968);
  const tables = [], benches = [], grills = [], pots = [], fans = [], lamps = [], myrtles = [], blooms = [], whites = [], tufts = [];
  const table = merge([box(2.4, 0.07, 0.85, 0x5b3b26, 0, 0.75, 0), ...[-1.05, 1.05].map((x) => box(0.08, 0.72, 0.7, TIMBER, x, 0.36, 0)), box(2.0, 0.06, 0.06, TIMBER, 0, 0.25, 0)]);
  const bench = merge([box(2.3, 0.06, 0.3, 0x5b3b26, 0, 0.45, 0), ...[-1.0, 1.0].map((x) => box(0.07, 0.43, 0.26, TIMBER, x, 0.21, 0))]);
  const grill = merge([cyl(0.2, 0.16, 0.14, 0x2a2a2a, 0, 0.86, 0, 14), cyl(0.21, 0.21, 0.015, 0x9a9a9a, 0, 0.94, 0, 14), cyl(0.12, 0.12, 0.02, 0xff6a20, 0, 0.92, 0, 12),
    ...[[0.7, 0.2], [-0.6, -0.15]].map(([x, z]) => cyl(0.1, 0.08, 0.04, 0xf4f1ea, x, 0.8, z, 10)), cyl(0.035, 0.035, 0.24, 0x2f7a3a, 0.35, 0.9, -0.2, 6)]);
  const pot = merge([cyl(0.32, 0.24, 0.55, 0xb8653a, 0, 0.27, 0, 14), cyl(0.34, 0.34, 0.06, 0xa95a33, 0, 0.55, 0, 14)]);
  const fan = merge([cyl(0.2, 0.22, 0.04, 0x2a2a2a, 0, 0.02, 0, 12), cyl(0.025, 0.025, 1.25, 0x2a2a2a, 0, 0.64, 0, 6), cyl(0.3, 0.3, 0.12, 0x3a3a3a, 0, 1.4, 0, 16, Math.PI / 2)]);
  const lamp = merge([cyl(0.06, 0.08, 3.4, 0x2c2c2c, 0, 1.7, 0, 8), cyl(0.18, 0.1, 0.22, 0x2c2c2c, 0, 3.45, 0, 10)]);

  const placeTable = (x, z, ry) => {
    if (distToLine(ROAD, x, z) < 7.5 || underBridge(x, z, 16)) return;
    tables.push({ x, y: 0.04, z, ry }); grills.push({ x, y: 0.04, z, ry });
    if (random() < 0.4) smoke.push(v3(x, 1.1, z));
    for (const side of [-1, 1]) {
      const bx = x + Math.sin(ry) * side * 0.72, bz = z + Math.cos(ry) * side * 0.72;
      benches.push({ x: bx, y: 0.04, z: bz, ry });
      for (const o of [-0.65, 0.65]) if (random() < 0.5) seats.push({ x: bx + Math.cos(ry) * o, y: 0.08, z: bz - Math.sin(ry) * o, ry: Math.atan2(x - bx, z - bz), pose: 'sit' });
    }
  };

  TENTS.forEach((t, n) => {
    const big = n === 0, gores = big ? 12 : 10, eave = big ? 4.0 : 3.8, rise = big ? 4.6 : 3.8;
    const entry = big ? Math.PI * 0.95 : Math.PI * 0.75; // towards the riverside road / the open lot
    g.add(canopy(t, gores, eave, rise), grounds(t, entry, n * 0.006));
    // tables: tangential rows inside the loop path, radial rows outside it, a ring past the rim
    for (const [rr, count, radial] of [[t.r * 0.33, big ? 6 : 4, false], [t.r * 0.8, big ? 14 : 10, true], [t.r + 2.6, big ? 14 : 10, false]]) {
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + 0.15 + n;
        if (Math.abs(((a - entry + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.22) continue; // keep the entrance path clear
        const x = t.x + Math.cos(a) * rr, z = t.z + Math.sin(a) * rr;
        if (inCrescent(x, z, 1.2) || Math.hypot(x - SUNDAY.x, z - SUNDAY.z) < 21) continue;
        placeTable(x, z, radial ? -a : -a + Math.PI / 2);
      }
    }
    // crape myrtles and pots of white flowers in the gravel between rows, fans by the struts, lamps outside
    for (let i = 0; i < (big ? 9 : 6); i++) {
      const a = (i / (big ? 9 : 6)) * Math.PI * 2 + 0.5, r = t.r * (i % 2 ? 0.66 : 1.12);
      const x = t.x + Math.cos(a) * r, z = t.z + Math.sin(a) * r;
      if (distToLine(ROAD, x, z) < 7 || inCrescent(x, z, 1.5) || Math.hypot(x - SUNDAY.x, z - SUNDAY.z) < 21) continue;
      myrtles.push({ x, y: 0.04, z, s: 0.85 + random() * 0.3, ry: random() * 6 });
      for (let k = 0; k < 90; k++) { const a2 = random() * 6.3, r2 = Math.sqrt(random()) * 1.2; blooms.push(new THREE.IcosahedronGeometry(0.06 + random() * 0.05, 1).translate(x + Math.cos(a2) * r2, 3.0 + random() * 0.9 - r2 * 0.3, z + Math.sin(a2) * r2)); }
      pots.push({ x: x + 1.1, y: 0.04, z: z + 0.6, ry: 0 });
      for (let k = 0; k < 6; k++) whites.push(new THREE.IcosahedronGeometry(0.09, 0).translate(x + 1.1 + (random() - 0.5) * 0.5, 0.7 + random() * 0.2, z + 0.6 + (random() - 0.5) * 0.5));
    }
    for (let k = 0; k < gores; k += 3) { const a = (k / gores) * Math.PI * 2 + 0.25; fans.push({ x: t.x + Math.cos(a) * (t.r - 3.6), y: 0.04, z: t.z + Math.sin(a) * (t.r - 3.6), ry: -a + Math.PI / 2 }); }
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + 0.3, x = t.x + Math.cos(a) * (t.r + 5), z = t.z + Math.sin(a) * (t.r + 5);
      if (distToLine(ROAD, x, z) > 6.5 && !underBridge(x, z, 14) && !inCrescent(x, z, 1) && Math.hypot(x - SUNDAY.x, z - SUNDAY.z) > 21) lamps.push({ x, y: 0, z, ry: 0 });
    }
  });

  // OM sign at the entrance from the riverside path, facing the road, in tall grass
  const ea = OM_SIGN.a, sx = OM_SIGN.x - 2.6, sz = OM_SIGN.z - 3.2;
  g.add(omSign(sx + 2.6, sz + 3.2, Math.atan2(Math.cos(ea), Math.sin(ea)))); // faces out to the riverside path
  for (let i = 0; i < 140; i++) {
    const a = random() * 6.3, r = 2.4 + random() * 2.4;
    const dx = Math.cos(a) * r * 1.3, dz = Math.sin(a) * r * 0.8;
    if (dx * Math.cos(ea) + dz * Math.sin(ea) > -0.6) continue; // keep the letters' front clear; grass behind and beside
    tufts.push({ x: sx + 2.6 + dx, y: 0.02, z: sz + 3.2 + dz, s: 1.1 + random() * 0.7, ry: random() * 6 });
  }

  const om = TENTS[0];
  // warm pools on the ground under both canopies and round the lamp posts
  g.add(lightPools(TENTS.map((t) => ({ x: t.x, z: t.z, y: 0.08, r: t.r * 2.1, halo: 0 })), { power: 0.55, color: 0xffb866 }));
  g.add(lightPools(lamps.map((p) => ({ x: p.x, z: p.z, y: 0.08, r: 5, hy: 3.3, halo: 1 })), { power: 0.3, color: 0xffc061 }));
  g.add(crescent(om), kiosk(om.x + 20, om.z - 9), sundayGame());
  g.add(instances(table, solid, tables), instances(Object.assign(bench, { isPlayBench: true }), solid, benches), instances(grill, solid, grills, false),
    instances(pot, solid, pots), instances(fan, solid, fans), instances(lamp, solid, lamps));
  g.add(new THREE.Mesh(merge(lamps.map((p) => new THREE.SphereGeometry(0.13, 10, 8).translate(p.x, 3.32, p.z))), new THREE.MeshStandardMaterial({ color: 0xfff1cf, emissive: 0xffc061, emissiveIntensity: 2.0 })));
  g.add(plant(youngTree(77), myrtles));
  g.add(new THREE.Mesh(merge(blooms), new THREE.MeshStandardMaterial({ color: 0xb07ad8, roughness: 0.8 })));
  g.add(new THREE.Mesh(merge(whites), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x666666, roughness: 0.7, flatShading: true })));
  const grass = instances(grassTuft(9), grassMaterial, tufts, false);
  g.add(grass);
  return g;
}
