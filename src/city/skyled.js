// SKY LED Thủ Thiêm: the three outdoor screens that face District 1 from the
// Thủ Thiêm bank. Sizes from the operator's pages, the long one's place from
// the satellite view. The pictures shown on them are drawn here.
import * as THREE from 'three';
import { v3, rng, box, cyl, merge, mesh, instances, beams, canvasTexture } from './kit.js';
import { SKYLED } from './layout.js';
import { lightPools } from './glow.js';
import { shrub, flowerClump, leafMaterial } from './plants.js';

const steel = new THREE.MeshStandardMaterial({ color: 0x626d78, roughness: 0.46, metalness: 0.55 });
const pale = new THREE.MeshStandardMaterial({ color: 0xb4bcc3, roughness: 0.5, metalness: 0.45 });
const painted = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62, metalness: 0.2 });
const unit = new THREE.BoxGeometry(1, 1, 1);
const hedge = shrub(212, [0x3f8f2a, 0x62ad24]);
const blooms = [0xffc814, 0xff5d8f].map((c, i) => flowerClump(220 + i, c));

// ---- the pictures ----
const FONT = '"Avenir Next", "Helvetica Neue", Arial, sans-serif';

function sky(c, w, h, top, bottom) {
  const fill = c.createLinearGradient(0, 0, 0, h);
  fill.addColorStop(0, top);
  fill.addColorStop(1, bottom);
  c.fillStyle = fill;
  c.fillRect(0, 0, w, h);
}
function words(c, text, x, y, size, color, weight = 800, limit = 1e4) {
  c.font = `${weight} ${size}px ${FONT}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.shadowColor = 'rgba(0,10,30,0.45)';
  c.shadowBlur = size * 0.18;
  c.fillStyle = color;
  c.fillText(text, x, y, limit);
  c.shadowBlur = 0;
}
// the District 1 towers as a silhouette
function city(c, x, base, width, height, color, seed) {
  const random = rng(seed);
  c.fillStyle = color;
  for (let at = x; at < x + width;) {
    const w = random.range(0.07, 0.17) * height, h = random.range(0.18, 0.55) * height;
    c.fillRect(at, base - h, w, h);
    if (random() < 0.4) c.fillRect(at + w * 0.35, base - h - height * 0.07, w * 0.3, height * 0.07);
    at += w + 3;
  }
  // Bitexco: a lotus bud with its helipad
  const bx = x + width * 0.34, bw = height * 0.15;
  c.beginPath();
  c.moveTo(bx, base);
  c.quadraticCurveTo(bx - bw * 0.2, base - height * 0.6, bx + bw * 0.55, base - height * 0.9);
  c.quadraticCurveTo(bx + bw * 1.15, base - height * 0.6, bx + bw, base);
  c.fill();
  c.beginPath();
  c.ellipse(bx + bw * 0.98, base - height * 0.62, bw * 0.55, bw * 0.13, 0, 0, 7);
  c.fill();
  // Landmark 81: square tubes stepping up
  const lx = x + width * 0.72;
  for (const [dx, k] of [[0, 0.55], [1, 0.72], [2, 0.86], [3, 1], [4, 0.78], [5, 0.62]]) {
    c.fillRect(lx + dx * height * 0.045, base - height * 0.92 * k, height * 0.04, height * 0.92 * k);
  }
  c.fillRect(lx + height * 0.152, base - height, height * 0.007, height * 0.1);
}
function ripples(c, w, y, h, color) {
  c.strokeStyle = color;
  c.lineWidth = h * 0.012;
  for (let k = 0; k < 6; k++) {
    c.beginPath();
    for (let x = 0; x <= w; x += 12) c.lineTo(x, y + k * h * 0.035 + Math.sin(x * 0.02 + k * 1.7) * h * 0.012);
    c.stroke();
  }
}
function lotus(c, x, y, r, color = '#ff6fa5') {
  for (const [count, size, shade] of [[7, 1, color], [5, 0.78, '#ff9cc2'], [3, 0.56, '#ffd0e0']]) {
    for (let i = 0; i < count; i++) {
      const a = -Math.PI / 2 + (i - (count - 1) / 2) * (2.7 / count);
      c.save();
      c.translate(x, y);
      c.rotate(a + Math.PI / 2);
      c.fillStyle = shade;
      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(-r * 0.34 * size, -r * 0.4 * size, -r * 0.2 * size, -r * 0.85 * size, 0, -r * size);
      c.bezierCurveTo(r * 0.2 * size, -r * 0.85 * size, r * 0.34 * size, -r * 0.4 * size, 0, 0);
      c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.65)';
      c.lineWidth = r * 0.015;
      c.stroke();
      c.restore();
    }
  }
  c.fillStyle = '#2fae7a';
  c.beginPath();
  c.ellipse(x, y + r * 0.06, r * 0.9, r * 0.14, 0, 0, 7);
  c.fill();
}
function burst(c, x, y, r, color) {
  c.strokeStyle = c.fillStyle = color;
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2, k = i % 2 ? 1 : 0.72;
    c.lineWidth = r * 0.025;
    c.beginPath();
    c.moveTo(x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.3);
    c.lineTo(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k);
    c.stroke();
    c.beginPath();
    c.arc(x + Math.cos(a) * r * (k + 0.1), y + Math.sin(a) * r * (k + 0.1), r * 0.035, 0, 7);
    c.fill();
  }
}
function coffee(c, x, y, h) {
  const w = h * 0.5;
  c.fillStyle = 'rgba(255,255,255,0.35)';
  c.beginPath();
  c.moveTo(x - w / 2, y - h / 2);
  c.lineTo(x + w / 2, y - h / 2);
  c.lineTo(x + w * 0.36, y + h / 2);
  c.lineTo(x - w * 0.36, y + h / 2);
  c.fill();
  for (const [from, to, color] of [[-0.28, 0.2, '#6b3716'], [0.2, 0.34, '#c8925a'], [0.34, 0.46, '#f6e8cf']]) {
    c.fillStyle = color;
    c.fillRect(x - w * 0.36, y + from * h, w * 0.72, (to - from) * h);
  }
  c.fillStyle = 'rgba(255,255,255,0.75)';
  for (const [dx, dy, a] of [[-0.18, -0.2, 0.3], [0.12, -0.15, -0.4], [-0.02, 0.02, 0.6]]) {
    c.save();
    c.translate(x + dx * w, y + dy * h);
    c.rotate(a);
    c.fillRect(-w * 0.13, -w * 0.13, w * 0.26, w * 0.26);
    c.restore();
  }
  c.strokeStyle = '#e8453c';
  c.lineWidth = h * 0.035;
  c.beginPath();
  c.moveTo(x + w * 0.05, y + h * 0.25);
  c.lineTo(x + w * 0.45, y - h * 0.68);
  c.stroke();
}
function ferry(c, x, y, s) {
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.moveTo(x - s, y - s * 0.12);
  c.lineTo(x + s * 1.1, y - s * 0.12);
  c.lineTo(x + s * 0.8, y + s * 0.18);
  c.lineTo(x - s * 0.85, y + s * 0.18);
  c.fill();
  c.fillRect(x - s * 0.7, y - s * 0.46, s * 1.25, s * 0.34);
  c.fillStyle = '#ffb21e';
  c.fillRect(x - s * 0.8, y - s * 0.55, s * 1.5, s * 0.1);
  c.fillStyle = '#1c5f9e';
  for (let i = 0; i < 6; i++) c.fillRect(x - s * 0.62 + i * s * 0.2, y - s * 0.38, s * 0.14, s * 0.17);
  c.fillRect(x - s * 0.9, y + s * 0.02, s * 1.8, s * 0.06);
}

const ART = {
  hello(c, w, h) {
    sky(c, w, h, '#ff5f6d', '#ffc371');
    c.fillStyle = '#fff3b0';
    c.beginPath();
    c.arc(w * 0.17, h * 0.62, h * 0.34, 0, 7);
    c.fill();
    city(c, 0, h * 0.88, w * 0.34, h * 0.8, '#7b2f6b', 3);
    city(c, w * 0.7, h * 0.88, w * 0.3, h * 0.76, '#7b2f6b', 8);
    c.fillStyle = '#2b6f9e';
    c.fillRect(0, h * 0.88, w, h * 0.12);
    ripples(c, w, h * 0.9, h, 'rgba(255,255,255,0.6)');
    words(c, 'XIN CHÀO SÀI GÒN', w * 0.52, h * 0.46, h * 0.4, '#ffffff', 800, w * 0.34);
  },
  river(c, w, h) {
    sky(c, w, h, '#043f5c', '#0fa3a0');
    ripples(c, w, h * 0.74, h * 1.4, 'rgba(255,255,255,0.28)');
    for (const [x, r] of [[0.05, 0.72], [0.13, 0.5], [0.19, 0.34], [0.81, 0.36], [0.87, 0.52], [0.95, 0.74]]) lotus(c, w * x, h * 0.9, h * r);
    words(c, 'THỦ THIÊM', w * 0.5, h * 0.4, h * 0.44, '#ffffff', 800, w * 0.5);
    words(c, 'BÊN DÒNG SÔNG SÀI GÒN', w * 0.5, h * 0.76, h * 0.15, '#ffe9a8', 600, w * 0.5);
  },
  newYear(c, w, h) {
    sky(c, w, h, '#0b0b3b', '#4a1a6b');
    const random = rng(21), colors = ['#ffd34d', '#ff5d9e', '#4de1ff', '#8dff7a', '#ff8a3d'];
    for (let i = 0; i < w / h * 2.2; i++) {
      const x = random() * w;
      if (Math.abs(x - w / 2) < w * 0.22) continue;
      burst(c, x, random.range(0.2, 0.6) * h, random.range(0.14, 0.34) * h, random.pick(colors));
    }
    city(c, 0, h, w * 0.5, h * 0.52, '#170c36', 5);
    city(c, w * 0.5, h, w * 0.5, h * 0.52, '#170c36', 9);
    words(c, 'CHÚC MỪNG NĂM MỚI 2027', w * 0.5, h * 0.42, h * 0.32, '#ffd95e', 800, w * 0.5);
  },
  coffee(c, w, h) {
    sky(c, w, h, '#ffb52e', '#ff7a18');
    c.fillStyle = 'rgba(255,255,255,0.18)';
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.arc(w * 0.2, h * 0.55, h * (0.25 + i * 0.17), 0, 7);
      c.arc(w * 0.2, h * 0.55, h * (0.18 + i * 0.17), 0, 7, true);
      c.fill();
    }
    coffee(c, w * 0.2, h * 0.55, h * 0.64);
    words(c, 'CÀ PHÊ', w * 0.66, h * 0.33, h * 0.25, '#ffffff', 800, w * 0.55);
    words(c, 'SỮA ĐÁ', w * 0.66, h * 0.6, h * 0.25, '#4a2108', 800, w * 0.55);
    words(c, 'vị Sài Gòn', w * 0.66, h * 0.84, h * 0.11, '#ffffff', 500, w * 0.5);
  },
  night(c, w, h) {
    sky(c, w, h, '#101a4a', '#b8327a');
    city(c, 0, h * 0.8, w, h * 0.72, '#0b0f2e', 12);
    const random = rng(4);
    c.fillStyle = '#ffe27a';
    for (let i = 0; i < 260; i++) c.fillRect(random() * w, h * random.range(0.6, 0.79), 3, 3);
    c.fillStyle = '#122a55';
    c.fillRect(0, h * 0.8, w, h * 0.2);
    ripples(c, w, h * 0.82, h, 'rgba(255,190,90,0.7)');
    words(c, 'SÀI GÒN VỀ ĐÊM', w * 0.5, h * 0.2, h * 0.16, '#ffffff', 800, w * 0.8);
  },
  boat(c, w, h) {
    sky(c, w, h, '#5cc8ff', '#d8f4ff');
    city(c, w * 0.42, h * 0.74, w * 0.58, h * 0.68, '#7aa9c9', 17);
    c.fillStyle = '#1b8fb5';
    c.fillRect(0, h * 0.72, w, h * 0.28);
    ripples(c, w, h * 0.78, h, 'rgba(255,255,255,0.65)');
    ferry(c, w * 0.7, h * 0.72, h * 0.3);
    words(c, 'ĐI SÔNG', w * 0.24, h * 0.27, h * 0.24, '#0b3d6e', 800, w * 0.42);
    words(c, 'NGẮM PHỐ', w * 0.24, h * 0.55, h * 0.24, '#ff5a36', 800, w * 0.42);
  },
};

function picture(name, w, h, metres) {
  return canvasTexture(w, h, (c) => {
    ART[name](c, w, h);
    // the joints between the LED cabinets, only just visible
    c.fillStyle = 'rgba(0,0,0,0.13)';
    const step = w / metres;
    for (let x = 0; x < w; x += step * 1.9) c.fillRect(x, 0, 1.2, h);
    for (let y = 0; y < h; y += step * 1.9) c.fillRect(0, y, w, 1.2);
  }, { repeat: false });
}

// the lit face; it wipes to the next picture every few seconds
function face(len, h, names, px, offset) {
  const maps = names.map((n) => picture(n, px, Math.round((px * h) / len), len));
  maps.forEach((m) => (m.anisotropy = 8));
  const uniforms = { next: { value: maps[1] }, wipe: { value: 0 } };
  const material = new THREE.MeshBasicMaterial({ map: maps[0], toneMapped: false });
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.fragmentShader = 'uniform sampler2D next;\nuniform float wipe;\n' + s.fragmentShader.replace(
      '#include <map_fragment>',
      'diffuseColor *= vMapUv.x < wipe ? texture2D(next, vMapUv) : texture2D(map, vMapUv);\n'
      + 'diffuseColor.rgb += vec3(0.5) * step(abs(vMapUv.x - wipe), 0.003) * step(0.001, wipe) * step(wipe, 0.999);',
    );
  };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(len, h), material);
  m.rotation.y = -Math.PI / 2;
  m.onBeforeRender = () => {
    const t = performance.now() / 1000 + offset, i = Math.floor(t / 9);
    material.map = maps[i % maps.length];
    uniforms.next.value = maps[(i + 1) % maps.length];
    uniforms.wipe.value = Math.max(0, (t % 9) - 7.8) / 1.2;
  };
  return m;
}

// blue letters standing on the top of the frame
function letters(text, width) {
  const map = canvasTexture(1024, 96, (c) => {
    c.font = `800 66px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.lineWidth = 11;
    c.strokeStyle = '#ffffff';
    c.strokeText(text, 512, 52, 990);
    c.fillStyle = '#1746c8';
    c.fillText(text, 512, 52, 990);
  }, { repeat: false });
  map.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width, (width * 96) / 1024), new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.15, toneMapped: false }));
  m.rotation.y = -Math.PI / 2;
  return m;
}

// ---- one screen with everything that holds it up ----
// local: the face looks to -x, its length runs along z
function screen(spec, seed) {
  const { len, h, base, depth } = spec;
  const g = new THREE.Group();
  const random = rng(seed);
  const top = base + h;
  const bays = Math.round(len / 9.6), bay = (len - 1.2) / bays;
  const posts = Array.from({ length: bays + 1 }, (_, i) => -len / 2 + 0.6 + i * bay);
  const tube = [], flange = [], fine = [], parts = [], small = [];
  const seg = (list, a, b, w, hh = w) => list.push({ a: v3(...a), b: v3(...b), w, h: hh });
  const FRONT = 1.5, BACK = depth, rear = base + h * 0.62;

  // columns, bracing and footings
  posts.forEach((z, i) => {
    seg(tube, [FRONT, 0.5, z], [FRONT, top, z], 0.55);
    seg(tube, [BACK, 0.5, z], [BACK, rear, z], 0.46);
    seg(tube, [BACK, rear, z], [FRONT, top - 1, z], 0.3);
    for (const y of [base * 0.5, base - 0.5, base + h * 0.34, rear]) seg(tube, [FRONT, y, z], [BACK, y, z], 0.2);
    for (const [a, b] of [[0.6, base * 0.5], [base * 0.5, base - 0.5], [base - 0.5, base + h * 0.34], [base + h * 0.34, rear]]) {
      seg(tube, [BACK, a, z], [FRONT, b, z], 0.14);
    }
    for (const x of [FRONT, BACK]) {
      parts.push(box(1.7, 0.6, 1.7, 0xc4beb0, x, 0.3, z), box(0.95, 0.09, 0.95, 0x4d555d, x, 0.65, z));
      for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) small.push(cyl(0.05, 0.05, 0.16, 0x2d3237, x + dx * 0.36, 0.76, z + dz * 0.36, 6));
      // red and white guard paint at the foot
      for (let k = 0; k < 4; k++) small.push(cyl(0.3, 0.3, 0.28, k % 2 ? 0xf4f2ec : 0xd8362c, x, 0.9 + k * 0.28, z, 10));
    }
    // uplight at the foot
    small.push(box(0.4, 0.25, 0.55, 0x30353b, FRONT - 1.2, 0.2, z), box(0.05, 0.18, 0.46, 0xfff1c4, FRONT - 1.42, 0.22, z));
    if (i === bays) return;
    const n = posts[i + 1];
    for (const x of [FRONT, BACK]) for (const y of [base * 0.5, base - 0.5]) seg(tube, [x, y, z], [x, y, n], 0.22);
    seg(tube, [BACK, rear, z], [BACK, rear, n], 0.22);
    if (i % 3 === 0 || i === bays - 1) {
      for (const [x, y0, y1] of [[BACK, 0.7, base - 0.5], [BACK, base - 0.5, rear], [FRONT, 0.7, base * 0.5]]) {
        seg(tube, [x, y0, z], [x, y1, n], 0.12);
        seg(tube, [x, y1, z], [x, y0, n], 0.12);
      }
    }
  });
  // the lattice the cabinets hang on
  for (let k = 0; k <= 4; k++) {
    const y = base + (h * k) / 4;
    seg(tube, [FRONT, y, -len / 2], [FRONT, y, len / 2], 0.2);
    seg(tube, [0.75, y, -len / 2], [0.75, y, len / 2], 0.14);
    const n = Math.round(len / 1.9);
    for (let i = 0; i < n; i++) {
      const z = -len / 2 + (len * i) / n, step = len / n;
      seg(fine, [0.75, y, z], [FRONT, y, z + step / 2], 0.07);
      seg(fine, [FRONT, y, z + step / 2], [0.75, y, z + step], 0.07);
    }
  }

  // the cabinets from behind: boxes with their doors and fans
  parts.push(box(0.5, h + 0.2, len + 0.2, 0x22262c, 0.3, base + h / 2, 0));
  const nz = Math.round(len / 1.9), ny = Math.round(h / 1.9), cw = len / nz, ch = h / ny;
  const doors = [], fans = [];
  for (let i = 0; i < nz; i++) {
    for (let j = 0; j < ny; j++) {
      const z = -len / 2 + (i + 0.5) * cw, y = base + (j + 0.5) * ch;
      doors.push({ x: 0.6, y, z, sx: 0.12, sy: ch - 0.14, sz: cw - 0.14, color: random.pick([0x555d66, 0x5d666f, 0x4c545c, 0x666f78]) });
      fans.push({ x: 0.68, y: y - ch * 0.18, z: z + cw * 0.18, sx: 0.07, sy: 0.5, sz: 0.5, color: 0x1d2126 });
    }
  }
  g.add(instances(unit, painted, doors, false));
  const back = new THREE.Group();
  back.add(instances(unit, painted, fans, false));

  // bright aluminium edge, a rain hood along the top and a lip below
  for (const z of [-len / 2 - 0.2, len / 2 + 0.2]) parts.push(box(0.85, h + 0.8, 0.4, 0xc9d0d6, 0.22, base + h / 2, z));
  parts.push(box(1.2, 0.28, len + 0.8, 0xd4dade, 0.05, top + 0.24, 0), box(0.85, 0.36, len + 0.8, 0xc9d0d6, 0.22, base - 0.2, 0));
  const lit = face(len, h, spec.art, spec.px, seed * 2.3);
  lit.position.set(0.02, base + h / 2, 0);
  g.add(lit);
  // after dark the screen throws its colour onto the ground in front of it (the real one glows pink, white and blue on the river)
  const spill = [];
  for (let z = -len / 2 + len / 12; z < len / 2; z += len / 6) spill.push({ x: -16, y: 0.35, z, r: 32, halo: 0.01 });
  g.add(lightPools(spill, { power: 0.5, color: 0xff5aa8 }));

  // service walkways with rails, one under the screen and three behind it
  for (const y of [base - 0.45, base + h * 0.25, base + h * 0.5, base + h * 0.75]) {
    parts.push(box(1.1, 0.09, len, 0x8d969e, 2.25, y, 0), box(0.07, 0.18, len, 0xd9b52c, 2.78, y + 0.12, 0));
    for (const up of [0.6, 1.1]) seg(fine, [2.78, y + up, -len / 2], [2.78, y + up, len / 2], 0.08);
    for (let z = -len / 2; z <= len / 2 + 0.01; z += len / Math.round(len / 2.4)) seg(fine, [2.78, y, z], [2.78, y + 1.1, z], 0.07);
  }
  // a caged ladder up the south end, and stairs of rungs between walkways
  const lz = len / 2 + 0.9;
  for (const dz of [-0.28, 0.28]) seg(fine, [2.3, 0.4, lz + dz], [2.3, top + 1.1, lz + dz], 0.1);
  for (let y = 0.7; y < top + 1; y += 0.34) seg(fine, [2.3, y, lz - 0.28], [2.3, y, lz + 0.28], 0.05);
  for (let y = 3; y < top + 1; y += 1.5) {
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI, b = ((k + 1) / 6) * Math.PI;
      seg(fine, [2.3 + Math.sin(a) * 0.65, y, lz - Math.cos(a) * 0.4], [2.3 + Math.sin(b) * 0.65, y, lz - Math.cos(b) * 0.4], 0.05);
    }
  }
  for (const [dz, dx] of [[-0.4, 0.58], [0, 0.65], [0.4, 0.58]]) seg(fine, [2.3 + dx, 3, lz + dz * 0.8], [2.3 + dx, top + 1, lz + dz * 0.8], 0.05);

  // the name on top, on its own light frame
  for (const [z, text, width] of spec.names) {
    const sign = letters(text, width), tall = (width * 96) / 1024;
    sign.position.set(0.3, top + 0.75 + tall / 2, z);
    g.add(sign);
    seg(fine, [0.5, top + 0.75, z - width / 2], [0.5, top + 0.75, z + width / 2], 0.14);
    for (let k = 0; k <= 8; k++) {
      const at = z - width / 2 + (width * k) / 8;
      seg(fine, [0.5, top + 0.2, at], [0.5, top + 0.75 + tall * 0.7, at], 0.09);
      seg(fine, [0.5, top + 0.75 + tall * 0.6, at], [FRONT, top, at], 0.06);
    }
  }
  // lightning rods and red warning lamps
  for (let z = -len / 2 + 0.6; z <= len / 2; z += (len - 1.2) / Math.ceil(len / 40)) {
    seg(fine, [FRONT, top, z], [FRONT, top + 3.6, z], 0.07);
    parts.push(cyl(0.18, 0.2, 0.3, 0xe03126, FRONT, top + 0.2, z, 8));
  }

  // the yard under it: gravel, fence, power cabinets and cable tray
  parts.push(box(depth + 2.6, 0.12, len + 4, 0xa9a190, (FRONT + BACK) / 2, 0.06, 0));
  const x0 = FRONT - 2.4, x1 = BACK + 1.4, z0 = -len / 2 - 2.4, z1 = len / 2 + 2.4;
  for (const [a, b] of [[[x0, z0], [x1, z0]], [[x1, z0], [x1, z1]], [[x1, z1], [x0, z1]], [[x0, z1], [x0, z0]]]) {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(long / 2.5);
    for (const y of [0.35, 1.05, 1.75]) seg(fine, [a[0], y, a[1]], [b[0], y, b[1]], 0.05);
    for (let i = 0; i < n; i++) seg(fine, [a[0] + ((b[0] - a[0]) * i) / n, 0, a[1] + ((b[1] - a[1]) * i) / n], [a[0] + ((b[0] - a[0]) * i) / n, 1.85, a[1] + ((b[1] - a[1]) * i) / n], 0.08);
  }
  for (let z = -len / 4; z <= len / 4 + 1; z += len / 2) {
    parts.push(box(1.5, 2, 2.6, 0xa7b3ac, BACK - 2, 1.1, z), box(1.7, 0.12, 2.8, 0x6f7b75, BACK - 2, 2.16, z));
    for (let k = 0; k < 6; k++) small.push(box(0.04, 0.07, 1, 0x4c5751, BACK - 1.24, 0.5 + k * 0.17, z - 0.6));
    seg(fine, [BACK - 2, 2.2, z], [FRONT, base - 0.5, z], 0.16);
  }
  seg(fine, [FRONT + 0.35, base - 0.8, -len / 2], [FRONT + 0.35, base - 0.8, len / 2], 0.3, 0.12);

  g.add(beams(tube, steel, { round: true }), mesh(merge(parts)));
  // a clipped hedge and two colours of flowers in front of the fence
  const bushes = [], beds = [[], []];
  for (let z = -len / 2 - 2; z <= len / 2 + 2; z += 1) bushes.push({ x: -1.7, z, s: random.range(0.85, 1.1), ry: random() * 6 });
  for (let z = -len / 2 - 2, i = 0; z <= len / 2 + 2; z += 0.9, i++) beds[Math.floor(i / 9) % 2].push({ x: -2.75, z, s: random.range(0.9, 1.2), ry: random() * 6 });
  g.add(instances(hedge, leafMaterial, bushes, false), ...beds.map((b, i) => instances(blooms[i], leafMaterial, b, false)));
  // thin metalwork is left out when it is too far to see
  const near = new THREE.Group();
  near.add(beams(fine, pale, { cast: false }), mesh(merge(small), undefined, false), back);
  const lod = new THREE.LOD();
  lod.addLevel(near, 0);
  lod.addLevel(new THREE.Group(), 520);
  lod.position.set(0, base, 0);
  near.position.y = -base;
  g.add(lod);
  g.position.set(spec.x, 0, spec.z);
  g.rotation.y = spec.ry;
  return g;
}

export function skyled() {
  const g = new THREE.Group();
  SKYLED.forEach((spec, i) => g.add(screen(spec, i + 1)));
  return g;
}
