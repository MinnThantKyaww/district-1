// Lotte Hotel Saigon (formerly the Legend Hotel Saigon, 2A-4A Ton Duc Thang; listings: 17 floors, 283 rooms).
// Built from the dusk front-elevation photo and the Street View / hotel-site photos:
//  - a wide cream slab, 16 floors of small paired windows over white sills in 15 bays between solid end bays, a lighter balcony band on
//    the top floor, two end pavilions with brown caps, and a lit white "LOTTE HOTELS" sign on the roof edge;
//  - a three-storey rose-granite podium with a deep flat-roofed portico (green roof, glass pyramid skylight) on round columns;
//  - a 12-floor pale-pink wing set back on the left;
//  - a deep lawn with a round fountain pool in front of the portico, a cobbled drive that loops round it from the gate, two bronze
//    statues on plinths, a row of flagpoles, tall king palms clustered on both sides, clipped hedges and a pink stone fence.
// Local frame (before the group is placed): +x runs toward the road, +z along it; the road fence stands at x = 38 and the podium face at x = -1.
import * as THREE from 'three';
import { box, cyl, ball, merge, mesh, canvasTexture, instances, paint } from './kit.js';
import { glassMaterial } from './marina.js';
import { plant, palm, shadeTree, shrub, flowerClump, leafMaterial } from './plants.js';
import { lightPools } from './glow.js';
import { glowAtNight } from './paint.js';

const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, ...o });
const letters = (text, size) => new THREE.MeshBasicMaterial({
  map: canvasTexture(512, 96, (c, cw, ch) => { c.clearRect(0, 0, cw, ch); c.fillStyle = '#ffffff'; c.font = `600 ${size}px "Helvetica Neue", Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, cw / 2, ch / 2 + 3); }, { repeat: false }),
  transparent: true, depthWrite: false, toneMapped: false,
});

// still water: a clear teal skin with drifting ripple normals, a bright sky sheen and tiny sun glints (all in the shader, one clock for every pool)
const poolT = { value: 0 };
if (typeof requestAnimationFrame === 'function') { const tick = (t) => { poolT.value = t / 1000; requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
function poolWater(opacity = 0.82) {
  const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.05, metalness: 0, transparent: true, opacity, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.4 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uPoolT = poolT;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; uniform float uPoolT;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec2 q = vWp.xz; float t = uPoolT;
        vec2 g = vec2(cos(q.x*2.9+t*1.3)+cos((q.x+q.y)*4.7-t*1.9)+cos(q.x*7.3-q.y*5.1+t*2.3), cos(q.y*3.3-t*1.1)+cos((q.x-q.y)*5.3+t*1.6)+cos(q.y*8.1+q.x*4.4-t*2.1)) * 0.03;
        normal = normalize(normal + (viewMatrix * vec4(g.x, 0.0, g.y, 0.0)).xyz);`)
      .replace('#include <opaque_fragment>', `float glint = pow(max(0.0, sin(q.x*31.0+t*2.2) * sin(q.y*27.0-t*1.9)), 28.0);
        float fres = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0);
        outgoingLight += vec3(0.85, 0.95, 1.0) * (fres * 0.35 + glint * 0.5);
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'lotte-pool-water';
  return m;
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
    const X0 = -19, X1 = 15, Z0 = 42, Z1 = 98, Y0 = 9.4, FL = 3.25, NF = 16, H = Y0 + FL * NF;
    const wall = [box(34, H, 56, 0xf1e6d3, -2, H / 2, 70)], win = [], sill = [], band = [], crown = [];
    for (let k = 0; k < NF; k++) {
      const y = Y0 + FL * k + FL * 0.55, top = k === NF - 1, wh = top ? 1.25 : 1.65;
      for (let j = 0; j < 15; j++) {
        const z = Z0 + 4.9 + j * 3.2;
        win.push(box(0.12, wh, 1.25, top ? 0x7d95ab : 0x56708a, X1 + 0.02, y, z), box(0.12, wh, 1.25, 0x56708a, X0 - 0.02, y, z));
        sill.push(box(0.35, 0.16, 1.6, 0xfffaf0, X1 + 0.1, y - 0.9, z), box(0.35, 0.16, 1.6, 0xfffaf0, X0 - 0.1, y - 0.9, z));
        if (top) sill.push(box(0.12, 0.5, 1.7, 0xf4ebdb, X1 + 0.24, y - 0.5, z));
      }
      for (let x = X0 + 2.4; x < X1 - 1.5; x += 3.0) {
        win.push(box(1.15, 1.65, 0.12, 0x56708a, x, y, Z0 - 0.02), box(1.15, 1.65, 0.12, 0x56708a, x, y, Z1 + 0.02));
        sill.push(box(1.5, 0.16, 0.35, 0xfffaf0, x, y - 0.9, Z0 - 0.1), box(1.5, 0.16, 0.35, 0xfffaf0, x, y - 0.9, Z1 + 0.1));
      }
    }
    for (const k of [4, 8, 12]) band.push(box(34.5, 0.35, 56.5, 0xe2d2b8, -2, Y0 + FL * k - 0.2, 70));
    for (let y = 13; y < 62; y += 3.45) band.push(box(0.32, 0.16, 53, 0xf4ebe1, 15.25, y, 70));                     // ledge lines on the road face
    crown.push(box(34.8, 1.0, 56.8, 0xe6dcc8, -2, H + 0.5, 70));
    for (const zc of [Z0 + 3.4, Z1 - 3.4]) crown.push(box(34.8, 3.4, 6.8, 0xf1e6d3, -2, H + 2.4, zc), box(35.3, 0.55, 7.3, 0x7a5a48, -2, H + 4.35, zc));   // end pavilions, brown caps
    T.add(mesh(merge(wall), glowAtNight(std({ roughness: 0.9 }), 0xff9a58, 0.28)), mesh(merge(sill.concat(band, crown)), glowAtNight(std({ roughness: 0.8 }), 0xff9a58, 0.35)));
    T.add(mesh(merge(win), glowAtNight(std({ roughness: 0.25, metalness: 0.2 }), 0xffd9a0, 0.55)));
    const pil = [];
    for (const zz of [Z0 + 0.4, Z0 + 6.9, Z1 - 6.9, Z1 - 0.4]) pil.push(box(0.55, H, 0.8, 0xe8ddc8, X1 + 0.22, H / 2, zz));                  // the pilasters that frame the end bays
    pil.push(box(9, 2.6, 9, 0xd8cdb8, -10, H + 1.8, 70), cyl(2.2, 2.2, 3.2, 0xb9b3a6, -8, H + 3.0, 62, 14), box(0.3, 4, 0.3, 0x8a8a8a, -10, H + 4.9, 70));   // roof plant room, water tank and mast
    T.add(mesh(merge(pil), std({ roughness: 0.8 })));
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(16, 2.2), letters('LOTTE HOTELS', 62));
    sign.material.color = new THREE.Color(0xffffff);
    sign.rotation.y = Math.PI / 2; sign.position.set(15.55, H + 1.25, 70);
    T.add(sign);
  }
  {
    // the 12-floor wing on the left (+z), set back beside the tower
    const X0 = -13, X1 = 9, Z0 = 98, Z1 = 128, NFW = 12, FLW = 3.25, Y0 = 3.5, HW = Y0 + FLW * NFW;
    const wall = [box(22, HW, 30, 0xe9d2c6, -2, HW / 2, 113)], win = [], sill = [], cap = [box(22.8, 0.8, 30.8, 0xd8c0b2, -2, HW + 0.4, 113), box(23.2, 0.5, 31.2, 0x7a5a48, -2, HW + 1.05, 113)];
    for (let k = 0; k < NFW; k++) {
      const y = Y0 + FLW * k + FLW * 0.55;
      for (let j = 0; j < 8; j++) { const z = Z0 + 2.6 + j * 3.6; win.push(box(0.12, 1.55, 1.2, 0x56708a, X1 + 0.02, y, z)); sill.push(box(0.35, 0.16, 1.55, 0xfffaf0, X1 + 0.1, y - 0.85, z)); }
      for (let j = 0; j < 5; j++) { const x = X0 + 2.4 + j * 4.2; win.push(box(1.2, 1.55, 0.12, 0x56708a, x, y, Z1 + 0.02)); sill.push(box(1.55, 0.16, 0.35, 0xfffaf0, x, y - 0.85, Z1 + 0.1)); }
    }
    T.add(mesh(merge(wall), glowAtNight(std({ roughness: 0.9 }), 0xff9a58, 0.25)), mesh(merge(sill.concat(cap)), std({ roughness: 0.8 })), mesh(merge(win), glowAtNight(std({ roughness: 0.25, metalness: 0.2 }), 0xffd9a0, 0.5)));
  }

  // ---------- the podium and portico, 6 m proud of the tower ----------
  const P = new THREE.Group(); P.position.x = -30; L.add(P);
  {
    const st = [], gl = [], lt = [];
    st.push(box(22, 9.4, 46, 0xd9a893, 18, 4.7, 70), box(22.6, 0.6, 46.6, 0xc98f7a, 18, 9.7, 70));                                  // rose-granite block with a cornice
    for (let y = 1.2; y < 9; y += 1.6) st.push(box(0.1, 0.1, 46.2, 0xc58f7b, 29.05, y, 70));                                       // ashlar joints
    for (let z = 47.6; z <= 92.4; z += 3.2) { if (z > 55 && z < 85) continue; gl.push(box(0.08, 0.9, 0.9, 0x39434d, 29.04, 7.2, z)); }  // the little square windows of the upper podium
    for (let z = 47.6; z <= 92.4; z += 4.1) st.push(box(0.55, 9.2, 0.7, 0xdcbfae, 29.2, 4.6, z));                                  // pilasters
    st.push(box(0.7, 0.35, 45.5, 0xe9d3c4, 29.3, 9.0, 70), box(0.5, 0.2, 45.4, 0xc19a86, 29.3, 4.5, 70));
    // the portico: a deep flat roof with a green terrace on top, a pyramid skylight, six round columns and a pale fascia
    st.push(box(9.5, 0.5, 28, 0xe6d0c1, 34.0, 5.8, 70), box(9.6, 0.25, 28.1, 0xc9a08c, 34.0, 5.45, 70), box(0.5, 0.9, 28.2, 0xf0e2d6, 38.8, 5.9, 70));
    for (let k = 0; k < 6; k++) st.push(cyl(0.4, 0.4, 5.4, 0xdcbfae, 38.2, 2.9, 57.6 + k * 4.96, 12), cyl(0.55, 0.55, 0.3, 0xcaa593, 38.2, 0.4, 57.6 + k * 4.96, 12));
    st.push(box(9.2, 0.26, 27.2, 0xd8cab4, 34.0, 6.2, 70), box(9.2, 0.7, 0.8, 0x3f7d30, 34.0, 6.7, 56.8), box(9.2, 0.7, 0.8, 0x3f7d30, 34.0, 6.7, 83.2), box(0.8, 0.7, 25.6, 0x3f7d30, 38.2, 6.7, 70), box(1.2, 0.5, 25, 0xcfc0aa, 30.2, 6.5, 70));
    for (let z = 56.8; z <= 83.3; z += 1.6) st.push(box(0.24, 0.9, 0.24, 0xe9d3c4, 38.6, 6.85, z));                        // a stone balustrade round the terrace
    st.push(box(0.2, 0.14, 26.6, 0xf0e4d7, 38.6, 7.36, 70), box(6.6, 0.3, 6.6, 0xe9d3c4, 33.6, 7.95, 70), box(6.9, 0.18, 6.9, 0xc9a08c, 33.6, 8.15, 70));
    gl.push(box(6, 1.4, 6, 0xa8d8e0, 33.6, 7.25, 70), box(0.12, 4.4, 16, 0x2d3a44, 29.1, 2.7, 70));                          // a low glass lantern on the terrace
    lt.push(box(0.14, 3.4, 15, 0xffd9a0, 29.0, 2.6, 70), box(9.2, 0.1, 0.1, 0xffe3b5, 33.6, 5.3, 58), box(9.2, 0.1, 0.1, 0xffe3b5, 33.6, 5.3, 82));
    for (let k = 0; k < 4; k++) st.push(box(0.6, 0.14 + k * 0.14, 16, 0xd5b9a8, 29.8 + k * 0.55, 0.1 + k * 0.07, 70));              // steps
    // Romanesque touches (reviews: cream pillars, Eurasian Art Deco): tall arched windows between the pilasters at both ends of the podium, capitals on the portico columns, carriage lamps by the doors
    for (const z of [49.65, 53.75, 86.25, 90.35]) { gl.push(box(0.12, 3.0, 1.3, 0x2d3a44, 29.07, 3.6, z), cyl(0.65, 0.65, 0.12, 0x2d3a44, 29.07, 5.1, z, 14, 0, Math.PI / 2)); st.push(box(0.2, 0.18, 1.8, 0xf0e2d6, 29.14, 2.05, z)); }
    for (let k = 0; k < 6; k++) st.push(box(1.25, 0.32, 1.25, 0xe9d3c4, 38.2, 5.45, 57.6 + k * 4.96), cyl(0.55, 0.4, 0.34, 0xe9d3c4, 38.2, 5.15, 57.6 + k * 4.96, 12));
    for (const z of [58.5, 81.5]) { st.push(box(0.12, 0.12, 0.5, 0x59636b, 29.2, 4.2, z)); lt.push(box(0.22, 0.4, 0.3, 0xffe3b5, 29.25, 3.9, z)); }
    P.add(mesh(merge(st), std({ roughness: 0.75 })), mesh(merge(gl), glassMaterial()), mesh(merge(lt), glowAtNight(new THREE.MeshStandardMaterial({ vertexColors: true }), 0xffd9a0, 2.2)));
    const fs = new THREE.Mesh(new THREE.PlaneGeometry(9, 0.8), letters('LOTTE HOTEL', 58));
    fs.material.color = new THREE.Color(0x5a463c); fs.rotation.y = Math.PI / 2; fs.position.set(39.1, 5.92, 70); P.add(fs);
  }

  // ---------- the court (not shifted): lawn, fountain, drive loop, statues, flags, fence, hedges, palms ----------
  {
    const gr = [], stn = [], wat = [], jet = [], cob = [], fn = [], fp = [], fl = [], hg = [], lion = [];
    const CX = 23, CZ = 70, RING = 9;
    for (let k = 0; k < 12; k++) gr.push(box(39, 0.16, 46 / 12 + 0.02, k % 2 ? 0x5f9f45 : 0x57973e, 18.5, 0.08, 47 + (k + 0.5) * 46 / 12));   // mown stripes
    // the cobbled drive: a ring round the pool, plus the approach from the gate; pink kerb stones either side
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2, px = CX + RING * Math.cos(a), pz = CZ + RING * Math.sin(a);
      cob.push(box(3.7, 0.12, 1.1, [0xbfb09a, 0xb4a690, 0xc8baa4][i % 3], px, 0.19, pz, -a));
      for (const o of [-1.95, 1.95]) fn.push(box(0.25, 0.2, 1.1, 0xdcbfae, CX + (RING + o) * Math.cos(a), 0.2, CZ + (RING + o) * Math.sin(a), -a));
    }
    cob.push(box(8.6, 0.12, 4.2, 0xbcae99, 33.7, 0.21, 70));
    for (const sz of [-2.2, 2.2]) fn.push(box(8.6, 0.2, 0.25, 0xdcbfae, 33.7, 0.24, 70 + sz));
    // the round fountain pool with a tall jet and a ring of small ones
    stn.push(cyl(6.7, 6.7, 0.62, 0xd8c3b0, CX, 0.4, CZ, 44), cyl(6.2, 6.2, 0.7, 0x7fb4c0, CX, 0.4, CZ, 44));
    wat.push(cyl(5.9, 5.9, 0.7, 0x2f93ac, CX, 0.44, CZ, 44));   // water 3 cm over the pale basin floor, in a stone lip
    stn.push(cyl(0.5, 0.65, 1.3, 0xcfc2b0, CX, 1.0, CZ, 14), cyl(1.9, 0.9, 0.38, 0xd8cbb8, CX, 1.55, CZ, 20), cyl(1.15, 0.55, 0.3, 0xd8cbb8, CX, 2.35, CZ, 16), cyl(0.3, 0.4, 1.2, 0xcfc2b0, CX, 2.2, CZ, 10), cyl(0.7, 0.4, 0.22, 0xd8cbb8, CX, 3.1, CZ, 12));
    jet.push(cyl(0.04, 0.09, 2.2, 0xeaf7fb, CX, 4.3, CZ, 6));
    for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; jet.push(cyl(0.03, 0.06, 1.7, 0xeaf7fb, CX + 3.4 * Math.cos(a), 1.35, CZ + 3.4 * Math.sin(a), 6)); }
    // two bronze lions couchant on stepped stone plinths flanking the pool
    for (const z of [52, 88]) {
      const f = z < 70 ? 1 : -1, BR = 0x6b4f2a, BR2 = 0x7d5e33;
      stn.push(box(2.8, 0.5, 1.9, 0xb9a98f, 23, 0.4, z), box(2.4, 0.5, 1.5, 0xc6b79d, 23, 0.9, z), box(2.5, 0.12, 1.6, 0xa89a82, 23, 1.22, z));
      lion.push(ball(0.62, BR, 23, 1.75, z, 2, 1.7, 0.62, 0.72), ball(0.5, BR2, 23 + f * 0.0, 1.78, z + f * 0.82, 2, 0.9, 0.95, 0.95), ball(0.36, BR, 23, 2.2, z + f * 0.9, 2),
        ball(0.2, BR2, 23 + 0.22, 2.4, z + f * 0.95, 1), ball(0.2, BR2, 23 - 0.22, 2.4, z + f * 0.95, 1), ball(0.16, BR, 23, 2.15, z + f * 1.22, 1),
        cyl(0.13, 0.15, 0.55, BR, 23 + 0.3, 1.55, z + f * 0.6, 6), cyl(0.13, 0.15, 0.55, BR, 23 - 0.3, 1.55, z + f * 0.6, 6), cyl(0.13, 0.17, 0.5, BR, 23 + 0.32, 1.52, z - f * 0.7, 6), cyl(0.13, 0.17, 0.5, BR, 23 - 0.32, 1.52, z - f * 0.7, 6),
        cyl(0.05, 0.07, 1.1, BR, 23 + 0.35, 1.45, z - f * 1.3, 6, 1.3, 0));
    }
    // a short row of flagpoles down the lawn's south side, flags hanging in soft folds
    for (let k = 0; k < 5; k++) { const z = 83 + k * 2.7; fp.push(cyl(0.05, 0.07, 6.4, 0xcfd3d6, 28, 3.4, z, 6), ball(0.1, 0xe3c46a, 28, 6.65, z, 1)); fl.push(box(0.04, 1.0, 1.6, [0xb3262f, 0xece8e0, 0x24407a, 0xb3262f, 0xece8e0][k], 28.05 + (k % 2) * 0.05, 5.55, z + 0.85, 0, 0.05 * (k % 2 ? 1 : -1), 0)); }
    // the pink stone fence with pyramid-capped posts, and the hedges behind it
    for (const [z0, z1] of [[47, 62.5], [77.5, 93]]) { fn.push(box(0.5, 0.7, z1 - z0, 0xd2a592, 38, 0.38, (z0 + z1) / 2)); hg.push(box(1.0, 0.95, z1 - z0 - 1, 0x2e6a28, 37, 0.7, (z0 + z1) / 2)); }
    for (let z = 47.5; z <= 93; z += 6.5) if (z < 62.5 || z > 77.5) fn.push(box(1.0, 1.6, 1.0, 0xd2a592, 38, 0.8, z), cyl(0.05, 0.78, 0.7, 0xcf9f8b, 38, 1.95, z, 4));
    hg.push(box(1.5, 0.9, 30, 0x2e6a28, 10, 0.55, 70));                                                                         // the clipped hedge along the portico front
    const lampsL = [], headsL = [], pools = [];
    for (let i = 0; i < 10; i++) {                                                                                         // carriage lamps and a flower ring round the drive
      const a = 0.45 + (i / 10) * (Math.PI * 2 - 0.9), x = CX + (RING + 4.1) * Math.cos(a), z = CZ + (RING + 4.1) * Math.sin(a);
      lampsL.push(cyl(0.07, 0.1, 3.4, 0x2f3a40, x, 1.9, z, 8), cyl(0.2, 0.12, 0.3, 0x2f3a40, x, 3.7, z, 8)); headsL.push(ball(0.3, 0xfff1d0, x, 4.0, z, 1)); pools.push({ x, y: 0.3, z, r: 5, halo: 0.4, hy: 4 });
    }
    for (let i = 0; i < 64; i++) {                                                                                       // a low clipped hedge ring round the drive, open at the gate
      const a = (i / 64) * Math.PI * 2; if (Math.cos(a) > 0.82 && Math.abs(Math.sin(a)) < 0.5) continue;
      hg.push(box(0.9, 0.62, 1.5, i % 3 ? 0x2f6a2a : 0x35742e, CX + (RING + 2.7) * Math.cos(a), 0.45, CZ + (RING + 2.7) * Math.sin(a), -a));
    }
    for (const z of [58, 82]) { lampsL.push(cyl(0.1, 0.13, 6.4, 0x59636b, 38.9, 3.3, z, 8), box(0.1, 0.1, 1.8, 0x59636b, 38.9, 6.6, z + 0.9), box(0.1, 0.1, 1.8, 0x59636b, 38.9, 6.6, z - 0.9)); headsL.push(box(0.4, 0.14, 0.5, 0xfff1d0, 38.9, 6.5, z + 1.8), box(0.4, 0.14, 0.5, 0xfff1d0, 38.9, 6.5, z - 1.8)); pools.push({ x: 37.5, y: 0.3, z, r: 9, halo: 0.5, hy: 6.3 }); }
    L.add(mesh(merge(gr), std({ roughness: 0.95 })), mesh(merge(hg), std({ roughness: 0.95 })), mesh(merge(cob), std({ roughness: 0.95 })), mesh(merge(fn), std({ roughness: 0.9 })),
      mesh(merge(stn), std({ roughness: 0.8 })), mesh(merge(wat), poolWater(0.78)), mesh(merge(jet), std({ roughness: 0.2, transparent: true, opacity: 0.6 })),
      mesh(merge(lion), std({ roughness: 0.45, metalness: 0.5 })), mesh(merge(fp), std({ roughness: 0.4, metalness: 0.6 })), mesh(merge(fl), std({ roughness: 0.8 })), mesh(merge(lampsL), std({ roughness: 0.5, metalness: 0.5 })),
      mesh(merge(headsL), glowAtNight(new THREE.MeshStandardMaterial({ vertexColors: true }), 0xfff1d0, 3)));
    L.add(lightPools(pools.concat([{ x: CX, y: 0.4, z: CZ, r: 12, halo: 0.5, hy: 3 }, { x: 9, y: 0.3, z: 70, r: 9, halo: 0.5, hy: 5 }]), { power: 0.5, color: 0xffd9a0 }));

    // leaf-card shrubs: a clipped row at the portico front, and round the drive's outer edge (leaving the gate open)
    const bush = [];
    for (let z = 56; z <= 84; z += 2.2) bush.push({ x: 10, y: 0.15, z, ry: z * 1.3, s: 1.2 });
    for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI * 2, x = CX + 11.8 * Math.cos(a), z = CZ + 11.8 * Math.sin(a); if (x > 29 && Math.abs(z - 70) < 4.5) continue; bush.push({ x, y: 0.15, z, ry: i * 2.1, s: 1.0 + (i % 3) * 0.1 }); }
    L.add(instances(shrub(52, [0x2a6a22, 0x347a28, 0x3f8a2a, 0x57a030]), leafMaterial, bush, false));

    // tall king palms in tight clusters on both sides of the court, a few more by the portico
    const palms = [];                                                                                                    // two staggered avenues of king palms flank the court, a few more by the portico (photo)
    for (let i = 0; i < 8; i++) { const x = 9 + i * 3.4; palms.push({ x, y: 0.2, z: 50.2 + (i % 2) * 2.6, ry: i * 1.9, s: 0.95 + (i % 3) * 0.06 }, { x: x + 0.8, y: 0.2, z: 89.8 - (i % 2) * 2.6, ry: i * 2.3, s: 0.95 + (i % 3) * 0.06 }); }
    for (const z of [58.6, 81.4]) palms.push({ x: 8.6, y: 0.2, z, ry: z, s: 1.0 });
    const greens = [0x2c7428, 0x37832e, 0x2a6b26];
    L.add(plant(palm(7, greens), palms.filter((_, i) => i % 2 === 0)), plant(palm(13, greens), palms.filter((_, i) => i % 2 === 1)));
    // soft pale-pink flower clumps along the fence and the portico hedge instead of bright balls
    const bloom = [];
    for (let z = 49; z <= 91; z += 3.4) if (z < 61.5 || z > 78.5) bloom.push({ x: 36.1, y: 0.15, z, ry: z, s: 0.8 });
    for (let z = 58; z <= 82; z += 3.2) bloom.push({ x: 9.2, y: 0.15, z, ry: z * 2, s: 0.7 });
    L.add(instances(flowerClump(43, 0xf3c0cf), leafMaterial, bloom, false));

    // round clipped topiary in stone pots at the doors, and the white shuttle van waiting under the portico
    const tp = [], van = [];
    for (const z of [65.5, 74.5]) tp.push(cyl(0.55, 0.45, 0.8, 0xc9b49a, 8.8, 0.6, z, 12), cyl(0.12, 0.12, 1.1, 0x5a4630, 8.8, 1.4, z, 6), ball(0.75, 0x2f6a2a, 8.8, 2.3, z, 2), ball(0.5, 0x3f8a34, 8.8, 3.1, z, 2));
    van.push(box(5.2, 1.7, 2.0, 0xf2f2f0, 4.6, 1.1, 70.5, Math.PI / 2), box(1.5, 0.5, 1.9, 0x39434d, 4.6, 1.85, 68.0, Math.PI / 2), box(2.4, 0.4, 1.9, 0xdadada, 4.6, 2.05, 71.2, Math.PI / 2));
    L.add(mesh(merge(tp), std({ roughness: 0.85 })), mesh(merge(van), std({ roughness: 0.4 })));
  }

  // ---------- the poolside garden south of the lawn (hotel site: "the largest outdoor pool in the area", a lush garden, a pool bar, a kids' pool) ----------
  {
    const deck = [], cope = [], wat = [], flo = [], lounge = [], par = [], bar = [], fnz = [], hgz = [];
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
    hgz.push(box(1.0, 0.95, 34, 0x2e6a28, 37, 0.7, 112), box(46, 1.0, 1.0, 0x2e6a28, 13, 0.6, 130.4));
    L.add(mesh(merge(deck), std({ roughness: 0.9 })), mesh(merge(cope), std({ roughness: 0.85 })), mesh(merge(flo), std({ roughness: 0.6 })), mesh(merge(wat), poolWater(0.78)),
      mesh(merge(flo2), std({ roughness: 0.6 })), mesh(merge(lip), std({ roughness: 0.6 })), mesh(merge(tile), std({ roughness: 0.35 })), mesh(merge(rail), std({ roughness: 0.25, metalness: 0.7 })),
      mesh(merge(towel), std({ roughness: 0.9 })), mesh(merge(cab), std({ roughness: 0.75 })), mesh(merge(drape), std({ roughness: 0.95 })), mesh(merge(jetz), std({ roughness: 0.15, transparent: true, opacity: 0.55 })),
      mesh(merge(lounge), std({ roughness: 0.7 })), mesh(merge(par), std({ roughness: 0.8 })), mesh(merge(bar), std({ roughness: 0.8 })), mesh(merge(fnz), std({ roughness: 0.9 })), mesh(merge(hgz), std({ roughness: 0.95 })));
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
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 100), new THREE.MeshStandardMaterial({ map: grass, roughness: 1 }));
    lawn.rotation.x = -Math.PI / 2; lawn.position.set(41.4, 0.09, 88); lawn.receiveShadow = true;
    L.add(lawn);
    const pave = [], hedge = [], kerb = [];
    pave.push(box(2.6, 0.3, 100, 0xd6cfc0, 45.7, 0.19, 88));
    for (let z = 38.8; z < 138; z += 1.6) pave.push(box(2.6, 0.04, 0.05, 0xb5ae9f, 45.7, 0.35, z));                    // paving joints
    kerb.push(box(0.35, 0.34, 100, 0xece6d8, 47.15, 0.2, 88));
    for (const [z0, z1] of [[38.5, 62], [78, 127], [132, 138]]) hedge.push(box(0.9, 0.7, z1 - z0, 0x2f6a2a, 43.6, 0.45, (z0 + z1) / 2));
    L.add(mesh(merge(pave), std({ roughness: 0.9 })), mesh(merge(kerb), std({ roughness: 0.8 })), mesh(merge(hedge), std({ roughness: 0.95 })));
    const trees = [], beds = [], tufts = [];
    for (let z = 44; z <= 134; z += 11) trees.push({ x: 45.7, y: 0.34, z: z === 132 ? 136 : z + ((z * 7) % 3), ry: z, s: 0.85 + ((z * 3) % 4) * 0.05 });
    for (let z = 40; z <= 136; z += 2.6) if (z < 62 || (z > 78 && z < 121)) beds.push({ x: 42.4, y: 0.1, z, ry: z * 3, s: 0.85 }, { x: 40.6, y: 0.1, z: z + 1.3, ry: z, s: 0.6 });
    for (let z = 39; z < 122; z += 3.7) tufts.push({ x: 39.6 + ((z * 5) % 3) * 0.1, y: 0.1, z, ry: z * 2, s: 0.55 });
    L.add(plant(shadeTree(83, [0x4a9a20, 0x5aa824]), trees), instances(flowerClump(47, 0xf1b8c8), leafMaterial, beds, false), instances(shrub(61, [0x4f8c3a, 0x5f9f45, 0x6aab4e]), leafMaterial, tufts, false));
  }

  // ---------- the garden north of the court: a curved paved walk, clipped hedges, flower beds, shade trees and benches ----------
  {
    const pv = [], hd = [], bn = [];
    for (let i = 0; i < 26; i++) { const t = i / 25, x = 10 + t * 34, z = 33 + Math.sin(t * Math.PI * 1.4) * 3.2; pv.push(box(2.2, 0.1, 1.6, i % 2 ? 0xd8cdbb : 0xcfc3b0, x, 0.17, z, -Math.cos(t * Math.PI * 1.4) * 0.35)); }
    hd.push(box(14, 0.6, 0.8, 0x2f6a2a, 22, 0.4, 27.5), box(12, 0.6, 0.8, 0x2f6a2a, 36, 0.4, 39.5));
    for (const [x, z] of [[18, 36.4], [32, 29.8]]) bn.push(box(1.8, 0.1, 0.5, 0x8a6a48, x, 0.55, z), box(1.8, 0.4, 0.06, 0x8a6a48, x, 0.8, z + 0.25), box(0.08, 0.4, 0.4, 0x4a4a4a, x - 0.8, 0.3, z), box(0.08, 0.4, 0.4, 0x4a4a4a, x + 0.8, 0.3, z));
    L.add(mesh(merge(pv), std({ roughness: 0.85 })), mesh(merge(hd), std({ roughness: 0.95 })), mesh(merge(bn), std({ roughness: 0.8 })));
    const trees = [], beds = [], tufts = [], palms = [];
    for (const [x, z] of [[14, 29], [26, 38.5], [40, 33], [20, 41], [34, 26]]) trees.push({ x, y: 0.1, z, ry: x * z, s: 0.95 + ((x * 3) % 4) * 0.05 });
    for (let x = 11; x < 46; x += 2.3) beds.push({ x, y: 0.1, z: 31.6 + Math.sin(((x - 10) / 34) * Math.PI * 1.4) * 3.2 + ((x * 7) % 2 ? 1.6 : -1.6), ry: x, s: 0.8 });
    for (let x = 10; x < 46; x += 3.1) tufts.push({ x, y: 0.1, z: 26 + ((x * 5) % 3), ry: x * 2, s: 0.6 }, { x: x + 1, y: 0.1, z: 40.6 + ((x * 3) % 2), ry: x, s: 0.55 });
    for (let x = 12; x < 44; x += 7) palms.push({ x, y: 0.1, z: 24.4, ry: x, s: 0.85 });
    L.add(plant(shadeTree(83, [0x4a9a20, 0x5aa824]), trees), instances(flowerClump(52, 0xf1b8c8), leafMaterial, beds, false), instances(shrub(61, [0x4f8c3a, 0x5f9f45, 0x6aab4e]), leafMaterial, tufts, false), plant(palm(11, [0x2c7428, 0x37832e, 0x2a6b26]), palms));
  }
  return L;
}
