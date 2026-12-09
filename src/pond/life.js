import * as THREE from 'three';
import { material, color, rand, shoreZ, addRipple, shared } from './common.js';

const FLOOR = -1.58;

export function koiGeometry(base, patch, patchAmount, offset) {
  const pos = [];
  const col = [];
  const fin = [];
  const idx = [];
  const cBase = new THREE.Color(base);
  const cPatch = new THREE.Color(patch);
  const cFin = cBase.clone().lerp(new THREE.Color(0xffffff), 0.45);
  const push = (x, y, z, c, isFin) => {
    pos.push(x, y, z);
    col.push(c.r, c.g, c.b);
    fin.push(isFin);
    return pos.length / 3 - 1;
  };
  const rings = 34;
  const around = 18;
  for (let i = 0; i <= rings; i++) {
    const u = i / rings; // 0 tail, 1 nose
    const s = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.9) * 0.96 + 0.02), 0.75);
    const rz = 0.012 + 0.125 * s * (0.35 + 0.65 * Math.min(1, u * 1.7));
    const ry = rz * 0.85;
    for (let j = 0; j <= around; j++) {
      const a = (j / around) * Math.PI * 2;
      const x = u - 0.5;
      const spot = Math.sin(x * 13 + offset) + Math.sin(x * 7.3 - Math.cos(a) * 3 + offset * 2.1) + Math.sin(Math.cos(a) * 4 + x * 5 + offset * 3.7);
      const onTop = Math.sin(a) > -0.15;
      const eye = u > 0.86 && u < 0.92 && Math.abs(Math.sin(a) - 0.45) < 0.22;
      const c = eye ? new THREE.Color(0x101418) : onTop && spot > 1.5 - patchAmount * 2 ? cPatch : cBase;
      push(x, Math.sin(a) * ry, Math.cos(a) * rz, c, 0);
    }
  }
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < around; j++) {
      const a = i * (around + 1) + j;
      const b = a + around + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const sheet = (points, c) => {
    const ids = points.map((p) => push(p[0], p[1], p[2], c, 1));
    for (let i = 1; i < ids.length - 1; i++) idx.push(ids[0], ids[i], ids[i + 1]);
  };
  // forked tail
  sheet([[-0.47, 0, 0], [-0.6, 0, 0.05], [-0.8, 0, 0.17], [-0.72, 0, 0.04], [-0.68, 0, 0]], cFin);
  sheet([[-0.47, 0, 0], [-0.68, 0, 0], [-0.72, 0, -0.04], [-0.8, 0, -0.17], [-0.6, 0, -0.05]], cFin);
  for (const s of [1, -1]) {
    sheet([[0.2, -0.03, 0.09 * s], [0.17, -0.04, 0.23 * s], [0.07, -0.04, 0.25 * s], [0.02, -0.04, 0.18 * s], [0.1, -0.03, 0.1 * s]], cFin);
    sheet([[-0.14, -0.04, 0.07 * s], [-0.22, -0.05, 0.16 * s], [-0.28, -0.05, 0.13 * s], [-0.23, -0.04, 0.06 * s]], cFin);
  }
  sheet([[0.14, 0.1, 0], [0.0, 0.17, 0], [-0.2, 0.12, 0], [-0.24, 0.06, 0]], cFin);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('aFin', new THREE.Float32BufferAttribute(fin, 1));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// the swimming wave, shared by the fish and its shadow
const SWIM = `uniform float uPhase; uniform float uBend;
vec3 swim(vec3 p){
  float back = clamp(0.45 - p.x, 0.0, 1.3);
  p.z += sin(p.x * 6.5 + uPhase) * 0.085 * back * back + uBend * back * back * 0.22;
  return p;
}`;

function fishMaterials(own) {
  const body = material(
    `${SWIM} attribute vec3 aColor; attribute float aFin; varying vec3 vC; varying vec3 vN; varying vec3 vW; varying float vF;
    void main(){ vC = aColor; vF = aFin; vN = normalize(mat3(modelMatrix) * normal);
      vec4 w = modelMatrix * vec4(swim(position), 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    `varying vec3 vC; varying vec3 vN; varying vec3 vW; varying float vF;
    void main(){
      vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
      float l = max(dot(n, uSun), 0.0);
      vec3 c = vC * (0.62 + 0.55 * l);
      c *= 1.0 - 0.12 * smoothstep(0.5, 0.8, noise(vW * 38.0)) * (1.0 - vF);
      c += vec3(0.5, 0.9, 0.8) * caustic(vW.xz * 0.75, uTime) * 0.22;
      c += vec3(pow(max(dot(reflect(-normalize(cameraPosition - vW), n), uSun), 0.0), 30.0)) * 0.35;
      gl_FragColor = vec4(c, 1.0);
    }`,
    own,
    { side: THREE.DoubleSide },
  );
  const shadow = material(
    `${SWIM} void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(swim(position), 1.0); }`,
    `void main(){ gl_FragColor = vec4(0.0, 0.035, 0.075, 0.55); }`,
    own,
    { transparent: true, depthWrite: false },
  );
  return { body, shadow };
}

const KINDS = [
  // body, patch colour, how much patch
  [0xf6f1e8, 0xe8330f, 0.55], [0xf5a50d, 0xffd23a, 0.4], [0xf2f2ee, 0x222c38, 0.55], [0xf4511a, 0xfbf4ea, 0.42],
  [0xfb8f10, 0xfff2dc, 0.35], [0xf6f1e8, 0xf0640f, 0.45], [0xffc21c, 0xf26a0c, 0.3],
];

// the stretch of lake where the fish live
const AREA = { x0: -10, x1: 5.5, z0: -9.5, z1: 3.2 };

export function koi(scene) {
  const fish = [];
  // starting places roughly like the reference picture
  const starts = [[-6.2, -4.8], [-5.6, -0.2], [-2.0, -1.2], [1.8, -2.8], [3.6, -5.4], [-3.5, -6.8], [0.2, 1.0], [-8.0, -2.0], [2.8, 0.2], [-0.6, -5.0], [-8.4, -7.5]];
  starts.forEach(([x, z], i) => {
    const k = KINDS[i % KINDS.length];
    const geo = koiGeometry(k[0], k[1], k[2], i * 2.3);
    const own = { uPhase: { value: rand(0, 6) }, uBend: { value: 0 } };
    const mats = fishMaterials(own);
    const mesh = new THREE.Mesh(geo, mats.body);
    const shadow = new THREE.Mesh(geo, mats.shadow);
    mesh.frustumCulled = shadow.frustumCulled = false;
    const size = rand(1.25, 1.65) * (i > 6 ? 0.68 : 1);
    mesh.scale.setScalar(size);
    shadow.scale.set(size, 0.01, size);
    scene.add(mesh, shadow);
    fish.push({ mesh, shadow, own, size, x, z, y: rand(-0.5, -0.25), a: rand(-0.6, 0.6) + (i % 2 ? Math.PI : 0), speed: rand(0.35, 0.6), turn: 0, seed: rand(0, 100), boost: 0 });
  });

  let food = null;
  return {
    feed(x, z) {
      food = { x, z, until: shared.uTime.value + 7 };
    },
    update(dt, t) {
      if (food && t > food.until) food = null;
      for (const f of fish) {
        let want = Math.sin(t * 0.31 + f.seed) * 0.5 + Math.sin(t * 0.13 + f.seed * 2.7) * 0.4;
        const steer = (tx, tz) => Math.atan2(Math.sin(Math.atan2(tz - f.z, tx - f.x) - f.a), Math.cos(Math.atan2(tz - f.z, tx - f.x) - f.a));
        const edge = f.x < AREA.x0 || f.x > AREA.x1 || f.z < AREA.z0 || f.z > Math.min(AREA.z1, shoreZ(f.x) - 2);
        let goal = 1;
        if (food) {
          const d = Math.hypot(food.x - f.x, food.z - f.z);
          want = steer(food.x, food.z) * (d > 0.7 ? 1.6 : -0.6);
          goal = d > 1.2 ? 2.2 : 0.9;
        }
        if (edge) want = steer(-2, -3) * 1.2;
        for (const o of fish) {
          if (o === f) continue;
          if (Math.hypot(o.x - f.x, o.z - f.z) < 0.8) want -= steer(o.x, o.z) > 0 ? 0.9 : -0.9;
        }
        f.turn += (THREE.MathUtils.clamp(want, -1.6, 1.6) - f.turn) * Math.min(1, dt * 2);
        f.boost += (goal - f.boost) * Math.min(1, dt * 1.5);
        // a lazy kick and glide
        const v = f.speed * f.boost * (0.75 + 0.35 * Math.max(0, Math.sin(t * 0.8 + f.seed)));
        f.a += f.turn * dt * 0.9;
        f.x += Math.cos(f.a) * v * dt;
        f.z += Math.sin(f.a) * v * dt;
        f.own.uPhase.value += dt * (3 + v * 9);
        f.own.uBend.value = f.turn * 0.55;
        f.mesh.position.set(f.x, f.y + Math.sin(t * 0.7 + f.seed) * 0.05, f.z);
        f.mesh.rotation.y = -f.a;
        f.shadow.position.set(f.x + 0.55, FLOOR, f.z - 0.5);
        f.shadow.rotation.y = -f.a;
        if (Math.random() < dt * 0.035) addRipple(f.x + Math.cos(f.a) * 0.5, f.z + Math.sin(f.a) * 0.5, 0.55);
      }
    },
  };
}

export function floating() {
  const group = new THREE.Group();
  const bob = [];
  const padMat = (hex) => material(
    `varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    `uniform vec3 uColor; varying vec2 vP;
    void main(){
      float r = length(vP), a = atan(vP.y, vP.x);
      float vein = smoothstep(0.86, 1.0, abs(cos(a * 7.0))) * smoothstep(0.08, 0.4, r);
      vec3 c = uColor * (0.8 + 0.35 * r) + vec3(0.12, 0.22, 0.02) * vein;
      c = mix(c, c * 0.55, smoothstep(0.9, 1.0, r));
      gl_FragColor = vec4(c, 1.0);
    }`,
    { uColor: color(hex) },
    { side: THREE.DoubleSide },
  );
  const padGeo = new THREE.CircleGeometry(1, 40, 0.28, Math.PI * 2 - 0.28);
  padGeo.rotateX(-Math.PI / 2);
  const greens = [padMat(0x6fbf2a), padMat(0x3f9a35), padMat(0x92c926)];
  const pads = [
    [-9.0, -7.2, 0.7], [-7.9, -7.9, 0.45], [-9.8, -6.1, 0.4], [-6.9, 1.5, 0.8], [-5.8, 2.1, 0.42],
    [4.6, -8.0, 0.55], [5.6, -7.3, 0.35], [-12, -2, 0.6], [4.8, 0.2, 0.4], [-14, -11, 0.9], [8, -12, 0.8], [-11, 2.6, 0.7],
  ];
  pads.forEach(([x, z, s], i) => {
    const pad = new THREE.Mesh(padGeo, greens[i % 3]);
    pad.position.set(x, 0.015, z);
    pad.scale.setScalar(s);
    pad.rotation.y = rand(0, 6);
    group.add(pad);
    bob.push({ o: pad, y: 0.015, spin: rand(-0.04, 0.04), seed: rand(0, 9) });
  });
  // little blossoms drifting on the surface
  const petal = new THREE.SphereGeometry(1, 8, 6);
  const heart = new THREE.MeshBasicMaterial({ color: 0xffe14a });
  const bloom = (x, z, hex, s) => {
    const f = new THREE.Group();
    const m = new THREE.MeshBasicMaterial({ color: hex });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const p = new THREE.Mesh(petal, m);
      p.position.set(Math.cos(a) * s, 0, Math.sin(a) * s);
      p.scale.set(s * 0.8, s * 0.25, s * 0.55);
      p.rotation.y = -a;
      f.add(p);
    }
    const c = new THREE.Mesh(petal, heart);
    c.scale.setScalar(s * 0.4);
    c.position.y = s * 0.15;
    f.add(c);
    f.position.set(x, 0.03, z);
    group.add(f);
    bob.push({ o: f, y: 0.03, spin: rand(-0.2, 0.2), seed: rand(0, 9) });
  };
  bloom(-2.6, -5.6, 0xf2e84a, 0.09);
  bloom(0.4, -0.4, 0xffa6b8, 0.08);
  bloom(-4.6, -2.2, 0xffa6b8, 0.055);
  bloom(-5.0, -6.9, 0xd8ee5a, 0.07);
  bloom(1.9, 0.9, 0xd8ee5a, 0.055);
  bloom(-6.6, 1.0, 0xffb3c6, 0.14);
  bloom(-9.1, -7.1, 0xff9db5, 0.16);

  // round pale stones on the floor
  const stoneMat = material(
    `varying vec3 vW; varying vec3 vN; void main(){ vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    `varying vec3 vW; varying vec3 vN;
    void main(){
      float top = smoothstep(0.55, 0.95, normalize(vN).y);
      vec3 c = mix(vec3(0.03, 0.30, 0.32), vec3(0.27, 0.72, 0.60), top) * (0.8 + 0.4 * fbm(vW * 2.4));
      c += vec3(0.4, 0.9, 0.75) * caustic(vW.xz * 0.75, uTime) * 0.3;
      gl_FragColor = vec4(c, 1.0);
    }`,
  );
  const stoneGeo = new THREE.CylinderGeometry(0.82, 1, 1, 11, 1);
  const stone = (x, z, r) => {
    const s = new THREE.Mesh(stoneGeo, stoneMat);
    s.position.set(x, FLOOR + r * 0.12, z);
    s.scale.set(r, r * rand(0.35, 0.6), r * rand(0.8, 1));
    s.rotation.y = rand(0, 6);
    group.add(s);
  };
  [[0.1, -0.2, 0.62], [1.2, 0.3, 0.45], [-0.6, 0.9, 0.5], [0.5, -2.1, 0.5], [-1.1, -0.7, 0.35], [3.9, -0.6, 0.7], [4.5, -6.6, 0.65], [-8.8, -2.6, 0.55]].forEach(([x, z, r]) => stone(x, z, r));
  for (let i = 0; i < 140; i++) {
    const cluster = i < 80;
    const x = cluster ? rand(-2.5, 3) : rand(-12, 8);
    const z = cluster ? rand(-0.5, 2.4) : rand(-11, 2.5);
    if (z < shoreZ(x) - 1.8) stone(x, z, rand(0.08, cluster ? 0.26 : 0.18));
  }

  return {
    group,
    update(t) {
      for (const b of bob) {
        b.o.position.y = b.y + Math.sin(t * 1.4 + b.seed) * 0.008;
        b.o.rotation.y += b.spin * 0.01;
      }
    },
  };
}

// falling leaves that ripple the water, pollen in the sunlight and butterflies
export function air(scene) {
  const leafShape = new THREE.Shape();
  leafShape.moveTo(-0.09, 0);
  leafShape.quadraticCurveTo(0, 0.07, 0.1, 0);
  leafShape.quadraticCurveTo(0, -0.07, -0.09, 0);
  const leafGeo = new THREE.ShapeGeometry(leafShape);
  const leafMats = [0x9ed61c, 0x5fae1a, 0xd9e22a].map((c) => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
  const falling = [];
  const reset = (l, anywhere) => {
    l.position.set(rand(-8, 6), anywhere ? rand(0, 7) : rand(6, 8), rand(-4, 4));
    l.userData = { v: rand(0.25, 0.55), seed: rand(0, 20), rest: 0 };
  };
  for (let i = 0; i < 34; i++) {
    const l = new THREE.Mesh(leafGeo, leafMats[i % 3]);
    reset(l, true);
    scene.add(l);
    falling.push(l);
  }

  const n = 450;
  const pts = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) pts.set([rand(-12, 11), rand(0.3, 7), rand(-4, 11)], i * 3);
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
  const dust = new THREE.Points(dustGeo, material(
    `uniform float uTime; varying float vA;
    void main(){
      vec3 p = position;
      p += vec3(sin(uTime * 0.23 + p.z * 3.0), sin(uTime * 0.31 + p.x * 2.0), cos(uTime * 0.19 + p.y * 4.0)) * 0.5;
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      vA = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * 1.7 + position.x * 9.0), 3.0);
      gl_PointSize = 38.0 / -mv.z; gl_Position = projectionMatrix * mv; }`,
    `varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(1.0, 0.92, 0.55, smoothstep(0.5, 0.0, d) * vA); }`,
    {},
    { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending },
  ));
  dust.frustumCulled = false;
  scene.add(dust);

  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0.01);
  wingShape.bezierCurveTo(0.08, 0.16, 0.2, 0.1, 0.13, 0.01);
  wingShape.bezierCurveTo(0.16, -0.08, 0.05, -0.1, 0, -0.01);
  const wingGeo = new THREE.ShapeGeometry(wingShape);
  wingGeo.rotateX(-Math.PI / 2);
  const butterflies = [[0xffffff, -3, 2.0, 6], [0xffe357, 4, 1.8, 5], [0x7fd8ff, -6, 2.6, 4]].map(([c, x, y, z], i) => {
    const g = new THREE.Group();
    const m = new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide });
    const a = new THREE.Mesh(wingGeo, m);
    const b = new THREE.Mesh(wingGeo, m);
    b.scale.x = -1;
    g.add(a, b);
    scene.add(g);
    return { g, a, b, x, y, z, seed: i * 4.1 };
  });

  return {
    update(dt, t) {
      for (const l of falling) {
        const u = l.userData;
        if (l.position.y <= 0.04) {
          if (!u.rest) {
            addRipple(l.position.x, l.position.z, 0.5);
            u.rest = t;
          }
          l.position.x += dt * 0.05;
          l.rotation.set(-Math.PI / 2, 0, l.rotation.z);
          if (t - u.rest > 9) reset(l, false);
          continue;
        }
        l.position.y -= u.v * dt;
        l.position.x += (Math.sin(t * 1.3 + u.seed) * 0.45 + 0.12) * dt;
        l.rotation.set(Math.sin(t * 2 + u.seed), t * 0.8 + u.seed, Math.sin(t * 1.5 + u.seed));
      }
      for (const f of butterflies) {
        const s = t * 0.35 + f.seed;
        const x = f.x + Math.sin(s) * 2.4;
        const z = f.z + Math.sin(s * 1.7) * 1.2;
        f.g.rotation.y = Math.atan2(x - f.g.position.x, z - f.g.position.z) + Math.PI;
        f.g.position.set(x, f.y + Math.sin(s * 3.1) * 0.4 + Math.sin(t * 9 + f.seed) * 0.04, z);
        const flap = Math.sin(t * 14 + f.seed) * 1.0 + 0.25;
        f.a.rotation.z = flap;
        f.b.rotation.z = -flap;
      }
    },
  };
}
