import { vf3, vf8, withVF } from './vinfast.js';
import { southbound, cityBound, bridgeBound } from './waterfrontRoutes.js';
// Motorbikes, cars, people, boats, birds and floating water plants.
import * as THREE from 'three';
import { lighterGeometry, v3, rng, box, cyl, ball, rod, merge, mesh, solid, instances, walkLine, inside, distToLine, paint } from './kit.js';
import { Crowd, lookFor, childLook, eye } from './people.js';
import { uploadActive } from './instanceUpdates.js';
import { soft } from './shape3d.js';
import { sedan, suv, taxi, bus, truck, motorbikeWheelPair } from './vehicles.js';
import { foodTruck } from './xeLam.js';
import { mixed } from './streetbikes.js';
import { streetVespa } from './vespa.js';   // the traffic, parked and dog bikes are Vespas now, same shape as the one you ride (6.5k triangles, tinted per bike)
import { doubleDecker, DECK_SEATS, DECK_FLOOR, GUIDE_SPOT } from './tourbus.js';
import { WALK, FOOTWAY, ROAD, TENTS, MARKET, inCrescent, SUNDAY, ZONE, EDGE, DJOY, djoyAt, PIER, pierAt, inPads, inDjoy, CASTLE } from './layout.js';
import { shrub, leafMaterial, shadeTree, plant, flowerClump } from './plants.js';
import { lily } from './marinaRoad.js';
import { grabBike } from './grabbike.js';
import { dog } from './dog.js';
import { djoy, TUNNEL } from './djoy.js';
import { poolGuests } from './residence.js';
import { bachDang, BD_BIKES } from './bachdang.js';
import { bdParkPeople, BDPARK_BIKES } from './bdpark.js';
import { TDT_BIKES } from './tdtrow.js';
import { riverTaxi, flowWake, TAXI_SEATS, CAPTAIN, CABIN_FLOOR } from './waterbus.js';
import { ISLE_KEEPOUT } from './postcard.js';
import { glowAtNight, MOOD } from './paint.js';
import { headlight, taillight } from './cars.js';
import { pier } from './pier.js';
import { parkedBikes } from './parking.js';
import { visitors } from './stage.js';
import { marinaPeople } from './marina.js';
import { forecourtCars, forecourtPeople } from './forecourtLife.js';
import { karaokeGroup } from './karaoke.js';
import { highlands } from './highlands.js';
import { katinat } from './katinat.js';
import { lar } from './lar.js';
import { centralPark } from './centralpark.js';
import { temple } from './temple.js';
import { WATER_Y } from './water.js';
import { YOU } from './you.js';
import { carHorn } from './sound.js';

const random = rng(99);
const UP = v3(0, 1, 0);
const m4 = new THREE.Matrix4(), quat = new THREE.Quaternion(), one = v3(1, 1, 1);

// follow a path of {x,y,z} points by distance
function path(points) {
  const s = [0];
  for (let i = 1; i < points.length; i++) s.push(s[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z));
  const length = s.at(-1);
  return {
    length,
    at(d, side, out = {}) {
      d = ((d % length) + length) % length;
      let lo = 0, hi = s.length - 1;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (s[mid] > d) hi = mid;
        else lo = mid;
      }
      const a = points[lo], b = points[hi], len = s[hi] - s[lo] || 1, k = (d - s[lo]) / len;
      const dx = (b.x - a.x) / len, dz = (b.z - a.z) / len;
      out.x = a.x + (b.x - a.x) * k - dz * side;
      out.y = a.y + (b.y - a.y) * k;
      out.z = a.z + (b.z - a.z) * k + dx * side;
      out.dx = dx; out.dz = dz; out.slope = (b.y - a.y) / len;
      return out;
    },
  };
}

const NEAR = 70; // metres: closer than this a vehicle is drawn in full, farther a lighter copy

// vehicles that drive along a road; their matrices are kept so riders can sit on them.
// Near the camera each is drawn in full; farther away a lighter copy stands in.
// model may be several models (each a list of parts): vehicle i is then kind i % n, each kind with its own near and far batch
function traffic(model, road, list, colors) {
  const kinds = Array.isArray(model[0]) ? model : [model], K = kinds.length;
  model = kinds[0];
  const group = new THREE.Group();
  group.userData.noMirror = true; // too small to show in the river
  // one colour per vehicle, drawn in the same order as before so the rest of the scene stays the same
  const tintedParts = colors ? model.filter((p) => p.tinted).length : 0;
  const tint = list.map(() => null);
  for (let k = 0; k < tintedParts; k++) {
    for (let i = 0; i < list.length; i++) {
      const color = random.pick(colors);
      if (k === 0) tint[i] = new THREE.Color(color);
    }
  }
  if (tintedParts) for (let i = 0; i < list.length; i++) { const p = kinds[i % K].paint; if (p) tint[i] = new THREE.Color(p[(Math.floor(i / K) * 3 + list.length) % p.length]); }
  // All parts of a vehicle use the same slot and lifetime. Share their
  // attributes within each detail level, never between near and far lists.
  function batch(distant, model) {
    let transforms, paintwork;
    const meshes = model.map(({ geo, mat, tinted }) => {
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      im.castShadow = im.receiveShadow = true;
      im.frustumCulled = false;
      transforms ??= im.instanceMatrix;
      im.instanceMatrix = transforms;
      if (tinted && colors) {
        paintwork ??= new THREE.InstancedBufferAttribute(new Float32Array(list.length * 3), 3);
        im.instanceColor = paintwork;
      }
      if (distant) lighterGeometry(geo, model.far ?? 0.2).then((g) => (im.geometry = g));
      group.add(im);
      return im;
    });
    return { meshes, transforms, paintwork, count: 0 };
  }
  const nears = kinds.map((k) => batch(false, k)), fars = kinds.map((k) => batch(true, k)), batches = [...nears, ...fars], far = fars[0];
  model.real?.then((r) => {   // a finer model arrives later (the dogs): it replaces the first part, and what they wear the second
    if (!r) return;
    for (const b of batches) { b.meshes[0].geometry = r.geo; b.meshes[0].material = r.mat; b.meshes[1].geometry = r.gear; b.meshes[1].material = r.gearMat; b.meshes[1].instanceColor = b.paintwork; }
    lighterGeometry(r.gear, 0.25).then((g) => (far.meshes[1].geometry = g));
    lighterGeometry(r.geo, 0.12).then((g) => (far.meshes[0].geometry = g));
  });
  // Vehicle order and paint are fixed. The packed color arrays can change
  // only when a vehicle switches batches. Zero means not yet assigned.
  const membership = tintedParts ? new Uint8Array(list.length) : null;
  const matrices = list.map(() => new THREE.Matrix4());
  // Play reads where each vehicle is and how big it is, so you cannot ride through traffic (player.js)
  const box = new THREE.Box3();
  for (const { geo } of kinds.flat()) { if (!geo.boundingBox) geo.computeBoundingBox(); box.union(geo.boundingBox); }
  group.userData.traffic = { matrices, box, list };
  const at = v3(0, 0, 0), rotation = new THREE.Euler(), sample = {};
  // braking for you (player.js writes YOU): a vehicle with you just ahead in its lane slows to a stop, and the ones
  // behind it queue up; it honks if you stay. v.lag is how far it has fallen behind its timetable. Lists shared by two
  // traffic() calls (a bike and the dog on it) read the same lag in the same frame, so they stay together.
  const px = new Float32Array(list.length), py = new Float32Array(list.length), pz = new Float32Array(list.length);
  const fx = new Float32Array(list.length), fz = new Float32Array(list.length);
  const half = Math.max(0.6, (box.max.x - box.min.x) / 2), nose = Math.max(1, box.max.z);
  let lastT;
  function yieldTo(t, dt) {
    for (let i = 0; i < list.length; i++) {
      const v = list[i];
      if (!v.speed || v.blockT === t) continue;
      v.blockT = t;
      let stop = false, honk = 0;
      if (YOU.on) {
        const dx = YOU.x - px[i], dz = YOU.z - pz[i], along = dx * fx[i] + dz * fz[i];
        // ahead within its nose, 7 m, and the way it could go in this step at full speed (so even a long step cannot jump past)
        if (along > 0 && along < nose + 7 + v.speed * dt && Math.abs(dx * fz[i] - dz * fx[i]) < half + 1.1 && Math.abs(YOU.y - py[i]) < 2.5) { stop = true; honk = Math.hypot(dx, dz); }
      }
      if (!stop) for (let j = 0; j < list.length; j++) {   // a slowed vehicle just ahead in the same lane: queue behind it
        const w = list[j];
        if (j === i || (w.k ?? 1) > 0.9 || w.dir !== v.dir || Math.abs(w.lane - v.lane) > 1.2) continue;
        const dx = px[j] - px[i], dz = pz[j] - pz[i], along = dx * fx[i] + dz * fz[i];
        if (along > 0 && along < nose * 2 + 4 + v.speed * dt && Math.abs(dx * fz[i] - dz * fx[i]) < 1.5) { stop = true; break; }
      }
      v.k ??= 1;
      v.k += ((stop ? 0 : 1) - v.k) * Math.min(1, dt * (stop ? 4 : 1.2));
      v.lag = (v.lag ?? 0) + (1 - v.k) * v.speed * dt;
      v.waited = honk ? (v.waited ?? 0) + dt : 0;
      if (honk && v.waited > 1.2) { carHorn(honk); v.waited = -2; }
    }
  }
  return {
    group,
    list,
    matrices,
    update(t) {
      model.tick?.(t);
      for (const b of batches) b.count = 0;
      let paintChanged = false;
      // brake before moving, from where each one was last frame (so even a big step at a low frame rate cannot jump past you)
      if (lastT !== undefined && t > lastT) yieldTo(t, t - lastT);   // the real step, however long, so a stopped one stays exactly put
      lastT = t;
      for (let i = 0; i < list.length; i++) {
        const v = list[i];
        if (v.lagT !== t) { v.lagT = t; v.lagUsed = v.lag ?? 0; }
        const s = v.start + (t * v.speed - v.lagUsed) * v.dir, h = road.halted;
        let lane = v.lane, turn = 0;
        if (h && v.speed && v.dir === 1) {   // swing out round the bus standing at the kerb, and back in after it
          const L = road.length, d = (((s - h.start + L / 2) % L) + L) % L - L / 2, out = Math.max(0, v.lane - (h.lane - 1.6 - Math.min(half, 1.3)));
          const k = Math.min(1, Math.max(0, (24 - Math.abs(d)) / 14));
          lane -= out * k * k * (3 - 2 * k); turn = Math.sign(d) * -out * 6 * k * (1 - k) / 14;
        }
        const p = road.at(s, lane, sample);
        px[i] = p.x; py[i] = p.y; pz[i] = p.z; fx[i] = p.dx * v.dir; fz[i] = p.dz * v.dir;
        quat.setFromEuler(rotation.set(-Math.atan(p.slope * v.dir), Math.atan2(p.dx * v.dir, p.dz * v.dir) + turn, 0, 'YXZ'));
        matrices[i].compose(at.set(p.x, p.y, p.z), quat, one);
        const close = at.distanceTo(eye) < NEAR, target = (close ? nears : fars)[i % K];
        const slot = target.count++;
        matrices[i].toArray(target.transforms.array, slot * 16);
        if (membership) {
          const batchId = close ? 1 : 2;
          if (membership[i] !== batchId) {
            membership[i] = batchId;
            paintChanged = true;
          }
        }
      }
      if (paintChanged) {
        for (const b of batches) b.painted = 0;
        for (let i = 0; i < list.length; i++) {
          const b = (membership[i] === 1 ? nears : fars)[i % K];
          if (b.paintwork) tint[i].toArray(b.paintwork.array, b.painted++ * 3);
        }
      }
      for (const { meshes, transforms, paintwork, count } of batches) {
        for (const m of meshes) { m.count = count; m.visible = count > 0; }   // an empty batch costs no draw call
        if (!count) continue;
        uploadActive(transforms, count);
        if (paintChanged && paintwork) uploadActive(paintwork, count);
      }
    },
  };
}
// right-hand traffic: lane is positive on the right of the path's own direction
// Smooth the complete trip once. Interpolated normals keep outer-lane
// vehicles on a continuous track through bends and onto the pitched deck.
function waterfrontPath(points, ramp = []) {
  const controls = points.map(([x,z]) => v3(x, 0.31, z));
  if (ramp.length) {
    controls.pop(); // the shared landing is already the first ramp point
    for (const c of ramp) controls.push(v3(c.x, c.y + 0.02, c.z));
  }
  const curve = new THREE.CatmullRomCurve3(controls);
  curve.arcLengthDivisions = Math.ceil(curve.getLength() * 2);
  curve.updateArcLengths();
  const length = curve.getLength(), n = Math.ceil(length * 2);
  const samples = curve.getSpacedPoints(n);
  const headings = samples.map((_, i) => samples[Math.min(i + 1,n)].clone()
    .sub(samples[Math.max(0,i - 1)]).normalize());
  return { length, at(d, side, out = {}) {
    const u = ((d % length + length) % length) * n / length;
    const i = Math.min(n - 1, Math.floor(u)), k = u - i;
    const p = samples[i], q = samples[i+1], a = headings[i], b = headings[i+1];
    const dx = a.x + k * (b.x - a.x), dz = a.z + k * (b.z - a.z);
    const z = p.z + k * (q.z - p.z);
    const offset = ramp.length ? side : side * (0.81 + 0.19 * THREE.MathUtils.smoothstep(z, 142, 181));
    out.x = p.x + k * (q.x - p.x) - dz * offset;
    out.z = z + dx * offset;
    out.y = p.y + k * (q.y - p.y);
    out.dx = dx; out.dz = dz; out.slope = a.y + k * (b.y - a.y);
    return out;
  } };
}

// Interleave different vehicle types at equal speed in each lane so cars
// cannot catch a bus or respawn at an intermediate junction.
function waterfrontPlan(road, wide, phase) {
  const plan = { bike: [], sedan: [], suv: [], taxi: [], bus: [] };
  const kinds = ['sedan', 'suv', 'taxi', 'sedan', 'bus', 'suv', 'sedan'];
  function lane(offset, spacing, shift, bikes) {
    const n = Math.floor(road.length / spacing);
    for (let i = 0; i < n; i++) {
      const kind = bikes ? 'bike' : kinds[(i + phase) % kinds.length];
      plan[kind].push({ dir: 1, lane: offset, start: (i + shift) * road.length / n, speed: 7.2 });
    }
  }
  // spacing in metres; doubled on 2026-12-19 (the user asked for less traffic on the District 1 side): half the vehicles as before
  lane(-3.04, 56, 0.14 + phase * 0.12, true);
  lane(3.04, 54, 0.55 + phase * 0.1, true);
  if (wide) {
    lane(-1.22, 84, 0.16, false);
    lane(1.22, 84, 0.65, false);
  } else lane(0, 64, 0.37, false);
  return plan;
}
function lanes(road, count, offsets, speed) {
  return Array.from({ length: count }, (_, i) => {
    const dir = i % 2 ? 1 : -1;
    return { dir, lane: dir * (offsets[(i >> 1) % offsets.length] + random.range(-0.4, 0.4)), start: ((i + random.range(0, 0.5)) / count) * road.length, speed };
  });
}

// Nobody drives through anybody: vehicles sharing a lane keep one speed, and at the start each is moved along until it is clear of the ones
// placed before it. groups: [list, length, width]. The start slides 1.5 m at a time, back and forth.
function keepApart(road, groups) {
  const placed = [], L = road.length;
  for (const [list, long, wide] of groups) for (const v of list) {
    if (!v.speed) continue;
    const clear = (s) => placed.every((w) => {
      if (w.v.dir !== v.dir || Math.abs(w.v.lane - v.lane) > (w.wide + wide) / 2 + 0.15) return true;
      const d = Math.abs(((s - w.v.start) % L + L) % L);
      return Math.min(d, L - d) > (w.long + long) / 2 + 1.2;
    });
    const s0 = v.start;
    for (let k = 1; k < 240 && !clear(v.start); k++) v.start = s0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 1.5;
    placed.push({ v, long, wide });
  }
}
// the bridge: 11 places in each lane, the fast lane for cars and taxis, the slow one for buses and lorries too (one place is the tour bus's)
const DECK_PLAN = [['sedan', 'taxi', 'suv', 'sedan', 'taxi', 'sedan', 'suv', 'sedan', 'taxi', 'suv', 'taxi'], ['tour', 'sedan', 'truck', 'suv', 'bus', 'sedan', 'suv', 'truck', 'sedan', 'bus', 'suv']];
function deckLane(road, list, kind) {
  let n = 0;
  for (const dir of [1, -1]) DECK_PLAN.forEach((row, slow) => row.forEach((what, k) => {
    if (what !== kind) return;
    const v = list[n++], sway = ((k * 7 + n * 3) % 5 - 2) * 0.012;
    Object.assign(v, { dir, lane: dir * (slow ? 5.8 : 2.55), speed: slow ? 7.5 : 10.5, start: ((dir > 0 ? 0.3 : 0.55) + k / 11 + sway + (slow ? 0 : 0.045)) * road.length });
  }));
  return list;
}

// a child holding on behind, sitting a little closer to the driver than a grown-up would
function childBehind(crowd, bike, i, helmet) {
  const matrix = new THREE.Matrix4(), forward = new THREE.Matrix4().makeTranslation(0, 0.03, 0.12);
  const look = childLook(i, { pose: 'pillion', hat: 'helmet', helmet, scale: 0.86 });
  // shrinking would lower the seat too, so lift the child back up onto it
  forward.makeTranslation(0, 0.91 * (1 - look.scale), 0.12 - 0.58 * (1 - look.scale));
  crowd.add(look, () => ({ matrix: matrix.multiplyMatrices(bike, forward), phase: 0 }));
}

// a place in the market where someone can stand: clear of the stalls, the big parasol, D-Joy and the castle
const marketRng = rng(4711);
function marketSpot(x, z) {
  for (let i = 0; i < 40 && !(inside(MARKET, x, z) && Math.hypot(x - 213.1, z - 239.6) > 8 && !inPads(x, z, 1.6) && !inDjoy(x, z) && Math.hypot(x - CASTLE.x, z - CASTLE.z) > CASTLE.r + 1.5 && !TENTS.some((t) => Math.hypot(x - t.x, z - t.z) < t.r + 0.8)); i++) { x = marketRng.range(146, 222); z = marketRng.range(209, 258); }
  return [x, z];
}

// children are never on their own: each walks or stands beside a grown-up
function children(crowd) {
  let n = 0;
  const move = (look, place) => {
    const matrix = new THREE.Matrix4(), turn = new THREE.Quaternion(), at = v3(0, 0, 0);
    crowd.add(look, (t) => {
      const p = place(t);
      matrix.compose(at.set(p.x, p.y ?? 0.08, p.z), turn.setFromAxisAngle(UP, p.ry), one);
      return { matrix, phase: p.phase ?? 0 };
    });
  };
  // walking along the river, each beside a grown-up
  const walkPath = path(walkLine(FOOTWAY, 3).map((p) => ({ x: p.x, y: 0.08, z: p.z })));
  for (let i = 0; i < 9; i++) {
    const start = random() * walkPath.length, speed = random.range(0.7, 1.0) * (i % 2 ? 1 : -1), side = random.range(-1.2, 1.2);
    const along = (off) => (t) => {
      const p = walkPath.at(start + t * speed, side + off);
      return { x: p.x, z: p.z, ry: Math.atan2(p.dx * Math.sign(speed), p.dz * Math.sign(speed)), phase: t * Math.abs(speed) * (off ? 6 : 4.6) + i };
    };
    move(lookFor(8700 + i, { pose: 'walk' }), along(0));
    move(childLook(n++, { pose: 'walk' }), along(0.55));
  }
  // and a few shopping in the market, next to a parent
  for (let i = 0; i < 7; i++) {
    const [x, z] = marketSpot(random.range(146, 222), random.range(209, 256)), ry = random() * 6.3;
    move(lookFor(8800 + i, { pose: 'stand' }), () => ({ x, z, ry }));
    move(childLook(n++, { pose: 'stand' }), () => ({ x: x + Math.cos(ry) * 0.55, z: z - Math.sin(ry) * 0.55, ry }));
  }
}

// people riding the motorbikes: helmets, sun jackets, face masks, passengers
function riders(crowd, bikes) {
  bikes.matrices.forEach((matrix, i) => {
    const seat = { matrix, phase: i };
    const place = () => seat;
    const extra = {
      hat: 'helmet', pose: 'ride', skirt: false, shorts: random() < 0.15, backpack: random() < 0.2, bag: false,
      helmet: random.pick([0xf4f2ec, 0xd8352b, 0x2462a8, 0x25262a, 0xf2b630, 0xf08ea8, 0x2f8f6a]),
      mask: random() < 0.55 ? random.pick([0x9fc4e0, 0xf4f2ec, 0x333940, 0xe8a8b8]) : null,
      style: random.pick(['jacket', 'hoodie', 'shirt']), longSleeve: true,
      visor: ['clear', null, 'up', 'clear', null, 'clear', 'up'][i % 7],
    };
    const delivery = random() < 0.1;
    if (delivery) Object.assign(extra, { foodBox: random.pick([0x1f9e5a, 0xf28a14]), backpack: false });
    crowd.add(lookFor(1000 + i, extra), place);
    // behind: a child on the way to school, or a grown-up
    if (!delivery && i % 6 === 1) childBehind(crowd, matrix, i, extra.helmet);
    else if (!delivery && random() < 0.2) crowd.add(lookFor(2000 + i, { ...extra, pose: 'pillion', backpack: false }), place);
  });
}

// Grab motorbike taxis: green jacket and helmet, often with a passenger
function grabRiders(crowd, bikes) {
  bikes.matrices.forEach((matrix, i) => {
    const place = () => ({ matrix, phase: i });
    const both = { hat: 'helmet', helmet: 0x0fa84a, backpack: false, scale: 1 };
    const waiting = bikes.list[i].speed === 0;
    const carrying = waiting || i % 3 !== 2;
    crowd.add(lookFor(7000 + i, { ...both, model: 'grab1', grab: 'driver', pose: waiting || i % 5 === 1 ? 'call' : 'ride' }), place);
    if (carrying) crowd.add(lookFor(7100 + i, { ...both, model: 'grab2', grab: 'passenger', pose: waiting || i % 2 ? 'ridecross' : 'pillion' }), place);
  });
}

// women popping out in their printed home sets, the dog riding behind
function pyjamaRiders(crowd, bikes) {
  const helmets = [0xf59ab5, 0xf6f2ea, 0xf4c34a, 0x8fd3c8, 0xc3a6e8];
  bikes.matrices.forEach((matrix, i) => {
    const look = { model: `pj${(i % 3) + 1}`, pose: 'ride', hat: 'helmet', open: true, helmet: helmets[i % helmets.length], visor: ['up', 'clear', null][i % 3], backpack: false, scale: 0.97 };
    crowd.add(lookFor(8000 + i, look), () => ({ matrix, phase: i }));
  });
}

// morning aerobics on the open bricks: a leader, a loudspeaker and the neighbours following along
export const AEROBICS = { x: 158, z: 187 };
function aerobics(crowd) {
  // neighbours, not a team: their own tops, some with a cap or a sun peak
  const TOPS = [0xff3d86, 0xff6a3d, 0x9a4dff, 0x62d13a, 0x2f8cff, 0xffa81f, 0xf2f2f6, 0xe8283c, 0x12c9b8];
  let n = 0;
  const add = (x, z, ry, model, scale) => {
    const k = n++, leader = model === 'aero3';
    const ry0 = ry + (leader ? 0 : Math.sin(k * 7.3) * 0.13), matrix = new THREE.Matrix4().makeRotationY(ry0).setPosition(x, 0.08, z);
    const late = leader ? 0 : Math.sin(k * 3.1) * 0.16; // not quite in step
    const extra = leader ? { hat: 'visor', helmet: 0xffffff } : {
      shirt: TOPS[(k * 4) % TOPS.length],
      hat: k % 4 === 1 ? 'cap' : k % 4 === 3 ? 'visor' : null,
      helmet: TOPS[(k * 7 + 3) % TOPS.length],
    };
    crowd.add(lookFor(8500, { model, pose: 'aero', backpack: false, mask: !leader && k % 6 === 2 ? 0x9fd0ea : null, shades: !leader && k % 7 === 4, scale, ...extra }), (t) => {
      // the class moves its arms and shifts its weight but never jumps: only poses of the class model whose lowest foot point is within 11 cm
      // of the floor (frames 12, 13, 17, 18, 19, 23: arms swing, one heel lifts a little); the knee-lift frames 14-16 and 20-22 (up to 38 cm) and
      // the jumping-jack frames 0-11 (legs spread 0.6 m, arms overhead) are left out. Each person is a little out of step.
      const SEQ = [12, 13, 17, 18, 19, 23], beat = t * 1.3 + (leader ? 0 : k * 0.37) + late * 3, ph = ((SEQ[((Math.floor(beat) % 6) + 6) % 6] + 0.5) / 24) * Math.PI * 2;
      return { matrix, phase: ph };
    });
  };
  add(AEROBICS.x, AEROBICS.z - 5.2, 0, 'aero3', 1.02); // facing her class
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 5; i++) {
      add(AEROBICS.x + (i - 2) * 1.9 + (row % 2) * 0.8 - 0.4 + random.range(-0.15, 0.15), AEROBICS.z - 2.2 + row * 1.8 + random.range(-0.15, 0.15), Math.PI, (row + i * 3) % 4 === 1 ? 'aero2' : 'aero1', random.range(0.9, 1.03));
    }
  }
}

// four planters with a shade tree each frame the class on the open bricks (a plaza with no tree or seat is a bare floor: Glass House
// recipe), 6 to 12 m from the rows so nobody exercises under a crown; low stone kerb, soil, shrubs and one bench between each pair
function classPlanters() {
  const g = new THREE.Group(), parts = [], trees = [], bushes = [], pink = [], white = [], blades = [], r = rng(407);
  for (const [dx, dz, i] of [[-13, -4, 0], [14, -3, 1], [-12, 11, 2], [13, 12, 3]]) {
    const x = AEROBICS.x + dx, z = AEROBICS.z + dz;
    parts.push(soft(3.4, 0.55, 3.4, 0.12, 0xcdc6b4, x, 0.36, z), box(3.0, 0.04, 3.0, 0x4a3a28, x, 0.64, z));
    trees.push({ x, z, ry: i * 1.7, s: 0.8 + (i % 2) * 0.12 });
    // planted full, no bare soil: a band of one flower colour round the rim, strap leaves behind it, low bushes at the foot of the trunk
    for (let a = -1.32; a <= 1.33; a += 0.24) for (const [u, v] of [[a, -1.32], [a, 1.32], [-1.32, a], [1.32, a]]) (i % 2 ? white : pink).push({ x: x + u + r.range(-0.05, 0.05), y: 0.62, z: z + v + r.range(-0.05, 0.05), ry: r() * 6.3, s: r.range(0.52, 0.7) });
    for (let a = -1; a <= 1.01; a += 0.29) for (const [u, v] of [[a, -0.98], [a, 0.98], [-0.98, a], [0.98, a]]) blades.push({ x: x + u + r.range(-0.08, 0.08), y: 0.62, z: z + v + r.range(-0.08, 0.08), ry: r() * 6.3, s: r.range(0.75, 1.05) });
    for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2 + i, d = 0.66 + (k % 2) * 0.1; bushes.push({ x: x + Math.cos(a) * d, z: z + Math.sin(a) * d, y: 0.6, s: r.range(0.45, 0.62), ry: k * 2 }); }
  }
  for (const [dx, dz, ry] of [[-13, 3.5, Math.PI / 2], [14, 4.5, -Math.PI / 2]]) {
    const x = AEROBICS.x + dx, z = AEROBICS.z + dz;
    parts.push(box(0.5, 0.06, 1.9, 0x8a5a34, x, 0.46, z), box(0.5, 0.42, 0.08, 0x3a3d42, x, 0.22, z - 0.75), box(0.5, 0.42, 0.08, 0x3a3d42, x, 0.22, z + 0.75));
  }
  g.add(mesh(merge(parts)), plant(shadeTree(61, [0x4a9a20, 0x62ad24]), trees), instances(shrub(62, [0x3d7a2c, 0x5a9a3a]), leafMaterial, bushes, false), instances(flowerClump(63, 0xf0709a), leafMaterial, pink, false), instances(flowerClump(64, 0xfff4e6), leafMaterial, white, false), instances(lily(65), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }), blades, false));
  return g;
}

function loudspeaker() {
  const parts = [box(0.5, 0.85, 0.42, 0x1d1f24, 0, 0.45, 0), box(0.42, 0.1, 0.02, 0xd8352b, 0, 0.82, 0.215), box(0.06, 0.35, 0.06, 0x555a60, 0, 1.0, -0.1)];
  for (const [y, r] of [[0.58, 0.15], [0.24, 0.1]]) parts.push(cyl(r, r, 0.03, 0x4a4e55, 0, y, 0.22, 24, Math.PI / 2), cyl(r * 0.45, r * 0.45, 0.045, 0x111216, 0, y, 0.22, 18, Math.PI / 2));
  // the class's things set down beside it: bags and water bottles
  for (const [x, z, c] of [[1.1, 0.5, 0xb8323a], [1.7, 0.2, 0x2a5fa8], [2.3, 0.7, 0x3a3d44], [1.5, 1.0, 0xe0b34a]]) {
    parts.push(soft(0.42, 0.22, 0.24, 0.08, c, x, 0.12, z), paint(new THREE.TorusGeometry(0.09, 0.012, 6, 16, Math.PI).translate(x, 0.22, z), 0x222428));
    parts.push(cyl(0.035, 0.035, 0.2, 0x9fd4f0, x + 0.3, 0.1, z + 0.15, 10), cyl(0.018, 0.018, 0.035, 0x1f6fb0, x + 0.3, 0.218, z + 0.15, 8));
  }
  const m = mesh(merge(parts));
  m.position.set(AEROBICS.x + 2.1, 0.08, AEROBICS.z - 5.4);
  return m;
}

function taxiPeople(crowd, taxis) {
  let seed = 9300;
  for (const boat of taxis) {
    for (const [x, z, ry] of [...TAXI_SEATS.filter(() => random() < 0.6), CAPTAIN]) {
      const seat = new THREE.Matrix4().makeRotationY(ry).setPosition(x, CABIN_FLOOR, z), matrix = new THREE.Matrix4();
      const captain = x === CAPTAIN[0] && z === CAPTAIN[1];
      crowd.add(lookFor(seed++, { pose: 'sit', hat: null, backpack: false, scale: 0.98, ...(captain ? { model: 'm02' } : {}) }), () => ({ matrix: matrix.multiplyMatrices(boat.matrix, seat), phase: 0 }));
    }
  }
}

// a boatman standing at the bow of each sampan (one of our people models, in a conical hat), and a passenger sitting under the canopy on the first
function sampanPeople(crowd, boats) {
  let seed = 9700;
  boats.forEach((boat, k) => {
    const place = (x, y, z, ry, look) => {
      const local = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z), out = new THREE.Matrix4();
      crowd.add(lookFor(seed++, look), () => ({ matrix: out.multiplyMatrices(boat.matrix, local), phase: 0 }));
    };
    place(0.2, 0.45, 2.3, 0, { model: ['md2', 'md4'][k % 2], pose: 'stand', hat: 'nonla', backpack: false, shoulderBag: undefined, mask: undefined, shades: false, scale: 0.97 });
    if (k === 0) place(0, 0.33, 0.55, 0, { model: 'md5', pose: 'sit', hat: null, backpack: false, scale: 0.97 });
  });
}

function deckRiders(crowd, buses) {
  let seed = 5000;
  for (const bus of buses) {
    for (const body of bus.matrices) {
      const stand = new THREE.Matrix4().makeTranslation(GUIDE_SPOT[0], DECK_FLOOR, GUIDE_SPOT[1]);
      const up = new THREE.Matrix4();
      crowd.add(lookFor(seed++, { model: 'guide', pose: 'wave', hat: null, backpack: false, scale: 1 }), () => ({ matrix: up.multiplyMatrices(body, stand), phase: 0 }));
      for (const [x, z] of DECK_SEATS) {
        if (random() < 0.4) continue;
        const seat = new THREE.Matrix4().makeTranslation(x, DECK_FLOOR - 0.08, z);
        const matrix = new THREE.Matrix4();
        const look = lookFor(seed++, { pose: 'sit', backpack: false, hat: random() < 0.3 ? 'nonla' : null });
        crowd.add(look, () => ({ matrix: matrix.multiplyMatrices(body, seat), phase: 0 }));
      }
    }
  }
}

// people on foot, standing, sitting at the tables and on the grass
function people(crowd, seats) {
  const walkPath = path(walkLine(FOOTWAY, 3).map((p) => ({ x: p.x, y: 0.08, z: p.z })));
  let seed = 1;
  for (let i = 0; i < 56; i++) {
    const start = random() * walkPath.length, speed = random.range(0.7, 1.35) * (i % 2 ? 1 : -1), side = random.range(-1.8, 1.8);
    const matrix = new THREE.Matrix4(), sample = {}, step = { matrix, phase: 0 };
    crowd.add(lookFor(seed++, { pose: 'walk' }), (t) => {
      const p = walkPath.at(start + t * speed, side, sample);
      matrix.makeRotationY(Math.atan2(p.dx * Math.sign(speed), p.dz * Math.sign(speed))).setPosition(p.x, p.y, p.z);
      step.phase = t * Math.abs(speed) * 4.6 + i;
      return step;
    });
  }
  const put = (x, z, ry, extra = {}, y = 0.08) => {
    const matrix = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
    const place = { matrix, phase: seed * 1.7 };
    crowd.add(lookFor(seed++, { pose: random.pick(['stand', 'stand', 'phone', 'crossed']), ...extra }), () => place);
  };
  let cooks = 0;   // stall keepers wear a leaf hat and everyday clothes (one stood at the phở pot in a black suit and sunglasses)
  for (const s of seats) put(s.x, s.z, s.ry, { pose: s.pose, backpack: false, bag: false, ...(s.pose === 'cook' ? { hat: 'nonla', shades: false, model: ['f05', 'm02', 'f11'][cooks++ % 3] } : {}) }, s.y);
  for (const t of TENTS) {
    for (let i = 0; i < 9; i++) {
      const a = random() * 6.3, r = t.r + random.range(3.8, 6);
      const x = t.x + Math.cos(a) * r, z = t.z + Math.sin(a) * r;
      if (distToLine(ROAD, x, z) > 7 && !inCrescent(x, z, 0.5) && Math.hypot(x - SUNDAY.x, z - SUNDAY.z) > 20) put(x, z, random() * 6.3);
    }
  }
  // chatting pairs in the market
  for (let i = 0; i < 22; i++) {
    const [x, z] = marketSpot(random.range(146, 222), random.range(209, 258)), a = random() * 6.3;
    put(x, z, a);
    put(x + Math.sin(a) * 0.9, z + Math.cos(a) * 0.9, a + Math.PI);
  }
  // around the food truck and the bánh mì carts
  put(140.9, 216.3, 0.75, { pose: 'phone', model: 'm09', hat: null, backpack: false });
  put(142.0, 215.1, -0.25, { pose: 'crossed', model: 'f11', hat: null, backpack: false });
  put(138.45, 209.86, -1.92, { pose: 'stand', model: 'fd3', hat: null, backpack: false });
  put(135.93, 208.73, 1.22, { pose: 'cook', hat: 'nonla', backpack: false, bag: false });
  put(205.72, 213.1, 0.3, { pose: 'cook', hat: 'nonla' });
  put(181.92, 198.84, -1.4, { pose: 'cook', hat: 'nonla', backpack: false, bag: false });   // the vendor behind the teal bánh mì cart (181, 199), facing its customer side
  // customers in front of the bánh mì carts: one ordering, one waiting
  put(206.55, 215.35, 0.3 + Math.PI, { pose: 'stand', hat: null, backpack: false }); put(207.6, 215.9, -2.3, { pose: 'phone', hat: null });
  put(179.55, 199.0, -1.4 + Math.PI, { pose: 'stand', hat: null, backpack: false });
  for (const p of walkLine(EDGE, 9, 4)) { // looking at the river
    const s = inside(ZONE, p.x + p.nx * 2, p.z + p.nz * 2) ? 1 : -1;
    if (random() < 0.55) put(p.x + p.nx * s * 1.4, p.z + p.nz * s * 1.4, Math.atan2(-p.nx * s, -p.nz * s));
  }
}


// ---- boats ----
function hull(length, width, height, color) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, -length / 2);
  shape.lineTo(width / 2, -length / 2);
  shape.lineTo(width / 2, length * 0.28);
  shape.quadraticCurveTo(width * 0.38, length * 0.46, 0, length / 2);
  shape.quadraticCurveTo(-width * 0.38, length * 0.46, -width / 2, length * 0.28);
  const g = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: 8 });
  g.rotateX(Math.PI / 2).translate(0, height, 0);
  g.deleteAttribute('uv');
  const c = new THREE.Color(color), n = g.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
// A Saigon river sampan (ghe): lofted hull with sheer, a painted body with a cream gunwale band and dark boot-top, plank strakes, an inner
// liner and floor, thwarts, a woven-mat canopy on bamboo hoops with slats, painted bow eyes, tyre fenders, a long-tail diesel at the stern
// and a boatman in a conical hat with an oar. Bow is +z. `body` and `mat` give each boat its own colours.
function sampan(body = 0x2f6f86, mat = 0xb89a5a) {
  const HL = 4, B = 1.0, NS = 28, NP = 10;
  const half = (e) => B * Math.pow(1 - Math.pow(e, 2.6), 0.55);
  const sheer = (e) => 0.78 + 0.42 * Math.pow(e, 2.4);
  const keel = (e) => 0.4 * Math.pow(e, 1.8);
  const cream = new THREE.Color(0xeee4cc), boot = new THREE.Color(0x6b2824), paintC = new THREE.Color(body), liner = new THREE.Color(0x9a7650), c = new THREE.Color();
  const loft = (inset, flip, colour) => {
    const pos = [], col = [], idx = [];
    for (let i = 0; i <= NS; i++) {
      const u = -1 + (2 * i) / NS, e = Math.abs(u);
      for (let j = 0; j <= NP; j++) {
        const sx = (2 * j) / NP - 1, f = Math.pow(Math.abs(sx), 1.6);
        pos.push(sx * half(e) * (1 - inset), keel(e) + inset * 0.14 + (sheer(e) - 0.03 * inset - keel(e) - inset * 0.14) * f, u * HL * (1 - inset * 0.25));
        colour(c, f); col.push(c.r, c.g, c.b);
      }
    }
    for (let i = 0; i < NS; i++) for (let j = 0; j < NP; j++) {
      const a = i * (NP + 1) + j, b = a + 1, d = a + NP + 1, e2 = d + 1;
      if (flip) idx.push(a, d, b, b, d, e2); else idx.push(a, b, d, b, e2, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals();
    return g.toNonIndexed();
  };
  const parts = [
    loft(0, false, (k, f) => k.copy(f > 0.9 ? cream : f > 0.16 ? paintC : boot)),
    loft(0.07, true, (k) => k.copy(liner)),
    box(1.5, 0.05, 6.4, 0x7a5a38, 0, 0.42, -0.1),
  ];
  // plank strakes and a gunwale rail along both sides
  for (const f of [0.35, 0.62]) for (const sd of [-1, 1]) {
    const pts = []; for (let i = 0; i <= NS; i++) { const u = -1 + (2 * i) / NS, e = Math.abs(u); pts.push(v3(sd * Math.pow(f, 1 / 1.6) * half(e) * 1.012, keel(e) + (sheer(e) - keel(e)) * f, u * HL)); }
    parts.push(paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 56, 0.016, 5), 0xe8dcc0));
  }
  for (const sd of [-1, 1]) {
    const pts = []; for (let i = 0; i <= NS; i++) { const u = -1 + (2 * i) / NS, e = Math.abs(u); pts.push(v3(sd * half(e), sheer(e) + 0.02, u * HL)); }
    parts.push(paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 56, 0.04, 6), 0x8a6840));
  }
  // thwarts and a bow platform
  for (const z of [-3.0, 0.6, 1.8, 2.8]) parts.push(box(2.0, 0.07, 0.26, 0x8a6840, 0, 0.74, z));
  // canopy: nine bamboo hoops, five slats along it, a woven mat with fine ribs
  const R = 0.9, cy = 0.8, z0 = -2.5, z1 = 0.1;
  for (let k = 0; k < 9; k++) parts.push(paint(new THREE.TorusGeometry(R, 0.03, 5, 18, Math.PI).translate(0, cy, z0 + ((z1 - z0) * k) / 8), 0xa07a3c));
  for (let k = 0; k < 5; k++) { const a2 = (k / 4) * Math.PI; parts.push(paint(new THREE.CylinderGeometry(0.024, 0.024, z1 - z0, 5).rotateX(Math.PI / 2).translate(Math.cos(a2) * R, cy + Math.sin(a2) * R, (z0 + z1) / 2), 0xa07a3c)); }
  parts.push(paint(new THREE.CylinderGeometry(R + 0.03, R + 0.03, z1 - z0, 20, 1, true, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).translate(0, cy, (z0 + z1) / 2), mat));
  for (let k = 1; k < 18; k++) { const a2 = (k / 18) * Math.PI; parts.push(paint(new THREE.CylinderGeometry(0.012, 0.012, z1 - z0, 4).rotateX(Math.PI / 2).translate(Math.cos(a2) * (R + 0.035), cy + Math.sin(a2) * (R + 0.035), (z0 + z1) / 2), new THREE.Color(mat).multiplyScalar(0.72))); }
  // painted eyes on the bow
  const ue = 0.8, ex = half(ue) * 0.985, ey = keel(ue) + (sheer(ue) - keel(ue)) * 0.55, ez = ue * HL;
  for (const sd of [-1, 1]) {
    parts.push(paint(new THREE.CircleGeometry(0.15, 14).rotateY(sd * Math.PI / 2).translate(sd * (ex + 0.01), ey, ez), 0xf6f2e6), paint(new THREE.CircleGeometry(0.08, 12).rotateY(sd * Math.PI / 2).translate(sd * (ex + 0.02), ey, ez + 0.02), 0x15171a));
  }
  // tyre fenders on the side, a rope coil, a bow lamp post
  for (const z of [-1.2, 1.4]) parts.push(paint(new THREE.TorusGeometry(0.2, 0.08, 6, 14).rotateY(Math.PI / 2).translate(half(Math.abs(z) / HL) + 0.04, 0.62, z), 0x1b1b1b));
  parts.push(paint(new THREE.TorusGeometry(0.2, 0.04, 5, 14).rotateX(Math.PI / 2).translate(-0.4, 0.5, 2.3), 0xc8b27c), paint(new THREE.TorusGeometry(0.16, 0.04, 5, 14).rotateX(Math.PI / 2).translate(-0.4, 0.55, 2.3), 0xc8b27c));
  parts.push(rod(v3(0, 1.0, 3.3), v3(0, 1.55, 3.3), 0.03, 0.03, 0x4a3a28), ball(0.1, 0xffe2a8, 0, 1.62, 3.3, 1));
  // long-tail diesel at the stern: engine block, tank, a long shaft running down and aft to a small propeller
  parts.push(box(0.55, 0.5, 0.7, 0x3d5a3a, 0.35, 1.05, -3.25), box(0.3, 0.3, 0.4, 0x8a2a22, 0.35, 1.45, -3.2), cyl(0.07, 0.07, 0.12, 0x777777, 0.35, 1.3, -3.2, 8));
  parts.push(rod(v3(0.35, 1.0, -3.5), v3(0.35, -0.05, -5.6), 0.045, 0.045, 0x6a6a6a), box(0.03, 0.3, 0.12, 0x555555, 0.35, -0.08, -5.62, 0, 0, 0.4), box(0.03, 0.3, 0.12, 0x555555, 0.35, -0.08, -5.62, 0, 0, -0.4));
  // a punting pole planted beside the bow, where the boatman stands
  parts.push(rod(v3(0.62, 1.55, 2.2), v3(0.98, -0.4, 2.35), 0.03, 0.03, 0x8a6840));
  return merge(parts);
}

// the river island sits mid-stream: anything that would cross it is pushed out to the edge of its keep-out circle, so boats and weed go round
function keepOffIsland(p) {
  const dx = p.x - ISLE_KEEPOUT.x, dz = p.z - ISLE_KEEPOUT.z, d = Math.hypot(dx, dz);
  if (d < ISLE_KEEPOUT.r) { const k = ISLE_KEEPOUT.r / (d || 1); p.x = ISLE_KEEPOUT.x + (d ? dx * k : ISLE_KEEPOUT.r); p.z = ISLE_KEEPOUT.z + (d ? dz * k : 0); }
}

function boats() {
  const group = new THREE.Group();
  // routes follow the river, which runs from north-east to south-south-west here. The route stops north of the Bạch Đằng harbour (z 420): past it the lanes crossed
  // the station's lawns, pontoon and docked taxis. Lanes (side offsets) were picked by raycasting each one down the whole route for land and piers.
  const route = path([[420, -420], [190, -190], [90, 0], [20, 150], [-120, 300], [-188, 420]].map(([x, z]) => ({ x, y: WATER_Y, z })));
  const wakeMat = new THREE.MeshBasicMaterial({ color: 0xe8e4d4, transparent: true, opacity: 0.28, depthWrite: false });
  // after dark the sampans pick up a soft warm lift (lantern and moon on the hull) so they are not black shapes on the water
  const sampanMat = glowAtNight(solid.clone(), 0x6e6a60, 0.16);
  const fleet = [
    // sides 24 to 85 are the open water between the tower footing and the first pier
    { taxi: true, start: 655, speed: 5, side: 56, dir: 1 }, // the one the River taxi view rides beside
    { taxi: true, start: 330, speed: 7, side: 68, dir: 1 },
    { taxi: true, start: 800, speed: 7, side: 80, dir: -1 },
    { geo: sampan(0x2f6f86, 0xb89a5a), start: 470, speed: 1.6, side: 76, dir: -1 },
    { geo: sampan(0x8a3a2e, 0x7e8a52), start: 560, speed: 1.3, side: 72, dir: 1 },
  ].map((b) => {
    const boat = b.taxi ? riverTaxi() : new THREE.Group();
    if (!b.taxi) {
      const m = new THREE.Mesh(b.geo, sampanMat);
      m.castShadow = m.receiveShadow = true;
      b.geo.computeBoundingBox();
      const { min, max } = b.geo.boundingBox;
      const wake = new THREE.Shape([[0, min.z], [max.x * 2.4, min.z * 3.2], [-max.x * 2.4, min.z * 3.2]].map(([x, z]) => new THREE.Vector2(x, z)));
      const foam = new THREE.Mesh(new THREE.ShapeGeometry(wake).rotateX(Math.PI / 2), wakeMat.clone());
      foam.material.side = THREE.DoubleSide;
      foam.material.opacity = b.speed > 2 ? 0.2 : 0.08;
      foam.position.y = 0.06;
      boat.add(m, foam);
    }
    group.add(boat);
    return { ...b, boat };
  });

  // floating water hyacinth drifting with the current
  const clumps = Array.from({ length: 240 }, () => {
    const along = random() * route.length, near = random() < 0.65;
    return { start: along, side: near ? random.range(-34, -12) : random.range(-12, 90), s: random.range(0.5, 1.6), ry: random() * 6 };
  });
  const weeds = instances(shrub(51, [0x58a522, 0x4a9a20]), leafMaterial, clumps.map(() => ({ x: 0, z: 0 })), false);
  weeds.frustumCulled = false;
  group.add(weeds);

  return {
    group,
    taxis: fleet.filter((b) => b.taxi).map((b) => b.boat),
    sampans: fleet.filter((b) => !b.taxi).map((b) => b.boat),
    update(t) {
      for (const b of fleet) {
        const p = route.at(b.start + t * b.speed * b.dir, b.side);
        keepOffIsland(p);
        b.boat.position.set(p.x, WATER_Y - (b.taxi ? 0 : 0.35) + Math.sin(t * 1.2 + b.start) * 0.08, p.z);
        b.boat.rotation.set(0, Math.atan2(p.dx * b.dir, p.dz * b.dir), Math.sin(t * 0.9 + b.start) * 0.012);
      }
      clumps.forEach((c, i) => {
        const p = route.at(c.start + t * 0.35, c.side);
        quat.setFromAxisAngle(UP, c.ry);
        const gone = Math.hypot(p.x - ISLE_KEEPOUT.x, p.z - ISLE_KEEPOUT.z) < ISLE_KEEPOUT.r + 4; // weed that would drift onto the island is not drawn
        weeds.setMatrixAt(i, m4.compose(v3(p.x, WATER_Y - 0.1, p.z), quat, gone ? v3(0, 0, 0) : v3(c.s, c.s * 0.3, c.s)));
      });
      weeds.instanceMatrix.needsUpdate = true;
      flowWake(t);
      for (const b of fleet) b.boat.updateMatrix(); // for the people on board
    },
  };
}

function birds() {
  const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.35, 1.3, 0, -0.15, 0, 0, -0.2], 3));
  wing.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ color: 0xf5f3ee, side: THREE.DoubleSide });
  const flock = Array.from({ length: 22 }, () => {
    const bird = new THREE.Group();
    const left = new THREE.Mesh(wing, mat), right = new THREE.Mesh(wing, mat);
    right.scale.x = -1;
    bird.add(left, right);
    return { bird, left, right, r: random.range(30, 110), h: random.range(28, 75), a: random() * 6.3, speed: random.range(0.07, 0.13), phase: random() * 6 };
  });
  const group = new THREE.Group();
  for (const f of flock) group.add(f.bird);
  return {
    group,
    update(t) {
      for (const f of flock) {
        const a = f.a + t * f.speed;
        f.bird.position.set(70 + Math.cos(a) * f.r, f.h + Math.sin(t * 0.6 + f.phase) * 3, 60 + Math.sin(a) * f.r * 0.7);
        f.bird.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a) * 0.7);
        const flap = Math.sin(t * 7 + f.phase) * 0.55;
        f.left.rotation.z = flap;
        f.right.rotation.z = -flap;
      }
    },
  };
}

export function buildLife(bridge, seats) {
  const group = new THREE.Group();
  const bikeColors = [0xd8352b, 0x2462a8, 0x2b2b30, 0xf1efe8, 0x2f8f6a, 0xe8a229, 0x8b2f55];
  const carColors = [0xf4f2ee, 0x2a2d33, 0xb9c0c8, 0xb03028, 0x2d5b8a, 0x77808a];
  const bike = [...streetVespa, motorbikeWheelPair()];   // streetVespa is the body only: the traffic, dog and parked bikes need their wheels added

  const deck = path(bridge.centre.map((c) => ({ x: c.x, y: c.y + 0.02, z: c.z })));
  const routes = [
    waterfrontPath(southbound),
    waterfrontPath([...cityBound].reverse()),
    waterfrontPath([...bridgeBound].reverse(), bridge.ramps?.[0]),
  ];
  // The painted park road sits at 0.08 m. It meets a 0.105 m asphalt
  // ribbon near the bend, then climbs to the 0.31 m station road.
  const streetY = (z) => 0.084 + 0.025 * THREE.MathUtils.smoothstep(z, 265, 267)
    + 0.205 * THREE.MathUtils.smoothstep(z, 277, 281.5);
  const street = path(walkLine(ROAD, 3).map((p) => ({ x: p.x, y: streetY(p.z), z: p.z })));
  const bikes3 = mixed(bike);   // scooters, step-throughs and Vespas, a third each
  const riding = mixed(bike, true);   // the same three with the side stand folded
  const deckBikes = traffic(riding, deck, lanes(deck, 110, [8.4, 10.4], 8.2), bikeColors);
  const streetBikes = traffic(riding, street, lanes(street, 14, [2.0, 2.7], 6), bikeColors);
  const crowd = new Crowd();
  riders(crowd, deckBikes);

  riders(crowd, streetBikes);
  const waterfront = routes.flatMap((road, i) => {
    const plan = waterfrontPlan(road, i !== 1, i);
    const bikes = traffic(riding, road, plan.bike, bikeColors);
    riders(crowd, bikes);
    return [bikes, traffic(withVF(sedan(), vf3), road, plan.sedan, carColors),
      traffic(withVF(suv(), vf8), road, plan.suv, carColors), traffic(taxi(), road, plan.taxi, [0x17b3a6, 0xf2c230]),
      traffic(bus(), road, plan.bus, [0x2f9a5c, 0x2f7ec0])];
  });
  const joy = djoy(crowd, seats); // first, so its chairs get people too
  people(crowd, seats);
  aerobics(crowd);
  children(crowd);
  for (const guest of poolGuests()) crowd.add(guest.look, guest.place); // swimwear guests at the Opera Residence pool
  group.add(loudspeaker());
  group.add(classPlanters());

  // the red two-floor sightseeing buses, with riders on the open deck
  const tourModel = doubleDecker();
  const halt = { dir: 1, lane: 4.45, start: street.length * 0.2, speed: 0 };
  street.halted = halt;
  const tourStreet = traffic(tourModel, street, [halt, { dir: -1, lane: -2.7, start: 62, speed: 6 }]);
  const tourBridge = traffic(tourModel, deck, [{ dir: 1, lane: 5.8, start: deck.length * 0.3, speed: 7.5 }, { dir: -1, lane: -5.8, start: deck.length * 0.55, speed: 7.5 }]);
  deckRiders(crowd, [tourStreet, tourBridge]);

  const grab = grabBike();
  // one has pulled over by the kerb, so you can look at it closely
  const stop = { dir: 1, lane: 4.5, start: street.length * 0.36, speed: 0 };
  const grabStreet = traffic(grab, street, [stop, ...lanes(street, 5, [1.6, 2.8], 6)]);
  const grabBridge = traffic(grab, deck, lanes(deck, 18, [8.6, 10.2], 8.2));
  grabRiders(crowd, grabStreet);
  grabRiders(crowd, grabBridge);
  // one waits at the kerb, the rest are out running errands
  const wait = { dir: 1, lane: 4.5, start: street.length * 0.29, speed: 0 };
  const dogStreet = lanes(street, 4, [2.2, 2.8], 6);
  dogStreet.unshift(wait);
  const dogBridge = lanes(deck, 12, [9.4, 8.8], 8.2);
  const scooter = grabBike(true), puppy = dog(), coats = [0xffffff, 0xfff4e6, 0xb98a68, 0xf0d2b0, 0x83736a];
  const dogBikes = [[scooter, street, dogStreet], [bike, deck, dogBridge]].map(([model, road, list]) => { // the bridge is far off: light bikes there
    const rides = traffic(model, road, list, [0xf59ab5, 0x8fd3c8, 0xf1efe8, 0xd8352b, 0x9db8e8]);
    pyjamaRiders(crowd, rides);
    return [rides, traffic(puppy, road, list, coats)]; // the same list, so the dog goes where the bike goes
  }).flat();
  const river = boats();
  taxiPeople(crowd, river.taxis);
  sampanPeople(crowd, river.sampans);
  group.add(pier(crowd));
  group.add(bachDang(crowd));
  bdParkPeople(crowd, lookFor);
  visitors(crowd);
  marinaPeople(crowd);
  forecourtPeople(crowd);
  group.add(forecourtCars(), karaokeGroup(crowd));
  group.add(highlands(crowd));
  group.add(katinat(crowd));
  group.add(lar(crowd));
  const park = centralPark(crowd);
  group.add(park.group);
  group.add(temple(crowd));
  group.add(crowd.build());

  const streetCars = traffic(withVF(sedan(), vf3), street, lanes(street, 2, [2.6], 6), carColors), streetTaxis = traffic(taxi(), street, lanes(street, 2, [2.6], 6), [0x17b3a6]);
  keepApart(street, [[tourStreet.list, 12.4, 3.1], [streetCars.list, 4.6, 2], [streetTaxis.list, 4.6, 2], [dogStreet, 2.1, 0.8], [grabStreet.list, 2.1, 0.8], [streetBikes.list, 2.1, 0.8]]);
  keepApart(deck, [[dogBridge, 2.1, 0.8], [grabBridge.list, 2.1, 0.8], [deckBikes.list, 2.1, 0.8]]);
  const parts = [
    deckBikes,
    streetBikes,
    tourStreet,
    tourBridge,
    grabStreet,
    grabBridge,
    ...dogBikes,
    joy,
    park,
    traffic(withVF(sedan(), vf3), deck, deckLane(deck, lanes(deck, 14, [2.5, 5.9], 11), 'sedan'), carColors),
    traffic(withVF(suv(), vf8), deck, deckLane(deck, lanes(deck, 12, [5.9, 2.5], 10), 'suv'), carColors),
    traffic(taxi(), deck, deckLane(deck, lanes(deck, 8, [2.6], 9.5), 'taxi'), [0x17b3a6, 0xf2c230]),
    traffic(bus(), deck, deckLane(deck, lanes(deck, 4, [5.8], 7.5), 'bus'), [0x2f9a5c, 0x2f7ec0]),
    traffic(truck(), deck, deckLane(deck, lanes(deck, 4, [5.8], 8), 'truck'), [0x2f6fb8, 0xd8453a]),
    ...waterfront,
    streetCars,
    streetTaxis,
    river,
    birds(),
  ];
  for (const p of parts) group.add(p.group);

  // the bánh mì truck (an old Lambro three-wheeler) at the corner of the market
  const stall = foodTruck();
  stall.position.set(136.8, 0.08, 210);
  stall.rotation.y = -0.35;
  group.add(stall);

  // parked motorbikes in rows
  const parked = [];
  for (let i = 0; i < 26; i++) parked.push({ x: 150 + i * 1.15, y: 0.08, z: 203.5, ry: random.range(-0.1, 0.1), base: 0, still: i === 9 });
  for (let i = 0; i < 24; i++) { // players' bikes by the D-Joy gate
    const [x, z] = djoyAt((i < 12 ? -19 : 7) + (i % 12) * 1.05, DJOY.d / 2 + 2);
    parked.push({ x, y: 0.08, z, ry: DJOY.ry + random.range(-0.1, 0.1), base: DJOY.ry });
  }
  // a Grab driver asleep on his bike between fares, lying back on the seat with his feet up on the handlebars
  // more of them: two more in the sand rows, and two bikes of their own on the paved plazas (never on a road)
  const [px, pz] = pierAt(-14, 31);
  parked.push({ x: px, y: 0.34, z: pz, ry: PIER.ry - 1.2, base: 0, still: true, single: true }, { x: 99.5, y: 0.32, z: 303.5, ry: 2.1, base: 0, still: true, single: true });
  const sleepers = [9, 21, 26 + 5, 26 + 17, parked.length - 2, parked.length - 1];
  sleepers.forEach((n, k) => {
    const b = parked[n]; b.still = true;
    const nap = new THREE.Matrix4().makeRotationY(b.ry).setPosition(b.x, b.y, b.z);
    crowd.add(lookFor(7300 + k, { model: 'grab1', pose: 'nap', hat: null, backpack: false, mask: null, shades: false, scale: 1 }), () => ({ matrix: nap, phase: 0 }));
  });
  group.add(parkedBikes(bikes3, parked, bikeColors, random));
  group.add(parkedBikes(bikes3, BDPARK_BIKES, bikeColors, random));   // the riverside park kerb
  group.add(parkedBikes(bikes3, TDT_BIKES, bikeColors, random));   // the row in front of the cream café block on Tôn Đức Thắng
  if (BD_BIKES.length) group.add(parkedBikes(bikes3, BD_BIKES, bikeColors, random));   // the Bạch Đằng station car park (removed; guarded because an empty list cannot be merged)

  // a camera spot beside the waiting Grab bike
  const at = street.at(stop.start, stop.lane), turn = Math.atan2(at.dx, at.dz);
  const beside = (x, y, z) => [at.x + x * Math.cos(turn) + z * Math.sin(turn), at.y + y, at.z - x * Math.sin(turn) + z * Math.cos(turn)];

  // and one beside the waiting woman and her dog, a little from behind
  const spot = street.at(wait.start, wait.lane), heading = Math.atan2(spot.dx, spot.dz);
  const near = (x, y, z) => [spot.x + x * Math.cos(heading) + z * Math.sin(heading), spot.y + y, spot.z - x * Math.sin(heading) + z * Math.cos(heading)];

  const bay = street.at(halt.start, halt.lane), facing = Math.atan2(bay.dx, bay.dz);
  const by = (x, y, z) => [bay.x + x * Math.cos(facing) + z * Math.sin(facing), bay.y + y, bay.z - x * Math.sin(facing) + z * Math.cos(facing)];

  return {
    group,
    crowd,
    busView: [by(8.5, 2.4, 10.5), by(-1, 2.5, 0.5)],
    grabView: [beside(3.1, 1.55, 0.9), beside(0, 0.95, -0.15)],
    aerobicsView: [[AEROBICS.x - 7.5, 2.9, AEROBICS.z - 8.5], [AEROBICS.x + 0.3, 1.0, AEROBICS.z - 0.8]],
    taxiBoat: river.taxis[0],
    djoyView: [[131.6, 40, 311.7], [235.6, 8, 267.7]],
    pierView: [[-14, 12, 372], [58, 3, 345]],
    cafeView: [[65.6, 3.4, 337.2], [58.1, 5.3, 308.2]],   // past the lamp post that stood in the middle
    tunnelView: [[TUNNEL.x0 - Math.cos(TUNNEL.ry) * 9.5, 2.3, TUNNEL.z0 + Math.sin(TUNNEL.ry) * 9.5], [TUNNEL.x0 + Math.cos(TUNNEL.ry) * 8, 2.9, TUNNEL.z0 - Math.sin(TUNNEL.ry) * 8]],
    dogView: [near(3.2, 1.85, -1.5), near(0, 0.9, -0.25)],
    update(t) {
      // head and tail lamps of every car, bus, truck and bike glow at night (they are the same two materials)
      const dark = Math.min(1, Math.max(0, MOOD.uNight.value - 0.2) * 1.4);
      headlight.emissiveIntensity = 0.55 + 3.6 * dark; taillight.emissiveIntensity = 0.8 + 6 * dark;
      for (const p of parts) p.update(t);
      crowd.update(t); // after the bikes, so riders stay in their seats
    },
  };
}
