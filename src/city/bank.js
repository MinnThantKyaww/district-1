import { operaPaved } from './residence.js';
import { picnicTest } from './picnicLayout.js';
// The detailed Thủ Thiêm riverbank under the tower.
import { parasol, tentRoof } from './parasol.js';
import { foodTable, riverParkPaved } from './riverPark.js';
import { ruinGarden, onRuinWay } from './ruinGarden.js';
import { deckYard, plazaBands, hallMural, treePits, plantable, needsPit } from './deckYard.js';
import * as THREE from 'three';
import { drop, flagMesh } from './cloth.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { farCopy, v3, rng, paint, box, cyl, ball, rod, merge, mesh, solid, instances, beams, inside, distToLine, walkLine, canvasTexture, speckle } from './kit.js';
import { funPark } from './playground.js';
import { omNuong } from './omnuong.js';
import { lightPools } from './glow.js';
import { marketSet, crateHeap } from './marketprops.js';
import { sandWork } from './sandwork.js';
import { banhMiCart, board, boardMaterial, bambooLamp, bulbMaterial, lamplit, STALLS } from './foodStreet.js';
import { glowAtNight, MOOD } from './paint.js';
import { MAT } from './materials.js';
import { EDGE, ZONE, BOUNDS, WALK, FOOTWAY, ROAD, PARK_PATH, TENTS, YARD, RUIN, MARKET, LOT, PADS, padAt, inPads, CASTLE, inLot, isOpen, inDjoy, underBridge, BRIDGE_AT, SUNDAY, inCrescent } from './layout.js';
import { grainGround, grain3d } from './textures.js';
import { youngTree, shadeTree, mangrove, shrub, grassTuft, flowerClump, plant, leafMaterial, grassMaterial } from './plants.js';

export function buildBank() {
  const g = new THREE.Group();
  const random = rng(42);
  const planting = [], mats = [];
  g.add(ground(random), shore(random), streetDetails(random), greenery(random, planting));
  g.add(bridgeBelt(random));
  const smoke = [];
  const fair = funfair(random);
  const park = funPark();
  const seats = [];
  g.add(kidsPads());
  const yard = deckYard();
  g.add(sandApron(), sandWork(), plazaBands(), yard, hallMural());
  g.add(roadTail());
  g.add(restaurant(random, smoke, seats), ruins(random), market(random, smoke, seats), fair.group, park.group, picnics(random, seats, mats));
  // Filter after layout so clearing a blanket never changes the seeded city.
  const hitsPicnic = picnicTest(mats);
  const outsidePicnics = ({ x, z }) => !hitsPicnic(x, z, 1.7);
  // Keep loose ground cover outside both 2.6 m paved verges. Trees and
  // their formal planting pits are laid out separately.
  const openGround = p => outsidePicnics(p) && distToLine(ROAD, p.x, p.z) > 8.55 && !operaPaved(p.x, p.z) && !riverParkPaved(p.x, p.z) && !onRuinWay(p.x, p.z);
  for (const addPlants of planting) addPlants(openGround);
  const puffs = smokePuffs(smoke);
  g.add(puffs.mesh);
  return { group: g, seats, openGround, outsidePicnics, hitsPicnic, update: (t) => { puffs.update(t); fair.update(t); park.update(t); yard.userData.move(); } };
}

// the two grey court slabs on the sand (satellite): a concrete slab with a kerb, blue-grey courts with white
// lines and a low net, and a few children's ride-on electric cars parked or driving round the edge
function kidsPads() {
  const parts = [];
  PADS.forEach((p, pi) => {
    const at = (lx, lz) => padAt(p, lx, lz), ry = p.ry;
    parts.push(box(p.w, 0.12, p.d, 0x3d9468, p.x, 0.06, p.z, ry), box(p.w + 0.4, 0.08, p.d + 0.4, 0xc9c6bd, p.x, 0.04, p.z, ry));
    for (const [cx, cz] of p.courts) {
      const [x, z] = at(cx, cz), W = 6.1, D = 13.4;
      parts.push(box(W, 0.012, D, 0x2f6fd0, x, 0.13, z, ry), box(W, 0.014, 4.26, 0x43359c, x, 0.132, z, ry));   // the same green surround, blue court and violet kitchen as the D-Joy courts
      for (const s of [-1, 1]) {
        const [ex, ez] = at(cx + s * W / 2, cz), [bx, bz] = at(cx, cz + s * D / 2), [kx, kz] = at(cx, cz + s * 2.13);
        parts.push(box(0.06, 0.012, D, 0xf2f2ee, ex, 0.14, ez, ry), box(W, 0.012, 0.06, 0xf2f2ee, bx, 0.14, bz, ry), box(W, 0.012, 0.06, 0xf2f2ee, kx, 0.14, kz, ry));
        const [hx, hz] = at(cx, cz + s * (2.13 + D / 2) / 2 + s * 0.0);
        parts.push(box(0.06, 0.012, D / 2 - 2.13, 0xf2f2ee, hx, 0.14, hz, ry));
      }
      parts.push(box(W + 0.6, 0.86, 0.03, 0x1d1f22, x, 0.55, z, ry));
      for (const s of [-1, 1]) { const [nx, nz] = at(cx + s * (W / 2 + 0.3), cz); parts.push(cyl(0.035, 0.035, 0.95, 0x55595e, nx, 0.6, nz, 6)); }
    }
  });
  const g = new THREE.Group();
  g.add(mesh(merge(parts)));
  PADS.forEach((p) => g.add(padFence(p)));
  return g;
}

// chain-link fence round a court slab: steel posts on concrete feet, top and bottom rails, green netting, and a gate gap
function padFence(p) {
  const g = new THREE.Group();
  g.position.set(p.x, 0.12, p.z); g.rotation.y = p.ry;
  const H = 2.6, steel = [];
  // one short enclosure per court, so no long wall runs along the whole slab
  const cw = p.courts.length === 2 ? p.w : 8.6, cd = p.courts.length === 2 ? p.d / 2 : p.d;
  const net = canvasTexture(64, 64, (c) => {
    c.clearRect(0, 0, 64, 64); c.strokeStyle = 'rgba(30,70,44,0.95)'; c.lineWidth = 4;
    for (let i = 0; i <= 64; i += 8) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 64); c.moveTo(0, i); c.lineTo(64, i); c.stroke(); }
  });
  const mat = (len) => { const t = net.clone(); t.repeat.set(len / 0.7, (H - 0.6) / 0.7); t.needsUpdate = true; return new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.2, side: THREE.DoubleSide }); };
  const side = (ax, az, bx, bz, gap = false) => {
    const len = Math.hypot(bx - ax, bz - az), ang = Math.atan2(bx - ax, bz - az) - Math.PI / 2; // panels and rails run along local x, so turn them to lie along the side
    const segs = gap ? [[0, len / 2 - 1.1], [len / 2 + 1.1, len]] : [[0, len]];
    const at = (t) => [ax + (bx - ax) * t / len, az + (bz - az) * t / len];
    for (const [t0, t1] of segs) {
      const n = Math.max(1, Math.round((t1 - t0) / 3)), l = t1 - t0;
      for (let k = 0; k <= n; k++) { const [x, z] = at(t0 + l * k / n); steel.push(cyl(0.06, 0.06, H, 0x8c949c, x, H / 2, z, 8), cyl(0.12, 0.14, 0.22, 0xb9b6ac, x, 0.11, z, 8), ball(0.07, 0x6c747c, x, H + 0.03, z, 1)); }
      const [mx, mz] = at((t0 + t1) / 2);
      steel.push(box(l, 0.05, 0.05, 0x8c949c, mx, H - 0.03, mz, ang), box(l, 0.04, 0.04, 0x8c949c, mx, 0.55, mz, ang));
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(l, H - 0.6), mat(l));
      sheet.position.set(mx, 0.55 + (H - 0.6) / 2, mz); sheet.rotation.y = ang; g.add(sheet);
    }
  };
  for (const [cx, cz] of p.courts) {
    const hw = cw / 2 - 0.3, hd = cd / 2 - 0.3;
    side(cx - hw, cz - hd, cx + hw, cz - hd); side(cx + hw, cz - hd, cx + hw, cz + hd);
    side(cx + hw, cz + hd, cx - hw, cz + hd, true); side(cx - hw, cz + hd, cx - hw, cz - hd);
  }
  g.add(mesh(merge(steel.map((q) => (q.index ? q.toNonIndexed() : q)))));
  return g;
}

// the lot's sand carries on south of the bank's painted ground down to the N12 footway (satellite)
function sandApron() {
  const areas = [[[128, 276.5], [225.5, 276.5], [213.5, 310.5], [200, 310], [190, 306.2], [175, 300.6], [160, 295.4], [145, 289.4], [131, 283.6]]];
  const geo = new THREE.ShapeGeometry(areas.map((pts) => new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z))))).rotateX(Math.PI / 2);
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) { p.setY(i, 0.075); uv.setXY(i, p.getX(i) / 12, p.getZ(i) / 12); }
  geo.computeVertexNormals();
  if (geo.attributes.normal.getY(0) < 0) { geo.index.array.reverse(); geo.computeVertexNormals(); }
  const r = rng(5);
  const map = canvasTexture(256, 256, (c, W, H) => { c.fillStyle = '#aeaba3'; c.fillRect(0, 0, W, H); speckle(c, 0, 0, W, H, 9000, ['#b9b6ae', '#9f9c95', '#a8a59d', '#8e8b85', '#c4c1b8'], 1.6, r); c.strokeStyle = 'rgba(50,50,48,0.35)'; c.lineWidth = 1.2; c.strokeRect(0, 0, W, H); });
  const m = new THREE.Mesh(geo, grainGround(new THREE.MeshStandardMaterial({ map, roughness: 0.94 })));
  m.receiveShadow = true;
  return m;
}

// the bank road carries on past the edge of the painted ground (z 277) into the N12 junction: without this
// strip a wedge of lawn showed between the two (user screenshot near Starbucks)
function roadTail() {
  const g = new THREE.Group();
  const pts = walkLine(ROAD, 1).filter((p) => p.z > 266 && p.x < 132);
  const ribbon = (half, y, color) => {
    const pos = [], uv = [], idx = [];
    pts.forEach((p, i) => {
      for (const s of [-1, 1]) { const x = p.x + p.nx * s * half, z = p.z + p.nz * s * half; pos.push(x, y, z); uv.push(x / 12, z / 12); }
      if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
    geo.computeVertexNormals();
    if (geo.attributes.normal.getY(0) < 0) { geo.index.array.reverse(); geo.computeVertexNormals(); }
    const map = canvasTexture(8, 8, (c) => { c.fillStyle = color; c.fillRect(0, 0, 8, 8); });
    const m = new THREE.Mesh(geo, grainGround(new THREE.MeshStandardMaterial({ map, roughness: 0.94 })));
    m.receiveShadow = true;
    return m;
  };
  g.add(ribbon(8.2, 0.085, '#a9a49a'), ribbon(5.6, 0.095, '#8d8a84'), ribbon(5.1, 0.105, '#4b4c50'));
  return g;
}

// ---- painted ground ----
function ground(random) {
  const { x0, x1, z0, z1 } = BOUNDS;
  const S = 12; // pixels per metre
  const map = canvasTexture((x1 - x0) * S, (z1 - z0) * S, (c, W, H) => {
    c.setTransform(S, 0, 0, S, -x0 * S, -z0 * S);
    const poly = (pts, fill) => {
      c.beginPath();
      pts.forEach(([x, z], i) => (i ? c.lineTo(x, z) : c.moveTo(x, z)));
      c.closePath();
      c.fillStyle = fill;
      c.fill();
    };
    const line = (pts, width, color, dash = []) => {
      c.beginPath();
      pts.forEach(([x, z], i) => (i ? c.lineTo(x, z) : c.moveTo(x, z)));
      c.strokeStyle = color;
      c.lineWidth = width;
      c.lineJoin = 'round';
      c.setLineDash(dash);
      c.stroke();
      c.setLineDash([]);
    };
    const specks = (area, count, colors, size) => {
      c.save();
      c.beginPath();
      area.forEach(([x, z], i) => (i ? c.lineTo(x, z) : c.moveTo(x, z)));
      c.clip();
      const xs = area.map((p) => p[0]), zs = area.map((p) => p[1]);
      speckle(c, Math.min(...xs), Math.min(...zs), Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs), count, colors, size, random);
      c.restore();
    };
    const all = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    const rect = (r) => [[r.x0, r.z0], [r.x1, r.z0], [r.x1, r.z1], [r.x0, r.z1]];

    // the Glass House greens (garden.js land): moss to sunny grass, broad darker hollows, a little worn soil
    poly(all, '#4c7f24');
    specks(all, 90000, ['#6a9e2c', '#41731f', '#86ac36', '#4d8124'], 0.6);
    const moss = rng(907); // its own sequence, so the trees placed after this keep their spots
    for (let i = 0; i < 180; i++) { // broad moss hollows
      c.fillStyle = `rgba(52,84,26,${moss.range(0.15, 0.35)})`;
      c.beginPath();
      c.ellipse(moss.range(x0, x1), moss.range(z0, z1), moss.range(6, 18), moss.range(4, 11), moss() * 3, 0, 7);
      c.fill();
    }
    for (let i = 0; i < 120; i++) { // worn soil where people cut across
      c.fillStyle = `rgba(118,92,58,${moss.range(0.12, 0.28)})`;
      c.beginPath();
      c.ellipse(moss.range(x0, x1), moss.range(z0, z1), moss.range(0.8, 3), moss.range(0.5, 1.6), moss() * 3, 0, 7);
      c.fill();
    }
    for (let i = 0; i < 260; i++) { // dry patches
      c.fillStyle = `rgba(150,170,64,${random.range(0.2, 0.45)})`;
      c.beginPath();
      c.ellipse(random.range(x0, x1), random.range(z0, z1), random.range(1, 5), random.range(1, 3), random() * 3, 0, 7);
      c.fill();
    }
    // gravel under the bridge
    const strip = [[60, BRIDGE_AT(60) - 20], [340, BRIDGE_AT(340) - 20], [340, BRIDGE_AT(340) + 20], [60, BRIDGE_AT(60) + 20]];
    poly(strip, '#c3b596');
    specks(strip, 26000, ['#bdb3a0', '#918774', '#c9c0ad'], 0.35);

    // the D-Joy block is one open lot of packed sand and fine gravel (satellite), worn paler where people walk,
    // with tyre tracks, puddle stains and a few weedy edges; timber floors only under the two tents
    // (now a worn concrete apron: poured slabs with joints, oil stains and cracks, as in the aerial photos)
    poly(LOT, '#b8b5ad');
    specks(LOT, 60000, ['#b9b6ae', '#9f9c95', '#a8a59d', '#8e8b85', '#c4c1b8'], 0.35);
    c.save(); c.beginPath(); LOT.forEach(([x, z], i) => (i ? c.lineTo(x, z) : c.moveTo(x, z))); c.closePath(); c.clip();
    for (let i = 0; i < 60; i++) { // soft worn and darker patches
      c.fillStyle = random() < 0.5 ? `rgba(214,212,205,${random.range(0.12, 0.25)})` : `rgba(80,78,74,${random.range(0.06, 0.14)})`;
      c.beginPath(); c.ellipse(random.range(130, 260), random.range(135, 295), random.range(3, 12), random.range(2, 7), random() * 3, 0, 7); c.fill();
    }
    // slab tones, then the joints between slabs, oil stains and hairline cracks
    for (let sx = 112; sx < 280; sx += 6) for (let sz = 128; sz < 304; sz += 6) {
      c.fillStyle = random() < 0.5 ? `rgba(230,228,220,${random.range(0.03, 0.1)})` : `rgba(60,58,55,${random.range(0.03, 0.09)})`;
      c.fillRect(sx, sz, 6, 6);
    }
    c.strokeStyle = 'rgba(50,50,48,0.24)'; c.lineWidth = 0.09;
    for (let sx = 112; sx < 280; sx += 6) { c.beginPath(); c.moveTo(sx, 120); c.lineTo(sx, 306); c.stroke(); }
    for (let sz = 128; sz < 304; sz += 6) { c.beginPath(); c.moveTo(105, sz); c.lineTo(285, sz); c.stroke(); }
    for (let i = 0; i < 70; i++) { // oil and water stains
      c.fillStyle = `rgba(35,35,38,${random.range(0.08, 0.22)})`;
      c.beginPath(); c.ellipse(random.range(130, 260), random.range(135, 295), random.range(0.4, 1.8), random.range(0.3, 1.1), random() * 3, 0, 7); c.fill();
    }
    c.strokeStyle = 'rgba(40,40,40,0.3)'; c.lineWidth = 0.05;
    for (let i = 0; i < 90; i++) { // cracks
      let x = random.range(125, 265), z = random.range(135, 298);
      c.beginPath(); c.moveTo(x, z);
      for (let k = 0; k < 5; k++) { x += random.range(-0.9, 0.9); z += random.range(-0.9, 0.9); c.lineTo(x, z); }
      c.stroke();
    }
    c.strokeStyle = 'rgba(40,40,40,0.14)'; c.lineWidth = 0.3;
    for (let i = 0; i < 8; i++) { // faint tyre tracks
      const x = random.range(150, 240), z = random.range(150, 260), a = random() * 6.3, r = random.range(10, 30);
      for (const o of [0, 1.6]) { c.beginPath(); c.arc(x + o, z, r, a, a + random.range(0.3, 0.7)); c.stroke(); }
    }
    // (2026-12-20) no painted weed patches: the ground shader reads any green as lawn, so each one became a flat round lawn
    // disc on the paving (the owner saw them under the lamps at night). The real grass tufts in the joints stay. The draws are
    // kept so the random sequence, and everything placed after it, stays where it was.
    for (let i = 0; i < 900; i++) {
      const x = random.range(115, 270), z = random.range(130, 302);
      if (!inside(LOT, x, z) || inLot(x, z, 6)) continue;
      random.pick([0, 1]); random.range(0.4, 1.4); random.range(0.3, 0.9); random();
    }
    c.restore();
    // Nguyễn Thiện Thành (satellite): a 10 m dark asphalt carriageway with concrete gutters and grey
    // paved footways each side, patched and stained here and there
    line(ROAD, 16.4, '#a9a49a');
    line(ROAD, 11.2, '#8d8a84');
    line(ROAD, 10.2, '#4b4c50');
    for (const p of walkLine(ROAD, 6)) {
      if (random() < 0.5) continue;
      c.fillStyle = random() < 0.6 ? `rgba(20,20,22,${random.range(0.15, 0.35)})` : `rgba(95,95,98,${random.range(0.15, 0.3)})`;
      c.beginPath(); c.ellipse(p.x + p.nx * random.range(-3.5, 3.5), p.z + p.nz * random.range(-3.5, 3.5), random.range(0.5, 2.4), random.range(0.4, 1.2), random() * 3, 0, 7); c.fill();
    }
    for (const side of [-1, 1]) line(walkLine(ROAD, 1).map((p) => [p.x + p.nx * side * 6.9, p.z + p.nz * side * 6.9]), 0.06, 'rgba(60,58,54,0.5)', [0.05, 1.2]); // paver joints
    line(ROAD, 0.18, '#e8c552', [3, 3]);
    for (const side of [-1, 1]) line(walkLine(ROAD, 1).map((p) => [p.x + p.nx * side * 4.8, p.z + p.nz * side * 4.8]), 0.14, '#e9e6dd');
    // zebra crossings
    for (const at of [58, 128]) {
      const p = walkLine(ROAD, at)[1];
      c.save();
      c.translate(p.x, p.z);
      c.rotate(Math.atan2(p.dz, p.dx));
      c.fillStyle = '#e9e6dd';
      for (let o = -4.6; o < 4.6; o += 1.1) c.fillRect(-1.8, o, 3.6, 0.55);
      c.restore();
    }
  }, { repeat: false });

  const shape = new THREE.Shape(ZONE.map(([x, z]) => new THREE.Vector2(x, z)));
  const geo = new THREE.ShapeGeometry(shape);
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getY(i);
    p.setXYZ(i, x, 0.08, z);
    uv.setXY(i, (x - x0) / (x1 - x0), 1 - (z - z0) / (z1 - z0));
  }
  // make sure the surface faces up
  if (geo.index) {
    const a = geo.index.array;
    for (let i = 0; i < a.length; i += 3) {
      const ux = p.getX(a[i + 1]) - p.getX(a[i]), uz = p.getZ(a[i + 1]) - p.getZ(a[i]);
      const vx = p.getX(a[i + 2]) - p.getX(a[i]), vz = p.getZ(a[i + 2]) - p.getZ(a[i]);
      if (uz * vx - ux * vz < 0) [a[i + 1], a[i + 2]] = [a[i + 2], a[i + 1]];
    }
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, grainGround(new THREE.MeshStandardMaterial({ map, roughness: 0.94 })));
  m.receiveShadow = true;
  return m;
}

// ---- the tree belt along the south side of Cầu Ba Son (satellite): a dense band of shade trees and
// shrubs from the riverside road to the D-Joy hall, hugging the edge of the deck ----
function bridgeBelt(random) {
  const g = new THREE.Group(), trees = [[], [], []], bushes = [];
  const cs = Math.cos(SUNDAY.ry), sn = Math.sin(SUNDAY.ry), om = TENTS[0];
  const free = (x, z) => {
    const lx = (x - SUNDAY.x) * cs - (z - SUNDAY.z) * sn, lz = (x - SUNDAY.x) * sn + (z - SUNDAY.z) * cs;
    return inside(ZONE, x, z) && !underBridge(x, z, 15) && distToLine(ROAD, x, z) > 7.5 && distToLine(WALK, x, z) > 3 && distToLine(EDGE, x, z) > 3
      && !TENTS.some((t) => Math.hypot(x - t.x, z - t.z) < t.r + 1.8) && Math.hypot(x - CASTLE.x, z - CASTLE.z) > CASTLE.r && !inCrescent(x, z, 1.2) && Math.hypot(x - om.x - 20, z - om.z + 9) > 5.5
      && !(Math.abs(lx) < SUNDAY.w / 2 + 1.8 && Math.abs(lz) < SUNDAY.d / 2 + 1.8);
  };
  // the photos (drone shots down the Thủ Thiêm ramp) show both sides lined end to end with tall, dense,
  // dark round crowns whose tops reach the parapet: an even front row hard against the deck, a looser row behind
  // rule (scene-tidy): crowns may touch but not fuse and must not hang over the carriageway. The front row stands 19.4 m from the
  // deck centre line (crown radius is about 5 m, the deck edge about 14.5 m), and no two trunks are closer than 3 m per unit of
  // combined scale, so a 1.35-scale pair keeps about 8 m between trunks.
  const kept = [];
  const room = (x, z, s) => !kept.some((q) => Math.hypot(x - q.x, z - q.z) < 3.0 * (s + q.s));
  for (const side of [1, -1]) for (let x = 96; x < 340; x += 2.6) {
    for (let k = 0; k < 4; k++) {
      const tx = x + random.range(-0.6, 0.6), tz = BRIDGE_AT(tx) + side * (19.4 + k * 5.2 + random.range(-0.6, 0.6) * (k + 0.5));
      const ok = side > 0 ? free(tx, tz) : isOpen(tx, tz, 0.5, 14.5);
      if (random() < (side > 0 ? 0.42 : 0.45)) continue; // the lot side keeps some air, lamps and flower beds between the trees
      if ((k > 1 && random() < 0.3) || !ok) continue;
      const sc = k === 0 ? random.range(1.1, 1.3) : random.range(0.9, 1.2);
      if (!room(tx, tz, sc)) continue;
      kept.push({ x: tx, z: tz, s: sc });
      trees[k === 0 ? 1 : random() < 0.85 ? 0 : 2].push({ x: tx, z: tz, ry: random() * 6.3, s: sc });
      for (let b = 0; b < 2; b++) { const bx = tx + random.range(-2.4, 2.4), bz = tz + random.range(-2.4, 2.4); if (free(bx, bz) && kept.every((q) => Math.hypot(bx - q.x, bz - q.z) > 1.4)) bushes.push({ x: bx, z: bz, ry: random() * 6.3, s: random.range(0.6, 1.1) }); }
    }
  }
  g.add(plant(shadeTree(13, [0x2e7419, 0x3b8420]), trees[0]), plant(shadeTree(17, [0x27691a, 0x347a1e]), trees[1]), plant(shadeTree(19, [0x33791c, 0x428a24]), trees[2]));
  g.add(treePits(kept.filter((q) => needsPit(q.x, q.z))));
  g.add(instances(shrub(23), leafMaterial, bushes.filter((b) => plantable(b.x, b.z))));
  g.add(verge(random, free));
  return g;
}

// the lot side of the bridge: slender lamps with warm lanterns, and beds of flowering shrubs, grasses and a few
// blossom trees where the tree belt was thinned
function verge(random, strict) {
  const g = new THREE.Group();
  // like the tree belt's own test, but allowed right up to the deck edge
  const free = (x, z) => inside(ZONE, x, z) && distToLine(ROAD, x, z) > 6 && distToLine(WALK, x, z) > 2.5 && distToLine(EDGE, x, z) > 3 && !TENTS.some((t) => Math.hypot(x - t.x, z - t.z) < t.r + 1.8) && !inCrescent(x, z, 1.2) && Math.hypot(x - CASTLE.x, z - CASTLE.z) > CASTLE.r + 1 && strict(x, z + 4);
  const lamps = [], pools = [], PLUM = 0x2b2a33, BRASS = 0xb8925a;
  const pole = [cyl(0.16, 0.2, 0.3, PLUM, 0, 0.15, 0, 10), cyl(0.07, 0.1, 3.9, PLUM, 0, 2.2, 0, 10), cyl(0.13, 0.13, 0.08, BRASS, 0, 1.1, 0, 10), cyl(0.11, 0.11, 0.06, BRASS, 0, 4.1, 0, 10),
    ball(0.1, BRASS, 0, 4.2, 0, 1), rod(v3(0, 3.7, 0), v3(0.55, 4.05, 0), 0.035, 0.03, PLUM, 6), rod(v3(0, 3.7, 0), v3(-0.55, 4.05, 0), 0.035, 0.03, PLUM, 6),
    cyl(0.17, 0.12, 0.05, BRASS, 0.55, 3.98, 0, 10), cyl(0.17, 0.12, 0.05, BRASS, -0.55, 3.98, 0, 10), cyl(0.2, 0.2, 0.03, BRASS, 0.55, 4.34, 0, 10), cyl(0.2, 0.2, 0.03, BRASS, -0.55, 4.34, 0, 10)];
  const heads = [ball(0.15, 0xffffff, 0.55, 4.15, 0, 1, 1, 1.2, 1), ball(0.15, 0xffffff, -0.55, 4.15, 0, 1, 1, 1.2, 1)];
  const bulb = glowAtNight(new THREE.MeshStandardMaterial({ color: 0xfff1cf, roughness: 0.3 }), 0xffc680, 2.6);
  const beds = { magenta: [], orange: [], white: [], lilac: [], yellow: [] }, grass = [], reeds = [], blossom = [[], []];
  for (let x = 100; x < 336; x += 3.4) {
    const baseZ = BRIDGE_AT(x);
    if (Math.round((x - 100) / 3.4) % 4 === 0) {
      const lx = x, lz = baseZ + 16.6;
      if (free(lx, lz)) { lamps.push({ x: lx, z: lz, ry: random() < 0.5 ? 0 : Math.PI / 2 + 0.3 }); pools.push({ x: lx, z: lz, y: 0.1, hy: 4, r: 7.5, halo: 1.4 }); }
    }
    const tz = baseZ + random.range(16.2, 26);
    if (!free(x, tz)) continue;
    const roll = random();
    const around = (n, spread, list, extra = {}) => { for (let i = 0; i < n; i++) list.push({ x: x + random.range(-spread, spread), y: 0, z: tz + random.range(-spread, spread), ry: random() * 6.3, s: random.range(0.9, 1.5), ...extra }); };
    if (roll < 0.46) around(random.pick([5, 7]), 1.5, beds[random.pick(Object.keys(beds))]);
    else if (roll < 0.6) { around(7, 1.2, grass, { s: random.range(1.0, 1.7) }); around(2, 1.0, beds.white); }
    else if (roll < 0.7) around(1, 0.3, blossom[random.pick([0, 1])], { s: random.range(0.55, 0.75) });
    else if (roll < 0.82) around(5, 1.1, reeds);
  }
  if (lamps.length) g.add(instances(merge(pole), solid, lamps));
  if (lamps.length) g.add(instances(merge(heads), bulb, lamps, false));
  if (pools.length) g.add(lightPools(pools, { power: 0.8, color: 0xffc27a }));
  // on the square's side they grow in the kerbed beds (deckYard.js), never straight out of the paving
  for (const list of [...Object.values(beds), grass, reeds]) for (let i = list.length - 1; i >= 0; i--) if (!plantable(list[i].x, list[i].z)) list.splice(i, 1);
  const hues = { magenta: 0xe0408f, orange: 0xf58a2a, white: 0xf7f2ea, lilac: 0xa88be8, yellow: 0xf6d33c };
  Object.entries(beds).forEach(([k, list], i) => list.length && g.add(instances(flowerClump(300 + i, hues[k]), leafMaterial, list, false)));
  if (grass.length) g.add(instances(grassTuft(311), grassMaterial, grass, false));
  if (reeds.length) g.add(instances(shrub(313, [0x6a9a2c, 0x8aa83a, 0xb2b24a]), leafMaterial, reeds, false));
  [[0xf4b5cf, 0xfbe6ee, 0xf7cde0], [0xf6d33c, 0xf9e27a, 0xf2c030]].forEach((pal, i) => blossom[i].length && g.add(plant(shadeTree(330 + i, [0x3b8a2a, 0x4a9a30], pal), blossom[i])));
  return g;
}

// ---- stone embankment and river railing ----
const ROCK = grain3d(new THREE.MeshStandardMaterial({ roughness: 0.92, emissive: 0x14100a }), 'mossy_rock', 1.2);
// a rough boulder: a round mesh pushed in and out by layered waves, flattened where it sits
function shoreRock(seed) {
  let geo = new THREE.IcosahedronGeometry(0.75, 2);
  geo.deleteAttribute('normal');
  geo.deleteAttribute('uv');
  geo = mergeVertices(geo);
  const p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = v.clone().normalize();
    const bump = 1 + 0.16 * Math.sin(n.x * 3.1 + seed) * Math.cos(n.z * 2.7 - seed) + 0.09 * Math.sin(n.y * 5.3 + n.x * 4.1 + seed * 2)
      + 0.05 * Math.sin(n.z * 9.7 + n.y * 7.3 + seed * 3);
    v.multiplyScalar(bump);
    if (v.y < -0.25) v.y = -0.25 + (v.y + 0.25) * 0.35; // sits flat on the rocks below
    // the broken face: one side cut flatter
    if (v.x > 0.45) v.x = 0.45 + (v.x - 0.45) * 0.4;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}
function riverSide(p) {
  // the side normal that points into the water
  return inside(ZONE, p.x + p.nx * 1.5, p.z + p.nz * 1.5) ? -1 : 1;
}
function shore(random) {
  const g = new THREE.Group();
  const rocks = [];
  for (const p of walkLine(EDGE, 0.75)) {
    const s = riverSide(p);
    for (let k = 0; k < 5; k++) {
      const out = k * 0.75 + random.range(-0.3, 0.3);
      rocks.push({
        x: p.x + p.nx * s * out + random.range(-0.3, 0.3), y: -k * 0.68 + random.range(-0.2, 0.15), z: p.z + p.nz * s * out + random.range(-0.3, 0.3),
        ry: random() * 6, s: random.range(0.5, 0.95), sy: random.range(0.5, 0.8),
        color: k > 3 ? 0x5e5a45 : random.pick([0xa9a293, 0x958f80, 0xb8b0a0, 0x878171]),
      });
    }
  }
  // Glass House method: lumpy, smooth rocks in real mossy-rock texture, dark and wet near the water,
  // with grass in the gaps of the top rows (was flat-shaded twelve-sided blocks)
  const kinds = [shoreRock(1), shoreRock(2), shoreRock(3)];
  const wet = new THREE.Color(0x4f5a44), dry = new THREE.Color();
  kinds.forEach((geo, v) => {
    const mine = rocks.filter((_, i) => i % 3 === v).map((r) => {
      dry.set(r.color).lerp(new THREE.Color(0xf0eadc), 0.45);
      const damp = 1 - THREE.MathUtils.smoothstep(r.y, -2.4, -1.5); // 0 high and dry, 1 at the waterline
      return { ...r, sx: random.range(0.85, 1.2), sz: random.range(0.85, 1.2), color: dry.clone().lerp(wet, damp).getHex() };
    });
    g.add(farCopy(instances(geo, ROCK, mine), 0.3, 300, 60));
  });
  const weeds = rocks.filter((r) => r.y > -1.2 && random() < 0.55).map((r) => ({ x: r.x + random.range(-0.5, 0.5), y: r.y + 0.2, z: r.z + random.range(-0.5, 0.5), ry: random() * 6.3, s: random.range(0.5, 1.0) }));
  g.add(instances(grassTuft(77), grassMaterial, weeds, false));

  const coping = [], rails = [], posts = [];
  const inset = walkLine(EDGE, 2).map((p) => {
    const s = -riverSide(p);
    return { x: p.x + p.nx * s * 0.8, z: p.z + p.nz * s * 0.8 };
  });
  for (let i = 1; i < inset.length; i++) {
    const a = inset[i - 1], b = inset[i];
    coping.push({ a: v3(a.x, 0.1, a.z), b: v3(b.x, 0.1, b.z), w: 0.9, h: 0.45 });
    for (const y of [0.55, 1.35]) rails.push({ a: v3(a.x, y, a.z), b: v3(b.x, y, b.z), w: 0.09 });
    for (let k = 0; k < 10; k++) {
      posts.push({ x: a.x + (b.x - a.x) * k / 10, y: 0.9, z: a.z + (b.z - a.z) * k / 10, sx: k ? 1 : 2.4, sz: k ? 1 : 2.4, sy: k ? 1 : 1.18 });
    }
  }
  const stone = grain3d(new THREE.MeshStandardMaterial({ color: 0xe2dccd, roughness: 0.8 }), 'granite_wall', 1.6, 0.85);   // granite coping, same scan as the District 1 wall
  const iron = new THREE.MeshStandardMaterial({ color: 0xc9ced2, roughness: 0.4, metalness: 0.5 });
  g.add(beams(coping, stone), beams(rails, iron), instances(merge([cyl(0.022, 0.022, 1.05, 0xc9ced2, 0, 0, 0, 8), cyl(0.05, 0.05, 0.045, 0xc9ced2, 0, -0.5, 0, 8), cyl(0.038, 0.05, 0.05, 0xc9ced2, 0, 0.5, 0, 8), cyl(0.026, 0.038, 0.05, 0xc9ced2, 0, 0.55, 0, 8)]), iron, posts));
  return g;
}

// ---- lamps, kerbs, benches, bins, signs ----
function streetDetails(random) {
  const g = new THREE.Group();
  const kerbs = [];
  for (const side of [-1, 1]) {
    const pts = walkLine(ROAD, 1.5).map((p) => v3(p.x + p.nx * side * 5.7, 0.16, p.z + p.nz * side * 5.7));
    // only inside the bank: past it the road becomes a street with its own edges (streets.js)
    for (let i = 1; i < pts.length; i++) if (inside(ZONE, pts[i].x, pts[i].z) && inside(ZONE, pts[i - 1].x, pts[i - 1].z)) kerbs.push({ a: pts[i - 1], b: pts[i], w: 0.35, h: 0.28 });
  }
  g.add(beams(kerbs, new THREE.MeshStandardMaterial({ color: 0xd9d4c6, roughness: 0.9 }), { cast: false }));

  const green = 0x2f4a43;
  const PAINT = MAT.paintedMetal({ roughness: 0.5 });
  const TIMBER = MAT.agedWood();
  // road lamp: base plinth and cover, tapered pole with a collar, a gooseneck arm that rises and levels out, a cobra-head housing with a rounded end cap
  // (the glowing glass under it is added below at x 2.15, y 7.85)
  const lamp = merge([
    cyl(0.3, 0.34, 0.22, green, 0, 0.11, 0, 10), cyl(0.2, 0.25, 0.7, green, 0, 0.57, 0, 10), cyl(0.12, 0.12, 0.1, green, 0, 1.0, 0, 10), cyl(0.085, 0.15, 6.9, green, 0, 4.45, 0, 10), cyl(0.12, 0.12, 0.08, green, 0, 6.3, 0, 10),
    rod(v3(0, 7.5, 0), v3(0.35, 7.85, 0), 0.075, 0.062, green, 6), rod(v3(0.35, 7.85, 0), v3(0.9, 8.1, 0), 0.062, 0.054, green, 6), rod(v3(0.9, 8.1, 0), v3(1.5, 8.16, 0), 0.054, 0.048, green, 6), rod(v3(1.5, 8.16, 0), v3(1.95, 8.08, 0), 0.048, 0.045, green, 6),
    box(0.95, 0.15, 0.36, 0x9aa49f, 2.2, 8.0, 0), box(0.7, 0.09, 0.26, 0x6d7873, 2.15, 8.1, 0), cyl(0.18, 0.18, 0.15, 0x9aa49f, 2.67, 8.0, 0, 10),
  ]);
  // park lamp: fluted plinth, slim pole with two collars, a four-post glass lantern under a pointed cap and a ball finial
  const small = merge([
    cyl(0.2, 0.25, 0.3, green, 0, 0.15, 0, 8), cyl(0.14, 0.2, 0.4, green, 0, 0.5, 0, 8), cyl(0.06, 0.1, 3.1, green, 0, 2.25, 0, 8),
    cyl(0.11, 0.11, 0.07, green, 0, 1.2, 0, 8), cyl(0.1, 0.1, 0.07, green, 0, 3.55, 0, 8), cyl(0.09, 0.05, 0.22, green, 0, 3.7, 0, 8),
    cyl(0.19, 0.17, 0.06, green, 0, 3.78, 0, 8),
    ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => box(0.03, 0.46, 0.03, green, a * 0.13, 4.03, b * 0.13)),
    cyl(0.02, 0.27, 0.2, green, 0, 4.36, 0, 8), cyl(0.04, 0.04, 0.09, green, 0, 4.5, 0, 8),
  ]);
  const glass = new THREE.MeshStandardMaterial({ color: 0xfff1c9, emissive: 0xffcc77, emissiveIntensity: 1.5 });
  const tall = walkLine(ROAD, 26, 10).map((p) => ({ x: p.x + p.nx * 6.3, z: p.z + p.nz * 6.3, ry: Math.atan2(p.nz, -p.nx) }));
  const clear = tall.filter((l) => !underBridge(l.x, l.z));
  g.add(instances(lamp, PAINT, clear));
  g.add(instances(new THREE.BoxGeometry(0.5, 0.07, 0.24).translate(2.15, 7.85, 0), glass, clear, false));
  // after dark each lamp throws a warm pool on the ground and has a halo round its head
  const wglow = clear.map((l) => ({ x: l.x + 2.15 * Math.cos(l.ry), z: l.z - 2.15 * Math.sin(l.ry), r: 11, hy: 7.9, halo: 1.1 }));
  g.add(lightPools(wglow, { power: 0.45 }));
  // the walk used to carry a small lamp every 15 m, which read as clutter: now a tall road-style lamp every 30 m leans over the walk, and the small park lamps
  // are thinned to one in three, none within 9 m of a tall one
  const bigWalk = walkLine(WALK, 30, 6).map((p) => ({ x: p.x - p.nx * 3.1, z: p.z - p.nz * 3.1, ry: Math.atan2(-p.nz, p.nx) }))
    .filter((l) => inside(ZONE, l.x, l.z) && !underBridge(l.x, l.z));
  g.add(instances(lamp, PAINT, bigWalk));
  g.add(instances(new THREE.BoxGeometry(0.5, 0.07, 0.24).translate(2.15, 7.85, 0), glass, bigWalk, false));
  g.add(lightPools(bigWalk.map((l) => ({ x: l.x + 2.15 * Math.cos(l.ry), z: l.z - 2.15 * Math.sin(l.ry), r: 11, hy: 7.9, halo: 1.1 })), { power: 0.45 }));
  const walkLamps = walkLine(WALK, 15, 6).map((p) => ({ x: p.x - p.nx * 3.1, z: p.z - p.nz * 3.1 }))
    .filter((l) => inside(ZONE, l.x, l.z) && !underBridge(l.x, l.z))
    .filter((l, i) => i % 3 === 1 && !bigWalk.some((b) => Math.hypot(b.x - l.x, b.z - l.z) < 9));
  g.add(instances(small, solid, walkLamps));
  g.add(instances(new THREE.CylinderGeometry(0.15, 0.12, 0.44, 8).translate(0, 4.03, 0), glass, walkLamps, false));
  g.add(lightPools(walkLamps.map((l) => ({ x: l.x, z: l.z, r: 9, hy: 4.0, halo: 1.1 })), { power: 0.5, color: 0xffb860 }));

  const wood = 0x9a6a3f, iron = 0x3a3d40;
  // park bench: a concrete pad, five rounded-edge timber seat slats and three back slats on cast-iron ends with scroll-style legs, armrests
  // with a front post, a rail under the seat, and bolt heads on the slats
  const bench = merge([
    box(2.5, 0.06, 1.0, 0xb9b4a8, 0, 0.03, 0.02), box(2.54, 0.025, 1.04, 0x9d988c, 0, 0.012, 0.02),
    ...[-0.22, -0.11, 0, 0.11, 0.22].map((z) => box(1.9, 0.045, 0.095, wood, 0, 0.48, z)),
    ...[0.64, 0.78, 0.92].map((y) => box(1.9, 0.11, 0.035, wood, 0, y, -0.29 - (y - 0.64) * 0.12, 0, -0.14)),
    box(1.9, 0.05, 0.06, iron, 0, 0.4, 0.15), box(1.9, 0.05, 0.06, iron, 0, 0.4, -0.15),
    ...[-0.84, 0.84].flatMap((x) => [
      box(0.06, 0.4, 0.46, iron, x, 0.26, 0.02), box(0.06, 0.06, 0.58, iron, x, 0.07, 0.02), box(0.06, 0.7, 0.05, iron, x, 0.75, -0.31, 0, -0.14),
      box(0.06, 0.05, 0.56, iron, x, 0.7, 0.0), box(0.06, 0.3, 0.05, iron, x, 0.55, 0.27), cyl(0.04, 0.04, 0.07, iron, x, 0.71, 0.29, 8, 0, Math.PI / 2),
    ]),
    ...[-0.7, 0, 0.7].flatMap((x) => [-0.22, 0.22].map((z) => cyl(0.014, 0.014, 0.012, 0x9aa0a6, x, 0.506, z, 6))),
  ]);
  // litter bin: a plinth ring, a ribbed body in painted steel with a stainless hoop and a reflective strip, a hooded lid with a dark flap opening and a hinge
  const rib = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = i * Math.PI / 4; return box(0.035, 0.62, 0.03, 0x2a6e45, Math.cos(a) * 0.3, 0.5, Math.sin(a) * 0.3, -a); });
  const bin = merge([
    cyl(0.5, 0.5, 0.05, 0xb9b4a8, 0, 0.025, 0, 20), cyl(0.33, 0.35, 0.08, 0x1d2a22, 0, 0.09, 0, 16),
    cyl(0.29, 0.24, 0.78, 0x2f7d4f, 0, 0.52, 0, 16), ...rib,
    cyl(0.305, 0.305, 0.04, 0xcfd3d6, 0, 0.45, 0, 16), cyl(0.31, 0.31, 0.04, 0xcfd3d6, 0, 0.8, 0, 16),
    box(0.26, 0.1, 0.03, 0xf2efe6, 0, 0.62, 0.29), box(0.2, 0.025, 0.02, 0x1c4a2e, 0, 0.62, 0.3),
    cyl(0.31, 0.3, 0.1, 0x245f3c, 0, 0.94, 0, 16), cyl(0.26, 0.31, 0.1, 0x245f3c, 0, 1.04, 0, 16), cyl(0.12, 0.2, 0.06, 0x245f3c, 0, 1.12, 0, 16),
    box(0.3, 0.16, 0.06, 0x14201a, 0, 1.0, 0.3), box(0.34, 0.03, 0.07, 0x9aa0a6, 0, 1.09, 0.3), cyl(0.03, 0.03, 0.08, 0x9aa0a6, 0, 1.17, 0, 8),
  ]);
  // benches face the water
  const benches = walkLine(WALK, 12, 12).map((p) => ({ x: p.x - p.nx * 1.9, z: p.z - p.nz * 1.9, ry: Math.atan2(p.nx, p.nz) + Math.PI }))
    .filter((b) => inside(ZONE, b.x, b.z));
  g.add(instances(Object.assign(bench, { isPlayBench: true }), TIMBER, benches));
  g.add(instances(bin, PAINT, walkLine(FOOTWAY, 36, 18).map((p) => ({ x: p.x + p.nx * 2.9, z: p.z + p.nz * 2.9 }))));

  // bollards where the walk meets the crossings
  const bollard = merge([
    cyl(0.17, 0.18, 0.05, 0x2f3236, 0, 0.025, 0, 12), cyl(0.12, 0.14, 0.8, 0xe0852a, 0, 0.45, 0, 12),
    cyl(0.125, 0.125, 0.14, 0xf5f2ea, 0, 0.58, 0, 12), cyl(0.121, 0.121, 0.08, 0xf5f2ea, 0, 0.8, 0, 12),
    cyl(0.1, 0.12, 0.07, 0xe0852a, 0, 0.88, 0, 12), cyl(0.06, 0.1, 0.06, 0xe0852a, 0, 0.945, 0, 12), cyl(0.02, 0.06, 0.04, 0xe0852a, 0, 0.995, 0, 12),
  ]);
  const posts = [];
  for (const at of [58, 128]) {
    const p = walkLine(ROAD, at)[1];
    for (const side of [-6.4, 6.4]) for (let k = -2; k <= 2; k++) posts.push({ x: p.x + p.nx * side + p.dx * k * 1.2, z: p.z + p.nz * side + p.dz * k * 1.2 });
  }
  g.add(instances(bollard, PAINT, posts));

  for (let i = 0; i < 14; i++) random.range(-0.3, 0.3);   // the cones along the old ruin are gone, their draws kept

  // blue street name signs
  const sign = canvasTexture(512, 128, (c) => {
    c.fillStyle = '#1c5db0';
    c.fillRect(0, 0, 512, 128);
    c.strokeStyle = '#fff';
    c.lineWidth = 6;
    c.strokeRect(8, 8, 496, 112);
    c.fillStyle = '#fff';
    c.font = 'bold 46px system-ui';
    c.textAlign = 'center';
    c.fillText('NGUYỄN THIỆN THÀNH', 256, 80, 470);
  }, { repeat: false });
  const face = new THREE.MeshStandardMaterial({ map: sign, side: THREE.DoubleSide, roughness: 0.6 });
  for (const at of [40, 150]) {
    const p = walkLine(ROAD, at)[1];
    const pole = mesh(cyl(0.06, 0.07, 3, 0x9aa0a6, 0, 1.5, 0));
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), face);
    plate.position.y = 3.1;
    const s = new THREE.Group();
    s.add(pole, plate);
    s.position.set(p.x + p.nx * 6.6, 0, p.z + p.nz * 6.6);
    s.rotation.y = p.ry + Math.PI / 2;
    g.add(s);
  }
  return g;
}

// ---- trees and plants ----
function greenery(random, planting) {
  const g = new THREE.Group();
  const spot = (x, z, a = 0.85, b = 1.2) => ({ x, z, ry: random() * 6.3, s: random.range(a, b) });

  // young trees between walk and road, and on the far side of the road: unevenly spaced, some gaps
  // where one has died or a driveway cuts through, mixed sizes, each in a stone-edged tree pit
  const young = [[], [], []];
  const pits = [];
  const pitFlowers = [[], [], []];
  for (const p of walkLine(ROAD, 8.5, 3)) {
    for (const [off, i] of [[7.4, 0], [-7.6, 1]]) {
      if (random() < 0.4) continue;   // thinned from 15%: the row used to hide the walk and the river from the road
      const along = random.range(-2.6, 2.6), side = off + random.range(-0.5, 0.5);
      const x = p.x + p.nx * side + p.dx * along, z = p.z + p.nz * side + p.dz * along;
      if (!inside(ZONE, x, z) || underBridge(x, z) || inside(YARD, x, z) || inDjoy(x, z) || distToLine(EDGE, x, z) < 4) continue;
      young[(Math.round(p.s) + i + (random() < 0.25 ? 1 : 0)) % 3].push(spot(x, z, 0.72, 1.3));
      pits.push({ x, y: 0.02, z, ry: Math.atan2(p.dx, p.dz) });
      for (const [cx, cz] of [[0.52, 0.52], [-0.52, -0.5]]) {
        const fx = x + p.nx * cx + p.dx * cz, fz = z + p.nz * cx + p.dz * cz;
        if (random() < 0.7) pitFlowers[Math.floor(random() * 3)].push({ x: fx, y: 0.04, z: fz, ry: random() * 6.3, s: random.range(0.4, 0.7) });
      }
    }
  }
  // the pit: a granite kerb round dark soil, with a cast-iron grille at the foot of the trunk
  const pit = merge([
    box(1.5, 0.14, 0.14, 0x8f8a82, 0, 0.07, 0.68), box(1.5, 0.14, 0.14, 0x8f8a82, 0, 0.07, -0.68), box(0.14, 0.14, 1.22, 0x8f8a82, 0.68, 0.07, 0), box(0.14, 0.14, 1.22, 0x8f8a82, -0.68, 0.07, 0),
    box(1.22, 0.05, 1.22, 0x4a3524, 0, 0.03, 0), box(0.6, 0.02, 0.6, 0x2c3034, 0, 0.065, 0),
    ...[-0.2, 0, 0.2].map((o) => box(0.55, 0.025, 0.03, 0x4a5056, 0, 0.08, o)),
  ]);
  g.add(instances(pit, MAT.stone(), pits, false));
  pitFlowers.forEach((list, i) => {
    const bed = instances(flowerClump(30 + i, [0xff9ac8, 0xffd23a, 0xf4fbff][i]), leafMaterial, list, false);
    bed.userData.noMirror = true;
    g.add(bed);
  });
  young.forEach((list, i) => g.add(plant(youngTree(11 + i), list)));

  // shrubs and flowers in the planting strip
  const bushes = [], flowers = [[], [], []];
  for (const p of walkLine(ROAD, 2.1, 1)) {
    for (const off of [7.4, -7.5]) {
      const x = p.x + p.nx * off + random.range(-0.4, 0.4), z = p.z + p.nz * off + random.range(-0.4, 0.4);
      if (!inside(ZONE, x, z) || inside(YARD, x, z) || inside(MARKET, x, z) || inDjoy(x, z) || distToLine(EDGE, x, z) < 2 || distToLine(WALK, x, z) < 3) continue;
      if (random() < 0.55) bushes.push(spot(x, z, 0.55, 1));
      else flowers[Math.floor(random() * 3)].push(spot(x, z));
    }
  }

  // shade trees and flowering trees across the park
  const big = [[], [], []];
  const taken = [];
  const kindOf = (dominant) => { const r = random(); return r < 0.7 ? dominant : r < 0.85 ? 1 : r < 0.93 ? 2 : 0; };
  // groves: trees gather in clumps of one dominant species, big old ones in the middle and smaller
  // ones at the edge, with clearings of open lawn between them; a few lone specimens stand apart
  const centres = [];
  for (let i = 0; i < 4000 && centres.length < 15; i++) {
    const cx = random.range(62, 336), cz = random.range(-50, 273);
    if (!isOpen(cx, cz, 7) || centres.some((c) => Math.hypot(c[0] - cx, c[1] - cz) < 24)) continue;
    centres.push([cx, cz, random.range(7, 14), Math.floor(random() * 3) === 0 ? (random() < 0.5 ? 1 : 2) : 0]);
  }
  for (const [cx, cz, radius, dominant] of centres) {
    const n = 3 + Math.floor(random() * 5);
    for (let k = 0, tries = 0; k < n && tries < 60; tries++) {
      const a = random() * 6.283, r = radius * Math.pow(random(), 0.75);
      const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      if (!isOpen(x, z, 2.5) || taken.some((t) => Math.hypot(t[0] - x, t[1] - z) < 3.8)) continue;
      taken.push([x, z]);
      k++;
      const big1 = 1.18 - 0.5 * (r / radius), kind = kindOf(dominant);
      big[kind].push(spot(x, z, big1 * 0.92, big1 * 1.1));
      // the understorey: shrubs and flowers round the trunk, grass bunched into the shade
      for (let m = 0; m < 5; m++) {
        const b = random() * 6.283, d = random.range(1.6, 3.8);
        const sx = x + Math.cos(b) * d, sz = z + Math.sin(b) * d;
        if (!isOpen(sx, sz, 0.4)) continue;
        if (m < 2) bushes.push(spot(sx, sz, 0.55, 1.05));
        else if (m > 2) flowers[m % 3].push(spot(sx, sz, 0.7, 1.0));
        else flowers[Math.floor(random() * 3)].push(spot(sx, sz));
      }
    }
  }
  for (let i = 0; i < 3000 && taken.length < 150; i++) {
    const x = random.range(60, 338), z = random.range(-52, 275);
    if (!isOpen(x, z, 2.5) || taken.some((t) => Math.hypot(t[0] - x, t[1] - z) < 10)) continue;
    if (taken.length > 105) break;
    taken.push([x, z]);
    big[kindOf(0)].push(spot(x, z, 0.85, 1.25));
  }
  for (const list of big) for (let i = list.length - 1; i >= 0; i--) if (riverParkPaved(list[i].x, list[i].z, 1) || onRuinWay(list[i].x, list[i].z, 1.6)) list.splice(i, 1);   // the sunflower plaza (after the draws, so the rest stay put)
  g.add(plant(shadeTree(3), big[0]));
  g.add(plant(shadeTree(5, [0x58a522, 0x6cb424]), big[1]));
  g.add(plant(shadeTree(8, [0x3c8c1e, 0x4a9a20], [0xc4261a, 0xe0481a]), big[2])); // flame trees

  const tufts = [];
  for (let i = 0; i < 60000 && tufts.length < 13000; i++) {
    const x = random.range(60, 338), z = random.range(-52, 275);
    if (!isOpen(x, z, -0.6)) continue;
    tufts.push(spot(x, z, 0.6, 1.4));
    if (random() < 0.05) bushes.push(spot(x + 1, z, 0.6, 1.3));
    if (random() < 0.045) flowers[Math.floor(random() * 3)].push(spot(x, z + 1));
  }
  planting.push(keep => {
    const grass = instances(grassTuft(2), grassMaterial, tufts.filter(keep), false);
    grass.userData.noMirror = true;
    g.add(grass, instances(shrub(4), leafMaterial, bushes.filter(keep)));
    [0xffc21f, 0x9a6cf0, 0xf4fbff].forEach((c, i) => {
      const bed = instances(flowerClump(i + 6, c), leafMaterial, flowers[i].filter(keep), false);
      bed.userData.noMirror = true;
      g.add(bed);
    });
  });
  // mangrove thicket on the wild bank north of the bridge
  const wild = [[], []];
  for (const p of walkLine([[262, -125], [216, -52], [188, -4], [168, 34]], 2.6)) {
    for (let k = 0; k < 3; k++) {
      const off = k * 3 - 2.5 + random.range(-1.5, 1.5);
      wild[(k + Math.round(p.s)) % 2].push({ ...spot(p.x + p.nx * off, p.z + p.nz * off, 0.7, 1.35), y: -0.6 });
    }
  }
  wild.forEach((list, i) => g.add(plant(mangrove(21 + i), list)));
  return g;
}

// ---- riverside BBQ restaurant with two round tent roofs ----
function restaurant(random, smoke, seats) {
  const g = new THREE.Group();
  // OM Nướng Ba Son and the Sunday Game canopy next to it (omnuong.js)
  g.add(omNuong(TENTS, smoke, seats));

  return g;
}

// ---- the broken-down plot beside the north road ----
function ruins(random) {
  // the old loose blocks are gone (ruinGarden.js stands here now); their draws are kept so everything placed after them stays where it was
  const box = () => null, rod = () => null;
  const parts = [];
  const { x0, x1, z0, z1 } = RUIN;
  const brick = [0xa85a3e, 0x96503a, 0xb9704c, 0xc9bda8];
  for (let x = x0; x < x1; x += 1.6) {
    for (const z of [z0 + 1, z1 - 1]) {
      const h = random.range(0.2, 2.6) * (random() < 0.25 ? 0 : 1);
      if (h) parts.push(box(1.6, h, 0.35, random.pick(brick), x + 0.8, h / 2, z));
    }
  }
  for (let z = z0 + 1; z < z1 - 1; z += 1.6) {
    for (const x of [x0 + 0.2, x1 - 0.2, (x0 + x1) / 2]) {
      const h = random.range(0.2, 2.2) * (random() < 0.4 ? 0 : 1);
      if (h) parts.push(box(0.35, h, 1.6, random.pick(brick), x, h / 2, z + 0.8));
    }
  }
  for (let i = 0; i < 420; i++) {
    parts.push(box(random.range(0.2, 0.9), random.range(0.1, 0.35), random.range(0.2, 0.6), random.pick([...brick, 0x8f8a80, 0x6e5e4c]),
      random.range(x0, x1), 0.2 + random() * 0.2, random.range(z0, z1), random() * 6, random.range(-0.3, 0.3)));
  }
  for (let i = 0; i < 14; i++) {
    const a = v3(random.range(x0, x1), 0.3, random.range(z0, z1));
    parts.push(rod(a, v3(a.x + random.range(-2, 2), 0.5 + random(), a.z + random.range(-2, 2)), 0.05, 0.05, 0x77604a, 4));
  }
  return ruinGarden();
}

// ---- food stalls, bánh mì cart, umbrellas, parked bikes ----
const mixHex = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();
function market(random, smoke, seats) {
  const g = new THREE.Group();
  // a street-food stall: painted counter with a stainless top, canvas awning with a scalloped valance, a shelf of
  // bowls and bottles behind, a wok on a gas burner, a stock pot, trays of produce, a utensil rail, a chalkboard menu
  const bowl = (x, y, z, r = 0.1) => [cyl(r, r * 0.55, r * 0.9, 0xf3f0e6, x, y + r * 0.45, z, 10), cyl(r * 1.02, r * 1.02, r * 0.1, 0x2d63a8, x, y + r * 0.88, z, 10)];
  const stall = (cloth) => {
    const parts = [
      box(3.5, 0.88, 1.3, cloth, 0, 0.48, 0), box(3.62, 0.05, 1.46, 0xd0d4d6, 0, 0.94, 0.0), box(3.62, 0.08, 0.05, 0xb8bcc0, 0, 0.92, 0.74),
      box(3.5, 0.05, 1.3, 0x4a4540, 0, 0.06, 0),
    ];
for (const y of [0.09, 0.87]) parts.push(box(3.5, 0.03, 0.03, 0xc9ccd0, 0, y, 0.665));
    for (const x of [-1.735, 1.735]) parts.push(box(0.03, 0.78, 0.03, 0xc9ccd0, x, 0.48, 0.665));
    for (const x of [-1.2, 0, 1.2]) parts.push(...bambooLamp(x, 2.3, 0.72, 2.72));   // woven lamps over the counter
    for (const x of [-1.3, 1.3]) parts.push(rod(v3(x, 2.68, 1.62), v3(x, 3.22, 1.6), 0.018, 0.018, 0x9da3a8, 6));   // struts of the sign
    for (const x of [-1.85, 1.85]) for (const z of [-0.75, 0.8]) parts.push(cyl(0.04, 0.04, 2.7, 0x9da3a8, x, 1.35, z, 8));
    parts.push(rod(v3(-1.85, 2.72, 0.8), v3(1.85, 2.72, 0.8), 0.03, 0.03, 0x9da3a8, 6), rod(v3(-1.85, 2.72, -0.75), v3(1.85, 2.72, -0.75), 0.03, 0.03, 0x9da3a8, 6));
    // canvas roof, striped, with a scalloped valance and a rolled hem
    for (let i = 0; i < 8; i++) {
      const c = i % 2 ? 0xf6f0e2 : cloth, x = -1.82 + i * 0.52;
      parts.push(box(0.52, 0.04, 1.8, c, x, 3.02, 0.75, 0, 0.3), box(0.52, 0.04, 1.8, c, x, 3.02, -0.75, 0, -0.3));
      parts.push(box(0.5, 0.26, 0.03, c, x, 2.56, 1.64), cyl(0.25, 0.25, 0.03, c, x, 2.43, 1.64, 12, Math.PI / 2));
    }
    parts.push(cyl(0.035, 0.035, 3.8, 0xe8e2d2, 0, 3.17, 0, 6, 0, Math.PI / 2));
    // shelf behind with bowls, bottles and jars
    parts.push(box(3.3, 0.05, 0.34, 0x7a5a38, 0, 1.55, -0.55), box(3.3, 0.05, 0.34, 0x7a5a38, 0, 2.0, -0.55));
    for (let i = 0; i < 9; i++) parts.push(...bowl(-1.5 + i * 0.37, 1.58, -0.55, 0.09 + (i % 3) * 0.01), cyl(0.045, 0.05, 0.28, [0x8a3a1a, 0x2f7a3a, 0xc9a13a, 0x7a2a22][i % 4], -1.5 + i * 0.37, 2.17, -0.55, 8), cyl(0.02, 0.02, 0.05, 0xf4f4f0, -1.5 + i * 0.37, 2.34, -0.55, 6));
    // wok on a ring burner, a stock pot, a gas bottle
    parts.push(cyl(0.2, 0.24, 0.16, 0x2b2d30, -1.15, 1.05, -0.1, 12), ball(0.27, 0x1d1f21, -1.15, 1.2, -0.1, 2, 1, 0.45, 1), cyl(0.3, 0.3, 0.4, 0xc8ccd0, 0.95, 1.18, -0.15, 14), cyl(0.31, 0.31, 0.05, 0xb4b8bc, 0.95, 1.4, -0.15, 14), ball(0.04, 0xb4b8bc, 0.95, 1.46, -0.15, 1), cyl(0.17, 0.17, 0.6, 0x7e8a84, 1.45, 0.32, -0.45, 10));
    // what goes with the food, heaped on woven trays: herbs, chillies, limes, shallots
    for (let k = 0; k < 272; k++) random();   // (the crates that stood here drew this many: keeps the rest of the seeded market as it was)
    const R = rng(cloth & 1023);
    [-0.5, 0.14, 0.78, -1.32].forEach((x, i) => {
      parts.push(cyl(0.27, 0.21, 0.055, 0xb98343, x, 0.995, 0.3, 22), paint(new THREE.TorusGeometry(0.27, 0.014, 6, 26).rotateX(Math.PI / 2).translate(x, 1.022, 0.3), 0x8f5f2a), cyl(0.25, 0.25, 0.012, 0xd9b06c, x, 1.02, 0.3, 22));
      const spot = (n, k, top) => { const d = Math.sqrt((k + 0.5) / n), a = k * 2.4; return [x + Math.cos(a) * d * 0.2, 1.03 + (1 - d * d) * top, 0.3 + Math.sin(a) * d * 0.2]; };
      if (i === 0) for (let k = 0; k < 34; k++) { const [a, b, c] = spot(34, k, 0.13), w = R() * 6.3, l = 0.07 + R() * 0.03; parts.push(rod(v3(a, b, c), v3(a + Math.cos(w) * l, b + 0.03 + R() * 0.03, c + Math.sin(w) * l), 0.026, 0.002, R.pick([0x3f8f2a, 0x5aa832, 0x2f7a26, 0x7cc23f]), 4)); }
      else if (i === 1) for (let k = 0; k < 26; k++) { const [a, b, c] = spot(26, k, 0.09), w = R() * 6.3, dx = Math.cos(w) * 0.055, dz = Math.sin(w) * 0.055; parts.push(rod(v3(a - dx, b + 0.012, c - dz), v3(a + dx, b + 0.004, c + dz), 0.014, 0.002, k % 6 ? 0xd3261c : 0x4a9a2c, 6), rod(v3(a - dx, b + 0.012, c - dz), v3(a - dx * 1.45, b + 0.022, c - dz * 1.45), 0.005, 0.003, 0x3f7d2a, 4)); }
      else if (i === 2) { for (let k = 0; k < 17; k++) { const [a, b, c] = spot(17, k, 0.1); parts.push(ball(0.044, R.pick([0x6fa82e, 0x86ba3a, 0x5d9626]), a, b + 0.034, c, 2, 1.12, 0.96, 1)); } for (const [u, v] of [[0.17, 0.12], [-0.13, 0.17]]) parts.push(cyl(0.044, 0.03, 0.03, 0x6fa82e, x + u, 1.045, 0.3 + v, 14), cyl(0.038, 0.038, 0.004, 0xe3efae, x + u, 1.062, 0.3 + v, 14)); }
      else for (let k = 0; k < 20; k++) { const [a, b, c] = spot(20, k, 0.1), w = R() * 6.3; parts.push(ball(0.038, R.pick([0xb0527a, 0x9a4068, 0xc77898]), a, b + 0.03, c, 2, 1, 0.95, 1), rod(v3(a, b + 0.04, c), v3(a + Math.cos(w) * 0.05, b + 0.066, c + Math.sin(w) * 0.05), 0.016, 0.002, 0xd9b79a, 5)); }
    });
    // cooked food: noodles in the wok, broth in the pot, covered steel pans, roast ducks hanging at the end
    parts.push(ball(0.2, 0xe2b24e, -1.15, 1.2, -0.1, 1, 1, 0.3, 1), cyl(0.27, 0.27, 0.02, 0xc98a2e, 0.95, 1.37, -0.15, 14));
    for (const x of [-0.05, 0.4]) parts.push(box(0.42, 0.1, 0.3, 0xc8ccd0, x, 1.02, -0.3), ball(0.19, 0xd4d8dc, x, 1.07, -0.3, 1, 1, 0.45, 0.75));
    for (let i = 0; i < 3; i++) parts.push(rod(v3(1.55, 2.7, 0.05 + i * 0.14), v3(1.55, 2.5, 0.05 + i * 0.14), 0.008, 0.008, 0x9da3a8, 3), ball(0.1, i % 2 ? 0x7a2f10 : 0x8a3a12, 1.55, 2.32, 0.05 + i * 0.14, 1, 0.8, 1.7, 0.9), ball(0.055, 0xc98a52, 1.55, 2.4, 0.05 + i * 0.14, 1, 1, 1, 1));
    // utensil rail with hanging ladles, tongs and a cleaver
    parts.push(rod(v3(-1.4, 2.35, -0.7), v3(1.4, 2.35, -0.7), 0.012, 0.012, 0x9da3a8, 5));
    for (let i = 0; i < 7; i++) parts.push(rod(v3(-1.2 + i * 0.4, 2.35, -0.7), v3(-1.2 + i * 0.4, 1.95, -0.7), 0.01, 0.01, 0xb8bcc0, 4), ball(0.06, 0xb8bcc0, -1.2 + i * 0.4, 1.92, -0.7, 1, 1, 1, 0.5));
    return merge(parts);
  };
  const colors = [0xd6382c, 0x2e6fb7, 0xe7a52a, 0x2f8a5a];
  const stallSpots = [], stallPaint = lamplit(1.0, 2.5, 0.55);
  colors.forEach((c, i) => {
    const spots = [0, 1].map((row) => ({ x: 140.5 + i * 7.5, z: row ? 236 : 221.6, ry: row ? Math.PI : 0 }));
    stallSpots.push(...spots);
    for (const sg of spots) { const w = (lx, lz) => [sg.x + Math.cos(sg.ry) * lx + Math.sin(sg.ry) * lz, sg.z - Math.sin(sg.ry) * lx + Math.cos(sg.ry) * lz]; smoke.push(v3(...[w(-1.15, -0.1)[0], 1.5, w(-1.15, -0.1)[1]]), v3(w(0.95, -0.15)[0], 1.7, w(0.95, -0.15)[1])); seats.push({ x: w((i % 2) * 0.15, -0.18)[0], z: w((i % 2) * 0.15, -0.18)[1], ry: sg.ry, pose: 'cook' }); }
    g.add(instances(stall(c), stallPaint, spots));
  });
  // chalkboard menus hung on the front of every stall, and low plastic stools with a table
  const menu = canvasTexture(256, 192, (c, W, H) => {
    c.fillStyle = '#1f3a2c'; c.fillRect(0, 0, W, H);
    c.strokeStyle = '#8a5a36'; c.lineWidth = 10; c.strokeRect(5, 5, W - 10, H - 10);
    c.fillStyle = '#f4f0e0'; c.textAlign = 'left';
    c.font = 'bold 26px system-ui'; c.fillText('THỰC ĐƠN', 62, 42);
    c.font = '22px system-ui';
    [['Phở bò', '45K'], ['Bún chả', '40K'], ['Cơm tấm', '38K'], ['Bánh xèo', '35K'], ['Gỏi cuốn', '30K']].forEach(([n, p], i) => { c.fillText(n, 24, 78 + i * 25); c.textAlign = 'right'; c.fillText(p, W - 24, 78 + i * 25); c.textAlign = 'left'; });
  }, { repeat: false });
  const menuMat = new THREE.MeshStandardMaterial({ map: menu, roughness: 0.9 });
  const boards = [], bulbs = [];
  stallSpots.forEach((sg, n) => {
    const put = (geo) => geo.applyMatrix4(new THREE.Matrix4().makeRotationY(sg.ry).setPosition(sg.x, 0, sg.z));
    // its name over the awning on both sides, the painted front, and three bulbs in the woven lamps
    boards.push(put(board('sign' + n, 3.1, 0.454, 0, 3.0, 1.66)), put(board('sign' + n, 3.1, 0.454, 0, 3.0, 1.6, Math.PI)), put(board('front' + n, 3.42, 0.75, 0, 0.48, 0.668)), put(board('front' + n, 3.42, 0.75, 0, 0.48, -0.662, Math.PI)));
    for (const x of [-1.2, 0, 1.2]) bulbs.push(put(ball(0.055, 0xffffff, x, 2.27, 0.72, 1)));
    // the menu hangs at one end, clear of the cook's face
    for (const flip of [0, 1]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.54), menuMat), z = flip ? 0.84 : 0.88;
      m.position.set(sg.x + Math.cos(sg.ry) * -1.42 + Math.sin(sg.ry) * z, 1.86, sg.z - Math.sin(sg.ry) * -1.42 + Math.cos(sg.ry) * z);
      m.rotation.y = sg.ry + (flip ? Math.PI : 0);
      g.add(m);
    }
  });
  const stools = marketSet();
  g.add(instances(stools, solid, stallSpots.map((sg) => ({ x: sg.x + Math.sin(sg.ry) * 3.0, z: sg.z + Math.cos(sg.ry) * 3.0, ry: sg.ry }))));

  // bánh mì carts (foodStreet.js): a steel one with castors, a wooden one with cart wheels
  const carts = [{ x: 206, z: 214, ry: 0.3 }, { x: 181, z: 199, ry: -1.4 }], cartPaint = lamplit(1.0, 1.75, 0.75);
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xe6f2f4, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.09, side: THREE.DoubleSide, depthWrite: false });
  carts.forEach((c, i) => {
    const kit = banhMiCart(i), put = (geo) => geo.applyMatrix4(new THREE.Matrix4().makeRotationY(c.ry).setPosition(c.x, 0.03, c.z));
    g.add(mesh(put(kit.solid), cartPaint), mesh(put(kit.glass), glassMat, false));
    boards.push(put(kit.boards)); bulbs.push(put(kit.glow));
  });
  g.add(mesh(merge(boards), boardMaterial(), false), mesh(merge(bulbs), bulbMaterial(3), false));
  // the lamps' light on the paving in front of every counter
  g.add(lightPools([...stallSpots, ...carts].map((s) => ({ x: s.x + Math.sin(s.ry) * 1.7, y: 0.05, z: s.z + Math.cos(s.ry) * 1.7, r: 6.2, hy: 2.3, halo: 0 })), { power: 0.6, color: 0xffc27a }));

  // cafe umbrellas with low stools
  const umbrella = foodTable;   // red or blue plastic tables and stools, as on the food street (riverPark.js)
  [0xd8453a, 0x2f8f83, 0xe8b13c].forEach((c, i) => {
    const spots = Array.from({ length: 5 }, (_, k) => ({ x: 134 + k * 7.5 + i * 2.4, z: 246 + i * 5 - k * 1.2 })).filter((p) => !inPads(p.x, p.z, 2));
    g.add(instances(umbrella(c, i === 1 ? 0x2f6fc0 : 0xd5302a), solid, spots));
  });
  // the bazaar was a few umbrellas on a wide empty paved lot: two more loose rows of umbrellas toward the courts (kept off the pads), and warm festoon lights
  // across the stall aisle (a string every 7.5 m between the two rows, bulbs along a gentle sag) so the market reads as a night bazaar
  [0x2e6fb7, 0xd6382c, 0x2f8a5a].forEach((c, i) => {
    const spots = Array.from({ length: 6 }, (_, k) => ({ x: 150 + k * 8.2 + i * 2.7, z: 252.5 + i * 4.2 + (k % 2) * 1.1 })).filter((p) => !inPads(p.x, p.z, 2) && inside(MARKET, p.x, p.z));
    if (spots.length) g.add(instances(umbrella(c, i === 1 ? 0x2f6fc0 : 0xd5302a), solid, spots));
  });
  {
    const wire = [], bulbs = [];
    for (let i = 0; i < 7; i++) {
      const x = 140.5 + i * 7.5 + 3.75;
      let prev = null;
      for (let k = 0; k <= 10; k++) {
        const t = k / 10, z = 222.4 + (235.2 - 222.4) * t, y = 2.75 - 0.42 * Math.sin(Math.PI * t);
        if (prev) wire.push(rod(v3(x, prev[0], prev[1]), v3(x, y, z), 0.012, 0.012, 0x2b2b2b, 4));
        if (k && k < 10 && k % 2 === 0) bulbs.push(ball(0.07, 0xfff0c8, x, y - 0.07, z, 1));
        prev = [y, z];
      }
    }
    g.add(mesh(merge(wire), solid, false), mesh(merge(bulbs), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xfff0c8, roughness: 0.3 }), 0xffc070, 2.2), false));
  }
  // plastic crates and gas bottles behind the stalls
  const heaps = Array.from({ length: 18 }, () => ({ x: random.range(139, 165), z: random.pick([219.6, 238]) + random.range(-0.6, 0.6), ry: random() * 6 })).filter((p) => !inPads(p.x, p.z, 1));
  [0, 1].forEach((k) => g.add(instances(crateHeap(k), solid, heaps.filter((_, n) => n % 2 === k))));
  return g;
}

// ---- the small fun park on the plaza: carousel, bouncy castle, trees, lights ----
function funfair(random) {
  const g = new THREE.Group();
  const bright = [0xe5483d, 0xf2b630, 0x2f86c9, 0x3aa86b, 0xe86fa0];

  // the carousel, the inflatable castle and the playground are built in playground.js

  // trees in square planters
  const spots = [];
  for (const [x, z] of [[136, 228.8], [151.8, 228.8], [166, 207], [190, 214], [128, 256], [246, 232]]) {
    spots.push({ x, z, ry: random() * 6, s: random.range(0.55, 0.75) });
  }
  g.add(instances(merge([box(2.4, 0.6, 2.4, 0xb9b0a0, 0, 0.3, 0), box(2, 0.1, 2, 0x5a4632, 0, 0.62, 0)]), solid, spots.map((s) => ({ x: s.x, z: s.z }))));
  g.add(plant(shadeTree(71, [0x58a522, 0x6cb424]), spots));

  // bunting and lights across the plaza
  const flags = [], wires = [], bulbs = [], poles = [];
  const runs = [[[136, 213], [163, 213]], [[136, 244], [163, 244]], [[136, 213], [136, 244]], [[163, 213], [163, 244]]];
  for (const [a, b] of runs) {
    for (const p of [a, b]) poles.push(cyl(0.09, 0.12, 4.6, 0x5a5f64, p[0], 2.3, p[1], 6));
    const from = v3(a[0], 4.5, a[1]), to = v3(b[0], 4.5, b[1]);
    const n = Math.round(from.distanceTo(to) / 1.5);
    let last = from;
    for (let i = 1; i <= n; i++) {
      const p = from.clone().lerp(to, i / n);
      p.y -= Math.sin((i / n) * Math.PI) * 1.1;
      wires.push({ a: last, b: p, w: 0.03 });
      const ry = Math.atan2(-(to.z - from.z), to.x - from.x), step = to.clone().sub(from).normalize().multiplyScalar(0.36);
      // cloth pennants, three to a gap, coloured and cream by turns
      for (const k of [-1, 0, 1]) if (i % 2) { const q = p.clone().addScaledVector(step, k); flags.push(drop((i + k + 9) % 2 ? bright[(i + k + 9) % 5] : 0xfff4dc, q.x, q.y - 0.01, q.z, ry)); }
      if (i % 2 === 0) bulbs.push({ x: p.x, y: p.y - 0.14, z: p.z });
      last = p;
    }
  }
  g.add(mesh(merge(poles)), flagMesh(flags), beams(wires, new THREE.MeshStandardMaterial({ color: 0x333333 }), { cast: false }));
  g.add(instances(new THREE.SphereGeometry(0.12, 6, 5), bulbMaterial(2.4), bulbs, false));
  return { group: g, update: () => {} };
}

// ---- picnic mats and people sitting in the park ----
function picnics(random, seats, mats) {
  for (let i = 0; i < 400 && mats.length < 18; i++) {
    const x = random.range(185, 290), z = random.range(-20, 70);
    if (!isOpen(x, z, 2)) continue;
    mats.push({ x, y: 0.105, z, ry: random() * 6, color: random.pick([0xd8453a, 0x2f86c9, 0xf2b630, 0xf2efe6]) });
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + (random() - 0.5) * 0.32;
      seats.push({ x: x + 1.08 * Math.cos(a), y: 0.13, z: z + 1.08 * Math.sin(a), ry: Math.atan2(-Math.cos(a), -Math.sin(a)), pose: 'ground' });
    }
  }
  // Align adjacent squares when their rotated corners could overlap.
  for (let i = 0; i < mats.length; i++) for (const other of mats.slice(0, i)) {
    const dx = mats[i].x - other.x, dz = mats[i].z - other.z;
    if (Math.hypot(dx, dz) < Math.SQRT2 * 3.1) mats[i].ry = other.ry = Math.atan2(dx, dz);
  }
  return instances(new THREE.BoxGeometry(3.1, 0.05, 3.1), new THREE.MeshStandardMaterial({ roughness: 0.9 }), mats, false);
}

// ---- smoke rising from the grills ----
function smokePuffs(sources) {
  // steam off the pots: thin wisps that start small, spread, curl and fade out by 3 m; all moved on the graphics card
  const per = 14, n = sources.length * per, pos = new Float32Array(n * 3), seed = new Float32Array(n * 2);
  sources.forEach((s, i) => { for (let k = 0; k < per; k++) { const q = i * per + k; pos.set([s.x, s.y, s.z], q * 3); seed.set([k / per + i * 0.137, (i * 1.7 + k * 2.4) % 6.283], q * 2); } });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('seed', new THREE.BufferAttribute(seed, 2));
  const uniforms = { uT: { value: 0 }, uH: { value: 800 }, uNight: MOOD.uNight };
  const points = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: `attribute vec2 seed; uniform float uT, uH; varying float vA; varying float vS;
      void main() {
        float life = fract(uT * 0.16 + seed.x), r = life * life;
        vec3 p = position + vec3(life * 0.7 + sin(life * 7.0 + seed.y) * 0.16 * life, life * 2.6, -life * 0.35 + cos(life * 6.0 + seed.y * 1.7) * 0.14 * life);
        vA = smoothstep(0.0, 0.12, life) * (1.0 - life) * (1.0 - life); vS = seed.y;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vA *= smoothstep(0.8, 3.0, -mv.z) * (1.0 - smoothstep(60.0, 90.0, -mv.z));
        gl_Position = projectionMatrix * mv;
        gl_PointSize = min(260.0, (0.22 + life * 1.0) * uH * 0.5 * projectionMatrix[1][1] / max(0.1, -mv.z));
      }`,
    fragmentShader: `uniform float uNight; varying float vA; varying float vS;
      void main() {
        vec2 q = gl_PointCoord * 2.0 - 1.0; float c = cos(vS), s = sin(vS); q = mat2(c, -s, s, c) * q; q.x *= 1.35;
        q += 0.16 * vec2(sin(q.y * 5.0 + vS), cos(q.x * 4.0 + vS * 2.0));
        float a = vA * 0.26 * pow(max(0.0, 1.0 - dot(q, q)), 1.6);
        if (a < 0.003) discard;
        gl_FragColor = vec4(mix(vec3(0.95, 0.96, 0.97), vec3(0.62, 0.52, 0.44), uNight), a * mix(1.0, 0.75, uNight));
      }`,
  }));
  points.frustumCulled = false;
  const size = new THREE.Vector2();
  points.onBeforeRender = (renderer) => { const rt = renderer.getRenderTarget(); uniforms.uH.value = rt ? rt.height : renderer.getDrawingBufferSize(size).y; };
  return { mesh: points, update(t) { uniforms.uT.value = t; } };
}
