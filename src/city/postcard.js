// A grassy point on the river that frames the bridge, using the
// arching tree, meadow and flowers from the koi pond. (An artistic
// foreground: it is not a real spot on the map.)
import * as THREE from 'three';
import { tree, grass, flowers, rocks, leaves } from '../pond/environment.js';
import { material, ground, shoreZ, shared } from '../pond/common.js';
import { WATER_Y } from './water.js';

const SCALE = 1.7;
const EYE = new THREE.Vector3(-0.5, 3.1, 15.4); // the pond's own camera spot
const WHERE = new THREE.Vector3(-85, 0, 420);   // on the river, south-west of the tower
const DIR = new THREE.Vector3(0.524, 0, -0.852).normalize();

function meadowLand() {
  const geo = new THREE.PlaneGeometry(56, 34, 150, 100).rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) - 1, z = p.getZ(i) + 17;
    const inner = Math.max(z, shoreZ(x) - 2.4);
    p.setXYZ(i, x, ground(x, inner), inner);
  }
  return new THREE.Mesh(geo, material(
    `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    `varying vec3 vW;
    void main(){ gl_FragColor = vec4(mix(vec3(0.008, 0.065, 0.018), vec3(0.22, 0.52, 0.025), dapple(vW.xz * 0.35, uTime)), 1.0); }`,
  ));
}

export function buildPostcard() {
  const group = new THREE.Group();
  const bushes = leaves([[-8.6, 1.5, 8.2, 0.9], [-7.4, 1.0, 8.8, 0.6], [-9.8, 2.1, 7.4, 1.0], [10.5, 2.6, 8, 1.1], [-14, 1.2, 2, 1.4], [14, 2.2, -1, 1.6]], 90, 0.38);
  const arch = tree();
  arch.scale.y = 1.42; // branches lifted so the whole bridge tower shows under them
  group.add(meadowLand(), arch, grass(), flowers(), rocks(), bushes);

  const yaw = Math.atan2(-DIR.x, -DIR.z);
  const offset = EYE.clone().multiplyScalar(SCALE).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
  group.scale.setScalar(SCALE);
  group.rotation.y = yaw;
  group.position.set(WHERE.x - offset.x, WATER_Y, WHERE.z - offset.z);
  group.userData.noMirror = true;

  const eye = new THREE.Vector3(WHERE.x, WATER_Y + EYE.y * SCALE, WHERE.z);
  const look = eye.clone().addScaledVector(DIR, 40).add(new THREE.Vector3(0, 4.2, 0));
  return {
    group,
    eye,
    look,
    update(t, camera) {
      shared.uTime.value = t;
      group.visible = camera.position.distanceTo(eye) < 90; // only for its own view
    },
  };
}
