// Carved pieces of Đình Thần An Khánh, shaped from the Google Maps photos:
// the stone screen wall, lotus bases under the columns, the wide pine pots and
// the incense burner. The screen's real face is a mosaic animal; here it
// carries a longevity medallion over the same blue waves.
// out.smooth = glazed and dressed stone, out.gold = gilding, out.parts = old stone.
import * as THREE from 'three';
import { v3, box, cyl, rod, paint, merge, canvasTexture } from './kit.js';
import { orb } from './shape3d.js';

const PALE = 0xc9c6bc, GREY = 0x8f918c, SHADE = 0x6d706c, GOLD = 0xe0a93c, DEEP_GOLD = 0xa8781f, BRONZE = 0x8f6d38;

const lathe = (pts, color, x, y, z, seg = 28) => paint(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), seg).translate(x, y, z), color);
const ring = (r, t, color, x, y, z, seg = 36) => paint(new THREE.TorusGeometry(r, t, 8, seg).rotateX(Math.PI / 2).translate(x, y, z), color);
const tube = (pts, r, color, rows = 40) => paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), rows, r, 8), color);

// a ring of lotus petals, their tips turned out
function petals(list, n, color, x, y, z, radius, w, h, lean) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const g = new THREE.SphereGeometry(1, 8, 6).scale(w, h, w * 0.4);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) if (p.getY(k) > 0) p.setX(k, p.getX(k) * (1 - (p.getY(k) / h) ** 2 * 0.85)); // pointed tip
    g.computeVertexNormals();
    g.rotateX(lean).translate(0, 0, radius).rotateY(a).translate(x, y, z);
    list.push(paint(g, color));
  }
}

// lotus-flower stone under a column, and the gilded band round its foot
export function columnFoot(out, x, y, z, r) {
  out.smooth.push(box(r * 3.5, 0.12, r * 3.5, GREY, x, y + 0.06, z));
  out.smooth.push(lathe([[r * 1.62, 0.12], [r * 1.78, 0.19], [r * 1.66, 0.28], [r * 1.25, 0.38], [r * 1.18, 0.44], [r * 1.3, 0.46], [r * 1.28, 0.5], [r, 0.52]], PALE, x, y, z));
  petals(out.smooth, 12, PALE, x, y + 0.27, z, r * 1.55, r * 0.34, 0.14, 0.42);
  out.gold.push(ring(r * 1.01, 0.018, GOLD, x, y + 0.62, z, 20), ring(r * 0.99, 0.018, GOLD, x, y + 0.92, z, 20));
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    out.gold.push(paint(new THREE.OctahedronGeometry(1).scale(r * 0.2, 0.11, 0.015).translate(0, 0, r * 0.99).rotateY(a).translate(x, y + 0.77, z), DEEP_GOLD));
  }
}

// wide carved bowl for the cloud pines
export function pinePot(out, x, y, z, s) {
  const at = (pts, color) => lathe(pts.map(([r, h]) => [r * s, h * s]), color, x, y, z, 32);
  out.smooth.push(at([[0, 0], [0.7, 0], [0.72, 0.08], [0.56, 0.12], [0.52, 0.22], [0.62, 0.26]], GREY));
  out.smooth.push(at([[0.3, 0.24], [0.68, 0.32], [0.98, 0.55], [1.08, 0.78], [1.03, 0.9], [1.12, 0.94], [1.13, 1.0], [1.0, 1.02], [0.96, 0.96]], PALE));
  out.smooth.push(at([[0.96, 0.96], [0.5, 1.0], [0, 1.02]], 0x4a3a2a)); // soil
  for (const [r, h] of [[1.045, 0.86], [0.75, 0.37]]) out.smooth.push(ring(r * s, 0.025 * s, SHADE, x, y + h * s, z));
  petals(out.smooth, 22, PALE, x, y + 0.45 * s, z, 0.8 * s, 0.09 * s, 0.13 * s, 0.75);
  // gilded medallions to the four sides
  for (let i = 0; i < 4; i++) {
    const turn = (g) => g.translate(0, 0, 1.06 * s).rotateY(i * Math.PI / 2 - Math.PI / 2).translate(x, y + 0.7 * s, z);
    out.gold.push(paint(turn(new THREE.TorusGeometry(0.15 * s, 0.025 * s, 8, 24)), GOLD), paint(turn(new THREE.SphereGeometry(1, 12, 8).scale(0.09 * s, 0.09 * s, 0.03 * s)), DEEP_GOLD));
    for (const side of [-1, 1]) out.gold.push(paint(turn(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(side * 0.18 * s, 0, 0), v3(side * 0.3 * s, 0.07 * s, -0.02 * s), v3(side * 0.4 * s, 0, -0.04 * s), v3(side * 0.33 * s, -0.04 * s, -0.025 * s)]), 18, 0.016 * s, 6)), GOLD));
  }
}

// bronze three-legged burner on a stone pedestal
export function censer(out, x, y, z, random) {
  out.parts.push(box(1.7, 0.18, 1.7, GREY, x, y + 0.09, z));
  out.smooth.push(box(1.25, 0.34, 1.25, PALE, x, y + 0.35, z), box(1.4, 0.08, 1.4, GREY, x, y + 0.56, z));
  const base = y + 0.6;
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + Math.PI, c = Math.cos(a), s = Math.sin(a);
    const p = (r, h) => v3(x + c * r, base + h, z + s * r);
    out.gold.push(tube([p(0.42, 0.48), p(0.58, 0.32), p(0.5, 0.16), p(0.55, 0.04)], 0.085, BRONZE, 16), orb(0.12, 0.07, 0.12, BRONZE, x + c * 0.57, base + 0.05, z + s * 0.57, 10), orb(0.13, 0.12, 0.13, DEEP_GOLD, x + c * 0.5, base + 0.45, z + s * 0.5, 10));
  }
  out.gold.push(lathe([[0, 0.3], [0.4, 0.34], [0.66, 0.5], [0.74, 0.68], [0.66, 0.86], [0.54, 0.94], [0.56, 1.04], [0.72, 1.12], [0.74, 1.18], [0.62, 1.18], [0.58, 1.1]], BRONZE, x, base, z, 36));
  out.gold.push(ring(0.735, 0.022, DEEP_GOLD, x, base + 0.64, z), ring(0.67, 0.022, DEEP_GOLD, x, base + 0.84, z));
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    out.gold.push(orb(0.032, 0.032, 0.032, GOLD, x + Math.cos(a) * 0.735, base + 0.74, z + Math.sin(a) * 0.735, 7));
  }
  for (const s of [-1, 1]) { // upright ear handles
    out.gold.push(tube([v3(x, base + 1.02, z + s * 0.55), v3(x, base + 1.12, z + s * 0.86), v3(x, base + 1.4, z + s * 0.88), v3(x, base + 1.46, z + s * 0.68), v3(x, base + 1.18, z + s * 0.66)], 0.05, BRONZE, 28));
  }
  out.smooth.push(lathe([[0.6, 1.1], [0.3, 1.13], [0, 1.15]], 0xb9b2a6, x, base, z)); // ash
  for (let i = 0; i < 17; i++) {
    const a = v3(x + (random() - 0.5) * 0.5, base + 1.12, z + (random() - 0.5) * 0.5);
    const b = a.clone().add(v3((random() - 0.5) * 0.18, 0.5 + random() * 0.18, (random() - 0.5) * 0.18));
    out.smooth.push(rod(a, b, 0.009, 0.009, 0xb2301f, 4), rod(b, b.clone().add(v3(0, 0.07, 0)), 0.011, 0.006, 0xd9d3c8, 4));
    out.lamps.push(orb(0.016, 0.016, 0.016, 0xff6a2a, b.x, b.y, b.z, 6));
  }
}

// the screen wall before the gate; its face looks along -x, its width runs along z
export function screenWall(out, x, y) {
  out.parts.push(box(2.0, 0.26, 6.6, GREY, x, y + 0.13, 0), box(1.5, 0.22, 6.0, PALE, x, y + 0.37, 0));
  out.smooth.push(box(1.05, 0.36, 5.5, GREY, x, y + 0.66, 0), box(1.3, 0.1, 5.75, PALE, x, y + 0.89, 0));
  for (const s of [-1, 1]) {
    for (let i = -2; i <= 2; i++) { // raised panels along the base
      out.smooth.push(box(0.04, 0.2, 0.86, PALE, x + s * 0.53, y + 0.66, i * 1.05));
      out.smooth.push(paint(new THREE.TorusGeometry(0.07, 0.016, 6, 16).rotateY(Math.PI / 2).translate(x + s * 0.555, y + 0.66, i * 1.05), SHADE));
    }
  }
  const top = y + 0.94;
  const outline = (grow) => {
    const w = 2.0 + grow, h = 2.35 + grow;
    return [[-w, -Math.min(0, grow)], [w, -Math.min(0, grow)], [w, h], [w - 0.28, h + 0.02], [w - 0.34, h + 0.24], [w - 0.9, h + 0.34], [0, h + 0.62], [-w + 0.9, h + 0.34], [-w + 0.34, h + 0.24], [-w + 0.28, h + 0.02], [-w, h]];
  };
  const shape = (pts) => new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)));
  const across = (g, dx = 0) => g.rotateY(-Math.PI / 2).translate(x + dx, top, 0);
  const frame = shape(outline(0));
  frame.holes.push(shape(outline(-0.3)));
  out.smooth.push(paint(across(new THREE.ExtrudeGeometry(frame, { depth: 0.46, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }), 0.23), GREY));
  out.smooth.push(paint(across(new THREE.ExtrudeGeometry(shape(outline(-0.3)), { depth: 0.24, bevelEnabled: false }), 0.12), 0xdfe6e4));

  const glyph = canvasTexture(256, 256, (c) => {
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '700 196px "Songti SC", "STSong", serif';
    c.lineWidth = 9;
    c.strokeStyle = '#8a5a10';
    c.strokeText('壽', 128, 138);
    c.fillStyle = '#f6cd62';
    c.fillText('壽', 128, 138);
  }, { repeat: false });
  const glyphMat = new THREE.MeshStandardMaterial({ map: glyph, transparent: true, alphaTest: 0.35, roughness: 0.3, metalness: 0.3, emissive: 0xffffff, emissiveMap: glyph, emissiveIntensity: 0.12 });

  for (const s of [-1, 1]) { // the same carving on both faces
    const face = x + s * 0.13;
    const p = (z, h, d = 0) => v3(face + s * d, top + h, z);
    const flat = (g, z, h, d) => g.rotateY(Math.PI / 2).translate(face + s * d, top + h, z);
    // rolling waves
    [[0x1b4f86, 0.42, 0.09], [0x2f78ad, 0.62, 0.06], [0x74adc9, 0.8, 0.03]].forEach(([color, h, d], row) => {
      for (let i = -3; i <= 3; i++) {
        const z = i * 0.46 + (row % 2) * 0.23;
        if (Math.abs(z) > 1.45) continue;
        for (const r of [0.25, 0.17, 0.09]) out.smooth.push(paint(flat(new THREE.TorusGeometry(r, 0.028, 6, 18, Math.PI), z, h, d), r === 0.17 ? 0xe9f2f2 : color));
      }
    });
    out.smooth.push(box(0.1, 0.14, 3.4, 0x153d6b, face + s * 0.05, top + 0.37, 0));
    // the medallion
    const mid = 1.65;
    out.smooth.push(paint(new THREE.CylinderGeometry(0.66, 0.66, 0.05, 48).rotateZ(Math.PI / 2).translate(face + s * 0.025, top + mid, 0), 0x9e2418));
    out.gold.push(paint(flat(new THREE.TorusGeometry(0.68, 0.05, 10, 56), 0, mid, 0.07), GOLD), paint(flat(new THREE.TorusGeometry(0.56, 0.018, 8, 48), 0, mid, 0.075), DEEP_GOLD));
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      out.gold.push(orb(0.05, 0.07, 0.07, i % 2 ? GOLD : DEEP_GOLD, face + s * 0.06, top + mid + Math.sin(a) * 0.8, Math.cos(a) * 0.8, 8));
    }
    const text = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 0.94), glyphMat);
    text.position.set(face + s * 0.085, top + mid, 0);
    text.rotation.y = (s * Math.PI) / 2;
    out.group.add(text);
    // curling clouds in the corners
    for (const cz of [-1, 1]) {
      for (const [dz, h, size] of [[1.24, 2.1, 0.25], [1.3, 1.3, 0.2]]) {
        const pts = Array.from({ length: 22 }, (_, i) => {
          const t = i / 21, a = t * Math.PI * 3.1, r = size * (1 - t * 0.75);
          return p(cz * (dz + Math.cos(a) * r), h + Math.sin(a) * r * 0.8, 0.04);
        });
        out.smooth.push(tube(pts, 0.035, 0x3f7f9c, 60));
        out.smooth.push(tube([pts[11], p(cz * (dz - size * 1.7), h - 0.12, 0.04), p(cz * (dz - size * 2.2), h - 0.02, 0.04)], 0.024, 0x6fa6bd, 14));
      }
    }
    // border line inside the frame
    const inner = outline(-0.36);
    for (let i = 0; i < inner.length; i++) {
      const [a, b] = inner[i], [c2, d2] = inner[(i + 1) % inner.length];
      out.gold.push(rod(p(a, b, 0.02), p(c2, d2, 0.02), 0.022, 0.022, DEEP_GOLD, 6));
    }
  }
  // end posts with stepped caps and lotus buds
  for (const z of [-2.55, 2.55]) {
    out.smooth.push(box(0.72, 0.16, 0.72, GREY, x, top + 0.08, z), box(0.5, 1.45, 0.5, PALE, x, top + 0.88, z));
    out.smooth.push(box(0.64, 0.1, 0.64, GREY, x, top + 1.65, z), box(0.56, 0.14, 0.56, PALE, x, top + 1.77, z));
    for (const s of [-1, 1]) out.smooth.push(box(0.02, 1.05, 0.28, GREY, x + s * 0.255, top + 0.9, z));
    petals(out.smooth, 10, PALE, x, top + 1.94, z, 0.15, 0.08, 0.13, 0.5);
    out.smooth.push(lathe([[0.16, 1.84], [0.2, 1.98], [0.16, 2.12], [0.06, 2.22], [0, 2.3]], PALE, x, top, z, 18));
  }
  // offerings in front: a small burner and a blue-and-white vase of chrysanthemums
  const front = x - 0.46;
  out.gold.push(lathe([[0, 0], [0.12, 0.01], [0.2, 0.12], [0.17, 0.2], [0.2, 0.24]], BRONZE, front, top, 0, 20));
  for (let i = -2; i <= 2; i++) out.smooth.push(rod(v3(front, top + 0.2, i * 0.03), v3(front, top + 0.55, i * 0.07), 0.006, 0.006, 0xb2301f, 4));
  out.smooth.push(lathe([[0, 0], [0.12, 0], [0.19, 0.16], [0.17, 0.28], [0.07, 0.4], [0.07, 0.46], [0.11, 0.5]], 0xf1f3f2, front, top, 0.75, 22));
  out.smooth.push(ring(0.19, 0.018, 0x2457a0, front, top + 0.17, 0.75), ring(0.08, 0.014, 0x2457a0, front, top + 0.4, 0.75));
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, r = i ? 0.07 + (i % 3) * 0.05 : 0, head = v3(front + Math.cos(a) * r, top + 0.88 - r * 0.8, 0.75 + Math.sin(a) * r);
    out.smooth.push(rod(v3(front, top + 0.45, 0.75), head, 0.007, 0.007, 0x3f7a34, 4));
    petals(out.smooth, 11, 0xffd023, head.x, head.y, head.z, 0.045, 0.014, 0.045, 1.25);
    out.smooth.push(orb(0.028, 0.022, 0.028, 0xe89a12, head.x, head.y + 0.012, head.z, 8));
  }
}

// carved roundel on a door leaf, facing -x
export function roundel(out, x, y, z) {
  const turn = (g) => g.rotateY(-Math.PI / 2).translate(x, y, z);
  out.gold.push(paint(turn(new THREE.TorusGeometry(0.17, 0.022, 8, 28)), GOLD), paint(turn(new THREE.TorusGeometry(0.09, 0.012, 6, 20)), DEEP_GOLD));
  out.gold.push(orb(0.04, 0.05, 0.05, GOLD, x - 0.01, y, z, 10));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    out.gold.push(paint(turn(new THREE.SphereGeometry(1, 8, 6).scale(0.022, 0.05, 0.014).translate(0, 0.127, 0).rotateZ(a)), DEEP_GOLD));
  }
}

// woven bamboo blinds hung under the eaves, rolled up at the foot
export function blinds(out, x, y, z, width, drop) {
  const map = canvasTexture(256, 256, (c) => {
    c.fillStyle = '#8a4a24';
    c.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 64; row++) {
      c.fillStyle = ['#b06a34', '#9c5a2c', '#c07c42', '#8f5028'][(row * 7) % 4];
      c.fillRect(0, row * 4, 256, 3);
    }
    c.fillStyle = '#4f2812';
    for (let col = 6; col < 256; col += 40) c.fillRect(col, 0, 3, 256);
  }, { repeat: false });
  const mat = new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2, roughness: 0.65, side: THREE.DoubleSide });
  const panels = Math.max(2, Math.round(width / 2.1)), w = width / panels;
  for (let i = 0; i < panels; i++) {
    const cz = z - width / 2 + w * (i + 0.5), h = drop * [1, 0.82, 0.93][i % 3];
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.1, h), mat);
    m.position.set(x, y - h / 2, cz);
    m.rotation.y = -Math.PI / 2;
    m.castShadow = true;
    out.group.add(m);
    out.smooth.push(paint(new THREE.CylinderGeometry(0.07, 0.07, w - 0.08, 10).rotateX(Math.PI / 2).translate(x, y - h, cz), 0x9c5a2c));
    out.smooth.push(box(0.06, 0.07, w - 0.06, 0x4f2812, x, y, cz));
    for (const s of [-0.3, 0.3]) out.smooth.push(rod(v3(x - 0.09, y, cz + s * w), v3(x - 0.09, y - h - 0.08, cz + s * w), 0.012, 0.012, 0x3a1d0c, 4));
  }
}

// one clump of red ginger: leafy canes, each topped with a red torch of bracts
export function redGinger(random) {
  const parts = [];
  const leaf = (base, yaw, lift, len, color) => {
    const g = new THREE.PlaneGeometry(len * 0.3, len, 2, 6);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const t = p.getY(k) / len + 0.5, x = p.getX(k);
      p.setXYZ(k, x * Math.sin(Math.PI * Math.min(0.96, t * 0.9 + 0.07)), t * len, -t * t * len * 0.35 + Math.abs(x) * 0.35);
    }
    g.computeVertexNormals();
    g.rotateX(lift).rotateY(yaw).translate(base.x, base.y, base.z);
    parts.push(paint(g, color));
  };
  for (let k = 0; k < 7; k++) {
    const a = k * 2.4, r = k ? 0.1 + (k % 3) * 0.09 : 0, h = 0.55 + random() * 0.4;
    const foot = v3(Math.cos(a) * r * 0.5, 0, Math.sin(a) * r * 0.5), head = v3(Math.cos(a) * r, h, Math.sin(a) * r);
    parts.push(rod(foot, head, 0.014, 0.01, 0x3f7a34, 5));
    for (let i = 0; i < 4; i++) leaf(foot.clone().lerp(head, 0.15 + i * 0.2), a + i * 2.2, 0.75, 0.34, i % 2 ? 0x2f7a30 : 0x469238);
    for (let i = 0; i < 9; i++) leaf(head.clone().add(v3(0, i * 0.018, 0)), i * 2.4, 0.5 - i * 0.04, 0.13 - i * 0.007, i % 3 ? 0xd8231c : 0xef4a2a);
  }
  return merge(parts);
}
