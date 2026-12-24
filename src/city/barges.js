// Firework launch barges, moored on the river: moved out of marina.js so the Bạch Đằng show can use them too.
// Each is 27 m long along x, its deck 1.9 m above the water (y -0.55); spots are [x, z].
import * as THREE from 'three';
import { v3, box, cyl, rod, merge, mesh } from './kit.js';
import { glowAtNight } from './paint.js';
import { lightPools } from './glow.js';

const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, ...o });

export function launchBarges(spots) {
  const site = new THREE.Group(); site.name = 'launchBarges';
  const hull = [], deck = [], tubes = [], mast = [], red = [], green = [], work = [], bargeBlack = [];
  for (const [bx, bz] of spots) {
    hull.push(box(24, 1.7, 8.4, 0x2b5486, bx, -1.65, bz), box(24.6, 0.25, 8.9, 0x697682, bx, -0.74, bz));   // painted blue hull (TurboSquid / Dredge Brokers flat-deck barge photos)
    hull.push(box(1.4, 1.2, 8.6, 0x2f3a46, bx + 12.5, -1.35, bz, 0, 0, 0.5));
    deck.push(box(23.2, 0.12, 7.8, 0x4a4f55, bx, -0.6, bz));
    // mortar racks, as on real fireworks barges (Flickr "Marquette fireworks platform: mortars on barge", Getty Sydney harbour mortar racks, found with Bing Images):
    // timber-framed racks of 3 x 3 coloured fibre tubes with open dark mouths, in two rows either side of a central aisle, yellow cables along the aisle,
    // a yellow control cabin at the stern, painted safety lines, and tyre fenders hung on the hull sides
    const tubeCols = [0x4f9a4a, 0xb9855a, 0xc9622e];
    for (const sd of [-1, 1]) for (let i = 0; i < 8; i++) {
      const rx = bx - 8.4 + i * 2.4, rz = bz + sd * 1.95, tc = tubeCols[(i + (sd > 0 ? 1 : 0)) % 3], th = i % 2 ? 1.05 : 1.35;
      deck.push(box(2.0, 0.14, 2.0, 0xb98f5a, rx, -0.46, rz));
      for (const [ax, az] of [[-0.95, -0.95], [0.95, -0.95], [0.95, 0.95], [-0.95, 0.95]]) deck.push(box(0.1, th * 0.8, 0.1, 0xc8a06a, rx + ax, -0.39 + th * 0.4, rz + az));
      deck.push(box(2.0, 0.08, 0.1, 0xc8a06a, rx, -0.39 + th * 0.6, rz - 0.95), box(2.0, 0.08, 0.1, 0xc8a06a, rx, -0.39 + th * 0.6, rz + 0.95));
      for (let a2 = -1; a2 <= 1; a2++) for (let b2 = -1; b2 <= 1; b2++) {
        tubes.push(cyl(0.25, 0.25, th, tc, rx + a2 * 0.62, -0.39 + th / 2, rz + b2 * 0.62, 7));
        bargeBlack.push(cyl(0.19, 0.19, 0.02, 0x14161a, rx + a2 * 0.62, -0.38 + th, rz + b2 * 0.62, 7));
      }
    }
    deck.push(box(2.6, 2.1, 3.0, 0xe2b934, bx - 10.4, 0.45, bz), box(2.8, 0.14, 3.2, 0x5d6469, bx - 10.4, 1.55, bz), box(0.04, 0.7, 2.2, 0x2a3138, bx - 9.08, 0.7, bz));   // yellow control cabin with a window strip
    deck.push(box(23.2, 0.02, 0.16, 0xe6c84a, bx, -0.53, bz - 3.55), box(23.2, 0.02, 0.16, 0xe6c84a, bx, -0.53, bz + 3.55));   // painted safety lines
    for (const cz of [-0.35, 0.35]) mast.push(rod(v3(bx - 8.8, -0.5, bz + cz), v3(bx + 10, -0.5, bz + cz), 0.03, 0.03, 0xe8c030, 4));   // firing cables along the aisle
    for (let i = 0; i < 4; i++) deck.push(box(0.5, 0.25, 0.4, 0xd96a1e, bx - 6 + i * 4.2, -0.45, bz + (i % 2 ? 0.6 : -0.6)));   // firing boxes
    // from the barge photos (TurboSquid flat deck barge, Dredge Brokers work barge, found with Bing Images): a deck-edge rubbing strake, twin bollards on plates at the corners,
    // a slim rail on posts with two wires, and chains that hang each tyre
    for (const e of [-1, 1]) {   // raked bow and stern (the photos show sloped plate ends, not square boxes), with a deck-colour cap and a fender strip
      hull.push(box(2.6, 1.75, 8.4, 0x2b5486, bx + e * 12.55, -1.62, bz, 0, 0, -e * 0.5), box(0.9, 0.25, 8.9, 0x697682, bx + e * 13.1, -0.74, bz), box(0.2, 0.3, 8.4, 0x1a1c20, bx + e * 13.45, -1.1, bz));
    }
    for (const sd of [-1, 1]) {
      deck.push(box(24.2, 0.12, 0.12, 0x9aa5ae, bx, -0.9, bz + sd * 4.26));
      for (const cxm of [-10.9, 10.5]) { deck.push(box(0.8, 0.05, 0.6, 0x5d6469, bx + cxm, -0.52, bz + sd * 3.3)); for (const dd of [-0.18, 0.18]) bargeBlack.push(cyl(0.12, 0.15, 0.4, 0x1a1c20, bx + cxm + dd, -0.3, bz + sd * 3.3, 8), cyl(0.18, 0.14, 0.07, 0x23262b, bx + cxm + dd, -0.08, bz + sd * 3.3, 8)); }
      for (let i = -2; i <= 2; i++) mast.push(rod(v3(bx + i * 4.5, -0.55, bz + sd * 4.15), v3(bx + i * 4.5, -1.15, bz + sd * 4.4), 0.025, 0.025, 0x6b717a, 4));
      for (let x = -11; x <= 11; x += 2.75) mast.push(rod(v3(bx + x, -0.54, bz + sd * 3.85), v3(bx + x, 0.4, bz + sd * 3.85), 0.03, 0.03, 0xc9d0d4, 5));
      for (const ry of [0.38, -0.05]) mast.push(rod(v3(bx - 11, ry, bz + sd * 3.85), v3(bx + 11, ry, bz + sd * 3.85), 0.014, 0.014, 0xc9d0d4, 4));
    }
    for (const sd of [-1, 1]) for (let i = -2; i <= 2; i++) bargeBlack.push(cyl(0.36, 0.36, 0.3, 0x17181b, bx + i * 4.5, -1.25, bz + sd * 4.5, 10, Math.PI / 2));   // tyre fenders
    mast.push(cyl(0.12, 0.16, 5, 0x4a4f55, bx - 11, 1.9, bz, 6));
    work.push(box(0.9, 0.35, 0.5, 0xffffff, bx - 11, 4.6, bz));
    red.push(new THREE.SphereGeometry(0.28, 6, 4).translate(bx + 11.6, 0.3, bz - 3.7));
    green.push(new THREE.SphereGeometry(0.28, 6, 4).translate(bx + 11.6, 0.3, bz + 3.7));
  }
  site.add(mesh(merge(hull), std({ roughness: 0.7 })), mesh(merge(deck), std({ roughness: 0.9 })), mesh(merge(tubes), std({ roughness: 0.8 })), mesh(merge(mast), std()), mesh(merge(bargeBlack), std({ roughness: 0.9 })));
  site.add(new THREE.Mesh(merge(work), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xffffff }), 0xfff0d0, 3.2)));
  site.add(new THREE.Mesh(merge(red), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xff3a2a }), 0xff2a1a, 3)), new THREE.Mesh(merge(green), glowAtNight(new THREE.MeshStandardMaterial({ color: 0x40ff80 }), 0x30ff70, 3)));
  site.add(lightPools(spots.map(([x, z]) => ({ x, y: -0.5, z, r: 16, halo: 0 })), { power: 0.35, color: 0xffd9a0 }));
  return site;
}
