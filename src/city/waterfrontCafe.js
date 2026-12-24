// Starbucks at the corner of The Waterfront Saigon, from Starbucks Vietnam's own photos of the shop (via Bing Images): clear curved glass under
// a wide white rounded canopy, white letters hanging over the front, green slats above a long counter with shelves, wood and tan chairs,
// black umbrellas outside, and a dark granite planter wall full of flowers with the building's name at its end.
// The room is only as deep as the space in front of the tower's wall allows; its layout is my own. No mermaid logo: only the name.
import * as THREE from 'three';
import { box, cyl, merge, mesh, canvasTexture, instances, rng } from './kit.js';
import { glowAtNight, boostAtNight } from './paint.js';
import { lightPools } from './glow.js';
import { parasol } from './parasol.js';
import { shrub, flowerClump, leafMaterial } from './plants.js';

const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, ...o });
const flat = (q) => { const f = q.index ? q.toNonIndexed() : q; f.deleteAttribute('uv'); return f; };
const GLASS = 2.7, EDGE = 5.0, Y = 0.16;

function letters(text, w, h, ink, font = '700', family = '"Helvetica Neue", Arial, sans-serif') {
  const map = canvasTexture(1024, Math.round(1024 * h / w), (c, cw, ch) => { c.clearRect(0, 0, cw, ch); c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; let s = ch * 0.86; c.font = `${font} ${s}px ${family}`; s *= Math.min(1, cw * 0.95 / c.measureText(text).width); c.font = `${font} ${s}px ${family}`; c.fillText(text, cw / 2, ch / 2); }, { repeat: false });
  const mat = glowAtNight(new THREE.MeshStandardMaterial({ map, transparent: true, alphaTest: 0.35, roughness: 0.45 }), 0xffffff, 1.3); mat.emissiveMap = map;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
}

// pushed(i, d): the tower's wall point i moved out by d; pieces from..to are the shop. Returns the group and where people sit and stand.
export function waterfrontCafe({ pushed, slabPiece, facePiece }, from, to) {
  const g = new THREE.Group(), white = [], wood = [], dark = [], stone = [], warm = [], green = [], clear = [], cloth = [], shrubs = [], blooms = [], r = rng(1078);
  g.name = 'waterfrontCafe';
  const mid = (i, d, t = 0.5) => { const a = pushed(i, d), b = pushed(i + 1, d), p = pushed(i, d + 1), q = pushed(i + 1, d + 1), x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, u = p[0] + (q[0] - p[0]) * t - x, w = p[1] + (q[1] - p[1]) * t - z; return { x, z, face: Math.atan2(u, w) }; };
  for (let i = from; i <= to; i++) {
    stone.push(slabPiece(i, 0, GLASS + 0.12, Y + 0.05, 0.14, i % 2 ? 0xd9d0c2 : 0xd2c8b8));
    wood.push(facePiece(i, 0.2, 0.1, 2.3, 4.2, 0xb98a5c));
    for (const y of [1.55, 2.0, 2.45]) wood.push(facePiece(i, 0.42, 0.34, y, 0.05, 0xc39a68));
    for (let k = 0; k < 5; k++) for (const y of [1.58, 2.03, 2.48]) if (r() < 0.75) { const p = mid(i, 0.42, (k + 0.5) / 5), h = 0.14 + r() * 0.16; stone.push(cyl(0.055, 0.055, h, [0x1f6b4a, 0xf0e6d2, 0xb98248, 0x4a3226, 0xe8e2d6][Math.floor(r() * 5)], p.x, y + h / 2, p.z, 8)); }
    for (let k = 0; k < 9; k++) { const p = mid(i, 0.34, (k + 0.5) / 9); green.push(box(0.09, 1.1, 0.05, k % 2 ? 0x6f9a2f : 0x8fbb3d, p.x, 3.55, p.z, p.face)); }
    if (i > from + 1 && i < to - 1) { wood.push(facePiece(i, 1.35, 0.5, 0.75, 1.02, 0x9a6a42)); stone.push(facePiece(i, 1.35, 0.66, 1.29, 0.07, 0xf0eade)); for (let k = 0; k < 2; k++) { const p = mid(i, 1.35, (k + 0.5) / 2); dark.push(cyl(0.012, 0.012, 0.9, 0x2a2622, p.x, 3.95, p.z, 5)); wood.push(cyl(0.1, 0.24, 0.28, 0xcf9f62, p.x, 3.42, p.z, 14)); warm.push(cyl(0.14, 0.14, 0.05, 0xffe6b8, p.x, 3.27, p.z, 12)); } }
    // the glass, its slim frames, the canopy with a lit underside
    clear.push(facePiece(i, GLASS, 0.03, 2.3, 4.1, 0xffffff)); for (const y of [0.3, 3.2, 4.35]) dark.push(facePiece(i, GLASS, 0.1, y, 0.09, 0x2b2f31));
    for (const t of i === to ? [0, 1] : [0]) { const p = mid(i, GLASS, t); dark.push(box(0.09, 4.1, 0.1, 0x2b2f31, p.x, 2.3, p.z, p.face)); }
    white.push(slabPiece(i, 0, EDGE, 4.62, 0.4, 0xeef0ee), facePiece(i, EDGE, 0.26, 4.62, 0.62, 0xf6f7f5), facePiece(i, EDGE + 0.12, 0.16, 4.62, 0.34, 0xffffff)); warm.push(facePiece(i, 3.7, 0.1, 4.41, 0.05, 0xffe9c4), facePiece(i, 1.9, 0.12, 4.41, 0.05, 0xffe9c4));
    // the planter wall along the kerb, open in the middle for the way in
    if (i !== from + 4 && i !== from + 5) {
      stone.push(facePiece(i, 6.35, 0.75, 0.44, 0.62, 0x3b3d40), facePiece(i, 6.35, 0.85, 0.78, 0.07, 0x55585b));
      for (let k = 0; k < 4; k++) { const p = mid(i, 6.25 + (k % 2) * 0.24, (k + 0.5) / 4); (k % 2 ? blooms : shrubs).push({ x: p.x, y: 0.78, z: p.z, ry: r() * 6, s: r.range(0.62, 0.85) }); }
    }
  }
  // the two glass ends
  for (const [i, t] of [[from, 0], [to, 1]]) { const a = mid(i, 0.1, t), b = mid(i, GLASS, t), L = Math.hypot(b.x - a.x, b.z - a.z), ry = Math.atan2(b.x - a.x, b.z - a.z); clear.push(box(0.03, 4.1, L, 0xffffff, (a.x + b.x) / 2, 2.3, (a.z + b.z) / 2, ry)); for (const y of [0.3, 3.2, 4.35]) dark.push(box(0.1, 0.09, L, 0x2b2f31, (a.x + b.x) / 2, y, (a.z + b.z) / 2, ry)); }
  // doors in the middle: brass pulls and the opening's posts
  const door = mid(from + 4, GLASS + 0.08, 1); for (const e of [-0.95, -0.1, 0.1, 0.95]) dark.push(cyl(0.03, 0.03, Math.abs(e) > 0.5 ? 4 : 1.1, Math.abs(e) > 0.5 ? 0x2b2f31 : 0xd2a659, door.x + Math.cos(door.face) * e, Math.abs(e) > 0.5 ? 2.3 : 1.5, door.z - Math.sin(door.face) * e, 8));
  // tables outside: two chairs each, every one under a black umbrella
  const seats = [];
  for (const [i, t] of [[from, 0.4], [from + 2, 0.5], [to - 1, 0.6]]) {
    const p = mid(i, 3.9, t), c = Math.cos(p.face), s = Math.sin(p.face), Q = Y + 0.02;
    dark.push(cyl(0.38, 0.38, 0.04, 0x26282a, p.x, Q + 0.72, p.z, 20), cyl(0.035, 0.045, 0.7, 0x26282a, p.x, Q + 0.36, p.z, 8), cyl(0.24, 0.26, 0.03, 0x26282a, p.x, Q + 0.02, p.z, 16)); stone.push(cyl(0.04, 0.032, 0.12, 0xf5f3ee, p.x + 0.12, Q + 0.8, p.z + 0.08, 10), cyl(0.04, 0.032, 0.12, 0xf5f3ee, p.x - 0.14, Q + 0.8, p.z - 0.06, 10));
    for (const e of [-1, 1]) { const x = p.x + c * e * 0.8, z = p.z - s * e * 0.8, ry = p.face; wood.push(box(0.44, 0.05, 0.44, 0xc08a50, x, Q + 0.44, z, ry), box(0.05, 0.4, 0.42, 0xc08a50, x + c * e * 0.22, Q + 0.72, z - s * e * 0.22, ry)); for (const a of [-0.17, 0.17]) for (const b of [-0.17, 0.17]) dark.push(cyl(0.015, 0.015, 0.44, 0x26282a, x + a, Q + 0.22, z + b, 5)); seats.push({ x, y: Q, z, face: Math.atan2(p.x - x, p.z - z) }); }
    if (i !== from + 2) cloth.push(...parasol(p.x, Y - 0.02, p.z, 0x24262a, { r: 1.35, rim: 2.3, rise: 0.5, pole: 0x3a3d40 }));
  }
  // the signs: the name over the front, and the building's name on a stone wall at the south end
  { const p = mid(from + 4, EDGE + 0.3, 0.6), n = letters('STARBUCKS', 4.6, 0.62, '#ffffff'); n.position.set(p.x, 5.32, p.z); n.rotation.y = p.face; g.add(n); dark.push(box(4.4, 0.05, 0.08, 0x2b2f31, p.x - Math.sin(p.face) * 0.06, 5.0, p.z - Math.cos(p.face) * 0.06, p.face)); }
  { const p = mid(from - 1, 5.9, 0.3), s = Math.sin(p.face), c = Math.cos(p.face); stone.push(box(3.2, 1.5, 0.34, 0x4a4c4e, p.x, Y + 0.75, p.z, p.face), box(3.3, 0.08, 0.44, 0x6a6d70, p.x, Y + 1.53, p.z, p.face)); [['THE', 0.7, 0.24, 1.2, -1], ['WATERFRONT', 2.7, 0.42, 0.86, 0], ['SAIGON', 0.95, 0.24, 0.48, -0.85]].forEach(([t, w, h, y, o]) => { const m = letters(t, w, h, '#f1ede4'); m.position.set(p.x + s * 0.19 + c * o, Y + y, p.z + c * 0.19 - s * o); m.rotation.y = p.face; g.add(m); }); }
  const one = (list, mat, cast = true) => { if (list.length) g.add(mesh(merge(list.map(flat)), mat, cast)); };
  one(white, std({ roughness: 0.5 })); one(wood, boostAtNight(std({ emissive: 0xffa860, roughness: 0.65 }), 0.02, 0.24)); one(dark, std({ roughness: 0.4, metalness: 0.3 })); one(stone, std({ roughness: 0.75 })); one(cloth, std({ roughness: 0.9, side: THREE.DoubleSide }));
  one(warm, boostAtNight(std({ emissive: 0xffd59a }), 0.5, 1.5), false); one(green, boostAtNight(std({ emissive: 0x7da832, roughness: 0.6 }), 0.12, 0.45), false); one(clear, std({ transparent: true, opacity: 0.14, roughness: 0.03, metalness: 0.1, depthWrite: false }), false);
  g.add(instances(shrub(1079, [0x1f5a22, 0x2a6a28, 0x34752c]), leafMaterial, shrubs, false), instances(flowerClump(1080, 0xf2735c), leafMaterial, blooms, false));
  const p = mid(from + 4, 3.8, 0.5); g.add(lightPools([{ x: p.x, y: Y + 0.03, z: p.z, r: 6, halo: 0 }], { power: 0.8, color: 0xffd9a0 }));
  // guests: at the tables, at the counter, coming in; forecourtLife.js puts people here
  g.userData.guests = { seats, inside: [mid(from + 2, 2.1, 0.5), mid(from + 5, 2.1, 0.3), mid(to - 2, 2.05, 0.6)], staff: [mid(from + 3, 0.95, 0.5), mid(to - 3, 0.95, 0.6)] };
  cafeGuests = g.userData.guests;
  return g;
}
export let cafeGuests = null;
