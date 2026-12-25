// The two bikes that really fill Saigon's streets, next to the Vespas: a slim automatic scooter (after the Honda Vision) and a step-through
// (after the Honda Wave Alpha). Modelled in Blender from maker's side and front photos (tools/bikes.py); no brand names or badges on them.
// Same rider position as the Vespa (grips at x 0.31, y 1.11, z 0.38, seat about 0.85), so every rider fits every bike.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { v3, rod, solid } from './kit.js';
import { gloss, metal, headlight, taillight } from './cars.js';

const MATS = { Paint: gloss, Roof: gloss, Dark: solid, Chrome: metal, Head: headlight, Tail: taillight };
// the side stand: down on a parked bike, folded back along the frame on a moving one
const stand = (riding, y) => {
  const g = riding ? rod(v3(0.09, y, -0.06), v3(0.12, y - 0.03, -0.32), 0.011, 0.01, 0x55595f, 6) : rod(v3(0.09, y, -0.06), v3(0.2, 0.012, -0.14), 0.011, 0.01, 0x55595f, 6);
  g.setIndex([...Array(g.attributes.position.count).keys()]);
  return g;
};
const load = async (file, y) => {
  const { scene } = await new GLTFLoader().loadAsync(`/models/${file}.glb`), parts = scene.children.map((o) => [o.name, o.geometry]);
  const make = (riding) => parts.map(([name, geo]) => ({ geo: name === 'Dark' ? mergeGeometries([geo, stand(riding, y)]) : geo, mat: MATS[name], tinted: name === 'Paint' }));
  const parked = make(false), moving = make(true);
  for (const { geo } of [...parked, ...moving]) geo.userData.split = true;
  moving.far = 0.08;   // drawn beyond 70 m: under 2,000 triangles
  return (riding = false) => (riding ? moving : parked);   // the same geometry for every row, so its light far copy is made once
};
export const [scooter, stepBike] = await Promise.all([load('scooter', 0.17), load('stepbike', 0.19)]);

// rows and traffic mix three kinds: vehicle i takes kind i % 3
export const mixed = (vespa, riding = false) => [scooter(riding), stepBike(riding), vespa];
