// The D-Joy rocket ride, modelled properly: a lofted rocket with panel seams, rivets,
// portholes and swept fins; a layered platform with a chrome rim and edge bulbs; a rotating
// hub carrying eight truss arms, each with a small spaceship or planet pod that rocks as it
// goes round; and a safety barrier with a gate.
import * as THREE from 'three';
import { v3, box, cyl, rod, ball, merge, paint, instances } from './kit.js';
import { soft, orb, loft } from './shape3d.js';
import { glowAtNight } from './paint.js';
import { MAT } from './materials.js';

const std = (o) => new THREE.MeshStandardMaterial(o);
const flat = (list) => merge(list.map((g) => (g.index ? g.toNonIndexed() : g)));
const paintMat = MAT.paintedMetal({ roughness: 0.34, metalness: 0.25 });
const chromeMat = MAT.brushedMetal({ roughness: 0.2, metalness: 0.9 });
const glassMat = MAT.glass({ color: 0xaee4ff, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.6 });
const bulbMat = glowAtNight(std({ color: 0xfff0c8, roughness: 0.3 }), 0xffc060, 2.4);
const flameMat = glowAtNight(std({ color: 0xffb040, roughness: 0.4 }), 0xff7a20, 1.6);
const shadowed = (geo, mat) => {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = m.receiveShadow = true;
  return m;
};

const WHITE = 0xf4f5f7, RED = 0xe23b3b, BLUE = 0x2f6fd0, GOLD = 0xe3b23c, STEEL = 0xb9bfc7, DARK = 0x3a4048;
const COLORS = [0xff3350, 0xffcc1a, 0x1fd16a, 0x1f8fff, 0xff48c8, 0x9a4cff, 0xff7a12, 0x12dcec];

// a thin ring of the given radius standing flat, in a given arc
const ring = (R, tube, y, color, arc = Math.PI * 2, from = 0, seg = 8) => paint(new THREE.TorusGeometry(R, tube, seg, 72, arc).rotateX(Math.PI / 2).rotateY(from).translate(0, y, 0), color);
// something built facing +z, turned to face outward at angle a (measured from +z towards +x)
const turn = (geo, a) => geo.rotateY(a);

function rocket() {
  const body = [], chrome = [], glass = [];
  // the smooth hull from skirt to nose, in white; the nose cone in red above it
  body.push(loft([[0.5, 1.6, 1.6], [0.8, 1.3, 1.3], [1.3, 1.06, 1.06], [3, 1.0, 1.0], [5.2, 0.97, 0.97], [6.4, 0.9, 0.9], [6.85, 0.88, 0.88]], WHITE, 36));
  body.push(loft([[6.8, 0.9, 0.9], [7.3, 0.78, 0.78], [7.9, 0.58, 0.58], [8.5, 0.33, 0.33], [8.95, 0.12, 0.12], [9.1, 0.02, 0.02]], RED, 36));
  body.push(cyl(0.02, 0.06, 0.7, STEEL, 0, 9.35, 0, 8), ball(0.07, GOLD, 0, 9.72, 0, 1));
  // colour bands and a belt of rivets
  body.push(cyl(1.03, 1.03, 0.34, BLUE, 0, 4.05, 0, 36), cyl(0.985, 0.985, 0.3, 0xf2b630, 0, 5.4, 0, 36), cyl(1.02, 1.02, 0.12, RED, 0, 1.45, 0, 36));
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    body.push(ball(0.028, STEEL, Math.sin(a) * 1.035, 4.28, Math.cos(a) * 1.035, 0), ball(0.028, STEEL, Math.sin(a) * 1.035, 3.82, Math.cos(a) * 1.035, 0));
  }
  // livery: a chequered band under the nose, red and white roundels, and a gold lightning flash
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    body.push(box(0.22, 0.12, 0.03, i % 2 ? 0x1c2230 : WHITE, Math.sin(a) * 0.9, 6.55, Math.cos(a) * 0.9, a), box(0.22, 0.12, 0.03, i % 2 ? WHITE : 0x1c2230, Math.sin(a) * 0.9, 6.67, Math.cos(a) * 0.9, a));
  }
  for (const a of [1.57, 4.71]) {
    const x = Math.sin(a), z = Math.cos(a);
    body.push(orb(0.4, 0.4, 0.03, RED, x * 0.97, 2.1, z * 0.97, 20), orb(0.28, 0.28, 0.04, WHITE, x * 0.98, 2.1, z * 0.98, 20), orb(0.14, 0.14, 0.05, BLUE, x * 0.99, 2.1, z * 0.99, 16));
    for (const [dy, w] of [[0.5, 0.35], [0.1, 0.5], [-0.3, 0.35]]) body.push(box(w, 0.12, 0.03, GOLD, x * 0.96, 1.2 + dy + 1.3, z * 0.96, a, 0, 0.5));
  }
  // panel seams: thin dark strips running up the hull
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.26;
    body.push(box(0.035, 2.4, 0.02, 0x9aa1ab, Math.sin(a) * 0.985, 2.7, Math.cos(a) * 0.985, a), box(0.035, 1.0, 0.02, 0x9aa1ab, Math.sin(a) * 0.945, 5.95, Math.cos(a) * 0.945, a));
  }
  // portholes: chrome rims round tinted glass
  for (const [a, y] of [[0.4, 4.75], [2.5, 4.75], [4.6, 4.75], [1.45, 3.1], [3.55, 3.1], [5.65, 3.1]]) {
    chrome.push(turn(paint(new THREE.TorusGeometry(0.26, 0.05, 8, 24).translate(0, y, 0.99), STEEL), a));
    glass.push(turn(new THREE.SphereGeometry(0.24, 14, 10).scale(1, 1, 0.3).translate(0, y, 0.98), a));
  }
  // four swept fins, red with a white leading edge
  const fin = new THREE.Shape();
  fin.moveTo(0.9, 0.7).lineTo(2.4, 0.55).lineTo(2.4, 1.0).lineTo(0.9, 2.3).lineTo(0.9, 0.7);
  for (let k = 0; k < 4; k++) {
    const a = Math.PI / 4 + (k * Math.PI) / 2;
    const f = new THREE.ExtrudeGeometry(fin, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2, curveSegments: 4 }).translate(0, 0, -0.07);
    // face outward: the shape lies along +x, so turn it to point along the angle
    f.rotateY(Math.PI / 2 - a);
    body.push(paint(f.toNonIndexed(), RED));
  }
  // engine bells round the base, hidden mostly by the skirt
  for (let i = 0; i < 4; i++) body.push(cyl(0.3, 0.42, 0.3, DARK, Math.sin(i * 1.57) * 0.55, 0.55, Math.cos(i * 1.57) * 0.55, 14));
  return { body: flat(body), chrome: chrome.length ? flat(chrome) : null, glass: flat(glass.map((g) => (g.index ? g.toNonIndexed() : g)).map((g) => paint(g, 0xaee4ff))) };
}

function platform() {
  const lay = [], chrome = [], bulbs = [];
  lay.push(cyl(5.15, 5.25, 0.3, 0x6d7076, 0, 0.15, 0, 56), cyl(4.9, 5.0, 0.16, 0x23417a, 0, 0.38, 0, 56));
  lay.push(cyl(4.7, 4.7, 0.04, BLUE, 0, 0.47, 0, 56), cyl(4.2, 4.2, 0.045, WHITE, 0, 0.472, 0, 56), cyl(4.1, 4.1, 0.05, 0x3b82e0, 0, 0.474, 0, 56), cyl(2.0, 2.0, 0.055, 0x2c64b8, 0, 0.476, 0, 56));
  // stars inlaid in the deck
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    lay.push(cyl(0.34, 0.34, 0.06, COLORS[i], Math.sin(a) * 3.15, 0.48, Math.cos(a) * 3.15, 5, 0, 0, a));
  }
  chrome.push(ring(4.95, 0.07, 0.48, STEEL), ring(5.2, 0.05, 0.31, STEEL));
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    bulbs.push({ x: Math.sin(a) * 5.05, y: 0.33, z: Math.cos(a) * 5.05 });
  }
  // the rocket stands on a collar of stepped rings
  lay.push(cyl(1.9, 2.0, 0.2, DARK, 0, 0.56, 0, 40), cyl(1.7, 1.8, 0.14, STEEL, 0, 0.73, 0, 40));
  return { lay: flat(lay), chrome: flat(chrome), bulbs };
}

function barrier() {
  const posts = [], rails = [];
  const R = 5.7, gate = 0.42, n = 56;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    if (Math.abs(a - Math.PI) < gate) continue;
    const x = Math.sin(a) * R, z = Math.cos(a) * R;
    posts.push(soft(0.09, 1.05, 0.09, 0.02, WHITE, x, 0.52, z, 0, a), ball(0.065, i % 2 ? RED : 0xf2b630, x, 1.08, z, 1), soft(0.14, 0.06, 0.14, 0.02, STEEL, x, 0.03, z, 0, a));
  }
  // three rails run post to post, broken at the gate
  const at = (i, y) => { const a = (i / n) * Math.PI * 2; return v3(Math.sin(a) * R, y, Math.cos(a) * R); };
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
    if (Math.abs(a0 - Math.PI) < gate || Math.abs(a1 - Math.PI) < gate) continue;
    for (const [y, t] of [[0.94, 0.035], [0.6, 0.03], [0.24, 0.05]]) rails.push(rod(at(i, y), at(i + 1, y), t, t, STEEL, 6));
  }
  // two gate bollards
  for (const s of [-1, 1]) {
    const a = Math.PI + s * gate;
    posts.push(soft(0.16, 1.2, 0.16, 0.04, RED, Math.sin(a) * R, 0.6, Math.cos(a) * R, 0, a), ball(0.11, WHITE, Math.sin(a) * R, 1.25, Math.cos(a) * R, 1));
  }
  return { posts: flat(posts), rails: flat(rails) };
}

// one ride vehicle in local space, nose along +x, seat at the origin
function vehicle(kind, color, accent) {
  const p = [], gl = [], ch = [];
  if (kind === 'ship') {
    const f = loft([[-0.9, 0.12, 0.12], [-0.6, 0.3, 0.3], [0, 0.37, 0.37], [0.5, 0.33, 0.33], [0.95, 0.16, 0.16], [1.18, 0.02, 0.02]], color, 18).rotateZ(-Math.PI / 2);
    p.push(f);
    gl.push(new THREE.SphereGeometry(1, 16, 12).scale(0.42, 0.24, 0.26).translate(0.1, 0.27, 0));
    p.push(cyl(0.14, 0.2, 0.22, DARK, -0.98, 0, 0, 12, 0, Math.PI / 2), soft(0.5, 0.05, 0.3, 0.02, WHITE, 0.1, 0.07, 0), soft(0.26, 0.12, 0.4, 0.04, 0x2a2f36, 0.12, 0.1, 0));
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI * 2) / 3 + Math.PI / 2;
      const fn = soft(0.52, 0.4, 0.035, 0.015, accent, -0.62, 0.3, 0);
      fn.applyMatrix4(new THREE.Matrix4().makeRotationX(a));
      p.push(fn);
    }
    // a chrome safety bar arching over the seat
    p.push(paint(new THREE.TorusGeometry(0.2, 0.024, 6, 16, Math.PI).rotateY(Math.PI / 2).translate(0.32, 0.3, 0), STEEL), paint(new THREE.TorusGeometry(0.2, 0.024, 6, 16, Math.PI).rotateY(Math.PI / 2).translate(-0.08, 0.3, 0), STEEL));
    p.push(cyl(0.38, 0.38, 0.05, accent, 0.5, 0, 0, 18, 0, Math.PI / 2), cyl(0.2, 0.34, 0.05, WHITE, 0.2, 0.01, 0, 18, 0, Math.PI / 2));
    return { p: flat(p), gl: flat(gl.map((g) => paint(g.toNonIndexed(), 0xaee4ff))), flame: new THREE.SphereGeometry(0.12, 10, 8).scale(1.8, 0.8, 0.8).translate(-1.12, 0, 0), ch: null };
  }
  // planets: a banded ball, a ring, a little cockpit on top
  p.push(orb(0.6, 0.55, 0.6, color, 0, 0, 0, 22), orb(0.605, 0.08, 0.605, accent, 0, 0.15, 0, 22), orb(0.62, 0.07, 0.62, accent, 0, -0.18, 0, 22));
  const rg = paint(new THREE.TorusGeometry(0.9, 0.05, 8, 48).rotateX(Math.PI / 2).rotateZ(kind === 'moon' ? 0.5 : 0.3), kind === 'mars' ? 0xcfd6dd : GOLD);
  p.push(rg, cyl(0.27, 0.3, 0.05, 0x23272d, 0, 0.5, 0, 16), soft(0.26, 0.1, 0.24, 0.04, 0xf2f2f2, 0, 0.56, 0));
  if (kind === 'moon') for (const [x, y, z, r] of [[0.4, 0.2, 0.36, 0.12], [-0.45, 0.05, 0.38, 0.09], [0.1, -0.3, 0.52, 0.1]]) p.push(orb(r, r, r * 0.3, 0x7d838b, x, y, z, 8));
  p.push(paint(new THREE.TorusGeometry(0.3, 0.024, 6, 16, Math.PI).rotateY(Math.PI / 2).translate(0.16, 0.5, 0), STEEL));
  gl.push(new THREE.SphereGeometry(1, 12, 8).scale(0.22, 0.14, 0.2).translate(0, 0.63, 0));
  return { p: flat(p), gl: flat(gl.map((g) => paint(g.toNonIndexed(), 0xaee4ff))), flame: null, ch: null };
}

export function rocketRide() {
  const group = new THREE.Group();
  const r = rocket(), pl = platform(), br = barrier();
  group.add(shadowed(r.body, paintMat));
  if (r.chrome) group.add(shadowed(r.chrome, chromeMat));
  group.add(shadowed(r.glass, glassMat));
  group.add(shadowed(pl.lay, paintMat), shadowed(pl.chrome, chromeMat), instances(new THREE.SphereGeometry(0.075, 8, 6), bulbMat, pl.bulbs, false));
  group.add(shadowed(br.posts, paintMat), shadowed(br.rails, chromeMat));

  // the rotating hub and eight truss arms, each with its own vehicle
  const spin = new THREE.Group();
  spin.position.y = 2.6;
  const hub = [cyl(1.3, 1.3, 0.5, 0x2c64b8, 0, 0, 0, 40), cyl(1.36, 1.36, 0.1, GOLD, 0, 0.3, 0, 40), cyl(1.36, 1.36, 0.1, GOLD, 0, -0.3, 0, 40)];
  const brackets = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    brackets.push(soft(0.34, 0.3, 0.3, 0.06, STEEL, Math.sin(a) * 1.38, 0, Math.cos(a) * 1.38, 0, a));
  }
  spin.add(shadowed(flat(hub), paintMat), shadowed(flat(brackets), chromeMat));
  const kinds = ['ship', 'saturn', 'ship', 'moon', 'ship', 'saturn', 'ship', 'mars'];
  const rockers = [];
  kinds.forEach((kind, i) => {
    const arm = new THREE.Group();
    arm.rotation.y = (i / 8) * Math.PI * 2;
    // the pivot is at the hub; the vehicle swings up and down about it
    const rock = new THREE.Group();
    const truss = [
      rod(v3(0, 0.12, 1.4), v3(0, -0.85, 3.3), 0.07, 0.07, STEEL, 10), rod(v3(0, -0.12, 1.4), v3(0, -0.88, 3.25), 0.05, 0.05, STEEL, 8),
      rod(v3(0, 0.1, 1.5), v3(0, 0.2, 2.6), 0.04, 0.04, STEEL, 8), rod(v3(0, 0.2, 2.6), v3(0, -0.7, 3.3), 0.04, 0.04, STEEL, 8), ball(0.07, GOLD, 0, 0.2, 2.6, 1),
      ball(0.09, GOLD, 0, 0.1, 1.4, 1), ball(0.09, GOLD, 0, -0.88, 3.32, 1), soft(0.22, 0.1, 0.34, 0.03, GOLD, 0, -0.84, 3.3),
    ];
    rock.add(shadowed(flat(truss), chromeMat));
    const v = vehicle(kind, COLORS[i], COLORS[(i + 3) % 8]);
    const holder = new THREE.Group();
    holder.position.set(0, -1.2, 3.3);
    holder.rotation.y = Math.PI / 2; // nose along the direction of travel
    holder.add(shadowed(v.p, paintMat), shadowed(v.gl, glassMat));
    if (v.flame) holder.add(new THREE.Mesh(v.flame, flameMat));
    rock.add(holder);
    arm.add(rock);
    spin.add(arm);
    rockers.push({ rock, phase: i * 0.8 });
  });
  group.add(spin);
  return {
    group,
    update(t) {
      spin.rotation.y = t * 0.55;
      rockers.forEach(({ rock, phase }) => { rock.rotation.x = -0.18 - Math.sin(t * 1.3 + phase) * 0.14; });
    },
  };
}
