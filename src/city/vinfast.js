// Today's Vietnamese electric cars: a small one after the VinFast VF 3 and an SUV after the VF 8. Modelled in Blender from the maker's own
// photos (tools/vf3.py, tools/vf8.py with tools/carkit.py) and drawn with the same paint, glass and lamps as the rest of the traffic.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { gloss, glass, metal, headlight, taillight } from './cars.js';
import { solid } from './kit.js';
import { cabinGlass, seat, wheelOf } from './cabinglass.js';

// Nobody is drawn inside: only seats and a steering wheel (Min's rule: no people unless they look like our real city people).
const glasses = {
  vf3: () => cabinGlass(glass, 'vf3', [...seat(-0.33, 1.0, -0.12), ...seat(0.33, 1.0, -0.12), ...seat(0, 0.98, -0.85), ...wheelOf(0.33, 1.03, 0.36)]),
  vf8: () => cabinGlass(glass, 'vf8', [...seat(-0.4, 1.0, 0.0), ...seat(0.4, 1.0, 0.0), ...seat(-0.38, 1.0, -0.95), ...seat(0.38, 1.0, -0.95), ...wheelOf(0.4, 1.03, 0.56)]),
};
const load = async (name) => {
  const { scene } = await new GLTFLoader().loadAsync(`/models/${name}.glb`);
  const MATS = { Paint: gloss, Roof: gloss, Dark: solid, Chrome: metal, Head: headlight, Tail: taillight, Glass: glasses[name]() };
  for (const o of scene.children) o.geometry.userData.split = true;
  return scene.children.map((o) => ({ geo: o.geometry, mat: MATS[o.name], tinted: o.name === 'Paint' }));
};
export const [vf3, vf8] = await Promise.all(['vf3', 'vf8'].map((n) => load(n).catch(() => null)));

// the colours they are sold in; a kind with its own paint list ignores the traffic's general car colours (life.js traffic)
for (const m of [vf3, vf8]) if (m) m.far = 0.08;   // drawn beyond 70 m: about 2,000 triangles is plenty
if (vf3) vf3.paint = [0xf2bd12, 0xf4f3ee, 0xe79ab0, 0x6fae9b, 0x9aa3ab, 0x7fb0d8, 0xc3272f];
if (vf8) vf8.paint = [0xf1f1ee, 0x8a1420, 0x1f3f78, 0x4a4f56, 0x15171a, 0x9fa6ad, 0x2f5a4a];
// some of these cars are the new electric ones: every second car, or every one if a model did not load
export const withVF = (car, vf) => (vf ? [car, vf] : car);
