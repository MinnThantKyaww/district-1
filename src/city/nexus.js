import { frontage, bridgeBound, cityBound } from './waterfrontRoutes.js';
// The Nexus and Nexus Square (3A-3B Ton Duc Thang, District 1). Google Maps pin 10.7792935, 106.7069721; the OSM footprint
// (about 38 x 40 m) stands beside it. Reference: Maps photos and satellite. A teal glass office tower of 35 floors on a two-storey glass
// lobby; the front on Ton Duc Thang is built in nexusFront.js.
// Local frame: +x points at the road (east), +z runs along it.
import * as THREE from 'three';
import { v3, rod, box, cyl, ball, merge, mesh, canvasTexture, instances, rng, paint } from './kit.js';
import { glassMaterial } from './marina.js';
import { plant, youngTree, shadeTree, palm, shrub, flowerClump, leafMaterial } from './plants.js';
import { lightPools } from './glow.js';
import { glowAtNight, boostAtNight } from './paint.js';
import { lotteHotel } from './lotte.js';
import { nexusFront } from './nexusFront.js';
import { leMeridien, baseBays, baseMeshes, newBase } from './lemeridien.js';
import { wornPaint } from './roadwear.js';

export const NEXUS = { x: -259.5, z: 41.7, ry: -0.3416 };   // square to Ton Duc Thang, like the Waterfront and Le Meridien beside it
// Le Meridien, lined up with the river road (photo: Nexus, Le Meridien, Waterfront stand in one row, a short gap between each).
// Its lobby forecourt runs parallel to Ton Duc Thang and ends a few metres off the carriageway; the north face stands 12 m south of the Waterfront.
export const MER = { x: -250.9, z: -12.5, ry: -0.3416 };
// is a world point inside the Nexus block or one of its two neighbours? (the map's generic buildings are left out there)
function merBlock(x, z) {
  const c = Math.cos(MER.ry), s = Math.sin(MER.ry), dx = x - MER.x, dz = z - MER.z;
  const lx = dx * c - dz * s, lz = dx * s + dz * c;
  return lx > -32 && lx < 38 && Math.abs(lz) < 25;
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
// the mapped lanes that cut across Lotte's front court are private; the street ribbons skip them
export function lotteRoadClear(x, z) {
  const c = Math.cos(NEXUS.ry), s = Math.sin(NEXUS.ry), dx = x - NEXUS.x, dz = z - NEXUS.z;
  const lx = dx * c - dz * s, lz = dx * s + dz * c;
  return lx > -56 && lx < 49 && lz > 12 && lz < 136;
}
export function inNexusBlock(x, z) {
  const c = Math.cos(NEXUS.ry), s = Math.sin(NEXUS.ry), dx = x - NEXUS.x, dz = z - NEXUS.z;
  const lx = dx * c - dz * s, lz = dx * s + dz * c;
  return (Math.abs(lx) < 26 && Math.abs(lz) < 26) || merBlock(x, z) || (lx > -56 && lx < 46 && lz > 22 && lz < 134) || (Math.abs(lx - 2) < 16 && Math.abs(lz + 98) < 16);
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
  const LOBBY = 8, MINT = 0x9aa5a3;
  const TA = { x: -14, z: 0, w: 18, d: 36, H: 140, glass: 0xb7d2e6 };      // the taller one, set back from the river road
  const TB = { x: 8, z: 0, w: 18, d: 36, H: 105, glass: 0x9fc0dc };      // the lower one beside it, nearer the road
  solid.push(box(40, 0.5, 42, 0xcfc8b8, 0, 0.25, 0));                                   // plinth
  solid.push(box(30.2, LOBBY, 39, 0x2f5058, -3.4, 0.5 + LOBBY / 2, 0));                      // dark glass lobby
  steel.push(box(38.5, 0.5, 40.5, MINT, 0, LOBBY + 0.8, 0));
  solid.push(box(TA.w + 1.5, LOBBY, TA.d + 1.5, 0x2f5058, TA.x, 0.5 + LOBBY / 2, TA.z));      // the dark glass base of the back tower; a 4 m gap runs between the back and front towers (front toward the road)
        // the dark glass base of the front tower, now a 4 m gap north of the taller one                            // thin mint canopy edge
  // photos: clear blue mirror glass in a fine pane grid, a few pairs of dark fins running the full height, slim dark corners
  const mirrorGlass = glassMaterial(true, true), panes = [], gridLines = [];
  const litTex = canvasTexture(256, 192, (c, w, h) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
    const rr = rng(14);
    for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) if (rr() < 0.5) { c.fillStyle = rr() < 0.7 ? '#ffd9a0' : '#dfeaff'; c.fillRect(x * 64 + 6, y * 64 + 8, 52, 40); }
  });
  for (const t of [TA, TB]) {
    const y0 = LOBBY + 1, cy = y0 + t.H / 2;
    panes.push(box(t.w, t.H, t.d, 0x3f8fc6, t.x, cy, t.z));
    for (let k = 0; k <= t.d / 1.5; k++) for (const s of [-1, 1]) gridLines.push(box(0.1, t.H, 0.055, 0x7d97a8, t.x + s * (t.w / 2 + 0.02), cy, t.z - t.d / 2 + k * 1.5));
    for (let k = 0; k <= t.w / 1.5; k++) for (const s of [-1, 1]) gridLines.push(box(0.055, t.H, 0.1, 0x7d97a8, t.x - t.w / 2 + k * 1.5, cy, t.z + s * (t.d / 2 + 0.02)));
    for (let y = y0; y < y0 + t.H; y += 3.9) gridLines.push(box(t.w + 0.14, 0.13, t.d + 0.14, 0x34505f, t.x, y, t.z), box(t.w + 0.1, 0.05, t.d + 0.1, 0x7d97a8, t.x, Math.min(y + 2.9, y0 + t.H), t.z));
    // night: warm and white lit offices on every face (Street View at night: many lit windows, dark floors between), invisible by day
    const lit = litTex.clone(); lit.needsUpdate = true; lit.repeat.set(t.w / 16.8, t.H / 11.7);
    const lm = new THREE.Mesh(new THREE.BoxGeometry(t.w + 0.3, t.H, t.d + 0.3), glowAtNight(new THREE.MeshStandardMaterial({ color: 0x000000, emissiveMap: lit, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, roughness: 1 }), 0xffffff, t === TB ? 0.12 : 0.45));
    lm.position.set(t.x, cy, t.z); g.add(lm);
    // pairs of dark fins between the pane bays, slim dark corners
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) solid.push(box(0.5, t.H + 0.8, 0.5, 0x1d2d39, t.x + sx * (t.w / 2 - 0.1), cy + 0.4, t.z + sz * (t.d / 2 - 0.1)));
    for (const o of [-0.75, 0.75]) for (const s of [-1, 1]) { solid.push(box(0.26, t.H, 0.5, 0x1d2d39, t.x + o, cy, t.z + s * (t.d / 2 + 0.05))); for (const u of [-9, 0, 9]) solid.push(box(0.5, t.H, 0.26, 0x1d2d39, t.x + s * (t.w / 2 + 0.05), cy, t.z + u + o)); }
  }
  // ---- the night LED facade on the river face of the lower block (the user's night photo from the Thủ Thiêm side: the whole face is the Vietnamese flag,
  //      a red field with a yellow star, drawn in fine vertical LED lines with some office windows showing through). Invisible by day. ----
  {
    const LW = TB.d - 0.6, LH = TB.H - 1;
    const led = canvasTexture(256, 752, (c, w, h) => {
      c.fillStyle = '#b6000c'; c.fillRect(0, 0, w, h);
      const rr = rng(23);
      for (let y = 18; y < h - 20; y += 22) for (let x = 14; x < w - 20; x += 34) if (rr() < 0.3) { c.fillStyle = rr() < 0.7 ? 'rgba(255,200,170,0.3)' : 'rgba(255,90,80,0.25)'; c.fillRect(x, y, 22 + rr() * 6, 10); }   // lit offices on the floor lines
      c.fillStyle = '#ffe814'; c.beginPath();
      for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, r = k % 2 ? 52 : 126; c.lineTo(w * 0.5 + Math.cos(a) * r, h * 0.6 + Math.sin(a) * r); } c.closePath(); c.fill();
      for (let y = 18; y < h - 20; y += 22) for (let x = 14; x < w - 20; x += 34) if (rr() < 0.18) { c.fillStyle = 'rgba(255,170,0,0.45)'; c.fillRect(x, y, 22, 10); }   // offices over the star
      for (let x = 0; x < w; x += 3) { c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(x + 2, 0, 1, h); }
    }, { repeat: false });
    const ledMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissiveMap: led, transparent: true, opacity: 0, depthWrite: false, roughness: 1 });
    // opaque at night (so the blue glass behind cannot wash the red to pink), absent by day: the night glow value also drives the opacity
    let ei = 0; Object.defineProperty(ledMat, 'emissiveIntensity', { get: () => ei, set: (v) => { ei = v; ledMat.opacity = Math.min(1, v * 1.2); } });
    glowAtNight(ledMat, 0xffffff, 1.1);
    const ledPanel = new THREE.Mesh(new THREE.PlaneGeometry(LW, LH), ledMat);
    ledPanel.rotation.y = Math.PI / 2; ledPanel.position.set(TB.x + TB.w / 2 + 0.35, LOBBY + 1 + TB.H / 2, TB.z);
    g.add(ledPanel);
    // the lit white "THE NEXUS" sign high on the taller tower
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(11, 2.2), lettering2n('THE NEXUS'));
    sign.rotation.y = Math.PI / 2; sign.position.set(TA.x + TA.w / 2 + 0.35, LOBBY + 1 + TA.H - 5, TA.z); g.add(sign);
    const sign2 = new THREE.Mesh(new THREE.PlaneGeometry(11, 2.2), lettering2n('THE NEXUS'));   // the photo from Lotte's side shows the name on the south face too
    sign2.position.set(TA.x, LOBBY + 1 + TA.H - 5, TA.z + TA.d / 2 + 0.35); g.add(sign2);
  }
  g.add(nexusFront());   // the lobby, canopy, sign wall, gardens and paving: src/city/nexusFront.js
  // street level of the two sides and the back, which were blank dark walls
  { const o = newBase(); baseBays(o, [-18.5, 19.5], [18.4, 19.5], { y0: 0.5, h: 8, stone: 0xb9b6ac }); baseBays(o, [-18.5, -19.5], [18.4, -19.5], { y0: 0.5, h: 8, out: -1, stone: 0xb9b6ac }); baseBays(o, [-23.8, -18.6], [-23.8, 18.6], { y0: 0.5, h: 8, stone: 0xb9b6ac }); g.add(...baseMeshes(o)); }
  // crowns: the tall tower carries a mint glass-and-steel pergola on its roof, the lower one a mint glass parapet round a plant deck
  {
    const top = LOBBY + 1 + TA.H;
    solid.push(box(TA.w - 1, 1, TA.d - 1, 0xc9d1d3, TA.x, top + 0.5, TA.z), box(8, 2.5, 6, 0xe5e8e8, TA.x - 3, top + 2.2, TA.z + 2));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) steel.push(box(0.4, 7, 0.4, MINT, TA.x + sx * (TA.w / 2 - 0.5), top + 4.5, TA.z + sz * (TA.d / 2 - 0.5)));
    for (const y of [top + 8, top + 4.5]) steel.push(box(TA.w, 0.35, 0.4, MINT, TA.x, y, TA.z + TA.d / 2 - 0.5), box(TA.w, 0.35, 0.4, MINT, TA.x, y, TA.z - TA.d / 2 + 0.5), box(0.4, 0.35, TA.d, MINT, TA.x + TA.w / 2 - 0.5, y, TA.z), box(0.4, 0.35, TA.d, MINT, TA.x - TA.w / 2 + 0.5, y, TA.z));
    glassParts.push(box(TA.w - 0.6, 7, 0.1, 0x8fe6d8, TA.x, top + 4.5, TA.z + TA.d / 2 - 0.5));
    for (let k = -2; k <= 2; k++) solid.push(box(TA.w - 5, 0.25, 2.2, 0x1b2638, TA.x, top + 1.15, TA.z + k * 3.6 - 2));     // solar panel rows on the roof of the taller tower
    const tb = LOBBY + 1 + TB.H;
    solid.push(box(TB.w - 1, 1, TB.d - 1, 0xc9d1d3, TB.x, tb + 0.5, TB.z), box(9, 2.5, 7, 0xdfe3e3, TB.x + 2, tb + 2.2, TB.z - 1));
    steel.push(box(TB.w, 2.2, 0.35, MINT, TB.x, tb + 1.1, TB.z + TB.d / 2 - 0.3), box(TB.w, 2.2, 0.35, MINT, TB.x, tb + 1.1, TB.z - TB.d / 2 + 0.3), box(0.35, 2.2, TB.d, MINT, TB.x + TB.w / 2 - 0.3, tb + 1.1, TB.z), box(0.35, 2.2, TB.d, MINT, TB.x - TB.w / 2 + 0.3, tb + 1.1, TB.z));
  }
  g.add(mesh(merge(panes), mirrorGlass), mesh(merge(gridLines), std({ roughness: 0.4, metalness: 0.5 })));
  g.add(mesh(merge(glassParts), glassMaterial(true)), mesh(merge(solid), std({ roughness: 0.75 })), mesh(merge(steel), std({ roughness: 0.4, metalness: 0.4 })));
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
  sign.rotation.y = Math.PI / 2; sign.position.set(TB.x + TB.w / 2 + 0.5, LOBBY + 1 + TB.H - 4, TB.z);
  g.add(sign);

  // ---- the neighbours (river-side photo + Maps pins): Lotte Hotel to the south, Le Meridien to the north ----
  // Lotte Hotel Saigon: its own module (src/city/lotte.js), set 9 m back from the road and turned to the carriageway's bearing
  const lotte = lotteHotel();
  g.add(lotte);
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
  { const hotel = leMeridien(); hotel.position.set(-6, 0, -54); mer.add(hotel); }   // src/city/lemeridien.js, in its own frame round the middle of the block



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
    // Keep the bridge approach continuous across the transition from
    // concrete to asphalt. Measure dashes along the route, not per map way.
    function line(points, offset, dashed, color = 0xeeeeea) {
      let travelled = 0;
      for (let i = 1; i < points.length; i++) {
        const [x,z] = points[i-1], [bx,bz] = points[i];
        const len = Math.hypot(bx - x, bz - z), dx = (bx - x) / len, dz = (bz - z) / len;
        for (let start = 0; start < len - 0.001;) {
          const phase = (travelled + start + 0.00001) % 8;
          const step = Math.min(len - start, dashed ? (phase < 4 ? 4 : 8) - phase + 0.00001 : 2);
          const t = start + step / 2, cz = z + t * dz + offset * dx;
          const crossing = (cz > 444 && cz < 452) || (cz > 489 && cz < 497) ||
            (cz > 521 && cz < 529) || (cz > 587 && cz < 595);
          if ((!dashed || phase < 4) && !crossing && step > 0.04) {
            (color === 0xeeeeea ? white : yellow).push(box(0.14, 0.026, step + 0.01, color,
              x + t * dx - offset * dz, 0.328, cz, Math.atan2(dx, dz)));
          }
          start += step;
        }
        travelled += len;
      }
    }
    const ramp = bridgeBound.filter(([,z]) => z <= 450);
    for (const o of [-3.55, 3.55]) line(ramp, o, false);
    for (const o of [-1.95, 1.95]) line(ramp, o, true);
    const centre = [[-235.7,142],[-240.8,160], ...frontage.map(([z,x]) => [x + 4.7,z])];
    for (const offset of [-0.18,0.18]) line(centre, offset, false, 0xe6b422);
    line(centre, 4.7, true);
    line(centre.slice(2), 8.8, false);
    line(cityBound.filter(([,z]) => z >= 142 && z <= 436), 0, true);
    line(centre.slice(0,3), -6.2, false);
    // The reserve between the promenade and the ramp narrows gradually.
    // Keep it visibly separate from the through lanes.
    const shoulder = [[-225.2,181.5],[-230.9,200],[-239.5,230],[-246.5,255],
      [-253.6,280],[-260.5,305],[-267.9,330],[-274.4,355]];
    line(shoulder, 0, false);
    for (let i = 1; i < shoulder.length; i++) {
      const [x,z] = shoulder[i-1], [bx,bz] = shoulder[i];
      for (let d = 4; d < bz-z; d += 6) {
        const u = d / (bz-z);
        const from = ramp[i-1][0] + (ramp[i][0] - ramp[i-1][0]) * u + 3.85;
        const to = x + (bx-x)*u - 0.19;
        if (to - from > 0.6) line([[from,z+d],[to,z+d+(to-from)*0.55]], 0, false);
      }
    }
    // worn like the other streets' paint (roadwear.js)
    g.add(mesh(merge(white), wornPaint(std({ roughness: 0.85 }), { wear: 0.75, seed: 51 })), mesh(merge(yellow), wornPaint(std({ roughness: 0.85 }), { wear: 0.6, seed: 53 })));
  }
  // zebra crossing over Ton Duc Thang just north of the Ngo Van Nam junction (satellite)
  {
    const zb = [], dx = 11, dz = -30, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, nx = uz, nz = -ux, ang = Math.atan2(ux, uz), cx0 = -190.3, cz0 = -21;
    for (let o = -7.2; o <= 7.3; o += 1.25) zb.push(box(0.65, 0.04, 3.2, 0xf0f0ec, cx0 + nx * o, 0.33, cz0 + nz * o, ang + Math.PI / 2 * 0));
    g.add(mesh(merge(zb), wornPaint(std({ roughness: 0.85 }), { wear: 0.85, seed: 55 })));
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
  const base = prism(chaikin(WF, 1), 0, BASE, 0xb4b9b8);
  const roof = prism(shrink(smooth, 0.97), H, H + 1.2, 0xb9bcc0);
  const attic = prism(shrink(smooth, 0.7), H + 1.2, H + 5.2, 0x8fa0aa);   // an open white colonnade under a thin roof ring, plant rooms set back inside (maisonoffice.vn aerial)
  const steel = [], mull = [], pale = [], trees = [], pave = [], dark = [], leaf = [], bushes = [], blooms = [], gla = [], col = [], lite = [], palms = [], stone = [], wfl = [], canopy = [];
  const n = smooth.length;
  // points pushed out from the wall line with proper mitres, so canopy pieces meet on the curves
  const turnOut = smooth.map((p, i) => { const q = smooth[(i + 1) % n], o = smooth[(i + n - 1) % n], nrm = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let x = -(b[1] - a[1]) / L, z = (b[0] - a[0]) / L; if (x * ((a[0] + b[0]) / 2 - cx) + z * ((a[1] + b[1]) / 2 - cz) < 0) { x = -x; z = -z; } return [x, z]; }, A = nrm(o, p), B = nrm(p, q), k = 1 + A[0] * B[0] + A[1] * B[1]; return [(A[0] + B[0]) / Math.max(0.6, k), (A[1] + B[1]) / Math.max(0.6, k)]; });
  const pushed = (i, d) => { const j = (i + n) % n; return [smooth[j][0] + turnOut[j][0] * d, smooth[j][1] + turnOut[j][1] * d]; };
  const slabPiece = (i, d0, d1, y, t, c) => { const pts = [pushed(i, d0), pushed(i + 1, d0), pushed(i + 1, d1), pushed(i, d1)], p = prism(pts, y - t / 2, y + t / 2, c); p.deleteAttribute('uv'); return p; };
  const facePiece = (i, d, w, y, h, c) => { const [ax, az] = pushed(i, d), [bx, bz] = pushed(i + 1, d); return box(w, h, Math.hypot(bx - ax, bz - az) + w * 0.12, c, (ax + bx) / 2, y, (az + bz) / 2, Math.atan2(bx - ax, bz - az)); };
  for (let i = 0; i < n; i++) {
    const [ax, az] = smooth[i], [bx, bz] = smooth[(i + 1) % n], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
    if (L < 0.1) continue;
    const nx = -dz / L, nz = dx / L;                                                  // outward normal (ring runs the other way, test below)
    const mx = (ax + bx) / 2, mz = (az + bz) / 2, out = ((mx - cx) * nx + (mz - cz) * nz) > 0 ? 1 : -1;
    const ang = Math.atan2(dx, dz), ox = nx * out, oz = nz * out;
    if (Math.hypot(mx + 208.8, mz + 37.3) < 17) {                                         // the south corner: white curved cantilever canopy and a yellow barrier rail (Street View)
      canopy.push(slabPiece(i, 0, 3.7, BASE - 0.9, 0.55, 0xeceeef), facePiece(i, 3.7, 0.5, BASE - 0.7, 0.9, 0xf2f3f3));
      if (ox > 0.6) pave.push(facePiece(i, 6.5, 0.14, 1.05, 0.12, 0xe6b800), facePiece(i, 6.5, 0.14, 0.6, 0.12, 0xe6b800), box(0.14, 1.0, 0.14, 0xe6b800, mx + ox * 6.5, 0.55, mz + oz * 6.5, ang));   // (the curved ends turn toward the lawn: no rail there, it hung in the air)
    }
    if (ox > 0.6) {                                                                   // road side: canopy bands and slim mullions (the curved ends that turn toward the lawn get the stone-clad wall below)
      canopy.push(slabPiece(i, 0.3, 1.7, BASE + 0.2, 0.5, 0xe2e5e7), slabPiece(i, 0.25, 0.95, BASE - 1.4, 0.3, 0xe2e5e7));
      if (Math.hypot(mx + 206.8, mz + 65.3) > 14) {                                     // lobby front: teal curtain wall, round columns, big white cantilever slab, raised stone plaza (Street View Jun 2024)
        gla.push(box(0.1, 7.6, L + 0.06, 0x4f97a6, mx + ox * 0.12, 4.6, mz + oz * 0.12, ang));
        if (i % 2 === 0) wfl.push(box(0.05, 3.8, L * 0.8, 0x4f97a6, mx + ox * 0.2, 3.0, mz + oz * 0.2, ang));   // lit lobby bays after dark
        for (const y of [2.3, 4.6]) steel.push(box(0.1, 0.1, L + 0.06, 0xcfd6d8, mx + ox * 0.2, y, mz + oz * 0.2, ang));
        canopy.push(slabPiece(i, 0.1, 5.25, 8.55, 0.45, 0xeef0f1), facePiece(i, 5.25, 0.3, 8.5, 0.95, 0xf6f7f7));
        lite.push(box(0.12, 0.1, L + 0.04, 0xffe2b0, mx + ox * 1.1, 8.25, mz + oz * 1.1, ang), box(0.12, 0.1, L + 0.04, 0xffe2b0, mx + ox * 4.4, 8.25, mz + oz * 4.4, ang));
        if (i % 5 === 2) col.push(cyl(0.42, 0.42, 7.7, 0xf4f5f4, mx + ox * 3.4, 4.7, mz + oz * 3.4, 14), cyl(0.62, 0.62, 0.3, 0xdfe2e1, mx + ox * 3.4, 1.0, mz + oz * 3.4, 14), cyl(0.6, 0.6, 0.3, 0xdfe2e1, mx + ox * 3.4, 8.2, mz + oz * 3.4, 14));
        stone.push(slabPiece(i, 0.05, 4.8, 0.43, 0.85, 0xb3ada2), slabPiece(i, 4.8, 5.6, 0.29, 0.57, 0xa59f94), slabPiece(i, 5.6, 6.6, 0.14, 0.28, 0x989287));
        steel.push(box(0.12, 5.2, 0.3, 0xb09660, mx + ox * 0.3, 3.4, mz + oz * 0.3, ang), box(0.14, 0.26, L + 0.05, 0xb09660, mx + ox * 0.3, 5.7, mz + oz * 0.3, ang), box(0.14, 0.2, L + 0.05, 0xb09660, mx + ox * 0.3, 1.1, mz + oz * 0.3, ang));
        canopy.push(slabPiece(i, 0.4, 3, 6, 0.3, 0xe2e5e7), facePiece(i, 3, 0.3, 6, 0.55, 0xf0f2f3));
        if (i % 3 === 0) steel.push(rod(v3(mx + ox * 0.3, 8.2, mz + oz * 0.3), v3(mx + ox * 2.6, 6.1, mz + oz * 2.6), 0.09, 0.09, 0xb7bcc0, 5));
        if (i % 9 !== 4) dark.push(slabPiece(i, 3.7, 4.6, 1.23, 0.75, 0x23272b), slabPiece(i, 3.6, 4.7, 1.64, 0.08, 0x3a4046));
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
        // below that curtain wall the base was a blank dark-navy wall at walking height: the shop-front glazing carries on down to a stone dado, with bronze mullions, a transom and lit bays after dark
        gla.push(box(0.1, 3.6, L + 0.06, 0x3f7f8d, mx + ox * 0.12, 2.35, mz + oz * 0.12, ang));
        stone.push(box(0.34, 0.55, L + 0.08, 0x77756f, mx + ox * 0.17, 0.28, mz + oz * 0.17, ang), box(0.4, 0.08, L + 0.08, 0xa39f94, mx + ox * 0.18, 0.58, mz + oz * 0.18, ang));
        steel.push(box(0.12, 3.7, 0.22, 0xb09660, mx + ox * 0.3, 2.35, mz + oz * 0.3, ang), box(0.1, 0.1, L + 0.06, 0xcfd6d8, mx + ox * 0.22, 2.9, mz + oz * 0.22, ang));
        if (i % 2 === 0) wfl.push(box(0.05, 3.0, L * 0.8, 0x2f5f6a, mx + ox * 0.2, 2.3, mz + oz * 0.2, ang));   // dark by day (it showed as pale blue patches), warm after dark
      }
      // pavement and a row of big shade trees along the kerb (Street View Feb 2021)
      pave.push(slabPiece(i, 1.45, 6.95, 0.08, 0.16, 0xa49f96), box(5.5, 0.17, 0.06, 0x5f5e5b, mx + ox * 4.2, 0.085, mz + oz * 4.2, ang), facePiece(i, 6.9, 0.3, 0.1, 0.22, 0xc4bcae));
      if (i % 3 === 1 && Math.hypot(mx + 206.8, mz + 65.3) > 17 && Math.hypot(mx + 202.8, mz + 54.3) > 12) { trees.push({ x: mx + ox * 6.2, y: 0.16, z: mz + oz * 6.2, ry: i, s: 1.05 }); pave.push(cyl(0.85, 0.85, 0.05, 0x2a2b2d, mx + ox * 6.2, 0.19, mz + oz * 6.2, 12)); }
      if (i % 2 === 0) mull.push(box(0.2, H - BASE, 0.6, 0xe4ecf1, mx + ox * 0.15, (H + BASE) / 2, mz + oz * 0.15, ang));
    } else {                                                                          // the curved ends and sides that face the lawn: a stone-clad base with a dark glazed band and a plinth, not the bare navy prism
      stone.push(facePiece(i, 0.1, 0.16, 4.4, 8.4, 0xc9cdcb), box(0.3, 0.5, L + 0.08, 0x8d8b86, mx + ox * 0.15, 0.25, mz + oz * 0.15, ang), box(0.24, 0.16, L + 0.08, 0xe9ebea, mx + ox * 0.14, 8.7, mz + oz * 0.14, ang));
      gla.push(box(0.12, 2.6, L * 0.8, 0x3f7f8d, mx + ox * 0.22, 3.4, mz + oz * 0.22, ang));
      steel.push(box(0.12, 0.14, L + 0.04, 0xcfd6d8, mx + ox * 0.26, 4.8, mz + oz * 0.26, ang), box(0.14, 0.14, L + 0.04, 0xcfd6d8, mx + ox * 0.26, 2.0, mz + oz * 0.26, ang));
      if (i % 2 === 0) mull.push(box(0.2, H - BASE, 0.6, 0xe4ecf1, mx + ox * 0.15, (H + BASE) / 2, mz + oz * 0.15, ang));
    }
  }
  // the crown's slim posts, two rails between them
  { const rim = shrink(smooth, 0.94), posts = []; let left = 0;
    rim.forEach(([ax, az], i) => { const [bx, bz] = rim[(i + 1) % rim.length], L = Math.hypot(bx - ax, bz - az), ry = Math.atan2(bx - ax, bz - az); if (L < 0.05) return; posts.push(box(3, 0.7, L + 0.9, 0xf4f6f6, (ax + bx) / 2, H + 7.7, (az + bz) / 2, ry)); for (const y of [H + 3.2, H + 5.4]) posts.push(box(0.14, 0.16, L + 0.1, 0xe2e6e8, (ax + bx) / 2, y, (az + bz) / 2, ry)); for (; left < L; left += 2.4) posts.push(box(0.75, 6.3, 0.32, 0xf4f6f6, ax + (bx - ax) * left / L, H + 4.3, az + (bz - az) * left / L, ry)); left -= L; });
    g.add(mesh(merge(posts), std({ roughness: 0.5 })), mesh(attic, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }))); }
  // roof: parapet, courtyard pool and a long glass strip (satellite)
  pale.push(box(0.1, 0.1, 0.1, 0xffffff, cx, H + 7.2, cz));
  g.add(mesh(shaft, glassMaterial(true)), mesh(base, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.2 })), mesh(roof, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 })));
  if (steel.length) g.add(mesh(merge(steel), std({ roughness: 0.25, metalness: 0.8 })));
  if (canopy.length) g.add(mesh(merge(canopy.map((q) => (q.index ? q.toNonIndexed() : q))), std({ roughness: 0.55, side: THREE.DoubleSide })));
  if (gla.length) g.add(mesh(merge(gla), glassMaterial(true)));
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
