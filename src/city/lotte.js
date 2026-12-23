// Lotte Hotel Saigon (formerly the Legend Hotel Saigon, 2A-4A Ton Duc Thang; listings: 17 floors, 283 rooms).
// Built from the dusk front-elevation photo and the Street View / hotel-site photos:
//  - a wide cream slab, 16 floors of small paired windows over white sills in 15 bays between solid end bays, a lighter balcony band on
//    the top floor, two end pavilions with brown caps, and a lit white "LOTTE HOTELS" sign on the roof edge;
//  - a three-storey rose-granite podium with a deep flat-roofed portico (green roof, glass pyramid skylight) on round columns;
//  - a 12-floor pale-pink wing set back on the left;
//  - a deep lawn with a round fountain pool in front of the portico, a cobbled drive that loops round it from the gate, two bronze
//    horses on plinths, a row of flagpoles, tall king palms clustered on both sides, clipped hedges and a pink stone fence (lotteParts.js).
// Local frame (before the group is placed): +x runs toward the road, +z along it; the road fence stands at x = 38 and the podium face at x = -1.
import * as THREE from 'three';
import { riverSurface } from './riverWaves.js';
import { box, cyl, ball, merge, mesh, canvasTexture, instances, paint } from './kit.js';
import { plant, palm, shadeTree, shrub, flowerClump, leafMaterial } from './plants.js';
import { lightPools } from './glow.js';
import { glowAtNight } from './paint.js';
import { lotteTower, lotteHorses, hedges, flags, pottedTrees, ringPave, ringKerb } from './lotteParts.js';
import { turf } from './underBridge.js';

const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, ...o });
const letters = (text, size) => new THREE.MeshBasicMaterial({
  map: canvasTexture(512, 96, (c, cw, ch) => { c.clearRect(0, 0, cw, ch); c.fillStyle = '#ffffff'; c.font = `600 ${size}px "Helvetica Neue", Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, cw / 2, ch / 2 + 3); }, { repeat: false }),
  transparent: true, depthWrite: false, toneMapped: false,
});

function poolWater(opacity = 0.82) {
  const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.05, metalness: 0, transparent: true, opacity, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.4 });
  return riverSurface(m);
}

// for the grass blades near the camera: a mown height on the lawns, false on paving, beds and pools, undefined outside
export function lotteLawn(X, Z) {
  const C = Math.cos(-0.3416), S = Math.sin(-0.3416), ax = X + 259.5, az = Z - 41.7, nx = ax * C - az * S, nz = ax * S + az * C;
  const c = Math.cos(0.0633), s = Math.sin(0.0633), dx = nx - (26 - (29 * c + 70 * s)), dz = nz - (70 - (-29 * s + 70 * c)), x = dx * c - dz * s, z = dx * s + dz * c;
  if (x < -1 || x > 47.5 || z < 47 || z > 138) return undefined;
  if (Math.abs(z - 70) < 2.7 && x > 9) return false;
  if (x > 38.6) return x < 43 ? 0.09 : false;
  if (z > 92.8 || x > 36.2 || (x < 10.8 && z > 53 && z < 87) || Math.hypot(x - 23, z - 70) < 12.4) return false;
  return 0.16;
}

export function lotteHotel() {
  // placed square to the carriageway; local (29, 70) lands on Nexus-local (26, 70), the Nexus frame sitting 6 m further back
  const L = new THREE.Group();
  const dr = 0.0633, c = Math.cos(dr), sn = Math.sin(dr), PX = 29, PZ = 70, TX = 26, TZ = 70;
  L.rotation.y = dr;
  L.position.set(TX - (PX * c + PZ * sn), 0, TZ - (-PX * sn + PZ * c));

  // ---------- the tower and its end wing (set 22 m back from the original line) ----------
  const T = new THREE.Group(); T.position.x = -22; L.add(T);
  {
    T.add(lotteTower());
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(17, 2.4), letters('LOTTE HOTELS', 62));
    sign.rotation.y = Math.PI / 2; sign.position.set(16.02, 62.65, 70); sign.material.color = new THREE.Color(0x6d5748);   // on the cornice: bronze letters by day (white on cream could not be read)
    T.add(sign);
    const lit = new THREE.Mesh(sign.geometry, letters('LOTTE HOTELS', 62)); lit.rotation.y = Math.PI / 2; lit.position.set(16.06, 62.65, 70);
    glowAtNight(lit.material = new THREE.MeshStandardMaterial({ color: 0x000000, transparent: true, depthWrite: false, alphaMap: null, map: lit.material.map, blending: THREE.AdditiveBlending, emissiveMap: lit.material.map }), 0xffffff, 1.6); T.add(lit);
  }

  // ---------- the podium and portico, 6 m proud of the tower ----------
  const P = new THREE.Group(); P.position.x = -30; L.add(P);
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

  // ---------- the court (not shifted): lawn, fountain, drive loop, statues, flags, fence, hedges, palms ----------
  {
    const gr = [], stn = [], wat = [], jet = [], cob = [], fn = [], fp = [], runs = [];
    const CX = 23, CZ = 70, RING = 9;
    gr.push(box(39, 0.14, 46, 0x4f7f38, 18.5, 0.08, 70)); L.add(turf([[-1, 47], [38, 47], [38, 93], [-1, 93]], 0.16, 0x679a3e));   // an open lawn, as in the photo (it was twelve flat stripes)
    // the granite floor under the portico and the way in from the ring
    cob.push(box(10.2, 0.1, 33.6, 0x9a8c78, 4.4, 0.16, 70));
    for (let x = -0.4; x < 9.2; x += 1.2) for (let z = 53.6; z < 86.6; z += 1.2) cob.push(box(1.17, 0.12, 1.17, [0xcdb9a6, 0xc4af9b, 0xd6c4b2][Math.abs(Math.round(x * 5 + z * 3)) % 3], x, 0.17, z));
    cob.push(box(5.4, 0.12, 5.2, 0xbcae99, 11.6, 0.2, 70));
    // the cobbled drive: a ring round the pool, plus the approach from the gate; pink kerb stones either side
    const gate = (a) => Math.abs(Math.sin(a)) < 0.22;                                                              // the kerb opens at the gate and at the doors
    cob.push(cyl(RING + 1.9, RING + 1.9, 0.1, 0x9a8c78, CX, 0.18, CZ, 72)); L.add(mesh(merge(ringPave(CX, CZ, 7.05, 9.0, 0.245, 48, [0xc8b8a2, 0xbdac95, 0xd0c1ac]).concat(ringPave(CX, CZ, 9.03, 10.85, 0.245, 60, [0xbdac95, 0xd0c1ac, 0xc8b8a2]))), std({ roughness: 0.9 })));
    fn.push(...ringKerb(CX, CZ, RING + 1.95, 0.22, 0xdcbfae, gate), ...ringKerb(CX, CZ, RING - 2.05, 0.22, 0xdcbfae));
    // the way in, laid through to the road (it used to stop in the grass behind the fence line)
    for (let x = 34.3; x < 46.6; x += 1.24) for (let k = 0; k < 4; k++) cob.push(box(1.2, x > 43.6 ? 0.36 : 0.16, 1.06, [0xc8b8a2, 0xbdac95, 0xd0c1ac][(Math.round(x * 3) + k * 2) % 3], x, 0.19, 68.36 + k * 1.09));
    for (const sz of [-2.3, 2.3]) fn.push(box(10.6, 0.22, 0.25, 0xdcbfae, 38.9, 0.24, 70 + sz));
    // the round fountain pool with a tall jet and a ring of small ones
    stn.push(cyl(6.7, 6.7, 0.62, 0xd8c3b0, CX, 0.4, CZ, 44), cyl(6.2, 6.2, 0.7, 0x7fb4c0, CX, 0.4, CZ, 44));
    wat.push(cyl(5.9, 5.9, 0.7, 0x2f93ac, CX, 0.44, CZ, 44));   // water 3 cm over the pale basin floor, in a stone lip
    stn.push(cyl(0.5, 0.65, 1.3, 0xcfc2b0, CX, 1.0, CZ, 14), cyl(1.9, 0.9, 0.38, 0xd8cbb8, CX, 1.55, CZ, 20), cyl(1.15, 0.55, 0.3, 0xd8cbb8, CX, 2.35, CZ, 16), cyl(0.3, 0.4, 1.2, 0xcfc2b0, CX, 2.2, CZ, 10), cyl(0.7, 0.4, 0.22, 0xd8cbb8, CX, 3.1, CZ, 12));
    jet.push(cyl(0.04, 0.09, 2.2, 0xeaf7fb, CX, 4.3, CZ, 6));
    for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; jet.push(cyl(0.03, 0.06, 1.7, 0xeaf7fb, CX + 3.4 * Math.cos(a), 1.35, CZ + 3.4 * Math.sin(a), 6)); }
    L.add(lotteHorses([[24, 53.6, 0], [24, 86.4, Math.PI]]));
    L.add(flags([0xb3262f, 0xece8e0, 0x24407a, 0xb3262f, 0xece8e0].map((c, k) => [33.4, 80.4 + k * 2.6, c])));
    const iron = (z0, z1) => { for (let z = z0 + 0.1; z < z1; z += 0.17) fp.push(box(0.03, 0.95, 0.03, 0x4a3226, 38, 1.2, z)); for (const y of [0.85, 1.55]) fp.push(box(0.05, 0.05, z1 - z0, 0x4a3226, 38, y, (z0 + z1) / 2)); };   // brown iron railings on the low wall
    // the pink stone fence with pyramid-capped posts, and the hedges behind it
    for (const [z0, z1] of [[47, 62.5], [77.5, 93]]) { fn.push(box(0.5, 0.7, z1 - z0, 0xd2a592, 38, 0.38, (z0 + z1) / 2)); runs.push([36.9, z0 + 0.6, 36.9, z1 - 0.6]); iron(z0, z1); }
    for (let z = 47.5; z <= 93; z += 6.5) if (z < 62.5 || z > 77.5) fn.push(box(1.0, 1.6, 1.0, 0xd2a592, 38, 0.8, z), cyl(0.05, 0.78, 0.7, 0xcf9f8b, 38, 1.95, z, 4));
    runs.push([10, 55, 10, 66.4], [10, 73.6, 10, 85]);                                                                         // the clipped hedge along the portico front
    const lampsL = [], headsL = [], pools = [];
    for (let i = 0; i < 10; i++) {                                                                                         // carriage lamps and a flower ring round the drive
      const a = 0.45 + (i / 10) * (Math.PI * 2 - 0.9), x = CX + (RING + 4.1) * Math.cos(a), z = CZ + (RING + 4.1) * Math.sin(a);
      lampsL.push(cyl(0.07, 0.1, 3.4, 0x2f3a40, x, 1.9, z, 8), cyl(0.2, 0.12, 0.3, 0x2f3a40, x, 3.7, z, 8)); headsL.push(ball(0.3, 0xfff1d0, x, 4.0, z, 2)); pools.push({ x, y: 0.3, z, r: 5, halo: 0.4, hy: 4 });
    }
    for (let i = 0; i < 44; i++) {   // a low clipped hedge ring round the drive, open at the gate and toward the doors
      const a = (i / 44) * Math.PI * 2, b = ((i + 1) / 44) * Math.PI * 2, m = (a + b) / 2; if (Math.abs(Math.sin(m)) < 0.36) continue;
      runs.push([CX + (RING + 2.7) * Math.cos(a), CZ + (RING + 2.7) * Math.sin(a), CX + (RING + 2.7) * Math.cos(b), CZ + (RING + 2.7) * Math.sin(b), 0.8]);
    }
    for (const z of [58, 82]) { lampsL.push(cyl(0.1, 0.13, 6.4, 0x59636b, 38.9, 3.3, z, 8), box(0.1, 0.1, 1.8, 0x59636b, 38.9, 6.6, z + 0.9), box(0.1, 0.1, 1.8, 0x59636b, 38.9, 6.6, z - 0.9)); headsL.push(box(0.4, 0.14, 0.5, 0xfff1d0, 38.9, 6.5, z + 1.8), box(0.4, 0.14, 0.5, 0xfff1d0, 38.9, 6.5, z - 1.8)); pools.push({ x: 37.5, y: 0.3, z, r: 9, halo: 0.5, hy: 6.3 }); }
    L.add(mesh(merge(gr), std({ roughness: 0.95 })), hedges(runs, 21), mesh(merge(cob), std({ roughness: 0.95 })), mesh(merge(fn), std({ roughness: 0.9 })),
      mesh(merge(stn), std({ roughness: 0.8 })), mesh(merge(wat), poolWater(0.78)), mesh(merge(jet), std({ roughness: 0.2, transparent: true, opacity: 0.6 })),
      mesh(merge(fp), std({ roughness: 0.4, metalness: 0.6 })), mesh(merge(lampsL), std({ roughness: 0.5, metalness: 0.5 })),
      mesh(merge(headsL), glowAtNight(new THREE.MeshStandardMaterial({ vertexColors: true }), 0xfff1d0, 3)));
    L.add(lightPools(pools.concat([{ x: CX, y: 0.4, z: CZ, r: 12, halo: 0.5, hy: 3 }, { x: 9, y: 0.3, z: 70, r: 9, halo: 0.5, hy: 5 }]), { power: 0.5, color: 0xffd9a0 }));

    // tall king palms in tight clusters on both sides of the court, a few more by the portico
    const palms = [];                                                                                                    // two staggered avenues of king palms flank the court, a few more by the portico (photo)
    for (let i = 0; i < 8; i++) { const x = 9 + i * 3.4; palms.push({ x, y: 0.2, z: 50.2 + (i % 2) * 2.6, ry: i * 1.9, s: 0.95 + (i % 3) * 0.06 }, { x: x + 0.8, y: 0.2, z: 89.8 - (i % 2) * 2.6, ry: i * 2.3, s: 0.95 + (i % 3) * 0.06 }); }
    for (const z of [58.6, 81.4]) palms.push({ x: 8.6, y: 0.2, z, ry: z, s: 1.0 });
    const greens = [0x2c7428, 0x37832e, 0x2a6b26];
    L.add(plant(palm(7, greens), palms.filter((_, i) => i % 2 === 0)), plant(palm(13, greens), palms.filter((_, i) => i % 2 === 1)));
    // soft pale-pink flower clumps along the fence and the portico hedge instead of bright balls
    const bloom = [];
    for (let z = 49; z <= 91; z += 3.4) if (z < 61.5 || z > 78.5) bloom.push({ x: 36.1, y: 0.15, z, ry: z, s: 0.8 });
    for (let z = 58; z <= 82; z += 3.2) if (Math.abs(z - 70) > 3.6) bloom.push({ x: 9.2, y: 0.15, z, ry: z * 2, s: 0.7 });
    L.add(instances(flowerClump(43, 0xf3c0cf), leafMaterial, bloom, false));

    // trimmed trees in blue glazed pots at the doors
    L.add(pottedTrees([[9.2, 63.6], [9.2, 76.4], [9.2, 54], [9.2, 86]]));
  }

  // ---------- the poolside garden south of the lawn (hotel site: "the largest outdoor pool in the area", a lush garden, a pool bar, a kids' pool) ----------
  {
    const deck = [], cope = [], wat = [], flo = [], lounge = [], par = [], bar = [], fnz = [];
    const ZC = 113;
    const ring = (R, tube, y, color, x, z, sy = 1) => { const g = new THREE.TorusGeometry(R, tube, 8, 40); g.rotateX(Math.PI / 2); g.scale(1, sy, 1); g.translate(x, y, z); return paint(g, color); };
    const tile = [], lip = [], rail = [], towel = [], cab = [], drape = [], jetz = [], flo2 = [];
    deck.push(box(48, 0.14, 33, 0xdccfb8, 13, 0.07, ZC));
    // paving: a darker border and pale inset bands every 4 m so the deck reads as laid stone slabs
    deck.push(box(48, 0.02, 1.0, 0xb9a98c, 13, 0.15, 96.8), box(48, 0.02, 1.0, 0xb9a98c, 13, 0.15, 129.2), box(1.0, 0.02, 33, 0xb9a98c, -10.6, 0.15, ZC), box(1.0, 0.02, 33, 0xb9a98c, 36.6, 0.15, ZC));
    for (let x = -8; x < 37; x += 4) deck.push(box(0.07, 0.02, 31, 0xc9baa0, x, 0.155, ZC));
    for (let z = 99; z < 130; z += 4) deck.push(box(46, 0.02, 0.07, 0xc9baa0, 13, 0.156, z));
    const blobs = [[4, 113, 7.2], [13, 110, 6.2], [21, 114, 5.2], [-3, 115, 5.0]];
    for (const [x, z, r] of blobs) {
      cope.push(cyl(r + 0.9, r + 0.9, 0.2, 0xcdbfa6, x, 0.2, z, 36)); wat.push(cyl(r, r, 0.12, 0x3bb0c8, x, 0.27, z, 36)); flo.push(cyl(r, r, 0.02, 0x9fd3de, x, 0.31, z, 36));
      flo2.push(cyl(r * 0.72, r * 0.72, 0.02, 0x6cc3d4, x, 0.315, z, 36), cyl(r * 0.4, r * 0.4, 0.02, 0x3f9fb8, x, 0.32, z, 36));       // the floor deepens toward the middle
      lip.push(ring(r + 0.3, 0.15, 0.34, 0xf1e9d8, x, z, 0.7), ring(r + 0.62, 0.05, 0.3, 0xa89a82, x, z));                                  // pale rolled coping and a dark shadow-joint outside it
      tile.push(ring(r - 0.05, 0.07, 0.33, 0x8fdde6, x, z));                                                                                   // glazed tile waterline band
    }
    // blue-tiled steps and stainless ladders at the rims
    for (const [x, z, a] of [[4, 113, 1.1], [13, 110, -0.8], [21, 114, 2.4]]) { const r = blobs.find((b) => b[0] === x)[2];
      for (const o of [-0.45, 0.45]) { const px = x + Math.cos(a) * (r + 0.35) + Math.cos(a + Math.PI / 2) * o, pz = z + Math.sin(a) * (r + 0.35) + Math.sin(a + Math.PI / 2) * o;
        rail.push(cyl(0.035, 0.035, 1.1, 0xc9d1d6, px, 0.85, pz, 6), cyl(0.035, 0.035, 0.7, 0xc9d1d6, x + Math.cos(a) * (r - 0.15) + Math.cos(a + Math.PI / 2) * o, 0.6, z + Math.sin(a) * (r - 0.15) + Math.sin(a + Math.PI / 2) * o, 6, 0, 0)); }
      rail.push(box(0.05, 0.05, 0.9, 0xc9d1d6, x + Math.cos(a) * (r + 0.35), 1.35, z + Math.sin(a) * (r + 0.35), -a)); }
    // a stone feature wall with a sheet of falling water into the west pool, and two arching jets in the middle pool
    deck.push(box(0.9, 1.6, 6.5, 0xb7a58a, -9.2, 0.9, 115));
    jetz.push(box(0.12, 1.3, 5.6, 0xdff4f8, -8.7, 0.95, 115), box(1.0, 0.04, 5.8, 0xdff4f8, -8.2, 0.34, 115));
    for (const sgn of [-1, 1]) for (let k = 0; k < 5; k++) { const t = k / 4; jetz.push(cyl(0.03, 0.03, 2.2, 0xffffff, 13 + sgn * 1.5, 0.85, 110 + (t - 0.5) * 3.2, 5, 0, sgn * 0.55)); }
    // stone planters with clipped topiary and flowers round the deck, and a pale mosaic inlay band
    for (const [x, z] of [[-9.6, 98.2], [36, 98.2], [-9.6, 128.2], [36, 128.2], [9, 98.2], [9, 128.4], [20.5, 98.2]]) {
      cab.push(box(1.5, 0.6, 1.5, 0xd2c3a8, x, 0.45, z), box(1.3, 0.06, 1.3, 0x4a3a2c, x, 0.78, z), ball(0.62, 0x2f7a35, x, 1.35, z, 1), ball(0.14, 0xf06a8a, x + 0.35, 1.7, z + 0.3, 1), ball(0.14, 0xffe27a, x - 0.4, 1.6, z - 0.2, 1), ball(0.14, 0xffffff, x + 0.1, 1.95, z - 0.4, 1));
    }
    for (let x = -8; x < 36; x += 2) deck.push(box(1.0, 0.02, 0.5, x % 4 ? 0x5fb8c8 : 0xe9dcc0, x, 0.16, 97.4));
    // pool toys: ring floats and a flamingo-pink lilo
    for (const [x, z, c] of [[2, 112, 0xff7a8a], [8, 115, 0xffd05a], [15, 108, 0x5fc7a8], [20, 115, 0xff9b4d]]) tile.push(ring(0.55, 0.17, 0.36, c, x, z, 0.8));
    towel.push(box(1.7, 0.04, 0.6, 0xff9b4d, 0.4, 0.62, 101.4), box(1.7, 0.04, 0.6, 0x2f9fb8, 5.6, 0.62, 101.4), box(1.7, 0.04, 0.6, 0xf3e7c8, 10.8, 0.62, 124.6), box(1.7, 0.04, 0.6, 0xe85d75, 21.2, 0.62, 124.6));
    // two cabanas on the north deck: white posts, a flat canopy, drawn curtains and a cushioned daybed
    for (const cx of [-8.5, 24.5]) { const cz = 99.2;
      for (const [dx, dz] of [[-2, -1.4], [2, -1.4], [-2, 1.4], [2, 1.4]]) cab.push(cyl(0.07, 0.07, 3.0, 0xf6f4ee, cx + dx, 1.65, cz + dz, 6));
      cab.push(box(4.8, 0.18, 3.6, 0xf6f4ee, cx, 3.2, cz), box(5.2, 0.1, 4.0, 0xd9cfba, cx, 3.35, cz), box(3.4, 0.4, 2.0, 0xf2eadb, cx, 0.45, cz), box(3.2, 0.2, 1.8, 0x2f9fb8, cx, 0.75, cz));
      drape.push(box(0.05, 2.7, 1.0, 0xfbf9f4, cx - 2.0, 1.7, cz - 1.0), box(0.05, 2.7, 1.0, 0xfbf9f4, cx + 2.0, 1.7, cz - 1.0), box(0.05, 2.7, 1.0, 0xfbf9f4, cx - 2.0, 1.7, cz + 1.0), box(0.05, 2.7, 1.0, 0xfbf9f4, cx + 2.0, 1.7, cz + 1.0)); }
    // swim-up bar stools and a row of low deck lamps
    for (let k = 0; k < 4; k++) cab.push(cyl(0.05, 0.05, 0.75, 0x4a3a2c, 27 + k * 2, 0.55, 120.2, 6), cyl(0.28, 0.28, 0.1, 0xc0392b, 27 + k * 2, 0.97, 120.2, 10));
    for (let x = -6; x < 36; x += 6) cab.push(cyl(0.08, 0.1, 0.8, 0x3b3f42, x, 0.55, 96.9, 6), ball(0.14, 0xfff1d0, x, 1.0, 96.9, 1));
    cope.push(cyl(3.4, 3.4, 0.2, 0xcdbfa6, 29, 0.2, 105, 24)); wat.push(cyl(2.7, 2.7, 0.12, 0x5fcce0, 29, 0.27, 105, 24)); flo.push(cyl(2.7, 2.7, 0.02, 0xaee0ea, 29, 0.31, 105, 24));      // the children's pool
    for (let i = 0; i < 12; i++) { const z = i < 6 ? 101.4 : 124.6, x = -6 + (i % 6) * 5.2; lounge.push(box(2.0, 0.3, 0.75, 0xf4f1ea, x, 0.45, z), box(0.7, 0.5, 0.75, 0xf4f1ea, x - 1.0, 0.75, z, 0, 0, 0.7), box(0.12, 0.3, 0.75, 0x2f6f8f, x + 0.9, 0.4, z)); }
    for (const [x, z, c] of [[-3, 100, 0xf3e7c8], [7, 100, 0xc0392b], [17, 100, 0xf3e7c8], [-3, 126, 0xc0392b], [7, 126, 0xf3e7c8], [17, 126, 0xc0392b]]) par.push(cyl(0.05, 0.05, 2.6, 0xdddddd, x, 1.4, z, 6), cyl(0.05, 2.0, 0.6, c, x, 2.85, z, 10));
    bar.push(box(9, 3.2, 5.4, 0xe9ddc6, 30, 1.7, 124), box(10.4, 0.5, 6.8, 0x7a5a48, 30, 3.5, 124), box(8.4, 1.1, 0.5, 0x4a3a2c, 30, 0.9, 121.2), box(8.4, 0.12, 0.5, 0xe6d9c0, 30, 1.5, 121.2));
    fnz.push(box(0.5, 0.7, 36, 0xd2a592, 38, 0.38, 112));
    for (let z = 95; z <= 130; z += 6.5) fnz.push(box(1.0, 1.6, 1.0, 0xd2a592, 38, 0.8, z), cyl(0.05, 0.78, 0.7, 0xcf9f8b, 38, 1.95, z, 4));
    for (let z = 94.4; z < 130; z += 0.17) fnz.push(box(0.03, 0.95, 0.03, 0x4a3226, 38, 1.2, z)); for (const y of [0.85, 1.55]) fnz.push(box(0.05, 0.05, 36, 0x4a3226, 38, y, 112));
    L.add(hedges([[37, 95, 37, 129], [-10, 130.4, 36, 130.4]], 22));
    L.add(mesh(merge(deck), std({ roughness: 0.9 })), mesh(merge(cope), std({ roughness: 0.85 })), mesh(merge(flo), std({ roughness: 0.6 })), mesh(merge(wat), poolWater(0.78)),
      mesh(merge(flo2), std({ roughness: 0.6 })), mesh(merge(lip), std({ roughness: 0.6 })), mesh(merge(tile), std({ roughness: 0.35 })), mesh(merge(rail), std({ roughness: 0.25, metalness: 0.7 })),
      mesh(merge(towel), std({ roughness: 0.9 })), mesh(merge(cab), std({ roughness: 0.75 })), mesh(merge(drape), std({ roughness: 0.95 })), mesh(merge(jetz), std({ roughness: 0.15, transparent: true, opacity: 0.55 })),
      mesh(merge(lounge), std({ roughness: 0.7 })), mesh(merge(par), std({ roughness: 0.8 })), mesh(merge(bar), std({ roughness: 0.8 })), mesh(merge(fnz), std({ roughness: 0.9 })));
    const pp = [];
    for (let i = 0; i < 9; i++) pp.push({ x: -8 + i * 5.2, y: 0.2, z: 129 - (i % 2) * 1.4, ry: i * 2.4, s: 1.1 + (i % 3) * 0.1 });
    for (const z of [97.5, 128.5]) pp.push({ x: 37, y: 0.2, z, ry: z, s: 1.2 });
    L.add(plant(palm(9), pp));
    L.add(lightPools([{ x: 8, y: 0.3, z: ZC, r: 14, halo: 0.5, hy: 3 }, { x: 30, y: 0.3, z: 124, r: 8, halo: 0.5, hy: 3.4 }], { power: 0.5, color: 0xffe0a8 }));
    L.add(lightPools([{ x: 4, y: 0.35, z: 113, r: 7, halo: 0.4, hy: 0.6 }, { x: 13, y: 0.35, z: 110, r: 6, halo: 0.4, hy: 0.6 }, { x: 21, y: 0.35, z: 114, r: 5, halo: 0.4, hy: 0.6 }], { power: 0.7, color: 0x6fe6ff }));      // aqua light from under the water at night
  }

  // ---------- the verge between Lotte's fence and the kerb: a real lawn, a paved footway with tree pits, a clipped hedge and soft flower beds ----------
  {
    const grass = canvasTexture(256, 256, (c, w, h) => {
      c.fillStyle = '#5c9a44'; c.fillRect(0, 0, w, h);
      let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 2600; i++) { c.fillStyle = ['#6aab4e', '#4f8c3a', '#74b556', '#477f35', '#7dbd5c'][i % 5]; const x = rnd() * w, y = rnd() * h, l = 3 + rnd() * 6; c.fillRect(x, y, 1, l); }
      for (let i = 0; i < 40; i++) { c.fillStyle = i % 2 ? '#f4efe0' : '#f3d36b'; c.fillRect(rnd() * w, rnd() * h, 2, 2); }       // clover and daisy flecks
      c.fillStyle = 'rgba(255,255,255,0.05)'; c.fillRect(0, 0, w, h / 2);                                                // a mown stripe
    });
    grass.repeat.set(2, 24);
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 100), new THREE.MeshStandardMaterial({ map: grass, roughness: 1 }));
    lawn.rotation.x = -Math.PI / 2; lawn.position.set(40.9, 0.09, 88); lawn.receiveShadow = true;
    L.add(lawn);
    const pave = [], hedge = [], kerb = [];
    pave.push(box(2.6, 0.3, 100, 0xd6cfc0, 45.7, 0.19, 88));
    for (let z = 38.8; z < 138; z += 1.6) pave.push(box(2.6, 0.04, 0.05, 0xb5ae9f, 45.7, 0.35, z));                    // paving joints
    kerb.push(box(0.35, 0.34, 100, 0xece6d8, 47.15, 0.2, 88));
    for (const [z0, z1] of [[38.5, 62], [78, 127], [132, 138]]) hedge.push([43.6, z0, 43.6, z1, 0.85]);
    L.add(mesh(merge(pave), std({ roughness: 0.9 })), mesh(merge(kerb), std({ roughness: 0.8 })), hedges(hedge, 23));
    const trees = [], beds = [], tufts = [];
    for (let z = 44; z <= 134; z += 11) trees.push({ x: 45.7, y: 0.34, z: z === 132 ? 136 : z + ((z * 7) % 3), ry: z, s: 0.85 + ((z * 3) % 4) * 0.05 });
    for (let z = 40; z <= 136; z += 2.6) if (z < 62 || (z > 78 && z < 121)) beds.push({ x: 42.4, y: 0.1, z, ry: z * 3, s: 0.85 }, { x: 40.6, y: 0.1, z: z + 1.3, ry: z, s: 0.6 });
    for (let z = 39; z < 122; z += 3.7) if (Math.abs(z - 70) > 3.2) tufts.push({ x: 39.6 + ((z * 5) % 3) * 0.1, y: 0.1, z, ry: z * 2, s: 0.55 });
    L.add(plant(shadeTree(83, [0x4a9a20, 0x5aa824]), trees), instances(flowerClump(47, 0xf1b8c8), leafMaterial, beds, false), instances(shrub(61, [0x4f8c3a, 0x5f9f45, 0x6aab4e]), leafMaterial, tufts, false));
  }

  // ---------- the garden north of the court: a curved paved walk, clipped hedges, flower beds, shade trees and benches ----------
  {
    const pv = [], hd = [], bn = [];
    for (let i = 0; i < 26; i++) { const t = i / 25, x = 10 + t * 34, z = 33 + Math.sin(t * Math.PI * 1.4) * 3.2; pv.push(box(2.2, 0.1, 1.6, i % 2 ? 0xd8cdbb : 0xcfc3b0, x, 0.17, z, -Math.cos(t * Math.PI * 1.4) * 0.35)); }
    hd.push([15, 27.5, 29, 27.5, 0.85], [30, 39.5, 42, 39.5, 0.85]);
    for (const [x, z] of [[18, 36.4], [32, 29.8]]) bn.push(box(1.8, 0.1, 0.5, 0x8a6a48, x, 0.55, z), box(1.8, 0.4, 0.06, 0x8a6a48, x, 0.8, z + 0.25), box(0.08, 0.4, 0.4, 0x4a4a4a, x - 0.8, 0.3, z), box(0.08, 0.4, 0.4, 0x4a4a4a, x + 0.8, 0.3, z));
    L.add(mesh(merge(pv), std({ roughness: 0.85 })), hedges(hd, 24), mesh(merge(bn), std({ roughness: 0.8 })));
    const trees = [], beds = [], tufts = [], palms = [];
    for (const [x, z] of [[14, 29], [26, 38.5], [40, 33], [20, 41], [34, 26]]) trees.push({ x, y: 0.1, z, ry: x * z, s: 0.95 + ((x * 3) % 4) * 0.05 });
    for (let x = 11; x < 46; x += 2.3) beds.push({ x, y: 0.1, z: 31.6 + Math.sin(((x - 10) / 34) * Math.PI * 1.4) * 3.2 + ((x * 7) % 2 ? 1.6 : -1.6), ry: x, s: 0.8 });
    for (let x = 10; x < 46; x += 3.1) tufts.push({ x, y: 0.1, z: 26 + ((x * 5) % 3), ry: x * 2, s: 0.6 }, { x: x + 1, y: 0.1, z: 40.6 + ((x * 3) % 2), ry: x, s: 0.55 });
    for (let x = 12; x < 44; x += 7) palms.push({ x, y: 0.1, z: 24.4, ry: x, s: 0.85 });
    L.add(plant(shadeTree(83, [0x4a9a20, 0x5aa824]), trees), instances(flowerClump(52, 0xf1b8c8), leafMaterial, beds, false), instances(shrub(61, [0x4f8c3a, 0x5f9f45, 0x6aab4e]), leafMaterial, tufts, false), plant(palm(11, [0x2c7428, 0x37832e, 0x2a6b26]), palms));
  }
  return L;
}
