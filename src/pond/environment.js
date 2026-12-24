import * as THREE from 'three';
import { material, color, rand, ground, shoreZ, SUN } from './common.js';

function sky() {
  const mat = material(
    `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`,
    `varying vec3 vDir;
    float cloud(vec3 d){
      vec3 p = d * vec3(4.2, 7.5, 4.2) + vec3(uTime * 0.012, 0.0, 0.0);
      float a = 0.55, s = 0.0;
      for (int i = 0; i < 6; i++) { s += a * (1.0 - abs(noise(p) * 2.0 - 1.0)); p = p * 2.1 + 3.1; a *= 0.5; }
      float az = atan(d.x, -d.z);
      float top = 0.17 + 0.30 * noise(vec3(d.x * 2.3 + 5.0, 1.0, d.z * 2.3 + 4.0)) + 0.12 * exp(-pow((az - 0.15) * 2.2, 2.0));
      return s - 0.665 - smoothstep(top * 0.45, top * 1.25, d.y) * 0.55;
    }
    void main(){
      vec3 d = normalize(vDir);
      float h = max(d.y, 0.0);
      vec3 c = mix(vec3(0.22, 0.60, 0.94), vec3(0.006, 0.17, 0.76), smoothstep(0.0, 0.30, h));
      c = mix(c, vec3(0.002, 0.09, 0.52), smoothstep(0.42, 1.0, h));
      float n = cloud(d);
      float cover = smoothstep(0.0, 0.07, n) * smoothstep(-0.02, 0.04, d.y);
      float lit = clamp((n - cloud(d + vec3(-0.018, 0.04, 0.0))) * 3.2 + 0.45, 0.0, 1.0);
      vec3 cc = mix(vec3(0.22, 0.45, 0.82), vec3(0.88, 0.89, 0.90), smoothstep(0.15, 0.85, lit));
      c = mix(c, cc, cover);
      c += vec3(1.0, 0.85, 0.55) * pow(max(dot(d, uSun), 0.0), 60.0) * 0.35;
      gl_FragColor = vec4(c, 1.0);
    }`,
    {},
    { side: THREE.BackSide, depthWrite: false },
  );
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), mat);
  mesh.renderOrder = -1;
  mesh.frustumCulled = false;
  return mesh;
}

function terrain() {
  const geo = new THREE.PlaneGeometry(260, 180, 340, 300);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    // more detail close to the viewer
    const u = p.getX(i) / 130;
    const v = p.getZ(i) / 90; // -1 far across the lake, 1 far behind
    const x = Math.sign(u) * Math.pow(Math.abs(u), 1.7) * 130;
    const z = 8 + Math.sign(v) * Math.pow(Math.abs(v), 1.7) * (v < 0 ? 158 : 132);
    p.setXYZ(i, x, ground(x, z), z);
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, material(
    `varying vec3 vW; varying vec3 vN; void main(){ vN = normal; vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    `varying vec3 vW; varying vec3 vN;
    void main(){
      float sun = max(dot(normalize(vN), uSun), 0.0);
      vec3 c;
      if (vW.y < 0.02 && vW.z > -66.0) {
        // clear turquoise lake floor
        vec2 q = vW.xz;
        q += 0.06 * vec2(sin(q.y * 3.0 + uTime * 1.4), cos(q.x * 3.0 + uTime * 1.1));
        float n = fbm(vec3(q * 0.55, 0.0));
        c = mix(vec3(0.030, 0.42, 0.44), vec3(0.11, 0.68, 0.60), smoothstep(0.3, 0.7, n));
        c = mix(c, vec3(0.015, 0.28, 0.24), smoothstep(0.58, 0.74, fbm(vec3(q * 1.1, 3.0))) * 0.55);
        c = mix(c, vec3(0.30, 0.62, 0.42), smoothstep(-0.7, -0.05, vW.y));
        c += vec3(0.45, 0.95, 0.80) * caustic(q * 0.75, uTime) * 0.30 * exp(vW.y * 0.35);
        c = mix(c, vec3(0.006, 0.12, 0.22), smoothstep(-1.8, -4.0, vW.y));
      } else {
        float n = fbm(vec3(vW.xz * 0.09, 1.0));
        c = mix(vec3(0.012, 0.11, 0.035), vec3(0.16, 0.46, 0.035), smoothstep(0.38, 0.62, n));
        c = mix(c, vec3(0.36, 0.56, 0.04), smoothstep(0.58, 0.72, fbm(vec3(vW.xz * 0.045, 9.0))));
        c *= 0.45 + 0.75 * sun;
        if (vW.z > -20.0 && length(vW.xz - vec2(0.0, 8.0)) < 34.0) c = mix(vec3(0.008, 0.065, 0.018), vec3(0.22, 0.52, 0.025), dapple(vW.xz * 0.55, uTime));
        c = haze(c, vW);
      }
      gl_FragColor = vec4(c, 1.0);
    }`,
  ));
}

// bushy trees covering the far hills
function forest() {
  const geo = new THREE.IcosahedronGeometry(1, 2);
  const mat = material(
    `varying vec3 vW; varying vec3 vN; varying float vS;
    void main(){
      vec3 p = position * (1.0 + 0.35 * (noise(position * 3.0 + instanceMatrix[3].xyz) - 0.5));
      vec4 w = modelMatrix * instanceMatrix * vec4(p,1.0); vW = w.xyz; vN = normalize(position);
      vS = hash(floor(instanceMatrix[3].xyz));
      gl_Position = projectionMatrix * viewMatrix * w; }`,
    `varying vec3 vW; varying vec3 vN; varying float vS;
    void main(){
      float l = smoothstep(-0.1, 0.8, dot(vN, uSun) + (noise(vW * 1.4) - 0.5) * 0.9);
      vec3 c = mix(vec3(0.004, 0.075, 0.06), mix(vec3(0.06, 0.30, 0.04), vec3(0.25, 0.48, 0.03), vS), l);
      gl_FragColor = vec4(haze(c, vW), 1.0);
    }`,
  );
  const mesh = new THREE.InstancedMesh(geo, mat, 8500);
  const m = new THREE.Matrix4();
  let n = 0;
  while (n < 8500) {
    const x = rand(-125, 125);
    const z = rand(-145, 135);
    const h = ground(x, z);
    if (h < 0.15 || (z > -45 && Math.hypot(x, z - 8) < 38) || Math.sin(x * 0.13) * Math.sin(z * 0.17 + x * 0.05) > 0.45) continue;
    const s = rand(0.6, 1.5);
    m.makeScale(s, s * rand(0.9, 1.5), s).setPosition(x, h + s * 0.4, z);
    mesh.setMatrixAt(n++, m);
  }
  return mesh;
}

function limb(points, r0, r1, mat) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const seg = 48;
  const radial = 20;
  const geo = new THREE.TubeGeometry(curve, seg, 1, radial, false);
  const p = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    const c = curve.getPointAt(t);
    const flare = 1 + Math.max(0, 0.18 - t) * 4 * (r0 > 0.8 ? 1 : 0);
    for (let j = 0; j <= radial; j++) {
      const k = i * (radial + 1) + j;
      const a = (j / radial) * Math.PI * 2;
      const gnarl = 1 + 0.16 * Math.sin(a * 5 + t * 9) + 0.09 * Math.sin(a * 11 - t * 23) + 0.07 * Math.sin(t * 31);
      v.fromBufferAttribute(p, k).sub(c).multiplyScalar((r0 + (r1 - r0) * t) * gnarl * flare).add(c);
      p.setXYZ(k, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

function leafTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  for (let i = 0; i < 17; i++) {
    const a = rand(0, Math.PI * 2);
    const d = Math.sqrt(rand()) * 78;
    g.save();
    g.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d);
    g.rotate(a + rand(-0.6, 0.6));
    const len = rand(30, 46);
    const shade = Math.round(rand(140, 255));
    g.fillStyle = `rgb(${shade},${shade},${shade})`;
    g.beginPath();
    // lobed oak leaf outline
    for (let k = 0; k <= 40; k++) {
      const t = (k / 40) * Math.PI * 2;
      const r = 1 + 0.22 * Math.cos(t * 9);
      const x = Math.cos(t) * len * r;
      const y = Math.sin(t) * len * 0.52 * r;
      k ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.fill();
    g.strokeStyle = 'rgba(60,60,60,0.5)';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(-len, 0);
    g.lineTo(len, 0);
    g.stroke();
    g.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 8;
  return tex;
}

// where things stand: the pond keeps these defaults; the river islet (city/postcard.js) swaps in its own ground and outline
export const site = { ground, onLand: (x, z) => z >= shoreZ(x) + 0.12, grass: 82000, shore: shoreZ };

// deep: each spray is folded along its middle and shaded by the way it faces, dark inside the clump, glowing where the sun is behind it
export function leaves(clumps, perClump, size, deep = false) {
  const geo = new THREE.PlaneGeometry(1, 1, deep ? 2 : 1, 1);
  if (deep) { const q = geo.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, Math.abs(q.getX(i)) * 0.42 - q.getY(i) * q.getY(i) * 0.3); }
  const mat = material(
    `varying vec2 vUv; varying vec3 vW; varying float vL;
    attribute float aLight;
    void main(){
      vUv = uv; vL = aLight;
      vec4 w = modelMatrix * instanceMatrix * vec4(position,1.0);
      vec3 o = instanceMatrix[3].xyz;
      float s = sin(uTime * 1.3 + o.x * 0.8 + o.y * 1.7) + 0.4 * sin(uTime * 3.1 + o.z * 4.0 + o.x * 3.0);
      w.xyz += vec3(0.045, 0.03, 0.02) * s * (uv.y + 0.4);
      vW = w.xyz;
      gl_Position = projectionMatrix * viewMatrix * w; }`.replace('varying vec2 vUv;', 'uniform float uTime; varying vec2 vUv;'),
    `uniform sampler2D uMap; varying vec2 vUv; varying vec3 vW; varying float vL;
    void main(){
      vec4 t = texture2D(uMap, vUv);
      // Mipmaps average the transparent gaps into each leaf as it shrinks.
      float footprint = max(length(dFdx(vUv)), length(dFdy(vUv)));
      float cutoff = mix(0.5, 0.055, smoothstep(0.08, 0.65, footprint));
      if (t.a < cutoff) discard;
      float l = clamp(vL + (noise(vW * 1.1 + vec3(uTime * 0.15, 0.0, 0.0)) - 0.5) * 1.1, 0.0, 1.0);
      vec3 c = mix(vec3(0.003, 0.045, 0.014), vec3(0.045, 0.26, 0.012), smoothstep(0.05, 0.55, l));
      c = mix(c, vec3(0.45, 0.78, 0.015), smoothstep(0.55, 0.95, l));
      c *= 0.55 + 0.6 * t.r;
      ${deep ? `vec3 n = normalize(cross(dFdx(vW), dFdy(vW))), view = normalize(cameraPosition - vW);
      float face = dot(n, uSun) * sign(dot(n, view));
      c *= 0.62 + 0.62 * max(face, 0.0);
      c += vec3(0.16, 0.26, 0.01) * max(-face, 0.0) * smoothstep(0.3, 0.8, l);   // light coming through the leaf` : ''}
      gl_FragColor = vec4(c, 1.0);
    }`,
    { uMap: { value: leafTexture() } },
    { side: THREE.DoubleSide },
  );
  const count = clumps.length * perClump;
  const light = new Float32Array(count);
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  const o = new THREE.Object3D();
  let n = 0;
  for (const [x, y, z, r] of clumps) {
    for (let i = 0; i < perClump; i++) {
      let dx, dy, dz;
      do { dx = rand(-1, 1); dy = rand(-1, 1); dz = rand(-1, 1); } while (dx * dx + dy * dy + dz * dz > 1);
      o.position.set(x + dx * r, y + dy * r * 0.62, z + dz * r * 0.8);
      o.rotation.set(rand(-0.7, 0.7) * (deep ? 1.6 : 1), rand(-0.7, 0.7) * (deep ? 1.9 : 1), rand(0, 6.3));
      o.scale.setScalar(size * rand(0.7, 1.25));
      o.updateMatrix();
      mesh.setMatrixAt(n, o.matrix);
      light[n++] = 0.42 + dy * 0.34 - dx * 0.16 + rand(-0.12, 0.12) - (deep ? 0.22 * (1 - Math.min(1, Math.hypot(dx, dy, dz) * 1.25)) : 0);
    }
  }
  geo.setAttribute('aLight', new THREE.InstancedBufferAttribute(light, 1));
  return mesh;
}

// dens > 1 gives the same canopy cover from more, smaller leaves (the river islet uses it; the pond keeps 1)
// small = false leaves out the smaller trees round the meadow (the river islet plants its own)
export function tree(dens = 1, small = true) {
  const group = new THREE.Group();
  const bark = material(
    `varying vec3 vW; varying vec3 vN; varying vec2 vUv;
    void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    `varying vec3 vW; varying vec3 vN; varying vec2 vUv;
    void main(){
      float grain = fbm(vec3(vUv.x * 34.0, vUv.y * 38.0 + fbm(vW * 2.0) * 3.0, 0.0));
      float crack = smoothstep(0.36, 0.52, grain);
      float l = max(dot(normalize(vN), uSun), 0.0);
      vec3 c = mix(vec3(0.012, 0.007, 0.006), vec3(0.14, 0.075, 0.032), crack) * (0.55 + l);
      c = mix(c, vec3(0.05, 0.17, 0.015), smoothstep(0.52, 0.68, fbm(vW * 1.3)) * smoothstep(-0.2, 0.7, vN.y + vN.x * -0.3));
      c += vec3(1.0, 0.55, 0.14) * smoothstep(0.55, 0.7, fbm(vW * 1.9 + vec3(sin(uTime * 0.6) * 0.1))) * crack * (0.12 + l * 0.55);
      gl_FragColor = vec4(c, 1.0);
    }`,
  );
  const limbs = [
    [[7.6, 0.2, 3.6], [6.9, 2.4, 3.8], [6.3, 4.6, 3.8], [4.6, 6.4, 3.6], [2.0, 7.4, 3.3], [-1.5, 8.0, 3.0], [-5.0, 8.1, 2.6], 1.15, 0.12],
    [[6.4, 4.3, 3.8], [5.2, 5.0, 2.8], [3.4, 5.5, 2.4], [2.2, 5.3, 2.0], [0.8, 5.9, 1.6], 0.42, 0.06],
    [[3.2, 6.9, 3.4], [1.2, 6.5, 4.4], [-1.4, 6.4, 4.2], [-3.4, 5.8, 3.8], [-5.8, 5.9, 3.6], 0.3, 0.04],
    [[6.6, 3.6, 3.8], [8.0, 5.6, 3.0], [8.6, 7.5, 2.0], [8.0, 9.0, 1.0], 0.55, 0.1],
    [[-0.5, 7.8, 3.1], [-2.0, 7.0, 1.8], [-4.2, 6.9, 1.0], [-6.0, 6.2, 0.6], 0.2, 0.03],
    [[7.5, 0.7, 3.6], [8.6, 0.5, 5.0], [9.5, 0.4, 6.2], 0.55, 0.1],
    [[7.4, 0.8, 3.6], [6.2, 0.4, 3.2], [5.2, -0.1, 2.0], 0.45, 0.08],
  ];
  for (const l of limbs) {
    const r1 = l.pop();
    const r0 = l.pop();
    group.add(limb(l, r0, r1, bark));
  }
  const clumps = [];
  // canopy: hangs low on the left and right, stays high in the middle so the sky shows
  for (let i = 0; i < 130; i++) {
    const x = rand(-12, 11);
    const dip = Math.max(0, -x - 3.5) * 0.62 + Math.max(0, x - 6) * 0.45;
    clumps.push([x, rand(7.3, 10.2) - dip, rand(-1.5, 4.5), rand(0.7, 1.35)]);
  }
  for (const c of [[-5.8, 5.7, 3.5], [-5.2, 6.1, 0.6], [0.9, 5.9, 1.5], [-2.8, 6.4, 3.9], [-8.2, 4.5, 2.5], [-8.8, 3.2, 3.0], [9.4, 5.4, 1.5]]) {
    clumps.push([...c, 0.85]);
  }
  group.add(leaves(clumps, Math.round(70 * dens), 0.62 / Math.sqrt(dens), !small));

  if (!small) return group;
  // smaller trees around the meadow, seen when turning round
  const crowns = [];
  for (const [x, z, h] of [[-16, 17, 4.6], [15, 21, 5.4], [-7, 32, 5], [8, 36, 4.2], [-21, 6, 4], [21, 9, 4.8], [-26, 27, 5.5], [25, 33, 4.5]]) {
    if (!site.onLand(x, z)) continue;
    const y = site.ground(x, z);
    group.add(limb([[x, y - 0.3, z], [x + rand(-0.4, 0.4), y + h * 0.5, z], [x + rand(-0.8, 0.8), y + h, z]], 0.5, 0.15, bark));
    for (let i = 0; i < 13; i++) crowns.push([x + rand(-2.2, 2.2), y + h + rand(-0.6, 1.6), z + rand(-2, 2), rand(0.8, 1.4)]);
  }
  group.add(leaves(crowns, Math.round(45 * dens), 0.7 / Math.sqrt(dens)));
  return group;
}

export function grass() {
  const geo = new THREE.PlaneGeometry(1, 1, 1, 4);
  geo.translate(0, 0.5, 0);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    p.setXYZ(i, p.getX(i) * (1 - y * y), y, y * y * 0.35);
  }
  const mat = material(
    `uniform float uTime; varying vec3 vW; varying float vY;
    void main(){
      vY = position.y;
      vec4 w = modelMatrix * instanceMatrix * vec4(position,1.0);
      vec3 o = instanceMatrix[3].xyz;
      float gust = noise2(o.xz * 0.35 - vec2(uTime * 0.7, uTime * 0.25));
      w.x += (gust - 0.35 + 0.15 * sin(uTime * 2.4 + o.x * 3.0 + o.z)) * 0.34 * vY * vY;
      vW = w.xyz;
      gl_Position = projectionMatrix * viewMatrix * w; }`,
    `varying vec3 vW; varying float vY;
    void main(){
      float d = dapple(vW.xz * 0.55, uTime);
      vec3 low = vec3(0.003, 0.045, 0.012);
      vec3 high = mix(vec3(0.022, 0.19, 0.022), vec3(0.50, 0.82, 0.02), d);
      vec3 c = mix(low, high, smoothstep(0.0, 1.0, vY) * (0.7 + 0.5 * noise(vW * 3.0)));
      gl_FragColor = vec4(c, 1.0);
    }`,
    {},
    { side: THREE.DoubleSide },
  );
  const count = site.grass;
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  const o = new THREE.Object3D();
  let n = 0;
  while (n < count) {
    const x = rand(-28, 26);
    const z = rand(-9, 36);
    if (!site.onLand(x, z)) continue;
    const tall = rand() < 0.05 ? 2.1 : 1;
    o.position.set(x, site.ground(x, z) - 0.03, z);
    o.rotation.set(0, rand(0, 6.3), rand(-0.25, 0.25));
    o.scale.set(rand(0.035, 0.07), rand(0.16, 0.42) * tall, rand(0.3, 0.7));
    o.updateMatrix();
    mesh.setMatrixAt(n++, o.matrix);
  }
  mesh.layers.set(1); // not needed in the water reflection
  mesh.frustumCulled = false;
  return mesh;
}

export function flowers() {
  const group = new THREE.Group();
  const white = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xf4fbff }), 700);
  const purple = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0x8f6cf0 }), 900);
  const o = new THREE.Object3D();
  const put = (mesh, i, x, y, z, s) => {
    o.position.set(x, y, z);
    o.scale.setScalar(s);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  };
  let n = 0;
  while (n < 700) {
    const cx = rand(-11, 13);
    const cz = rand(0, 28);
    if (!site.onLand(cx, cz) || cz < site.shore(cx) + 0.4) continue;
    for (let i = 0; i < 10; i++) {
      const x = cx + rand(-0.35, 0.35);
      const z = cz + rand(-0.35, 0.35);
      put(white, n++, x, site.ground(x, z) + rand(0.2, 0.38), z, rand(0.014, 0.03));
    }
  }
  // lavender spikes beside the tree
  for (let s = 0; s < 60; s++) {
    const x = s < 40 ? rand(5.2, 9.8) : rand(-9, -6);
    const z = Math.max(site.shore(x) + 0.5, rand(4, 9));
    const h = rand(0.55, 1.15);
    for (let i = 0; i < 15; i++) put(purple, s * 15 + i, x + rand(-0.045, 0.045), site.ground(x, z) + h - i * 0.026, z + rand(-0.045, 0.045), 0.024 + i * 0.0012);
  }
  group.add(white, purple);
  return group;
}

export function rocks() {
  const group = new THREE.Group();
  const mat = material(
    `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    `varying vec3 vW;
    void main(){
      vec3 n = normalize(cross(dFdx(vW), dFdy(vW)));
      float l = max(dot(n, uSun), 0.0);
      vec3 c = mix(vec3(0.02, 0.035, 0.05), vec3(0.20, 0.22, 0.17), l) * (0.7 + 0.6 * fbm(vW * 3.0));
      c = mix(c, vec3(0.10, 0.30, 0.02), smoothstep(0.45, 0.8, n.y + fbm(vW * 2.2) - 0.45));
      c += vec3(0.25, 0.2, 0.06) * dapple(vW.xz * 0.9, uTime) * l;
      gl_FragColor = vec4(c, 1.0);
    }`,
  );
  const geo = new THREE.IcosahedronGeometry(1, 5);
  const p = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    v.multiplyScalar(1 + 0.2 * Math.sin(v.x * 3.1 + 1) * Math.sin(v.y * 4.3) + 0.12 * Math.sin(v.z * 7 + v.x * 5));
    for (let k = 0; k < 10; k++) { const a = k * 2.4 + 0.6, y = 1 - 0.17 * (k + 0.5), q = Math.sqrt(1 - y * y), over = v.x * Math.cos(a) * q + v.y * y + v.z * Math.sin(a) * q - 0.74 - 0.05 * (k % 4); if (over > 0) { v.x -= Math.cos(a) * q * over * 0.88; v.y -= y * over * 0.88; v.z -= Math.sin(a) * q * over * 0.88; } }   // split faces
    p.setXYZ(i, v.x, v.y, v.z);
  }
  for (const [x, z, s] of [[9.0, 6.8, 1.1], [3.6, 3.9, 0.45], [4.4, 3.2, 0.25], [-8.5, 5.0, 0.55], [-7.6, 4.8, 0.3], [11, 2, 0.9]]) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, site.ground(x, z) + s * 0.25, z);
    m.scale.set(s, s * 0.75, s * 0.85);
    m.rotation.y = rand(0, 6);
    group.add(m);
  }
  return group;
}

export function environment() {
  const bushes = leaves(
    [[-8.6, 1.5, 8.2, 0.9], [-7.4, 1.0, 8.8, 0.6], [-9.8, 2.1, 7.4, 1.0], [10.5, 2.6, 8, 1.1], [-14, 1.2, 2, 1.4], [14, 2.2, -1, 1.6]],
    90, 0.38,
  );
  return { sky: sky(), land: terrain(), forest: forest(), tree: tree(), grass: grass(), flowers: flowers(), rocks: rocks(), bushes, sun: SUN };
}
