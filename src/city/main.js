import { setGameMode } from './actions.js';
import { setupQuality } from './quality.js';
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
import { STREET_WAYS } from './streets.js';
import { straightenMarinaRoads } from './marinaRoad.js';
import { tallPosts } from './tallposts.js';
import { buildLife } from './life.js';
import { removeTreesUnderSlabs, clearUnderBridge } from './treefix.js';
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
import { buildPlayer } from './player.js';
import { buildDelivery } from './delivery.js';
import { buildCharSelect } from './charselect.js';
import { buildMinimap } from './minimap.js';
import { lightCycle } from './lightCycle.js';
import { speedometer } from './speedometer.js';
import { chatter as buildChatter } from './chatter.js';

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
let lensKick = 0;   // what the bike last added to the lens (see lens)
let player = null; // Game mode: the tourist you walk round and the motorbike he rides (player.js), made once the keys are set up below
const floorAt = () => (player?.active ? 0.35 : Math.hypot(camera.position.x - GARDEN.x, camera.position.z - GARDEN.z) < 26 || current === 'wharfgate' || current === 'wharfwalk' || current === 'grab' || current === 'dog' || current === 'aerobics' || current === 'funpark' ? 0.9 : current === 'taxi' || current === 'pier' ? -0.8 : current === 'cafe' || current === 'park' || current === 'temple' || current === 'highlands' || current === 'katinat' || current === 'lar' || current === 'meadow' ? 0.9 : 3);
camera.layers.enable(1); // the pond grass
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.62; // lets you look up at the tower
controls.minDistance = 1.2;
// Ctrl does nothing to the camera (the owner's ask, 2026-12-22): it used to spin the view, and Ctrl with a drag slid it. Right drag or Shift drag still slides
addEventListener('pointerdown', (e) => { if (e.ctrlKey && e.target === renderer.domElement) e.stopImmediatePropagation(); }, true);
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
const extras = decor(map, ROAD, bank.outsidePicnics); // lamps, flowers and blossom where they suit
scene.add(extras.group);
await breathe();
const postcard = buildPostcard();
await breathe();
const details = buildDetails();
await breathe();
await stage(0.7, 'Building the shops and plaza…');
const garden = buildGarden();
await breathe();
const wild = buildNature(bank.openGround);
const carpet = buildCarpet(map, bank.openGround); // real grass blades on the park and riverside lawns round the camera
await breathe();
const zoo = buildWildlife(map); // egrets, swans, deer and a flower meadow
await breathe();
scene.add(zoo.group);
await stage(0.95, 'Raising the city…');
const far = await buildFar(map);
straightenMarinaRoads(map); // from here on lamps, the small map and the delivery route follow the road as it is drawn
{ // the water only needs to cover the cropped ground, not a 4400 m square
  const b = far.userData.bounds, w = b.x1 - b.x0, d = b.z1 - b.z0;
  water.mesh.scale.set(w / 4400, d / 4400, 1);
  water.mesh.position.x = (b.x0 + b.x1) / 2;
  water.mesh.position.z = (b.z0 + b.z1) / 2;
}
scene.add(water.mesh, far, bank.group, bridge.group, life.group, postcard.group, details.group, garden.group, wild.group, carpet.group);
scene.add(tallPosts(map.roads[579].pts, STREET_WAYS[579]), roadLights(map));
removeTreesUnderSlabs(scene);
window.__underBridge = clearUnderBridge(scene, bridge); // trees and posts that would poke through the bridge deck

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
  melinhfront: [[-227, 77, 521], [-318, 0.4, 525], 62],
  melinhcrossing: [[-290.65, 2.7, 526.2], [-325, 4.25, 522], 60],
  parkfront: [[-268, 9, 735], [-292, 1, 650], 64],   // along the quay wall, the park on the left and the city behind
  parkpaving: [[-276.2, 3.1, 651], [-305, 0.4, 654.5], 62],
  pierfront: [[-244, 67, 924], [-324, 0.3, 922], 60],
  harbourfront: [[-243, 70, 1017], [-323, 0.4, 1012], 59],
  ferryfront: [[-252, 6, 786], [-297, 1, 745], 55],
  pierthree: [[-273, 8, 941], [-317, 0, 904], 56],
  thungu: [[-294, 27, 1035], [-345, 14, 1120], 60],
  hamnghi: [[-286, 67, 1114], [-370, 0, 1020], 64],
  harbourstreet: [[-334.5, 2.1, 995], [-346, 1.6, 1051], 68],
  ferrywalk: [[-317.8, 2.1, 791], [-309, 1.6, 742], 66],
  quayfront: [[-315, 2.2, 1025], [-304, 0, 1014], 65],
  landing: [[-264, 5, 1040], [-303, 0, 1011], 56],
  southquay: [[-224, 102, 1212], [-332, 0, 1048], 58],
  quaywalk: [[-315, 5, 1140], [-338, 1, 1116], 62],
  harbourroad: [[-274, 94, 842], [-318, 0, 765], 56],
  wharfwalk: [[-217.55, 2.16, 282.7], [-211.9, 2.1, 240.7], 64],
  wharfgate: [[-243.4, 1.95, 259.5], [-232, 1.1, 262.6], 62],
  wharf: [[-154, 64, 267], [-219, 0, 253], 55],
  everyhalf: [[-251, 1.75, 181], [-262, 3.55, 178.3], 53],
  d1walk: [[-306, 1.7, 770], [-296, 1.3, 720], 62], // eye height on the District 1 promenade, beside the speed ferry terminal (the old spot, x -290 z 770, ended up under its roof)
  d1bank: [[-262, 1.7, 690], [-286, 1.0, 640], 62],  // eye height on the District 1 lawns by the promenade
  d1north: [[-300, 1.8, 960], [-318, 1.0, 910], 62],  // eye height near the flagpole and Pier 3
  d1wall: [[-268, 2.5, 716], [-280, -1.2, 703], 55],     // close on the District 1 river wall, a ladder, rings and a drain
  opera: [[176, 62, 236], [312, 40, 280], 62],    // The Opera Residence from over the courts
  skyled: [[-62, 24, 522], [56, 15, 628], 58],   // SKY LED Thủ Thiêm
  funpark: [...life.tunnelView, 64],          // the D-Joy light tunnel
  taxi: [[16, 5.2, 19], [0, 2.0, 0], 56],     // beside the river taxi (measured from the boat)
  galleria: [[322, 40, 20], [430, 24, 96], 62], // The Galleria Residence from the riverside park
  marina: [[135, 60, -6], [-169, 105, -224], 72],    // Saigon Marina IFC and its plaza, from over the river (City tour, District 1)
  d1skyline: [[-120, 30, 560], [-300, 20, 520], 58], // the District 1 skyline over the Bạch Đằng landing, from over the river
  citylights: [[-20, 16, 820], [-420, 75, 860], 66],  // IFC One Saigon and Bitexco over the water: the sun goes down right between them
  fireworks: [[40, 10, 860], [-250, 85, 900], 72],    // the same bank from the far side, with room in the sky for the fireworks
  skypool: [[300, 86.2, 276], [270, 86, 246], 70],    // over the edge of the Opera Residence roof, down the bridge to District 1
  bridgelights: [[64, 4, 190], [-14, 42, 20], 70],    // from a boat below the bridge
  sidebridge: [[-105, 3, 120], [20, 40, 40], 70],     // the whole fan of cables, side on, from the middle of the river
  islet: [[-150, 14, 390], [-90, 2, 330], 58],        // the green islet in the river
  lions: [[-60, 5, 372], [-100, 3, 332], 58],         // its two guardian lions
  statue: [[-298, 3, 545], [-330, 9, 518], 62],       // Mê Linh Square at eye height
  nguyenhue: [[-455, 2, 828], [-376, 6, 869], 64],    // the Nguyễn Huệ promenade, looking to the river
  flagquay: [[-300, 2.2, 930], [-330, 6, 985], 64],   // the ASEAN flags along the quay
  ring: [[-307, 1.9, 906], [-321, 2.4, 897.5], 60],   // the friendship ring
};
// the words shown for each view: [title, two short lines]
const STORIES = {
  marina: ['Saigon Marina', 'Sky gardens step out over the glass.\nBelow, the plaza opens to the river.'],
  wharfgate: ['Through the\nflower arch', 'Bougainvillea over the gate\nto the District 1 riverside.'],
  citylights: ['Golden hour', 'The sun drops between two towers,\nand the river keeps the colour.'],
  fireworks: ['Fireworks over\nthe river', 'Barges light the sky after dark.\nThe far bank has the best seats.'],
  skypool: ['Above it all', 'From the roof of The Opera Residence,\nthe bridge runs straight into the city.'],
  bridgelights: ['Ba Son\nafter dark', 'The cables change colour all night,\nand the water repeats every one.'],
  sidebridge: ['A fan of\nwhite cables', 'The whole bridge, side on,\nfrom the middle of the river.'],
  islet: ['A small\ngreen island', 'One old tree, a meadow of flowers\nand water on every side.'],
  lions: ['The river\nguardians', 'Two stone lions on the islet,\nwatching District 1.'],
  statue: ['Trần Hưng Đạo', 'He stands over the fountains\nof Mê Linh Square.'],
  nguyenhue: ['Nguyễn Huệ', 'Flower beds and shade trees,\nall the way down to the river.'],
  flagquay: ['Flags on\nthe quay', 'The ASEAN flags beside the river,\nwith the harbour towers behind.'],
  ring: ['The friendship\nring', 'A bronze circle by the water.\nLook through it to the city.'],
  d1skyline: ['District 1\nfrom the river', 'Yellow waterbuses at the landing,\nthe old centre rising behind.'],
  d1walk: ['The ferry\npromenade', 'Shade trees and flower beds\nbeside the speed ferry terminal.'],
  d1north: ['Pier 3', 'The riverside walk\nnear the flagpole gardens.'],
  melinhfront: ['Mê Linh\nSquare', 'Fountains and flower beds\nround the Trần Hưng Đạo statue.'],
  melinhcrossing: ['Tôn Đức Thắng', 'The crossing to Mê Linh Square.'],
  parkfront: ['Bạch Đằng\nPark', 'Lawns and winding paths\nalong the District 1 waterfront.'],
  parkpaving: ['Bến Bạch Đằng Park', 'The paved link between the road and promenade.'],
  pierfront: ['Pier 3', 'The promenade north of the harbour landing.'],
  harbourfront: ['Bạch Đằng landing', 'From the platform to Tôn Đức Thắng.'],
  thungu: ['Thủ Ngữ', 'Where Bến Nghé meets the Saigon River.'],
  hamnghi: ['Hàm Nghi', 'The boulevard meets Tôn Đức Thắng.'],
  harbourstreet: ['Tôn Đức Thắng', 'Along the quay toward Khánh Hội.'],
  ferrywalk: ['Bạch Đằng', 'On foot to the ferry terminal.'],
  quayfront: ['At the landing', 'A timber walkway over the river.'],
  landing: ['Bạch Đằng', 'The landing from the river.'],
  southquay: ['The southern quay', 'From Bạch Đằng toward Nhà Rồng.'],
  quaywalk: ['The river bend', 'A walk around the flagpole gardens.'],
  bike: ['The shape\nof the bend', ''],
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
  play: ['Your turn\nto explore', 'Walk the riverside as a tourist.\nW A S D to walk, B to ride a motorbike.'],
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
// three ways to see the place: from the air (the whole scene), on foot (the detail), from a boat (the skyline)
const MODES = {
  sky: { go: 'drone', views: ['drone', 'postcard', 'bird', 'top', 'opera', 'galleria', 'skyled', 'stage', 'expo', 'skypool'] },
  walk: { go: 'walk', views: ['walk', 'street', 'close', 'detail', 'garden', 'tulips', 'pavilion', 'park', 'temple', 'lawn', 'cafe', 'highlands', 'katinat', 'lar', 'pier', 'grab', 'dog', 'aerobics', 'djoy', 'funpark', 'meadow', 'bridge', 'bus', 'pavilion', 'rampview', 'redroad', 'wharfgate', 'wharfwalk', 'kimngan', 'everyhalf', 'd1walk', 'd1bank', 'd1north', 'd1wall', 'statue', 'nguyenhue', 'flagquay', 'ring'] },
  bike: { go: 'bike', views: ['bike'] },
  river: { go: 'river', views: ['river', 'quay', 'taxi', 'wharf', 'ferryfront', 'pierthree', 'harbourroad', 'harbourfront', 'pierfront', 'parkfront', 'parkpaving', 'melinhfront', 'melinhcrossing', 'southquay', 'quaywalk', 'landing', 'thungu', 'hamnghi', 'harbourstreet', 'ferrywalk', 'quayfront', 'citylights', 'fireworks', 'bridgelights', 'sidebridge', 'islet', 'lions'] },
};
const modeOf = (view) => Object.keys(MODES).find((m) => MODES[m].views.includes(view));
function markMode() { const m = modeOf(current); for (const b of document.querySelectorAll('[data-mode]')) b.classList.toggle('on', b.dataset.mode === m); }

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
const gameOn = () => document.body.classList.contains('game-on');
let sightseeing = 'drone';
const backButton = document.getElementById('view-back');
const historyViews = [];
let restoring = false, readyForHistory = false;
backButton.onclick = () => {
  if (!historyViews.length) return;
  restoring = true;
  visit(historyViews.pop());
  restoring = false;
};
function setView(name, instant) {
  // A bike deep link enters the game even before the first switch click.
  if (name === 'bike' && !gameOn()) {
    sightseeing = current;
    setGameMode(true);
  }
  const game = gameOn() && (name === 'bike' || name === 'walk');
  if (readyForHistory && !restoring && current !== name) {
    historyViews.push(current);
    if (historyViews.length > 80) historyViews.shift();
  }
  backButton.disabled = !historyViews.length;
  if (game) return playAs(name === 'bike');
  if (player?.active) leavePlay();
  const place = name === 'taxi' ? aboard : (v) => new THREE.Vector3(...v);
  const pos = place(VIEWS[name][0]), look = place(VIEWS[name][1]);
  wasAt.copy(boat.position);
  if (instant) {
    camera.position.copy(pos);
    controls.target.copy(look);
    wide = VIEWS[name][2];
    lens();
  } else {
    flight = { t: 0, from: camera.position.clone(), fromLook: controls.target.clone(), fromWide: wide, pos, look, wide: VIEWS[name][2] };
  }
  current = name;
  tell(name);
  for (const b of document.querySelectorAll('[data-view]')) if (b !== document.body) b.classList.toggle('on', b.dataset.view === name);
  updateTour(name);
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
  camera.fov = THREE.MathUtils.clamp(v, 38, 80) + (player?.fovKick ?? 0);   // the bike widens the lens a little at speed
  camera.updateProjectionMatrix();
}
let quality = null;   // Graphics: Auto / Full / Light (quality.js), set up once the city is built
function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  lens();
  if (quality) quality.resize(); else effects.resize(innerWidth, innerHeight);
}
addEventListener('resize', resize);
resize();

const tour = document.getElementById('bar');
const tourToggle = document.getElementById('tour-toggle');
const stopList = document.getElementById('tour-stops');
const stops = [...stopList.querySelectorAll('button[data-view]')];
function showStops(open) {
  stopList.hidden = !open;
  tourToggle.setAttribute('aria-expanded', String(open));
  if (open) {
    const active = stopList.querySelector('.on') || stops[0];
    active.focus({ preventScroll: true });
    active.scrollIntoView({ block: 'center' });
  } else if (stopList.contains(document.activeElement)) {
    tourToggle.focus({ preventScroll: true });
  }
}
tourToggle.onclick = () => showStops(stopList.hidden);
document.addEventListener('pointerdown', e => {
  if (!stopList.hidden && !tour.contains(e.target)) showStops(false);
});
tour.addEventListener('focusout', e => {
  if (e.relatedTarget && !tour.contains(e.relatedTarget)) showStops(false);
});
tour.addEventListener('keydown', e => {
  if (e.key === 'Escape') showStops(false);
});
function updateTour(name) {
  const index = stops.findIndex(b => b.dataset.view === name);
  stops.forEach((b, i) => b.setAttribute('aria-current', String(i === index)));
  document.getElementById('tour-name').textContent = stops[index]?.querySelector('span').textContent ?? 'Choose a view';
  document.getElementById('tour-count').textContent = index < 0 ? '' : (index + 1) + ' / ' + stops.length;
  showStops(false);
}
const names = Object.keys(VIEWS);
for (const b of document.querySelectorAll('[data-mode]')) b.onclick = () => setView(MODES[b.dataset.mode].go);
markMode();   // light the right button at load, before any click
for (const b of document.querySelectorAll('button[data-view]')) b.onclick = () => visit(b.dataset.view);
const words = document.getElementById('words');
words.onclick = () => {
  const clear = document.body.classList.toggle('quiet');
  words.title = clear ? 'Exit Clear Mode' : 'Enter Clear Mode';
  words.setAttribute('aria-label', words.title);
};
// the light each stop looks best in (chosen from pictures of every stop in day, sunset and night, 2026-12-24); the list shows it as a small sun or moon
const BEST = {
  citylights: 'sunset', skypool: 'sunset', fireworks: 'night', bridgelights: 'night', sidebridge: 'day', islet: 'day', drone: 'day',
  postcard: 'sunset', bird: 'day', street: 'day', bridge: 'sunset', river: 'night', top: 'day', marina: 'night',
  wharfgate: 'day', melinhfront: 'day', parkfront: 'day', d1walk: 'sunset', d1skyline: 'night', d1north: 'sunset', statue: 'sunset',
  nguyenhue: 'day', flagquay: 'sunset', ring: 'day', lions: 'day', close: 'day', detail: 'day', garden: 'day',
  tulips: 'day', pavilion: 'day', grab: 'day', dog: 'day', aerobics: 'day', bus: 'day', taxi: 'day',
  pier: 'day', cafe: 'night', stage: 'sunset', highlands: 'sunset', katinat: 'sunset', lar: 'night', park: 'sunset',
  temple: 'sunset', meadow: 'day', opera: 'night', galleria: 'night', expo: 'day', skyled: 'sunset', djoy: 'night',
  funpark: 'night',
};
const LIGHT_ICON = {
  day: '<circle cx="8" cy="8" r="3"/><path d="M8 1.6v1.6M8 12.8v1.6M1.6 8h1.6M12.8 8h1.6M3.5 3.5l1.1 1.1M11.4 11.4l1.1 1.1M12.5 3.5l-1.1 1.1M4.6 11.4l-1.1 1.1"/>',
  sunset: '<path d="M4.6 10.5a3.4 3.4 0 0 1 6.8 0M8 3v1.7M2.8 5.3 4 6.5M13.2 5.3 12 6.5M1.5 10.5h13M4 13.2h8"/>',
  night: '<path d="M13 9.6A5.6 5.6 0 0 1 6.4 3a5.6 5.6 0 1 0 6.6 6.6Z"/>',
};
for (const b of stops) {
  const best = BEST[b.dataset.view];
  if (!best) continue;
  b.insertAdjacentHTML('beforeend', `<svg class="best ${best}" viewBox="0 0 16 16" aria-hidden="true">${LIGHT_ICON[best]}</svg>`);
  b.title += ` · best ${best === 'sunset' ? 'at sunset' : best === 'night' ? 'at night' : 'by day'}`;
}
// a stop on the tour: fly there and bring in its light (the A button's two minutes start again)
function visit(name) {
  setView(name);
  if (!BEST[name] || gameOn()) return;
  changeLight(BEST[name]);
  cycle.restart();
}
// Next goes down the list; from a view that is not on it, it starts at the top
const nextView = () => visit(stops[(stops.findIndex((b) => b.dataset.view === current) + 1) % stops.length].dataset.view);

document.getElementById('next').onclick = () => { nextView(); };
addEventListener('keydown', (e) => {
  const name = { t: 'tulips', p: 'pavilion', g: 'grab', b: 'bus', j: 'dog', k: 'aerobics', r: 'taxi', f: 'djoy', n: 'funpark', h: 'pier', c: 'cafe', v: 'stage', l: 'highlands', o: 'katinat', m: 'lar', u: 'park', i: 'temple', x: 'expo', y: 'skyled' }[e.key] ?? names[e.key === '0' ? 9 : e.key - 1];
  if (!name || e.metaKey || e.ctrlKey) return;
  if (gameOn()) return;   // Game mode has no view list: its keys are game keys
  if (player?.active && /^[a-z]$/.test(e.key)) return;   // in the game the letters are game keys (B: the bike); numbers and buttons still change view
  visit(name);
});
setTimeout(() => document.getElementById('keys').classList.add('gone'), 14000);
controls.addEventListener('start', () => { flight = null; });

// W A S D move, E / Q up and down, Shift goes faster
const held = new Set();
document.getElementById('game-mode').addEventListener('click',()=>{
  held.clear();
  setGameMode(!gameOn(), true);
  if(gameOn()){
    sightseeing=current;
    setView('walk',true);
  }else{
    historyViews.length=0;
    restoring=true;
    setView(sightseeing,true);
    restoring=false;
  }
});
const MOVE_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'ShiftLeft', 'ShiftRight', 'ArrowLeft', 'ArrowRight'];
addEventListener('keydown', (e) => !e.metaKey && !e.ctrlKey && MOVE_KEYS.includes(e.code) && held.add(e.code));
addEventListener('keyup', (e) => (e.key === 'Meta' ? held.clear() : held.delete(e.code)));
addEventListener('blur', () => held.clear());
const ahead = new THREE.Vector3(), step = new THREE.Vector3();
// look round on the spot: left / right arrows turn you, the down arrow turns you right round to look behind
const turn = (angle) => {
  flight = null;
  const v = controls.target.clone().sub(camera.position);
  v.applyAxisAngle(new THREE.Vector3(0, 1, 0), angle);
  controls.target.copy(camera.position).add(v);
};
addEventListener('keydown', (e) => { if (!player?.active && e.code === 'ArrowDown' && !e.metaKey && !e.ctrlKey && !e.repeat) { e.preventDefault(); turn(Math.PI); } });
function walk(dt) {
  const spin = held.has('ArrowLeft') - held.has('ArrowRight');
  if (spin) turn(spin * 1.8 * dt);
  const axis = (plus, minus) => held.has(plus) - held.has(minus);
  const f = axis('KeyW', 'KeyS'), s = axis('KeyD', 'KeyA'), u = axis('KeyE', 'KeyQ');
  if (!f && !s && !u) return;
  flight = null;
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
// Game mode: Walk is the tourist on foot, Bike is the same man on the motorbike. B swaps on the spot, Esc leaves the game,
// any other view puts the tourist away
player = buildPlayer({ scene, camera, controls, map, held, bridge, hitsPicnic: bank.hitsPicnic, isGrass: carpet.isGrass, ignore: [carpet.group, wild.group, zoo.group] });
scene.add(player.group);
const WALK_KEYS = 'W A S D walk · Shift hurry · Space jump · B ride the motorbike · drag to look round · ← → swing the camera · Esc leave the game';
const RIDE_KEYS = 'W go · S brake · A D steer · Shift faster · Space jump · H horn · B get off · O deliver food · M sound on/off · drag to look round · Esc leave the game';
const playKeys = document.getElementById('playkeys');
function showGame() {   // light Walk or Bike and show the keys for it
  current = player.riding ? 'bike' : 'walk';
  playKeys.textContent = player.riding ? RIDE_KEYS : player.onRoof ? 'The Opera Residence sky pool · W A S D walk · Shift hurry · Space jump · walk to the lift doors to go down · Esc leave the game' : player.onPier ? 'Walk back up the ramp to ride or start a delivery.' : WALK_KEYS;
  markMode();
}
function playAs(bike) {
  flight = null;
  held.clear();
  if (!player.active) {
    controls.enabled = true;
    player.enter();
    wide = 62;
    lens();
    tell('play');
    for (const b of document.querySelectorAll('[data-view]')) if (b !== document.body) b.classList.remove('on');
    document.getElementById('keys').classList.add('gone');
    playKeys.classList.add('on');
    clearTimeout(playKeys.fade);
    playKeys.fade = setTimeout(() => playKeys.classList.remove('on'), 12000);   // the key help shows for a while, then gets out of the way
  }
  if (player.riding !== bike) player.toggleBike();
  showGame();
}
// food deliveries on the bike (delivery.js): its button and O start them, on the bike in the game
const nav = buildMinimap({ map, bridge });   // the round map while playing, and the way by road for deliveries
buildCharSelect({ renderer, player });   // the character chip and cards in Game mode (charselect.js)
const delivery = buildDelivery({ scene, camera, player, nav, start: () => { if (!player.active || !player.riding) setView('bike'); } });
function leavePlay() {
  releasePad();
  document.body.classList.remove("playing");
  player.exit();
  playKeys.classList.remove('on');
}
// Exit through the same switch from every game view, including Drone and River.
function exitGame() {
  if (gameOn()) document.getElementById('game-mode').click();
}
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !e.repeat && !document.body.classList.contains('picking')) exitGame();
});
addEventListener('keydown', (e) => {
  if (e.code !== 'KeyB' || !player.active || e.repeat || e.metaKey || e.ctrlKey) return;
  player.toggleBike();
  showGame();
});
const pad = document.getElementById('playpad');
const bikeButton = pad.querySelector('[data-bike]');
function changeBike() {
  const riding = player.toggleBike();
  document.getElementById('playkeys').textContent = riding ? RIDE_KEYS : WALK_KEYS;
  bikeButton.textContent = riding ? 'Get off' : 'Ride';
}
bikeButton.onclick = changeBike;
pad.querySelector('[data-exit]').onclick = exitGame;
const touches = new Map();
function releasePad(id) {
  for (const [pointer, button] of touches) {
    if (id !== undefined && pointer !== id) continue;
    touches.delete(pointer);
    if (![...touches.values()].includes(button)) {
      held.delete(button.dataset.key);
      button.classList.remove('pressed');
    }
  }
}
pad.onpointerdown = e => {
  const button = e.target.closest('[data-key]');
  if (!button || !player.active) return;
  button.setPointerCapture(e.pointerId);
  touches.set(e.pointerId, button);
  held.add(button.dataset.key);
  button.classList.add('pressed');
};
pad.onpointerup = pad.onpointercancel = pad.onlostpointercapture = e => releasePad(e.pointerId);
addEventListener('blur', () => releasePad());
// the time of day: three buttons at the top, or Z to go round them
const LIGHTS = ['day', 'sunset', 'night'];
let light = 'day', wantLight = 'day', fading = false;
const fade = document.getElementById('fade');
const FADE = { day: '#fff3d6', sunset: '#ff9a5a', night: '#070c26' };
const markLight = (name) => {
  for (const b of document.querySelectorAll('[data-light]')) {
    const active = b.dataset.light === name;
    b.classList.toggle('on', active);
    b.setAttribute('aria-pressed', String(active));
  }
};
function setLight(name) {   // instant: used at load and by the checks
  light = wantLight = name;
  sky.setMood(name);
  effects.setMood(name);
  markLight(name);
}
// from the buttons and Z: the screen washes into the new light and the switch happens under the wash (the sky and reflections rebuild there)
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
for (const b of document.querySelectorAll('[data-light]')) b.onclick = () => { changeLight(b.dataset.light); cycle.restart(); };
// [ and ] step back and forward through Sky, Walk and River (no Ctrl combos)
addEventListener('keydown', (e) => {
  if ((e.key !== '[' && e.key !== ']') || e.metaKey || e.ctrlKey || e.altKey) return;
  const order = Object.keys(MODES).filter(mode => gameOn() || mode !== "bike"), i = order.indexOf(modeOf(current));
  setView(MODES[order[(i + (e.key === ']' ? 1 : -1) + order.length) % order.length]].go);
});
const nextLight = () => changeLight(LIGHTS[(LIGHTS.indexOf(wantLight) + 1) % 3]);
addEventListener('keydown', (e) => { if (e.key === 'z' && !e.metaKey && !e.ctrlKey) { nextLight(); cycle.restart(); } });
const wanted = new URLSearchParams(location.search).get('light');
const cycle = lightCycle({ next: nextLight, still: LIGHTS.includes(wanted) });   // the A button: day, evening and night by themselves; ?light= holds one still
setLight(LIGHTS.includes(wanted) ? wanted : 'day');
const asked = new URLSearchParams(location.search).get('view');
life.update(0); // puts the boats on the river before a view looks for one
setView(VIEWS[asked] || asked === 'bike' ? asked : 'drone', true);

// used by `npm run check` and for debugging: move the camera, pick a view or a light
window.__w = { THREE, renderer, scene, camera, effects, controls, player, delivery, nav, held, bridge, views: Object.keys(VIEWS), view: (name) => setView(name, true), light: (name) => { cycle.stop(); setLight(name); }, cycle, look: (p, t, f = 40) => { flight = null; wide = f; camera.position.set(...p); controls.target.set(...t); lens(); controls.update(); } };
const speedo = speedometer();   // the km/h dial, while the tourist rides the motorbike
const chatter = buildChatter({ scene, crowd: life.crowd, camera, player });   // people nearby say a few words
window.__w.chatter = chatter;
const clock = new THREE.Timer();
// draw calls decide the frame rate here (3.7k calls = 37 fps, 7.3k = 22 fps in the bird view), and in the far views about a fifth of all
// meshes are under 3 pixels across. Every 15 frames those are taken off the camera layer; they come back as soon as the camera nears.
const _sp = new THREE.Sphere();
const _hidden = new Set();
function shrinkSmall(cam) {
  const LIMIT = quality ? quality.smallLimit : 0.0025; // world radius / distance: about 3.5 pixels across on a 800 px view at 60 degrees (5.5 in Light)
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
let frame = 0;
quality = setupQuality({ renderer, effects, scene, water, carpet });
window.__quality = quality;
renderer.setAnimationLoop(() => {
  clock.update();
  const t = clock.getElapsed(), dt = Math.min(clock.getDelta(), 0.1);
  fly(dt);
  if (player.active) {
    const onPier = player.onPier, onRoof = player.onRoof;
    player.update(dt, t);
    if (onPier !== player.onPier || onRoof !== player.onRoof) showGame();
  }
  else walk(dt);   // W A S D fly the camera in Drone, Walk and River, with Game on or off (the owner's ask, 2026-12-18)
  delivery.update(dt, t);   // food deliveries (delivery.js)
  if ((player.fovKick ?? 0) !== lensKick) { lensKick = player.fovKick ?? 0; lens(); }
  controls.update();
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
  chatter.update(dt, t);
  life.update(t); extras.update(t);   // traffic, boats and street life keep moving in Game mode too
  follow();
  details.update(t);
  garden.update(t, camera);
  wild.update(camera);
  if (carpet.group.visible) carpet.update(camera);   // hidden in Light (quality.js)
  updateFarCopies(camera.position);
  zoo.update(t, camera);
  far.userData.update(camera);
  postcard.update(t, camera);
  // the light turns golden as you come into the garden
  const golden = 1 - THREE.MathUtils.smoothstep(Math.hypot(camera.position.x - GARDEN.x, camera.position.z - GARDEN.z), 30, 70);
  sky.update(t, camera, controls.target, camera.position.y < 40 ? golden : 0);
  quality.update();
  if (frame % 15 === 0) shrinkSmall(camera);
  renderer.shadowMap.needsUpdate = frame++ % quality.shadowEvery === 0;   // every 2nd frame, every 4th in Light
  effects.composer.render(dt);
  speedo.update(player.active && player.riding ? player.kmh : null, dt);
});
// warm-up: look at the main views once, hidden behind the loading screen, so the graphics card has already
// prepared them (shaders, textures, shadows) and the first visit to each does not stutter
{
  // (on the bike `current` stays the view before it, so ?view=bike would otherwise end the warm-up off the bike)
  const start = player.active ? (player.riding ? 'bike' : 'walk') : current;
  hold.on = true;
  // prepare every material in the world first, also ones no view below looks at
  await renderer.compileAsync(scene, camera).catch(() => {});
  const frames = (n) => new Promise((r) => { let i = 0; const tick = () => (++i >= n ? r() : requestAnimationFrame(tick)); requestAnimationFrame(tick); });
  for (const v of ['bird', 'street', 'postcard', 'garden', 'lar', 'opera', 'top']) {
    if (!VIEWS[v]) continue;
    setView(v, true);
    await frames(3);
  }
  // the mirror glass on both banks reflects the real river, bridge and city (look.js). The Marina is left out of its own picture
  sky.mirrorCity([
    { at: new THREE.Vector3(300, 45, 110), hide: [] },
    { at: new THREE.Vector3(160, 5, 368), hide: [], size: 1024 },   // the Riverstage plaza at eye level, for the hall, the cafés and the exhibition centre
    { at: new THREE.Vector3(-45, 50, -200), hide: [scene.getObjectByName('marina')].filter(Boolean) },
    { at: new THREE.Vector3(-345, 34, 525), hide: [] },   // over Mê Linh Square, for the towers round it: the river and the far bank, not the Riverstage's sign
  ]);
  setView(start, true);
  await frames(2);
  hold.on = false;
}
readyForHistory = true;
// show the loading screen for at least a few seconds, so the bar visibly fills instead of flashing past
await new Promise((r) => setTimeout(r, Math.max(0, 5000 - performance.now())));
await stage(1, 'Ready');
await new Promise((r) => setTimeout(r, 600));
const overlay = document.getElementById('loading');
if (overlay) { overlay.style.opacity = '0'; setTimeout(() => overlay.remove(), 700); }
