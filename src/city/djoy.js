// D-Joy beside Ba Son bridge, from the photos on Google Maps: the blue
// pickleball courts along road N12, and in the fun park next door the arched
// light tunnel, the rocket ride and the lit drop tower.
// The names on the boards are a real business: check before publishing.
import * as THREE from 'three';
import { v3, box, cyl, rod, ball, merge, mesh, paint, instances, beams, canvasTexture } from './kit.js';
import { soft, orb } from './shape3d.js';
import { lookFor } from './people.js';
import { boostAtNight } from './paint.js';
import { lightPools } from './glow.js';
import { rocketRide } from './rocketride.js';
import { dropTower } from './droptower.js';
import { DJOY, djoyAt as toWorld } from './layout.js';

const CELL = { w: 8.6, d: 17 };
// three courts in the north row, four in each of the other two: eleven in all
const COURTS = [[-1, 3], [0, 4], [1, 4]].flatMap(([row, n]) => Array.from({ length: n }, (_, i) => [(i - (n - 1) / 2) * CELL.w, row * CELL.d]));

const text = (c, words, x, y, size, color, weight = 800) => {
  c.fillStyle = color;
  c.font = `${weight} ${size}px system-ui, sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(words, x, y);
};

function surface() {
  const S = 20; // pixels per metre
  return canvasTexture(DJOY.w * S, DJOY.d * S, (c, W, H) => {
    c.fillStyle = '#3d9468';
    c.fillRect(0, 0, W, H);
    for (const [cx, cz] of COURTS) {
      c.save();
      c.translate(W / 2 + cx * S, H / 2 + cz * S);
      const w = 6.1 * S, l = 13.4 * S, kitchen = 2.13 * S;
      c.fillStyle = '#2f6fd0';
      c.fillRect(-w / 2, -l / 2, w, l);
      c.fillStyle = '#43359c';
      c.fillRect(-w / 2, -kitchen, w, kitchen * 2);
      c.strokeStyle = '#f6f8fa';
      c.lineWidth = 2.2;
      c.strokeRect(-w / 2, -l / 2, w, l);
      for (const s of [-1, 1]) {
        c.beginPath();
        c.moveTo(-w / 2, s * kitchen); c.lineTo(w / 2, s * kitchen);
        c.moveTo(0, s * kitchen); c.lineTo(0, (s * l) / 2);
        c.stroke();
      }
      text(c, 'D-JOY', 0, l / 2 + 22, 22, '#ffffffcc');
      c.restore();
    }
  }, { repeat: false });
}

const boards = () => canvasTexture(1024, 96, (c) => {
  const panel = (x, bg, words, color, size) => {
    c.fillStyle = bg;
    c.fillRect(x, 0, 256, 96);
    text(c, words, x + 128, 50, size, color);
  };
  panel(0, '#f6f7f9', 'D-JOY', '#d6266b', 54);
  panel(256, '#14306b', 'PICKLEBALL', '#ffffff', 36);
  panel(512, '#f6f7f9', 'D-JOY', '#14306b', 54);
  panel(768, '#14306b', 'PLAY · JOY', '#ffd23e', 36);
});

// thin knotted cords, 5 cm apart, drawn large so they stay sharp up close (64 pixels made a blurred plaid)
const netting = (color, gap) => canvasTexture(512, 512, (c) => {
  c.clearRect(0, 0, 512, 512);
  c.strokeStyle = c.fillStyle = color;
  c.lineWidth = 7;
  for (let i = 0; i <= 512; i += gap * 4) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 512); c.moveTo(0, i); c.lineTo(512, i); c.stroke(); for (let k = 0; k <= 512; k += gap * 4) { c.beginPath(); c.arc(i, k, 6, 0, 7); c.fill(); } }
});

function courts(group) {
  const yard = new THREE.Group();
  yard.position.set(DJOY.x, 0, DJOY.z);
  yard.rotation.y = DJOY.ry;
  group.add(yard);
  const { w, d } = DJOY;

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: surface(), roughness: 0.75 }));
  floor.position.y = 0.14;
  floor.receiveShadow = true;
  floor.material.map.anisotropy = 16;
  yard.add(floor, mesh(box(w + 0.8, 0.12, d + 0.8, 0xc9c6bd, 0, 0.06, 0)));

  // fence: a low kerb, sponsor panels bolted between the posts, a steel rail, and green netting on cables above
  const ads = boards(), mesh3 = netting('rgba(40,90,60,0.75)', 8);
  const panelMats = [0, 1, 2, 3].map((k) => {
    const map = ads.clone();
    map.repeat.set(0.25, 1); map.offset.set(k * 0.25, 0); map.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ map, roughness: 0.5, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.16 });
  });
  const frame = new THREE.MeshStandardMaterial({ color: 0x2b2f36, roughness: 0.5, metalness: 0.5 });
  const rails = [], panels = [];
  const side = (len, x, z, ry) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z); g.rotation.y = ry; yard.add(g);
    const n = len < w ? 5 : len === w ? 12 : 15, step = len / n;
    for (let k = 0; k < n; k++) {
      const mat = panelMats[(k + (len === w ? 0 : 2)) % 4], cx = -len / 2 + step * (k + 0.5);
      const p = new THREE.Mesh(new THREE.BoxGeometry(step - 0.1, 0.96, 0.05), [frame, frame, frame, frame, mat, mat]);
      p.position.set(cx, 0.68, 0);
      g.add(p);
    }
    rails.push({ g, len });
    const bar = (lenX, y, h, t, color) => { const m = new THREE.Mesh(new THREE.BoxGeometry(lenX, h, t), new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.5 })); m.position.set(0, y, 0); g.add(m); };
    bar(len, 0.2, 0.2, 0.28, 0xb9b6ac);        // concrete kerb
    bar(len, 1.2, 0.06, 0.08, 0x2b2f36);       // rail over the panels
    bar(len, 3.46, 0.05, 0.06, 0x8c949c);      // top rail
    bar(len, 2.35, 0.012, 0.012, 0x8c949c);    // tensioning cable half way
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(len, 2.2), new THREE.MeshBasicMaterial({ map: (() => { const t = mesh3.clone(); t.repeat.set(len / 0.8, 3); t.needsUpdate = true; return t; })(), transparent: true, alphaTest: 0.2, side: THREE.DoubleSide }));
    screen.position.set(0, 2.35, 0);
    g.add(screen);
  };
  // Leave two bays open under the N12 entrance sign, including the kerb and net.
  const wing = 5 * w / 12;
  for (const s of [-1, 1]) {
    side(wing, s * (w - wing) / 2, d / 2, 0);
    side(d, s * w / 2, 0, s * Math.PI / 2);
  }
  side(w, 0, -d / 2, Math.PI);
  const steel = [], white = [], lamps = [];
  for (let x = -w / 2; x <= w / 2 + 0.01; x += w / 12) for (const z of [-d / 2, d / 2]) if (z < 0 || Math.abs(x) > 0.01) steel.push(cyl(0.06, 0.06, 3.6, 0x8c949c, x, 1.8, z, 10), cyl(0.12, 0.14, 0.3, 0xb9b6ac, x, 0.3, z, 10), ball(0.075, 0x6c747c, x, 3.62, z, 1));
  for (let z = -d / 2; z <= d / 2 + 0.01; z += d / 15) for (const x of [-w / 2, w / 2]) steel.push(cyl(0.06, 0.06, 3.6, 0x8c949c, x, 1.8, z, 10), cyl(0.12, 0.14, 0.3, 0xb9b6ac, x, 0.3, z, 10), ball(0.075, 0x6c747c, x, 3.62, z, 1));

  const net = netting('rgba(30,34,40,0.9)', 8);
  net.repeat.set(16, 2);
  const netMat = new THREE.MeshBasicMaterial({ map: net, transparent: true, alphaTest: 0.2, side: THREE.DoubleSide });
  for (const [x, z] of COURTS) {
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(6.7, 0.76), netMat);
    sheet.position.set(x, 0.52, z);
    yard.add(sheet);
    white.push(box(6.7, 0.07, 0.03, 0xf4f6f8, x, 0.92, z));
    for (const s of [-1, 1]) steel.push(cyl(0.05, 0.06, 0.95, 0x2b2f36, x + s * 3.38, 0.6, z, 10));
    // a shaded bench between this court and the next
    for (const dz of [-1.7, 1.7]) for (const dx of [-0.55, 0.55]) steel.push(cyl(0.04, 0.04, 2.5, 0x2c5f9e, x + 5 + dx, 1.35, z + dz, 8));
    white.push(soft(1.7, 0.1, 4.2, 0.04, 0x2f9fd0, x + 5, 2.65, z), box(1.72, 0.05, 4.22, 0x1f6f9c, x + 5, 2.59, z));
    white.push(soft(0.45, 0.08, 2.6, 0.03, 0x24456f, x + 5, 0.6, z), soft(0.08, 0.4, 2.6, 0.03, 0x24456f, x + 5.25, 0.88, z));
    for (const dz of [-1.1, 1.1]) steel.push(box(0.35, 0.45, 0.06, 0x555b63, x + 5, 0.37, z + dz));
    white.push(cyl(0.2, 0.2, 0.55, 0xf4f6f8, x + 4.55, 0.42, z + 1.75, 14));
  }
  // floodlights
  const flood = [];
  for (const x of [-w / 2 + 0.6, -10, 0.5, 10, w / 2 - 0.6]) {
    for (const z of [-d / 2 + 0.6, -8.5, 8.5, d / 2 - 0.6]) {
      if (Math.abs(x) < w / 2 - 1 && Math.abs(z) > d / 2 - 1) continue;
      flood.push({ x, z, y: 0.152, r: 15, hy: 8.1, halo: 1.6 });
      steel.push(cyl(0.07, 0.12, 8.2, 0xb6bec6, x, 4.1, z, 10), box(1.0, 0.09, 0.09, 0xb6bec6, x, 8.15, z));
      for (const s of [-0.35, 0.35]) {
        steel.push(soft(0.42, 0.18, 0.3, 0.05, 0x3a4048, x + s, 8.3, z));
        lamps.push(box(0.36, 0.04, 0.24, 0xffffff, x + s, 8.19, z));
      }
    }
  }
  yard.add(mesh(merge(steel.map((g) => g.index ? g.toNonIndexed() : g))), mesh(merge(white.map((g) => g.index ? g.toNonIndexed() : g))));
  yard.add(new THREE.Mesh(merge(lamps), boostAtNight(new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff6dd, emissiveIntensity: 1.6 }), 1.6, 1.2)));
  // at night the floodlights wash the courts with cool white light, like the D-Joy TikToks
  yard.add(lightPools(flood, { power: 0.75, color: 0xbcd6ff }));

  // the name over the gate on the N12 side
  const sign = canvasTexture(768, 160, (c) => {
    c.fillStyle = '#14306b';
    c.fillRect(0, 0, 768, 160);
    text(c, 'D-JOY', 162, 82, 80, '#ff4f8f');
    text(c, 'PICKLEBALL', 522, 82, 60, '#ffffff');
  }, { repeat: false });
  const gate = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.9), new THREE.MeshStandardMaterial({ map: sign, emissive: 0xffffff, emissiveMap: sign, emissiveIntensity: 0.35 }));
  boostAtNight(gate.material, 0.35, 0.6);
  gate.position.set(0, 4.5, d / 2 + 0.05);
  const back = gate.clone();
  gate.material.side = THREE.FrontSide;
  back.position.z -= 0.04;
  back.rotation.y = Math.PI;
  const mount = [-4.7, 4.7].map(x => cyl(0.14, 0.14, 5.5, 0x8c949c, x, 2.75, d / 2, 12));
  for (const y of [3.56, 5.44]) mount.push(box(9.4, 0.09, 0.12, 0x586974, 0, y, d / 2));
  yard.add(back, gate, mesh(merge(mount)));
}

// ---- players and the ball ----
function play(crowd) {
  const balls = [];
  let n = 0;
  COURTS.forEach(([cx, cz], court) => {
    if (court % 4 === 2) return; // one or two courts stand empty
    balls.push([cx, cz, court]);
    for (const end of [-1, 1]) {
      for (const half of court % 3 ? [-1, 1] : [0.4 * end]) {
        const i = n++;
        const matrix = new THREE.Matrix4(), turn = new THREE.Quaternion(), at = v3(0, 0, 0), one = v3(1, 1, 1), UP = v3(0, 1, 0);
        const place = (t) => {
          // reach for the ball when it comes to this end
          const k = (t * 0.55 + court * 0.37) % 2, along = k < 1 ? k : 2 - k;
          const swing = end < 0 ? along < 0.22 : along > 0.78;
          const [x, z] = toWorld(cx + half * 1.5 + Math.sin(t * 1.3 + i * 2.1) * 0.8, cz + end * (3.3 + (i % 3) * 1.1) + Math.sin(t * 0.9 + i) * 0.5);
          matrix.compose(at.set(x, 0.14, z), turn.setFromAxisAngle(UP, DJOY.ry + (end > 0 ? Math.PI : 0)), one);
          return { matrix, phase: swing ? Math.PI : 0 };
        };
        crowd.add(lookFor(9600 + i, {
          model: `pk${(i % 5) + 1}`, pose: 'play', backpack: false, scale: 0.97 + (i % 4) * 0.015,
          hat: i % 3 === 0 ? 'cap' : null, helmet: [0xf4f4f6, 0x1f2b55, 0xff6aa0][(i / 3) % 3 | 0],
        }), place);
      }
    }
  });
  const yellow = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 12, 8), new THREE.MeshStandardMaterial({ color: 0xe9ff3a, emissive: 0x5a6a00 }), balls.length);
  yellow.frustumCulled = false;
  const m = new THREE.Matrix4();
  return {
    parts: [yellow],
    update(t) {
      balls.forEach(([cx, cz, c], i) => {
        const k = (t * 0.55 + c * 0.37) % 2, along = k < 1 ? k : 2 - k; // over the net and back
        const [x, z] = toWorld(cx + Math.sin(c * 3 + Math.floor(t * 0.55 + c * 0.37) * 2.4) * 1.6, cz - 4 + along * 8);
        yellow.setMatrixAt(i, m.makeTranslation(x, 1.0 + Math.sin(along * Math.PI) * 1.1, z));
      });
      yellow.instanceMatrix.needsUpdate = true;
    },
  };
}

// ---- next door: the fun park's light tunnel and rides ----
// the pink-striped light tunnel east of the lot (satellite): about 30 m long, running NNE from its entrance
export const TUNNEL = { x: 218.6, z: 189, len: 30, ry: 1.024, r: 3.4 };
TUNNEL.x0 = TUNNEL.x - Math.cos(TUNNEL.ry) * TUNNEL.len / 2; TUNNEL.z0 = TUNNEL.z + Math.sin(TUNNEL.ry) * TUNNEL.len / 2; // the entrance
function tunnel(parent, seats) {
  const group = new THREE.Group();
  group.position.set(TUNNEL.x, 0, TUNNEL.z); group.rotation.y = TUNNEL.ry; parent.add(group);
  const x0 = -TUNNEL.len / 2, x1 = TUNNEL.len / 2, z = 0, r = TUNNEL.r;
  const ribs = [], bulbs = [], tops = [];
  for (let x = x0; x <= x1; x += 3) {
    const points = [];
    for (let i = 0; i <= 20; i++) {
      const a = (i / 20) * Math.PI;
      points.push(v3(x, 1.2 + Math.sin(a) * (r + 0.4), z - Math.cos(a) * r));
    }
    points.unshift(v3(x, 0, z - r));
    points.push(v3(x, 0, z + r));
    for (let i = 1; i < points.length; i++) {
      ribs.push({ a: points[i - 1], b: points[i], w: 0.09 });
      for (const k of [0.25, 0.75]) bulbs.push(points[i - 1].clone().lerp(points[i], k).add(v3(0, -0.12, 0)));
    }
    tops.push(points);
  }
  for (const j of [4, 8, 11, 14, 18]) for (let i = 1; i < tops.length; i++) {
    ribs.push({ a: tops[i - 1][j], b: tops[i][j], w: 0.05 });
    for (const k of [0.25, 0.5, 0.75]) bulbs.push(tops[i - 1][j].clone().lerp(tops[i][j], k).add(v3(0, -0.1, 0)));
  }
  group.add(beams(ribs, new THREE.MeshStandardMaterial({ color: 0x4a4f57, metalness: 0.6, roughness: 0.4 })));
  group.add(instances(new THREE.SphereGeometry(0.075, 8, 6), new THREE.MeshStandardMaterial({ color: 0xfff2c8, emissive: 0xffb84a, emissiveIntensity: 2.6 }), bulbs.map((p) => ({ x: p.x, y: p.y, z: p.z })), false));
  const sign = canvasTexture(512, 224, (c) => {
    c.fillStyle = '#bfe4ff';
    c.fillRect(0, 0, 512, 224);
    c.fillStyle = '#1b62c4';
    c.fillRect(10, 10, 492, 204);
    c.fillStyle = '#fff';
    c.fillRect(24, 24, 464, 176);
    text(c, 'D-JOY', 256, 116, 128, '#1b4fa8');
  }, { repeat: false });
  const board = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.4), new THREE.MeshStandardMaterial({ map: sign, emissive: 0xffffff, emissiveMap: sign, emissiveIntensity: 0.08, color: 0xdde4ee, side: THREE.DoubleSide }));
  boostAtNight(board.material, 0.08, 0.16);   // night 0.55 to 0.16: the white face blew out and the name could not be read
  board.rotation.y = -Math.PI / 2;
  board.position.set(x0 - 0.1, 3.75, z);
  group.add(board);
  // folding chairs round low tables just outside the entrance
  const furniture = [];
  const wx = new THREE.Vector3();
  for (const [tx, tz] of [[x0 - 5.5, 4.9], [x0 - 2.5, 6.4], [x0 - 6, 8.6], [x0 + 0.5, 5.2]]) {
    furniture.push(cyl(0.4, 0.4, 0.05, 0xd9c9a2, tx, 0.55, tz, 20), cyl(0.04, 0.05, 0.5, 0x55595f, tx, 0.3, tz, 8));
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1 + tx, x = tx + Math.sin(a) * 0.8, cz = tz + Math.cos(a) * 0.8, ry = a + Math.PI;
      furniture.push(box(0.46, 0.05, 0.42, 0x2f5f8f, x, 0.47, cz, ry), box(0.46, 0.45, 0.05, 0x2f5f8f, x + Math.sin(a) * 0.23, 0.75, cz + Math.cos(a) * 0.23, ry));
      for (const s of [-0.18, 0.18]) furniture.push(cyl(0.02, 0.02, 0.45, 0x44484e, x + Math.cos(ry) * s, 0.26, cz - Math.sin(ry) * s, 6));
      wx.set(x, 0, cz).applyAxisAngle(new THREE.Vector3(0, 1, 0), TUNNEL.ry);
      seats.push({ x: wx.x + TUNNEL.x, y: 0.08, z: wx.z + TUNNEL.z, ry: ry + TUNNEL.ry, pose: 'sit' });
    }
  }
  group.add(mesh(merge(furniture)));
}

function rides(group) {
  // the rocket ride is modelled in rocketride.js
  const ride = rocketRide();
  ride.group.position.set(238, 0, 238);

  // the drop tower is modelled in droptower.js
  const drop = dropTower();
  drop.group.position.set(228, 0, 225);
  group.add(ride.group, drop.group);
  return (t) => {
    ride.update(t);
    drop.update(t);
  };
}

// build() before the crowd is built; seats are filled by the caller's people
export function djoy(crowd, seats) {
  const group = new THREE.Group();
  courts(group);
  const game = play(crowd);
  group.add(...game.parts);
  tunnel(group, seats);
  const spin = rides(group);
  return { group, update(t) { game.update(t); spin(t); } };
}
