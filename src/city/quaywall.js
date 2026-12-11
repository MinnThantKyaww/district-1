// Details on the District 1 river wall below the promenade fence (Saigon quay walls on Tôn Đức Thắng): round storm-drain outlets
// with dark run-off stains, steel access ladders down to the water, and mooring rings on plates. Everything is merged into two meshes.
import * as THREE from 'three';
import { box, cyl, paint, merge, mesh } from './kit.js';
import { BANK } from './riverwalk.js';
import { inBachDang } from './bachdang.js';

const TOP = -0.05, WATER = -2.5;

// soft decal for run-off and rust (the Unreal decal idea): streaky, fading down the wall and soft at the sides, never a hard strip
let streakTex = null;
function streaks() {
  if (streakTex) return streakTex;
  const c = document.createElement('canvas'); c.width = 64; c.height = 256;
  const x = c.getContext('2d'); let r = 7;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 26; i++) {
    const cx = 32 + (rnd() - 0.5) * 40 * (0.4 + rnd()), w = 2 + rnd() * 7, h = 80 + rnd() * 176, a = 0.25 + rnd() * 0.5;
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(0.6, `rgba(255,255,255,${a * 0.5})`); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(cx - w / 2, 0, w, h);
  }
  const side = x.createLinearGradient(0, 0, 64, 0);   // soft left and right edges
  side.addColorStop(0, 'rgba(0,0,0,1)'); side.addColorStop(0.25, 'rgba(0,0,0,0)'); side.addColorStop(0.75, 'rgba(0,0,0,0)'); side.addColorStop(1, 'rgba(0,0,0,1)');
  x.globalCompositeOperation = 'destination-out'; x.fillStyle = side; x.fillRect(0, 0, 64, 256);
  streakTex = new THREE.CanvasTexture(c); streakTex.colorSpace = THREE.SRGBColorSpace; streakTex.anisotropy = 4;
  return streakTex;
}
// a decal plane flat on the wall, facing the water, its top edge at y
function decal(list, x, z, ang, y, w, h, color) {
  const g = new THREE.PlaneGeometry(w, h);
  g.applyMatrix4(new THREE.Matrix4().makeRotationY(ang - Math.PI / 2).setPosition(x, y - h / 2, z));
  const col = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  list.push(g);
}

// distance from the bank line to the real wall face (the river ring's edge), measured along -n (toward the water)
function faceAt(rings, x, z, wx, wz) {
  let best = null;
  for (const ring of rings) for (let i = 0; i < ring.length; i++) {
    const [px, pz] = ring[i], [qx, qz] = ring[(i + 1) % ring.length], ex = qx - px, ez = qz - pz;
    const den = wx * ez - wz * ex; if (Math.abs(den) < 1e-9) continue;
    const s = ((px - x) * ez - (pz - z) * ex) / den, u = ((px - x) * wz - (pz - z) * wx) / den;
    if (u >= 0 && u <= 1 && s > -3 && s < 6 && (best === null || Math.abs(s) < Math.abs(best))) best = s;
  }
  return best;
}

export function quayWall(rivers) {
  const g = new THREE.Group();
  const iron = [], stone = [], marks = [];
  let run = 0;
  for (let i = 0; i < BANK.length - 1; i++) {
    const [ax, az] = BANK[i], [bx, bz] = BANK[i + 1], dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len;
    if (inBachDang((ax + bx) / 2, (az + bz) / 2) || inBachDang(ax, az) || inBachDang(bx, bz)) { run += len; continue; }
    const nx = uz, nz = -ux, ang = Math.atan2(dx, dz);           // n points inland; the water is at -n
    let at = (t, o) => [ax + ux * t + nx * o, az + uz * t + nz * o];
    const each = (step, phase, fn) => { for (let s = Math.ceil((run - phase) / step) * step + phase; s < run + len - 1; s += step) {
      const t = s - run; if (t <= 1) continue;
      const [x0, z0] = at(t, 0), f = faceAt(rivers, x0, z0, -nx, -nz); if (f === null) continue;
      const at0 = at; at = (tt, o) => at0(tt, o - f); fn(t, s); at = at0;   // offsets now count from the wall face
    } };

    // storm-drain outlets: a concrete collar, a dark pipe mouth, and the stain the run-off leaves down the wall
    each(24, 7, (t, s) => {
      const y = -0.9 - (Math.round(s) % 3) * 0.12;
      let [x, z] = at(t, -0.12); stone.push(cyl(0.3, 0.3, 0.24, 0x9b978c, x, y, z, 14, 0, Math.PI / 2, ang));
      [x, z] = at(t, -0.25); stone.push(cyl(0.2, 0.2, 0.04, 0x15140f, x, y, z, 12, 0, Math.PI / 2, ang));
      [x, z] = at(t, -0.015); decal(marks, x, z, ang, y + 0.05, 0.9, Math.abs(WATER - y) + 0.3, 0x2a2a1c);                          // run-off stain
      [x, z] = at(t, -0.04); stone.push(box(0.03, 0.25, 0.7, 0x2c3420, x, y - 0.3, z, ang));                                         // moss just below the lip
    });

    // steel access ladders: two stiles from the coping down into the water, rungs every 0.3 m, brackets into the wall, a hoop over the top
    each(70, 30, (t) => {
      for (const side of [-0.22, 0.22]) {
        let [x, z] = at(t + side, -0.16); iron.push(box(0.05, 3.0, 0.05, 0x2f3a3c, x, TOP - 1.4, z, ang));
        for (const by of [-0.3, -1.4, -2.4]) { [x, z] = at(t + side, -0.08); iron.push(box(0.16, 0.04, 0.04, 0x2f3a3c, x, by, z, ang)); }
        [x, z] = at(t + side, 0.05); iron.push(box(0.4, 0.05, 0.05, 0x2f3a3c, x, TOP + 0.03, z, ang));                             // over the coping
      }
      for (const side of [-0.22, 0.22]) decal(marks, ...at(t + side, -0.012), ang, -0.25, 0.3, 1.6, 0x5c3418);               // rust down from the brackets
      for (let y = TOP - 0.25; y > WATER - 0.4; y -= 0.3) { const [x, z] = at(t, -0.16); iron.push(cyl(0.018, 0.018, 0.44, 0x3a4547, x, y, z, 6, 0, Math.PI / 2, ang + Math.PI / 2)); }
    });

    // mooring rings: a square plate bolted to the wall with a hanging iron ring
    each(16, 3, (t) => {
      let [x, z] = at(t, -0.02); iron.push(box(0.03, 0.22, 0.22, 0x36302a, x, -0.45, z, ang));
      decal(marks, ...at(t, -0.012), ang, -0.5, 0.35, 0.9, 0x6b3a1c);                                                              // rust run under the ring
      [x, z] = at(t, -0.07);
      const ring = new THREE.TorusGeometry(0.12, 0.018, 6, 14);
      ring.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.25, ang + Math.PI / 2, 0, 'YXZ')).setPosition(x, -0.6, z));
      iron.push(paint(ring, 0x2b2a28));
    });
    run += len;
  }
  if (iron.length) g.add(mesh(merge(iron), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.5 })));
  if (stone.length) g.add(mesh(merge(stone), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), false));
  if (marks.length) {
    const m = new THREE.Mesh(merge(marks), new THREE.MeshStandardMaterial({ map: streaks(), vertexColors: true, transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    m.receiveShadow = true; m.renderOrder = 1; g.add(m);
  }
  return g;
}
