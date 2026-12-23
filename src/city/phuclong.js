// Phúc Long Coffee & Tea at the waterbus station, on the landward side of the hall
// INSIDE the hall under its faceted mirror canopy at the landward side (TikTok videos Apr 2026: no separate roof,
// terrace facing the river under the hall canopy). (Google Maps pin 10.77667 N, 106.71026 E = local x 11, z 15 in the station frame, which is
// the landward EDGE of the hall's faceted mirror canopy: the café straddles that edge, its glass front
// at the canopy line with the terrace under the canopy, and its own faceted mirror canopy wing
// reaching over the body, as in the Maps photos; the round ticket kiosk stays in the middle).
// Look taken from the photos on the Google Maps listing (Apr 2026): a glass
// pavilion under a faceted mirror-steel canopy, a dark green fascia with white
// capitals, wavy stainless-steel lines on green panels, pale-green pedestal tables,
// steel chairs with green cushions and dark parasols facing the river.
import * as THREE from 'three';
import { v3, box, cyl, rod, merge, mesh, solid, instances, canvasTexture, rng } from './kit.js';
import { soft, orb } from './shape3d.js';
import { shrub, leafMaterial, flowerClump } from './plants.js';
import { boostAtNight, glowAtNight } from './paint.js';
import { lightPools } from './glow.js';

const GREEN = 0x1f4d3b, DEEP = 0x143a2b, SAGE = 0xaecbb7, STEEL = 0xc4cdd0, DARK = 0x2a2e34, CUSHION = 0x2f6a4f;
const X0 = -3.8, X1 = 2.2, Z0 = 19.4, Z1 = 28.6, H = 3.6, G = 0.34, F = G + 0.2; // F = floor level

function signMat(w, h) {
  const px = Math.round(1024 * h / w);
  const map = canvasTexture(1024, px, (c) => {
    c.clearRect(0, 0, 1024, px);
    c.shadowColor = 'rgba(0,0,0,0.35)'; c.shadowBlur = 6; c.shadowOffsetY = 3;
    c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '600 92px "Helvetica Neue", Arial, sans-serif';
    c.fillText('PHÚC LONG', 512, px * 0.52, 900);
  }, { repeat: false });
  map.wrapS = THREE.RepeatWrapping; map.repeat.x = -1; // the café is built mirrored (see phucLong), so the lettering is flipped back here
  return boostAtNight(new THREE.MeshStandardMaterial({ map, roughness: 0.4, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.35, transparent: true, depthWrite: false }), 0.35, 0.6);
}

// the engraved wave pattern: a few long silver arcs on dark green
function waveMat() {
  const map = canvasTexture(1024, 512, (c) => {
    c.fillStyle = '#dfe9dc'; c.fillRect(0, 0, 1024, 512);
    c.strokeStyle = 'rgba(96,140,116,0.75)'; c.lineWidth = 5;
    for (let k = 0; k < 7; k++) {
      c.beginPath();
      for (let x = 0; x <= 1024; x += 16) {
        const y = 40 + k * 62 + Math.sin(x / 150 + k * 0.7) * 46 + (x / 1024) * 40;
        x ? c.lineTo(x, y) : c.moveTo(x, y);
      }
      c.stroke();
    }
  }, { repeat: false });
  return new THREE.MeshStandardMaterial({ map, roughness: 0.35, metalness: 0.35 });
}

// vertical ribs of the green fascia (photos: ribbed green band with silver trims)
function ribMat(repeat) {
  const map = canvasTexture(64, 16, (c) => {
    const gr = c.createLinearGradient(0, 0, 64, 0);
    gr.addColorStop(0, '#225f42'); gr.addColorStop(0.45, '#3a8a62'); gr.addColorStop(0.55, '#3f9268'); gr.addColorStop(1, '#1f573d');
    c.fillStyle = gr; c.fillRect(0, 0, 64, 16);
  });
  map.repeat.set(repeat, 1);
  return new THREE.MeshStandardMaterial({ map, roughness: 0.45, metalness: 0.15, side: THREE.DoubleSide });
}
// the oval "PHUC LONG / SINCE 1968" logo board with the cup mark
function logoMat() {
  const map = canvasTexture(640, 400, (c) => {
    c.clearRect(0, 0, 640, 400);
    const oval = (rx, ry, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(320, 200, rx, ry, 0, 0, Math.PI * 2); c.fill(); };
    oval(318, 198, '#ffffff'); oval(300, 180, '#1f7a4d'); oval(292, 172, '#ffffff'); oval(284, 164, '#2b8a57');
    c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '800 96px "Helvetica Neue", Arial, sans-serif'; c.fillText('PHUC LONG', 320, 214, 520);
    c.font = '600 34px "Helvetica Neue", Arial, sans-serif'; c.fillText('SINCE 1968', 320, 300);
    // cup: a white bowl with a leaf
    c.beginPath(); c.arc(320, 96, 46, 0, Math.PI); c.fill(); c.fillRect(270, 92, 100, 8);
    c.fillStyle = '#2b8a57'; c.beginPath(); c.ellipse(320, 112, 18, 9, -0.5, 0, Math.PI * 2); c.fill();
  }, { repeat: false });
  map.wrapS = THREE.RepeatWrapping; map.repeat.x = -1; // built inside the mirrored group
  return new THREE.MeshStandardMaterial({ map, transparent: true, alphaTest: 0.4, roughness: 0.35, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.3, side: THREE.DoubleSide });
}
const MINT = 0x9fd3bb, MINT_D = 0x86c2a7;
// mint steel armchair with vertical slats (photos), facing +x with its back at -x
function slatChair() {
  const p = [];
  for (const [x, z] of [[-0.2, -0.2], [-0.2, 0.2], [0.19, -0.2], [0.19, 0.2]]) p.push(rod(v3(x, 0, z), v3(x * 0.95, 0.44, z * 0.95), 0.014, 0.014, MINT_D, 5));
  for (let z = -0.18; z <= 0.181; z += 0.06) p.push(box(0.42, 0.022, 0.034, MINT, 0, 0.45, z), rod(v3(-0.21, 0.47, z), v3(-0.27, 0.86, z * 1.05), 0.011, 0.011, MINT, 4));
  p.push(rod(v3(-0.27, 0.87, -0.21), v3(-0.27, 0.87, 0.21), 0.016, 0.016, MINT, 5), rod(v3(-0.22, 0.46, -0.21), v3(-0.22, 0.46, 0.21), 0.014, 0.014, MINT_D, 5));
  for (const z of [-0.22, 0.22]) p.push(rod(v3(-0.25, 0.68, z), v3(0.2, 0.64, z), 0.016, 0.016, MINT, 5), rod(v3(0.19, 0.45, z), v3(0.2, 0.64, z), 0.013, 0.013, MINT, 5));
  return merge(p);
}
// mint pedestal table on a cone base
function coneTable() {
  return merge([cyl(0.4, 0.4, 0.03, MINT, 0, 0.74, 0, 28), cyl(0.36, 0.36, 0.02, MINT_D, 0, 0.715, 0, 28), cyl(0.035, 0.035, 0.42, MINT_D, 0, 0.5, 0, 10), cyl(0.06, 0.3, 0.3, MINT, 0, 0.15, 0, 24)]);
}
// one bird-of-paradise blade: a long oval leaf with a raised midrib, a V fold, a droop toward the tip,
// a few splits along the edge, darker at the base and paler at the midrib (vertex-coloured)
function blade(len, wid, droop, rnd) {
  const n = 10, pos = [], col = [], idx = [];
  const base = new THREE.Color(0x24502a), tip = new THREE.Color(0x4f8f3e), rib = new THREE.Color(0x9cbf6a), c = new THREE.Color();
  for (let i = 0; i <= n; i++) {
    const v = i / n, w = wid * Math.pow(Math.sin(Math.PI * Math.min(1, v * 1.04)), 0.7) * (1 - 0.15 * v);
    const y = len * v - droop * v * v * len * 0.5, x = droop * v * v * len; // curls outward and down
    const split = rnd() < 0.25 && i > 2 && i < n - 1 ? 0.55 : 1; // torn edge
    for (const s of [-1, 0, 1]) {
      pos.push(x + (s ? 0.12 * w : -0.02), y, s * w * (s > 0 ? 1 : split)); // V fold: edges lifted toward +x
      c.copy(base).lerp(tip, v); if (!s) c.lerp(rib, 0.45);
      col.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < n; i++) for (const [a, b] of [[0, 1], [1, 2]]) {
    const p = i * 3;
    idx.push(p + a, p + b, p + 3 + a, p + b, p + 3 + b, p + 3 + a);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  return geo.toNonIndexed();
}
// beige planter with a bird-of-paradise: leaves fan out in one plane on long stalks, plus low ferny filler
function tropical(px, py, pz, s, rnd) {
  const pots = [cyl(0.38 * s, 0.3 * s, 0.62 * s, 0xcdb79a, px, py + 0.31 * s, pz, 18), cyl(0.39 * s, 0.39 * s, 0.04, 0xbfa888, px, py + 0.62 * s, pz, 18), cyl(0.36 * s, 0.36 * s, 0.03, 0x4a3a2a, px, py + 0.61 * s, pz, 18)];
  const leaves = [];
  const fan = rnd() * Math.PI, count = 9 + Math.floor(rnd() * 4), soil = py + 0.62 * s;
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1) - 0.5, lean = t * 1.5 + (rnd() - 0.5) * 0.25, stalk = (0.7 + rnd() * 0.5) * s * (1 - Math.abs(t) * 0.45);
    const dx = Math.sin(lean) * stalk, dy = Math.cos(lean) * stalk;
    const ox = (rnd() - 0.5) * 0.12 * s;
    const from = v3(px + Math.cos(fan) * ox, soil, pz + Math.sin(fan) * ox);
    const tipL = v3(px + Math.cos(fan) * (ox + dx), soil + dy, pz + Math.sin(fan) * (ox + dx));
    pots.push(rod(from, tipL, 0.008 * s + 0.006, 0.014 * s + 0.006, 0x6f8f45, 5));
    const geo = blade((0.5 + rnd() * 0.25) * s, (0.12 + rnd() * 0.05) * s, 0.2 + Math.abs(t) * 0.5, rnd);
    geo.rotateZ(-lean).rotateY(-fan).translate(tipL.x, tipL.y, tipL.z);
    leaves.push(geo);
  }
  // low arching filler leaves round the rim
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + rnd() * 0.4;
    const geo = blade((0.3 + rnd() * 0.12) * s, 0.04 * s, 0.35, rnd);
    geo.rotateZ(-0.45 - rnd() * 0.25).rotateY(-a).translate(px + Math.cos(a) * 0.1 * s, soil + 0.02, pz + Math.sin(a) * 0.1 * s);
    leaves.push(geo);
  }
  return { pots, leaves };
}

export function phucLong(outer) {
  // built with the curved corner at Z0, then mirrored in z so that corner sits at the END of the hall (TikTok, Apr 2026)
  const g = new THREE.Group();
  const parts = [], bulbs = [], bushes = [], mirror = [], rand = rng(930);
  const cz = (Z0 + Z1) / 2, W = Z1 - Z0, D = X1 - X0, cx = (X0 + X1) / 2;
  const top = F + H, R = 3.4, WW = 3.0;   // R: radius of the curved glass corner (north-west), WW: width of the wave wall on the front
  const zf = Z0 + R, xf = X0 + R;
  // slab with the same rounded corner as the glass (plinth, floor, roof), so nothing square pokes out at the curve
  const slab = (y, h, pad, color, extra = {}) => {
    const sh = new THREE.Shape(), r = R + pad;
    sh.moveTo(X1 + pad, Z0 - pad); sh.lineTo(X1 + pad, Z1 + pad); sh.lineTo(X0 - pad, Z1 + pad); sh.lineTo(X0 - pad, zf);
    sh.absarc(xf, zf, r, Math.PI, Math.PI * 1.5, false); sh.lineTo(X1 + pad, Z0 - pad);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 24 }).rotateX(Math.PI / 2).translate(0, y + h, 0);
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...extra }));
    m.castShadow = m.receiveShadow = true; g.add(m); return m;
  };

  // plinth and interior floor (grey stone, as in the photos)
  slab(G, 0.2, 0.3, 0x9aa09d);
  boostAtNight(slab(F, 0.03, 0, 0xcbb89c, { roughness: 0.35, emissive: 0xffb870, emissiveIntensity: 0.18 }).material, 0.3, 0.3); // warm terrazzo-toned floor, catches the interior light
  // steel columns round the edge and a shallow dark-green kerb under the glass
  for (const x of [X0, X1]) for (let k = 0; k <= 4; k++) if (!(x === X0 && Z0 + (W * k) / 4 < zf + 0.1)) parts.push(box(0.16, H, 0.16, STEEL, x, F + H / 2, Z0 + (W * k) / 4));
  for (const z of [Z0, Z1]) for (let k = 1; k < 3; k++) if (!(z === Z0 && X0 + (D * k) / 3 < xf + 0.1)) parts.push(box(0.16, H, 0.16, STEEL, X0 + (D * k) / 3, F + H / 2, z));
  for (const [x, z, w, d] of [[X0, (zf + Z1) / 2, 0.12, Z1 - zf], [X1, cz, 0.12, W], [(xf + X1) / 2, Z0, X1 - xf, 0.12], [cx, Z1, D, 0.12]]) {
    parts.push(box(w, 0.16, d, DEEP, x, F + 0.08, z), box(w, 0.1, d, STEEL, x, top - 0.05, z));
  }
  // pull handles on the door in the middle of the front
  for (const dz of [-0.3, 0.3]) parts.push(rod(v3(X0 - 0.1, F + 0.95, cz + dz), v3(X0 - 0.1, F + 2.1, cz + dz), 0.025, 0.025, STEEL, 6));

  // the dark green fascia band that carries the lettering, and a thin eave under the canopy
  const BAND = 0x2b7350;
  const bands = [
    [0.35, Z1 + 0.3 - zf, X0 - 0.15, (zf + Z1 + 0.3) / 2], [0.35, W + 0.6, X1 + 0.15, cz],
    [X1 + 0.35 - xf, 0.35, (xf + X1 + 0.35) / 2, Z0 - 0.15], [D + 0.7, 0.35, cx, Z1 + 0.15],
  ];
  g.add(new THREE.Mesh(merge(bands.map(([w, d, x, z]) => new THREE.BoxGeometry(w, 0.8, d).translate(x, top + 0.4, z))), ribMat(48)));
  for (const [w, d, x, z] of bands) for (const y of [top + 0.02, top + 0.8]) parts.push(box(w + 0.04, 0.05, d + 0.04, 0xd9dee0, x, y, z)); // silver trims

  // flat roof with a rooftop water tank (as in the photo); the faceted mirror canopy above is the hall's own
  slab(top, 0.3, 0.2, 0x24563f);
  parts.push(cyl(0.55, 0.55, 1.8, 0xc9d0d2, cx + 1.0, top + 0.75, Z1 - 1.8, 16, 0, Math.PI / 2), box(1.5, 0.1, 1.2, 0x8a9996, cx + 1.0, top + 0.37, Z1 - 1.8));

  // warm glowing ceiling (seen through the glass at dusk, as in the videos) and lit back-bar shelves
  boostAtNight(slab(top - 0.06, 0.04, -0.12, 0xfff1d6, { emissive: 0xffd49a, emissiveIntensity: 0.55, roughness: 0.9 }).material, 0.2, 1.0); // after dark the ceiling is a bright warm panel (day 0.6 to 0.2, night total unchanged)
  g.add(lightPools([{ x: cx - 0.4, y: F + 0.07, z: cz - 2.6, r: 8, hy: F + 3, halo: 0 }, { x: cx - 0.4, y: F + 0.07, z: cz + 2.6, r: 8, hy: F + 3, halo: 0 }, { x: cx - 0.4, y: F + 0.07, z: cz, r: 10, hy: F + 3, halo: 0.6 }], { power: 0.45, color: 0xffd9a0 }));
  for (const dz of [-2.4, 0, 2.4]) parts.push(box(0.06, 0.05, 2.0, 0xfff0c8, X1 - 1.0, F + 1.7, cz + dz), box(0.06, 0.05, 2.0, 0xfff0c8, X1 - 1.0, F + 2.25, cz + dz));
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(W - 0.4, H - 0.3).rotateY(-Math.PI / 2).translate(X1 - 0.12, F + (H - 0.3) / 2 + 0.1, cz),
    boostAtNight(new THREE.MeshStandardMaterial({ color: 0xf3e6cc, emissive: 0xffcf8f, emissiveIntensity: 0.4, roughness: 0.8 }), 0.25, 1.8))); // the lit back wall behind the bar (day 0.85 to 0.25, night total unchanged: by day the inside read bleached white)
  // counter, back bar and pendant lights inside (lit warm)
  parts.push(box(1.0, 1.0, 5.6, 0xe4ece4, cx - 0.8, F + 0.52, cz), box(0.04, 0.9, 5.6, 0x2b7350, cx - 1.31, F + 0.5, cz), box(1.15, 0.07, 5.8, 0xb8946a, cx - 0.8, F + 1.05, cz));
  parts.push(box(0.6, 1.8, 7.6, 0x8a6a4a, X1 - 0.7, F + 0.92, cz), box(0.08, 0.8, 2.2, 0xdfe6df, X1 - 1.02, F + 2.2, cz - 2.4), box(0.08, 0.8, 2.2, 0xdfe6df, X1 - 1.02, F + 2.2, cz + 2.4));
  for (let z = Z0 + 1.3; z < Z1; z += 2.0) {
    parts.push(rod(v3(cx - 0.8, top, z), v3(cx - 0.8, top - 0.6, z), 0.012, 0.012, DARK, 4));
    bulbs.push(orb(0.16, 0.12, 0.16, 0xfff0c8, cx - 0.8, top - 0.68, z, 12));
  }
  // a pastry cabinet at the door side and an A-frame menu stand outside
  parts.push(box(0.5, 1.2, 0.9, 0x1d2a24, X0 + 1.5, F + 0.62, Z0 + 1.5), box(0.05, 1.1, 0.7, 0xf2efe6, X0 - 1.5, F + 0.55, Z0 + 0.2, 0, 0, 0.2), box(0.05, 1.1, 0.7, 0xf2efe6, X0 - 1.35, F + 0.55, Z0 + 0.2, 0, 0, -0.2));

  // two menu boards by the door, each with a bright poster
  for (const [dz, c] of [[-1.9, 0xf1a13a], [2.1, 0xe86a8a]]) parts.push(box(0.08, 1.7, 0.85, 0x1d1f22, X0 - 1.3, G + 0.14 + 0.85, cz + dz), box(0.02, 1.35, 0.68, c, X0 - 1.35, G + 0.14 + 1.0, cz + dz));
  // wavy stainless ribbons over the wave wall (front, right of the door) and the south end
  const ribbon = (a, b, fixed, alongZ) => {
    for (let k = 0; k < 5; k++) {
      let prev = null;
      for (let t = 0; t <= 1.001; t += 0.1) {
        const u = a + (b - a) * t, y = F + 0.5 + k * 0.58 + Math.sin(u * 1.5 + k * 0.9) * 0.28 + t * 0.3;
        const pt = alongZ ? v3(fixed, y, u) : v3(u, y, fixed);
        if (prev) parts.push(rod(prev, pt, 0.02, 0.02, STEEL, 5));
        prev = pt;
      }
    }
  };
  ribbon(Z1 - WW, Z1, X0 - 0.06, true);
  ribbon(X0, X1, Z1 + 0.06, false);

  // terrace on the hall side: pale-green pedestal tables, steel chairs with green cushions, dark parasols
  parts.push(box(5.6, 0.14, W + 7, 0xb4b8b6, X0 - 2.8, G + 0.07, cz)); // the long raised terrace along the walkway, as in the video
  const tables = [], chairs = [];
  const chair = slatChair(), table = coneTable();
  for (const x of [X0 - 1.5, X0 - 4.0]) for (let k = 0; k < 5; k++) {
    const z = Z0 - 2.4 + k * ((W + 4.8) / 4);
    tables.push({ x, y: G + 0.14, z, ry: z });
    chairs.push({ x: x - 0.72, y: G + 0.14, z, ry: 0 }, { x: x + 0.72, y: G + 0.14, z, ry: Math.PI });
  }
  // furled dark-green parasols standing between the tables (as in the video)
  for (let k = 0; k < 4; k++) {
    const z = Z0 - 1.2 + k * ((W + 2.4) / 3), x = X0 - 2.75;
    parts.push(box(0.5, 0.12, 0.5, 0xd5d9d6, x, G + 0.2, z), cyl(0.03, 0.03, 2.9, 0x2a2e34, x, G + 1.6, z, 6), cyl(0.04, 0.24, 1.7, DEEP, x, G + 2.2, z, 8), cyl(0.0, 0.05, 0.25, DEEP, x, G + 3.15, z, 6));
  }
  g.add(instances(table, solid, tables), instances(chair, solid, chairs));
  // the terrace after dark: a small warm lamp on every table, each with a pool of light on the paving round its chairs, and wider
  // pools over the whole terrace so the chairs and the walkway beside them read lit
  g.add(new THREE.Mesh(merge(tables.map((t) => new THREE.SphereGeometry(0.1, 10, 8).translate(t.x, t.y + 0.86, t.z))),
    glowAtNight(new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffd08a, emissiveIntensity: 0.2 }), 0xffd08a, 1.3)));
  g.add(lightPools([...tables.map((t) => ({ x: t.x, y: t.y + 0.02, z: t.z, r: 3.0, hy: t.y + 0.9, halo: 0.1 })),
    { x: X0 - 2.7, y: G + 0.16, z: cz, r: 15, halo: 0 }, { x: X0 - 2.7, y: G + 0.16, z: cz - 6, r: 9, halo: 0 }, { x: X0 - 2.7, y: G + 0.16, z: cz + 6, r: 9, halo: 0 }], { power: 0.4, color: 0xffd9a0 }));

  // beige planters with bird-of-paradise by the glass, between the terrace tables (photos)
  const leafs = [];
  for (const [x, z, sc] of [[X0 - 0.55, Z0 - 0.65, 1.0], [X0 - 0.55, Z0 + 2.85, 0.85], [X0 - 0.55, Z0 + 6.35, 0.9], [X0 + 0.4, Z0 - 1.2, 1.1]]) {
    const t = tropical(x, G + 0.14, z, sc, rand);
    parts.push(...t.pots); leafs.push(...t.leaves);
  }
  const leafMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide });
  const tropicalLeaves = new THREE.Mesh(merge(leafs), leafMat); tropicalLeaves.castShadow = true; g.add(tropicalLeaves);

  const glassMat = glowAtNight(new THREE.MeshStandardMaterial({ color: 0xa8d4dc, roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide }), 0xffd9a0, 0.2); // the glass and the curved corner glow warm from the lit café
  const gh = H - 0.3, gy = F + 0.2 + gh / 2;
  const glassZ = Z1 - WW - zf;
  const panes = [
    new THREE.BoxGeometry(0.04, gh, glassZ).translate(X0, gy, zf + glassZ / 2), new THREE.BoxGeometry(D, gh, 0.04).translate(cx, gy, Z1),
  ];
  const glass = new THREE.Mesh(merge(panes), glassMat);
  // the curved glass corner and its curved fascia (quarter cylinders)
  const arc = (r, h, y, mat) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 28, 1, true, Math.PI, Math.PI / 2), mat); m.position.set(xf, y, zf); return m; };
  const greenMat = ribMat(30);
  const frost = boostAtNight(new THREE.MeshStandardMaterial({ color: 0xeaf4f0, emissive: 0xffe2b8, emissiveIntensity: 0.4, roughness: 0.55, metalness: 0.1, transparent: true, opacity: 0.62, depthWrite: false, side: THREE.DoubleSide }), 0.12, 0.28);
  const corner = [arc(R, gh, gy, frost), arc(R + 0.18, 0.8, top + 0.4, greenMat)];
  for (let i = 1; i < 6; i++) { const a = Math.PI + (i / 6) * (Math.PI / 2); parts.push(box(0.05, gh, 0.05, 0xd9dee0, xf + Math.sin(a) * R, gy, zf + Math.cos(a) * R)); }
  corner.push(new THREE.Mesh(new THREE.BoxGeometry(X1 - xf, gh, 0.04).translate((xf + X1) / 2, gy, Z0), frost)); // frosted end face
  for (let x = xf + 0.9; x < X1; x += 0.9) parts.push(box(0.05, gh, 0.06, 0xd9dee0, x, gy, Z0));
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.2, R + 0.2, 0.05, 28, 1, true, Math.PI, Math.PI / 2), new THREE.MeshStandardMaterial({ color: STEEL, metalness: 0.8, roughness: 0.25, side: THREE.DoubleSide }));
  stripe.position.set(xf, top - 0.02, zf);
  const stripeTop = stripe.clone(); stripeTop.position.y = top + 0.8;
  corner.push(stripe, stripeTop);
  // the oval logo board standing on top of the fascia at the curved corner (photos), on two steel posts
  {
    const k = Math.SQRT1_2, ox = xf - (R + 0.2) * k, oz = zf - (R + 0.2) * k;
    const logo = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.06).rotateY(-Math.PI * 0.75).translate(ox, top + 1.42, oz), logoMat());
    corner.push(logo);
    for (const d of [-0.45, 0.45]) parts.push(rod(v3(ox + d * k, top + 0.8, oz - d * k), v3(ox + d * k, top + 1.0, oz - d * k), 0.02, 0.02, STEEL, 6));
  }
  const warm = boostAtNight(new THREE.MeshStandardMaterial({ color: 0xfff0c8, emissive: 0xffd98a, emissiveIntensity: 0.7 }), 0.8, 0.6);
  const bright = new THREE.MeshStandardMaterial({ color: 0xcfd9d6, roughness: 0.15, metalness: 0.9 });

  // wave-pattern green panel on the road face (east), single-sided, outward
  const wave = waveMat();
  const east = new THREE.Mesh(new THREE.PlaneGeometry(W, H - 0.2).rotateY(Math.PI / 2).translate(X1 + 0.02, F + 0.2 + (H - 0.2) / 2, cz), wave);
  const front = new THREE.Mesh(new THREE.PlaneGeometry(WW, H - 0.2).rotateY(-Math.PI / 2).translate(X0 - 0.02, F + 0.2 + (H - 0.2) / 2, Z1 - WW / 2), wave);
  const south = new THREE.Mesh(new THREE.PlaneGeometry(D, H - 0.2).translate(cx, F + 0.2 + (H - 0.2) / 2, Z1 + 0.02), wave);
  // lettering on both long fascias: west towards the hall, east towards the road
  const west = new THREE.Mesh(new THREE.PlaneGeometry(Z1 + 0.3 - zf, 0.7).rotateY(-Math.PI / 2).translate(X0 - 0.34, top + 0.4, (zf + Z1 + 0.3) / 2), signMat(Z1 + 0.3 - zf, 0.7));
  const eastSign = new THREE.Mesh(new THREE.PlaneGeometry(W + 0.5, 0.7).rotateY(Math.PI / 2).translate(X1 + 0.34, top + 0.4, cz), signMat(W + 0.5, 0.7));
  // warm LED strip under the green fascia, round the curved corner and along both glass faces (video, dusk)
  const led = boostAtNight(new THREE.MeshStandardMaterial({ color: 0xffe2a8, emissive: 0xffc870, emissiveIntensity: 1.6 }), 1.2, 0.6);
  const ledArc = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.05, R + 0.05, 0.07, 32, 1, true, Math.PI, Math.PI / 2), led);
  ledArc.position.set(xf, top - 0.08, zf);
  g.add(ledArc, new THREE.Mesh(merge([
    new THREE.BoxGeometry(0.06, 0.07, Z1 - zf).translate(X0 - 0.05, top - 0.08, (zf + Z1) / 2),
    new THREE.BoxGeometry(X1 - xf, 0.07, 0.06).translate((xf + X1) / 2, top - 0.08, Z0 - 0.05),
  ]), led));
  // café tables inside, seen through the glass
  const inT = [], inC = [];
  for (const [x, z] of [[X0 + 1.4, Z0 + 4.2], [X0 + 1.2, Z0 + 6.6], [X0 + 3.4, Z0 + 1.3], [X0 + 2.6, Z0 + 3.0], [X0 + 1.3, Z1 - 1.0]]) {
    inT.push({ x, y: F, z, ry: x });
    inC.push({ x: x - 0.7, y: F, z, ry: 0 }, { x: x + 0.7, y: F, z, ry: Math.PI });
  }
  g.add(instances(table, solid, inT), instances(chair, solid, inC));
  g.add(mesh(merge(parts)), glass, new THREE.Mesh(merge(bulbs), warm), east, front, south, west, eastSign, ...corner);
  g.add(instances(shrub(77, [0x3f8f2a, 0x58a522]), leafMaterial, bushes));
  {   // the road side: a planted timber trough along the glass, a slatted service door and two wall lamps (it was bare panels to the paving)
    const bx = X1 + 0.75, ply = [], blm = [], n = 3;
    for (const [a, b] of [[Z0 + 0.2, cz - 0.9], [cz + 0.9, Z1 - 0.2]]) {
      const L = b - a, m = (a + b) / 2, t = [box(0.6, 0.5, L, 0x2b5f46, bx, G + 0.25, m), box(0.66, 0.05, L + 0.06, 0xb98a58, bx, G + 0.51, m), box(0.48, 0.03, L - 0.12, 0x3a2a1e, bx, G + 0.53, m)];
      for (let z = a + 0.12; z < b; z += 0.16) t.push(box(0.03, 0.42, 0.1, 0xa97a48, bx + 0.31, G + 0.25, z));
      g.add(mesh(merge(t)));
      for (let z = a + 0.3, k = 0; z < b - 0.15; z += 0.5, k++) (k % n === 1 ? blm : ply).push({ x: bx, y: G + 0.5, z, s: 0.62 + (k % 4) * 0.05, ry: k * 1.9 });
    }
    const d = [box(0.08, 2.3, 1.3, 0x1f4d3b, X1 + 0.1, F + 1.15, cz), box(0.06, 0.05, 1.5, 0xd9dee0, X1 + 0.14, F + 2.34, cz)];
    for (let y = 0.15; y < 2.2; y += 0.11) d.push(box(0.04, 0.06, 1.14, 0x2f6a4f, X1 + 0.15, F + y, cz)); d.push(box(0.06, 0.3, 0.04, 0xd9dee0, X1 + 0.2, F + 1.1, cz + 0.45), box(1.0, 0.1, 1.6, 0x9aa09d, X1 + 0.8, G + 0.05, cz));
    const lamps = [-1.15, 1.15].map((o) => box(0.12, 0.5, 0.14, 0xfff0d0, X1 + 0.18, F + 2.1, cz + o));
    g.add(mesh(merge(d)), mesh(merge(lamps), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xf6ead2, roughness: 0.4 }), 0xffcf90, 1.6), false));
    g.add(instances(shrub(931, [0x3f7f2c, 0x5c9a34]), leafMaterial, ply, false), instances(flowerClump(932, 0xf6f1e4), leafMaterial, blm, false));
  }
  g.scale.z = -1; g.position.z = 2 * cz;
  outer.add(g);
  outdoorTerrace(outer, table, chair);
  muralWall(outer);
}

// plank deck and grey pavers, drawn once on canvases
function deckMat() {
  const map = canvasTexture(512, 512, (c) => {
    for (let i = 0; i < 16; i++) {
      const l = 38 + ((i * 37) % 11);
      c.fillStyle = `hsl(24, 42%, ${l}%)`; c.fillRect(0, i * 32, 512, 30);
      c.fillStyle = 'rgba(40,20,10,0.55)'; c.fillRect(0, i * 32 + 30, 512, 2);
      for (let k = 0; k < 14; k++) { c.fillStyle = `rgba(70,35,15,${0.08 + (k % 3) * 0.04})`; c.fillRect((k * 97 + i * 53) % 512, i * 32 + 4 + (k % 5) * 5, 60 + (k % 4) * 20, 1.5); }
      c.fillStyle = 'rgba(30,15,8,0.6)'; c.fillRect(((i * 211) % 400) + 40, i * 32, 2, 30);
    }
  });
  return new THREE.MeshStandardMaterial({ map, roughness: 0.72 });
}
function paverMat() {
  const map = canvasTexture(512, 512, (c) => {
    c.fillStyle = '#9b9f9c'; c.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) {
      const l = 58 + ((x * 7 + y * 13) % 9);
      c.fillStyle = `hsl(150, 3%, ${l}%)`; c.fillRect(x * 128 + (y % 2) * 64 + 2, y * 64 + 2, 124, 60);
      for (let k = 0; k < 40; k++) { c.fillStyle = `rgba(${k % 2 ? 255 : 40},${k % 2 ? 255 : 40},${k % 2 ? 255 : 40},0.08)`; c.fillRect(((x * 128 + k * 29 + y * 17) % 512), y * 64 + 4 + ((k * 11) % 56), 2, 2); }
    }
  });
  map.repeat.set(3, 3);
  return new THREE.MeshStandardMaterial({ map, roughness: 0.85 });
}

// the open-air terrace beyond the canopy's end (TikTok @saigondidautaaa, 4-29): mint tables on grey pavers,
// a strip of plank decking by the river rail, slatted benches, brown folding deck chairs and a white market umbrella
function outdoorTerrace(g, table, chair) {
  const parts = [];
  const pave = new THREE.Mesh(new THREE.PlaneGeometry(22, 12).rotateX(-Math.PI / 2).translate(-3, G + 0.012, 35.0), paverMat());
  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 10.5).translate(-9.8, G + 0.05, 34.4), deckMat());
  pave.receiveShadow = deck.receiveShadow = true;
  g.add(pave, deck);
  const tables = [], chairs = [];
  for (const [x, z] of [[-4.5, 32.6], [-2.0, 33.2], [0.6, 32.6], [-5.2, 35.2], [-2.6, 35.8], [0.0, 35.4], [-9.6, 31.4], [-9.8, 34.4]]) {
    tables.push({ x, y: G, z, ry: x * 3 });
    chairs.push({ x: x - 0.7, y: G, z, ry: 0 }, { x: x + 0.7, y: G, z, ry: Math.PI });
  }
  g.add(instances(table, solid, tables), instances(chair, solid, chairs));
  {
    const rnd = rng(512), leafs = [];
    for (const [x, z, sc] of [[1.8, 31.0, 1.1], [-7.0, 30.6, 0.95], [2.4, 35.2, 1.0], [-6.8, 36.6, 0.9]]) { const t = tropical(x, G, z, sc, rnd); parts.push(...t.pots); leafs.push(...t.leaves); }
    const m = new THREE.Mesh(merge(leafs), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide })); m.castShadow = true; g.add(m);
  }
  // slatted grey-green benches along the rail, facing the river
  for (const z of [30.4, 33.6, 36.8]) {
    for (let k = 0; k < 5; k++) parts.push(box(0.09, 0.04, 2.2, 0x9ccbb7, -12.3 + k * 0.1, G + 0.46, z));
    for (const dz of [-0.95, 0.95]) parts.push(box(0.48, 0.44, 0.06, 0x86b8a3, -12.1, G + 0.22, z + dz));
  }
  // brown folding deck chairs round a white market umbrella
  const ux = -8.0, uz = 39.6;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2, x = ux + Math.cos(a) * 2.0, z = uz + Math.sin(a) * 2.0, ry = -a + Math.PI / 2;
    const c = Math.cos(ry), sn = Math.sin(ry), at = (dx, dz) => [x + dx * c + dz * sn, z - dx * sn + dz * c];
    const [sx, sz] = at(0, 0), [bx, bz] = at(0, 0.32);
    parts.push(box(0.56, 0.04, 0.5, 0x8a4f2a, sx, G + 0.36, sz, ry), box(0.56, 0.6, 0.04, 0x8a4f2a, bx, G + 0.66, bz, ry, -0.3));
    for (const dx of [-0.29, 0.29]) { const [lx, lz] = at(dx, 0); parts.push(box(0.04, 0.4, 0.62, 0x5a3218, lx, G + 0.2, lz, ry)); }
  }
  parts.push(cyl(0.04, 0.04, 2.6, 0xeeeeea, ux, G + 1.3, uz, 8), cyl(0.04, 2.2, 0.55, 0xd9d3c4, ux, G + 2.65, uz, 12), cyl(0.5, 0.5, 0.1, 0x6f7472, ux, G + 0.05, uz, 16));
  g.add(mesh(merge(parts)));
}

// the colourful painted wall that continues the café front towards the middle of the hall (user photo 5):
// bold abstract shapes in orange, pink, teal, blue and yellow with white strokes, under the same ribbed green band
function muralMat(w, h, seed) {
  const r = rng(seed);
  const map = canvasTexture(1024, Math.round(1024 * h / w), (c, W, H) => {
    const sky = c.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#ff9a3c'); sky.addColorStop(0.45, '#ff5f6d'); sky.addColorStop(1, '#ffc94a');
    c.fillStyle = sky; c.fillRect(0, 0, W, H);
    const cols = ['#17a2b8', '#1f5fbf', '#ffd23f', '#e8432e', '#2ec4a6', '#7b3fbf', '#ff7ab6', '#0e7c66'];
    for (let i = 0; i < 70; i++) {
      c.fillStyle = cols[Math.floor(r() * cols.length)];
      c.beginPath();
      const x = r() * W, y = r() * H, s = 140 + r() * 320;
      c.moveTo(x, y);
      for (let k = 0; k < 4; k++) c.bezierCurveTo(x + (r() - 0.5) * s * 2, y + (r() - 0.5) * s * 2, x + (r() - 0.5) * s * 2, y + (r() - 0.5) * s * 2, x + (r() - 0.5) * s, y + (r() - 0.5) * s);
      c.closePath(); c.fill();
    }
    // a river with a white arch bridge across the bottom third: a local touch
    c.fillStyle = '#1b6fd1'; c.fillRect(0, H * 0.72, W, H * 0.12);
    c.strokeStyle = '#ffffff'; c.lineWidth = 10; c.beginPath(); c.moveTo(W * 0.15, H * 0.72); c.quadraticCurveTo(W * 0.5, H * 0.18, W * 0.85, H * 0.72); c.stroke();
    c.lineWidth = 3; for (let k = 1; k < 10; k++) { const t = k / 10; c.beginPath(); c.moveTo(W * (0.15 + 0.7 * t), H * 0.72); c.lineTo(W * 0.5, H * 0.18 + Math.abs(t - 0.5) * H * 0.3 + H * 0.12); c.stroke(); }
    c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 6;
    for (let i = 0; i < 9; i++) { c.beginPath(); const x = r() * W, y = r() * H; c.arc(x, y, 20 + r() * 60, r() * 6, r() * 6 + 2.5); c.stroke(); }
    for (let i = 0; i < 400; i++) { c.fillStyle = `rgba(${r() > 0.5 ? 255 : 0},${r() > 0.5 ? 255 : 0},${r() > 0.5 ? 255 : 0},0.25)`; c.fillRect(r() * W, r() * H, 3, 3); } // spray speckle
  }, { repeat: false });
  return new THREE.MeshStandardMaterial({ map, roughness: 0.75 });
}
function muralWall(g) {
  const x0 = X0, x1 = X0 + 1.8, zA = 15.6, zB = Z0 - 0.05, h = H, len = zB - zA, cz = (zA + zB) / 2;
  const parts = [box(x1 - x0, h, len, 0xdfe9dc, (x0 + x1) / 2, F + h / 2, cz), box(x1 - x0 + 0.3, 0.2, len + 0.3, 0x9aa09d, (x0 + x1) / 2, G + 0.1, cz)];
  // ribbed green band and silver trims continue over the wall
  const top = F + H;
  const band = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0 + 0.35, 0.8, len).translate((x0 + x1) / 2 - 0.17, top + 0.4, cz), ribMat(20));
  for (const y of [top + 0.02, top + 0.8]) parts.push(box(x1 - x0 + 0.39, 0.05, len + 0.04, 0xd9dee0, (x0 + x1) / 2 - 0.17, y, cz));
  // mural on the terrace face (-x) and on the end facing the ticket kiosk (-z), framed in steel
  const front = new THREE.Mesh(new THREE.PlaneGeometry(len - 0.2, h - 0.25).rotateY(-Math.PI / 2).translate(x0 - 0.02, F + 0.15 + (h - 0.25) / 2, cz), muralMat(len, h, 77));
  const end = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 - 0.1, h - 0.25).rotateY(Math.PI).translate((x0 + x1) / 2, F + 0.15 + (h - 0.25) / 2, zA - 0.02), muralMat(x1 - x0, h, 91));
  parts.push(box(0.06, h - 0.15, 0.06, 0xd9dee0, x0 - 0.03, F + h / 2, zA + 0.05), box(0.06, 0.06, len, 0xd9dee0, x0 - 0.03, F + 0.12, cz));
  for (const m of [front, end, band]) { m.receiveShadow = true; }
  g.add(mesh(merge(parts)), band, front, end);
}
