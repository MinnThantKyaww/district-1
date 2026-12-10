// Saigon Marina IFC and its riverfront fireworks stage, on the District 1 bank north of Ba Son bridge.
// Place: Google Maps pins "Saigon Marina IFC Fireworks Stage" at 10.78139 N, 106.70830 E, which is
// about (-132, -153) in this world: a strip of cleared lot between the bank and the riverside road.
// The towers (three apartment towers of 47, 47 and 36 floors and a 60-floor commercial tower) are from
// the Grand Marina Saigon / Saigon Marina IFC press pieces; where exactly each stands, and the look of the
// stage, are my reading of the satellite view and the Maps photo (a big LED wall, side screens, a truss).
// Local frame of the site: +x toward the river, +z along the bank toward the bridge, origin at the pin.
import * as THREE from 'three';
import { v3, box, cyl, ball, rod, merge, mesh, canvasTexture, rng } from './kit.js';
import { glowAtNight, boostAtNight, lightWindows } from './paint.js';
import { lightPools } from './glow.js';

export const MARINA = { x: -132, z: -153, ry: -0.2403 }; // site origin and the turn that lines +x up with the river
const BANK = 40;       // the river's edge, in metres from the pin
const QUAY_TOP = 0.1;

const TRIM = 0xe9e6dd, CONCRETE = 0xcfc8b8, DARK = 0x2b2e35, STEEL = 0x8c939b, BLACK = 0x15171b;

const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, ...o });
const emissive = (color, glow, boost = 0) => {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
  return boost ? boostAtNight(Object.assign(m, { emissive: new THREE.Color(color) }), boost, glow) : glowAtNight(m, color, glow);
};

// the same window-grid glass the far skyline uses, so the new towers sit in it
function glassMaterial() {
  const glazed = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.1 });
  glazed.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying vec3 vTall;\n' + shader.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vTall = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = 'varying vec3 vTall;\n' + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      {
        vec3 face = normalize(cross(dFdx(vTall), dFdy(vTall)));
        float along = abs(face.x) > abs(face.z) ? vTall.z : vTall.x;
        vec2 cell = vec2(along / 2.6, vTall.y / 3.4), f = fract(cell);
        float pane = step(0.12, f.x) * step(0.24, f.y) * step(abs(face.y), 0.5);
        float fade = 1.0 - smoothstep(0.2, 0.9, max(fwidth(cell.x), fwidth(cell.y)));
        float lit = fract(sin(dot(floor(cell), vec2(12.99, 78.23))) * 43758.5);
        vec3 glassy = diffuseColor.rgb * mix(vec3(0.42, 0.55, 0.72), vec3(0.95, 1.1, 1.25), lit * lit * 0.7 + 0.2 * f.y);
        diffuseColor.rgb = mix(diffuseColor.rgb * mix(1.0, 0.84, 1.0 - fade), glassy, pane * fade);
      }`);
  };
  return lightWindows(glazed, 2.6, 3.4);
}

// a tower: retail podium, glass shaft with vertical fins, stepped crown, a lit band and a beacon
function tower(parts, leds, { x, z, w, d, floors, glass, crown }) {
  const h = floors * 3.4, base = 12, ry = MARINA.ry;
  const put = (g) => { g.applyMatrix4(new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z)); return g; };
  const out = [];
  // podium: two storeys of retail with a deep canopy and glass front
  out.push(box(w * 1.5, base, d * 1.5, CONCRETE, 0, base / 2, 0), box(w * 1.58, 0.9, d * 1.58, TRIM, 0, base, 0), box(w * 1.58, 0.5, d * 1.58, STEEL, 0, 6.2, 0));
  out.push(box(w * 1.3, 0.35, d * 1.3, TRIM, 0, base + 0.9, 0));
  // shaft
  out.push(box(w, h, d, glass, 0, base + h / 2, 0));
  // vertical fins on all four faces: the rhythm of the facade
  const fin = 4.2;
  for (let i = -Math.floor(w / fin / 2); i <= Math.floor(w / fin / 2); i++) for (const s of [-1, 1]) out.push(box(0.5, h + 1, 1.0, TRIM, i * fin, base + h / 2, s * (d / 2 + 0.4)));
  for (let i = -Math.floor(d / fin / 2); i <= Math.floor(d / fin / 2); i++) for (const s of [-1, 1]) out.push(box(1.0, h + 1, 0.5, TRIM, s * (w / 2 + 0.4), base + h / 2, i * fin));
  // sky gardens: a dark band with a thin ledge every 12 floors
  for (let f = 12; f < floors; f += 12) out.push(box(w * 1.06, 1.1, d * 1.06, 0x3c4a58, 0, base + f * 3.4, 0), box(w * 1.1, 0.35, d * 1.1, TRIM, 0, base + f * 3.4 + 0.7, 0));
  const top = base + h;
  // crown
  if (crown === 'spire') {
    out.push(box(w * 0.86, 5, d * 0.86, STEEL, 0, top + 2.5, 0), box(w * 0.62, 6, d * 0.62, glass, 0, top + 8, 0), box(w * 0.7, 0.8, d * 0.7, TRIM, 0, top + 11.4, 0));
    out.push(cyl(0.45, 0.8, 26, STEEL, 0, top + 24, 0, 8));
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) out.push(box(0.9, 16, 0.9, TRIM, sx * w * 0.42, top + 8, sz * d * 0.42));
  } else {
    out.push(box(w * 0.92, 4, d * 0.92, STEEL, 0, top + 2, 0), box(w * 0.62, 5, d * 0.62, 0xb8bec4, 0, top + 6.5, 0), box(w * 0.8, 0.7, d * 0.8, TRIM, 0, top + 4.2, 0));
    out.push(cyl(0.3, 0.45, 9, STEEL, 0, top + 12.5, 0, 6));
  }
  for (const g of out) parts.push(put(g));
  // lit band under the crown, edge lines up the corners, red beacon
  const led = [];
  led.push(box(w * 1.0, 0.7, d * 1.0, 0xffffff, 0, top - 0.3, 0), box(w * 0.94, 0.5, d * 0.94, 0xffffff, 0, top + 3.7, 0));
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) led.push(box(0.22, h * 0.96, 0.22, 0xffffff, sx * (w / 2 + 0.2), base + h / 2, sz * (d / 2 + 0.2)));
  led.push(box(w * 1.58, 0.35, d * 1.58, 0xffffff, 0, base + 0.5, 0));
  for (const g of led) leds.band.push(put(g));
  const beacon = crown === 'spire' ? top + 38 : top + 17.6;
  leds.beacon.push(put(new THREE.SphereGeometry(0.9, 8, 6).translate(0, beacon, 0)));
  return { x, z, top, h };
}

export function marina() {
  const g = new THREE.Group(), random = rng(77);
  g.name = 'marina';

  // ---------- the towers ----------
  const glass = glassMaterial();
  const gl = [], leds = { band: [], beacon: [] };
  const blue = 0x7a9fb8, teal = 0x6e9aa0, slate = 0x8296aa, silver = 0x93aab8;
  const sites = [
    { x: -182, z: -244, w: 34, d: 30, floors: 60, glass: blue, crown: 'spire' },   // the 60-floor commercial tower
    { x: -156, z: -220, w: 30, d: 28, floors: 47, glass: teal, crown: 'flat' },    // apartment tower 1
    { x: -252, z: -258, w: 30, d: 28, floors: 47, glass: slate, crown: 'flat' },   // apartment tower 2
    { x: -226, z: -262, w: 28, d: 26, floors: 36, glass: silver, crown: 'flat' },  // apartment tower 3
  ];
  for (const s of sites) tower(gl, leds, s);
  g.add(mesh(merge(gl), glass, false));
  g.add(new THREE.Mesh(merge(leds.band), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xdfeaff, roughness: 0.4 }), 0x7fa4e0, 0.9)));
  g.add(new THREE.Mesh(merge(leds.beacon), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xff4040 }), 0xff2a2a, 3.6)));

  // ---------- the riverfront site ----------
  const site = new THREE.Group();
  site.position.set(MARINA.x, 0, MARINA.z);
  site.rotation.y = MARINA.ry;
  g.add(site);

  const ground = [], steel = [], black = [], trim = [];
  // a long paved forecourt behind a stone quay, with the kerb on the water's edge
  ground.push(box(66, 0.16, 118, 0xd3cbb9, (BANK - 66 / 2 - 4), 0.07, 0));                  // plaza paving x -29..37
  ground.push(box(7, 0.2, 118, 0xe3dccb, BANK - 3.5, 0.1, 0));                              // the promenade strip
  ground.push(box(1.2, 3.3, 118, 0x9b9488, BANK + 0.4, -1.55, 0));                           // quay wall down to the water
  ground.push(box(1.8, 0.28, 118, 0xbdb6a6, BANK - 0.1, 0.1, 0));                            // coping stone
  // stepped terraces facing the stage
  for (let i = 0; i < 4; i++) ground.push(box(5.5, 0.34, 56 - i * 6, i % 2 ? 0xc9c1ad : 0xd8d0be, 21 + i * 2.2, 0.18 + i * 0.34 + 0.17, 0));
  // planting strips beside the terraces
  for (const s of [-1, 1]) ground.push(box(34, 0.5, 5, 0x5a8f3c, 14, 0.35, s * 33));
  g.userData.ground = ground.length;

  // the stage: deck, apron, LED wall, side screens, truss and roof
  const SX = -4, SW = 22, SD = 34, SH = 1.5;
  ground.push(box(SW, SH, SD, DARK, SX, SH / 2, 0), box(SW + 0.6, 0.3, SD + 0.6, STEEL, SX, SH + 0.05, 0));
  ground.push(box(2, 1.1, SD - 6, 0x3a3d46, SX + SW / 2 + 1.6, 0.55, 0));                   // front step
  trim.push(box(SW - 2, 0.12, SD - 2, 0x3b3e47, SX, SH + 0.28, 0));
  // back truss frame
  for (const sz of [-1, 1]) {
    black.push(box(0.9, 20, 0.9, BLACK, SX - SW / 2 + 1, 10, sz * (SD / 2 - 1.2)));
    black.push(box(0.9, 20, 0.9, BLACK, SX + SW / 2 - 1, 10, sz * (SD / 2 - 1.2)));
  }
  black.push(box(SW - 2, 1.2, SD - 2, BLACK, SX, 20, 0));
  for (const z of [-SD / 2 + 1.2, SD / 2 - 1.2]) black.push(box(SW - 2, 1.2, 1.2, BLACK, SX, 20, z));
  for (let i = -3; i <= 3; i++) black.push(box(SW - 2, 0.6, 0.6, BLACK, SX, 19.2, i * 4.6));
  black.push(box(0.8, 14, SD - 4, BLACK, SX - SW / 2 + 0.6, 7.5 + SH, 0));                   // the wall behind the screen
  // roof panels over the stage (a flat acoustic roof with a slight pitch)
  black.push(box(SW - 1, 0.4, SD - 1.4, 0x1c1f24, SX, 20.8, 0));
  // spot-light bars on the front truss and delay speaker stacks on both sides
  const spots = [];
  for (let i = -6; i <= 6; i++) { black.push(box(0.9, 0.9, 0.9, 0x23262c, SX + SW / 2 - 2, 18.5, i * 2.4)); spots.push(box(0.5, 0.5, 0.35, 0xffffff, SX + SW / 2 - 1.5, 18.5, i * 2.4)); }
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) black.push(box(2.2, 2.4, 2.2, 0x1c1f24, SX + 2, SH + 1.4 + k * 2.5, s * (SD / 2 + 3)));
  // two tall LED columns on either side of the stage
  const columns = [];
  for (const s of [-1, 1]) {
    black.push(box(2.6, 15, 1.4, BLACK, SX + SW / 2 + 2, 7.5 + SH, s * (SD / 2 + 8)));
    columns.push(box(2.0, 13.6, 0.2, 0xffffff, SX + SW / 2 + 2 + 0.75, 7.6 + SH, s * (SD / 2 + 8)));
  }
  // front of house tower
  steel.push(box(6, 3.2, 5, 0x3a3d46, 20, 1.6, 0), box(7, 0.5, 6, 0x24272d, 20, 3.45, 0));
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) steel.push(box(0.35, 3.5, 0.35, STEEL, 20 + sx * 3.2, 5.2, sz * 2.6));
  steel.push(box(7.4, 0.35, 6.4, 0x2c2f35, 20, 7, 0));

  // promenade: railing, lamp posts, benches, bollards
  const lampHeads = [], lampSpots = [];
  for (let z = -57; z <= 57; z += 3) {
    steel.push(box(0.1, 1.05, 0.1, STEEL, BANK - 0.6, 0.62, z));
    trim.push(box(0.1, 0.1, 3.0, 0xf2efe6, BANK - 0.6, 1.12, z + 1.5));
  }
  for (let z = -54; z <= 54; z += 18) {
    steel.push(cyl(0.1, 0.16, 6.2, 0x30343a, BANK - 5, 3.1, z, 8));
    steel.push(box(0.14, 0.14, 1.6, 0x30343a, BANK - 5 + 0.7, 6.1, z, 0, 0, 0));
    lampHeads.push(box(0.5, 0.2, 0.9, 0xffffff, BANK - 5 + 1.4, 6.05, z));
    lampSpots.push({ x: BANK - 5 + 1.2, y: 0.25, z, r: 10, hy: 6, halo: 0.9 });
    steel.push(box(2.2, 0.45, 0.6, 0x7a6248, BANK - 8, 0.3, z + 8), box(2.2, 0.8, 0.12, 0x7a6248, BANK - 8, 0.8, z + 8.3));
  }
  for (let z = -57; z <= 57; z += 6) steel.push(cyl(0.2, 0.22, 0.7, 0x2d3036, BANK - 2.4, 0.45, z, 8));

  // jetty to the barges and the piles under it
  const JX0 = BANK + 0.5, JX1 = BANK + 30;
  ground.push(box(JX1 - JX0, 0.3, 4.4, 0x8a6a48, (JX0 + JX1) / 2, 0.0, 0));
  for (let x = JX0 + 1; x < JX1; x += 4) for (const s of [-1, 1]) steel.push(cyl(0.22, 0.26, 4.2, 0x4a4036, x, -2.0, s * 2.0, 8));
  for (let x = JX0 + 2; x < JX1; x += 6) steel.push(box(0.1, 1.0, 0.1, STEEL, x, 0.6, 2.1), box(0.1, 1.0, 0.1, STEEL, x, 0.6, -2.1));
  trim.push(box(JX1 - JX0, 0.08, 0.1, 0xf2efe6, (JX0 + JX1) / 2, 1.1, 2.1), box(JX1 - JX0, 0.08, 0.1, 0xf2efe6, (JX0 + JX1) / 2, 1.1, -2.1));

  // trees on the lawn strips and a few along the promenade
  const crowns = [], trunks = [];
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
    const x = 0 + i * 5.2, z = s * (33 + random.range(-1.2, 1.2)), r = random.range(2.6, 3.6);
    trunks.push(cyl(0.22, 0.34, 3.2, 0x5a4636, x, 2.1, z, 6));
    crowns.push(ball(r, 0x4f8f3a, x, 5.2 + r * 0.4, z, 1, 1, 0.9, 1), ball(r * 0.7, 0x5da044, x + 0.9, 6 + r * 0.3, z - 0.7, 1));
  }
  for (let z = -48; z <= 48; z += 24) {
    trunks.push(cyl(0.18, 0.28, 2.8, 0x5a4636, BANK - 11, 1.6, z, 6));
    crowns.push(ball(2.2, 0x58a03f, BANK - 11, 4.3, z, 1, 1, 0.9, 1));
  }

  for (const [list, mat] of [[ground, std({ roughness: 0.9 })], [steel, std({ roughness: 0.6, metalness: 0.2 })], [black, std({ roughness: 0.5 })], [trim, std({ roughness: 0.6 })], [crowns, std({ roughness: 0.95 })], [trunks, std({ roughness: 1 })]]) {
    if (list.length) site.add(mesh(merge(list), mat));
  }
  site.add(new THREE.Mesh(merge(lampHeads), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xfff1d6 }), 0xfff0d0, 2.4)));
  site.add(new THREE.Mesh(merge(spots), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xffffff }), 0xcfe2ff, 3.0)));
  site.add(new THREE.Mesh(merge(columns), screenMaterial(1)));

  // the big LED wall behind the stage: a night sky of fireworks over the tower and the words
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(SD - 5, 13.2), screenMaterial(0));
  wall.rotation.y = Math.PI / 2;
  wall.position.set(SX - SW / 2 + 1.1, 7.6 + SH, 0);
  site.add(wall);

  // light on the ground: front-of-stage wash, terraces, promenade lamps, jetty
  site.add(lightPools([{ x: SX + 2, y: 0.2, z: 0, r: 34, hy: 3, halo: 0 }], { power: 0.55, color: 0x9cbcff }));
  site.add(lightPools([{ x: 24, y: 0.2, z: -14, r: 20, halo: 0 }, { x: 24, y: 0.2, z: 14, r: 20, halo: 0 }, { x: 14, y: 0.2, z: 0, r: 20, halo: 0 }], { power: 0.4, color: 0xffe2b8 }));
  site.add(lightPools(lampSpots, { power: 0.7, color: 0xffe0b0 }));
  site.add(lightPools([{ x: JX0 + 10, y: 0.2, z: 0, r: 8, halo: 0 }, { x: JX1 - 6, y: 0.2, z: 0, r: 8, halo: 0 }], { power: 0.5, color: 0xffd9a0 }));

  // ---------- the launch barges out on the river ----------
  const hull = [], deck = [], tubes = [], mast = [], red = [], green = [], work = [];
  for (const bz of [-36, 0, 36]) {
    const bx = BANK + 52;
    hull.push(box(24, 1.7, 8.4, 0x2f3a46, bx, -1.65, bz), box(24.6, 0.25, 8.9, 0x697682, bx, -0.74, bz));
    hull.push(box(1.4, 1.2, 8.6, 0x2f3a46, bx + 12.5, -1.35, bz, 0, 0, 0.5));
    deck.push(box(23.2, 0.12, 7.8, 0x4a4f55, bx, -0.6, bz));
    for (let i = -4; i <= 4; i++) for (let j = -1; j <= 1; j++) tubes.push(cyl(0.34, 0.34, 3.4, 0x2d3036, bx + i * 2.3, 1.1, bz + j * 1.9, 8, 0, 0.14 * j));
    mast.push(cyl(0.12, 0.16, 5, 0x4a4f55, bx - 11, 1.9, bz, 6));
    work.push(box(0.9, 0.35, 0.5, 0xffffff, bx - 11, 4.6, bz));
    red.push(new THREE.SphereGeometry(0.28, 6, 4).translate(bx + 11.6, 0.3, bz - 3.7));
    green.push(new THREE.SphereGeometry(0.28, 6, 4).translate(bx + 11.6, 0.3, bz + 3.7));
  }
  site.add(mesh(merge(hull), std({ roughness: 0.7 })), mesh(merge(deck), std({ roughness: 0.9 })), mesh(merge(tubes), std({ roughness: 0.5, metalness: 0.3 })), mesh(merge(mast), std()));
  site.add(new THREE.Mesh(merge(work), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xffffff }), 0xfff0d0, 3.2)));
  site.add(new THREE.Mesh(merge(red), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xff3a2a }), 0xff2a1a, 3)), new THREE.Mesh(merge(green), glowAtNight(new THREE.MeshStandardMaterial({ color: 0x40ff80 }), 0x30ff70, 3)));
  site.add(lightPools([-36, 0, 36].map((z) => ({ x: BANK + 52, y: -0.5, z, r: 16, halo: 0 })), { power: 0.35, color: 0xffd9a0 }));

  return g;
}

// the picture on the LED screens: 0 = the wide wall, 1 = a narrow side column
function screenMaterial(kind) {
  const w = kind ? 128 : 1024, h = kind ? 768 : 400;
  const tex = canvasTexture(w, h, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#07102a'); sky.addColorStop(0.6, '#17285e'); sky.addColorStop(1, '#3a2a58');
    c.fillStyle = sky; c.fillRect(0, 0, w, h);
    const burst = (x, y, r, col) => {
      c.strokeStyle = col; c.lineWidth = kind ? 2 : 3;
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2;
        c.beginPath(); c.moveTo(x + Math.cos(a) * r * 0.25, y + Math.sin(a) * r * 0.25); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.stroke();
        c.fillStyle = col; c.beginPath(); c.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, kind ? 2 : 3.5, 0, 6.3); c.fill();
      }
    };
    if (kind) { burst(64, 150, 52, '#ffd36a'); burst(64, 420, 56, '#ff5a7a'); burst(64, 650, 50, '#6ad4ff'); return; }
    burst(170, 150, 110, '#ffd36a'); burst(430, 110, 90, '#6ad4ff'); burst(700, 160, 120, '#ff5a7a'); burst(900, 100, 80, '#b48aff');
    // the tower in the middle, and the words
    c.fillStyle = '#0a1330'; c.fillRect(470, 190, 90, 210);
    for (let y = 205; y < 395; y += 14) for (let x = 478; x < 555; x += 14) { c.fillStyle = Math.random() < 0.5 ? '#ffd9a0' : '#5d7bb8'; c.fillRect(x, y, 7, 8); }
    c.fillStyle = '#ffffff'; c.font = '600 52px "Helvetica Neue", Arial, sans-serif'; c.textAlign = 'center';
    c.fillText('SAIGON MARINA IFC', 512, 62);
    c.fillStyle = '#ffd36a'; c.font = '600 26px "Helvetica Neue", Arial, sans-serif';
    c.fillText('FIREWORKS · PHÁO HOA', 512, 380);
  }, { repeat: false });
  const m = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: new THREE.Color(0xffffff), roughness: 0.4, side: THREE.DoubleSide });
  return boostAtNight(m, 0.25, 1.1);
}
