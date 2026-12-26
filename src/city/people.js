// Realistic people: Microsoft Rocketbox avatars (MIT licence), posed by
// scripts/make-people.py. Each pose is a ready-made shape drawn many times,
// so hundreds of people can walk, sit and ride at once.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { softUpload } from './softUpload.js';
import { spare } from './quietSpots.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { v3, rng, cyl, box, rod, merge, solid, canvasTexture, paint } from './kit.js';
import { helmetShell, helmetTrim, helmetVisor, helmetPeak, shellPaint, visorGlass, VISOR_TINTS } from './helmet.js';
import { soft, orb } from './shape3d.js';
import { chinStrap, faceMask, noMask } from './facemask.js';
import { uploadActive } from './instanceUpdates.js';

const W = 0xffffff;
const WOMEN = ['f11', 'f02', 'f05', 'f08', 'f12'];
const MEN = ['m09', 'm10', 'm02'];
// everyday outfits for people on foot: summer dresses and new tops (made by scripts/make-people.py)
const DRESSED = ['fd1', 'fd2', 'fd3', 'fd4', 'fd5', 'fd6', 'ft1', 'ft2', 'ft3', 'ft4'];
const SHIRTED = ['md1', 'md2', 'md3', 'md4', 'md5'];
// the poses stored in each model file (read from public/models/people_small): not every model has every pose, and a person given a
// pose their model lacks was never drawn while their hat, glasses or bag still floated at head height
const POSES = { f02: 'ground phone pillion ride sit stand', f05: 'cook crossed ground pillion ride sit stand walk', f08: 'ground pillion ride sit stand', f11: 'cook crossed ground phone pillion ride sit stand walk', f12: 'crossed ground phone pillion ride sit walk', fd1: 'phone sit stand walk', fd2: 'phone sit stand walk', fd3: 'crossed phone sit stand walk', fd4: 'crossed phone sit stand walk', fd5: 'crossed phone sit stand walk', fd6: 'crossed phone sit stand walk', ft1: 'crossed phone sit stand walk', ft2: 'crossed phone sit stand walk', ft3: 'crossed phone sit stand walk', ft4: 'crossed phone sit stand walk', kid1: 'stand walk', kid2: 'pillion stand walk', kid3: 'walk', kid4: 'pillion stand walk', kid5: 'stand walk', kid6: 'pillion stand walk', m02: 'cook ground phone pillion ride sit stand walk', m09: 'cook crossed ground phone pillion ride sit stand walk', m10: 'cook ground phone pillion ride sit stand walk', md1: 'crossed ground phone sit stand walk', md2: 'crossed ground phone sit stand walk', md3: 'crossed ground phone sit stand walk', md4: 'crossed ground phone sit stand walk', md5: 'crossed ground phone sit stand walk' };
const hasPose = (model, pose) => !POSES[model] || POSES[model].split(' ').includes(pose);
const PACKED = '?v=3';   // browsers keep model files for a year: raise this whenever a file in people_small changes
const WAKE = 150; // metres: a model is fetched once the camera is this close to one of its people
const NEAR = 30; // metres: full detail inside this

export const hold = { on: false }; // set while the loading screen's warm-up is flying the camera about, so it does not wake every model
export const eye = new THREE.Vector3(); // where the camera is, set every frame

// ---- things worn on top (made in code) ----
const HAT = {
  nonla: () => merge([cyl(0.012, 0.29, 0.17, 0xead9a4, 0, 1.775, 0, 20), cyl(0.283, 0.295, 0.014, 0xc7ad72, 0, 1.692, 0, 20)]),
};
const CAP = () => merge([
  orb(0.112, 0.07, 0.12, W, 0, 1.765, -0.004, 18), soft(0.13, 0.016, 0.09, 0.007, W, 0, 1.758, 0.135, 0.18),
]);
const BACKPACK = () => merge([
  soft(0.25, 0.34, 0.14, 0.06, W, 0, 1.22, -0.18), soft(0.18, 0.13, 0.05, 0.02, 0xbbbbbb, 0, 1.15, -0.255),
  box(0.035, 0.34, 0.012, 0x777777, -0.11, 1.3, 0.115), box(0.035, 0.34, 0.012, 0x777777, 0.11, 1.3, 0.115),
]);
// a tourist's camera hanging against the chest on a strap round the neck (the instance colour is the silver of the top plate)
const CAMERA = () => merge([
  box(0.13, 0.078, 0.052, 0x2c2c2e, 0, 1.17, 0.156),
  box(0.132, 0.012, 0.054, W, 0, 1.214, 0.156),
  box(0.036, 0.022, 0.03, 0x2c2c2e, -0.034, 1.228, 0.152),
  cyl(0.029, 0.031, 0.05, 0x1c1c1e, 0.018, 1.168, 0.205, 16, Math.PI / 2),
  cyl(0.021, 0.021, 0.004, 0x4f6c88, 0.018, 1.168, 0.231, 16, Math.PI / 2),
  ...[-1, 1].flatMap((sd) => [
    rod(v3(sd * 0.062, 1.205, 0.15), v3(sd * 0.078, 1.43, 0.07), 0.006, 0.006, 0x262626, 5),
    rod(v3(sd * 0.078, 1.43, 0.07), v3(sd * 0.07, 1.5, -0.02), 0.006, 0.006, 0x262626, 5),
    rod(v3(sd * 0.07, 1.5, -0.02), v3(0, 1.51, -0.065), 0.006, 0.006, 0x262626, 5),
  ]),
]);
const FOOD_BOX = () => merge([soft(0.4, 0.4, 0.34, 0.04, W, 0, 1.24, -0.28), box(0.41, 0.07, 0.35, 0xf4f2ec, 0, 1.33, -0.28)]);

const SHADES = () => merge([
  ...[-1, 1].flatMap((s) => [
    orb(0.027, 0.018, 0.006, 0x14161a, s * 0.033, 1.7, 0.122, 14),
    rod(v3(s * 0.058, 1.704, 0.118), v3(s * 0.094, 1.696, 0.012), 0.003, 0.003, 0x14161a, 5),
  ]),
  box(0.016, 0.004, 0.004, 0x14161a, 0, 1.706, 0.124),
]);
// a band round the hair with a clear sun peak, as worn at morning exercise
const VISOR = () => merge([
  paint(new THREE.TorusGeometry(0.103, 0.012, 6, 28).rotateX(Math.PI / 2).scale(1, 1.5, 1.08).translate(0, 1.74, -0.006), W),
  paint(new THREE.CylinderGeometry(0.145, 0.145, 0.006, 24, 1, false, -0.95, 1.9).scale(0.95, 1, 1).rotateX(0.2).translate(0, 1.732, 0.012), W),
]);
const SHOULDER_BAG = () => {
  const strap = new THREE.CatmullRomCurve3([v3(0.2, 1.06, -0.02), v3(0.17, 1.26, 0.07), v3(0.12, 1.44, 0.09), v3(0.11, 1.49, 0), v3(0.12, 1.42, -0.12), v3(0.19, 1.2, -0.11), v3(0.21, 1.06, -0.05)]);
  return merge([
    soft(0.09, 0.21, 0.27, 0.04, W, 0.235, 0.96, -0.02), soft(0.096, 0.09, 0.276, 0.03, 0xcfcfcf, 0.237, 1.03, -0.02),
    box(0.012, 0.025, 0.04, 0xd9b75a, 0.29, 0.99, -0.02),
    paint(new THREE.TubeGeometry(strap, 32, 0.007, 5), 0x8a8a8a),
  ]);
};

// the white "Grab" lettering on both sides of the helmet and on the jacket back
let lettering;
const logo = () => (lettering ??= new THREE.MeshStandardMaterial({
  map: canvasTexture(256, 96, (c) => {
    c.fillStyle = '#fff';
    c.font = '800 76px system-ui, sans-serif';
    c.textAlign = 'center';
    c.fillText('Grab', 128, 72);
  }, { repeat: false }),
  transparent: true, alphaTest: 0.35, roughness: 0.4,
}));
const HELMET_LOGO = () => merge([Math.PI, 0].map((side) => new THREE.SphereGeometry(1, 24, 8, side - 0.62, 1.24, 1.02, 0.52).scale(0.1392, 0.1302, 0.1512).translate(0, 1.665, -0.006)));
const BACK_LOGO = () => new THREE.PlaneGeometry(0.24, 0.09).rotateY(Math.PI).translate(0, 1.33, -0.158);

const TOPS = [0xe65046, 0x3578c0, 0xf4f1ea, 0x35a070, 0xf2b03a, 0x8660b8, 0x2f3846, 0xf08ea8, 0xd9d3c4, 0x59b8c4];

// children: scale picks the age, from about six to eleven
const KIDS = ['kid1', 'kid2', 'kid5', 'kid6', 'kid1', 'kid2', 'kid5', 'kid6', 'kid3', 'kid4'];
export const childLook = (i, extra = {}) => {
  let model = KIDS[i % KIDS.length];
  for (let k = 1; k < KIDS.length && !hasPose(model, extra.pose ?? 'stand'); k++) model = KIDS[(i + k) % KIDS.length];
  return { model, child: ['kid2', 'kid4', 'kid5'].includes(model) ? 'boy' : 'girl', hat: null, backpack: false, accent: TOPS[(i * 3) % TOPS.length], scale: 0.72 + ((i * 37) % 23) / 110, ...extra };
};

// only the models that have this pose (the same number of random draws either way, so every other choice stays as it was)
const fit = (list, pose) => { const ok = list.filter((m) => hasPose(m, pose)); return ok.length ? ok : list; };
export function lookFor(seed, extra = {}) {
  const r = rng(seed * 7919 + 13);
  const woman = r() < 0.5, onFoot = !extra.pose || ['walk', 'stand', 'phone', 'crossed', 'sit'].includes(extra.pose);
  const look = {
    model: r.pick(fit(woman ? (onFoot ? [...WOMEN, ...DRESSED, ...DRESSED] : WOMEN) : (onFoot ? [...MEN, ...SHIRTED, ...SHIRTED] : MEN), extra.pose ?? 'stand')),
    hat: r() < 0.12 ? 'nonla' : null,
    accent: r.pick(TOPS),
    backpack: r() < 0.14,
    scale: r.range(0.96, 1.03),
  };
  const riding = extra.pose === 'ride' || extra.pose === 'pillion';
  const afoot = !extra.pose || ['walk', 'stand', 'phone'].includes(extra.pose);
  if (r() < (riding ? 0.55 : 0.07)) look.mask = r.pick([0x7fb4d8, 0x2b2f36, 0xf2f0ea, 0xe9a3b6, 0x8fbf9a]);
  if (r() < 0.12) look.shades = true;
  if (afoot && woman && r() < 0.45) look.shoulderBag = r.pick([0x8a4b2d, 0x2a2c30, 0xd8c3a0, 0xb8323a, 0xf0ece2]);
  return { ...look, ...extra };
}

// accessories: [shape, colour, which part of the body they follow]
const gear = {}, strapOn = {};   // strapOn: model -> how the helmet sits on it
const make = (name, build) => (gear[name] ??= build());
const MALE = /^(m\d|md\d|grab|guide|pk4|pk5|sw[56])/;
function worn(l) {
  const list = [];
  // men's heads in these models sit higher and further forward than women's
  const face = MALE.test(l.model) ? 'man' : 'woman';
  // women's heads are smaller and lower: their full helmet uses the lady fit too, or it perched on top like a bowl
  // every rider wears the open-face helmet (the user's call, 2026-12-19); the roomier "snug" fit for men, the lady fit for women
  if (l.hat === 'helmet') {
    const fits = l.child ?? (l.open || face === 'woman' ? 'lady' : 'snug'), colour = l.helmet ?? l.accent;
    list.push([make('helmetshell', helmetShell), colour, fits, shellPaint], [make('helmettrim', () => helmetTrim(undefined, false)), W, fits], [make('strap:' + l.model, noMask), W, 'skin']);
    strapOn[l.model] = fits;
    if (l.visor) list.push([make('visor' + l.visor, () => helmetVisor(l.visor === 'up')), VISOR_TINTS[(colour >> 3) % VISOR_TINTS.length], fits, visorGlass]);
    else list.push([make('helmetpeak', helmetPeak), W, fits]);
  }
  if (l.hat === 'cap') list.push([make('cap', CAP), l.helmet ?? l.accent, l.child ?? face]);
  if (l.hat === 'nonla') list.push([make('nonla', HAT.nonla), W, l.child ?? (face === 'woman' ? 'woman' : 'head')]);   // women's heads are lower: the hat sat above the hair
  if (l.grab) list.push([make('helmetlogo', HELMET_LOGO), W, 'snug', logo()]);
  if (l.grab === 'driver') list.push([make('backlogo', BACK_LOGO), W, 'torso', logo()]);
  if (l.hat === 'visor') list.push([make('visor', VISOR), l.helmet ?? W, face]);
  if (l.mask) list.push([make('mask:' + l.model, noMask), l.mask, 'skin']);   // cut to this model's own face when it arrives (ready)
  if (l.shades) list.push([make('shades', SHADES), W, face]);
  if (l.shoulderBag && !l.backpack) list.push([make('shoulderbag', SHOULDER_BAG), l.shoulderBag, 'torso']);
  if (l.backpack) list.push([make('backpack', BACKPACK), l.accent, 'torso']);
  if (l.foodBox) list.push([make('foodbox', FOOD_BOX), l.foodBox, 'torso']);
  if (l.camera) list.push([make('camera', CAMERA), 0xc4c7cb, 'torso']);
  return list;
}
// the code-made hats sit a little higher and further forward on these heads
const FIT = { head: new THREE.Matrix4().makeTranslation(0, 0.07, 0.022), 
  // things worn on the face and brow, measured on the models
  man: new THREE.Matrix4().makeTranslation(0, 0, 0.016),
  woman: new THREE.Matrix4().makeTranslation(0, 1.665 - 0.07, -0.038).scale(new THREE.Vector3(0.92, 0.92, 0.92)).multiply(new THREE.Matrix4().makeTranslation(0, -1.665, 0)),
  // the open helmet is a little roomier, so no hair pokes through
  snug: new THREE.Matrix4().makeTranslation(0, 1.665 + 0.066, 0.016).scale(new THREE.Vector3(1.08, 1.08, 1.08)).multiply(new THREE.Matrix4().makeTranslation(0, -1.665, 0)),
  // sits lower on the women's smaller heads
  lady: new THREE.Matrix4().makeTranslation(0, 1.665 + 0.038, 0.002).scale(new THREE.Vector3(1.07, 1.07, 1.07)).multiply(new THREE.Matrix4().makeTranslation(0, -1.665, 0)),
  // children's heads are lower (and the boys' a touch further forward)
  girl: new THREE.Matrix4().makeTranslation(0, 1.665 - 0.232, 0.02).scale(new THREE.Vector3(1.02, 1.02, 1.02)).multiply(new THREE.Matrix4().makeTranslation(0, -1.665, 0)),
  boy: new THREE.Matrix4().makeTranslation(0, 1.665 - 0.232, 0.07).scale(new THREE.Vector3(1.02, 1.02, 1.02)).multiply(new THREE.Matrix4().makeTranslation(0, -1.665, 0)),
  torso: new THREE.Matrix4(), skin: new THREE.Matrix4() };

const X_AXIS = new THREE.Vector3(1, 0, 0);
// moving poses are a row of frames, and the phase (radians) picks one
const FRAMES = { walk: 8, aero: 24, play: 2 };
const BAKED = new WeakSet();
const frameOf = (pose, phase) => { const n = FRAMES[pose]; return ((Math.floor((phase / (Math.PI * 2)) * n) % n) + n) % n; };

// a soft dark patch where the feet meet the ground
const FEET = new Set(['stand', 'walk', 'phone', 'crossed', 'cook', 'aero', 'play', 'wave', 'cheer']);
function contactShadow() {
  const map = canvasTexture(64, 64, (c) => {
    const fill = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    fill.addColorStop(0, 'rgba(0,0,0,0.55)');
    fill.addColorStop(0.45, 'rgba(0,0,0,0.3)');
    fill.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = fill;
    c.fillRect(0, 0, 64, 64);
  }, { repeat: false });
  return [new THREE.PlaneGeometry(0.85, 0.7).rotateX(-Math.PI / 2).translate(0, 0.015, 0), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })];
}

// a little of each person's own colour as fill light, so faces stay clear in
// shade
function personShader(shader) {
  shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * 0.09;');
}
// for the exercise class: the instance colour goes on the bright top only
function topShader(shader) {
  personShader(shader);
  shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `{
  vec3 c = diffuseColor.rgb;
  float pink = step(c.g * 2.0, c.r) * step(c.g * 1.25, c.b);
  float teal = step(c.r * 2.5, c.g) * step(c.r * 2.5, c.b);
  diffuseColor.rgb = mix(c, vColor.rgb * max(c.r, max(c.g, c.b)), max(pink, teal));
}`);
}

const nod = new THREE.Euler(), sway = new THREE.Matrix4();
const body = new THREE.Matrix4(), part = new THREE.Matrix4(), size = new THREE.Vector3(), at = new THREE.Vector3(), tint = new THREE.Color();

export class Crowd {
  constructor() {
    this.people = [];
    this.shapes = new Map(); // "model/pose/detail" -> { mesh, head, torso }
  }

  // place(t) returns { matrix, phase }
  add(look, place) {
    const feet = (FEET.has(look.pose ?? 'stand') || look.pose === 'ground') ? new THREE.Matrix4() : null;

    this.people.push({ look, place, worn: worn(look), feet });
  }

  build() {
    this.people = this.people.filter((p) => !spare(p.look, p.place(0).matrix));   // a few fewer in crowded corners (quietSpots.js)
    this.group = new THREE.Group();
    this.group.userData.walkers = this.people.map(p => p.feet).filter(Boolean);
    this.group.userData.noMirror = true;

    const count = new Map();
    const skins = new Map();
    for (const p of this.people) for (const [g, , , material = solid] of p.worn) {
      count.set(g, (count.get(g) ?? 0) + 1);
      skins.set(g, material);
    }
    this.gear = new Map([...count].map(([g, n]) => [g, this.instanced(g, skins.get(g), n)]));
    for (const p of this.people) {
      for (const [g, color] of p.worn) {
        const mesh = this.gear.get(g);
        mesh.setColorAt(mesh.count++, new THREE.Color(color));
      }
    }

    const [patch, dark] = contactShadow();
    this.shadows = this.instanced(patch, dark, this.people.length);
    this.shadows.castShadow = this.shadows.receiveShadow = false;

    // each model downloads only when the camera comes within WAKE metres of someone who wears it, so a first visit
    // fetches the people near the start and the rest arrive as you fly toward them
    const pill = document.getElementById('peoplepill');
    const manager = new THREE.LoadingManager();
    manager.onStart = () => { if (pill) pill.style.opacity = '1'; };
    // (no count: the total grows as you move about, so it read as loading that never ends)
    manager.onLoad = () => { if (pill) pill.style.opacity = '0'; };
    const loader = new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder);
    const dir = 'people_small';   // meshopt copies; the uncompressed originals are kept in assets-src/people-originals
    this.wanted = new Set();      // models someone is close to
    this.started = new Set();
    this.loaded = new Set();
    this.dist = new Map();        // model -> distance of the nearest person who wears it (this frame), so the nearest people download first
    this.queue = [];
    this.pump = async () => {
      if (this.pumping) return;
      this.pumping = true;
      while (this.queue.length) {
        // the model with the nearest person goes next, so what is on screen arrives before what is far away
        let pick = 0, nearest = Infinity;
        this.queue.forEach((m, i) => { const d = this.dist.get(m) ?? Infinity; if (d < nearest) { nearest = d; pick = i; } });
        const model = this.queue.splice(pick, 1)[0], url = `/models/${dir}/${model}.glb`;
        try {
          const buffer = await fetch(url + PACKED).then((r) => r.arrayBuffer());
          // unpack one at a time with a pause between, so decoding never freezes the page
          const scene = await new Promise((done, fail) => loader.parse(buffer, '', (gltf) => done(gltf.scene), fail));
          const pictures = new Set(); scene.traverse((o) => { if (o.material?.map) pictures.add(o.material.map); });
          for (const map of pictures) { map.anisotropy = 16; await softUpload(map); }
          this.ready(model, scene);
        } catch (e) { console.warn('people model failed', model); }
        this.loaded.add(model);
        manager.itemEnd(url);
        await new Promise((r) => setTimeout(r, 16));
      }
      this.pumping = false;
    };
    this.wake = () => {
      for (const model of this.wanted) {
        if (this.started.has(model)) continue;
        this.started.add(model);
        manager.itemStart(`/models/${dir}/${model}.glb`);
        this.queue.push(model);
      }
      this.wanted.clear();
      this.pump();
    };
    return this.group;
  }

  instanced(geometry, material, capacity) {
    const mesh = new THREE.InstancedMesh(geometry, material, capacity);
    mesh.userData.moving = true;   // people walk about: Play does not treat them as posts
    mesh.count = 0;
    mesh.castShadow = !material.transparent || material.alphaTest > 0;   // a clear visor throws no shadow
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    this.group.add(mesh);
    return mesh;
  }

  ready(model, scene) {
    const mine = this.people.filter((p) => p.look.model === model);
    for (const node of scene.children) {
      const [pose, detail] = node.name.split('_');
      const capacity = mine.filter((p) => (p.look.pose ?? 'stand') === pose.replace(/(walk|aero|play)\d+/, '$1')).length;
      if (!capacity) continue;
      // compressed files keep the pose's scale and offset on the node: bake them into float positions
      const geo = node.geometry, pos = geo.attributes.position;
      // a geometry shared by two nodes (hi/lo, or two frames) must be baked once: baking it again lifted girls 0.87 m into the air and shrank them
      if (!BAKED.has(geo) && (!(pos.array instanceof Float32Array) || !node.matrix.equals(new THREE.Matrix4()))) {
        BAKED.add(geo);
        const f = new Float32Array(pos.count * 3);
        for (let i = 0; i < pos.count; i++) { f[i * 3] = pos.getX(i); f[i * 3 + 1] = pos.getY(i); f[i * 3 + 2] = pos.getZ(i); }
        geo.setAttribute('position', new THREE.BufferAttribute(f, 3));
        node.updateMatrix();
        geo.applyMatrix4(node.matrix);
        node.position.set(0, 0, 0); node.scale.set(1, 1, 1); node.quaternion.identity(); node.updateMatrix();
      }
      // Reshape only the baked ground pose, once per detail level.
      const lean = new THREE.Matrix4();
      if (pose === 'ground') {
        const seated = node.geometry = geo.clone();
        const vertices = seated.attributes.position;
        const ease = THREE.MathUtils.smoothstep;
        const variation = model.charCodeAt(model.length - 1) % 3;
        for (let i = 0; i < vertices.count; i++) {
          const x = vertices.getX(i), y = vertices.getY(i), z = vertices.getZ(i);
          const side = Math.sign(x);
          if (z < -0.16 && y < 0.56) {
            // Relax elbows outward and turn fingertips along the lawn.
            const arm = ease(-z, 0.16, 0.27) * (1 - ease(y, 0.16, 0.56));
            const palm = 1 - ease(y, 0.045, 0.17);
            // Stagger the supporting hands and turn the palms out from the wrists.
            const support = (variation - 1) * side;
            const spread = 0.054 + 0.016 * support;
            const turn = palm * (0.28 + support * 0.12);
            const reach = Math.max(0, -z - 0.36);
            vertices.setX(i, x + side * arm * (spread + palm * 0.048 + reach * Math.sin(turn)));
            vertices.setZ(i, z + arm * (0.11 - 0.035 * palm + side * 0.025 + 0.045 * support + reach * (1 - Math.cos(turn))));
            vertices.setY(i, Math.max(0, y - arm * Math.min(0.096, y * 0.81)));
          } else if (z > 0.16) {
            let h = y, forward = z;
            if (x < 0) {
              const angle = 1.08 * ease(z - y, 0.14, 0.46);
              const c = Math.cos(angle), s = Math.sin(angle);
              h = 0.08 + (y - 0.08) * c + (z - 0.36) * s;
              forward = 0.36 + (z - 0.36) * c - (y - 0.08) * s;
            }
            // Raise the original extended foot by its baked-in 5 cm sole offset.
            if (x >= 0) h += 0.05 * ease(z, 0.42, 0.74);
            // Vary knee flexion without lifting the heel.
            const bend = (side === 1 ? variation : 2 - variation) * 0.055;
            const knee = ease(forward, 0.16, 0.46) * (1 - ease(forward, 0.46, 0.82));
            vertices.setY(i, Math.max(0, h + bend * knee));
            vertices.setZ(i, forward - bend * 0.28 * ease(forward, 0.16, 0.82));
          }
        }
        // Straighten some torsos about the hips. Blend to fixed hands and legs.
        const pitch = [0.035, 0.18, 0.32][variation];
        const twist = [0.08, -0.13, 0.04][variation];
        lean.makeTranslation(0, 0.15, 0).multiply(new THREE.Matrix4().makeRotationY(twist))
          .multiply(new THREE.Matrix4().makeRotationX(pitch))
          .multiply(new THREE.Matrix4().makeTranslation(0, -0.15, 0));
        const point = new THREE.Vector3(), target = new THREE.Vector3();
        for (let i = 0; i < vertices.count; i++) {
          point.fromBufferAttribute(vertices, i);
          target.copy(point).applyMatrix4(lean);
          point.lerp(target, ease(point.y, 0.14, 0.52));
          vertices.setXYZ(i, point.x, point.y, point.z);
        }
        seated.deleteAttribute('normal');
        seated.computeVertexNormals();
        seated.computeBoundingSphere();
      }
      if (pose === 'ride' || pose === 'call') { node.geometry = geo.clone(); lean.copy(gripHands(node.geometry, /^(grab|pj)/.test(model) ? 'grab' : 'vespa')); }
      const material = node.material;
      material.transparent = false;
      material.depthWrite = true;
      material.alphaTest = 0.5; // hair edges are cut out
      material.side = THREE.DoubleSide;
      material.map.anisotropy = 16;
      const tops = mine.some((p) => p.look.shirt !== undefined);
      material.onBeforeCompile = tops ? topShader : personShader;
      material.customProgramCacheKey = () => (tops ? 'person-top' : 'person');
      const body3d = this.instanced(node.geometry, material, capacity);
      if (detail !== 'hi') body3d.castShadow = false;   // far people keep their soft blob shadow only: ~420 meshes no longer redraw into the shadow map
      const mask = detail === 'hi' && gear['mask:' + model] && this.gear.get(gear['mask:' + model]);
      const strap = detail === 'hi' && gear['strap:' + model] && this.gear.get(gear['strap:' + model]);
      if (strap) strap.geometry = chinStrap(model, node.geometry, new THREE.Matrix4().fromArray(node.userData.head).premultiply(lean), FIT[strapOn[model]]) ?? strap.geometry;
      if (mask) mask.geometry = faceMask(model, node.geometry, new THREE.Matrix4().fromArray(node.userData.head).premultiply(lean)) ?? mask.geometry;
      this.shapes.set(`${model}/${pose}/${detail}`, {
        mesh: body3d,
        head: new THREE.Matrix4().fromArray(node.userData.head).premultiply(lean),
        torso: new THREE.Matrix4().fromArray(node.userData.torso).premultiply(lean),
      });
    }
    // Model and pose are fixed when the crowd is built. Resolve both detail
    // levels once when the model arrives, keeping missing frames undefined.
    const poses = new Map();
    for (const person of mine) {
      const pose = person.look.pose ?? 'stand';
      if (!poses.has(pose)) {
        const frames = Array.from({ length: FRAMES[pose] ?? 1 }, (_, i) => {
          const key = `${model}/${FRAMES[pose] ? pose + i : pose}`;
          return { hi: this.shapes.get(key + '/hi'), lo: this.shapes.get(key + '/lo') };
        });
        poses.set(pose, frames);
      }
      person.frames = poses.get(pose);
    }
  }

  update(t) {
    for (const shape of this.shapes.values()) shape.mesh.count = 0;
    for (const mesh of this.gear.values()) mesh.count = 0;
    this.shadows.count = 0;
    this.dist.clear();
    // colours of accessories were set in this same order, so keep it
    for (const person of this.people) {
      const { matrix, phase = 0 } = person.place(t);
      const look = person.look;
      body.copy(matrix);
      if (person.talk) body.multiply(sway.makeRotationFromEuler(nod.set(0.022 + 0.022 * Math.sin(t * 5.3), 0.09 * Math.sin(t * 1.9), 0.014 * Math.sin(t * 2.7))));   // someone speaking (chatter.js)
      body.scale(size.setScalar(look.scale));
      const away = at.setFromMatrixPosition(body).distanceTo(eye);
      const detail = away < NEAR ? 'hi' : 'lo';
      if (away < WAKE) {
        if (!this.started.has(look.model)) this.wanted.add(look.model);
        if (!this.loaded.has(look.model) && away < (this.dist.get(look.model) ?? Infinity)) this.dist.set(look.model, away);
      }
      const frames = person.frames;
      const shape = frames?.[frames.length === 1 ? 0 : frameOf(look.pose, phase)]?.[detail];
      if (person.feet) {
        if (shape) person.feet.copy(matrix);
        else person.feet.makeTranslation(0, -10000, 0);
      }
      if (shape) {
        if (look.shirt !== undefined) shape.mesh.setColorAt(shape.mesh.count, tint.set(look.shirt));
        shape.mesh.setMatrixAt(shape.mesh.count++, body);
        if (FEET.has(look.pose ?? 'stand') && !look.noShadow) this.shadows.setMatrixAt(this.shadows.count++, body);
      }
      for (const [g, , follows] of person.worn) {
        const mesh = this.gear.get(g);
        part.copy(body);
        if (shape) part.multiply(shape[follows === 'torso' ? 'torso' : 'head']).multiply(FIT[follows]);
        else part.makeScale(0, 0, 0);   // no body drawn yet (still loading): no hat or glasses floating on their own
        mesh.setMatrixAt(mesh.count++, part);
      }
    }
    if (this.wanted.size && !hold.on) this.wake();
    for (const { mesh } of this.shapes.values()) {
      mesh.visible = mesh.count > 0;
      uploadActive(mesh.instanceMatrix, mesh.count);
      if (mesh.instanceColor) uploadActive(mesh.instanceColor, mesh.count);
    }
    uploadActive(this.shadows.instanceMatrix, this.shadows.count);
    for (const mesh of this.gear.values()) mesh.instanceMatrix.needsUpdate = true;
  }
}

// Hands on the handlebar. The stored riding pose ends with open hands held side-on a little short of the grips, so for riders the
// upper body leans in a touch, the forearm carries the hand to the grip, the palm rolls down and the fingers close round it.
const GRIP = { vespa: [0.31, 1.13, 0.42], grab: [0.29, 1.067, 0.425] };
export function gripHands(geo, kind) {
  const g = GRIP[kind], P = geo.attributes.position, S = THREE.MathUtils.smoothstep, n0 = geo.attributes.normal, N = new Float32Array(P.count * 3);
  const p = new THREE.Vector3(), q = new THREE.Vector3(), n = new THREE.Vector3(), far = [0, 0];
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (y > 1.02 && Math.abs(x) > 0.1 && Math.abs(x) < 0.4) far[x > 0 ? 0 : 1] = Math.max(far[x > 0 ? 0 : 1], z); }
  const tilt = THREE.MathUtils.clamp((0.44 - Math.max(...far)) * 1.3, 0, 0.14);
  const lean = new THREE.Matrix4().makeTranslation(0, 0.92, -0.24).multiply(new THREE.Matrix4().makeRotationX(tilt)).multiply(new THREE.Matrix4().makeTranslation(0, -0.92, 0.24));
  for (let i = 0; i < P.count; i++) {
    p.fromBufferAttribute(P, i); n.fromBufferAttribute(n0, i);
    const w = S(p.y, 0.93, 1.06); q.copy(p).applyMatrix4(lean); p.lerp(q, w); n.applyAxisAngle(X_AXIS, tilt * w);
    P.setXYZ(i, p.x, p.y, p.z); n.toArray(N, i * 3);
  }
  for (const s of [1, -1]) {
    let tip = 0; for (let i = 0; i < P.count; i++) { const x = P.getX(i) * s; if (P.getY(i) > 1.0 && x > 0.1 && x < 0.4) tip = Math.max(tip, P.getZ(i)); }
    if (tip < 0.3) continue;                                                        // this hand is busy (a phone at the ear)
    const wrist = tip - 0.175, knuckle = tip - 0.112, xs = [], ys = [];
    for (let i = 0; i < P.count; i++) { const z = P.getZ(i), x = P.getX(i) * s; if (Math.abs(z - knuckle + 0.01) < 0.022 && x > 0.08 && x < 0.4 && P.getY(i) > 1.0) { xs.push(x); ys.push(P.getY(i)); } }
    if (!xs.length) continue;
    const mid = (a) => (Math.min(...a) + Math.max(...a)) / 2, xc = mid(xs), yc = mid(ys), R = 0.03;
    const dx = g[0] - xc, dy = g[1] + R - yc, dz = g[2] - knuckle;
    for (let i = 0; i < P.count; i++) {
      p.fromBufferAttribute(P, i); const x = p.x * s;
      if (x < 0.02 || p.z < wrist - 0.36 || p.y < 0.95) continue;
      const w = S(p.z, wrist - 0.36, wrist - 0.02) * S(p.y, 0.96, 1.03) * (p.z > wrist - 0.12 ? S(x, 0.05, 0.09) : S(x, 0.1, 0.16));
      if (!w) continue;
      n.fromArray(N, i * 3); n.x *= s;
      const roll = S(p.z, wrist - 0.16, wrist + 0.03) * 1.35, c = Math.cos(roll), k = Math.sin(roll);
      const ax = x - xc, ay = p.y - yc; let nx = xc + ax * c - ay * k, ny = yc + ax * k + ay * c, nz = p.z;
      n.set(n.x * c - n.y * k, n.x * k + n.y * c, n.z);
      if (nz > knuckle) { const a = Math.min(2.9, (nz - knuckle) / R), h = R + (ny - yc); ny = yc - R + h * Math.cos(a); nz = knuckle + h * Math.sin(a); n.applyAxisAngle(X_AXIS, a); }
      P.setXYZ(i, s * (nx + dx * w), ny + dy * w, nz + dz * w); n.x *= s; n.toArray(N, i * 3);
    }
  }
  geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); P.needsUpdate = true; geo.computeBoundingSphere();
  return lean;
}
