// Air and life over the lawns of the Thủ Thiêm bank (the Glass House recipe: pollen, light shafts): drifting pollen and
// seeds near the camera, and soft sun shafts through the hero trees and along the Galleria and Opera fronts. Both are
// cheap (a few thousand points, a dozen crossed planes) and fade out by distance and at night. By eye, not measured.
import * as THREE from 'three';
import { rng, canvasTexture } from './kit.js';
import { windTime } from './plants.js';
import { SUN_DIR, MOOD } from './paint.js';

// pollen: [x, z, width, depth, count, top] patches of points that drift on the wind
function pollen(patches) {
  const random = rng(5521), pos = [], seed = [];
  for (const [x, z, w, d, n, top] of patches) for (let i = 0; i < n; i++) { pos.push(x + random.range(-w, w), random.range(0.4, top), z + random.range(-d, d)); seed.push(random() * 40); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('seed', new THREE.Float32BufferAttribute(seed, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { uTime: windTime, uNight: MOOD.uNight },
    vertexShader: `
      uniform float uTime; attribute float seed; varying float vA;
      void main(){
        vec3 p = position;
        p += vec3(sin(uTime * 0.35 + seed) * 1.6 + uTime * 0.0, sin(uTime * 0.6 + seed * 2.0) * 0.45, cos(uTime * 0.3 + seed * 1.3) * 1.6);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float dist = -mv.z;
        gl_PointSize = clamp(3.2 * 120.0 / max(dist, 1.0), 1.5, 9.0);
        vA = (1.0 - smoothstep(70.0, 180.0, dist)) * (0.55 + 0.45 * sin(uTime * 1.3 + seed * 3.0));
      }`,
    fragmentShader: `
      uniform float uNight; varying float vA;
      void main(){
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float a = (1.0 - smoothstep(0.0, 1.0, d)) * vA;
        vec3 c = mix(vec3(1.0, 0.92, 0.62), vec3(0.75, 1.0, 0.55), uNight);
        gl_FragColor = vec4(c, a * (0.7 + 0.5 * uNight));
      }`,
  });
  const pts = new THREE.Points(g, m);
  pts.frustumCulled = false;
  return pts;
}

// sun shafts: [x, z, width]; two crossed planes along the sun direction so they read from any side
function shafts(list) {
  const map = canvasTexture(64, 256, (c, w, h) => {
    const across = c.createLinearGradient(0, 0, w, 0);
    across.addColorStop(0, '#000'); across.addColorStop(0.5, '#fff'); across.addColorStop(1, '#000');
    c.fillStyle = across; c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'multiply';
    const down = c.createLinearGradient(0, 0, 0, h);
    down.addColorStop(0, '#000'); down.addColorStop(0.3, '#fff'); down.addColorStop(0.75, '#fff'); down.addColorStop(1, '#000');
    c.fillStyle = down; c.fillRect(0, 0, w, h);
  }, { repeat: false });
  const mat = new THREE.MeshBasicMaterial({ map, color: 0xffe2a0, transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const g = new THREE.Group(), up = new THREE.Vector3(0, 1, 0), H = 30;
  const items = [];
  for (const [x, z, w] of list) {
    const holder = new THREE.Group();
    for (const r of [0, Math.PI / 2]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, H), mat);
      p.rotation.y = r;
      p.renderOrder = 3;
      holder.add(p);
    }
    holder.position.set(x, 0, z);
    g.add(holder);
    items.push(holder);
  }
  const q = new THREE.Quaternion();
  // keep every shaft on the sun's line (the sun moves between day, sunset and night) and fade it out in the dark
  items[0].children[0].onBeforeRender = () => {
    mat.opacity = 0.095 * (1 - MOOD.uNight.value);
    q.setFromUnitVectors(up, SUN_DIR.clone().normalize());
    for (const h of items) { h.quaternion.copy(q); h.position.y = (H / 2) * SUN_DIR.clone().normalize().y; }
  };
  return g;
}

export function airLife() {
  const g = new THREE.Group();
  g.add(pollen([
    [352, 140, 22, 40, 320, 7],   // Galleria lawn
    [236, 285, 18, 40, 260, 7],   // Opera park
    [100, 530, 24, 26, 360, 6],   // kite lawn
    [32, 470, 11, 50, 380, 4],    // sunflower field: low and thick
    [36, 562, 9, 24, 200, 6],    // riverside park
  ]));
  g.add(shafts([
    [345, 135, 3.2], [356, 112, 2.6], [340, 160, 2.4],      // Galleria lawn, through the hero trees
    [234, 262, 3.0], [230, 296, 2.4], [236, 322, 2.6],       // Opera front
    [108, 520, 2.8], [98, 548, 2.4],                          // kite lawn
    [30, 572, 2.6],                                           // riverside park
  ]));
  return g;
}
