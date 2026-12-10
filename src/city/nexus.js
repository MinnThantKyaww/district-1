// The Nexus and Nexus Square (3A-3B Ton Duc Thang, District 1). Google Maps pin 10.7792935, 106.7069721; the OSM footprint
// (about 38 x 40 m) stands beside it. Reference: Maps photos and satellite. A teal glass office tower of 35 floors on a two-storey glass
// lobby; on the Ton Duc Thang side a paved courtyard, "Nexus Square", with a silver ring sculpture, planters, young trees and benches.
// Local frame: +x points at the road (east), +z runs along it.
import * as THREE from 'three';
import { v3, rod, box, cyl, ball, merge, mesh, canvasTexture, instances } from './kit.js';
import { glassMaterial } from './marina.js';
import { plant, youngTree, shadeTree, palm, shrub, flowerClump, leafMaterial } from './plants.js';
import { lightPools } from './glow.js';
import { glowAtNight } from './paint.js';

export const NEXUS = { x: -253.8, z: 43.7, ry: -0.3416 };   // square to Ton Duc Thang, like the Waterfront and Le Meridien beside it
// Le Meridien, lined up with the river road (photo: Nexus, Le Meridien, Waterfront stand in one row, a short gap between each).
// Its lobby forecourt runs parallel to Ton Duc Thang and ends a few metres off the carriageway; the north face stands 12 m south of the Waterfront.
export const MER = { x: -250.9, z: -12.5, ry: -0.3416 };
// is a world point inside the Nexus block or one of its two neighbours? (the map's generic buildings are left out there)
function merBlock(x, z) {
  const c = Math.cos(MER.ry), s = Math.sin(MER.ry), dx = x - MER.x, dz = z - MER.z;
  const lx = dx * c - dz * s, lz = dx * s + dz * c;
  return lx > -18 && lx < 38 && Math.abs(lz) < 25;
}
function merFront(x, z) {                                                       // Le Meridien's forecourt strip, where the street pavement gives way to its own
  const c = Math.cos(MER.ry), s = Math.sin(MER.ry), dx = x - MER.x, dz = z - MER.z;
  const lx = dx * c - dz * s, lz = dx * s + dz * c;
  return lx > 20 && lx < 35 && Math.abs(lz) < 21;
}
// the small mapped lanes that wander round Le Meridien's site are private drives; the street ribbons skip them
export function merRoadClear(x, z) {
  const c = Math.cos(MER.ry), s = Math.sin(MER.ry), dx = x - MER.x, dz = z - MER.z;
  const lx = dx * c - dz * s, lz = dx * s + dz * c;
  return lx > -22 && lx < 34 && Math.abs(lz) < 42;
}
export function inNexusBlock(x, z) {
  const c = Math.cos(NEXUS.ry), s = Math.sin(NEXUS.ry), dx = x - NEXUS.x, dz = z - NEXUS.z;
  const lx = dx * c - dz * s, lz = dx * s + dz * c;
  return (Math.abs(lx) < 26 && Math.abs(lz) < 26) || merBlock(x, z) || (Math.abs(lx - 2) < 36 && lz > 22 && lz < 134) || (Math.abs(lx - 2) < 16 && Math.abs(lz + 98) < 16);
}
const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, ...o });

export function nexus() {
  const g = new THREE.Group();
  g.position.set(NEXUS.x, 0, NEXUS.z);
  g.rotation.y = NEXUS.ry;
  const glassParts = [], solid = [], steel = [], paving = [], green = [], ring = [];
  const lettering2n = (text) => new THREE.MeshBasicMaterial({
    map: canvasTexture(512, 100, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#f4efe6'; c.font = '700 66px "Helvetica Neue", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, w / 2, h / 2 + 3); }, { repeat: false }),
    transparent: true, depthWrite: false, toneMapped: false,
  });

  // ---- the two towers (aerials and river-side photo: two rectangular blue-teal glass towers with thin white vertical mullions) ----
  const LOBBY = 8, MINT = 0x5fcab8;
  const TA = { x: -4, z: 8, w: 24, d: 22, H: 142, glass: 0x5f9cc4 };      // the taller one, set back from the river road
  const TB = { x: 8, z: -9, w: 21, d: 20, H: 100, glass: 0x5f9bcd };      // the lower one beside it, nearer the road
  solid.push(box(40, 0.5, 42, 0xcfc8b8, 0, 0.25, 0));                                   // plinth
  solid.push(box(37, LOBBY, 39, 0x2f5058, 0, 0.5 + LOBBY / 2, 0));                      // dark glass lobby
  steel.push(box(38.5, 0.5, 40.5, MINT, 0, LOBBY + 0.8, 0));                            // thin mint canopy edge
  for (const t of [TA, TB]) {
    const y0 = LOBBY + 1, cy = y0 + t.H / 2;
    glassParts.push(box(t.w, t.H, t.d, t.glass, t.x, cy, t.z));
    // thin white vertical mullions up every face
    for (let u = -t.w / 2 + 2.4; u < t.w / 2 - 1; u += 4.8) steel.push(box(0.3, t.H, 0.3, 0xc5dbe6, t.x + u, cy, t.z + t.d / 2 + 0.12), box(0.3, t.H, 0.3, 0xc5dbe6, t.x + u, cy, t.z - t.d / 2 - 0.12));
    for (let u = -t.d / 2 + 2.4; u < t.d / 2 - 1; u += 4.8) steel.push(box(0.3, t.H, 0.3, 0xc5dbe6, t.x + t.w / 2 + 0.12, cy, t.z + u), box(0.3, t.H, 0.3, 0xc5dbe6, t.x - t.w / 2 - 0.12, cy, t.z + u));
    // dark spandrel bands every 3 floors
  }
  // ---- the road-side lobby front (Street View Jun 2024): smoked teal curtain wall with dark fins, big round white marble columns,
  //      a deep dark cantilever canopy, a corten-red sign planter, stone forecourt with dark stripes, bollards ----
  {
    const fg = [], fd = [], fm = [], fc = [], fl = [], fp = [], fs = [];
    fg.push(box(0.2, 8.2, 38.4, 0x2d7480, 18.65, 4.6, 0));                                        // smoked teal glass
    for (let z = -18.9; z <= 18.95; z += 2.1) fd.push(box(0.3, 8.2, 0.26, 0x252c31, 18.85, 4.6, z));       // dark mullion fins
    for (const y of [2.6, 5.0, 7.4]) fd.push(box(0.26, 0.14, 38.4, 0x252c31, 18.85, y, 0));
    for (let z = -16.5; z <= 16.6; z += 5.5) {                                                      // round white marble columns, collars top and foot
      fm.push(cyl(0.78, 0.78, 8.0, 0xecebe6, 22.0, 4.5, z, 18), cyl(0.92, 0.92, 0.35, 0xd8d6cf, 22.0, 0.75, z, 18), cyl(0.9, 0.9, 0.3, 0xd8d6cf, 22.0, 8.3, z, 18));
      fd.push(box(0.1, 8, 0.5, 0xb9b6ac, 22.0, 4.5, z));
    }
    fd.push(box(7.6, 0.6, 39.5, 0x2b3237, 22.4, 9.0, 0), box(0.4, 1.0, 39.7, 0x59636b, 26.1, 9.0, 0), box(0.2, 0.2, 39.5, 0x7a858c, 26.3, 8.5, 0));   // deep cantilever canopy
    fd.push(box(8.6, 0.3, 17, 0x353d43, 22.0, 9.5, 0));                                              // stepped second slab
    for (const x of [19.4, 24.2]) fl.push(box(0.14, 0.1, 38.6, 0xffe3b5, x, 8.65, 0));              // warm soffit strips
    const wl = [], lamps = [], lampHeads = [], lpools = [];
    for (let z = -17.85; z <= 17.9; z += 2.1) { wl.push(box(0.06, 3.9, 1.7, 0x2d7480, 18.8, 2.7, z)); wl.push(box(0.06, 1.9, 1.7, 0x2d7480, 18.8, 6.3, z)); }   // lit lobby bays (glow after dark)
    for (const z of [-14, 0, 14]) { lamps.push(cyl(0.09, 0.12, 6.2, 0x59636b, 31.6, 3.4, z, 8), box(1.6, 0.1, 0.1, 0x59636b, 30.9, 6.5, z)); lampHeads.push(box(0.5, 0.14, 0.3, 0xfff1d0, 30.2, 6.4, z)); lpools.push({ x: 29.8, y: 0.4, z, r: 9, halo: 0.5, hy: 6.2 }); }
    for (let z = -16.5; z <= 16.6; z += 5.5) lampHeads.push(box(0.5, 0.12, 0.5, 0xfff1d0, 22.0, 0.45, z), box(0.12, 0.12, 0.5, 0xfff1d0, 22.0, 8.0, z));    // up-lights at the column feet
    // corten-red louvred sign planter, with black granite planter and low hedge
    const SX = 25.2, SZ = -9.5;
    fp.push(box(4.4, 0.9, 10.5, 0x2c3033, SX, 0.45, SZ), box(4.6, 0.1, 10.7, 0x3d4247, SX, 0.95, SZ));
    fc.push(box(1.0, 2.5, 8.0, 0xa84a2c, SX - 0.9, 2.2, SZ));
    for (let y = 1.2; y < 3.4; y += 0.28) fc.push(box(0.16, 0.12, 8.2, 0xc4562f, SX - 0.35, y, SZ));      // louvres
    fc.push(box(0.1, 1.5, 2.1, 0x6e2d1b, SX - 0.32, 2.2, SZ - 2.4), box(0.1, 1.5, 2.1, 0x6e2d1b, SX - 0.32, 2.2, SZ + 2.4));
    for (let k = 0; k < 14; k++) fs.push(ball(0.5, k % 3 ? 0x3f7a2e : 0x56933a, SX + 1.4 + (k % 2) * 0.4, 1.3, SZ - 4.6 + k * 0.72, 1, 1.1, 0.7, 1));
    for (let k = 0; k < 5; k++) fs.push(ball(0.4, 0x2f6a2a, SX - 0.2 + (k % 2) * 0.5, 3.3, SZ - 3.2 + k * 1.6, 1, 1, 0.5, 1));
    // dark stone stripes across the forecourt and bollards along its road edge
    for (let z = -15; z <= 15; z += 3) fp.push(box(12, 0.03, 0.9, 0x6c6e72, 26.8, 0.37, z));
    for (let z = -16; z <= 16; z += 3.2) fp.push(cyl(0.11, 0.11, 0.85, 0x9aa0a5, 33.1, 0.75, z, 8), cyl(0.12, 0.12, 0.08, 0x2a2d31, 33.1, 1.2, z, 8));
    g.add(mesh(merge(fg), glassMaterial()), mesh(merge(fd), std({ roughness: 0.35, metalness: 0.6 })), mesh(merge(fm), std({ roughness: 0.25, metalness: 0.1 })),
      mesh(merge(fc), std({ roughness: 0.6, metalness: 0.3 })), mesh(merge(fp), std({ roughness: 0.85 })), mesh(merge(fs), std({ roughness: 0.95 })),
      mesh(merge(fl), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })));
    g.add(mesh(merge(wl), glowAtNight(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2 }), 0xffd08a, 1.1)),
      mesh(merge(lamps), std({ roughness: 0.5, metalness: 0.5 })), mesh(merge(lampHeads), glowAtNight(new THREE.MeshStandardMaterial({ vertexColors: true }), 0xfff1d0, 3)));
    g.add(lightPools(lpools, { power: 0.55, color: 0xffe0a8 }));
    const nl = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.9), lettering2n('THE NEXUS'));
    nl.rotation.y = Math.PI / 2; nl.position.set(SX - 0.25, 1.75, SZ + 2.2); g.add(nl);
    g.add(lightPools([{ x: 24, y: 0.4, z: -12, r: 9, halo: 0.4, hy: 3 }, { x: 24, y: 0.4, z: 12, r: 9, halo: 0.4, hy: 3 }, { x: 29, y: 0.4, z: 0, r: 8, halo: 0.3, hy: 3 }], { power: 0.5, color: 0xffd9a0 }));
  }
  // crowns: the tall tower carries a mint glass-and-steel pergola on its roof, the lower one a mint glass parapet round a plant deck
  {
    const top = LOBBY + 1 + TA.H;
    solid.push(box(TA.w - 1, 1, TA.d - 1, 0xc9d1d3, TA.x, top + 0.5, TA.z), box(8, 2.5, 6, 0xe5e8e8, TA.x - 3, top + 2.2, TA.z + 2));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) steel.push(box(0.4, 7, 0.4, MINT, TA.x + sx * (TA.w / 2 - 0.5), top + 4.5, TA.z + sz * (TA.d / 2 - 0.5)));
    for (const y of [top + 8, top + 4.5]) steel.push(box(TA.w, 0.35, 0.4, MINT, TA.x, y, TA.z + TA.d / 2 - 0.5), box(TA.w, 0.35, 0.4, MINT, TA.x, y, TA.z - TA.d / 2 + 0.5), box(0.4, 0.35, TA.d, MINT, TA.x + TA.w / 2 - 0.5, y, TA.z), box(0.4, 0.35, TA.d, MINT, TA.x - TA.w / 2 + 0.5, y, TA.z));
    glassParts.push(box(TA.w - 0.6, 7, 0.1, 0x8fe6d8, TA.x, top + 4.5, TA.z + TA.d / 2 - 0.5));
    const tb = LOBBY + 1 + TB.H;
    solid.push(box(TB.w - 1, 1, TB.d - 1, 0xc9d1d3, TB.x, tb + 0.5, TB.z), box(9, 2.5, 7, 0xdfe3e3, TB.x + 2, tb + 2.2, TB.z - 1));
    steel.push(box(TB.w, 2.2, 0.35, MINT, TB.x, tb + 1.1, TB.z + TB.d / 2 - 0.3), box(TB.w, 2.2, 0.35, MINT, TB.x, tb + 1.1, TB.z - TB.d / 2 + 0.3), box(0.35, 2.2, TB.d, MINT, TB.x + TB.w / 2 - 0.3, tb + 1.1, TB.z), box(0.35, 2.2, TB.d, MINT, TB.x - TB.w / 2 + 0.3, tb + 1.1, TB.z));
  }
  g.add(mesh(merge(glassParts), glassMaterial()), mesh(merge(solid), std({ roughness: 0.75 })), mesh(merge(steel), std({ roughness: 0.4, metalness: 0.4 })));
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff3030 }));
  beacon.position.set(TA.x + 8, LOBBY + 1 + TA.H + 9.2, TA.z);
  g.add(beacon);

  // NEXUS lettering high on the road face
  const lettering = new THREE.MeshBasicMaterial({
    map: canvasTexture(512, 128, (c, w, h) => {
      c.clearRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.font = '600 84px "Helvetica Neue", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('N E X U S', w / 2, h / 2 + 4);
    }, { repeat: false }),
    transparent: true, depthWrite: false, toneMapped: false,
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.5), lettering);
  sign.rotation.y = Math.PI / 2; sign.position.set(TB.x + TB.w / 2 + 0.5, 40, TB.z);
  g.add(sign);

  // ---- the neighbours (river-side photo + Maps pins): Lotte Hotel to the south, Le Meridien to the north ----
  const lettering2 = (text, w, h, size) => new THREE.MeshBasicMaterial({
    map: canvasTexture(512, 96, (c, cw, ch) => { c.clearRect(0, 0, cw, ch); c.fillStyle = '#ffffff'; c.font = `600 ${size}px "Helvetica Neue", Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, cw / 2, ch / 2 + 3); }, { repeat: false }),
    transparent: true, depthWrite: false, toneMapped: false,
  });
  const hotel = (cx, cz, w, d, H, colour, green, parent = g) => {
    const gl = [], so = [];
    gl.push(box(w, H, d, colour, cx, 0.5 + H / 2, cz));
    so.push(box(w + 0.8, 1.2, d + 0.8, 0xe6e0d2, cx, 0.5 + H + 0.6, cz), box(w * 0.4, 3, d * 0.3, 0xd8d2c4, cx - w * 0.15, H + 2.5, cz + d * 0.1));
    parent.add(mesh(merge(gl), glassMaterial()), mesh(merge(so), std({ roughness: 0.8 })));
    return so;
  };
  // Lotte Hotel lives in its own group: set back 9 m from the road and turned to the carriageway's bearing, tower and podium as one block
  const lotte = new THREE.Group();
  {
    const dr = 0.0633, c = Math.cos(dr), sn = Math.sin(dr), PX = 29, PZ = 70, TX = 29 - 9, TZ = 70;
    lotte.rotation.y = dr;
    lotte.position.set(TX - (PX * c + PZ * sn), 0, TZ - (-PX * sn + PZ * c));
    g.add(lotte);
  }
  // Lotte Hotel Saigon (listings: 17 floors, 283 rooms; Street View): a pale cream slab with small separate windows in tight columns over
  // white sills (not a glass curtain wall), ledge bands, and a stepped crown with a warmer top, "LOTTE HOTELS" along the roof edge.
  {
    const X0 = -19, X1 = 15, Z0 = 42, Z1 = 98, Y0 = 9.4, FL = 3.25, NF = 16, H = Y0 + FL * NF;
    const wall = [box(34, H, 56, 0xf1e6d3, -2, H / 2, 70)], win = [], sill = [], band = [], crown = [];
    for (let k = 0; k < NF; k++) {
      const y = Y0 + FL * k + FL * 0.55;
      const top = k === NF - 1, wh = top ? 1.25 : 1.65;                                       // the top floor has a lighter balcony band (photo)
      for (let j = 0; j < 15; j++) {                                                            // 15 window bays between two solid end bays (photo: front elevation)
        const z = Z0 + 4.9 + j * 3.2;
        win.push(box(0.12, wh, 1.25, top ? 0x7d95ab : 0x56708a, X1 + 0.02, y, z), box(0.12, wh, 1.25, 0x56708a, X0 - 0.02, y, z));
        sill.push(box(0.35, 0.16, 1.6, 0xfffaf0, X1 + 0.1, y - 0.9, z), box(0.35, 0.16, 1.6, 0xfffaf0, X0 - 0.1, y - 0.9, z));
        if (top) sill.push(box(0.12, 0.5, 1.7, 0xf4ebdb, X1 + 0.24, y - 0.5, z));               // balcony rail
      }
      for (let x = X0 + 2.4; x < X1 - 1.5; x += 3.0) {
        win.push(box(1.15, 1.65, 0.12, 0x56708a, x, y, Z0 - 0.02), box(1.15, 1.65, 0.12, 0x56708a, x, y, Z1 + 0.02));
        sill.push(box(1.5, 0.16, 0.35, 0xfffaf0, x, y - 0.9, Z0 - 0.1), box(1.5, 0.16, 0.35, 0xfffaf0, x, y - 0.9, Z1 + 0.1));
      }
    }
    for (const k of [4, 8, 12]) band.push(box(34.5, 0.35, 56.5, 0xe2d2b8, -2, Y0 + FL * k - 0.2, 70));
    // stepped crown: the south end rises higher in two setbacks, a warm peach top, a lift motor room
    crown.push(box(34.8, 1.0, 56.8, 0xe6dcc8, -2, H + 0.5, 70), box(30, 4.4, 30, 0xf0d9b8, -4, H + 3.2, 80), box(24, 3.6, 22, 0xf3dfc0, -4, H + 7.2, 84), box(12, 2.6, 12, 0xe9d6b6, -6, H + 10.3, 86), box(20, 2.4, 22, 0xf0d9b8, -3, H + 2.2, 56));
    for (const zc of [Z0 + 3.4, Z1 - 3.4]) crown.push(box(34.8, 3.4, 6.8, 0xf1e6d3, -2, H + 2.4, zc), box(35.3, 0.55, 7.3, 0x7a5a48, -2, H + 4.35, zc));   // the two end pavilions with brown caps
    crown.push(box(17, 1.3, 1.0, 0x4a3a34, 15.0, H + 1.25, 70));                                           // the dark parapet behind the roof sign
    lotte.add(mesh(merge(wall), glowAtNight(std({ roughness: 0.9 }), 0xff9a58, 0.28)), mesh(merge(sill.concat(band, crown)), glowAtNight(std({ roughness: 0.8 }), 0xff9a58, 0.35)));
    lotte.add(mesh(merge(win), glowAtNight(std({ roughness: 0.25, metalness: 0.2 }), 0xffd9a0, 0.55)));
  }
  {
    const wing = [box(22, 9, 46, 0xe8c9bd, 18, 4.5, 70), box(22.6, 0.6, 46.6, 0xd7b0a2, 18, 9.3, 70)];     // its low wing with the green roof
    lotte.add(mesh(merge(wing), std({ roughness: 0.85 })));
    const lt = new THREE.Mesh(new THREE.PlaneGeometry(16, 2.2), lettering2('LOTTE HOTELS', 16, 2.2, 62));   // white lit letters on the roof edge, as in the photo
    lt.material.color = new THREE.Color(0xffffff);
    lt.rotation.y = Math.PI / 2; lt.position.set(15.55, 62.6, 70);
    lotte.add(lt);
  }
  // Lotte Hotel Saigon's front (Street View Jun 2024): rose-stone podium with pilasters, a porte-cochere over the drive-in, a lawn
  // with palms behind a pink stone fence with pyramid-capped posts, hedges, a round island, and ledge lines up the cream tower.
  {
    const st = [], gl = [], fn = [], gr = [], lt = [], tw = [];
    for (let z = 47.6; z <= 92.4; z += 4.1) st.push(box(0.55, 9.2, 0.7, 0xdcbfae, 29.2, 4.6, z));                         // pilasters
    for (const [z0, z1] of [[47.5, 62], [78, 92.5]]) { const zc = (z0 + z1) / 2, L = z1 - z0; gl.push(box(0.12, 1.9, L, 0x39434d, 29.1, 2.9, zc), box(0.12, 1.9, L, 0x39434d, 29.1, 6.4, zc)); }
    st.push(box(0.7, 0.35, 45.5, 0xe9d3c4, 29.3, 9.0, 70), box(0.5, 0.2, 45.4, 0xc19a86, 29.3, 4.5, 70));              // cornice and string course
    for (let y = 13; y < 62; y += 3.45) tw.push(box(0.32, 0.16, 53, 0xf4ebe1, 15.25, y, 70));                         // ledge lines on the tower's road face
    // porte-cochere
    st.push(box(9.5, 0.5, 15, 0xe6d0c1, 34.0, 5.8, 70), box(9.6, 0.25, 15.1, 0xc9a08c, 34.0, 5.45, 70), box(0.5, 0.9, 15.2, 0xf0e2d6, 38.8, 5.9, 70));
    for (const z of [63.2, 76.8]) for (const x of [31.2, 38.2]) st.push(cyl(0.38, 0.38, 5.4, 0xdcbfae, x, 2.9, z, 12));
    st.push(cyl(0.05, 3.6, 2.2, 0xcaa593, 33.6, 7.1, 70, 4));                                                         // little pyramid roof
    gl.push(box(0.12, 4.4, 9, 0x2d3a44, 29.1, 2.7, 70));                                                                // the lobby glass
    lt.push(box(0.14, 3.4, 8.4, 0xffd9a0, 29.0, 2.6, 70), box(8.8, 0.1, 0.1, 0xffe3b5, 33.6, 5.3, 64), box(8.8, 0.1, 0.1, 0xffe3b5, 33.6, 5.3, 76));
    for (let k = 0; k < 4; k++) st.push(box(0.6, 0.14 + k * 0.14, 9, 0xd5b9a8, 29.8 + k * 0.55, 0.1 + k * 0.07, 70));      // steps
    // lawn, drive and island
    gr.push(box(9, 0.16, 46, 0x58a63c, 34.5, 0.08, 70), cyl(3.8, 3.8, 0.24, 0x4a9a34, 34.5, 0.12, 70, 24));
    fn.push(box(7.5, 0.2, 14.5, 0xcdbaa9, 33.4, 0.1, 70), cyl(3.9, 3.9, 0.14, 0xc3b09f, 34.5, 0.1, 70, 24));
    // pink stone fence with pyramid-capped posts, hedges and park palms
    for (const [z0, z1] of [[47, 62.5], [77.5, 93]]) { fn.push(box(0.5, 0.7, z1 - z0, 0xd2a592, 38, 0.38, (z0 + z1) / 2)); gr.push(box(1.0, 0.95, z1 - z0 - 1, 0x2e6a28, 37, 0.7, (z0 + z1) / 2)); }
    for (let z = 47.5; z <= 93; z += 6.5) if (z < 62.5 || z > 77.5) fn.push(box(1.0, 1.6, 1.0, 0xd2a592, 38, 0.8, z), cyl(0.05, 0.78, 0.7, 0xcf9f8b, 38, 1.95, z, 4));
    for (let k = 0; k < 10; k++) gr.push(ball(0.55, k % 2 ? 0x3a7a30 : 0x4a8f38, 36.0, 0.9, 49 + k * 4.4, 1, 1.2, 0.8, 1.1));
    const lampsL = [], headsL = [], pools = [];
    for (const z of [58, 82]) { lampsL.push(cyl(0.1, 0.13, 6.4, 0x59636b, 38.9, 3.3, z, 8), box(0.1, 0.1, 1.8, 0x59636b, 38.9, 6.6, z + 0.9), box(0.1, 0.1, 1.8, 0x59636b, 38.9, 6.6, z - 0.9)); headsL.push(box(0.4, 0.14, 0.5, 0xfff1d0, 38.9, 6.5, z + 1.8), box(0.4, 0.14, 0.5, 0xfff1d0, 38.9, 6.5, z - 1.8)); pools.push({ x: 37.5, y: 0.3, z, r: 9, halo: 0.5, hy: 6.3 }); }
    lotte.add(mesh(merge(st), std({ roughness: 0.75 })), mesh(merge(gl), glassMaterial()), mesh(merge(fn), std({ roughness: 0.9 })), mesh(merge(gr), std({ roughness: 0.95 })),
      mesh(merge(tw), std({ roughness: 0.7 })), mesh(merge(lampsL), std({ roughness: 0.5, metalness: 0.5 })),
      mesh(merge(lt), glowAtNight(new THREE.MeshStandardMaterial({ vertexColors: true }), 0xffd9a0, 2.2)), mesh(merge(headsL), glowAtNight(new THREE.MeshStandardMaterial({ vertexColors: true }), 0xfff1d0, 3)));
    lotte.add(lightPools(pools.concat([{ x: 34, y: 0.3, z: 70, r: 10, halo: 0.5, hy: 5 }]), { power: 0.5, color: 0xffd9a0 }));
  }
  // Le Meridien lives in its own group so it can sit square to the road, not to the Nexus frame
  const mer = new THREE.Group();
  {
    const c0 = Math.cos(NEXUS.ry), s0 = Math.sin(NEXUS.ry), dx = MER.x - NEXUS.x, dz = MER.z - NEXUS.z;
    const lx = dx * c0 - dz * s0, lz = dx * s0 + dz * c0;                       // the target centre in Nexus-local coordinates
    const dr = MER.ry - NEXUS.ry, cr = Math.cos(dr), sr = Math.sin(dr);
    mer.rotation.y = dr;
    mer.position.set(lx - (-6 * cr + -54 * sr), 0, lz - (6 * sr + -54 * cr));   // the block was authored around (-6,-54)
    g.add(mer);
  }
  hotel(-6, -54, 30, 40, 80, 0x2f9d8b, false, mer);                                                   // Le Meridien: wide teal-green glass block, about 24 floors
  {
    const mt = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.4), lettering2('LE MÉRIDIEN', 14, 2.4, 60));
    mt.rotation.y = Math.PI / 2; mt.position.set(9.4, 80, -54);
    mer.add(mt);
  }
  // Le Meridien's front (Street View Jun 2024): glazed podium with a deep flat stainless canopy on round white columns, a lower porte-cochere
  // canopy over the drive-in, steps up to the lobby, a grey driveway with a kerb, planters and a row of tall kerbside trees.
  {
    const pg = [], ps = [], pst = [], pw = [], pt = [], tr = [];
    const Z0 = -74, Z1 = -34, ZC = -54;
    pg.push(box(10, 8, 40, 0x2b6a63, 14, 4.5, ZC));
    const mlit = []; for (let z = Z0 + 1.5; z <= Z1 - 1; z += 2.5) mlit.push(box(0.05, 3.6, 2.0, 0x2b6a63, 19.15, 2.9, z));
    mer.add(mesh(merge(mlit), glowAtNight(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2 }), 0xffd08a, 1.0)));                                                           // glazed lobby podium
    for (let z = Z0 + 1; z <= Z1; z += 2.5) pst.push(box(0.14, 7.8, 0.22, 0xcfd6d8, 19.1, 4.4, z));            // slim mullions
    for (let z = Z0 + 3; z <= Z1 - 2; z += 6.5) pw.push(cyl(0.5, 0.5, 7.6, 0xf0f1f0, 21.6, 4.3, z, 14), cyl(0.7, 0.7, 0.3, 0xe2e4e3, 21.6, 0.65, z, 14));   // round white columns
    pst.push(box(14, 0.5, 41, 0xd9dcde, 15.5, 8.6, ZC), box(0.4, 0.8, 41.2, 0xf4f5f5, 22.6, 8.5, ZC));        // upper canopy with a stainless edge
    for (let z = Z0 + 2; z <= Z1; z += 4.5) pst.push(box(14, 0.12, 0.1, 0x8f979b, 15.5, 8.3, z));              // soffit ribs
    pst.push(box(7, 0.4, 16, 0xdadddf, 25.4, 6.2, ZC), box(0.35, 0.7, 16.2, 0xf4f5f5, 28.9, 6.1, ZC));           // lower porte-cochere canopy over the drive-in
    for (const z of [ZC - 7, ZC + 7]) pw.push(cyl(0.45, 0.45, 6, 0xf0f1f0, 28.0, 3.2, z, 12));
    for (let z = Z0 + 3; z <= Z1 - 2; z += 6.5) pst.push(box(0.2, 0.2, 0.2, 0xffffff, 21.6, 8.2, z));
    pt.push(box(11, 0.12, 22, 0x6b6e70, 24.5, 0.09, ZC));                                                      // grey driveway
    pt.push(box(6, 0.55, 14, 0x77777a, 21.2, 0.28, ZC - 12), box(6, 0.55, 14, 0x77777a, 21.2, 0.28, ZC + 12));  // paved landings either side
    for (let i = 0; i < 4; i++) pt.push(box(0.5, 0.5 - i * 0.12, 9, 0x8a8a8c, 19.6 + i * 0.5, (0.5 - i * 0.12) / 2, ZC));   // steps to the lobby
    pt.push(box(5.5, 0.9, 1.1, 0x4a4d50, 27.5, 0.5, ZC + 13));                                                  // low stone sign wall
    for (const z of [ZC - 12, ZC + 12]) pt.push(box(2.2, 0.8, 5, 0x2f6f3a, 22.5, 0.6, z));                      // planters
    ps.push(box(0.5, 0.5, 0.5, 0xffffff, 0, -5, 0));
    const sgn = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.3), lettering2('LE MÉRIDIEN', 9, 1.3, 58)); sgn.rotation.y = Math.PI / 2; sgn.position.set(22.9, 8.5, ZC + 2); mer.add(sgn);
    const sg2 = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.7), lettering2('SAIGON', 4.6, 0.7, 52)); sg2.rotation.y = Math.PI / 2; sg2.position.set(30.35, 0.95, ZC + 13); mer.add(sg2);
    for (let z = Z0 + 6; z <= Z1 - 4; z += 10) tr.push({ x: 33.5, y: 0.2, z, ry: z * 0.7, s: 0.85 });   // four kerbside trees, clear of the canopy
    mer.add(mesh(merge(pg), glassMaterial()), mesh(merge(pst), std({ roughness: 0.3, metalness: 0.5 })), mesh(merge(pw), std({ roughness: 0.5 })), mesh(merge(pt), std({ roughness: 0.9 })));
    mer.add(plant(shadeTree(77, [0x3a8a28, 0x4a9a30]), tr));
  }

  // Lotte's front court (photo): a row of flagpoles down the lawn's south side and two bronze statues on stone plinths facing the hotel
  {
    const fp = [], fl = [], stt = [];
    for (let k = 0; k < 6; k++) { const z = 48.5 + k * 1.9; fp.push(cyl(0.05, 0.07, 6.2, 0xcfd3d6, 36.2, 3.3, z, 6)); fl.push(box(0.04, 0.8, 1.2, [0xc0392b, 0x2462a8, 0xf4f2ec, 0x2f8f6a, 0xe8a229, 0x8b2f55][k], 36.2, 5.9, z + 0.65)); }
    for (const z of [61, 79]) stt.push(box(1.4, 0.8, 1.4, 0xb9a98f, 33.5, 0.6, z), box(1.0, 0.2, 1.0, 0xa89a82, 33.5, 1.1, z), ball(0.45, 0x6b4f2a, 33.5, 1.6, z, 1, 1.3, 0.8, 1.3), ball(0.3, 0x6b4f2a, 33.5, 2.2, z + 0.1, 1));
    lotte.add(mesh(merge(fp), std({ roughness: 0.4, metalness: 0.6 })), mesh(merge(fl), std({ roughness: 0.8 })), mesh(merge(stt), std({ roughness: 0.7 })));
  }
  // ---- Lotte's left wing (dusk photo): a 12-floor pale-pink block set back beside the tower, same small windows over sills ----
  {
    const X0 = -13, X1 = 9, Z0 = 98, Z1 = 128, NFW = 12, FLW = 3.25, Y0 = 3.5, HW = Y0 + FLW * NFW;
    const wall = [box(22, HW, 30, 0xe9d2c6, -2, HW / 2, 113)], win = [], sill = [], cap = [box(22.8, 0.8, 30.8, 0xd8c0b2, -2, HW + 0.4, 113), box(23.2, 0.5, 31.2, 0x7a5a48, -2, HW + 1.05, 113)];
    for (let k = 0; k < NFW; k++) {
      const y = Y0 + FLW * k + FLW * 0.55;
      for (let j = 0; j < 8; j++) { const z = Z0 + 2.6 + j * 3.6; win.push(box(0.12, 1.55, 1.2, 0x56708a, X1 + 0.02, y, z)); sill.push(box(0.35, 0.16, 1.55, 0xfffaf0, X1 + 0.1, y - 0.85, z)); }
      for (let j = 0; j < 5; j++) { const x = X0 + 2.4 + j * 4.2; win.push(box(1.2, 1.55, 0.12, 0x56708a, x, y, Z1 + 0.02)); sill.push(box(1.55, 0.16, 0.35, 0xfffaf0, x, y - 0.85, Z1 + 0.1)); }
    }
    lotte.add(mesh(merge(wall), glowAtNight(std({ roughness: 0.9 }), 0xff9a58, 0.25)), mesh(merge(sill.concat(cap)), std({ roughness: 0.8 })), mesh(merge(win), glowAtNight(std({ roughness: 0.25, metalness: 0.2 }), 0xffd9a0, 0.5)));
  }
  // ---- the front court's water features (photos): two round fountain pools with jets, and the curved cobbled drive that loops in from the gate ----
  {
    const stn = [], wat = [], jet = [], cob = [];
    for (const z of [53, 87]) {
      stn.push(cyl(2.7, 2.7, 0.5, 0xd8c3b0, 34.5, 0.33, z, 28), cyl(2.3, 2.3, 0.56, 0xb8a592, 34.5, 0.34, z, 28));
      wat.push(cyl(2.2, 2.2, 0.55, 0x6fb8cc, 34.5, 0.38, z, 28));
      jet.push(cyl(0.12, 0.2, 1.4, 0xdff3f8, 34.5, 1.2, z, 8), ball(0.35, 0xdff3f8, 34.5, 2.0, z, 1), cyl(0.9, 0.9, 0.2, 0xdff3f8, 34.5, 0.7, z, 12));
    }
    const arc = (sgn) => { const pts = []; for (let t = 0; t <= 1.001; t += 0.1) pts.push([38.6 - 6.4 * Math.sin(t * Math.PI / 2) , 70 + sgn * (7.6 + (1 - Math.cos(t * Math.PI / 2)) * -3.2 - 0.0)]); return pts; };
    for (const sgn of [-1, 1]) {
      const pts = arc(sgn);
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
        cob.push(box(3.8, 0.12, L + 0.1, i % 2 ? 0xc3b5a0 : 0xb7a994, (ax + bx) / 2, 0.19, (az + bz) / 2, Math.atan2(dx, dz)), box(0.3, 0.2, L + 0.1, 0xdcbfae, (ax + bx) / 2 + 0.0, 0.22, (az + bz) / 2 + sgn * 2.1, Math.atan2(dx, dz)));
      }
    }
    lotte.add(mesh(merge(stn), std({ roughness: 0.85 })), mesh(merge(wat), std({ roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85 })), mesh(merge(jet), std({ roughness: 0.3 })), mesh(merge(cob), std({ roughness: 0.95 })));
  }
  // the canopy fascia sign, as in the Legend Hotel photo: dark letters on the pale fascia over the drive-in
  { const fs = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 0.8), lettering2('LOTTE HOTEL', 8.2, 0.8, 58)); fs.material.color = new THREE.Color(0x5a463c); fs.rotation.y = Math.PI / 2; fs.position.set(39.1, 5.92, 70); lotte.add(fs); }
  // the portico (second photo): round clipped topiary in stone pots either side of the doors, and a white shuttle van waiting under the canopy
  {
    const tp = [], van = [];
    for (const z of [63.6, 76.4]) tp.push(cyl(0.55, 0.45, 0.8, 0xc9b49a, 29.6, 0.6, z, 12), cyl(0.12, 0.12, 1.1, 0x5a4630, 29.6, 1.4, z, 6), ball(0.75, 0x2f6a2a, 29.6, 2.3, z, 2), ball(0.5, 0x3f8a34, 29.6, 3.1, z, 2));
    van.push(box(5.2, 1.7, 2.0, 0xf2f2f0, 34.6, 1.1, 70.5, Math.PI / 2), box(1.5, 0.5, 1.9, 0x39434d, 34.6, 1.85, 68.0, Math.PI / 2), box(2.4, 0.4, 1.9, 0xdadada, 34.6, 2.05, 71.2, Math.PI / 2));
    lotte.add(mesh(merge(tp), std({ roughness: 0.85 })), mesh(merge(van), std({ roughness: 0.4 })));
  }
  // palms along Lotte's front, and the big shade tree in front of the tall tower (photo)
  lotte.add(plant(palm(7), [20, 25, 30, 35, 40, 45, 50, 55, 60, 65].map((z, i) => ({ x: i % 2 ? 37 : 32, y: 0.2, z: 50 + z - 20 + i * 0.5, ry: i, s: 1.12 + (i % 3) * 0.1 })).filter((p) => p.z < 62 || p.z > 78).concat([58.2, 59.8, 60.9, 79.4, 80.6, 82.0].map((z, i) => ({ x: i % 2 ? 36.3 : 35.2, y: 0.2, z, ry: i * 2.3, s: 1.1 + (i % 3) * 0.08 })))));
  g.add(plant(shadeTree(71, [0x3f8f2a, 0x4a9a30]), [{ x: 15, y: 0.3, z: 22, ry: 1, s: 1.15 }]));

  // ---- Nexus Square: kept to the building's own forecourt, clear of the roads ----
  const X0 = 20.5, X1 = 33, Z0 = -17, Z1 = 17, ringC = 27;
  paving.push(box(X1 - X0, 0.34, Z1 - Z0, 0xa9a8a5, (X0 + X1) / 2, 0.17, 0));
  for (let z = Z0 + 3; z < Z1 - 2; z += 6) paving.push(box(X1 - X0 - 2, 0.04, 0.4, 0x8e8d8a, (X0 + X1) / 2, 0.36, z));
  for (let x = X0 + 4; x < X1 - 2; x += 6) paving.push(box(0.4, 0.04, Z1 - Z0 - 2, 0x8e8d8a, x, 0.36, 0));
  paving.push(box(3.6, 0.7, 3.6, 0x6b6e72, ringC, 0.5, 0));
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    ring.push(ball(0.95, 0xdfe5e8, ringC, 3.9 + Math.cos(a) * 2.6, Math.sin(a) * 2.6, 2, 0.16, 1, 1));
  }
  ring.push(box(0.5, 0.6, 0.5, 0x8d939a, ringC, 0.9, 0));
  for (const side of [-1, 1]) {
    green.push(box(X1 - X0 - 2, 0.7, 1.8, 0xe4dfd2, (X0 + X1) / 2, 0.45, side * 15.6), box(X1 - X0 - 3, 0.3, 1.3, 0x4f8f3a, (X0 + X1) / 2, 0.9, side * 15.6));
    paving.push(box(2.4, 0.45, 0.7, 0x8c6a46, 30.5, 0.4, side * 11));
  }
  g.add(mesh(merge(ring), std({ roughness: 0.25, metalness: 0.8 })), mesh(merge(paving), std({ roughness: 0.9 })), mesh(merge(green), std({ roughness: 0.85 })));
  const trees = [];
  for (let k = 0; k < 3; k++) trees.push({ x: 23 + k * 3.4, y: 0.9, z: k % 2 ? -15.6 : 15.6, ry: k * 1.9, s: 0.8 });
  g.add(plant(youngTree(61), trees));
  g.add(lightPools([{ x: ringC, y: 0.3, z: 0, r: 12, halo: 0.6, hy: 4.2 }], { power: 0.45, color: 0xffe6c0 }));
  return g;
}

// Ton Duc Thang's west pavement between the Waterfront corner and the Nexus (satellite: paved footway, a row of big shade trees, lamps, a bus stop).
// It follows the map's road line, so it stays beside the carriageway.
export function roadside() {
  const g = new THREE.Group();
  const line = [[-232.1, 129], [-216.3, 73], [-206.5, 38], [-196.6, 3], [-191.8, -14]];       // south to north, walking along the street
  const paving = [], posts = [], trees = [];
  let run = 0;
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, az] = line[i], [bx, bz] = line[i + 1], dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    const nx = dz / len, nz = -dx / len, ang = Math.atan2(dx, dz);                           // normal points west
    if (az > 62 || bz > 62) continue;                                                        // the Nexus forecourt takes over further south
    for (let t = 0; t < len; t += 3) {
      const mx = ax + dx * (t / len), mz = az + dz * (t / len);
      if (merFront(mx + nx * 9.5, mz + nz * 9.5)) continue;   // Le Meridien's own forecourt and trees take over here
      { const hh = 0.44 + (Math.round((run + t) / 3) % 2) * 0.012; paving.push(box(6.4, hh, 3.1, 0xcfc9bb, mx + nx * 9.5, hh / 2, mz + nz * 9.5, ang)); }   // a raised footway; alternate tiles differ by a hair so overlaps never z-fight
      if (Math.round((run + t) / 3) % 3 === 0) trees.push({ x: mx + nx * 9.3, y: 0.46, z: mz + nz * 9.3, ry: run + t, s: 0.95 + ((Math.round(run + t) % 5) * 0.04) });
    }
    for (let t = 6; t < len; t += 22) {
      const mx = ax + dx * (t / len), mz = az + dz * (t / len);
      if (merFront(mx + nx * 7.3, mz + nz * 7.3)) continue;
      posts.push(cyl(0.13, 0.17, 7.5, 0x8d939a, mx + nx * 7.3, 3.75, mz + nz * 7.3, 8), box(2.4, 0.18, 0.18, 0x8d939a, mx + nx * 6.4, 7.4, mz + nz * 6.4, ang + Math.PI / 2));
    }
    run += len;
  }
  // lane markings on the carriageway: yellow double centre line, white dashes between lanes, solid white edge lines (Street View)
  {
    const road = [[-235.7, 142], [-232.1, 129], [-216.3, 73], [-206.5, 38], [-196.6, 3], [-191.8, -14], [-183.4, -44], [-175.2, -73]];
    const white = [], yellow = [];
    for (let i = 0; i < road.length - 1; i++) {
      const [ax, az] = road[i], [bx, bz] = road[i + 1], dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len, nx = uz, nz = -ux, ang = Math.atan2(dx, dz);
      const at = (t, o) => [ax + ux * t + nx * o, az + uz * t + nz * o];
      for (const o of [-0.18, 0.18]) { const [x, z] = at(len / 2, o); yellow.push(box(0.12, 0.04, len, 0xe6b422, x, 0.33, z, ang)); }
      for (const o of [-6.2, 6.2]) { const [x, z] = at(len / 2, o); white.push(box(0.16, 0.04, len, 0xeeeeea, x, 0.33, z, ang)); }
      for (let t = 2; t < len - 3; t += 6) for (const o of [-3.1, 3.1]) { const [x, z] = at(t + 1.4, o); white.push(box(0.14, 0.04, 2.8, 0xeeeeea, x, 0.33, z, ang)); }
    }
    g.add(mesh(merge(white), std({ roughness: 0.85 })), mesh(merge(yellow), std({ roughness: 0.85 })));
  }
  // zebra crossing over Ton Duc Thang just north of the Ngo Van Nam junction (satellite)
  {
    const zb = [], dx = 11, dz = -30, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, nx = uz, nz = -ux, ang = Math.atan2(ux, uz), cx0 = -190.3, cz0 = -21;
    for (let o = -7.2; o <= 7.3; o += 1.25) zb.push(box(0.65, 0.04, 3.2, 0xf0f0ec, cx0 + nx * o, 0.33, cz0 + nz * o, ang + Math.PI / 2 * 0));
    g.add(mesh(merge(zb), std({ roughness: 0.85 })));
  }
  // the T-shaped concrete jetty off the river bank opposite Lotte (satellite): a long narrow deck with a cross-head, bollards and planted strips
  {
    const jd = [], jg = [], jb = [], rx = -188, rz = 86, ux = 0.985, uz = 0.17, nx = -uz, nz = ux, ang = Math.atan2(ux, uz), len = 46, hx = rx + ux * len, hz = rz + uz * len;
    jd.push(box(3.0, 0.7, len, 0xb7b4ac, rx + ux * len / 2, -0.15, rz + uz * len / 2, ang), box(3.3, 0.18, len, 0xcfccc4, rx + ux * len / 2, 0.28, rz + uz * len / 2, ang));
    jd.push(box(20, 0.7, 5.2, 0xb7b4ac, hx, -0.15, hz, ang), box(20.3, 0.18, 5.5, 0xcfccc4, hx, 0.28, hz, ang));
    for (const o of [-1.0, 1.0]) jg.push(box(0.6, 0.12, len - 6, 0x5a8a45, rx + ux * (len / 2 - 2) + nx * o, 0.4, rz + uz * (len / 2 - 2) + nz * o, ang));
    for (let k = -3; k <= 3; k++) { const hxk = hx + nx * k * 2.8, hzk = hz + nz * k * 2.8; jb.push(cyl(0.2, 0.24, 0.5, 0x4a4d50, hxk, 0.55, hzk, 10)); }
    for (let k = 0; k < 6; k++) { jb.push(cyl(0.2, 0.24, 0.5, 0x4a4d50, rx + ux * (7 + k * 7) + nx * 1.3, 0.55, rz + uz * (7 + k * 7) + nz * 1.3, 10)); }
    for (let k = -2; k <= 2; k++) for (const side of [-1, 1]) jd.push(cyl(0.35, 0.35, 3.2, 0x8f8c85, hx + nx * k * 3.6 + ux * side * 2.0, -1.5, hz + nz * k * 3.6 + uz * side * 2.0, 8));   // piles under the head
    g.add(mesh(merge(jd), std({ roughness: 0.95 })), mesh(merge(jg), std({ roughness: 0.9 })), mesh(merge(jb), std({ roughness: 0.6, metalness: 0.4 })));
  }
  // a bus stop with a glass shelter, half way along
  const sx = -214.4, sz = 30;
  posts.push(box(4.2, 0.2, 1.6, 0x4d6f86, sx, 2.6, sz, -0.1), box(0.1, 2.5, 1.5, 0x9db6c4, sx - 0.9, 1.35, sz, -0.1), box(0.1, 2.5, 1.5, 0x9db6c4, sx + 0.9, 1.35, sz, -0.1), box(2.2, 0.12, 0.4, 0x8c6a46, sx, 0.65, sz, -0.1));
  if (paving.length) g.add(mesh(merge(paving), std({ roughness: 0.9 })));
  g.add(mesh(merge(posts), std({ roughness: 0.5, metalness: 0.4 })));
  if (trees.length) g.add(plant(shadeTree(81, [0x4a9a20, 0x5aa824]), trees));
  return g;
}

// ---------- The Waterfront Saigon (OSM footprint beside Ton Duc Thang, north of Ngo Van Nam) ----------
// Satellite: a long wedge along the road with a rounded river-side corner, a roof courtyard with a pool and a glass strip.
// Street View: smooth pale glass with slim mullions, a plain stone-and-glass base with stainless canopy bands, no shop awnings.
const WF = [[-235.8, -46.3], [-207.8, -31.3], [-203.8, -41.3], [-201.8, -50.3], [-199.8, -57.3], [-199.8, -62.3], [-202.8, -67.3], [-226.8, -90.3], [-236.8, -79.3], [-226.8, -74.3], [-223.8, -71.3]];
export const inWaterfront = (x, z) => Math.hypot(x + 212, z + 60) < 30;
const chaikin = (pts, n) => { for (let k = 0; k < n; k++) { const out = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; out.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } pts = out; } return pts; };
function prism(ring, y0, y1, color) {
  const shape = new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2); geo.translate(0, y0, 0);
  const c = new THREE.Color(color), n = geo.attributes.position.count, arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}
export function waterfront() {
  const g = new THREE.Group();
  const H = 124, BASE = 9;
  const smooth = chaikin(WF, 2);
  const cx = WF.reduce((a, p) => a + p[0], 0) / WF.length, cz = WF.reduce((a, p) => a + p[1], 0) / WF.length;
  const shrink = (pts, k) => pts.map(([x, z]) => [cx + (x - cx) * k, cz + (z - cz) * k]);
  const shaft = prism(shrink(smooth, 0.97), BASE, H, 0x6a9cc2);
  const base = prism(chaikin(WF, 1), 0, BASE, 0x3f5b6a);
  const roof = prism(shrink(smooth, 0.97), H, H + 1.2, 0xb9bcc0);
  const crown = prism(shrink(smooth, 0.9), H + 1.2, H + 7, 0xf1f3f4);        // the white crown block (river-side photo)
  const steel = [], mull = [], pale = [], trees = [], pave = [], dark = [], leaf = [], bushes = [], blooms = [], gla = [], col = [], lite = [], palms = [], stone = [], wfl = [];
  const n = smooth.length;
  for (let i = 0; i < n; i++) {
    const [ax, az] = smooth[i], [bx, bz] = smooth[(i + 1) % n], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
    if (L < 0.1) continue;
    const nx = -dz / L, nz = dx / L;                                                  // outward normal (ring runs the other way, test below)
    const mx = (ax + bx) / 2, mz = (az + bz) / 2, out = ((mx - cx) * nx + (mz - cz) * nz) > 0 ? 1 : -1;
    const ang = Math.atan2(dx, dz), ox = nx * out, oz = nz * out;
    if (Math.hypot(mx + 208.8, mz + 37.3) < 17) {                                         // the south corner: white curved cantilever canopy and a yellow barrier rail (Street View)
      steel.push(box(3.8, 0.55, L + 0.35, 0xeceeef, mx + ox * 1.9, BASE - 0.9, mz + oz * 1.9, ang), box(0.5, 0.9, L + 0.35, 0xdfe2e4, mx + ox * 3.7, BASE - 0.7, mz + oz * 3.7, ang));
      pave.push(box(0.14, 0.12, L + 0.1, 0xe6b800, mx + ox * 6.5, 1.05, mz + oz * 6.5, ang), box(0.14, 0.12, L + 0.1, 0xe6b800, mx + ox * 6.5, 0.6, mz + oz * 6.5, ang), box(0.14, 1.0, 0.14, 0xe6b800, mx + ox * 6.5, 0.55, mz + oz * 6.5, ang));
    }
    if (ox > 0.2) {                                                                   // road side: canopy bands and slim mullions
      steel.push(box(1.4, 0.5, L + 0.1, 0xd4d8db, mx + ox * 1.0, BASE + 0.2, mz + oz * 1.0, ang), box(0.7, 0.3, L + 0.1, 0xd4d8db, mx + ox * 0.6, BASE - 1.4, mz + oz * 0.6, ang));
      if (Math.hypot(mx + 206.8, mz + 65.3) > 14) {                                     // lobby front: teal curtain wall, round columns, big white cantilever slab, raised stone plaza (Street View Jun 2024)
        gla.push(box(0.1, 7.6, L + 0.06, 0x4f97a6, mx + ox * 0.12, 4.6, mz + oz * 0.12, ang));
        if (i % 2 === 0) wfl.push(box(0.05, 3.8, L * 0.8, 0x4f97a6, mx + ox * 0.2, 3.0, mz + oz * 0.2, ang));   // lit lobby bays after dark
        for (const y of [2.3, 4.6]) steel.push(box(0.1, 0.1, L + 0.06, 0xcfd6d8, mx + ox * 0.2, y, mz + oz * 0.2, ang));
        steel.push(box(5.2, 0.45, L + 0.12, 0xeef0f1, mx + ox * 2.7, 8.55, mz + oz * 2.7, ang), box(0.3, 0.95, L + 0.12, 0xffffff, mx + ox * 5.25, 8.5, mz + oz * 5.25, ang));
        lite.push(box(0.12, 0.1, L + 0.04, 0xffe2b0, mx + ox * 1.1, 8.25, mz + oz * 1.1, ang), box(0.12, 0.1, L + 0.04, 0xffe2b0, mx + ox * 4.4, 8.25, mz + oz * 4.4, ang));
        if (i % 5 === 2) col.push(cyl(0.42, 0.42, 7.7, 0xf4f5f4, mx + ox * 3.4, 4.7, mz + oz * 3.4, 14), cyl(0.62, 0.62, 0.3, 0xdfe2e1, mx + ox * 3.4, 1.0, mz + oz * 3.4, 14), cyl(0.6, 0.6, 0.3, 0xdfe2e1, mx + ox * 3.4, 8.2, mz + oz * 3.4, 14));
        stone.push(box(4.4, 0.85, L + 0.1, 0x8d8b86, mx + ox * 2.6, 0.43, mz + oz * 2.6, ang), box(1.0, 0.57, L + 0.1, 0x7d7b77, mx + ox * 5.1, 0.29, mz + oz * 5.1, ang), box(1.0, 0.28, L + 0.1, 0x6f6d6a, mx + ox * 6.1, 0.14, mz + oz * 6.1, ang));
        steel.push(box(0.12, 5.2, 0.3, 0xb09660, mx + ox * 0.3, 3.4, mz + oz * 0.3, ang), box(0.14, 0.26, L + 0.05, 0xb09660, mx + ox * 0.3, 5.7, mz + oz * 0.3, ang), box(0.14, 0.2, L + 0.05, 0xb09660, mx + ox * 0.3, 1.1, mz + oz * 0.3, ang));
        steel.push(box(2.6, 0.3, L + 0.3, 0xd7dbde, mx + ox * 1.7, 6.0, mz + oz * 1.7, ang), box(0.3, 0.55, L + 0.3, 0xe6e9eb, mx + ox * 3.0, 6.0, mz + oz * 3.0, ang));
        if (i % 3 === 0) steel.push(rod(v3(mx + ox * 0.3, 8.2, mz + oz * 0.3), v3(mx + ox * 2.6, 6.1, mz + oz * 2.6), 0.09, 0.09, 0xb7bcc0, 5));
        if (i % 9 !== 4) dark.push(box(0.9, 0.75, L + 0.05, 0x15171a, mx + ox * 4.15, 1.23, mz + oz * 4.15, ang), box(1.1, 0.08, L + 0.05, 0x2a2d31, mx + ox * 4.15, 1.64, mz + oz * 4.15, ang));
        if (i % 9 !== 4) {                                                            // real leaf-card shrubs (same foliage as the trees), two per bay, with flower clumps between
          const tx = dx / L, tz = dz / L, px = mx + ox * 4.15, pz = mz + oz * 4.15;
          for (const k of [-0.5, 0.5]) bushes.push({ x: px + tx * k * L * 0.9, y: 1.62, z: pz + tz * k * L * 0.9, ry: i * 1.7 + k * 4, s: 1.05 + ((i + (k > 0 ? 1 : 0)) % 3) * 0.12 });
          if (i % 3 === 0) blooms.push({ x: px + ox * 0.25, y: 1.62, z: pz + oz * 0.25, ry: i, s: 1.0 });
        }
        if (i % 6 === 2) palms.push({ x: mx + ox * 4.15, y: 0.85, z: mz + oz * 4.15, ry: i, s: 0.6 });
      }
      else {                                                                        // above the Starbucks shop and car-park mouth: the same teal curtain wall instead of a blank wall
        gla.push(box(0.1, 4.2, L + 0.06, 0x4f97a6, mx + ox * 0.12, 6.3, mz + oz * 0.12, ang));
        for (const y of [5.4, 7.2]) steel.push(box(0.1, 0.1, L + 0.06, 0xcfd6d8, mx + ox * 0.2, y, mz + oz * 0.2, ang));
        if (i % 2 === 0) steel.push(box(0.12, 4.3, 0.28, 0xb09660, mx + ox * 0.3, 6.3, mz + oz * 0.3, ang));
        steel.push(box(0.14, 0.2, L + 0.05, 0xb09660, mx + ox * 0.3, 4.15, mz + oz * 0.3, ang));
      }
      // pavement and a row of big shade trees along the kerb (Street View Feb 2021)
      pave.push(box(5.5, 0.16, L + 0.2, 0x7e7d7b, mx + ox * 4.2, 0.08, mz + oz * 4.2, ang), box(5.5, 0.17, 0.06, 0x5f5e5b, mx + ox * 4.2, 0.085, mz + oz * 4.2, ang), box(0.4, 0.18, L + 0.1, 0x25262a, mx + ox * 6.9, 0.09, mz + oz * 6.9, ang));
      if (i % 3 === 1 && Math.hypot(mx + 206.8, mz + 65.3) > 17 && Math.hypot(mx + 202.8, mz + 54.3) > 12) { trees.push({ x: mx + ox * 6.2, y: 0.16, z: mz + oz * 6.2, ry: i, s: 1.05 }); pave.push(cyl(0.85, 0.85, 0.05, 0x2a2b2d, mx + ox * 6.2, 0.19, mz + oz * 6.2, 12)); }
      if (i % 2 === 0) mull.push(box(0.2, H - BASE, 0.6, 0xe4ecf1, mx + ox * 0.15, (H + BASE) / 2, mz + oz * 0.15, ang));
    }
  }
  // roof: parapet, courtyard pool and a long glass strip (satellite)
  pale.push(box(0.1, 0.1, 0.1, 0xffffff, cx, H + 7.2, cz));
  g.add(mesh(shaft, glassMaterial()), mesh(base, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.2 })), mesh(roof, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 })), mesh(crown, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 })));
  if (steel.length) g.add(mesh(merge(steel), std({ roughness: 0.25, metalness: 0.8 })));
  if (gla.length) g.add(mesh(merge(gla), glassMaterial()));
  if (col.length) g.add(mesh(merge(col), std({ roughness: 0.45 })));
  if (stone.length) g.add(mesh(merge(stone), std({ roughness: 0.95 })));
  if (lite.length) g.add(mesh(merge(lite), glowAtNight(new THREE.MeshStandardMaterial({ vertexColors: true }), 0xffe2b0, 3)));
  if (wfl.length) g.add(mesh(merge(wfl), glowAtNight(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2 }), 0xffd08a, 1.1)));
  if (palms.length) g.add(plant(palm(11), palms));
  if (bushes.length) g.add(instances(shrub(41, [0x2a6a22, 0x347a28, 0x3f8a2a, 0x57a030]), leafMaterial, bushes, false));
  if (blooms.length) g.add(instances(flowerClump(43, 0xf06aa8), leafMaterial, blooms, false));
  if (mull.length) g.add(mesh(merge(mull), std({ roughness: 0.4 })));
  g.add(mesh(merge(pale), std({ roughness: 0.2, metalness: 0.2 })));
  if (dark.length) g.add(mesh(merge(dark), std({ roughness: 0.3, metalness: 0.2 })), ...(leaf.length ? [mesh(merge(leaf), std({ roughness: 0.95 }))] : []));
  if (pave.length) g.add(mesh(merge(pave), std({ roughness: 0.9 })));
  if (trees.length) g.add(plant(shadeTree(83, [0x3f8a22, 0x4f9a2a]), trees));
  return g;
}
