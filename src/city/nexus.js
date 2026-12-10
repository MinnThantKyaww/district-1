// The Nexus and Nexus Square (3A-3B Ton Duc Thang, District 1). Google Maps pin 10.7792935, 106.7069721; the OSM footprint
// (about 38 x 40 m) stands beside it. Reference: Maps photos and satellite. A teal glass office tower of 35 floors on a two-storey glass
// lobby; on the Ton Duc Thang side a paved courtyard, "Nexus Square", with a silver ring sculpture, planters, young trees and benches.
// Local frame: +x points at the road (east), +z runs along it.
import * as THREE from 'three';
import { box, cyl, ball, merge, mesh, canvasTexture } from './kit.js';
import { glassMaterial } from './marina.js';
import { plant, youngTree } from './plants.js';
import { lightPools } from './glow.js';

export const NEXUS = { x: -263, z: 74, ry: -0.2511 };
const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, ...o });

export function nexus() {
  const g = new THREE.Group();
  g.position.set(NEXUS.x, 0, NEXUS.z);
  g.rotation.y = NEXUS.ry;
  const glassParts = [], solid = [], steel = [], paving = [], green = [], ring = [];

  // ---- the two towers (aerials and river-side photo: two rectangular blue-teal glass towers with thin white vertical mullions) ----
  const LOBBY = 8, MINT = 0x86dccb;
  const TA = { x: -4, z: 8, w: 24, d: 22, H: 142, glass: 0x4a8fae };      // the taller one, set back from the river road
  const TB = { x: 8, z: -9, w: 21, d: 20, H: 100, glass: 0x3f7f96 };      // the lower one beside it, nearer the road
  solid.push(box(40, 0.5, 42, 0xcfc8b8, 0, 0.25, 0));                                   // plinth
  solid.push(box(37, LOBBY, 39, 0x2f5058, 0, 0.5 + LOBBY / 2, 0));                      // dark glass lobby
  for (let z = -18; z <= 18; z += 4.5) solid.push(box(0.5, LOBBY, 0.5, 0xdfe5e6, 18.8, 0.5 + LOBBY / 2, z));
  steel.push(box(38.5, 0.5, 40.5, MINT, 0, LOBBY + 0.8, 0));                            // thin mint canopy edge
  for (const t of [TA, TB]) {
    const y0 = LOBBY + 1, cy = y0 + t.H / 2;
    glassParts.push(box(t.w, t.H, t.d, t.glass, t.x, cy, t.z));
    // thin white vertical mullions up every face
    for (let u = -t.w / 2 + 2.4; u < t.w / 2 - 1; u += 4.8) steel.push(box(0.3, t.H, 0.3, 0xe9f2f4, t.x + u, cy, t.z + t.d / 2 + 0.12), box(0.3, t.H, 0.3, 0xe9f2f4, t.x + u, cy, t.z - t.d / 2 - 0.12));
    for (let u = -t.d / 2 + 2.4; u < t.d / 2 - 1; u += 4.8) steel.push(box(0.3, t.H, 0.3, 0xe9f2f4, t.x + t.w / 2 + 0.12, cy, t.z + u), box(0.3, t.H, 0.3, 0xe9f2f4, t.x - t.w / 2 - 0.12, cy, t.z + u));
    // dark spandrel bands every 3 floors
    for (let y = y0 + 11.7; y < y0 + t.H - 3; y += 11.7) solid.push(box(t.w + 0.1, 0.7, t.d + 0.1, 0x1d3d4a, t.x, y, t.z));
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

  // ---- Nexus Square: kept to the building's own forecourt, clear of the roads ----
  const X0 = 20.5, X1 = 33, Z0 = -17, Z1 = 17, ringC = 27;
  paving.push(box(X1 - X0, 0.34, Z1 - Z0, 0xd9d3c4, (X0 + X1) / 2, 0.17, 0));
  for (let z = Z0 + 3; z < Z1 - 2; z += 6) paving.push(box(X1 - X0 - 2, 0.04, 0.4, 0xb9b2a2, (X0 + X1) / 2, 0.36, z));
  for (let x = X0 + 4; x < X1 - 2; x += 6) paving.push(box(0.4, 0.04, Z1 - Z0 - 2, 0xb9b2a2, x, 0.36, 0));
  paving.push(box(3.6, 0.7, 3.6, 0x6b6e72, ringC, 0.5, 0));
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    ring.push(ball(0.95, 0xdfe5e8, ringC, 3.9 + Math.cos(a) * 2.6, Math.sin(a) * 2.6, 2, 0.16, 1, 1));
  }
  ring.push(box(0.5, 0.6, 0.5, 0x8d939a, ringC, 0.9, 0));
  for (const side of [-1, 1]) {
    green.push(box(X1 - X0 - 2, 0.7, 1.8, 0xe4dfd2, (X0 + X1) / 2, 0.45, side * 15.6), box(X1 - X0 - 3, 0.3, 1.3, 0x4f8f3a, (X0 + X1) / 2, 0.9, side * 15.6));
    paving.push(box(2.4, 0.45, 0.7, 0x8c6a46, 25, 0.4, side * 11));
  }
  g.add(mesh(merge(ring), std({ roughness: 0.25, metalness: 0.8 })), mesh(merge(paving), std({ roughness: 0.9 })), mesh(merge(green), std({ roughness: 0.85 })));
  const trees = [];
  for (let k = 0; k < 4; k++) trees.push({ x: 23 + k * 3.4, y: 0.9, z: k % 2 ? -15.6 : 15.6, ry: k * 1.9, s: 0.8 });
  g.add(plant(youngTree(61), trees));
  g.add(lightPools([{ x: ringC, y: 0.3, z: 0, r: 12, halo: 0.6, hy: 4.2 }], { power: 0.45, color: 0xffe6c0 }));
  return g;
}
