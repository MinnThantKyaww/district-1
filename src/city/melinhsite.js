// The empty lot beside Công trường Mê Linh, behind the cream café block: a building site shut in by a tall hoarding of printed panels
// (Street View, Jun 2024, "1 / 3 Công trường Mê Linh"): yellow, red and green panels about 5 m high, roof lamps on slanted arms along the top,
// a bare packed-earth yard behind. The OSM map calls the lot a park; it is not one. Panel graphics are invented (generic notice-board
// look, no real lettering, no brand names, no phone numbers). Inside the yard (guess): site cabins, a stack of pipes, sand and gravel heaps.
import * as THREE from 'three';
import { box, cyl, rod, v3, merge, mesh, canvasTexture, rng } from './kit.js';
import { inside } from './kit.js';

export const MELINH_LOT = [[-411, 321], [-469, 381], [-381, 459], [-364, 449]];
export const inMelinhLot = (x, z, pad = 0) => inside(MELINH_LOT, x, z) || (pad > 0 && MELINH_LOT.some((p, i) => {
  const q = MELINH_LOT[(i + 1) % 4], dx = q[0] - p[0], dz = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t) < pad;
}));

const clean = (p) => { const f = p.index ? p.toNonIndexed() : p; f.deleteAttribute('uv'); return f; };

function panelTexture(kind) {
  return canvasTexture(1024, 512, (c, w, h) => {
    const bg = { yellow: ['#f7c21f', '#f09a1a'], red: ['#d92a22', '#b81d1a'], green: ['#4fb52e', '#2f8f2a'] }[kind];
    const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, bg[0]); gr.addColorStop(1, bg[1]); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(0, h - 26, w, 26);                                    // dirty skirt
    if (kind === 'yellow') {
      c.fillStyle = '#d3241c'; c.font = '900 110px "Helvetica Neue", Arial, sans-serif'; c.textAlign = 'left'; c.fillText('THÔNG BÁO', 40, 130);
      c.fillStyle = '#ffffff'; for (let i = 0; i < 4; i++) c.fillRect(40, 175 + i * 34, 380 - (i % 2) * 90, 16);
      c.fillStyle = '#e8a010'; c.beginPath(); c.arc(720, 270, 150, 0, 7); c.fill();                    // a round cartoon mascot
      c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(720, 285, 110, 0, 7); c.fill();
      c.fillStyle = '#3a2a1a'; c.beginPath(); c.arc(680, 260, 14, 0, 7); c.arc(760, 260, 14, 0, 7); c.fill(); c.fillRect(690, 310, 60, 10);
      c.fillStyle = '#d3241c'; c.beginPath(); c.arc(720, 140, 40, Math.PI, 0); c.fill();
    } else if (kind === 'red') {
      c.fillStyle = '#ffd34a'; c.font = '900 64px "Helvetica Neue", Arial, sans-serif'; c.textAlign = 'center'; c.fillText('10 ĐIỂM MỚI', w / 2, 90);
      c.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, r = k % 2 ? 24 : 54; c.lineTo(w / 2 + Math.cos(a) * r, 175 + Math.sin(a) * r); } c.closePath(); c.fill();
      for (let col = 0; col < 3; col++) for (let row = 0; row < 5; row++) { c.fillStyle = 'rgba(255,255,255,0.92)'; c.fillRect(40 + col * 330, 245 + row * 48, 300, 38); c.fillStyle = '#b81d1a'; c.fillRect(52 + col * 330, 255 + row * 48, 150 + ((row * 37 + col * 53) % 90), 6); c.fillRect(52 + col * 330, 267 + row * 48, 230 - ((row * 29 + col * 41) % 80), 6); }
    } else {
      c.fillStyle = '#ffffff'; c.font = '900 56px "Helvetica Neue", Arial, sans-serif'; c.textAlign = 'left'; c.fillText('CÁC ĐIỂM TIẾP NHẬN', 40, 88);
      for (let row = 0; row < 5; row++) { c.fillStyle = 'rgba(255,255,255,0.94)'; c.fillRect(40, 130 + row * 70, 940, 56); c.fillStyle = '#2f8f2a'; c.fillRect(60, 146 + row * 70, 500 + ((row * 61) % 240), 8); c.fillRect(60, 164 + row * 70, 380 + ((row * 43) % 200), 8); }
    }
  }, { repeat: false });
}

export function melinhSite() {
  const g = new THREE.Group();
  const random = rng(8123);
  const H = 5.0, PW = 8.6, IN = 0.9;                                                       // panel height, panel width, inset from the lot edge
  const rings = MELINH_LOT.map(([x, z]) => [x, z]);
  // hoarding on every edge, panels in a yellow-red-green run, a plain steel sheet gate on the long east edge
  const mats = { yellow: new THREE.MeshStandardMaterial({ map: panelTexture('yellow'), roughness: 0.85 }), red: new THREE.MeshStandardMaterial({ map: panelTexture('red'), roughness: 0.85 }), green: new THREE.MeshStandardMaterial({ map: panelTexture('green'), roughness: 0.85 }) };
  const planes = { yellow: [], red: [], green: [] }, frame = [], lamps = [];
  const kinds = ['yellow', 'red', 'green'];
  let run = 0;
  for (let i = 0; i < 4; i++) {
    const a = rings[i], b = rings[(i + 1) % 4], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len;
    let nx = uz, nz = -ux; if (inside(MELINH_LOT, (a[0] + b[0]) / 2 + nx, (a[1] + b[1]) / 2 + nz)) { nx = -nx; nz = -nz; }   // outward normal
    const n = Math.max(1, Math.round(len / PW)), pw = len / n, ry = Math.atan2(nx, nz);
    for (let k = 0; k < n; k++) {
      const cx = a[0] + ux * (k + 0.5) * pw - nx * IN, cz = a[1] + uz * (k + 0.5) * pw - nz * IN;
      const geo = new THREE.PlaneGeometry(pw - 0.06, H); geo.rotateY(ry); geo.translate(cx + nx * 0.07, H / 2 + 0.1, cz + nz * 0.07);
      planes[kinds[run++ % 3]].push(geo);
      const back = box(pw, H, 0.12, 0x6d7278, cx, H / 2 + 0.1, cz, ry); frame.push(back);
      // a steel post every panel joint and a slanted lamp arm leaning out over the street
      const px = a[0] + ux * k * pw - nx * IN, pz = a[1] + uz * k * pw - nz * IN;
      frame.push(box(0.16, H + 0.5, 0.16, 0x4b4f55, px, (H + 0.5) / 2, pz));
      if (k % 1 === 0) {
        const mx = px + ux * pw * 0.5, mz = pz + uz * pw * 0.5;
        frame.push(rod(v3(mx, H + 0.1, mz), v3(mx + nx * 1.5, H + 1.5, mz + nz * 1.5), 0.03, 0.03, 0x3a3d42, 4));
        lamps.push(box(0.4, 0.12, 0.3, 0xfff1c9, mx + nx * 1.5, H + 1.55, mz + nz * 1.5, ry));
      }
    }
    frame.push(box(len, 0.2, 0.2, 0x3a3d42, (a[0] + b[0]) / 2 - nx * IN, H + 0.2, (a[1] + b[1]) / 2 - nz * IN, ry));
  }
  for (const k of kinds) if (planes[k].length) { const m = mesh(merge(planes[k]), mats[k]); m.castShadow = false; g.add(m); }
  const steel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.3 });
  g.add(mesh(merge(frame.map(clean)), steel));
  g.add(new THREE.Mesh(merge(lamps.map(clean)), new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0xfff1c9, emissiveIntensity: 0.6 })));

  // yard: packed earth with darker wheel ruts, never grass
  const shape = new THREE.Shape(MELINH_LOT.map(([x, z]) => new THREE.Vector2(x, -z)));
  const ground = new THREE.ShapeGeometry(shape); ground.rotateX(-Math.PI / 2); ground.translate(0, 0.07, 0);
  const tex = canvasTexture(256, 256, (c, w, h) => { c.fillStyle = '#9b8f7d'; c.fillRect(0, 0, w, h); for (let i = 0; i < 1400; i++) { c.fillStyle = `rgba(${60 + (i * 7) % 60},${55 + (i * 5) % 50},${45 + (i * 3) % 40},0.28)`; c.fillRect((i * 97) % w, (i * 53) % h, 2 + (i % 5), 2 + (i % 3)); } c.fillStyle = 'rgba(70,60,48,0.25)'; c.fillRect(0, 100, w, 22); c.fillRect(0, 150, w, 14); });
  tex.repeat.set(0.12, 0.12);
  const uv = ground.attributes.position, uvs = new Float32Array(uv.count * 2); for (let i = 0; i < uv.count; i++) { uvs[i * 2] = uv.getX(i) / 8; uvs[i * 2 + 1] = uv.getZ(i) / 8; } ground.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  const gm = new THREE.Mesh(ground, new THREE.MeshStandardMaterial({ map: tex, roughness: 1 })); gm.receiveShadow = true; g.add(gm);

  // inside (a guess): two stacked blue-and-white site cabins, a pipe stack, sand and gravel heaps
  const cx = -418, cz = 395, cry = 0.85, parts = [];
  for (const [ox, oz, lv] of [[0, 0, 0], [0, 0, 1], [6.2, 0.4, 0]]) {
    const x = cx + ox * Math.cos(cry) + oz * Math.sin(cry), z = cz - ox * Math.sin(cry) + oz * Math.cos(cry);
    parts.push(box(6, 2.6, 2.5, 0x2f6fb5, x, 1.4 + lv * 2.65, z, cry), box(6.1, 0.15, 2.6, 0xe9eef2, x, 2.8 + lv * 2.65, z, cry), box(0.1, 1.1, 1.4, 0xdfe7ee, x + 0.1, 1.6 + lv * 2.65, z + 1.3, cry));
  }
  for (let r = 0; r < 3; r++) for (let k = 0; k < 4 - r; k++) parts.push(cyl(0.3, 0.3, 6, 0x3b3f44, -400 + k * 0.62 + r * 0.31, 0.35 + r * 0.53, 372, 8, 0, 0, Math.PI / 2));
  for (const [x, z, s, c2] of [[-424, 365, 3.0, 0xcbb784], [-415, 372, 2.2, 0x8f8d87], [-398, 398, 2.6, 0xc9b886]]) parts.push(cyl(0.2 * s, 1.5 * s, 1.2 * s, c2, x, 0.65 * s, z, 9));
  g.add(mesh(merge(parts.map(clean)), steel));
  return g;
}
