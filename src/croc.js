import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const $ = (id) => document.getElementById(id);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xb8bcc2);
scene.add(new THREE.HemisphereLight(0xffffff, 0x777777, 2));
const sun = new THREE.DirectionalLight(0xffffff, 1.4);
sun.position.set(1, 2, 2);
scene.add(sun);
const camera = new THREE.PerspectiveCamera(35, 1, 0.01, 50);
camera.position.set(1.3, 0.8, 1.9);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0.48, 0);
controls.update();

function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

// reflections for the glossy look
const room = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;

function setGloss() {
  if (!current) return;
  const on = $('gloss').checked;
  current.root.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    o.userData.matte ??= o.material;
    o.userData.shiny ??= new THREE.MeshPhysicalMaterial({
      map: o.material.map, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.04,
      envMap: room, envMapIntensity: 0.6,
    });
    o.material = on ? o.userData.shiny : o.userData.matte;
  });
}
$('gloss').addEventListener('change', setGloss);

const models = {};
let current;

async function show(name) {
  $('status').textContent = 'Loading…';
  if (!models[name]) {
    const { scene: root } = await new GLTFLoader().loadAsync(`/models/${name}.glb`);
    const rest = new Map();
    root.traverse((o) => {
      if (o.isBone) rest.set(o, o.quaternion.clone());
      if (o.isSkinnedMesh) o.frustumCulled = false;
    });
    const helper = new THREE.SkeletonHelper(root);
    helper.material.depthTest = false;
    models[name] = { root, rest, helper };
  }
  if (current) scene.remove(current.root, current.helper);
  current = models[name];
  scene.add(current.root, current.helper);
  setGloss();
  const tail = [...current.rest.keys()].some((b) => b.name.startsWith('Tail'));
  $('tail').disabled = $('wag').disabled = !tail;
  $('status').textContent = tail ? 'Drag to turn, scroll to zoom' : 'Original has no tail bones';
}

// rotate a bone about a world axis, starting from its rest pose
function turn(name, axis, degrees) {
  const bone = current.root.getObjectByName(name);
  if (!bone) return;
  bone.parent.updateWorldMatrix(true, false);
  const parent = bone.parent.getWorldQuaternion(new THREE.Quaternion());
  const r = new THREE.Quaternion().setFromAxisAngle(axis, THREE.MathUtils.degToRad(degrees));
  bone.quaternion.copy(parent.clone().invert().multiply(r).multiply(parent).multiply(current.rest.get(bone)));
}

const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
const at = (name) => current.root.getObjectByName(name).getWorldPosition(new THREE.Vector3());

function poseArm(t) {
  const wave = $('wave').checked;
  const side = Math.sign(at('L_Upperarm').x - at('Spine02').x); // which way is "outward"
  const raise = wave ? 75 : Number($('arm').value);
  turn('L_Upperarm', Z, side * raise);
  // bend the elbow as the arm lifts, so the hand ends up in the air
  turn('L_Forearm', X, -1.2 * Math.max(raise, 0) + (wave ? 18 * Math.sin(t / 150) : 0));
  turn('L_Hand', Z, side * Number($('hand').value));
  // fingers curl around the line across the knuckles
  const knuckles = at('L_Pinky1').sub(at('L_Index1')).normalize();
  for (const finger of ['Index', 'Mid', 'Ring', 'Pinky']) {
    for (let i = 1; i <= 3; i++) turn(`L_${finger}${i}`, knuckles, side * Number($('fist').value));
  }
}
// small head, chest and arm movement, like a character waiting
function idle(t) {
  const s = $('alive').checked ? t / 1000 : null;
  const wave = (speed, size, shift = 0) => (s === null ? 0 : size * Math.sin(s * speed + shift));
  turn('Spine01', X, wave(2.2, 1.2));
  const head = current.root.getObjectByName('Head');
  if (head) {
    // look left and right, nod, and tilt, each at its own speed
    turn('Head', Y, wave(0.7, 9));
    const nod = new THREE.Quaternion().setFromEuler(new THREE.Euler(
      THREE.MathUtils.degToRad(wave(1.3, 3)), 0, THREE.MathUtils.degToRad(wave(0.9, 5, 1.7))));
    head.quaternion.multiply(nod);
  }
  turn('R_Upperarm', Z, wave(2.2, 2.5));
}

renderer.setAnimationLoop((t) => {
  if (current) {
    turn('L_Thigh', X, -$('leg').value);
    poseArm(t);
    idle(t);
    for (let i = 1; i <= 6; i++) {
      const speed = $('wag').checked ? [250, 9] : $('alive').checked ? [500, 4] : null; // [slowness, degrees]
      const angle = speed ? speed[1] * Math.sin(t / speed[0] - i * 0.6) : Number($('tail').value);
      turn(`Tail0${i}`, Y, angle);
    }
    current.helper.visible = $('bones').checked;
  }
  renderer.render(scene, camera);
});

for (const radio of document.querySelectorAll('input[name=m]')) radio.addEventListener('change', () => show(radio.value));
show('croc_fixed');
