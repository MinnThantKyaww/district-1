// Công trường Mê Linh and the towers around it, from the Street View photos at "1 Công trường Mê Linh" and "2 Tôn Đức Thắng":
//   Vietcombank Tower (5 Công trường Mê Linh, about 206 m): a tapering glass shaft that steps in as it rises, a stone podium, a crown that
//   narrows to a pyramid and a long mast; OSM puts it at world (-431, 475) and its mapped footprint is the wedge x -464..-403, z 449..500.
//   Hilton Saigon (11 Công trường Mê Linh, OSM (-414, 547)): a glass slab with stepped terraces and a pale crown.
//   The Trần Hưng Đạo statue in the oval park: a tan granite shaft on low steps inside a round pool, the figure facing the river.
// None of the brand lettering is built.  Heights are judged from the photos (the tower from its published 206 m).
import * as THREE from 'three';
import { coatedGlass } from './materials.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, cyl, ball, rod, v3, merge, mesh, instances, rng, paint, canvasTexture, batch, farCopy } from './kit.js';
import { wornPaint } from './roadwear.js';
import { shrub, shadeTree, plant, leafMaterial, youngTree, flowerClump, grassTuft, grassMaterial } from './plants.js';
import { glassMaterial } from './marina.js';
import { glowAtNight, lightWindows } from './paint.js';
import { poolWater, poolJets } from './poolwater.js';
import { melinhPoint, renaissance } from './melinhsquare.js';
import { mystHotel, grandSaigon } from './melinhhotels.js';

export const VCB = { x: -436, z: 478, ry: 1.18 };   // the front faces the statue; the wing and the yard stay inside the mapped plot, off the roads
// fitted to the mapped Hilton outline (OSM building ring 297, x -428..-403, z 523..570): long side north-south, the broad glass face
// looking east over the square, at least 3 m of pavement to every kerb (loop road 835, Thi Sách 1213, Tôn Đức Thắng 256)
export const HILTON = { x: -417, z: 541, ry: -1.48 };
export const STATUE = { x: -327, z: 520 };   // the statue stands on the flat river-side edge of a half-round plaza (satellite): radius ~45 m, opening west
export const BITEXCO = { x: -551, z: 900 };      // Bitexco Financial Tower, 2 Hải Triều: OSM footprint x -589..-513, z 861..939
// the other buildings round the square, from OSM names and positions (Overpass) and the mapped footprints' orientation
const OTHERS = {
  renaissance: { x: -356, z: 626, ry: 1.11 },     // Khách sạn Renaissance Riverside Sài Gòn, 21 floors
  melinh: { x: -404, z: 606, ry: -2.46 },         // Mê Linh Point
  grand: { x: -371, z: 722, ry: -0.74 },          // Grand Hotel (1930 colonial)
  majestic: { x: -386, z: 781, ry: -0.73 },       // Majestic Hotel (1925 colonial)
  times: { x: -508, z: 859, ry: -2.33 },          // Saigon Times Square, OSM footprint centre (map ring 541), 22–36 Nguyễn Huệ
  sunwah: { x: -685.5, z: 698, ry: 0.18 },        // Sunwah Tower, mapped footprint 1221; 115 Nguyễn Huệ
  myst: { x: -448, z: 584, ry: 2.25 },            // The Myst Đồng Khởi, on the triangular block north of Huấn Nghiệp (Google satellite)
  grandsg: { x: -434, z: 650, ry: 2.454 },         // Hotel Grand Saigon, the wedge south of Huấn Nghiệp (OSM way 127)
};
// mapped footprints those buildings replace (skip rule used by far.js)
export const inCircleTowers = (x, z) => Math.hypot(x - BITEXCO.x, z - BITEXCO.z) < 52 || Object.values(OTHERS).some((o) => Math.hypot(x - o.x, z - o.z) < 30) || Math.hypot(x - VCB.x, z - VCB.z) < 42 || Math.hypot(x - HILTON.x, z - HILTON.z) < 28 || (Math.hypot(x - STATUE.x, z - STATUE.z) < 47 && x < STATUE.x + 8);
// the pavement in front of Melinh Point's doors: no street trees there, only its own planters (Street View)
export const inMelinhDoors = (x, z) => { const dx = x - OTHERS.melinh.x, dz = z - OTHERS.melinh.z, v = dx * Math.sin(2.25) + dz * Math.cos(2.25), u = dx * Math.cos(2.25) - dz * Math.sin(2.25); return v > 0 && v < 34 && Math.abs(u) < 19; };
// the two zebra crossings over Tôn Đức Thắng beside the square, relative to the statue: [z, middle of the road there, slope of the road]
export const CROSSINGS = [[-27, 21.0, -0.07], [5, 18.7, -0.07]];
export const onCrossing = (x, z) => CROSSINGS.some(([cz, cx]) => Math.abs(z - STATUE.z - cz) < 4 && Math.abs(x - STATUE.x - cx) < 11);
export const inMeLinh = (x, z) => (Math.hypot(x - STATUE.x, z - STATUE.z) < 47 && x < STATUE.x + 6) || (x >= STATUE.x && x < STATUE.x + 15 && Math.abs(z - STATUE.z) < 36);

const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, ...o });
const clean = (p) => { const f = p.index ? p.toNonIndexed() : p; f.deleteAttribute('uv'); return f; };
// a square frustum: side width `w0` at the bottom, `w1` at the top
const frustum = (w0, w1, h, color, y) => cyl((w1 * Math.SQRT1_2), (w0 * Math.SQRT1_2), h, color, 0, y + h / 2, 0, 4, 0, 0, Math.PI / 4);

function vietcombank() {
  // Vietcombank Tower, 5 Công trường Mê Linh (Pelli Clarke Pelli, 2015, 206 m to the tip), from the user's Street Views, front (+z) and side:
  // a giant order of round stone columns with the bank's name on the beam, a glass and steel canopy, flags and green letters in front;
  // a shaft of blue glass between cream stone piers and fine fins with a glazed strip up the middle; a stepped crown with a flat white spire;
  // and a lower wing behind with close vertical louvres. Widths and step heights are judged from the photos.
  const g = new THREE.Group();
  const glass = [], stone = [], steel = [], dark = [], red = [], lights = [], clipped = [];
  const STONE = 0xd9d2c2, PALE = 0xe8e4da, TAN = 0xcbbfa6, GL = 0x67829e, GL2 = 0x8aa3bb;
  const TW = 33, F = 23, B = -9, CZ = (F + B) / 2, TD = F - B;
  const litTex = canvasTexture(256, 256, (c, w, h) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
    const rr = rng(63);
    for (let y = 0; y < 8; y++) { const busy = rr(); for (let x = 0; x < 8; x++) if (rr() < busy * 0.75) { c.fillStyle = rr() < 0.75 ? '#ffd9a0' : '#e4eeff'; c.fillRect(x * 32 + 4, y * 32 + 8, 24, 18); } }
  });
  const lit = (w, h, d, x, y, z) => {   // lit offices at night, invisible by day
    const t = litTex.clone(); t.needsUpdate = true; t.repeat.set(Math.max(w, d) / 14, h / 31);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, h, d + 0.2), glowAtNight(new THREE.MeshStandardMaterial({ color: 0x000000, emissiveMap: t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), 0xffffff, 0.4));
    m.position.set(x, y, z); g.add(m);
  };
  // the four faces of a box: place(u, out) gives a point `u` along the face and `out` proud of it
  const faces = (w, d, cz, fn) => [[0, w, d / 2], [Math.PI / 2, d, w / 2], [Math.PI, w, d / 2], [-Math.PI / 2, d, w / 2]].forEach(([ang, len, off], f) => {
    const ca = Math.cos(ang), sa = Math.sin(ang);
    fn((u, out) => [u * ca + (off + out) * sa, cz - u * sa + (off + out) * ca], len, ang, f);
  });
  const fin = (at, ang, u, y0, y1, w, d, color, list = stone) => { const [x, z] = at(u, d / 2); list.push(box(w, y1 - y0, d, color, x, (y0 + y1) / 2, z, ang)); };

  // one stage of the tower: glass core, floor lines, corner and quarter stone piers, fine fins between
  const stage = (w, d, y0, y1, piers) => {
    glass.push(box(w, y1 - y0, d, GL, 0, (y0 + y1) / 2, CZ));
    lit(w, y1 - y0, d, 0, (y0 + y1) / 2, CZ);
    for (let y = y0 + 3.9; y < y1 - 1; y += 3.9) steel.push(box(w + 0.16, 0.22, d + 0.16, 0xc9ced2, 0, y, CZ));
    faces(w, d, CZ, (at, len, ang, f) => {
      const slot = f % 2 === 0 ? 3.0 : 0, q = len * 0.3;
      for (const s of [-1, 1]) { fin(at, ang, s * (len / 2 - 1.0), y0, y1, 2.0, 0.8, STONE); if (piers) fin(at, ang, s * q, y0, y1, 1.15, 0.65, TAN); }
      for (let u = -len / 2 + 2.6; u <= len / 2 - 2.5; u += 1.55) {
        if (Math.abs(u) < slot || (piers && Math.abs(Math.abs(u) - q) < 0.9)) continue;
        fin(at, ang, u, y0, y1, 0.2, 0.42, PALE);
      }
    });
    stone.push(box(w + 1.0, 0.7, d + 1.0, PALE, 0, y1 - 0.35, CZ), box(w + 0.4, 1.3, d + 0.4, STONE, 0, y1 + 0.3, CZ));
  };
  stage(TW, TD, 24, 150, true);
  stage(29, 28, 151, 163, true);
  stage(24, 23, 164, 173, false);
  stage(18.5, 17, 174, 182, false);
  stage(12, 11, 183, 189, false);
  // the glazed strip up the middle of the front and back faces, a little proud, rising past each step
  for (const s of [1, -1]) {
    for (const [y0, y1, d] of [[26, 150, TD], [151, 163, 28], [164, 173, 23], [174, 182, 17], [183, 191, 11]]) {
      const z = CZ + s * (d / 2 + 0.45);
      glass.push(box(5.4, y1 - y0, 0.9, GL2, 0, (y0 + y1) / 2, z));
      for (const x of [-2.8, 0, 2.8]) stone.push(box(x ? 0.35 : 0.16, y1 - y0, 0.3, PALE, x, (y0 + y1) / 2, z + s * 0.5));
      for (let y = y0 + 1.95; y < y1; y += 1.95) steel.push(box(5.4, 0.12, 0.12, 0xd4d8da, 0, y, z + s * 0.5));
    }
  }
  // crown: the flat white spire standing at the front of the top step, on a small clad base, with two arms (the Street View looking up)
  const sz = CZ + 5.6;
  stone.push(box(5, 2.4, 4, PALE, 0, 190.6, CZ + 3), box(2.2, 27, 0.9, 0xf4f2ec, 0, 189 + 7.5, sz), box(1.4, 8, 0.7, 0xf4f2ec, 0, 205 - 3, sz), box(6.4, 0.9, 1.4, 0xcfd3d6, 0, 188, sz), box(0.5, 16, 0.5, 0xcfd3d6, -1.6, 190, sz - 0.6), box(0.5, 16, 0.5, 0xcfd3d6, 1.6, 190, sz - 0.6));
  for (const s of [-1, 1]) lights.push(box(0.14, 22, 0.14, 0xfff0d0, s * 1.15, 194, sz + 0.5));
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xff3b30 }), 0xff2a20, 2.6));
  beacon.position.set(0, 206.4, sz); g.add(beacon);

  // the wing behind: lower, with close stone louvres on its sides and back, and a lower step at the far end
  for (const [w, z0, z1, h] of [[30, -18, B, 74], [28, -22, -18, 62]]) {
    const d = z1 - z0, cz = (z0 + z1) / 2;
    glass.push(box(w, h, d, 0x5b7590, 0, h / 2, cz));
    lit(w, h - 6, d, 0, h / 2 + 3, cz);
    for (let y = 6; y < h; y += 3.9) stone.push(box(w + 0.3, 0.5, d + 0.3, STONE, 0, y, cz));
    faces(w, d, cz, (at, len, ang) => {
      for (let u = -len / 2 + 0.4; u <= len / 2 - 0.3; u += 1.5) fin(at, ang, u, 6, h - 0.5, 0.28, 0.7, PALE);
      for (const s of [-1, 1]) fin(at, ang, s * (len / 2 - 0.6), 0, h, 1.2, 0.9, STONE);
      for (let u = -len / 2 + 6; u < len / 2 - 3; u += 6) fin(at, ang, u, 0, 6, 0.9, 0.8, TAN);
    });
    stone.push(box(w + 1.2, 1.2, d + 1.2, STONE, 0, h + 0.4, cz), box(w * 0.5, 2.6, d * 0.4, TAN, 0, h + 2.2, cz));
  }

  // the base: glass set back behind six giant round columns, stone spandrels, the name beam and its cornice
  glass.push(box(TW - 1.4, 22, TD - 1.4, 0x22384a, 0, 11, CZ - 0.6));
  lit(TW - 1.4, 18, TD - 1.4, 0, 11, CZ - 0.6);
  const COLX = [-15.4, -9.24, -3.08, 3.08, 9.24, 15.4];
  for (const x of COLX) {
    stone.push(cyl(1.3, 1.38, 20.2, STONE, x, 10.1, F + 0.9, 20), cyl(1.55, 1.55, 0.7, TAN, x, 0.35, F + 0.9, 20), cyl(1.48, 1.35, 0.55, PALE, x, 19.9, F + 0.9, 20));
    for (let y = 2.6; y < 19; y += 2.4) dark.push(cyl(1.39 - y * 0.004, 1.39 - y * 0.004, 0.05, 0x9d9585, x, y, F + 0.9, 20));   // stone joints
  }
  for (let k = 0; k < 5; k++) {
    const x = (COLX[k] + COLX[k + 1]) / 2;
    stone.push(box(4.2, 1.9, 0.8, PALE, x, 11.2, F - 0.2), box(4.2, 0.6, 0.5, STONE, x, 16.6, F - 0.2));
    for (const dx of [-1.05, 0, 1.05]) steel.push(box(0.1, 8.5, 0.1, 0xb9c2c8, x + dx, 16.2, F - 0.55), box(0.1, 7.4, 0.1, 0xb9c2c8, x + dx, 4.2, F - 0.55));
  }
  stone.push(box(TW + 1.4, 3.0, 4.0, PALE, 0, 21.6, F + 0.4), box(TW + 2.6, 0.7, 5.0, STONE, 0, 23.45, F + 0.4), box(TW + 1.0, 0.4, 4.4, TAN, 0, 20.1, F + 0.4));
  for (const s of [-1, 1]) for (let z = B + 2; z < F - 2; z += 5.8) stone.push(box(1.0, 22, 1.5, STONE, s * (TW / 2 - 0.2), 11, z));
  for (const s of [-1, 1]) stone.push(box(1.2, 3.0, TD, PALE, s * (TW / 2 - 0.1), 21.6, CZ), box(1.0, 1.6, TD, STONE, s * (TW / 2 - 0.2), 11.2, CZ));
  const nameMat = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.2, transparent: true, alphaTest: 0.1, map: canvasTexture(2048, 128, (c, w, h) => {
    const t = 'Ngân hàng TMCP Ngoại thương Việt Nam';
    c.font = '700 96px Arial, sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'center';
    const fit = Math.min(1, (w - 30) / c.measureText(t).width);
    c.translate(w / 2, h / 2); c.scale(fit, 1); c.fillStyle = '#0f3f27'; c.fillText(t, 4, 5); c.fillStyle = '#1f7a48'; c.fillText(t, 0, 0);
  }, { repeat: false }) });
  nameMat.emissiveMap = nameMat.map; glowAtNight(nameMat, 0xbfffd8, 3.2);
  const name = new THREE.Mesh(new THREE.PlaneGeometry(30, 1.9), nameMat); name.position.set(0, 21.6, F + 2.45); g.add(name);
  // the bank's mark: a green rounded shield with a notch, on a white plaque
  const shield = (c, s) => { c.fillStyle = '#1f8a4c'; c.beginPath(); c.moveTo(0.1 * s, 0.2 * s); c.quadraticCurveTo(0.5 * s, 0.02 * s, 0.9 * s, 0.2 * s); c.quadraticCurveTo(0.82 * s, 0.68 * s, 0.5 * s, 0.93 * s); c.quadraticCurveTo(0.18 * s, 0.68 * s, 0.1 * s, 0.2 * s); c.fill(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.moveTo(0.3 * s, 0.3 * s); c.quadraticCurveTo(0.5 * s, 0.24 * s, 0.7 * s, 0.3 * s); c.lineTo(0.5 * s, 0.62 * s); c.fill(); c.globalCompositeOperation = 'source-over'; };
  const plaque = new THREE.MeshStandardMaterial({ roughness: 0.4, map: canvasTexture(256, 256, (c) => { shield(c, 256); c.globalCompositeOperation = 'destination-over'; c.fillStyle = '#f4f4f0'; c.fillRect(0, 0, 256, 256); c.globalCompositeOperation = 'source-over'; }, { repeat: false }) });
  plaque.emissiveMap = plaque.map; glowAtNight(plaque, 0xffffff, 0.7);
  stone.push(box(4.0, 4.0, 1.4, PALE, -6.16, 12.4, F + 0.7));
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), plaque); logo.position.set(-6.16, 12.4, F + 1.42); g.add(logo);

  // canopy: a glass roof on steel arms reaching out from the columns, a little above the doors
  for (let x = -19; x <= 17.1; x += 4.0) steel.push(box(0.25, 0.45, 7.0, 0xb6bec4, x, 8.0, F + 5.2, 0, -0.06), box(0.14, 0.14, 4.6, 0xb6bec4, x, 9.3, F + 3.9, 0, 0.5));
  steel.push(box(36.5, 0.35, 0.35, 0xb6bec4, -1, 7.8, F + 8.6), box(36.5, 0.2, 0.2, 0xb6bec4, -1, 8.25, F + 5.2), box(36.5, 0.3, 0.3, 0xb6bec4, -1, 8.4, F + 2.4));
  const canopy = new THREE.Mesh(new THREE.PlaneGeometry(36.5, 6.8), new THREE.MeshStandardMaterial({ color: 0xbfe0e6, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }));
  canopy.rotation.x = -Math.PI / 2 - 0.06; canopy.position.set(-1, 8.3, F + 5.2); g.add(canopy);
  for (let x = -12; x <= 12; x += 6) lights.push(box(1.6, 0.08, 0.3, 0xfff0d0, x, 7.6, F + 3.2));
  // entrance doors in dark frames
  for (const x of [-6.16, 0, 6.16]) { dark.push(box(4.0, 4.4, 0.2, 0x1c2a33, x, 2.2, F - 0.5)); for (const dx of [-2, 0, 2]) steel.push(box(0.14, 4.4, 0.14, 0xcfd4d8, x + dx, 2.2, F - 0.34)); steel.push(box(4.1, 0.16, 0.16, 0xcfd4d8, x, 4.4, F - 0.34)); }

  // the forecourt: pale paving, the red brick drive, steps to the doors, a low stone wall with the green letters, clipped columns, six flags
  stone.push(box(40, 0.16, 12, 0xcdc8bc, -1, 0.1, F + 8));
  red.push(box(8.5, 0.06, 12.4, 0x9c5b4c, 2, 0.22, F + 8));
  for (let k = 0; k < 6; k++) stone.push(box(8, 0.17, 0.45, PALE, 11.5, 0.26 + k * 0.17, F + 5.4 - k * 0.45));
  stone.push(box(14.6, 0.9, 1.6, PALE, -10.5, 0.55, F + 11), box(0.5, 1.1, 3, STONE, -2.8, 0.65, F + 10.5), box(0.5, 1.1, 3, STONE, 6.9, 0.65, F + 10.5));
  red.push(box(1.7, 2.3, 0.8, 0xb47a5c, 17.2, 1.6, F + 9.5, 0, 0, 0.06), box(0.14, 1.5, 0.05, 0x7a2a1c, 17.2, 1.7, F + 9.92));
  const word = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.15, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, map: canvasTexture(1024, 200, (c, w, h) => {
    c.font = '900 150px Arial, sans-serif'; c.textBaseline = 'alphabetic'; const t = 'Vietcombank';
    const fit = Math.min(1, 800 / c.measureText(t).width);
    c.save(); c.translate(10, 165); c.scale(fit, 1); c.fillStyle = '#ffffff'; c.fillText(t, 0, 0); c.restore();
    c.save(); c.translate(822, 4); shield(c, 195); c.restore();
  }, { repeat: false }) });
  const deep = word.clone(); deep.color.set(0x145a32); word.color.set(0x22a058); word.emissiveMap = word.map; glowAtNight(word, 0x22a058, 0.8);
  for (let k = 0; k < 6; k++) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(12.6, 2.46), k === 5 ? word : deep); pl.position.set(-10.6, 2.0, F + 11.5 + k * 0.06); g.add(pl); }
  for (let k = 0; k < 8; k++) for (let t = 0; t < 5; t++) clipped.push({ x: -17 + k * 1.85, y: 0.2 + t * 0.9, z: F + 9.4, ry: k * 2 + t, s: 2.0 - t * 0.16, sy: 1.0 });
  for (const x of [15.8, 18.4, -19.5]) for (let t = 0; t < 3; t++) clipped.push({ x, y: 0.2 + t * 0.75, z: F + 8 - t * 0.1, ry: t * 2, s: 2.0 - t * 0.45 });
  const flagMats = [['#1f8a4c', 0], ['#14543a', 0], ['#da251d', 1], ['#da251d', 1], ['#e9eef2', 0], ['#2f8f55', 0]].map(([col, star]) => new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8, map: canvasTexture(192, 128, (c, w, h) => {
    c.fillStyle = col; c.fillRect(0, 0, w, h);
    if (star) { c.fillStyle = '#ffdd00'; c.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, r = k % 2 ? 17 : 44; c.lineTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); } c.fill(); }
    else { c.fillStyle = col === '#e9eef2' ? '#1f8a4c' : '#ffffff'; c.beginPath(); c.moveTo(70, 40); c.lineTo(122, 40); c.lineTo(96, 92); c.fill(); }
  }, { repeat: false }) }));
  flagMats.forEach((m, k) => {
    const x = -15.5 + k * 2.3;
    steel.push(cyl(0.07, 0.11, 15, 0xd6dade, x, 7.6, F + 10.6, 10), ball(0.16, 0xd8c27a, x, 15.2, F + 10.6, 1));
    const geo = new THREE.PlaneGeometry(2.0, 1.35, 12, 4), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = (p.getX(i) + 1) / 2; p.setZ(i, Math.sin(u * 7 + k) * 0.22 * u); p.setY(i, p.getY(i) - u * u * 0.7); p.setX(i, p.getX(i) * 0.8); }
    geo.computeVertexNormals();
    const fl = new THREE.Mesh(geo, m); fl.position.set(x + 0.88, 14.2, F + 10.6); g.add(fl);
  });

  g.add(
    mesh(merge(glass.map(clean)), glassMaterial()),
    mesh(merge(stone.map(clean)), std({ roughness: 0.62 })),
    mesh(merge(steel.map(clean)), std({ roughness: 0.4, metalness: 0.45 })),
    mesh(merge(dark.map(clean)), std({ roughness: 0.5 })),
    mesh(merge(red.map(clean)), std({ roughness: 0.85 })),
    new THREE.Mesh(merge(lights.map(clean)), glowAtNight(new THREE.MeshStandardMaterial({ vertexColors: true }), 0xffe2a8, 1.4)),
    instances(shrub(66, [0x2c6424, 0x46862c]), leafMaterial, clipped),
    plant(shadeTree(34), [{ x: 20.5, y: 0.1, z: F + 11, s: 0.85, ry: 1 }, { x: -22, y: 0.1, z: F + 9, s: 0.95, ry: 3 }]),
  );
  g.position.set(VCB.x, 0, VCB.z);
  g.rotation.y = VCB.ry;
  return g;
}

function hilton() {
  const g = new THREE.Group();
  const glass = [], stone = [];
  const GL = 0x1f3448, GL2 = 0x28405a, SLAB = 0xaab5bf;
  // Hilton Saigon, as the street photo shows it: a dark blue-grey glass slab whose every floor edge carries a pale projecting slab,
  // the floors stepping sideways in staggered groups so the long faces read as a stack of shifted terraces, and at the top a deep crown
  // of horizontal louvres wider than the shaft.
  const W = 34, D = 16, P = 20, FL = 3.6, TOP = 140;
  // the podium stands on the pavement: a stone plinth, a recessed glass lobby floor, then the banded podium above
  stone.push(box(W + 3.4, 0.45, D + 3.4, 0xd8d0bf, 0, 0.12, 0));
  glass.push(box(W + 0.6, 5.4, D + 0.6, 0x24323d, 0, 2.7, 0));
  for (let u = -W / 2; u <= W / 2 + 0.01; u += W / 8) for (const sz of [-1, 1]) stone.push(box(0.7, 5.4, 0.7, 0xe6dfcf, u, 2.7, sz * (D / 2 + 0.75)));
  for (const sx of [-1, 1]) for (let u = -D / 2; u <= D / 2 + 0.01; u += D / 4) stone.push(box(0.7, 5.4, 0.7, 0xe6dfcf, sx * (W / 2 + 0.75), 2.7, u));
  glass.push(box(W + 1.5, P - 5.4, D + 1.5, 0x2c3d4a, 0, (P + 5.4) / 2, 0));
  // the porte-cochère on the square side: a thin stone canopy on two slim posts over the doors
  stone.push(box(14, 0.5, 5, 0xe6dfcf, 0, 5.6, -(D / 2 + 3.7)), box(14.4, 0.12, 5.4, 0x8d9aa4, 0, 5.3, -(D / 2 + 3.7)));
  for (const sx of [-1, 1]) stone.push(box(0.35, 5.4, 0.35, 0x8d9aa4, sx * 6.2, 2.7, -(D / 2 + 5.8)));
  for (let y = 8; y < P; y += 4) stone.push(box(W + 2.4, 0.4, D + 2.4, 0xe6dfcf, 0, y, 0));
  stone.push(box(W + 2.4, 0.5, D + 2.4, 0xe6dfcf, 0, 5.6, 0));
  stone.push(box(W + 3, 1.2, D + 3, 0xe6dfcf, 0, P + 0.2, 0));
  let group = 0;
  for (let y = P + 1; y < TOP - 0.1; y += FL * 4, group++) {
    const h = Math.min(FL * 4, TOP - y), off = (group % 3 - 1) * 1.1, wd = W - (group > 4 ? 2 : 0) - (group > 6 ? 2 : 0);
    glass.push(box(wd, h, D, group % 2 ? GL2 : GL, off, y + h / 2, 0));
    for (let f = 0; f < 4; f++) { const yy = y + (f + 1) * FL - 0.1; if (yy < TOP) stone.push(box(wd + 1.2, 0.16, D + 1.2, SLAB, off, yy, 0)); }
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) stone.push(box(0.5, h, 0.5, 0x8d9aa4, off + sx * wd / 2, y + h / 2, sz * D / 2));
      for (let u = -D / 2 + 2.6; u <= D / 2 - 2.5; u += 2.5) stone.push(box(0.14, h, 0.1, 0x8fa6b8, off + sx * (wd / 2 + 0.06), y + h / 2, u));
    }
  }
  // fine mullions down every face, so the shaft reads as rooms of glass rather than grey bands
  for (let u = -W / 2 + 2.6; u <= W / 2 - 2.5; u += 2.5) for (const sz of [-1, 1]) stone.push(box(0.1, TOP - P, 0.14, 0x8fa6b8, u * 0.94, (P + TOP) / 2, sz * (D / 2 + 0.07)));
  // the crown (news photo): open louvres the same width as the shaft, folding up toward the statue side, over a dark core
  glass.push(box(W - 7, 11, D - 3, 0x2c3d4a, -1, TOP + 5.5, 0));
  for (let k = 0; k < 9; k++) { const y = TOP + 0.8 + k * 1.45, cut = k > 5 ? (k - 5) * 5 : 0; stone.push(box(W - 3 - cut, 0.3, D + 0.9, 0xc8d0d6, -cut / 2, y, 0)); }
  for (let u = -W / 2 + 2; u <= W / 2 - 2; u += 6) for (const sz of [-1, 1]) stone.push(box(0.3, u > W / 2 - 14 ? 8 : 13.5, 0.3, 0x8d9aa4, u, TOP + (u > W / 2 - 14 ? 4 : 6.75), sz * D / 2));
  // pale floor lines round the podium, as on the tower
  for (let y = 10; y < P; y += 4) stone.push(box(W + 3.2, 0.14, D + 3.2, SLAB, 0, y, 0));
  g.add(mesh(merge(glass.map(clean)), lightWindows(coatedGlass({ vertexColors: true, roughness: 0.05, color: 0xd2d8de, mirror: 1.6 }), 2.5, FL)), mesh(merge(stone.map(clean)), std({ roughness: 0.6 })));
  {   // the name in blue on the podium face that looks over the square (local -z, east)
    const map = canvasTexture(512, 160, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#e8f0ff'; c.font = 'italic 700 128px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Hilton', w / 2, h / 2); });
    const mat = glowAtNight(new THREE.MeshStandardMaterial({ map, transparent: true, alphaTest: 0.35, roughness: 0.4 }), 0x8fb4ff, 2.2);
    mat.emissiveMap = map;
    const name = new THREE.Mesh(new THREE.PlaneGeometry(13, 4), mat);
    name.position.set(0, P - 2.6, -(D / 2 + 1.75)); name.rotation.y = Math.PI;
    g.add(mesh(merge([box(13.6, 4.4, 0.3, 0x16305c, 0, P - 2.6, -(D / 2 + 1.55))].map(clean)), std({ roughness: 0.4 })), name);
  }
  g.position.set(HILTON.x, 0, HILTON.z);
  g.rotation.y = HILTON.ry;
  return g;
}

// the oval park's centre: round pool, granite base, terracotta pedestal, bronze figure facing east (the river)
function statue() {
  const g = new THREE.Group();
  const st = [], dark = [], hedge = [], flowers = [], zebras = [];
  const GRAN = 0x4b4a47, TAN = 0xc9a876, TAN2 = 0xd9c39a, CAP = 0xcdbf9f, RED = 0x7a3b2e;
  // Layout from the user's satellite crop and 2023-2025 drone photos (Google Images): a half-round plaza of pale stone (radius 45 m) opening
  // west; a wide half-round pool with darker water rings round the statue's stepped dais; six star-shaped hedge gardens on the arc; curved hedge
  // beds on the rim; flat planted strips and red crossings on the river side. Sizes are judged from the pictures, not surveyed.
  const CREAM = 0xdcd0b8, COPE = 0xd9cdb2, HEDGE = 0x2f5f2a;
  const topiary = [], clipped = [], tufts = [], lows = [];
  const hr = rng(55);
  const blooms = [[], [], [], []], BLOOM = [0xff6f61, 0xffffff, 0xffd23f, 0xe0489e];   // one colour per bed: coral, white, yellow, magenta
  const leafy = (x0, z0, x1, z1, sc = 0.82) => {   // a clipped hedge: overlapping shrubs along a line round a dark core
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 0.78);
    hedge.push(box(len, 0.34, 0.5, HEDGE, (x0 + x1) / 2, 0.3, (z0 + z1) / 2, Math.atan2(z0 - z1, x1 - x0)));
    for (let i = 0; i <= n; i++) clipped.push({ x: x0 + (x1 - x0) * i / n + (hr() - 0.5) * 0.12, y: 0.12, z: z0 + (z1 - z0) * i / n + (hr() - 0.5) * 0.12, ry: hr() * 6.3, s: sc * (1.1 + hr() * 0.16), sy: sc * 0.7 });
  };
  const layers = new Map();   // flat pieces gathered by paint, merged below
  const flat = (geo, color, y, rough = 0.92) => { const key = `${color}:${rough}`; if (!layers.has(key)) layers.set(key, { color, rough, list: [] }); geo.rotateX(-Math.PI / 2).translate(0, y, 0); layers.get(key).list.push(geo.toNonIndexed()); };
  const sector = (r0, r1, a0, a1) => new THREE.RingGeometry(r0, r1, 40, 1, Math.PI + a0, a1 - a0);   // a: 0 = due west, + = south
  const at = (a, r) => [-Math.cos(a) * r, Math.sin(a) * r];
  const paving = new THREE.MeshStandardMaterial({ roughness: 0.92, map: canvasTexture(256, 256, (c, w, h) => {
    c.fillStyle = '#b3aa98'; c.fillRect(0, 0, w, h);
    const rr = rng(5);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const tone = 198 + Math.floor(rr() * 26);
      c.fillStyle = `rgb(${tone + 6},${tone - 3},${tone - 22})`; c.fillRect(x * 32 + 1, y * 32 + 1, 30, 30);
    }
  }) });
  paving.map.repeat.set(22, 22);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(45, 72, Math.PI / 2, Math.PI), paving);
  floor.rotation.x = -Math.PI / 2; floor.position.y = 0.12; floor.receiveShadow = true;
  g.add(floor);
  // the grey key-pattern bands: round the pool, round the rim, and between the gardens
  flat(sector(23.6, 24.9, -Math.PI / 2, Math.PI / 2), 0x9d988a, 0.128);
  flat(sector(40.0, 40.9, -Math.PI / 2, Math.PI / 2), 0x9d988a, 0.128);
  const CELLS = [0, 1, 2, 3, 4, 5].map((i) => -Math.PI * 85 / 180 + i * Math.PI * 34 / 180);
  for (let i = 0; i < 5; i++) {
    const a = (CELLS[i] + CELLS[i + 1]) / 2, [x, z] = at(a, 32.4);
    st.push(box(15, 0.02, 0.9, 0xa8a393, x, 0.13, z, a));
    const [lx, lz] = at(a, 25.8);   // a lamp post where each band meets the pool walk
  }
  const discs = [];
  // a lantern post: stepped foot, fluted taper, collar, flared glass under a brass-tipped cap
  const lantern = (x, z, h) => {
    const I = 0x26433a, B = 0xc9a45c;
    dark.push(cyl(0.26, 0.3, 0.22, I, x, 0.21, z, 12), cyl(0.15, 0.24, 0.5, I, x, 0.57, z, 12), cyl(0.065, 0.12, h - 1.2, I, x, 0.8 + (h - 1.2) / 2, z, 10),
      cyl(0.14, 0.14, 0.07, B, x, 1.1, z, 12), cyl(0.13, 0.07, 0.24, I, x, h - 0.3, z, 10), cyl(0.2, 0.2, 0.05, B, x, h - 0.15, z, 6),
      cyl(0.08, 0.42, 0.26, I, x, h + 0.63, z, 6), cyl(0.1, 0.1, 0.08, I, x, h + 0.8, z, 6), ball(0.07, B, x, h + 0.9, z, 1));
    for (let k = 0; k < 6; k++) { const t = k * Math.PI / 3; dark.push(rod(v3(x + Math.cos(t) * 0.19, h - 0.12, z + Math.sin(t) * 0.19), v3(x + Math.cos(t) * 0.34, h + 0.5, z + Math.sin(t) * 0.34), 0.018, 0.018, I)); }
    discs.push(cyl(0.31, 0.17, 0.6, 0xfff0c4, x, h + 0.19, z, 6));
  };
  for (let i = 0; i < 5; i++) lantern(...at((CELLS[i] + CELLS[i + 1]) / 2, 25.8), 4.1);
  for (const z of [-12.5, 12.5]) lantern(8.2, z, 4.6);
  // six gardens: four angled hedge corners with a lawn inside each, a round clipped shrub in the middle, box balls at the openings
  for (const a of CELLS) {
    const [cx, cz] = at(a, 32.6), c = Math.cos(a), s = Math.sin(a);
    const P = (u, v) => [cx - c * u + s * v, cz + s * u + c * v];
    for (const su of [-1, 1]) for (const sv of [-1, 1]) {
      const q = [[6.0, 1.7], [6.0, 5.6], [1.7, 5.6], [1.7, 3.9], [3.9, 3.9], [3.9, 1.7], [6.0, 1.7]].map(([u, v]) => P(su * u, sv * v));
      for (let k = 0; k < q.length - 1; k++) leafy(q[k][0], q[k][1], q[k + 1][0], q[k + 1][1], 0.72);
      const [ax, az] = P(su * 4.95, sv * 3.65), [bx, bz] = P(su * 2.8, sv * 4.75);
      hedge.push(box(2.1, 0.26, 3.9, 0x3c7429, ax, 0.24, az, a), box(2.2, 0.26, 1.7, 0x3c7429, bx, 0.24, bz, a));   // the planted body of each corner
      const [lx, lz] = P(su * 4.9, sv * 4.7);
      st.push(box(1.9, 0.05, 1.9, 0x5f9433, lx, 0.15, lz, a));
      for (let k = 0; k < 14; k++) tufts.push({ x: lx + (hr() - 0.5) * 1.6, y: 0.15, z: lz + (hr() - 0.5) * 1.6, ry: hr() * 6.3, s: 0.45 + hr() * 0.3 });
    }
    const bed = blooms[CELLS.indexOf(a) % 4];
    for (const su of [-1, 1]) for (const sv of [-1, 1]) for (let k = 0; k < 9; k++) { const [x, z] = P(su * (4.1 + (k % 3) * 0.7 + hr() * 0.3), sv * (4.1 + Math.floor(k / 3) * 0.6 + hr() * 0.3)); bed.push({ x, y: 0.14, z, ry: hr() * 6.3, s: 0.75 + hr() * 0.2 }); }
    for (let k = 0; k < 9; k++) { const t = k / 9 * Math.PI * 2; bed.push({ x: cx + Math.cos(t) * 1.15, y: 0.3, z: cz + Math.sin(t) * 1.15, ry: t, s: 0.8 }); }
    for (let k = 0; k < 12; k++) { const t = k / 12 * Math.PI * 2; bed.push({ x: cx + Math.cos(t) * 2.35, y: 0.1, z: cz + Math.sin(t) * 2.35, ry: t, s: 0.7 }); }
    st.push(cyl(1.9, 1.9, 0.22, CREAM, cx, 0.2, cz, 24), cyl(1.65, 1.65, 0.24, 0x3c7429, cx, 0.22, cz, 24));
    lows.push({ x: cx, y: 0.3, z: cz, ry: a * 7, s: 1.7, sy: 1.3 });
    for (const [u, v] of [[6.3, 0], [-6.3, 0], [0, 5.9], [0, -5.9]]) { const [x, z] = P(u, v); topiary.push({ x, y: 0.02, z }); }
  }
  // the rim: seven curved hedge beds with openings between them
  for (let i = 0; i < 7; i++) {
    const a0 = -Math.PI / 2 + i * Math.PI / 7 + 0.045, a1 = -Math.PI / 2 + (i + 1) * Math.PI / 7 - 0.045;
    flat(sector(41.4, 44.6, a0, a1), 0x4f8a2e, 0.14, 1);
    for (const r of [41.8, 44.2]) for (let k = 0; k < 5; k++) { const [x0, z0] = at(a0 + (a1 - a0) * k / 5, r), [x1, z1] = at(a0 + (a1 - a0) * (k + 1) / 5, r); leafy(x0, z0, x1, z1, 0.9); }
    for (let k = 0; k < 30; k++) { const [x, z] = at(a0 + (a1 - a0) * hr(), 42.4 + hr() * 1.3); tufts.push({ x, y: 0.14, z, ry: hr() * 6.3, s: 0.5 + hr() * 0.35 }); }
    for (let k = 0; k < 26; k++) { const [x, z] = at(a0 + (a1 - a0) * (k + 0.5) / 26, 43 + (hr() - 0.5) * 0.7); blooms[i % 4].push({ x, y: 0.16, z, ry: hr() * 6.3, s: 0.8 + hr() * 0.25 }); }
    for (const a of [a0, a1]) { const [x, z] = at(a, 40.3); topiary.push({ x, y: 0.02, z }); }
  }
  // the pool (the user's Street View): a raised basin with an irregular stone face, a wide pink granite coping, mirror water over curved
  // bands, and a straight wall along the river side either side of the statue's steps
  {
    const granite = (rep) => { const t = canvasTexture(256, 64, (c, w, h) => { c.fillStyle = '#d6b593'; c.fillRect(0, 0, w, h); const rr = rng(71); for (let k = 0; k < 2600; k++) { c.fillStyle = ['#e9d2b4', '#b08d70', '#c9a283', '#8f7560'][k % 4]; c.fillRect(rr() * w, rr() * h, 1.8, 1.8); } c.fillStyle = 'rgba(90,70,55,0.5)'; c.fillRect(0, 0, 2, h); }); t.repeat.set(rep, 1); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.35, metalness: 0.05, side: THREE.DoubleSide }); };
    // irregular grey and tan stones with pale joints: every pixel takes the nearest of 72 scattered stone centres
    const rubble = (rep) => { const t = canvasTexture(256, 96, (c, w, h) => {
      const rr = rng(23), tones = [[111, 118, 120], [132, 138, 137], [156, 138, 114], [97, 104, 108], [170, 156, 132], [122, 113, 101]];
      const pts = Array.from({ length: 72 }, (_, k) => [((k % 12) + 0.15 + rr() * 0.7) * w / 12, (Math.floor(k / 12) + 0.15 + rr() * 0.7) * h / 6, tones[Math.floor(rr() * tones.length)]]);
      const img = c.createImageData(w, h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let a = 1e9, b = 1e9, col;
        for (const [px, py, tone] of pts) { const dx = Math.min(Math.abs(x - px), w - Math.abs(x - px)), d = Math.hypot(dx, (y - py) * 1.15); if (d < a) { b = a; a = d; col = tone; } else if (d < b) b = d; }
        const joint = b - a < 1.6, grain = (rr() - 0.5) * 16, o = (y * w + x) * 4;
        for (let n = 0; n < 3; n++) img.data[o + n] = (joint ? [196, 188, 172][n] : col[n]) + grain;
        img.data[o + 3] = 255;
      }
      c.putImageData(img, 0, 0);
    }); t.repeat.set(rep, 1); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, side: THREE.DoubleSide }); };
    const wallRound = (r, y0, y1, mat) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, y1 - y0, 96, 1, true, Math.PI, Math.PI), mat); w.position.y = (y0 + y1) / 2; w.receiveShadow = true; g.add(w); };
    wallRound(23.1, 0.1, 0.84, rubble(24));
    wallRound(23.35, 0.82, 1.02, granite(30));
    wallRound(21.75, 0.55, 1.02, granite(30));
    const cope = new THREE.Mesh(new THREE.RingGeometry(21.75, 23.35, 96, 1, Math.PI / 2, Math.PI), granite(1));
    cope.material.map.repeat.set(9, 36); cope.rotation.x = -Math.PI / 2; cope.position.y = 1.02; cope.receiveShadow = true; g.add(cope);
    for (const sz of [-1, 1]) {
      const z = sz * 15.9, len = 14.9;
      const face = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.74, len), rubble(4)); face.position.set(0.1, 0.47, z);
      const lip = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.2, len), granite(5)); lip.position.set(0, 0.92, z);
      face.castShadow = lip.castShadow = true; face.receiveShadow = lip.receiveShadow = true; g.add(face, lip);
    }
    const water = poolWater(21.8, STATUE);
    water.position.y = 0.74; g.add(water);
    g.add(poolJets(17.6, 0.74));
  }
  // round the rim: cream bowls on piers with clipped shrubs, stone benches between them (the same Street View)
  for (let i = 0; i <= 18; i++) {
    const a = -Math.PI * 0.47 + i * Math.PI * 0.94 / 18, [x, z] = at(a, 24.3);
    if (i % 2 === 0) {
      const urn = new THREE.LatheGeometry([[0, 0.72], [0.2, 0.72], [0.15, 0.82], [0.24, 0.9], [0.5, 1.02], [0.63, 1.14], [0.69, 1.17], [0.62, 1.21], [0.5, 1.16], [0, 1.14]].map(([r, y]) => new THREE.Vector2(r, y)), 20).translate(x, 0, z);
      st.push(box(0.62, 0.14, 0.62, 0xc9bda3, x, 0.18, z, a), box(0.46, 0.44, 0.46, CREAM, x, 0.47, z, a), box(0.6, 0.08, 0.6, 0xc9bda3, x, 0.72, z, a), paint(urn, CREAM));
      topiary.push({ x, y: 0.86, z });
    } else {
      const P = (u, v) => [x - Math.cos(a) * u + Math.sin(a) * v, z + Math.sin(a) * u + Math.cos(a) * v];
      for (let k = 0; k < 4; k++) { const [px, pz] = P(-0.21 + k * 0.14, 0); st.push(box(0.11, 0.06, 1.75, k % 2 ? 0xa5683a : 0xb97a45, px, 0.6, pz, a)); }
      for (const v of [-0.66, 0.66]) {
        const [bx, bz] = P(0, v); dark.push(box(0.6, 0.06, 0.08, 0x26433a, bx, 0.54, bz, a));
        for (const u of [-0.22, 0.22]) { const [lx, lz] = P(u, v), [fx, fz] = P(u * 1.35, v); dark.push(rod(v3(lx, 0.54, lz), v3(fx, 0.1, fz), 0.04, 0.035, 0x26433a)); }
      }
    }
  }
  // the river side: grey paving to the kerb, two long hedge beds each side of the statue, and the red zebra crossings over Tôn Đức Thắng
  {
    const gm = paving.map.clone(); gm.repeat.set(3, 26);
    const fore = new THREE.Mesh(new THREE.PlaneGeometry(10, 90), new THREE.MeshStandardMaterial({ map: gm, color: 0xd5d6d0, roughness: 0.92 }));
    fore.rotation.x = -Math.PI / 2; fore.position.set(5, 0.1, 0); fore.receiveShadow = true; g.add(fore);
  }
  for (const sz of [-1, 1]) for (const [za, zb] of [[11, 23], [27, 35]]) {
    const z0 = sz * za, z1 = sz * zb;
    st.push(box(2.5, 0.2, zb - za + 0.4, CREAM, 5.3, 0.18, (z0 + z1) / 2));
    hedge.push(box(2.1, 0.24, zb - za, 0x3f7a2c, 5.3, 0.2, (z0 + z1) / 2));
    for (const x of [4.65, 5.95]) leafy(x, z0, x, z1, 0.62);
    const bed = blooms[(sz > 0 ? 0 : 1) + (za > 20 ? 2 : 0)];
    for (let z = za + 0.5; z < zb - 0.3; z += 0.62) for (const x of [5.0, 5.6]) bed.push({ x: x + (hr() - 0.5) * 0.2, y: 0.22, z: sz * z + (hr() - 0.5) * 0.2, ry: hr() * 6.3, s: 0.6 + hr() * 0.2 });
    for (let k = 0; k <= 3; k++) topiary.push({ x: 5.3, y: 0.1, z: z0 + (z1 - z0) * (0.08 + k * 0.28) });
  }
  {
    const red = [], white = [];
    for (const [z, x, turn] of CROSSINGS) {   // each fitted to the carriageway: its middle, its slope, 16.8 m between the edge lines
      const at2 = (u) => [x + Math.cos(turn) * u, z - Math.sin(turn) * u];
      red.push(box(16.8, 0.012, 4.6, 0x9a4238, x, 0.18, z, turn));
      for (let u = -7.8; u <= 7.9; u += 1.2) { const [px, pz] = at2(u); white.push(box(0.55, 0.012, 3.6, 0xe6e2d8, px, 0.19, pz, turn)); }
    }
    zebras.push(...red, ...white);   // drawn on their own, as worn paint like the other crossings (roadwear.js)
  }
  // Street View from the road (Jun 2024): three low round steps and one plain tan granite shaft, no plinth and no cornices
  // curved granite steps that run down into the water, each with a thin shadow line under its nosing
  for (let k = 0; k < 4; k++) { const r = 9.0 - k * 0.9, top = 0.8 + k * 0.12; st.push(cyl(r, r, top - 0.1, k % 2 ? 0xd2b896 : 0xdfc7a6, 0, (top + 0.1) / 2, 0, 64), cyl(r + 0.04, r + 0.04, 0.03, 0x9c8468, 0, top - 0.09, 0, 64)); }
  // in front, toward the river (news photos of 2022): a large golden incense urn on a round stone plinth, a flower stand on each
  // side, and two stone pots of yellow chrysanthemums
  {
    const y = 1.14, x = 4.5, gilt = [], wood = 0x8a6a42;
    const turned = (profile, px, py, pz, color) => paint(new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), 28).translate(px, py, pz), color);
    st.push(turned([[0, 0], [1.25, 0], [1.25, 0.14], [1.05, 0.18], [0.98, 0.34], [1.08, 0.4], [1.08, 0.48], [0, 0.48]], x, y, 0, 0xc9b291));
    const G = 0xd2a04a, D = 0x9a7230, top = y + 0.48;
    gilt.push(turned([[0, 0.52], [0.34, 0.54], [0.72, 0.72], [0.92, 1.02], [0.88, 1.3], [0.7, 1.48], [0.68, 1.6], [0.86, 1.7], [0.98, 1.74], [0.96, 1.82], [0.8, 1.82], [0.74, 1.66], [0, 1.62]], x, top, 0, G),
      turned([[0.9, 1.04], [0.96, 1.09], [0.9, 1.14]], x, top, 0, D), turned([[0.7, 1.46], [0.76, 1.5], [0.7, 1.54]], x, top, 0, D));
    for (let k = 0; k < 3; k++) {   // three legs that swell out and curl to a paw
      const t = k * Math.PI * 2 / 3, at3 = (r, h) => v3(x + Math.cos(t) * r, top + h, Math.sin(t) * r);
      gilt.push(rod(at3(0.6, 0.72), at3(0.82, 0.38), 0.2, 0.13, G, 8), rod(at3(0.82, 0.38), at3(0.7, 0.08), 0.13, 0.09, G, 8), ball(0.13, D, x + Math.cos(t) * 0.76, top + 0.1, Math.sin(t) * 0.76, 2));
    }
    for (const sz of [-1, 1]) gilt.push(paint(new THREE.TorusGeometry(0.3, 0.075, 8, 18, Math.PI * 1.3).rotateZ(-0.15 * Math.PI).rotateY(Math.PI / 2).translate(x, top + 1.93, sz * 0.82), G));
    st.push(cyl(0.72, 0.72, 0.04, 0xb9a98c, x, top + 1.66, 0, 24));   // the bed of sand
    const embers = [];
    for (let k = 0; k < 23; k++) {   // incense: a loose sheaf in the middle and a few singles
      const a = k * 2.4, r = k < 14 ? 0.03 + (k % 5) * 0.025 : 0.2 + (k % 4) * 0.11, bx = x + Math.cos(a) * r, bz = Math.sin(a) * r;
      const tip = v3(bx + Math.cos(a) * r * 0.45, top + 2.4 + (k % 3) * 0.12, bz + Math.sin(a) * r * 0.45);
      st.push(rod(v3(bx, top + 1.66, bz), tip, 0.012, 0.012, k % 2 ? 0xb8342a : wood, 4)); embers.push(ball(0.022, 0xffa640, tip.x, tip.y + 0.02, tip.z, 0));
    }
    g.add(mesh(merge(gilt.map(clean)), std({ roughness: 0.26, metalness: 0.85 })), new THREE.Mesh(merge(embers.map(clean)), new THREE.MeshBasicMaterial({ vertexColors: true })));

    // flower stands: a tripod holding a round spray, red at the heart, gold round it, white at the edge
    const heart = [];
    for (const sz of [-1, 1]) {
      const fz = sz * 2.55, fy = y + 1.75;
      for (const [lx, lz] of [[0.55, -0.55], [0.55, 0.55], [-0.6, 0]]) st.push(rod(v3(x - 0.45 + lx, y, fz + lz), v3(x - 0.45, fy + 0.5, fz), 0.035, 0.028, wood, 6));
      for (let k = 0; k < 46; k++) {
        const r = 0.8 * Math.sqrt((k + 0.5) / 46), a = k * 2.4, spot = { x: x - 0.3 + (1 - r) * 0.16, y: fy + Math.sin(a) * r, z: fz + Math.cos(a) * r, ry: a, s: 0.55 };
        (k < 9 ? heart : k < 30 ? blooms[2] : blooms[1]).push(spot);
        if (k % 3 === 0) topiary.length && lows.push({ x: spot.x - 0.2, y: spot.y - 0.1, z: spot.z, ry: a, s: 0.55 });
      }
      st.push(box(0.04, 0.75, 0.16, 0xc22a20, x - 0.05, fy - 0.85, fz - 0.14), box(0.04, 0.62, 0.16, 0xc22a20, x - 0.05, fy - 0.8, fz + 0.14));   // the red ribbons
    }
    g.add(instances(flowerClump(99, 0xe0261c), leafMaterial, heart, false));

    for (const sz of [-1, 1]) {
      const pz = sz * 4.5;
      st.push(turned([[0, 0], [0.34, 0], [0.3, 0.12], [0.52, 0.5], [0.62, 0.72], [0.66, 0.8], [0.56, 0.82], [0, 0.78]], x - 0.7, y, pz, 0xe4dccb));
      for (let k = 0; k < 14; k++) { const r = 0.5 * Math.sqrt((k + 0.5) / 14), a = k * 2.4; blooms[2].push({ x: x - 0.7 + Math.cos(a) * r, y: y + 0.82 + (0.5 - r) * 0.5, z: pz + Math.sin(a) * r, ry: a, s: 0.55 }); }
    }
  }
  st.push(box(4.3, 0.16, 4.3, 0xa98a5e, 0, 11.25, 0));
  {   // the shaft in speckled tan granite blocks, two to a course with staggered joints
    const granite = canvasTexture(512, 1024, (c, w, h) => {
      c.fillStyle = '#bd9d70'; c.fillRect(0, 0, w, h);
      const rr = rng(12), rows = 11;
      for (let y = 0; y < rows; y++) for (let x = -1; x < 8; x++) { const bw = w / 8, o = (y % 2) * bw / 2; c.fillStyle = `rgba(${rr() < 0.5 ? '255,238,205' : '110,80,45'},${rr() * 0.13})`; c.fillRect(x * bw + o, y * h / rows, bw - 2, h / rows - 2); c.fillStyle = 'rgba(90,70,45,0.35)'; c.fillRect(x * bw + o - 1, y * h / rows, 1.5, h / rows); }
      for (let k = 0; k < 9000; k++) { c.fillStyle = rr() < 0.5 ? 'rgba(70,50,35,0.35)' : 'rgba(255,245,225,0.35)'; c.fillRect(rr() * w, rr() * h, 1.6, 1.6); }
    }, { repeat: false });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(4.2 * Math.SQRT1_2, 4.6 * Math.SQRT1_2, 10.5, 4, 1, true, Math.PI / 4), glowAtNight(new THREE.MeshStandardMaterial({ map: granite, emissiveMap: granite, roughness: 0.6, flatShading: true }), 0xffc98a, 0.45));   // floodlit after dark (a guess)
    shaft.position.y = 5.95; shaft.castShadow = shaft.receiveShadow = true; g.add(shaft);
  }
  for (let y = 1.6; y < 10.9; y += 0.95) { const w = 4.6 - 0.4 * (y - 0.7) / 10.5 + 0.015; st.push(box(w, 0.025, w, 0x9a8058, 0, y, 0)); }
  // the name in raised silver capitals, left set on each face of the granite block (the user's close photo): a dark cast shadow behind a light face
  const lettering = new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.35, transparent: true, alphaTest: 0.05, map: canvasTexture(1024, 512, (c, w, h) => {
    c.textBaseline = 'alphabetic';
    for (const [text, size, y] of [['ĐỨC THÁNH', 104, 190], ['TRẦN HƯNG ĐẠO', 138, 372]]) {
      c.font = `900 ${size}px "Arial Narrow", Arial, sans-serif`;
      const fit = Math.min(1, 920 / c.measureText(text).width);
      c.save(); c.translate(48, y); c.scale(fit, 1.12);
      c.fillStyle = 'rgba(35,26,16,0.95)'; for (let d = 9; d > 0; d -= 3) c.fillText(text, d, d * 0.8);
      c.fillStyle = '#e4e2da'; c.fillText(text, 0, 0); c.restore();
    }
  }, { repeat: false }) });
  lettering.emissiveMap = lettering.map; glowAtNight(lettering, 0xfff0d8, 0.55);
  for (let f = 0; f < 4; f++) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 2.0), lettering); pl.rotation.y = -f * Math.PI / 2 + Math.PI / 2; pl.position.set(Math.cos(f * Math.PI / 2) * 2.17, 9.9, Math.sin(f * Math.PI / 2) * 2.17); g.add(pl); }
  // the bronze figure (about 6.2 m) and the eight relief panels are modelled in Blender (tools/statue_model.py): scale armour, a pleated coat,
  // cape, helmet, beard, fingers and sword; battle scenes with boats and river stakes on the panels
  const metal = new THREE.MeshStandardMaterial({ color: new THREE.Color(2.7, 2.25, 1.7), vertexColors: true, roughness: 0.3, metalness: 0.65 });
  const carved = new THREE.MeshStandardMaterial({ color: new THREE.Color(2.3, 1.35, 1.0), vertexColors: true, roughness: 0.42, metalness: 0.45 });
  glowAtNight(metal, 0x4a3418, 0.6); glowAtNight(carved, 0x4a2a14, 0.6);
  new GLTFLoader().load('/models/statue.glb', (file) => {
    const part = (name) => file.scene.getObjectByName(name).geometry;
    const figure = mesh(part('Figure'), metal); figure.position.y = 11.25; g.add(figure);
    for (let f = 0; f < 4; f++) {
      const a = f * Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
      [-0.98, 0.98].forEach((o, i) => {
        const panel = mesh(part(i ? 'ReliefB' : 'ReliefA'), carved);
        panel.rotation.y = Math.atan2(c, s); panel.scale.set(1, 1.12, 1); panel.position.set(c * 2.3 - s * o, 1.35, s * 2.3 + c * o); g.add(panel);
      });
    }
  });
  g.add(mesh(merge(st.map(clean)), std({ roughness: 0.75 })), mesh(merge(dark.map(clean)), std({ roughness: 0.9 })), mesh(merge(hedge.map(clean)), std({ roughness: 1 })));
  if (zebras.length) g.add(mesh(merge(zebras.map(clean)), wornPaint(std({ roughness: 0.8 }), { wear: 0.8, seed: 61 })));
  for (const l of layers.values()) { const m = new THREE.Mesh(mergeGeometries(l.list), new THREE.MeshStandardMaterial({ color: l.color, roughness: l.rough, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.receiveShadow = true; g.add(m); }   // the flat bands lie only 8 mm above the paving disc: the offset stops them shimmering with it from the drone view
  g.add(instances(shrub(91, [0x2f6d24, 0x4c8d2c]), leafMaterial, lows));
  g.add(farCopy(instances(shrub(78, [0x2c5f22, 0x457f28, 0x5b9a30]), leafMaterial, clipped, false), 0.3, 80, 70));
  g.add(instances(grassTuft(51), grassMaterial, tufts, false));
  if (discs.length) g.add(mesh(merge(discs.map(clean)), glowAtNight(std({ roughness: 0.4 }), 0xffe2a8, 1.4)));
  // round clipped shrubs in the bowls, and the flower heads of the offerings
  const ballGeo = paint(new THREE.SphereGeometry(0.5, 14, 10), 0xffffff);
  // round clipped bushes: real leaves over a small dark heart
  g.add(instances(paint(new THREE.SphereGeometry(0.42, 10, 8), 0x2f6423), std({ roughness: 0.95 }), topiary.map((t) => ({ x: t.x, y: t.y + 0.45, z: t.z }))));
  g.add(instances(shrub(93, [0x3c7d2c, 0x549a32, 0x74b33c]), leafMaterial, topiary.map((t, i) => ({ x: t.x, y: t.y, z: t.z, ry: i * 2.4, s: 1.2, sy: 1.05 })), false));
  blooms.forEach((list, k) => { if (list.length) g.add(farCopy(instances(flowerClump(94 + k, BLOOM[k]), leafMaterial, list, false), 0.35, 40, 70)); });
  const fl = flowers.map((f) => ({ x: f.x, y: f.y, z: f.z, s: f.s, color: f.c }));
  if (fl.length) g.add(instances(ballGeo, std({ roughness: 0.8 }), fl));
  g.position.set(STATUE.x, 0.14, STATUE.z);
  batch(g);
  return g;
}

// a modern hotel or office tower: stone podium, glass shaft in a wall colour, bands, corner posts, a stepped crown
function tower({ x, z, ry }, { w, d, h, wall, glass: gc, band, podium = 12, crown = 6, post }) {
  const g = new THREE.Group();
  const gl = [], st = [];
  st.push(box(w + 3, podium, d + 3, band, 0, podium / 2, 0), box(w + 3.6, 0.8, d + 3.6, 0xf1ece0, 0, podium + 0.2, 0));
  for (let a = -w / 2 - 1; a <= w / 2 + 1; a += 4.2) for (const sz of [-1, 1]) st.push(box(1.0, podium, 1.0, 0xe9e1d0, a, podium / 2, sz * (d / 2 + 1.5)));
  gl.push(box(w + 1.6, podium - 3, d + 1.6, 0x3a4a52, 0, podium / 2 + 1, 0));
  // podium fronts: a glazed ground-floor shopfront under a projecting canopy, a string course, then an upper glazed band between the pilasters
  const face = [[0, 1, w + 2.6, 0.1], [0, -1, w + 2.6, 0.1], [1, 0, 0.1, d + 2.6], [-1, 0, 0.1, d + 2.6]];
  for (const [fx, fz, sx, sz] of face) {
    const px = fx * (w / 2 + 1.55), pz = fz * (d / 2 + 1.55);
    gl.push(box(sx, 4.0, sz, 0x3a4a52, px, 2.6, pz), box(sx, 3.4, sz, 0x4a6676, px, 8.5, pz));
  }
  st.push(box(w + 4.8, 0.28, d + 4.8, 0xd8d0be, 0, 4.9, 0), box(w + 3.8, 0.45, d + 3.8, 0xf1ece0, 0, 6.5, 0), box(w + 3.8, 0.35, d + 3.8, 0xf1ece0, 0, 10.6, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) st.push(box(0.9, 4.8, 0.9, 0xe9e1d0, sx * (w / 2 + 1.5), 2.4, sz * (d / 2 + 1.5)));
  gl.push(box(w, h - podium, d, wall, 0, podium + (h - podium) / 2, 0));
  for (let y = podium + 9; y < h - 4; y += 9) st.push(box(w + 0.5, 0.5, d + 0.5, band, 0, y, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) st.push(box(1.1, h - podium, 1.1, post ?? band, sx * (w / 2), podium + (h - podium) / 2, sz * (d / 2)));
  // dark glass strips up the middle of each long face, like the photo's glazed bands
  for (const sz of [-1, 1]) gl.push(box(w * 0.26, h - podium - 6, 0.25, gc, 0, podium + (h - podium) / 2, sz * (d / 2 + 0.1)));
  for (const sx of [-1, 1]) gl.push(box(0.25, h - podium - 6, d * 0.26, gc, sx * (w / 2 + 0.1), podium + (h - podium) / 2, 0));
  st.push(box(w + 1.2, 1.2, d + 1.2, band, 0, h + 0.1, 0), box(w - 4, crown * 0.6, d - 4, wall, 0, h + 0.7 + crown * 0.3, 0), box(w - 7, crown * 0.4, d - 7, band, 0, h + 0.7 + crown * 0.8, 0), cyl(0.15, 0.3, 12, 0xcfd3d6, 0, h + crown + 6.5, 0, 6));
  g.add(mesh(merge(gl.map(clean)), glassMaterial()), mesh(merge(st.map(clean)), std({ roughness: 0.7 })));
  g.position.set(x, 0, z); g.rotation.y = ry;
  return g;
}

// a colonial hotel: a long cream block of five-to-seven floors with arched window rows, balcony bands, a cornice, a red-tile hip roof and a central tower
function colonial({ x, z, ry }, { w, d, floors, wall = 0xe9d8a8, roof = 0xb5522e }) {
  const g = new THREE.Group();
  const gl = [], st = [], F = 4.4, h = floors * F;
  st.push(box(w, h, d, wall, 0, h / 2, 0));
  for (let y = F; y < h; y += F) st.push(box(w + 0.6, 0.3, d + 0.6, 0xf3ead2, 0, y, 0));
  // tall windows with white frames and arched heads, one per bay per floor on both long faces, shuttered on the end faces
  const bays = Math.round(w / 4.4), pitch = w / bays;
  for (let f = 0; f < floors; f++) {
    const y = f * F + (f === 0 ? 2.5 : 2.3), wh = f === 0 ? 3.4 : 2.7;
    for (let i = 0; i < bays; i++) for (const sz of [-1, 1]) {
      const wx = -w / 2 + (i + 0.5) * pitch, wz = sz * (d / 2 + 0.06);
      st.push(box(1.9, wh + 0.5, 0.08, 0xf6eed8, wx, y, wz), box(1.5, wh, 0.1, 0x2b3a44, wx, y, wz + sz * 0.03), cyl(0.95, 0.95, 0.1, 0x2b3a44, wx, y + wh / 2, wz + sz * 0.03, 14, Math.PI / 2, 0, 0), box(0.06, wh, 0.12, 0xf6eed8, wx, y, wz + sz * 0.05));
      if (f > 0) st.push(box(2.1, 0.12, 0.5, 0xf6eed8, wx, y - wh / 2 - 0.2, wz + sz * 0.2));
    }
  }
  for (let i = 0; i <= Math.round(w / 4.4); i++) for (const sz of [-1, 1]) st.push(box(0.8, h, 0.7, 0xf3ead2, -w / 2 + i * (w / Math.round(w / 4.4)), h / 2, sz * (d / 2 + 0.1)));
  for (let y = 2 * F; y < h; y += 2 * F) for (const sz of [-1, 1]) st.push(box(w + 1.2, 0.2, 1.4, 0xf3ead2, 0, y - 1.4, sz * (d / 2 + 0.6)), box(w + 1.2, 0.9, 0.12, 0xf3ead2, 0, y - 0.8, sz * (d / 2 + 1.2)));
  st.push(box(w + 1.6, 1.0, d + 1.6, 0xf6eed8, 0, h + 0.1, 0), box(w + 2.4, 0.5, d + 2.4, 0xd8c48a, 0, h - 0.3, 0));
  // hip roof, a gabled central tower with a small dome
  st.push(cyl(0.01, 1, 1, roof, 0, 0, 0, 4));   // placeholder keeps merge happy if the roof is skipped
  const RH = 4.5, rf = cyl(Math.max(0.1, d * 0.12), (d + 1.2) * 0.72, RH, roof, 0, h + 1 + RH / 2, 0, 4, 0, 0, Math.PI / 4);
  rf.scale(w / d * 0.75 + 0.55, 1, 1);
  st.push(rf, box(11, 6, d + 3, wall, 0, h + 3, 0), box(12, 0.8, d + 3.8, 0xf6eed8, 0, h + 6.2, 0), cyl(0.2, 3.4, 4, roof, 0, h + 8.4, 0, 8), ball(0.8, 0xd8c48a, 0, h + 10.8, 0, 2));
  g.add(mesh(merge(st.map(clean)), std({ roughness: 0.75 })));
  void gl;
  g.position.set(x, 0, z); g.rotation.y = ry;
  return g;
}

// Bitexco Financial Tower: 262 m, 68 floors, a glass lotus bud that swells then narrows to a slim lantern, with the helipad disc cantilevered
// from the 50th floor on three braces, a stone-and-glass podium with a sloped glass entrance, and pale ribs curving up the glass
function bitexco() {
  const g = new THREE.Group();
  const glass = [], stone = [], steel = [], lights = [];
  const GL = 0x2f5072, PALE = 0xdfe6ea, DARK = 0x16222f;
  // body: a round dark-glass bud that swells then tapers to the stem under the helipad (about y 188)
  const prof = [[20, 9], [22, 30], [22.6, 64], [21.4, 104], [18.8, 144], [15.6, 170], [12.6, 188]];
  const R = (y) => { for (let i = 0; i < prof.length - 1; i++) if (y <= prof[i + 1][1]) return prof[i][0] + (prof[i + 1][0] - prof[i][0]) * Math.max(0, y - prof[i][1]) / (prof[i + 1][1] - prof[i][1]); return 12.6; };
  glass.push(paint(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 56), GL));
  // the petal: above the stem only the back half continues, a leaning blade that narrows to a sharp tip, closed by a flat slanted front face
  const NY = 22, NA = 14, A0 = Math.PI * 0.56, A1 = Math.PI * 1.44, YB = 150, YT = 262, pos = [];
  const bp = (i, j) => { const t = j / NY, y = YB + (YT - YB) * t, r = (R(y) + 0.5) * (1 - 0.9 * Math.pow(t, 1.8)) + 0.2, a = A0 + (A1 - A0) * i / NA, cx = -4.5 * t * t; return [cx + Math.cos(a) * r, y, Math.sin(a) * r]; };
  const bl = [];
  const quad = (p, q, r2, s) => bl.push(...p, ...q, ...r2, ...q, ...s, ...r2);
  for (let j = 0; j < NY; j++) {
    for (let i = 0; i < NA; i++) quad(bp(i, j), bp(i + 1, j), bp(i, j + 1), bp(i + 1, j + 1));
    quad(bp(0, j), bp(NA, j), bp(0, j + 1), bp(NA, j + 1));
  }
  const bladeG = new THREE.BufferGeometry(); bladeG.setAttribute('position', new THREE.Float32BufferAttribute(bl, 3)); bladeG.computeVertexNormals();
  glass.push(paint(bladeG, 0x5d8fbd));
  // the spiral seam: a dark groove winding up from low on the left to the stem, with a pale lip beside it
  let prev = null;
  for (let k = 0; k <= 40; k++) {
    const t = k / 40, y = 40 + 140 * t, a = Math.PI * (1.15 - 1.5 * Math.pow(t, 0.8)), r = R(y) + 0.35, p = v3(Math.cos(a) * r, y, Math.sin(a) * r);
    if (prev) { steel.push(rod(prev, p, 0.34, 0.34, DARK, 5)); } prev = p;
  }
  // fine horizontal fins every few metres, like the real ribbed curtain wall
  for (let y = 14; y < 188; y += 3.6) stone.push(cyl(R(y) + 0.18, R(y) + 0.18, 0.14, 0x8fb0c8, 0, y, 0, 48));
  // (the blade is a smooth half-shell; no round fins above the stem)
  // podium: grey metal-panel mall with a dark glass band and a sloped glass entrance on the river side
  stone.push(box(52, 9, 40, 0xb9bfc4, 0, 4.5, 0), box(53, 0.8, 41, 0xdde1e4, 0, 9.2, 0), box(14, 6, 0.3, 0x3a4652, 24, 12, 0));
  glass.push(box(52.4, 4.6, 40.4, 0x2c3b48, 0, 3.4, 0));
  const wedge = box(14, 0.5, 18, 0x9fc4d4, 0, 0, 0); wedge.rotateZ(0.5).translate(30, 5.4, 0);
  glass.push(wedge);
  for (const z of [-8, 0, 8]) steel.push(rod(v3(24, 0, z), v3(35, 8, z), 0.3, 0.25, PALE, 6));
  // the mall's angular upper roof: a dark glass prism with a tilted louvred metal canopy leaning over it, as in the street photo
  glass.push(box(11, 7, 12, 0x2c3b48, 21, 13.2, -12));
  const canopy = box(15, 0.5, 15, 0x59646e, 0, 0, 0); canopy.rotateZ(-0.26).translate(22, 17.8, -12); stone.push(canopy);
  for (let k = -6; k <= 6; k++) { const f = box(0.14, 0.14, 14.6, 0x8d98a2, 0, 0, 0); f.rotateZ(-0.26).translate(22 + k * 1.15, 18.15 - k * 0.3, -12); steel.push(f); }
  glass.push(box(11, 6, 12, 0x2c3b48, 21, 12.2, 12)); const c2 = box(15, 0.5, 15, 0x59646e, 0, 0, 0); c2.rotateZ(0.2).translate(21, 16.4, 12); stone.push(c2);
  // the helipad: a wide round disc cantilevered from the stem at about 190 m, with a flared underside, a yellow ring and an H
  const HY = 190, HX = 17;
  stone.push(cyl(11.6, 11.6, 0.55, 0xdfe3e5, HX, HY, 0, 40), cyl(11.9, 11.9, 0.3, 0x8d959c, HX, HY - 0.35, 0, 40), cyl(9.2, 9.2, 0.06, 0xf2c230, HX, HY + 0.31, 0, 40), cyl(8.7, 8.7, 0.08, 0xdfe3e5, HX, HY + 0.33, 0, 40), cyl(12.2, 4.0, 5.2, 0xc9d0d5, HX - 1.5, HY - 3.0, 0, 28));
  stone.push(box(0.8, 0.05, 5.6, 0xf2f2ee, HX - 1.4, HY + 0.4, 0), box(0.8, 0.05, 5.6, 0xf2f2ee, HX + 1.4, HY + 0.4, 0), box(0.6, 0.05, 2.8, 0xf2f2ee, HX, HY + 0.41, 0, Math.PI / 2));
  for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; lights.push(box(0.4, 0.2, 0.4, 0xfff0d0, HX + Math.cos(a) * 11.2, HY + 0.4, Math.sin(a) * 11.2)); }
  steel.push(cyl(0.1, 0.1, 5, 0xcfd3d6, HX + 10, HY + 2.5, 3, 6), box(0.05, 0.9, 1.4, 0xd8352b, HX + 10, HY + 4.6, 3.8));
  steel.push(cyl(0.12, 0.45, 12, 0xcfd3d6, -4.5, 268, 0, 8));
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xff3b30 }), 0xff2a20, 2.6));
  beacon.position.set(-4.5, 274.6, 0);
  g.add(mesh(merge(glass.map(clean)), glassMaterial()), mesh(merge(stone.map(clean)), std({ roughness: 0.55, metalness: 0.2 })), mesh(merge(steel.map(clean)), std({ roughness: 0.4, metalness: 0.2 })), new THREE.Mesh(merge(lights.map(clean)), glowAtNight(new THREE.MeshStandardMaterial({ vertexColors: true }), 0xffe2a8, 1.6)), beacon);
  g.position.set(BITEXCO.x, 0, BITEXCO.z);
  g.rotation.y = 0.2;
  return g;
}

// Sunwah Tower, 115 Nguyễn Huệ: 22-storey blue-green glass office tower. Its
// curved centre and two short wings make a distinctive profile on the river skyline.
function sunwahTower() {
  const g = new THREE.Group(), glass = glassMaterial(true), metal = std({ roughness: 0.42, metalness: 0.38 });
  const width = 54, depth = 43, base = 9, shaft = 80;
  g.add(mesh(box(width, base, depth, 0x59636a, 0, base / 2, 0), std({ roughness: 0.78 })));
  g.add(mesh(box(width - 2, 4.2, depth - 2, 0x375264, 0, base + 2.1, 0), glass));

  const arc = (radius, height, y, color) => {
    const geo = new THREE.CylinderGeometry(radius, radius, height, 40, 1, true, 0, Math.PI);
    geo.translate(0, y, 0);
    return paint(geo, color);
  };
  const body = arc(21, shaft, base + shaft / 2, 0x557f97);
  g.add(mesh(body, glass));
  // The side wings run back from the rounded street-facing front.
  for (const side of [-1, 1]) {
    g.add(mesh(box(7, shaft, 24, 0x52768d, side * 22.5, base + shaft / 2, -7), glass));
    g.add(mesh(box(0.35, shaft, 0.45, 0xcbd2d3, side * 25.8, base + shaft / 2, -7), metal, false));
  }
  for (let floor = 1; floor < 22; floor++) {
    const y = base + floor * (shaft / 22);
    g.add(mesh(arc(21.22, 0.18, y, 0xb8c6cc), metal, false));
    // slab edges continue around the two wings
    for (const side of [-1, 1]) g.add(mesh(box(7.2, 0.18, 24.2, 0xb8c6cc, side * 22.5, y, -7), metal, false));
  }
  for (let i = 0; i <= 20; i++) {
    const a = Math.PI * i / 20, x = Math.cos(a) * 21.25, z = Math.sin(a) * 21.25;
    g.add(mesh(box(0.22, shaft + 0.2, 0.38, 0xd0d6d5, x, base + shaft / 2, z, -a), metal, false));
  }
  g.add(mesh(box(width + 2, 0.7, depth + 2, 0xd4d8d5, 0, base + shaft, 0), metal, false));
  g.add(mesh(box(width - 9, 2.5, depth - 10, 0x506778, 0, base + shaft + 1.6, -1), glass));
  g.position.set(OTHERS.sunwah.x, 0, OTHERS.sunwah.z);
  g.rotation.y = OTHERS.sunwah.ry;
  return g;
}

export function circleTowers() {
  const g = new THREE.Group();
  g.add(vietcombank(), hilton(), statue(), bitexco(), sunwahTower());
  // front faces: Melinh Point to the statue, the Renaissance to Tôn Đức Thắng and the river
  g.add(renaissance(OTHERS.renaissance, 1.11), melinhPoint(OTHERS.melinh, 2.25));
  g.add(mystHotel(OTHERS.myst, OTHERS.myst.ry), grandSaigon(OTHERS.grandsg, OTHERS.grandsg.ry));
  // Times Square occupies the paired 80 m OSM block at ring 541, beside Bitexco.
  // The two similar-height hotel and office slabs sit together inside its mapped block.
  const times = { w: 23, d: 31, h: 145, wall: 0x66879a, glass: 0x34566e, band: 0xd8dde0, podium: 14, crown: 7 };
  for (const offset of [-22.125, 22.125]) {
    const c = Math.cos(OTHERS.times.ry), s = Math.sin(OTHERS.times.ry);
    g.add(tower({ ...OTHERS.times, x: OTHERS.times.x + offset * c, z: OTHERS.times.z - offset * s }, times));
  }
  g.add(colonial(OTHERS.grand, { w: 56, d: 15, floors: 7, wall: 0xe6d6ac }));
  g.add(colonial(OTHERS.majestic, { w: 52, d: 15, floors: 7, wall: 0xf0e2b8, roof: 0xa84a2a }));
  return g;
}
