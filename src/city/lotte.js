// Lotte Hotel Saigon (formerly the Legend Hotel Saigon, 2A-4A Ton Duc Thang; listings: 17 floors, 283 rooms).
// Built from the dusk front-elevation photo and the Street View / hotel-site photos:
//  - a wide cream slab, 16 floors of small paired windows over white sills in 15 bays between solid end bays, a lighter balcony band on
//    the top floor, two end pavilions with brown caps, and a lit white "LOTTE HOTELS" sign on the roof edge;
//  - a three-storey rose-granite podium with a deep flat-roofed portico (green roof, glass pyramid skylight) on round columns;
//  - a 12-floor pale-pink wing set back on the left;
//  - the front court (lotteCourt.js) follows the map: a drive curving in from the road to the portico and out to the side street, a crescent
//    pool, one open lawn; the swimming pool lies behind. The hotel moved 22 m down the road on 2026-12-24 to stand on its mapped plot.
// Local frame (before the group is placed): +x runs toward the road, +z along it; the road fence stands at x = 38 and the podium face at x = 3.5.
import { MAT } from './materials.js';
import { LOTTE, NEXUS, toLocal } from './d1Frames.js';
import * as THREE from 'three';
import { lotteCourt } from './lotteCourt.js';
export { lotteLawn } from './lotteCourt.js';
import { box, cyl, ball, merge, mesh, canvasTexture, instances, paint } from './kit.js';
import { plant, palm, shadeTree, shrub, flowerClump, leafMaterial } from './plants.js';
import { lightPools } from './glow.js';
import { glowAtNight } from './paint.js';
import { lotteTower, lotteHorses, hedges, flags, pottedTrees, ringPave, ringKerb } from './lotteParts.js';
import { turf } from './underBridge.js';
import { lotteGarden } from './lotteGarden.js';

const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, ...o });
const letters = (text, size) => new THREE.MeshBasicMaterial({
  map: canvasTexture(512, 96, (c, cw, ch) => { c.clearRect(0, 0, cw, ch); c.fillStyle = '#ffffff'; c.font = `600 ${size}px "Helvetica Neue", Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, cw / 2, ch / 2 + 3); }, { repeat: false }),
  transparent: true, depthWrite: false, toneMapped: false,
});

export function lotteHotel() {
  // placed square to the carriageway (d1Frames.js); it hangs in the Nexus group, so its place is worked out in that frame
  const L = new THREE.Group(), [px, pz] = toLocal(NEXUS)(LOTTE.x, LOTTE.z);
  L.position.set(px, 0, pz); L.rotation.y = LOTTE.ry - NEXUS.ry;

  // ---------- the tower and its end wing (its front stands on the map's line, x about -3) ----------
  const T = new THREE.Group(); T.position.set(-17.5, 0, 22); L.add(T);
  {
    T.add(lotteTower()); L.add(lotteGarden());
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(17, 2.4), letters('LOTTE HOTELS', 62));
    sign.rotation.y = Math.PI / 2; sign.position.set(16.02, 62.65, 70); sign.material.color = new THREE.Color(0x6d5748);   // on the cornice: bronze letters by day (white on cream could not be read)
    T.add(sign);
    const lit = new THREE.Mesh(sign.geometry, letters('LOTTE HOTELS', 62)); lit.rotation.y = Math.PI / 2; lit.position.set(16.06, 62.65, 70);
    glowAtNight(lit.material = new THREE.MeshStandardMaterial({ color: 0x000000, transparent: true, depthWrite: false, alphaMap: null, map: lit.material.map, blending: THREE.AdditiveBlending, emissiveMap: lit.material.map }), 0xffffff, 1.6); T.add(lit);
  }

  // ---------- the podium and portico, 6 m proud of the tower ----------
  const P = new THREE.Group(); P.position.set(-25.5, 0, 22); L.add(P);
  {
    const st = [], gl = [], lt = [], lobby = [];
    st.push(box(22, 9.4, 46, 0xd9a893, 18, 4.7, 70), box(22.6, 0.6, 46.6, 0xc98f7a, 18, 9.7, 70));                                  // rose-granite block with a cornice
    for (let y = 1.2; y < 9; y += 1.6) st.push(box(0.1, 0.1, 46.2, 0xc58f7b, 29.05, y, 70));                                       // ashlar joints
    for (let z = 47.6; z <= 92.4; z += 3.2) { if (z > 55 && z < 85) continue; gl.push(box(0.08, 0.9, 0.9, 0x39434d, 29.04, 7.2, z)); }  // the little square windows of the upper podium
    for (let z = 47.6; z <= 92.4; z += 4.1) if (Math.abs(z - 70) > 8.6) st.push(box(0.55, 9.2, 0.7, 0xdcbfae, 29.2, 4.6, z));                                  // pilasters
    st.push(box(0.7, 0.35, 45.5, 0xe9d3c4, 29.3, 9.0, 70), box(0.5, 0.2, 14.3, 0xc19a86, 29.3, 4.5, 54.45), box(0.5, 0.2, 14.3, 0xc19a86, 29.3, 4.5, 85.55));
    // the portico: a deep flat roof with a green terrace on top, a pyramid skylight, six round columns and a pale fascia
    st.push(box(9.5, 0.5, 28, 0xe6d0c1, 34.0, 5.8, 70), box(9.6, 0.25, 28.1, 0xc9a08c, 34.0, 5.45, 70), box(0.5, 0.9, 28.2, 0xf0e2d6, 38.8, 5.9, 70));
    for (let k = 0; k < 6; k++) st.push(cyl(0.4, 0.4, 5.4, 0xdcbfae, 38.2, 2.9, 57.6 + k * 4.96, 12), cyl(0.55, 0.55, 0.3, 0xcaa593, 38.2, 0.4, 57.6 + k * 4.96, 12));
    st.push(box(9.2, 0.26, 27.2, 0xd8cab4, 34.0, 6.2, 70), box(1.2, 0.5, 25, 0xcfc0aa, 30.2, 6.5, 70));
    for (let z = 56.8; z <= 83.3; z += 1.6) st.push(box(0.24, 0.9, 0.24, 0xe9d3c4, 38.6, 6.85, z));                        // a stone balustrade round the terrace
    st.push(box(0.2, 0.14, 26.6, 0xf0e4d7, 38.6, 7.36, 70), box(6.6, 0.3, 6.6, 0xe9d3c4, 33.6, 7.95, 70), box(6.9, 0.18, 6.9, 0xc9a08c, 33.6, 8.15, 70));
    gl.push(box(6, 1.4, 6, 0xa8d8e0, 33.6, 7.25, 70));                          // a low glass lantern on the terrace
    // the entrance front: a bronze frame, eight tall panes with a transom light over each, and two pairs of doors with long pulls
    st.push(box(0.5, 0.3, 16.6, 0x5d4636, 29.3, 5.0, 70), box(0.4, 0.22, 16.4, 0x5d4636, 29.3, 0.62, 70));
    for (let k = 0; k <= 8; k++) st.push(box(0.36, 4.5, 0.2, 0x5d4636, 29.32, 2.8, 62 + k * 2));
    st.push(box(0.3, 0.14, 16.2, 0x5d4636, 29.34, 3.85, 70));
    for (let k = 0; k < 8; k++) { const z = 63 + k * 2, door = k === 3 || k === 4; (k % 3 === 1 || door ? lobby : gl).push(box(0.1, 3.1, 1.8, 0x4a666e, 29.38, 2.28, z)); (k % 2 ? lobby : gl).push(box(0.1, 0.95, 1.8, 0x4a666e, 29.38, 4.4, z));
      if (door) { st.push(box(0.14, 3.1, 0.08, 0x5d4636, 29.42, 2.28, z)); for (const e of [-0.16, 0.16]) st.push(box(0.06, 1.1, 0.05, 0xd8b06a, 29.52, 1.9, z + e)); } }
     lt.push(box(9.2, 0.1, 0.1, 0xffe3b5, 33.6, 5.3, 58), box(9.2, 0.1, 0.1, 0xffe3b5, 33.6, 5.3, 82));
    for (let k = 0; k < 4; k++) st.push(box(0.6, 0.14 + k * 0.14, 16, 0xd5b9a8, 29.8 + k * 0.55, 0.1 + k * 0.07, 70));              // steps
    for (const x of [31.4, 34, 36.6]) for (let z = 58.8; z < 82; z += 3.2) lt.push(box(0.5, 0.05, 0.5, 0xffe3b5, x, 5.31, z));                       // downlights in the portico ceiling
    // Romanesque touches (reviews: cream pillars, Eurasian Art Deco): tall arched windows between the pilasters at both ends of the podium, capitals on the portico columns, carriage lamps by the doors
    for (const z of [49.65, 53.75, 86.25, 90.35]) { gl.push(box(0.12, 3.0, 1.3, 0x2d3a44, 29.07, 3.6, z), cyl(0.65, 0.65, 0.12, 0x2d3a44, 29.07, 5.1, z, 14, 0, Math.PI / 2)); st.push(box(0.2, 0.18, 1.8, 0xf0e2d6, 29.14, 2.05, z)); }
    for (let k = 0; k < 6; k++) st.push(box(1.25, 0.32, 1.25, 0xe9d3c4, 38.2, 5.45, 57.6 + k * 4.96), cyl(0.55, 0.4, 0.34, 0xe9d3c4, 38.2, 5.15, 57.6 + k * 4.96, 12));
    for (const z of [58.5, 81.5]) { st.push(box(0.12, 0.12, 0.5, 0x59636b, 29.2, 4.2, z)); lt.push(box(0.22, 0.4, 0.3, 0xffe3b5, 29.25, 3.9, z)); }
    P.add(mesh(merge(st), glowAtNight(std({ roughness: 0.75 }), 0xffa070, 0.2)), mesh(merge(gl), std({ roughness: 0.1, metalness: 0.55 })), mesh(merge(lt), glowAtNight(new THREE.MeshStandardMaterial({ vertexColors: true }), 0xffd9a0, 1.3)), mesh(merge(lobby), glowAtNight(std({ roughness: 0.1, metalness: 0.5 }), 0xffc98a, 0.75)));
    const fs = new THREE.Mesh(new THREE.PlaneGeometry(13.5, 1.55), letters('LOTTE HOTELS & RESORTS', 32));
    fs.material.color = new THREE.Color(0x5a463c); fs.rotation.y = Math.PI / 2; fs.position.set(39.1, 5.92, 70); P.add(fs);
    const halo = new THREE.Mesh(fs.geometry, glowAtNight(new THREE.MeshStandardMaterial({ color: 0, transparent: true, depthWrite: false, map: fs.material.map, emissiveMap: fs.material.map, blending: THREE.AdditiveBlending }), 0xffe2b8, 1.8)); halo.rotation.y = Math.PI / 2; halo.position.set(39.13, 5.92, 70); P.add(halo);
    const hg = new THREE.Group(); hg.position.y = 6.15; hg.add(hedges([[37.9, 57, 37.9, 83, 0.9], [30, 56.9, 37.4, 56.9, 0.9], [30, 83.1, 37.4, 83.1, 0.9]], 25)); P.add(hg);                    // planting on the terrace (it was green boxes)
    P.add(lightPools([58, 64, 70, 76, 82].map((z) => ({ x: 34, y: 0.3, z, r: 6, halo: 0.35, hy: 4.8 })), { power: 0.6, color: 0xffd9a0 }));
  }

  L.add(lotteCourt());

  // ---------- the footway between Lotte's fence and the kerb, with tree pits and a low flower strip along the wall ----------
  {
    const pave = [], kerb = [];
    pave.push(box(2.7, 0.3, 76, 0xd6cfc0, 39.65, 0.19, 80));
    for (let z = 42.8; z < 118; z += 1.6) pave.push(box(2.7, 0.04, 0.05, 0xb5ae9f, 39.65, 0.35, z));                    // paving joints
    kerb.push(box(0.35, 0.34, 88, 0xece6d8, 41.15, 0.2, 86));
    L.add(mesh(merge(pave), std({ roughness: 0.9 })), mesh(merge(kerb), std({ roughness: 0.8 })));
    const trees = [];
    for (let z = 55; z <= 112; z += 11) trees.push({ x: 40.3, y: 0.34, z: z === 132 ? 136 : z === 99 ? 104 : z + ((z * 7) % 3), ry: z, s: 0.85 + ((z * 3) % 4) * 0.05 });
    L.add(plant(shadeTree(83, [0x4a9a20, 0x5aa824]), trees));
  }

  // ---------- the lane between The Nexus and the hotel (the map's service road runs in here): asphalt, stone kerbs, a planted strip ----------
  {
    const kerb = [], runs = [], palms = [], X0 = -46, X1 = 40.9, lane = turf([[X0, 42.2], [X1, 42.2], [X1, 46.2], [X0, 46.2]], 0.13, 0x5d5f62); lane.material = MAT.concrete(); L.add(lane);
    for (const z of [42.05, 46.35]) kerb.push(box(z > 44 ? 84 : 85, 0.3, 0.26, 0xcfc7b8, z > 44 ? -4 : -3.5, 0.15, z));
    for (let x = -40; x < 34; x += 4) kerb.push(box(1.6, 0.02, 0.1, 0xe9e6de, x, 0.142, 44.2));
    runs.push([-6, 47.0, 36, 47.0, 0.8]); L.add(mesh(merge(kerb), MAT.stone()), hedges(runs, 24));
  }
  return L;
}
