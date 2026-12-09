import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { shared, addRipple, addTrail, ground } from './common.js';
import { environment } from './environment.js';
import { water } from './water.js';
import { koi, floating, air } from './life.js';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 700);
camera.layers.enable(1);

const env = environment();
scene.add(env.sky, env.land, env.forest, env.tree, env.grass, env.flowers, env.rocks, env.bushes);
const lake = water();
scene.add(lake);
const fish = koi(scene);
const things = floating();
scene.add(things.group);
const sky = air(scene);

const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.18, 0.45, 0.92);
composer.addPass(bloom);
composer.addPass(new OutputPass());

const VIEWS = {
  meadow: { pos: new THREE.Vector3(-0.5, 3.1, 15.4), look: new THREE.Vector3(0.1, 3.0, -4), hfov: 81 },
  pond: { pos: new THREE.Vector3(-2.2, 11.8, 1.6), look: new THREE.Vector3(-2.2, -0.6, -3.0), hfov: 68 },
  top: { pos: new THREE.Vector3(0, 40, 22), look: new THREE.Vector3(0, 0, -5), hfov: 70 },
};
const asked = new URLSearchParams(location.search).get('view');
let view = asked in VIEWS ? asked : 'meadow';
// moving about: how far you walked by the lake, and how close you are from above
const walk = new THREE.Vector3();
let zoom = 1;
const held = new Set();
let words = true;
const eye = VIEWS[view].pos.clone();
const target = VIEWS[view].look.clone();
let hfov = VIEWS[view].hfov;
const mouse = new THREE.Vector2();
// turning round: drag with the mouse, or let it spin by itself
let yaw = 0;
let pitch = 0;
let spinning = false;
let drag = null;
const UP = new THREE.Vector3(0, 1, 0);
const offset = new THREE.Vector3();

function resize() {
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
}
addEventListener('resize', resize);
resize();

const $ = (id) => document.getElementById(id);
function ui() {
  $('v-meadow').classList.toggle('on', view === 'meadow');
  $('v-pond').classList.toggle('on', view === 'pond');
  $('v-top').classList.toggle('on', view === 'top');
  $('text').classList.toggle('on', words);
  $('spin').classList.toggle('on', spinning);
}
function go(name) {
  view = name;
  yaw = pitch = 0;
  walk.set(0, 0, 0);
  zoom = 1;
  spinning = false;
  ui();
}
$('v-meadow').onclick = () => go('meadow');
$('spin').onclick = () => { spinning = !spinning; ui(); };
$('v-pond').onclick = () => go('pond');
$('v-top').onclick = () => go('top');

// amount > 0 goes forward
function move(amount) {
  if (view !== 'meadow') {
    zoom = THREE.MathUtils.clamp(zoom * Math.exp(-amount * 0.06), 0.4, 1.8);
    return;
  }
  const v = VIEWS.meadow;
  const dir = new THREE.Vector3().subVectors(v.look, v.pos).setY(0).normalize().applyAxisAngle(UP, yaw);
  walk.addScaledVector(dir, amount);
  walk.x = THREE.MathUtils.clamp(v.pos.x + walk.x, -22, 22) - v.pos.x;
  walk.z = THREE.MathUtils.clamp(v.pos.z + walk.z, -34, 26) - v.pos.z;
}
for (const [id, key] of [['fwd', 'w'], ['back', 's']]) {
  $(id).addEventListener('pointerdown', () => { held.add(key); move(key === 'w' ? 0.8 : -0.8); });
  for (const type of ['pointerup', 'pointerleave', 'pointercancel']) $(id).addEventListener(type, () => held.delete(key));
}
addEventListener('wheel', (e) => move(-THREE.MathUtils.clamp(e.deltaY, -120, 120) * 0.012), { passive: true });
const keyName = (e) => ({ ArrowUp: 'w', ArrowDown: 's' })[e.key] || e.key.toLowerCase();
addEventListener('keyup', (e) => held.delete(keyName(e)));
addEventListener('blur', () => held.clear());
$('text').onclick = () => { words = !words; ui(); };
addEventListener('keydown', (e) => {
  if (e.key === '1') go('meadow');
  if (e.key === '2') go('pond');
  if (e.key === '3') go('top');
  if (['w', 's'].includes(keyName(e))) held.add(keyName(e));
});
ui();

const ray = new THREE.Raycaster();
const surface = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
// the point of open water under the mouse, or null over land and sky
function waterAt(x, y) {
  ray.setFromCamera(new THREE.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), camera);
  const hit = ray.ray.intersectPlane(surface, new THREE.Vector3());
  return hit && hit.length() < 70 && ground(hit.x, hit.z) < 0 ? hit : null;
}

let pointer = null; // screen position while the mouse is over the scene
const last = new THREE.Vector3();
let still = 0;
addEventListener('pointermove', (e) => {
  mouse.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5);
  pointer = e.target === renderer.domElement ? { x: e.clientX, y: e.clientY } : null;
  if (!pointer) return;
  const hit = waterAt(pointer.x, pointer.y);
  if (!hit) return;
  const moved = hit.distanceTo(last);
  if (moved < 0.6) return;
  addTrail(hit.x, hit.z, Math.min(1.7, 1.0 + moved * 0.6));
  last.copy(hit);
  still = 0;
});
document.addEventListener('pointerleave', () => { pointer = null; });

renderer.domElement.addEventListener('pointerdown', (e) => {
  drag = { x: e.clientX, y: e.clientY, moved: 0 };
  renderer.domElement.setPointerCapture(e.pointerId);
});
addEventListener('pointermove', (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x;
  const dy = e.clientY - drag.y;
  yaw += (dx / innerWidth) * 4;
  pitch = THREE.MathUtils.clamp(pitch + (dy / innerHeight) * 1.5, -0.2, 0.45);
  drag.moved += Math.abs(dx) + Math.abs(dy);
  drag.x = e.clientX;
  drag.y = e.clientY;
});
addEventListener('pointerup', (e) => {
  const clicked = drag && drag.moved < 6;
  drag = null;
  if (!clicked) return; // that was a turn, not a click
  const hit = waterAt(e.clientX, e.clientY);
  if (!hit) return;
  addRipple(hit.x, hit.z, 1.3);
  setTimeout(() => addRipple(hit.x, hit.z, 0.8), 260);
  fish.feed(hit.x, hit.z);
});

// a few rings already spreading when the page opens
[[-4.2, -5.4, 2.6], [1.7, -6.2, 1.8], [-6.8, -0.6, 3.2], [2.9, -1.4, 2.2]].forEach(([x, z, age]) => {
  shared.uTime.value = -age;
  addRipple(x, z, 1.2);
});
shared.uTime.value = 0;

const timer = new THREE.Timer();
let rain = 0;
renderer.setAnimationLoop(() => {
  timer.update();
  const dt = Math.min(timer.getDelta(), 0.05);
  const t = (shared.uTime.value += dt);

  const v = VIEWS[view];
  const k = 1 - Math.exp(-dt * 2.2);
  if (held.has('w')) move(dt * 7);
  if (held.has('s')) move(-dt * 7);
  eye.lerp(v.pos, k);
  target.lerp(v.look, k);
  hfov += (v.hfov - hfov) * k;
  camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(hfov / 2)) / camera.aspect));
  camera.fov = THREE.MathUtils.clamp(camera.fov, 40, 78);
  camera.updateProjectionMatrix();
  camera.position.copy(eye);
  camera.position.x += mouse.x * 0.7 + Math.sin(t * 0.17) * 0.12;
  camera.position.y += -mouse.y * 0.35 + Math.sin(t * 0.23) * 0.06;
  if (view === 'meadow') {
    camera.position.add(walk);
    camera.position.y = Math.max(camera.position.y, ground(camera.position.x, camera.position.z) + 1.7);
  }
  if (spinning && !drag) yaw += dt * 0.25;
  offset.subVectors(target, eye);
  if (view === 'meadow') {
    // stand still and turn the head
    offset.applyAxisAngle(UP, yaw);
    offset.y += Math.tan(pitch) * Math.hypot(offset.x, offset.z);
    camera.lookAt(offset.add(camera.position));
  } else {
    // circle above the water
    offset.negate().applyAxisAngle(UP, yaw).multiplyScalar(zoom);
    camera.position.copy(target).add(offset);
    camera.lookAt(target);
  }
  const ahead = Math.cos(yaw) > 0.85;
  $('quote').style.opacity = words && view === 'meadow' && ahead && walk.length() < 5 ? 1 : 0;

  // the canopy would block the view from above
  env.tree.visible = view !== 'pond' || camera.position.y < 6.5;

  if ((rain -= dt) < 0) {
    rain = 0.9 + Math.random() * 1.2;
    addRipple(-9 + Math.random() * 14, -9 + Math.random() * 10, 0.7 + Math.random() * 0.6);
  }
  // resting the mouse on the water keeps it gently moving
  if (pointer && (still += dt) > 0.55) {
    still = 0;
    const hit = waterAt(pointer.x, pointer.y);
    if (hit) addTrail(hit.x, hit.z, 1.2);
  }
  fish.update(dt, t);
  things.update(t);
  sky.update(dt, t);
  composer.render();
});

if (import.meta.env.DEV) window.__pond = { renderer, scene, camera };
