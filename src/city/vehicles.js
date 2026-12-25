// Cars, a bus, a small truck and motorbikes. The bánh mì truck is in xeLam.js.
// Each model is a list of parts; "tinted" parts take a colour per copy.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { skin } from './carbody.js';
import { cabinGlass, darkGlass, seat, wheelOf } from './cabinglass.js';
import { v3, box, cyl, rod, ball, merge, mesh, solid, canvasTexture, paint } from './kit.js';
import { soft, orb, profile, hull } from './shape3d.js';
import { wheel, gloss, glass, sedan, headlight, taillight } from './cars.js';

import { glowAtNight } from './paint.js';
import { lightPools } from './glow.js';

export { sedan, suv } from './cars.js';
// bus side windows: the saloon lights are on after dark
const saloon = glowAtNight(glass.clone(), 0xffd8a0, 0.42);
// behind the lit glass: bright ceiling, dimmer toward the floor, seat backs, and the heads and shoulders of passengers in some of the seats
saloon.onBeforeCompile = (s) => {
  s.vertexShader = 'varying vec3 vIn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvIn = position;');
  s.fragmentShader = 'varying vec3 vIn;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `{
    float along = vIn.z > -4.3 ? vIn.z + sign(vIn.x) * 0.2 : vIn.x * 1.3 + 40.0, u = (fract(along / 0.78) - 0.5) * 0.78, y = vIn.y, soft = 0.035;
    float seat = (1.0 - smoothstep(0.17, 0.17 + soft, abs(u))) * (1.0 - smoothstep(1.5, 1.5 + soft, y));
    float lit = mix(0.28, 0.8, smoothstep(1.2, 2.35, y)) + 0.7 * smoothstep(2.34, 2.42, y) * (1.0 - smoothstep(2.46, 2.5, y));
    totalEmissiveRadiance *= lit * (1.0 - 0.72 * seat);
  }`);
};
saloon.customProgramCacheKey = () => 'busSaloon';

// trim shares the cars' clean material: the painted-metal one scatters white paint chips that read as snow on black parts
const TRIMMAT = solid;
const W = 0xffffff;
const GLASS = 0x5d86a8, DARK = 0x1d1f23, TRIM = 0x34373d, CHROME = 0xc9ced4, LAMP = 0xfff6d0, RED = 0xd8342a;

function plate(z, y, back) {
  return [box(0.42, 0.13, 0.03, 0xf4f4f0, 0, y, z), box(0.3, 0.035, 0.01, DARK, 0, y, z + (back ? -0.016 : 0.016))];
}

export function taxi() {
  const parts = sedan();
  const sign = canvasTexture(256, 96, (c) => {
    c.fillStyle = '#ffd234';
    c.fillRect(0, 0, 256, 96);
    c.fillStyle = '#1c1c1c';
    c.font = 'bold 68px system-ui';
    c.textAlign = 'center';
    c.fillText('TAXI', 128, 72);
  }, { repeat: false });
  parts.push({ geo: new THREE.BoxGeometry(0.56, 0.17, 0.15).translate(0, 1.585, -0.25), mat: new THREE.MeshStandardMaterial({ map: sign, emissiveMap: sign, emissive: 0xffffff, emissiveIntensity: 0.25 }) });
  return parts;
}

// everything of one material in one geometry; pieces without a colour of their own get `color`
const gather = (list, color = 0xffffff) => mergeGeometries(list.map((g) => { const q = (g.attributes.color ? g : paint(g, color)); const f = q.index ? q.toNonIndexed() : q; f.deleteAttribute('uv'); return f; }));

// a modern low-floor electric city bus (9 m): one smooth shell, black glass band flush with the sides, a tall curved windscreen in a black
// mask, two glazed double doors on the kerb side, roof battery housings behind a fairing, slim lamps and an amber route board
export function bus() {
  const H = 2.98, SILL = 0.3, HW = 1.23, HL = 4.55, R = 0.48, AX = [2.75, -2.7], K = -1;                    // K: the kerb side
  const outline = [[0, HL], [0.6, HL - 0.03], [0.95, HL - 0.12], [HW - 0.06, HL - 0.36], [HW, HL - 0.75], [HW, 2], [HW, 0], [HW, -2], [HW, -HL + 0.5], [HW - 0.05, -HL + 0.2], [1.0, -HL + 0.05], [0.6, -HL], [0, -HL]];
  const Y = [SILL, 0.36, 0.55, 0.75, 0.95, 1.12, 1.24, 1.6, 2.0, 2.4, 2.56, 2.7, 2.82, 2.9, 2.95, H];
  const inset = (y, z, nz) => { const round = 0.13 * Math.max(0, (y - 2.74) / (H - 2.74)) ** 2.4 + 0.03 * Math.max(0, (0.5 - y) / 0.2) ** 2, f = Math.max(0, nz) ** 3; return round + 0.012 * Math.max(0, (y - 1.2) / 1.7) * (1 - f) + f * 0.2 * Math.max(0, (y - 1.0) / 2) ** 1.8; };
  const POSTS = [3.55, 2.2, 0.85, -0.5, -1.85, -3.2], arches = AX.map((z) => ({ z, y: R, r: R + 0.09 }));
  const kind = (z, y, nz) => {
    if (y < 0.36) return 'trim';
    if (nz > 0.5) return y > 1.0 && y < 2.82 ? 'screen' : 'paint';
    if (nz < -0.6) return y > 1.6 && y < 2.56 ? 'glass' : 'paint';
    return y > 1.24 && y < 2.56 && z > -4.2 ? 'glass' : 'paint';
  };
  const body = skin({ outline, rows: () => Y, inset, arches, sill: SILL, crown: 0.05, kind, cols: [[-4.2], ...POSTS.map((z) => [z])] });
  const { patch, at, sAt: S, L } = body;
  const painted = [body.geos.paint], windows = [body.geos.glass], black = [body.geos.screen], trim = [body.geos.trim], lampsF = [], lampsB = [];
  for (const k of [-1, 1]) {
    // glass joints and an opening pane line in each window
    for (const z of POSTS) if (z < 3.5) black.push(patch(S(z) - 0.035, S(z) + 0.035, 1.24, 2.56, 0.004, k, 0x07090a, 1, 6));
    trim.push(patch(S(3.2), S(-4.1), 2.12, 2.135, 0.005, k, 0x3a4046, 20, 1), patch(S(3.6), S(-4.2), 1.225, 1.245, 0.005, k, 0x101214, 20, 1));
    // front mask, lamps in it, bumper line, wipers' cowl
    black.push(patch(0, S(4.1), 0.84, 1.13, 0.006, k, 0x07090a, 12, 3), patch(0, S(4.12), 2.6, 2.83, 0.006, k, 0x07090a, 12, 2));
    lampsF.push(patch(0.6, 1.06, 0.99, 1.015, 0.013, k, 0xffffff, 8, 1), patch(0.64, 0.79, 0.87, 0.95, 0.013, k, 0xffffff, 4, 2), patch(0.84, 0.99, 0.87, 0.95, 0.013, k, 0xffffff, 4, 2));
    trim.push(patch(0, S(3.5), 0.52, 0.535, 0.004, k, 0x16181a, 12, 1), patch(0, 0.62, 0.36, 0.48, 0.006, k, 0x14171a, 8, 2));
    // swoosh of white along the skirt, over the wheels
    trim.push(patch(S(3.7), S(-4.3), (t) => 1.02 + 0.06 * Math.sin(t * 5), (t) => 1.06 + 0.12 * t + 0.06 * Math.sin(t * 5), 0.004, k, 0xf4f4ee, 40, 1));
    // skirt panel joints
    for (const z of [1.7, 0.6, -0.5, -1.6, -3.7]) trim.push(patch(S(z) - 0.005, S(z) + 0.005, 0.38, 1.0, 0.003, k, 0x16181a, 1, 6));
    // tail: lamp stack, engine louvres
    lampsB.push(patch(L - 1.12, L - 0.98, 0.82, 1.34, 0.01, k, 0xffffff, 3, 5), patch(L - 1.0, L - 0.86, 2.62, 2.68, 0.012, k, 0xffffff, 3, 1));
    black.push(patch(L - 1.18, L - 0.92, 0.76, 1.4, 0.005, k, 0x14090a, 3, 5));
    for (let i = 0; i < 6; i++) trim.push(patch(L - 0.72, L, 0.7 + i * 0.075, 0.735 + i * 0.075, 0.006, k, 0x16181a, 6, 1));
    // arms with mirrors hanging ahead of the screen
    const m = at(S(4.2), 2.72, k); trim.push(rod(v3(...m), v3(k * 1.36, 2.7, 4.72), 0.028, 0.028, DARK, 8), rod(v3(k * 1.36, 2.7, 4.72), v3(k * 1.38, 2.52, 4.76), 0.024, 0.024, DARK, 8), soft(0.2, 0.42, 0.12, 0.05, DARK, k * 1.38, 2.32, 4.76));
    black.push(box(0.15, 0.34, 0.006, 0x5d6d78, k * 1.38, 2.32, 4.695));
    for (const a of arches) {
      trim.push(body.flare(a, a.r - 0.01, a.r + 0.05, 0.02, k, 0x1a1c1f), ...wheel(k * (HW - 0.17), R, a.z, R, 0.3));
      trim.push(paint(new THREE.CircleGeometry(a.r, 24, 0, Math.PI).rotateY(k * Math.PI / 2).translate(k * (HW - 0.42), R, a.z), 0x08090a), paint(new THREE.CylinderGeometry(a.r - 0.01, a.r - 0.01, 0.4, 24, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).translate(k * (HW - 0.22), R, a.z), 0x08090a));
    }
    for (const z of [3.9, 0.6, -3.9]) lampsB.length && trim.push(patch(S(z) - 0.05, S(z) + 0.05, 0.6, 0.64, 0.008, k, 0xffa428, 2, 1));
  }
  // two double doors, glass almost to the step
  for (const z of [3.78, 0.2]) {
    const a = S(z + 0.6) , b = S(z - 0.6), m = (a + b) / 2;
    black.push(patch(a, b, 0.36, 2.58, 0.01, K, 0x07090a, 6, 8));
    windows.push(patch(a + 0.07, m - 0.03, 0.5, 2.48, 0.016, K, 0x3a4c58, 3, 8), patch(m + 0.03, b - 0.07, 0.5, 2.48, 0.016, K, 0x3a4c58, 3, 8));
    for (const s of [m - 0.075, m + 0.075]) trim.push(rod(v3(...at(s, 0.95, K, 0.045)), v3(...at(s, 1.75, K, 0.045)), 0.013, 0.013, 0xf2c230, 8));
  }
  // route board (amber lines, no real route), kerb-side board, wipers, plates
  const nose = (y, off = 0.02) => at(0, y)[2] + off;
  trim.push(box(0.34, 0.12, 0.008, 0xffb028, -0.62, 2.715, nose(2.715)), box(0.92, 0.045, 0.008, 0xffb028, 0.16, 2.745, nose(2.745)), box(0.62, 0.035, 0.008, 0xffb028, 0.01, 2.68, nose(2.68)));
  for (const [x, l] of [[-0.75, 0.85], [0.12, 0.8]]) trim.push(rod(v3(x, 1.16, nose(1.16, 0.03)), v3(x + l * 0.8, 1.58, nose(1.58, 0)), 0.014, 0.011, DARK, 6), rod(v3(x + l * 0.42, 1.33, nose(1.33, 0.02)), v3(x + l * 1.05, 1.74, nose(1.74, -0.03)), 0.011, 0.011, DARK, 6));
  trim.push(...plate(nose(0.68, 0.01), 0.68, false), ...plate(-HL - 0.012, 0.6, true), box(HW * 1.7, 0.2, HL * 1.9, 0x0b0c0d, 0, 0.42, 0));
  // roof: a painted fairing down each side, battery boxes and the air conditioner between, with vents
  for (const k of [-1, 1]) painted.push(soft(0.07, 0.24, 6.6, 0.03, W, k * 0.94, 3.08, -0.5));
  for (const [z, l] of [[1.7, 1.7], [-0.4, 2.1], [-2.6, 1.9]]) {
    trim.push(soft(1.7, 0.2, l, 0.05, 0xdfe3e4, 0, 3.1, z));
    for (let i = 0; i < 6; i++) trim.push(box(1.2, 0.012, 0.05, 0x8d959a, 0, 3.203, z - l * 0.32 + i * l * 0.13));
  }
  return [{ geo: gather(painted, W), mat: gloss, tinted: true }, { geo: gather(windows, 0x2b3a45), mat: saloon }, { geo: gather(black, 0x2b3a45), mat: glass }, { geo: gather(trim, 0x1a1c1f), mat: TRIMMAT }, { geo: gather(lampsF), mat: headlight }, { geo: gather(lampsB), mat: taillight }];
}

// a light delivery lorry: a cab-over cab with a raked screen and rounded corners, chassis with tank and guards, and a ribbed box body
const TRUCKCAB = darkGlass(glass);
export function truck() {
  const F = 2.82, HW = 0.98, R = 0.42, AX = 1.95;
  const outline = [[0, F], [0.5, F - 0.02], [0.78, F - 0.1], [HW - 0.03, F - 0.3], [HW, F - 0.55], [HW, 1.6], [HW, 1.05], [HW - 0.05, 0.94], [0.7, 0.9], [0, 0.9]];
  const Y = [0.44, 0.52, 0.7, 0.9, 1.1, 1.26, 1.36, 1.44, 1.75, 2.05, 2.14, 2.24, 2.32, 2.36];
  const inset = (y, z, nz) => { const f = Math.max(0, nz) ** 2, u = Math.max(0, (y - 1.36) / 1); return f * (0.3 * u + 0.03 * Math.max(0, (0.6 - y) / 0.16)) + (1 - f) * 0.075 * u + 0.09 * Math.max(0, (y - 2.18) / 0.18) ** 2.2; };
  const arches = [{ z: AX, y: R, r: R + 0.08 }];
  const body = skin({ outline, rows: () => Y, inset, arches, sill: 0.44, crown: 0.05, cols: [[1.12], [1.22], [2.36]], kind: (z, y, nz) => (y < 0.52 ? 'trim' : nz > 0.55 && y > 1.36 && y < 2.14 ? 'glass' : Math.abs(nz) < 0.4 && y > 1.36 && y < 2.14 && z > 1.22 && z < 2.36 ? 'glass' : 'paint') });
  const { patch, at, sAt: S } = body, nose = (y) => at(0, y)[2];
  const painted = [body.geos.paint], windows = [body.geos.glass], black = [], lampsF = [], lampsB = [];
  const trim = [body.geos.trim, box(0.5, 0.2, 5.3, 0x1a1c1f, 0, 0.62, -0.15), soft(0.34, 0.34, 0.8, 0.07, 0x7b8288, 0.72, 0.55, 0.3), soft(0.3, 0.3, 0.5, 0.03, 0x22252a, -0.74, 0.56, 0.35),
    soft(2.05, 1.85, 3.5, 0.06, 0xf0f1ee, 0, 1.78, -1.05), box(2.075, 0.26, 3.3, 0x2f86c9, 0, 1.5, -1.05), box(2.0, 0.09, 0.05, 0x8c939a, 0, 2.66, -2.83), box(2.0, 0.09, 0.05, 0x8c939a, 0, 0.9, -2.83), box(0.02, 1.7, 0.02, 0x70777d, 0, 1.78, -2.805),
    box(1.9, 0.09, 0.09, 0x22252a, 0, 0.5, -2.72), ...plate(nose(0.6) + 0.02, 0.6, false), ...plate(-2.78, 0.66, true)];
  for (const k of [-1, 1]) {
    black.push(patch(0, 0.62, 1.0, 1.2, 0.006, k, 0x0c0e10, 8, 2), patch(0, 0.55, 0.62, 0.74, 0.006, k, 0x0c0e10, 6, 2), patch(0.6, 1.0, 0.8, 1.0, 0.006, k, 0x14181b, 8, 3));
    lampsF.push(patch(0.63, 0.96, 0.845, 0.96, 0.012, k, 0xffffff, 6, 2));
    trim.push(patch(0, 0.58, 1.09, 1.11, 0.012, k, CHROME, 8, 1), patch(1.03, 1.13, 0.84, 0.96, 0.01, k, 0xffa428, 3, 1));
    for (const z of [1.16, 2.42]) trim.push(patch(S(z) - 0.005, S(z) + 0.005, z > 2 ? 0.95 : 0.6, 1.34, 0.003, k, 0x16181a, 1, 6));
    black.push(patch(S(1.42) - 0.07, S(1.42) + 0.07, 1.14, 1.18, 0.012, k, 0x0c0e10, 3, 1));
    const a = at(S(2.5), 1.5, k), b = at(S(2.5), 2.1, k), m = v3(k * 1.2, 1.82, 2.72);
    trim.push(rod(v3(...a), m, 0.014, 0.014, DARK, 6), rod(v3(...b), m, 0.014, 0.014, DARK, 6), soft(0.17, 0.32, 0.07, 0.03, DARK, k * 1.21, 1.82, 2.73));
    black.push(box(0.13, 0.27, 0.005, 0x5d6d78, k * 1.21, 1.82, 2.69));
    trim.push(...wheel(k * 0.85, R, AX, R, 0.24), ...wheel(k * 0.88, R, -1.7, R, 0.22), ...wheel(k * 0.62, R, -1.7, R, 0.22), body.flare(arches[0], arches[0].r - 0.01, arches[0].r + 0.04, 0.012, k, 0x1a1c1f));
    trim.push(paint(new THREE.CircleGeometry(R + 0.07, 20, 0, Math.PI).rotateY(k * Math.PI / 2).translate(k * 0.68, R, AX), 0x08090a));
    // ribs, top and bottom rails, door rods and hinges, side guard, mud flap
    for (let z = -2.55; z <= 0.5; z += 0.34) trim.push(box(0.025, 1.74, 0.05, 0xd6dad8, k * 1.032, 1.78, z));
    trim.push(box(0.07, 0.07, 3.5, 0x8c939a, k * 1.02, 2.68, -1.05), box(0.07, 0.07, 3.5, 0x8c939a, k * 1.02, 0.88, -1.05));
    for (const x of [0.25, 0.72]) trim.push(cyl(0.018, 0.018, 1.76, 0x9aa0a6, k * x, 1.78, -2.83, 6));
    trim.push(box(0.05, 0.16, 0.04, DARK, k * 0.11, 1.55, -2.85), ...[1.15, 1.76, 2.37].map((y) => box(0.05, 0.12, 0.05, 0x6f767d, k * 0.98, y, -2.84)));
    for (const y of [0.42, 0.62]) trim.push(box(0.03, 0.05, 1.1, 0xb9c0c5, k * 0.98, y, -0.55)); trim.push(box(0.03, 0.4, 0.05, 0x55595e, k * 0.97, 0.66, -0.1), box(0.03, 0.4, 0.05, 0x55595e, k * 0.97, 0.66, -1.0), box(0.4, 0.4, 0.02, DARK, k * 0.76, 0.42, -2.25));
    lampsB.push(box(0.26, 0.1, 0.05, 0xffffff, k * 0.78, 0.62, -2.76));
  }
  for (const [x, l] of [[-0.6, 0.6], [0.08, 0.6]]) trim.push(rod(v3(x, 1.38, nose(1.38) + 0.03), v3(x + l, 1.62, nose(1.62) + 0.0), 0.011, 0.009, DARK, 6));
  painted.push(soft(1.7, 0.34, 0.6, 0.14, W, 0, 2.48, 1.2));                                           // the wind deflector up to the box
  return [{ geo: gather(painted, W), mat: gloss, tinted: true }, { geo: gather([...windows, ...black], 0x2b3a45), mat: TRUCKCAB }, { geo: gather(trim, 0x1a1c1f), mat: TRIMMAT }, { geo: gather(lampsF), mat: headlight }, { geo: gather(lampsB), mat: taillight }];
}

// the small step-through motorbike that fills Saigon's streets
// a scooter wheel on its axle at (0, 0.305, z): tyre, rim, hub, brake disc and five split spokes
const thin = (z) => {
  const lathe = (pts, seg, color) => paint(new THREE.LatheGeometry(pts.map(([r, x]) => new THREE.Vector2(r, x)), seg).rotateZ(-Math.PI / 2).translate(0, 0.305, z), color);
  const list = [
    lathe([[0.2, -0.042], [0.245, -0.056], [0.288, -0.044], [0.303, -0.018], [0.303, 0.018], [0.288, 0.044], [0.245, 0.056], [0.2, 0.042]], 30, 0x1a1a1c),   // tyre
    lathe([[0.202, -0.044], [0.212, -0.049], [0.196, -0.036], [0.182, 0], [0.196, 0.036], [0.212, 0.049], [0.202, 0.044]], 28, 0xc3c8cd),                   // rim
    cyl(0.05, 0.05, 0.13, 0x6a6e74, 0, 0.305, z, 14, 0, Math.PI / 2), cyl(0.022, 0.022, 0.15, CHROME, 0, 0.305, z, 10, 0, Math.PI / 2),
    cyl(0.108, 0.108, 0.006, 0x9da3a9, 0.034, 0.305, z, 24, 0, Math.PI / 2), cyl(0.07, 0.07, 0.008, 0x2b2d31, 0.034, 0.305, z, 18, 0, Math.PI / 2),         // brake disc
  ];
  for (let i = 0; i < 5; i++) for (const lean of [-0.16, 0.16]) {   // five split spokes
    const a = (i / 5) * Math.PI * 2, b = a + lean;
    list.push(rod(v3(0, 0.305 + Math.cos(a) * 0.04, z + Math.sin(a) * 0.04), v3(0, 0.305 + Math.cos(b) * 0.19, z + Math.sin(b) * 0.19), 0.015, 0.011, 0xaeb4ba, 6));
  }
  return list;
};
// one wheel centred on its axle, for a scooter whose wheels turn (Play); it sits at y 0.305, z 0.65 (front) and -0.6 (back)
export const MOTORBIKE_WHEELS = [0.65, -0.6];
export function motorbikeWheel() {
  return { geo: merge(thin(0)).translate(0, -0.305, 0), mat: TRIMMAT };
}
// both wheels as one still part { geo, mat }, for the Vespa (vespa.js) in traffic and parked rows: vespa() has no wheels of its own
// (the Play bike draws its own, turning ones), so a bike built only from vespa() rolled on the road with nothing under it
export function motorbikeWheelPair() {
  return { geo: merge(MOTORBIKE_WHEELS.flatMap(thin)), mat: TRIMMAT };
}
// wheels: false leaves the two wheels out, so they can be drawn on their own and turned
export function motorbike({ wheels = true } = {}) {
  const fender = (z, a0, a1) => paint(new THREE.TorusGeometry(0.34, 0.055, 6, 14, a1 - a0).rotateZ(a0).rotateY(-Math.PI / 2).scale(1.7, 1, 1).translate(0, 0.305, z), W);
  const painted = [
    fender(0.65, 0.5, 2.5), fender(-0.6, 1.1, 2.6),
    // leg shield, rear body and headlamp shell, each moulded in one piece
    hull([[0.17, 0.35, 0.55, 0.08, 2.6], [0.29, 0.37, 0.9, 0.16, 3.4], [0.4, 0.6, 0.98, 0.17, 3], [0.5, 0.78, 0.96, 0.08, 2.2]], W, 18, 3),
    hull([[0.0, 0.38, 0.5, 0.06], [-0.18, 0.42, 0.75, 0.135, 3.2], [-0.48, 0.6, 0.815, 0.148, 2.8], [-0.8, 0.68, 0.84, 0.115, 2.6], [-0.98, 0.73, 0.82, 0.035, 2]], W, 18, 3),
    hull([[0.36, 0.95, 1.05, 0.07], [0.46, 0.91, 1.085, 0.128, 2.6], [0.56, 0.925, 1.06, 0.105, 2.4], [0.61, 0.96, 1.02, 0.045, 2]], W, 18, 3),
  ];
  const trim = [
    ...(wheels ? MOTORBIKE_WHEELS.flatMap(thin) : []),
    ...[-0.075, 0.075].map((x) => rod(v3(x, 0.31, 0.65), v3(x, 0.98, 0.47), 0.026, 0.026, CHROME)),
    hull([[-0.02, 0.79, 0.845, 0.05, 2.4], [-0.14, 0.785, 0.875, 0.118, 3], [-0.42, 0.79, 0.866, 0.122, 3], [-0.64, 0.8, 0.876, 0.11, 3], [-0.72, 0.82, 0.86, 0.045, 2]], DARK, 16, 3),
    box(0.3, 0.05, 0.34, TRIM, 0, 0.36, 0.14),
    // chain case, side stand, footpegs and the front brake drum
    soft(0.035, 0.1, 0.62, 0.016, 0x3a3d42, -0.105, 0.31, -0.35), rod(v3(0.09, 0.28, -0.14), v3(0.2, 0.03, -0.24), 0.013, 0.012, TRIM, 6),
    rod(v3(-0.2, 0.3, 0.02), v3(0.2, 0.3, 0.02), 0.016, 0.016, TRIM, 8), cyl(0.085, 0.085, 0.05, 0x6c7076, -0.06, 0.305, 0.65, 14, 0, Math.PI / 2),
    ...[-0.11, 0.11].map((x) => orb(0.028, 0.02, 0.03, 0xffa428, x, 0.93, 0.545, 8)),
    ...[-0.1, 0.1].map((x) => orb(0.028, 0.022, 0.025, 0xffa428, x, 0.77, -0.965, 8)),
    soft(0.2, 0.22, 0.32, 0.07, 0x6c7076, 0, 0.35, -0.06),
    cyl(0.055, 0.045, 0.62, CHROME, 0.17, 0.33, -0.52, 10, Math.PI / 2 - 0.1),
    ...[-0.14, 0.14].map((x) => rod(v3(x, 0.34, -0.6), v3(x * 0.8, 0.72, -0.72), 0.022, 0.022, CHROME)),
    box(0.56, 0.035, 0.035, TRIM, 0, 1.07, 0.43), ...[-0.3, 0.3].map((x) => cyl(0.026, 0.026, 0.12, DARK, x, 1.07, 0.43, 8, 0, Math.PI / 2)),
    ...[-0.26, 0.26].flatMap((x) => [rod(v3(x * 0.8, 1.08, 0.43), v3(x * 1.2, 1.24, 0.4), 0.008, 0.008, CHROME), orb(0.048, 0.032, 0.012, TRIM, x * 1.22, 1.26, 0.4, 8)]),
    box(0.19, 0.12, 0.015, 0xf4f4f0, 0, 0.65, -0.99, 0, -0.2), box(0.12, 0.025, 0.006, DARK, 0, 0.66, -1.0, 0, -0.2),
    box(0.24, 0.025, 0.2, TRIM, 0, 0.87, -0.78),
  ];
  const lampF = orb(0.075, 0.065, 0.04, LAMP, 0, 0.99, 0.6, 12), lampB = soft(0.13, 0.06, 0.05, 0.02, RED, 0, 0.79, -0.99);   // own parts: they glow at night
  return [{ geo: merge(painted), mat: gloss, tinted: true }, { geo: merge(trim), mat: TRIMMAT }, { geo: lampF, mat: headlight }, { geo: lampB, mat: taillight }];
}

