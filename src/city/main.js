import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { setupSky, setupEffects } from './look.js';
import { buildWater } from './water.js';
import { buildFar } from './far.js';
import { decor } from './decor.js';
import { ROAD } from './layout.js';
import { buildBank } from './bank.js';
import { buildBridge, tintBridge } from './bridge.js';
import { roadLights } from './roadlight.js';
import { tallPosts } from './tallposts.js';
import { buildLife } from './life.js';
import { removeTreesUnderSlabs } from './treefix.js';
import { buildPostcard } from './postcard.js';
import { eye, hold } from './people.js';
import { buildDetails } from './details.js';
import { buildGarden, GARDEN } from './garden.js';
import { buildNature } from './nature.js';
import { buildCarpet } from './carpet.js';
import { updateFarCopies } from './kit.js';
import { buildWildlife } from './wildlife.js';
import { windTime } from './plants.js';
import { stirPool } from './residence.js';
import { makeRider, GROUND_WIDE } from './rider.js';

// 1 unit = 1 metre. x = east, z = south, y = up. Land is y = 0.

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); // sharp enough on a Retina screen, 44% fewer pixels than 2x
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false; // refreshed every other frame
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, 1, 1, 7000);
// in the garden you may crouch among the flowers; elsewhere stay above the ground
const floorAt = () => (rider.on ? 0.25 : Math.hypot(camera.position.x - GARDEN.x, camera.position.z - GARDEN.z) < 26 || current === 'wharfgate' || current === 'wharfwalk' || current === 'grab' || current === 'dog' || current === 'aerobics' || current === 'funpark' ? 0.9 : current === 'taxi' || current === 'pier' ? -0.8 : current === 'cafe' || current === 'park' || current === 'temple' || current === 'highlands' || current === 'katinat' || current === 'lar' || current === 'meadow' ? 0.9 : 3);
camera.layers.enable(1); // the pond grass
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.62; // lets you look up at the tower
controls.minDistance = 1.2;
// hold Control to spin a full turn round whatever you are looking at
controls.autoRotateSpeed = 6; // about one turn a minute
addEventListener('keydown', (e) => { if (e.key === 'Control') controls.autoRotate = true; });
addEventListener('keyup', (e) => { if (e.key === 'Control') controls.autoRotate = false; });
addEventListener('blur', () => { controls.autoRotate = false; });
controls.maxDistance = 1600;

const sky = setupSky(renderer, scene);
const effects = setupEffects(renderer, scene, camera);

// first-screen progress: each stage paints before the next heavy build blocks the page
const bar = document.getElementById('loadbar'), pct = document.getElementById('loadpct'), msg = document.getElementById('loadmsg');
const breathe = () => new Promise((r) => setTimeout(r, 0));   // lets the browser paint and animate between the big pieces
const stage = (p, text) => {
  document.getElementById('loading')?.style.setProperty('--p', p);
  // the bar creeps by itself (a CSS animation the browser keeps running while the page is busy), so it never stops and goes;
  // the stages only change the words, and 'Ready' finishes it
  if (bar) {
    msg.textContent = text;
    if (p >= 1) {
      const now = getComputedStyle(bar).transform;
      bar.style.transform = now; bar.style.animation = 'none';
      void bar.offsetWidth;
      bar.style.transition = 'transform .6s ease-out'; bar.style.transform = 'scaleX(1)';
    }
  }
  return new Promise((r) => { requestAnimationFrame(() => setTimeout(r, 0)); setTimeout(r, 80); });
};
await stage(0.15, 'Reading the map…');
const map = await (await fetch('/data/bason.json')).json();
await stage(0.35, 'Laying the river and bridge…');
const water = buildWater(4400);
await breathe();
const bank = buildBank();
await breathe();
const bridge = buildBridge(map);
await breathe();
await stage(0.5, 'Planting the riverside…');
const life = buildLife(bridge, bank.seats);
await breathe();
const extras = decor(map, ROAD); // lamps, flowers and blossom where they suit
scene.add(extras.group);
await breathe();
const postcard = buildPostcard();
await breathe();
const details = buildDetails();
await breathe();
await stage(0.7, 'Building the shops and plaza…');
const garden = buildGarden();
await breathe();
const wild = buildNature();
const carpet = buildCarpet(map); // real grass blades on the park and riverside lawns round the camera
await breathe();
const zoo = buildWildlife(map); // egrets, swans, deer and a flower meadow
await breathe();
scene.add(zoo.group);
await stage(0.95, 'Raising the city…');
const far = await buildFar(map);
{ // the water only needs to cover the cropped ground, not a 4400 m square
  const b = far.userData.bounds, w = b.x1 - b.x0, d = b.z1 - b.z0;
  water.mesh.scale.set(w / 4400, d / 4400, 1);
  water.mesh.position.x = (b.x0 + b.x1) / 2;
  water.mesh.position.z = (b.z0 + b.z1) / 2;
}
scene.add(water.mesh, far, bank.group, bridge.group, life.group, postcard.group, details.group, garden.group, wild.group, carpet.group);
scene.add(tallPosts(), roadLights(map));
removeTreesUnderSlabs(scene);

// walk or ride at eye height (see rider.js). It takes over the camera only when you press W A S D, the arrows or drag;
// until then every view looks exactly as it always did
let groundKind = null;      // 'walk' or 'bike' while the current view is one you can step into, else null
let wantEngage = false;     // set when you press Walk or Bike: take the ground as soon as the camera has arrived
let touring = null;         // the tour's timer
const rider = makeRider({
  camera, controls, scene, canvas: renderer.domElement, bounds: far.userData.bounds,
  wants: () => (touring === null && !flight ? groundKind : null),
  engaged: () => { flight = null; wantEngage = false; },
});

// a spot measured inside the garden, turned into world metres
const inGarden = (x, y, z) => [GARDEN.x + x * Math.cos(GARDEN.ry) + z * Math.sin(GARDEN.ry), y, GARDEN.z - x * Math.sin(GARDEN.ry) + z * Math.cos(GARDEN.ry)];

// [camera position, point it looks at, width of view in degrees]
const VIEWS = {
  drone: [[6, 138, 372], [114, 34, 90], 62],      // main view
  postcard: [postcard.eye.toArray(), postcard.look.toArray(), 81],
  bird: [[-190, 430, 470], [80, 0, 70], 62],
  street: [[96, 16, 214], [168, 6, 160], 66],     // over the riverside walk
  bridge: [[-65, 20, -19.5], [75, 36, 53], 72],     // on the deck, looking at the tower
  river: [[-80, 7, 232], [88, 40, 60], 72],       // from a boat
  top: [[130, 620, 101], [130, 0, 100], 62],
  close: [[144, 3.5, 215.9], [139.3, 1.15, 211.5], 56],  // people and the food truck
  detail: [[146.45, 3.1, 212.05], [143.6, 0.7, 209.4], 56], // the cat and the birds
  garden: [[238.6, 5.4, -10], [219, 2.2, -2.9], 70],        // the lotus pond, toward the tower
  tulips: [inGarden(-2.4, 1.28, 12.25), inGarden(-4.6, 0.7, 10), 52],
  pavilion: [inGarden(3.2, 2.4, 11.6), inGarden(9.1, 2.7, 2.5), 66],
  grab: [...life.grabView, 52],               // the motorbike taxi by the kerb
  dog: [...life.dogView, 48],                 // pyjamas, and a dog on the back seat
  aerobics: [...life.aerobicsView, 50],       // the morning exercise class
  bus: [...life.busView, 62],                 // the sightseeing bus at its stop
  djoy: [...life.djoyView, 62],               // the pickleball courts, as in the aerial photos
  pier: [...life.pierView, 60],               // the waterbus station from over the river
  cafe: [...life.cafeView, 66],               // on the café deck beside the water
  stage: [[84, 36, 332], [172, 2, 384], 64],   // the Riverstage park behind the café
  highlands: [[148, 5.2, 350.5], [172, 3.4, 347.5], 60],
  katinat: [[142.5, 5.2, 333.5], [166, 3.9, 323.5], 60],
  lar: [[139, 4.8, 384], [162, 3, 389], 60],
  park: [[60, 7.5, 428], [8, 0, 492], 66],     // over the sunflowers to the city
  temple: [[82, 5.2, 480], [108, 5.2, 475.6], 62], // before the village temple's gate
  expo: [[190, 7, 410], [252, 15, 452], 66],     // the City Planning Exhibition Center
  meadow: [[313, 6.5, -77], [335, 0, -97], 64], // swans, deer and flowers in the park
  lawn: [[280, 3.2, 120], [300, 0.4, 82], 60],     // eye height on the park lawn (glasshouse-recipe checks)
  walk: [[116, 1.7, 160], [146, 1.3, 100], 62],     // eye height on the Thủ Thiêm riverside walk
  quay: [[96, 2.2, 124], [146, 1.5, 120], 62],     // from the water, looking at the Thủ Thiêm bank
  kimngan: [[-321, 1.8, 475], [-334, 3, 435], 60],
  rampview: [[-225, 7.2, 145], [-265, 2, 289], 54],
  redroad: [[-276, 7, 334], [-309, 0, 485], 58],
  ferryfront: [[-252, 6, 786], [-297, 1, 745], 55],
  pierthree: [[-273, 8, 941], [-317, 0, 904], 56],
  harbourroad: [[-274, 94, 842], [-318, 0, 765], 56],
  wharfwalk: [[-217.55, 2.16, 282.7], [-211.9, 2.1, 240.7], 64],
  wharfgate: [[-243.4, 1.95, 259.5], [-232, 1.1, 262.6], 62],
  wharf: [[-154, 64, 267], [-219, 0, 253], 55],
  everyhalf: [[-251, 1.75, 181], [-262, 3.55, 178.3], 53],
  d1walk: [[-290, 1.7, 770], [-280, 1.2, 715], 62], // eye height on the District 1 promenade
  d1bank: [[-262, 1.7, 690], [-286, 1.0, 640], 62],  // eye height on the District 1 lawns by the promenade
  d1north: [[-300, 1.8, 960], [-318, 1.0, 910], 62],  // eye height near the flagpole and Pier 3
  d1wall: [[-268, 2.5, 716], [-280, -1.2, 703], 55],     // close on the District 1 river wall, a ladder, rings and a drain
  opera: [[176, 62, 236], [312, 40, 280], 62],    // The Opera Residence from over the courts
  skyled: [[-62, 24, 522], [56, 15, 628], 58],   // SKY LED Thủ Thiêm
  funpark: [...life.tunnelView, 64],          // the D-Joy light tunnel
  taxi: [[16, 5.2, 19], [0, 2.0, 0], 56],     // beside the river taxi (measured from the boat)
  galleria: [[322, 40, 20], [430, 24, 96], 62], // The Galleria Residence from the riverside park
};
// the words shown for each view: [title, two short lines]
const STORIES = {
  galleria: ['The Galleria\nResidence', 'Three twelve-storey towers over a glass base,\nsteps of green and a pool above the court.'],
  taxi: ['By river\ninstead', 'The yellow boat slips past the towers\nwhile the roads sit full.'],
  djoy: ['Game on\nat D-Joy', 'Eleven blue courts under the floodlights,\nright beside the bridge.'],
  temple: ['The old\nvillage temple', 'Red tiles, two ridge dragons\nand a quiet courtyard.'],
  expo: ['Tomorrow\'s city\non display', 'Two leaning silver wings\nof the planning exhibition centre.'],
  skyled: ['Lights across\nthe river', 'SKY LED Thủ Thiêm,\nfacing District 1.'],
  park: ['Sunflowers\nby the river', 'A whole field of yellow,\nlooking across at the towers.'],
  stage: ['One stage,\nmany nights', 'The round hall, its wide plaza\nand a garden of carved stone.'],
  highlands: ['Coffee on\nthe plaza', 'A round glass café,\nred umbrellas and slow afternoons.'],
  katinat: ['Golden\ntea house', 'Rings of warm light\nand silver tables by the road.'],
  lar: ['Pink light\nafter dark', 'An izakaya under red curtains,\na mirror above the bar.'],
  cafe: ['Coffee by\nthe water', 'Little lights in the trees,\nand the whole city across the river.'],
  pier: ['Next stop,\nThủ Thiêm', 'Down the gangway to the floating dock,\nwhere the yellow boat is waiting.'],
  funpark: ['Under the\nlights', 'Stalls, folding chairs and rides\nwait for the evening crowd.'],
  bus: ['Hop on,\nhop off', 'Two floors, open on top,\nwith the whole city to see.'],
  grab: ['A ride\nacross town', 'Green jacket, green helmet,\none quick call before leaving.'],
  meadow: ['Where the park\ngrows wild', 'Swans on the lotus pond,\ndeer in the flowers.'],
  opera: ['The Opera\nResidence', 'Two glass towers over a pool garden,\nlooking back across the river.'],
  aerobics: ['One, two,\nthree, four', 'Bright shirts, loud music,\nand the whole class keeps time.'],
  dog: ['Just popping\nto the market', 'Flowery pyjamas, a pink helmet\nand the dog comes too.'],
  tulips: ['White tulips\nin bloom', 'Hundreds of tulips,\none petal at a time.'],
  pavilion: ['A bell in\nthe garden', 'Red columns, painted beams\nand lanterns that sway.'],
  drone: ['A bridge over\nthe morning', 'Ba Son leans out across the Saigon River.\nBelow it, the city is already awake.'],
  postcard: ['A postcard\nfrom Saigon', 'Grass, flowers and one bending tree,\nwith the white cables behind them.'],
  bird: ['As the birds\nsee it', 'One river, two banks,\nand a single tower between them.'],
  street: ['Along the\nriverside', 'Barbecue tents, young trees\nand motorbikes heading home.'],
  bridge: ['Under the\nwhite cables', 'Six lanes climb toward the tower.\nOpened to the city in 2022.'],
  river: ['Slow water,\ntall city', 'Barges and water buses\ndrift past the piers.'],
  top: ['The shape\nof the bend', 'Streets, roofs and water,\nmeasured from the real map.'],
  close: ['A bowl by\nthe road', 'Bún bò Huế, served from\nthe back of a little orange truck.'],
  garden: ['The garden by\nthe river', 'An old banyan, a lotus pond\nand a path of warm stones.'],
  detail: ['The quiet\ncorner', 'A tabby on its rounds,\ntwo small birds on a pipe.'],
};
const story = document.getElementById('story');
function tell(name) {
  const words = STORIES[name];
  if (!words) return;
  story.classList.add('change');
  story.querySelector('h1').textContent = words[0];
  story.querySelector('p').textContent = words[1];
  story.offsetWidth; // restart the fade
  story.classList.remove('change');
}

let flight = null, wide = 62, current = 'drone';
let mode = 'drone';   // what the dock shows: drone | walk | bike | river
// Four ways to see the place. Drone and river keep the old orbit camera. Walk and bike put you on the ground (rider.js):
// a view at eye height (0.5 to 6 m up) is a place you can step into, a higher one is a place you fly over.
const RIVER = ['river', 'quay', 'taxi', 'wharf', 'ferryfront', 'pierthree', 'harbourroad'];
const ON_FOOT = new Set(['walk', 'street', 'close', 'detail', 'garden', 'tulips', 'pavilion', 'park', 'temple', 'lawn', 'cafe', 'highlands', 'katinat', 'lar', 'pier', 'grab', 'dog', 'aerobics', 'djoy', 'funpark', 'meadow', 'bridge', 'bus', 'rampview', 'redroad', 'wharfgate', 'wharfwalk', 'kimngan', 'everyhalf', 'd1walk', 'd1bank', 'd1north', 'd1wall']);
const kindOf = (v) => (RIVER.includes(v) ? 'river' : ON_FOOT.has(v) && VIEWS[v][0][1] >= 0.5 && VIEWS[v][0][1] < 6 ? 'ground' : 'drone');
const onGround = () => mode === 'walk' || mode === 'bike';
const shows = (v) => kindOf(v) === (onGround() ? 'ground' : mode);   // which places the bar lists
const ORDER = ['drone', 'walk', 'bike', 'river'];
// controller-style prompts: [keys, what they do]
const HINTS = {
  drone: [[['W', 'A', 'S', 'D'], 'Fly'], [['E', 'Q'], 'Up / down'], [['Shift'], 'Faster'], [['Drag'], 'Look'], [['Z'], 'Light'], [['[', ']'], 'Mode']],
  walk: [[['W', 'A', 'S', 'D'], 'Walk'], [['Shift'], 'Run'], [['Drag'], 'Look'], [['←', '→'], 'Turn'], [['↓'], 'Turn round'], [['[', ']'], 'Mode']],
  bike: [[['W'], 'Pedal'], [['S'], 'Brake'], [['A', 'D'], 'Steer'], [['Shift'], 'Sprint'], [['Drag'], 'Look round'], [['[', ']'], 'Mode']],
  river: [[['Drag'], 'Look'], [['Scroll'], 'Zoom'], [['Z'], 'Light'], [['[', ']'], 'Mode']],
};
const keysEl = document.getElementById('keys');
let hintTimer = 0, shownMode = null;
function showHint(ms = 11000) {
  keysEl.replaceChildren(...HINTS[mode].map(([keys, what]) => {
    const row = document.createElement('span');
    row.className = 'pr';
    for (const k of keys) { const c = document.createElement('kbd'); c.textContent = k; row.append(c); }
    row.append(what);
    return row;
  }));
  keysEl.classList.remove('gone');
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => keysEl.classList.add('gone'), ms);
}
function markMode() {
  for (const b of document.querySelectorAll('[data-mode]')) b.classList.toggle('on', b.dataset.mode === mode);
  for (const b of document.querySelectorAll('#bar [data-view]')) b.hidden = !shows(b.dataset.view);
  document.body.dataset.mode = mode;
  if (shownMode !== mode) { shownMode = mode; showHint(); }
}
function setMode(m) {
  stopTour();
  mode = m;
  if (onGround() && groundKind) {   // already on the ground: swap between walking and riding on the spot
    groundKind = m;
    rider.leave();
    wantEngage = true;
    markMode();
    return;
  }
  setView(m === 'river' ? 'river' : m === 'drone' ? 'drone' : 'walk');
  wantEngage = onGround();
}

// this view travels along with the boat
const boat = life.taxiBoat, wasAt = new THREE.Vector3(), moved = new THREE.Vector3();
const aboard = (offset) => new THREE.Vector3(...offset).applyQuaternion(boat.quaternion).add(boat.position);
function follow() {
  moved.subVectors(boat.position, wasAt);
  wasAt.copy(boat.position);
  if (current !== 'taxi') return;
  camera.position.add(moved);
  controls.target.add(moved);
  flight?.pos.add(moved);
  flight?.look.add(moved);
}
function setView(name, instant) {
  const kind = kindOf(name);
  mode = kind === 'ground' ? (mode === 'bike' ? 'bike' : 'walk') : kind;
  groundKind = kind === 'ground' ? mode : null;
  wantEngage = false;
  rider.leave();
  controls.enabled = !groundKind || touring !== null;   // on the ground the rider takes the mouse, not the orbit
  const aim = groundKind ? GROUND_WIDE : VIEWS[name][2];
  const place = name === 'taxi' ? aboard : (v) => new THREE.Vector3(...v);
  const pos = place(VIEWS[name][0]), look = place(VIEWS[name][1]);
  wasAt.copy(boat.position);
  if (instant) {
    camera.position.copy(pos);
    controls.target.copy(look);
    wide = aim;
    lens();
  } else {
    flight = { t: 0, from: camera.position.clone(), fromLook: controls.target.clone(), fromWide: wide, pos, look, wide: aim };
  }
  current = name;
  tell(name);
  for (const b of document.querySelectorAll('[data-view]')) if (b !== document.body) b.classList.toggle('on', b.dataset.view === name);
  document.querySelector('#bar button.on')?.scrollIntoView({ block: 'nearest', inline: 'center' }); // the bar is longer than a small window
  markMode();
}
function fly(dt) {
  if (!flight) return;
  flight.t = Math.min(1, flight.t + dt / 1.8);
  const k = flight.t * flight.t * (3 - 2 * flight.t);
  camera.position.lerpVectors(flight.from, flight.pos, k);
  controls.target.lerpVectors(flight.fromLook, flight.look, k);
  wide = THREE.MathUtils.lerp(flight.fromWide, flight.wide, k);
  lens();
  if (flight.t === 1) flight = null;
}
// keeps the same left-to-right view on any window shape
function lens() {
  const v = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(wide / 2)) / camera.aspect));
  camera.fov = THREE.MathUtils.clamp(v, 38, 80);
  camera.updateProjectionMatrix();
}
function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  lens();
  effects.resize(innerWidth, innerHeight);
}
addEventListener('resize', resize);
resize();

const names = Object.keys(VIEWS);
for (const b of document.querySelectorAll('[data-mode]')) b.onclick = () => setMode(b.dataset.mode);
markMode();   // light the right button at load, before any click
for (const b of document.querySelectorAll('button[data-view]')) b.onclick = () => { stopTour(); setView(b.dataset.view); };
const words = document.getElementById('words');
words.onclick = () => document.body.classList.toggle('quiet');
const nextView = (dir = 1) => {
  const list = touring ? names : names.filter((n) => shows(n) && document.querySelector(`#bar [data-view="${n}"]`));
  if (list.length) setView(list[(list.indexOf(current) + dir + list.length) % list.length]);
};

// the tour walks through every view on its own
const tour = document.getElementById('tour');
function stopTour() {
  if (touring === null) return;
  clearInterval(touring);
  touring = null;
  controls.enabled = !groundKind;
  tour.firstElementChild.textContent = 'Take the tour';
}
tour.onclick = () => {
  if (touring) return stopTour();
  touring = setInterval(() => nextView(), 7000);
  nextView();
  tour.firstElementChild.textContent = 'Stop the tour';
};
document.getElementById('next').onclick = () => { stopTour(); nextView(); };
document.getElementById('prev').onclick = () => { stopTour(); nextView(-1); };
addEventListener('keydown', (e) => {
  const name = { t: 'tulips', p: 'pavilion', g: 'grab', b: 'bus', j: 'dog', k: 'aerobics', r: 'taxi', f: 'djoy', n: 'funpark', h: 'pier', c: 'cafe', v: 'stage', l: 'highlands', o: 'katinat', m: 'lar', u: 'park', i: 'temple', x: 'expo', y: 'skyled' }[e.key] ?? names[e.key === '0' ? 9 : e.key - 1];
  if (!name || e.metaKey || e.ctrlKey) return;
  stopTour();
  setView(name);
});
controls.addEventListener('start', () => { flight = null; stopTour(); });

// W A S D move, E / Q up and down, Shift goes faster
const held = new Set();
const MOVE_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'ShiftLeft', 'ShiftRight', 'ArrowLeft', 'ArrowRight'];
addEventListener('keydown', (e) => !e.metaKey && !e.ctrlKey && MOVE_KEYS.includes(e.code) && held.add(e.code));
addEventListener('keyup', (e) => (e.key === 'Meta' ? held.clear() : held.delete(e.code)));
addEventListener('blur', () => held.clear());
const ahead = new THREE.Vector3(), step = new THREE.Vector3();
// look round on the spot: left / right arrows turn you, the down arrow turns you right round to look behind
const turn = (angle) => {
  flight = null;
  stopTour();
  const v = controls.target.clone().sub(camera.position);
  v.applyAxisAngle(new THREE.Vector3(0, 1, 0), angle);
  controls.target.copy(camera.position).add(v);
};
addEventListener('keydown', (e) => { if (e.code === 'ArrowDown' && !e.metaKey && !e.ctrlKey && !e.repeat) { e.preventDefault(); if (rider.on) rider.turnAround(); else turn(Math.PI); } });
function walk(dt) {
  const spin = held.has('ArrowLeft') - held.has('ArrowRight');
  if (spin) turn(spin * 1.8 * dt);
  const axis = (plus, minus) => held.has(plus) - held.has(minus);
  const f = axis('KeyW', 'KeyS'), s = axis('KeyD', 'KeyA'), u = axis('KeyE', 'KeyQ');
  if (!f && !s && !u) return;
  flight = null;
  stopTour();
  camera.getWorldDirection(ahead).setY(0).normalize();
  step.set(ahead.x * f - ahead.z * s, 0, ahead.z * f + ahead.x * s).setY(u).normalize();
  // faster when high up, slow and careful near the ground
  const fast = held.has('ShiftLeft') || held.has('ShiftRight') ? 3 : 1;
  step.multiplyScalar(THREE.MathUtils.clamp(camera.position.y * 0.8, 9, 220) * fast * dt);
  step.y = Math.max(step.y, floorAt() - camera.position.y);
  camera.position.add(step);
  controls.target.add(step);
}
const pointer = new THREE.Vector2();
renderer.domElement.addEventListener('pointermove', (e) => {
  pointer.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
  water.stir(pointer, camera);
  stirPool(pointer, camera);
});
// the time of day: three buttons at the top, or Z to go round them
const LIGHTS = ['day', 'sunset', 'night'];
let light = 'day', wantLight = 'day', fading = false;
const fade = document.getElementById('fade');
const FADE = { day: '#fff3d6', sunset: '#ff9a5a', night: '#070c26' };
function markLight(name) {
  document.body.dataset.light = name;
  document.getElementById('tod').style.setProperty('--i', LIGHTS.indexOf(name));
  for (const b of document.querySelectorAll('[data-light]')) b.classList.toggle('on', b.dataset.light === name);
}
function setLight(name) {   // instant: used at load and by the checks
  light = wantLight = name;
  sky.setMood(name);
  effects.setMood(name);
  markLight(name);
}
// from the buttons and Z: the screen washes into the new light, the switch happens under the wash (the sky and reflections rebuild there)
function changeLight(name) {
  markLight(name);
  wantLight = name;
  if (fading || name === light) return;
  fading = true;
  fade.style.setProperty('--c', FADE[name]);
  fade.classList.add('in');
  setTimeout(() => {
    setLight(wantLight);
    fade.classList.remove('in');
    setTimeout(() => { fading = false; if (wantLight !== light) changeLight(wantLight); }, 850);
  }, 340);
}
for (const b of document.querySelectorAll('[data-light]')) b.onclick = () => changeLight(b.dataset.light);
// [ and ] step back and forward through Drone, Walk, Bike and River (Ctrl is already the spin key, so no Ctrl combos)
addEventListener('keydown', (e) => {
  if ((e.key !== '[' && e.key !== ']') || e.metaKey || e.ctrlKey || e.altKey) return;
  setMode(ORDER[(ORDER.indexOf(mode) + (e.key === ']' ? 1 : -1) + ORDER.length) % ORDER.length]);
});
addEventListener('keydown', (e) => e.key === 'z' && !e.metaKey && !e.ctrlKey && changeLight(LIGHTS[(LIGHTS.indexOf(wantLight) + 1) % 3]));
const wanted = new URLSearchParams(location.search).get('light');
setLight(LIGHTS.includes(wanted) ? wanted : 'day');
const asked = new URLSearchParams(location.search).get('view');
life.update(0); // puts the boats on the river before a view looks for one
setView(VIEWS[asked] ? asked : 'drone', true);

// used by `npm run check` and for debugging: move the camera, pick a view or a light
window.__w = { THREE, renderer, scene, camera, effects, views: Object.keys(VIEWS), view: (name) => setView(name, true), light: setLight, mode: setMode, rider, look: (p, t, f = 40) => { flight = null; wide = f; camera.position.set(...p); controls.target.set(...t); lens(); controls.update(); } };
const clock = new THREE.Timer();
// draw calls decide the frame rate here (3.7k calls = 37 fps, 7.3k = 22 fps in the bird view), and in the far views about a fifth of all
// meshes are under 3 pixels across. Every 15 frames those are taken off the camera layer; they come back as soon as the camera nears.
const _sp = new THREE.Sphere();
const _hidden = new Set();
function shrinkSmall(cam) {
  const LIMIT = 0.0025; // world radius / distance: about 3.5 pixels across on a 800 px view at 60 degrees
  scene.updateMatrixWorld();
  scene.traverse((m) => {
    if (!m.isMesh || m.isSkinnedMesh || m.isReflector || m.userData.noShrink) return;
    const g = m.geometry; if (!g?.attributes?.position) return;
    let hide = false;
    if (m.frustumCulled && (m.visible)) {
      if (m.isInstancedMesh) { if (!m.boundingSphere) m.computeBoundingSphere(); _sp.copy(m.boundingSphere); }
      else { if (!g.boundingSphere) g.computeBoundingSphere(); _sp.copy(g.boundingSphere); }
      _sp.applyMatrix4(m.matrixWorld);
      // a sphere under 5 cm is a mesh moved by its shader, not a small thing
      hide = _sp.radius > 0.05 && _sp.radius / Math.max(1, cam.position.distanceTo(_sp.center)) < LIMIT;
    }
    if (hide) { if (m.layers.test(cam.layers)) { m.layers.disable(0); _hidden.add(m); } }
    else if (_hidden.has(m)) { m.layers.enable(0); _hidden.delete(m); }
  });
}
// compass tape: one tick every 15 degrees, a letter every 45, slid sideways by the heading
const tape = document.querySelector('#compass .tape'), kmhEl = document.getElementById('kmh'), gaugeEl = document.getElementById('gaugeVal'), PX = 2.4;
for (let a = -180; a <= 540; a += 15) {
  const n = ((a % 360) + 360) % 360, i = document.createElement('i');
  i.style.left = (a + 180) * PX + 'px';
  if (n % 45 === 0) {
    i.className = 'm';
    const b = document.createElement('b');
    b.textContent = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' }[n];
    if (n === 0) b.className = 'n';
    b.style.left = (a + 180) * PX + 'px';
    tape.append(b);
  }
  tape.append(i);
}
// altitude ladder (drone view): a tick every 10 m, a number every 50 m, slid by the camera height
const altTape = document.querySelector('#alt .tape'), altEl = document.getElementById('altnum'), PY = 1.6, ALT_TOP = 700;
for (let a = 0; a <= ALT_TOP; a += 10) {
  const i = document.createElement('i');
  i.style.top = (ALT_TOP - a) * PY + 'px';
  if (a % 50 === 0) {
    i.className = 'm';
    const b = document.createElement('b');
    b.textContent = a;
    b.style.top = (ALT_TOP - a) * PY + 'px';
    altTape.append(b);
  }
  altTape.append(i);
}
const hdir = new THREE.Vector3();
let lastHeading = -1, lastKmh = -1, wasRiding = false, lastAlt = -1;
function hud() {
  camera.getWorldDirection(hdir);
  const h = (THREE.MathUtils.radToDeg(Math.atan2(hdir.x, -hdir.z)) + 360) % 360;
  if (Math.abs(h - lastHeading) > 0.15) { tape.style.transform = `translateX(${134 - (h + 180) * PX}px)`; lastHeading = h; }
  const alt = Math.round(camera.position.y);
  if (alt !== lastAlt) { altTape.style.transform = `translateY(${100 - (ALT_TOP - alt) * PY}px)`; altEl.textContent = alt; lastAlt = alt; }
  const riding = rider.on && rider.kind === 'bike';
  if (riding !== wasRiding) { document.body.dataset.ride = riding ? '1' : '0'; wasRiding = riding; }
  if (riding) { const k = Math.round(rider.kmh); if (k !== lastKmh) { kmhEl.textContent = k; gaugeEl.style.strokeDasharray = `${Math.min(1, rider.kmh / 32) * 188.5} 251.3`; lastKmh = k; } }
}
const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowLeft', 'ArrowRight'];
let frame = 0;
renderer.setAnimationLoop(() => {
  clock.update();
  const t = clock.getElapsed(), dt = Math.min(clock.getDelta(), 0.1);
  fly(dt);
  const moving = MOVE.some((c) => held.has(c));
  if (groundKind && touring === null && !rider.on && !flight && (moving || wantEngage)) {
    flight = null;
    wantEngage = false;
    rider.enter(groundKind);
  }
  if (rider.on) rider.update(dt, held);
  else walk(dt);
  controls.update();
  rider.roll();
  camera.position.y = Math.max(camera.position.y, floorAt()); // never go under water
  const near = camera.position.y < 3 ? 0.15 : 1;
  if (camera.near !== near) {
    camera.near = near;
    camera.updateProjectionMatrix();
  }
  windTime.value = t;
  water.update(t);
  tintBridge(t);
  bank.update(t);
  eye.copy(camera.position);
  life.update(t);
  extras.update(t);
  follow();
  details.update(t);
  garden.update(t, camera);
  wild.update(camera);
  carpet.update(camera);
  updateFarCopies(camera.position);
  zoo.update(t, camera);
  far.userData.update(camera);
  postcard.update(t, camera);
  // the light turns golden as you come into the garden
  const golden = 1 - THREE.MathUtils.smoothstep(Math.hypot(camera.position.x - GARDEN.x, camera.position.z - GARDEN.z), 30, 70);
  sky.update(t, camera, controls.target, camera.position.y < 40 ? golden : 0);
  if (frame % 15 === 0) shrinkSmall(camera);
  if (frame % 3 === 0) hud();
  renderer.shadowMap.needsUpdate = frame++ % 2 === 0;
  effects.composer.render(dt);
});
// warm-up: look at the main views once, hidden behind the loading screen, so the graphics card has already
// prepared them (shaders, textures, shadows) and the first visit to each does not stutter
{
  const start = current;
  hold.on = true;
  // prepare every material in the world first, also ones no view below looks at
  await renderer.compileAsync(scene, camera).catch(() => {});
  const frames = (n) => new Promise((r) => { let i = 0; const tick = () => (++i >= n ? r() : requestAnimationFrame(tick)); requestAnimationFrame(tick); });
  for (const v of ['bird', 'street', 'postcard', 'garden', 'lar', 'opera', 'top']) {
    if (!VIEWS[v]) continue;
    setView(v, true);
    await frames(3);
  }
  setView(start, true);
  await frames(2);
  hold.on = false;
}
// show the loading screen for at least a few seconds, so the bar visibly fills instead of flashing past
await new Promise((r) => setTimeout(r, Math.max(0, 5000 - performance.now())));
await stage(1, 'Ready');
await new Promise((r) => setTimeout(r, 600));
const overlay = document.getElementById('loading');
if (overlay) { overlay.style.opacity = '0'; setTimeout(() => overlay.remove(), 700); }
showHint(14000); // the first key prompts would otherwise fade behind the loading screen
