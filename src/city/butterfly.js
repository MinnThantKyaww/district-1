// One butterfly look for the whole city: the painted wing from the meadow (dark outline, a bigger fore lobe and a smaller hind lobe, a colour
// gradient from the body outward, a few white spots on the tip). Four colourways. The wing is flat and hinged at x = 0 so a flapping pair is
// two meshes (one mirrored), or two instances.
import * as THREE from 'three';
import { canvasTexture } from './kit.js';

const COLOURWAYS = [['#ffd23a', '#f26a10'], ['#8ad8ff', '#1a5ae0'], ['#ffffff', '#f2d8f0'], ['#ffb0d8', '#d02a7a']];
export const BUTTERFLY_KINDS = COLOURWAYS.length;

const wingArt = (a, b) => canvasTexture(128, 128, (c) => {
  const lobe = (x, y, rx, ry, turn) => {
    c.fillStyle = '#15100c';
    c.beginPath(); c.ellipse(x, y, rx, ry, turn, 0, 7); c.fill();
    const g = c.createRadialGradient(10, 64, 4, x, y, rx);
    g.addColorStop(0, a); g.addColorStop(1, b);
    c.fillStyle = g;
    c.beginPath(); c.ellipse(x - 3, y, rx * 0.8, ry * 0.76, turn, 0, 7); c.fill();
  };
  lobe(60, 40, 62, 34, -0.35);
  lobe(44, 92, 44, 30, 0.45);
  c.fillStyle = '#fff';
  for (let i = 0; i < 7; i++) c.fillRect(96 + (i % 3) * 9, 10 + i * 8, 4, 4);
}, { repeat: false });

let maps = null;
// fresh materials each call (a scene may tint its own), but the four painted textures are made once
export function butterflyMaterials() {
  maps ??= COLOURWAYS.map(([a, b]) => wingArt(a, b));
  return maps.map((map) => new THREE.MeshBasicMaterial({ map, alphaTest: 0.4, side: THREE.DoubleSide, color: 0xdddddd }));
}
// a flat wing of the given size, hinged along its inner edge
export const butterflyWing = (size = 0.17) => new THREE.PlaneGeometry(size, size).translate(size / 2, 0, 0).rotateX(-Math.PI / 2);
