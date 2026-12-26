// A small street corner seen close: a tabby cat, two birds on a pipe,
// worn concrete, an orange rail, a floor hatch, litter and white blossom.
import * as THREE from 'three';
import { v3, rng, paint, cyl, rod, box, merge, mesh, instances, canvasTexture, speckle } from './kit.js';
import { orb } from './shape3d.js';
import { shrub, leafMaterial } from './plants.js';
import { MOOD, glowAtNight } from './paint.js';

const random = rng(4242);
// light from the little wall lamp after dark: near and facing surfaces shine in their own colour (no real light, which would cost every material in the city)
const LAMP = { value: new THREE.Vector3() };
function byLamp(material, power = 1) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uNightL = MOOD.uNight; shader.uniforms.uLamp = LAMP;
    shader.vertexShader = 'varying vec3 vLampW;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLampW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = 'varying vec3 vLampW; uniform vec3 uLamp; uniform float uNightL;\n' + shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 toL = uLamp - vLampW; float dl = length(toL);
        float facing = clamp(dot(inverseTransformDirection(normal, viewMatrix), toL / dl) * 0.55 + 0.45, 0.0, 1.0);
        totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.72, 0.42) * ${power.toFixed(2)} * uNightL * facing / (0.35 + dl * dl) * (1.0 - smoothstep(1.6, 3.2, dl)); }`);
  };
  material.customProgramCacheKey = () => 'byLamp' + power;
  return material;
}
const fine = byLamp(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), 2.1);

// a smooth tube whose thickness changes: points are [x, y, z, halfWidth, halfHeight]
// colour(p, up) picks each vertex colour; up is -1 underneath and 1 on top
function tube(points, colour, seg = 20, steps = 8) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => v3(p[0], p[1], p[2])));
  const n = (points.length - 1) * steps;
  const pos = [], col = [], idx = [];
  const c = new THREE.Color();
  for (let i = 0; i <= n; i++) {
    const u = i / n, s = u * (points.length - 1);
    const k = Math.min(Math.floor(s), points.length - 2), f = s - k;
    const w = THREE.MathUtils.lerp(points[k][3], points[k + 1][3], f);
    const h = THREE.MathUtils.lerp(points[k][4] ?? points[k][3], points[k + 1][4] ?? points[k + 1][3], f);
    const centre = curve.getPoint(u), t = curve.getTangent(u);
    const side = v3(0, 1, 0).cross(t);
    if (side.lengthSq() < 0.001) side.set(1, 0, 0);
    side.normalize();
    const up = t.clone().cross(side).normalize();
    if (up.y < 0) up.negate();
    for (let j = 0; j < seg; j++) {
      const a = (j / seg) * Math.PI * 2;
      const p = centre.clone().addScaledVector(side, Math.cos(a) * w).addScaledVector(up, Math.sin(a) * h);
      pos.push(p.x, p.y, p.z);
      c.set(colour(p, Math.sin(a)));
      col.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < seg; j++) {
      const a = i * seg + j, b = i * seg + ((j + 1) % seg);
      idx.push(a, b, a + seg, b, b + seg, a + seg);
    }
  }
  for (const [ring, centre] of [[0, points[0]], [n, points[points.length - 1]]]) {
    const m = pos.length / 3;
    pos.push(centre[0], centre[1], centre[2]);
    c.set(colour(v3(centre[0], centre[1], centre[2]), 0));
    col.push(c.r, c.g, c.b);
    for (let j = 0; j < seg; j++) {
      const a = ring * seg + j, b = ring * seg + ((j + 1) % seg);
      idx.push(...(ring ? [m, a, b] : [m, b, a]));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // make sure the surface faces outwards
  const nor = g.attributes.normal, mid = Math.floor(n / 2) * seg;
  const out = v3(pos[mid * 3], pos[mid * 3 + 1], pos[mid * 3 + 2]).sub(curve.getPoint(Math.floor(n / 2) / n));
  if (out.dot(v3(nor.getX(mid), nor.getY(mid), nor.getZ(mid))) < 0) {
    for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
    g.setIndex(idx);
    g.computeVertexNormals();
  }
  return g.toNonIndexed();
}

// ---- the cat, facing +z ----
const FUR = new THREE.Color(0xa8642c), STRIPE = new THREE.Color(0x4e2b14), PALE = new THREE.Color(0xd8b48a);
const tabby = (along) => (p, up) => {
  const wave = Math.sin(p[along] * 95 + Math.sin(p.x * 60 + p.y * 40) * 1.6);
  const c = FUR.clone();
  if (up > -0.35) c.lerp(STRIPE, THREE.MathUtils.smoothstep(wave, 0.15, 0.75) * 0.9);
  c.lerp(PALE, THREE.MathUtils.smoothstep(-up, 0.45, 0.95));
  if (up > 0.9) c.lerp(STRIPE, 0.6); // dark line down the back
  return c.multiplyScalar(0.9 + random() * 0.2);
};

function makeCat() {
  const cat = new THREE.Group();
  cat.add(mesh(merge([
    tube([[0, 0.285, -0.235, 0.02], [0, 0.27, -0.19, 0.074, 0.086], [0, 0.258, -0.07, 0.07, 0.08], [0, 0.255, 0.06, 0.07, 0.086],
      [0, 0.272, 0.165, 0.074, 0.096], [0, 0.3, 0.225, 0.045, 0.058]], tabby('z')),
    tube([[0, 0.285, 0.165, 0.055], [0, 0.345, 0.235, 0.046], [0, 0.39, 0.27, 0.042]], tabby('y'), 16),
  ]), fine));

  const head = new THREE.Group();
  head.position.set(0, 0.385, 0.265);
  const ear = (s) => {
    const outer = new THREE.ConeGeometry(0.033, 0.075, 10).scale(1, 1, 0.5).rotateZ(-s * 0.28).translate(s * 0.047, 0.078, 0.002);
    const inner = new THREE.ConeGeometry(0.019, 0.05, 8).scale(1, 1, 0.3).rotateZ(-s * 0.28).translate(s * 0.046, 0.071, 0.018);
    return [paint(outer, 0x8a4e22), paint(inner, 0xc98a7a)];
  };
  head.add(mesh(merge([
    tube([[0, 0.012, -0.045, 0.02], [0, 0.018, -0.02, 0.064, 0.058], [0, 0.018, 0.025, 0.066, 0.056], [0, 0.002, 0.06, 0.04, 0.036], [0, -0.004, 0.078, 0.018, 0.016]], tabby('x')),
    orb(0.021, 0.017, 0.02, 0xe6cfae, -0.017, -0.012, 0.067, 12), orb(0.021, 0.017, 0.02, 0xe6cfae, 0.017, -0.012, 0.067, 12),
    orb(0.019, 0.013, 0.018, 0xe6cfae, 0, -0.03, 0.055, 10), orb(0.009, 0.006, 0.006, 0x8c4a44, 0, 0.001, 0.088, 8),
    ...[-1, 1].flatMap((s) => [
      ...ear(s),
      orb(0.0145, 0.012, 0.008, 0xd8a62c, s * 0.03, 0.024, 0.064, 12), orb(0.004, 0.0105, 0.004, 0x120c06, s * 0.03, 0.024, 0.0715, 8),
      orb(0.0025, 0.0025, 0.002, 0xffffff, s * 0.027, 0.028, 0.075, 6),
      ...[-0.012, 0, 0.012].map((dy) => rod(v3(s * 0.02, -0.01 + dy * 0.4, 0.083), v3(s * 0.095, -0.012 + dy * 1.8, 0.062), 0.0009, 0.0004, 0xf4efe6, 4)),
    ]),
  ]), fine));
  cat.add(head);

  const legs = [];
  for (const [x, z, front] of [[-0.047, 0.15, true], [0.047, 0.15, true], [-0.052, -0.16, false], [0.052, -0.16, false]]) {
    const leg = new THREE.Group();
    leg.position.set(x, 0.25, z);
    const shape = front
      ? [[0, 0.03, 0, 0.034, 0.045], [0, -0.07, -0.005, 0.025], [0, -0.17, 0.004, 0.018], [0, -0.228, 0.012, 0.019]]
      : [[0, 0.025, 0, 0.036, 0.062], [0, -0.075, 0.035, 0.029, 0.034], [0, -0.16, -0.038, 0.018], [0, -0.228, -0.008, 0.019]];
    leg.add(mesh(merge([tube(shape, tabby('y'), 12), orb(0.024, 0.018, 0.034, 0xe2cdb0, 0, -0.232, front ? 0.024 : 0.004, 12)]), fine));
    cat.add(leg);
    legs.push(leg);
  }

  const tail = new THREE.Group();
  tail.position.set(0, 0.3, -0.215);
  tail.add(mesh(tube([[0, 0, 0, 0.032], [0, 0.03, -0.08, 0.027], [0, 0.1, -0.15, 0.023], [0, 0.2, -0.19, 0.021], [0, 0.275, -0.185, 0.016], [0, 0.3, -0.17, 0.006]], tabby('y'), 12), fine));
  cat.add(tail);
  cat.scale.setScalar(1.35);

  // strolls to one end, stops to look around, strolls back
  const WALK = 6, REST = 3.5, FROM = -1.25, TO = 0.45;
  return {
    group: cat,
    update(t) {
      const half = WALK + REST, k = t % (half * 2), back = k >= half;
      const local = k % half, u = THREE.MathUtils.clamp(local / WALK, 0, 1);
      const going = local < WALK;
      const e = u * u * (3 - 2 * u);
      cat.position.set(back ? THREE.MathUtils.lerp(TO, FROM, e) : THREE.MathUtils.lerp(FROM, TO, e), 0.095, 0.25);
      // turn round in the last moments of each rest
      const turn = THREE.MathUtils.smoothstep(local, half - 0.9, half);
      cat.rotation.y = (back ? -1 : 1) * Math.PI / 2 + turn * Math.PI * (back ? -1 : 1);
      const step = going || turn > 0 ? Math.sin(Math.PI * (going ? u : turn)) : 0;
      const ph = t * 7;
      [1.57, 4.71, 0, 3.14].forEach((o, i) => (legs[i].rotation.x = Math.sin(ph + o) * 0.34 * step));
      head.rotation.y = going ? 0 : Math.sin((local - WALK) * 1.7) * 0.7 * (1 - turn);
      head.rotation.x = going ? Math.sin(ph * 2) * 0.03 : -0.08;
      tail.rotation.z = Math.sin(t * 1.9) * 0.22;
      tail.rotation.x = Math.sin(t * 1.1) * 0.08;
    },
  };
}

// ---- a small blue bird with an orange breast, facing +z, feet at y = 0 ----
function makeBird() {
  const bird = new THREE.Group();
  const blue = new THREE.Color(0x2f78d8), deep = 0x1d4f9e, orange = new THREE.Color(0xe08a34), white = new THREE.Color(0xf2ede2);
  const feathers = (p, up) => {
    const c = blue.clone().lerp(orange, THREE.MathUtils.smoothstep(-up + p.z * 3, 0.05, 0.4));
    if (p.z < 0.0) c.lerp(white, THREE.MathUtils.smoothstep(-up, 0.35, 0.8));
    return c.multiplyScalar(0.92 + random() * 0.16);
  };
  bird.add(mesh(merge([
    tube([[0, 0.048, -0.07, 0.008], [0, 0.052, -0.045, 0.026, 0.027], [0, 0.062, -0.005, 0.039, 0.043], [0, 0.078, 0.03, 0.036, 0.039], [0, 0.098, 0.05, 0.022]], feathers),
    paint(new THREE.BoxGeometry(0.028, 0.006, 0.085).rotateX(0.18).translate(0, 0.044, -0.105), deep),
    ...[-1, 1].flatMap((s) => [
      paint(new THREE.SphereGeometry(1, 14, 8).scale(0.011, 0.026, 0.056).rotateX(0.2).translate(s * 0.035, 0.068, -0.018), blue),
      paint(new THREE.SphereGeometry(1, 10, 6).scale(0.007, 0.012, 0.042).rotateX(0.24).translate(s * 0.036, 0.058, -0.05), deep),
      rod(v3(s * 0.015, 0.032, 0.0), v3(s * 0.017, 0.004, 0.006), 0.0035, 0.003, 0x2a2320, 5),
      rod(v3(s * 0.017, 0.004, -0.012), v3(s * 0.017, 0.004, 0.028), 0.0028, 0.0022, 0x2a2320, 5),
    ]),
  ]), fine));
  const head = new THREE.Group();
  head.position.set(0, 0.098, 0.048);
  head.add(mesh(merge([
    tube([[0, 0, -0.026, 0.012], [0, 0.008, -0.006, 0.029], [0, 0.008, 0.014, 0.026], [0, 0.003, 0.03, 0.011]], (p, up) => (up < -0.25 ? orange : blue)),
    paint(new THREE.ConeGeometry(0.0085, 0.03, 8).rotateX(Math.PI / 2).translate(0, 0.002, 0.044), 0x2b2b30),
    ...[-1, 1].flatMap((s) => [orb(0.0058, 0.0058, 0.0045, 0x0c0b0a, s * 0.0235, 0.012, 0.014, 8), orb(0.0016, 0.0016, 0.0016, 0xffffff, s * 0.027, 0.014, 0.017, 5)]),
  ]), fine));
  bird.add(head);
  bird.scale.setScalar(1.7);
  return { group: bird, head };
}

// ---- surfaces ----
function stains(ctx, w, h, count, colour, size) {
  for (let i = 0; i < count; i++) {
    const x = random() * w, y = random() * h, r = random.range(size * 0.3, size);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${colour},${random.range(0.08, 0.3)})`);
    g.addColorStop(1, `rgba(${colour},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
}
function cracks(ctx, w, h, count) {
  ctx.strokeStyle = 'rgba(70,58,46,0.5)';
  for (let i = 0; i < count; i++) {
    let x = random() * w, y = random() * h, a = random() * 6.3;
    ctx.lineWidth = random.range(0.6, 1.8);
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let k = 0; k < 14; k++) {
      a += random.range(-0.6, 0.6);
      x += Math.cos(a) * 9;
      y += Math.sin(a) * 9;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

function pavement() {
  const map = canvasTexture(1024, 840, (ctx, w, h) => {
    ctx.fillStyle = '#c2b6a4';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 210) {
      for (let x = (y / 210) % 2 ? -150 : 0; x < w; x += 330) {
        ctx.fillStyle = `rgba(${random.pick(['255,246,228', '120,106,88', '170,150,125'])},0.14)`;
        ctx.fillRect(x, y, 330, 210);
        ctx.strokeStyle = 'rgba(84,72,58,0.55)';
        ctx.lineWidth = 4;
        ctx.strokeRect(x, y, 330, 210);
      }
    }
    speckle(ctx, 0, 0, w, h, 16000, ['#a3978544', '#e4dac855', '#6f655644'], 4, random);
    stains(ctx, w, h, 90, '92,74,52', 90);
    stains(ctx, w, h, 22, '150,88,40', 55);
    stains(ctx, w, h, 40, '245,236,218', 70);
    cracks(ctx, w, h, 22);
    // fade the edges into the plaza
    ctx.globalCompositeOperation = 'destination-in';
    ctx.translate(w / 2, h / 2);
    ctx.scale(1, h / w);
    const g = ctx.createRadialGradient(0, 0, w * 0.33, 0, 0, w * 0.5);
    g.addColorStop(0, '#000');
    g.addColorStop(1, '#0000');
    ctx.fillStyle = g;
    ctx.fillRect(-w / 2, -w / 2, w, w);
  }, { repeat: false });
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(7, 5.8).rotateX(-Math.PI / 2),
    byLamp(new THREE.MeshStandardMaterial({ map, roughness: 0.92, transparent: true, depthWrite: false }), 0.9),
  );
  plane.position.y = 0.088;
  plane.receiveShadow = true;
  return plane;
}

const LAMP_AT = v3(0.2, 0.86, 0.36);   // on the wall's front, over the cat's walk
function wallAndPipe() {
  const group = new THREE.Group();
  const map = canvasTexture(512, 640, (ctx, w, h) => {
    ctx.fillStyle = '#a89d8c';
    ctx.fillRect(0, 0, w, h);
    speckle(ctx, 0, 0, w, h, 9000, ['#7d736466', '#d3c9b766', '#55503f44'], 5, random);
    stains(ctx, w, h, 60, '62,52,38', 80);
    stains(ctx, w, h, 14, '66,96,48', 70);
    for (let i = 0; i < 26; i++) { // rain streaks
      const x = random() * w, len = random.range(60, 420);
      const g = ctx.createLinearGradient(0, 0, 0, len);
      g.addColorStop(0, 'rgba(50,42,32,0.45)');
      g.addColorStop(1, 'rgba(50,42,32,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, random.range(3, 16), len);
    }
    cracks(ctx, w, h, 8);
  });
  const concrete = byLamp(new THREE.MeshStandardMaterial({ map, roughness: 0.95 }), 0.5);
  const wall = mesh(new THREE.BoxGeometry(1.25, 1.08, 0.28), concrete);
  wall.position.set(0, 0.62, 0);
  const cap = mesh(new THREE.BoxGeometry(1.35, 0.09, 0.36), concrete);
  cap.position.set(0, 1.2, 0);
  group.add(wall, cap);

  const steel = new THREE.MeshStandardMaterial({ color: 0xaab0b6, roughness: 0.32, metalness: 0.65 });
  const path = new THREE.CurvePath();
  const line = (a, b) => path.add(new THREE.LineCurve3(a, b));
  line(v3(0.82, 1.43, 0.14), v3(-0.5, 1.43, 0.14));
  path.add(new THREE.QuadraticBezierCurve3(v3(-0.5, 1.43, 0.14), v3(-0.68, 1.43, 0.14), v3(-0.68, 1.25, 0.18)));
  line(v3(-0.68, 1.25, 0.18), v3(-0.68, 0.08, 0.2));
  group.add(mesh(new THREE.TubeGeometry(path, 90, 0.045, 14), steel));
  const fittings = [
    ...[0.8, 0.3, -0.48].map((x) => new THREE.CylinderGeometry(0.058, 0.058, 0.05, 16).rotateZ(Math.PI / 2).translate(x, 1.43, 0.14)),
    ...[1.2, 0.5].map((y) => new THREE.CylinderGeometry(0.058, 0.058, 0.05, 16).translate(-0.68, y, 0.19)),
    ...[0.3, -0.2].map((x) => new THREE.CylinderGeometry(0.014, 0.014, 0.19, 8).translate(x, 1.33, 0.14)),
  ];
  for (const g of fittings) group.add(mesh(g, steel));
  // a caged bulkhead lamp on the wall (from photos of real ones): a deep cast frame with rounded ends, side lugs, ribbed glass, one long bar
  // and two cross bars bent over it, and its conduit up to the cap
  const L = LAMP_AT, iron = 0x3a3f40, Z = 0.14, R = 0.062, H = 0.05;   // R: half the width, H: half the straight part
  const outline = (r, n = 14) => [...Array(n + 1).keys()].flatMap((i) => { const a = (i / n) * Math.PI; return [[Math.cos(a) * r, H + Math.sin(a) * r, i]]; })
    .concat([...Array(n + 1).keys()].map((i) => { const a = Math.PI + (i / n) * Math.PI; return [Math.cos(a) * r, -H + Math.sin(a) * r, i]; }));
  const plate = (r) => new THREE.Shape(outline(r).map(([x, y]) => new THREE.Vector2(x, y)));
  const frame = plate(R + 0.024); frame.holes.push(new THREE.Path(outline(R).reverse().map(([x, y]) => new THREE.Vector2(x, y))));
  const cast = (shape, depth, z) => paint(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 3, curveSegments: 4 }).translate(L.x, L.y, z), iron);
  const bar = (points) => paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(([x, y, z]) => v3(L.x + x, L.y + y, z))), 24, 0.0052, 7), iron);
  const arc = [...Array(11).keys()].map((i) => (i / 10) * Math.PI), zf = Z + 0.05;
  const guard = merge([
    cast(plate(R + 0.028), 0.012, Z), cast(frame, 0.036, Z + 0.014),
    bar(arc.map((a) => [0, Math.cos(a) * (H + R + 0.012), zf + Math.sin(a) ** 0.6 * 0.052])),
    ...[-1, 1].map((s) => bar(arc.map((a) => [Math.cos(a) * (R + 0.012), s * H * 0.8, zf + Math.sin(a) ** 0.6 * 0.052]))),
    ...[-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [box(0.026, 0.024, 0.03, iron, L.x + x * (R + 0.04), L.y + y * H * 0.8, Z + 0.03),
      paint(new THREE.CylinderGeometry(0.008, 0.008, 0.01, 6).rotateX(Math.PI / 2).translate(L.x + x * (R + 0.042), L.y + y * H * 0.8, Z + 0.049), 0xa3a9ab)])),
    rod(v3(L.x, L.y + H + R + 0.02, Z + 0.016), v3(L.x, 1.16, Z + 0.016), 0.011, 0.011, 0x7c8286, 10),
  ]);
  group.add(mesh(guard, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.35 }), false));
  const glass = new THREE.CapsuleGeometry(R - 0.002, H * 2, 12, 28, 40), gp = glass.attributes.position;
  for (let i = 0; i < gp.count; i++) { const k = 1 + 0.022 * Math.sin(gp.getY(i) * 520); gp.setX(i, gp.getX(i) * k); gp.setZ(i, gp.getZ(i) * k * 0.78); }   // the ribs
  glass.computeVertexNormals(); glass.translate(L.x, L.y, Z + 0.044);
  group.add(mesh(glass, glowAtNight(new THREE.MeshStandardMaterial({ color: 0xe9e4d6, roughness: 0.28 }), 0xffc070, 1.5), false));
  return group;
}

function hatch() {
  const parts = [box(1.45, 0.016, 0.92, 0x3d4750, 0, 0, 0)];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) parts.push(box(0.3, 0.012, 0.37, 0x56626e, -0.525 + i * 0.35, 0.012, -0.21 + j * 0.42));
  parts.push(box(0.55, 0.008, 0.035, 0xe8e4da, -0.3, 0.017, 0.485));
  const m = mesh(merge(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.45 }), false);
  m.position.set(-1.25, 0.1, -0.85);
  m.rotation.y = 0.18;
  return m;
}

function litter() {
  const group = new THREE.Group();
  const poster = (title, price, ink) => canvasTexture(256, 340, (ctx, w, h) => {
    ctx.fillStyle = '#f1ece0';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = ink;
    ctx.fillRect(18, 90, w - 36, 130);
    ctx.textAlign = 'center';
    ctx.font = '800 44px system-ui';
    ctx.fillText(title, w / 2, 62);
    ctx.fillStyle = '#fff';
    ctx.font = '800 62px system-ui';
    ctx.fillText(price, w / 2, 178);
    ctx.fillStyle = '#555';
    for (let y = 245; y < 320; y += 18) ctx.fillRect(28, y, random.range(120, 200), 6);
    stains(ctx, w, h, 14, '110,90,60', 70);
  }, { repeat: false });
  for (const [x, z, ry, map] of [[-0.9, 1.25, 0.5, poster('CÀ PHÊ', '20K', '#2f63b8')], [1.55, 1.2, -0.8, poster('PHÒNG TRỌ', 'THUÊ', '#c4453a')]]) {
    const g = new THREE.PlaneGeometry(0.3, 0.4, 6, 6);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, random() * 0.012); // crumpled
    g.computeVertexNormals();
    const sheet = mesh(g.rotateX(-Math.PI / 2).rotateY(ry), new THREE.MeshStandardMaterial({ map, roughness: 0.9 }), false);
    sheet.position.set(x, 0.095, z);
    group.add(sheet);
  }
  const leaf = new THREE.CircleGeometry(0.04, 6).scale(1, 0.55, 1).rotateX(-Math.PI / 2);
  const fallen = Array.from({ length: 90 }, () => ({
    x: random.range(-2.4, 2.4), y: 0.097 + random() * 0.006, z: random() < 0.6 ? random.range(-1.5, -0.4) : random.range(-0.4, 1.8),
    ry: random() * 6.3, s: random.range(0.5, 1.1), color: random.pick([0xc9a23a, 0x9a6a2c, 0x7f9a35, 0xd9c070]),
  }));
  group.add(instances(leaf, new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide }), fallen, false));
  // a black cable and a few bottle caps by the wall
  const cable = new THREE.CatmullRomCurve3([v3(-2.3, 0.11, -1.7), v3(-1.1, 0.11, -1.45), v3(-0.2, 0.11, -1.75), v3(0.6, 0.11, -1.2), v3(1.5, 0.11, -1.35)]);
  group.add(mesh(new THREE.TubeGeometry(cable, 60, 0.018, 8), new THREE.MeshStandardMaterial({ color: 0x1c1c1e, roughness: 0.55 })));
  group.add(mesh(merge([[0.9, 1.45], [-0.3, 1.6], [1.9, -0.2]].map(([x, z]) => cyl(0.025, 0.025, 0.012, 0xc23a30, x, 0.1, z, 12))), fine, false));
  return group;
}

function blossom() {
  const group = new THREE.Group();
  const leaves = [[1.1, 0.6, -1.3, 1.05], [0.5, 0.85, -1.45, 0.8], [1.9, 0.05, -0.8, 0.95], [1.55, 1.05, -1.25, 0.7]];
  group.add(instances(shrub(11), leafMaterial, leaves.map(([x, y, z, s]) => ({ x, y, z, s, ry: random() * 6 }))));
  const petal = merge([0, 1, 2, 3, 4].map((i) => orb(0.016, 0.006, 0.027, 0xffffff, Math.sin(i * 1.257) * 0.022, 0, Math.cos(i * 1.257) * 0.022, 6).rotateY(0)));
  const heads = [[0.5, 1.95, -1.05], [1.15, 1.75, -0.85], [1.75, 1.7, -0.9], [1.4, 2.1, -1.1], [0.2, 1.6, -1.2], [2.1, 0.9, -0.55]];
  const blooms = heads.flatMap(([x, y, z]) => Array.from({ length: 26 }, () => ({
    x: x + random.range(-0.13, 0.13), y: y + random.range(-0.08, 0.1), z: z + random.range(-0.1, 0.12),
    ry: random() * 6.3, s: random.range(0.7, 1.15), color: random.pick([0xffffff, 0xfdf3e4, 0xf7e9ee]),
  })));
  group.add(instances(petal, new THREE.MeshStandardMaterial({ roughness: 0.7, emissive: 0x333028 }), blooms));
  return group;
}

export function buildDetails() {
  const group = new THREE.Group();
  group.position.set(143.6, 0, 209.4);
  group.rotation.y = 0.82; // local +z faces the Details camera
  group.userData.noMirror = true;

  const wall = wallAndPipe();
  wall.position.set(0.9, 0, -0.5);
  const birds = [[-0.12, 0.12], [0.2, -0.15]].map(([x, lean]) => {
    const b = makeBird();
    b.group.position.set(x, 1.47, 0.14);
    b.group.rotation.y = Math.PI / 2 + lean;
    wall.add(b.group);
    return b;
  });
  const cat = makeCat();
  group.add(pavement(), hatch(), litter(), wall, blossom(), cat.group);
  group.updateMatrixWorld(true);
  LAMP.value.copy(LAMP_AT).applyMatrix4(wall.matrixWorld);

  return {
    group,
    update(t) {
      cat.update(t);
      birds.forEach((b, i) => {
        // little quick head turns and hops, as birds do
        const k = Math.floor(t * 1.4 + i * 3.7);
        const look = Math.sin(k * 12.9898 + i) * 0.8;
        b.head.rotation.y += (look - b.head.rotation.y) * 0.25;
        b.head.rotation.z = Math.sin(k * 4.1) * 0.18;
        b.group.position.y = 1.47 + Math.max(0, Math.sin(t * 9) * (Math.sin(t * 0.7 + i * 2) > 0.96 ? 0.04 : 0));
      });
    },
  };
}
