// Cars waiting and people coming and going at the two hotel-and-office fronts on Ton Duc Thang: Le Meridien and The Nexus.
import { vf3, vf8 } from './vinfast.js';
import { MER, NEXUS as NEX, LOTTE as LOT, toWorld } from './d1Frames.js';
import * as THREE from 'three';
import { instances } from './kit.js';
import { sedan, suv } from './cars.js';
import { taxi } from './vehicles.js';
import { lookFor, childLook } from './people.js';
import { playCourtPeople } from './playCourt.js';
import { walkSpot } from './nguyenHue.js';
import { deckYardPeople } from './deckYard.js';
import { metroGardenPeople } from './metroGarden.js';
import { flagQuayPeople } from './flagQuay.js';
import { landingPeople } from './landing.js';
import { ifcSeats } from './harbourCorner.js';
import { pocketSeats } from './pocketGardens.js';

const RY = -0.3416, C = Math.cos(RY), S = Math.sin(RY);
const frame = (X, Z) => (x, z) => [X + x * C + z * S, Z - x * S + z * C];
const HOTEL = toWorld(MER), NEXUS = toWorld(NEX);   // d1Frames.js

const LOTTE = toWorld(LOT);

const ROWF = (x, z) => { const c = Math.cos(-0.253), s = Math.sin(-0.253); return [-230 + x * c + z * s, 139 - x * s + z * c]; };   // tdtrow.js

export function forecourtCars() {
  const g = new THREE.Group(), BAY = 0.31; g.name = 'forecourtCars'; g.userData.noStill = true;
  const at = (f, x, z, y, turn, color) => { const [X, Z] = f(x, z); return { x: X, y, z: Z, ry: RY + turn, color }; };
  const court = (x, z, turn, color) => { const c = Math.cos(-0.35), s = Math.sin(-0.35); return { x: 320 + x * c + z * s, y: 0.21, z: 279 - x * s + z * c, ry: -0.35 + turn, color }; };   // the Opera Residence court
  for (const [parts, list] of [
    [vf3 ?? sedan(), [court(12, -17.4, -Math.PI / 2, 0xe79ab0), at(ROWF, 11.3, 80.6, BAY, 0.089, 0xf2bd12)]],
    [vf8 ?? suv(), [at(HOTEL, 21.6, -3.4, 0.47, Math.PI, 0xf1f1ee), at(LOTTE, 8.6, 84.2, 0.23, 0.063, 0x1f3f78), at(ROWF, 11.3, 74.2, BAY, 0.089, 0x8a1420)]],
    [sedan(), [at(HOTEL, 21.6, 4.6, 0.47, Math.PI, 0x15171b), at(NEXUS, 29.6, 13.2, 0.42, Math.PI, 0xe9e9e6), at(LOTTE, 8.6, 98.6, 0.23, 0.063, 0x1b1d22), at(ROWF, 11.1, 61.4, BAY, 0.089, 0xdfe1e2)]],
    [suv(), [at(NEXUS, 29.6, -4.4, 0.42, Math.PI, 0x23272d), court(9, 17.4, Math.PI / 2, 0x22252b), at(ROWF, 10.9, 49.6, BAY, 0.089, 0x2a3038)]],
    [taxi(), [{ x: -400.9, y: 0.06, z: 552.4, ry: 0.315, color: 0x17b3a6 }, at(HOTEL, 23.4, -13.4, 0.47, Math.PI, 0x17b3a6), court(22.4, 9.5, 0)]],
  ]) for (const { geo, mat, tinted } of parts) g.add(instances(geo, mat, tinted ? list : list.map(({ color, ...p }) => p)));
  return g;
}

export function forecourtPeople(crowd) {
  playCourtPeople(crowd);
  deckYardPeople(crowd);
  metroGardenPeople(crowd);
  flagQuayPeople(crowd);
  landingPeople(crowd);
  let seed = 15300;
  const put = (f, x, z, y, face, pose, extra = {}) => { const [X, Z] = f(x, z), matrix = new THREE.Matrix4().makeRotationY(RY + face).setPosition(X, y, Z), phase = seed; crowd.add(lookFor(seed++, { pose, ...extra }), () => ({ matrix, phase })); };
  const R = Math.PI / 2, plain = { hat: null, backpack: false };   // R faces the road
  // the hotel: two staff at the doors, guests by the cars and in the lobby
  put(HOTEL, 11.6, 3, 0.98, R, 'stand', plain); put(HOTEL, 11.6, -3, 0.98, R, 'stand', plain);
  put(HOTEL, 16.4, 5.4, 0.98, R - 0.5, 'phone'); put(HOTEL, 19.8, -6.6, 0.47, 0.4, 'stand'); put(HOTEL, 19.9, -5.6, 0.47, Math.PI + 0.4, 'stand');
  put(HOTEL, 7.6, -7.8, 0.98, -R, 'stand'); put(HOTEL, 7.8, -9, 0.98, -R, 'crossed');
  // The Nexus: office people under the canopy, on the footway and in the lobby
  put(NEXUS, 24.4, -2.4, 0.42, 0.5, 'stand'); put(NEXUS, 24.9, -1.2, 0.42, Math.PI + 0.5, 'crossed'); put(NEXUS, 22.6, 5.8, 0.42, R, 'phone');
  put(NEXUS, 21.8, -12.6, 0.42, 0, 'stand'); put(NEXUS, 21.6, -11.4, 0.42, Math.PI, 'phone'); put(NEXUS, 15.8, 1.6, 0.58, -R, 'stand'); put(NEXUS, 35.7, 11, 0.42, 0.2, 'phone');
  // walkers along the footway and to the doors: there and back
  const walk = (f, pts, y, start) => {
    const p = pts.map(([x, z]) => f(x, z)), seg = []; let total = 0;
    for (let i = 1; i < p.length; i++) { const L = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); seg.push([p[i - 1], p[i], total, L]); total += L; }
    const matrix = new THREE.Matrix4(), i = seed, speed = 1.15 + (seed % 5) * 0.05;
    crowd.add(lookFor(seed++, { pose: 'walk' }), (t) => {
      let d = (t * speed + start * total) % (2 * total); const back = d > total; if (back) d = 2 * total - d;
      const [a, b, s0, L] = seg.find((q) => d <= q[2] + q[3]) ?? seg.at(-1), k = (d - s0) / L, dx = (b[0] - a[0]) * (back ? -1 : 1), dz = (b[1] - a[1]) * (back ? -1 : 1);
      return { matrix: matrix.makeRotationY(Math.atan2(dx, dz)).setPosition(a[0] + (b[0] - a[0]) * k, y, a[1] + (b[1] - a[1]) * k), phase: t * speed * 4.6 + i };
    });
  };
  walk(NEXUS, [[35.85, -20], [35.95, 19]], 0.42, 0.1); walk(NEXUS, [[36.1, 18], [35.75, -19]], 0.42, 0.9); walk(NEXUS, [[27.2, 6.2], [21.4, 2.2], [21.2, 1.9]], 0.42, 0.3);
  // Lotte: two doormen, guests arriving, people by the pool and the horses
  put(LOTTE, 5.9, 89.4, 0.24, R, 'stand', plain); put(LOTTE, 5.9, 94.4, 0.24, R, 'stand', plain); put(LOTTE, 11.6, 91.6, 0.24, -R, 'phone', plain); put(LOTTE, 11.8, 80.6, 0.24, -0.4, 'stand', plain); put(LOTTE, 11.4, 81.6, 0.24, Math.PI - 0.4, 'crossed');
  put(LOTTE, 30.4, 103.8, 0.18, -2.4, 'phone'); put(LOTTE, 31.4, 103.4, 0.18, -2.2, 'stand');
  // the river walk from the bridge garden past the jetty, both ways, and the jetty itself (world metres)
  const WORLD = (x, z) => [x, z], OUT = [[-207.1, 133.5], [-186.1, 57.5], [-180.1, 36.6], [-177, 29.4], [-175.1, 19.4], [-158.1, -37.6]], IN = [[-205.8, 134], [-184.8, 58], [-178.8, 37], [-175.8, 30], [-173.8, 20], [-156.8, -37]];
  for (const s of [0.08, 0.52, 1.3]) walk(WORLD, OUT, 0.35, s); for (const s of [0.27, 0.8, 1.7]) walk(WORLD, IN, 0.35, s);
  walk(WORLD, [[-187.5, 86.4], [-145.4, 93.6]], 0.44, 0.35);
  put(WORLD, -141, 94.6, 0.44, 1.742, 'stand'); put(WORLD, -140.8, 93.9, 0.44, 1.742, 'phone');
  put(LOTTE, -61.6, 79.8, 0.31, Math.PI / 2, 'stand', plain); put(LOTTE, -61.5, 78.2, 0.31, Math.PI / 2 + 0.3, 'phone', plain); walk(LOTTE, [[-71.5, 112.4], [-66.9, 113.4], [-56.9, 113.4], [-52.3, 110.2]], 0.32, 0.3);
  walk(LOTTE, [[40.5, 44], [40.5, 116]], 0.36, 0.2); walk(LOTTE, [[39.9, 116], [39.9, 45]], 0.36, 0.7); walk(LOTTE, [[37.5, 75.4], [30.2, 75], [25.6, 72.6], [22.4, 70], [16.5, 69.2], [12.4, 71.8], [10.8, 76.4]], 0.27, 0.4);
  // the Opera Residence court: doormen at both lobbies, people arriving, walking through from the river side and by the sign
  const OPERA = (x, z) => { const c = Math.cos(-0.35), s = Math.sin(-0.35); return [320 + x * c + z * s, 279 - x * s + z * c]; };
  put(OPERA, 7.4, -24.6, 0.38, 0, 'stand', plain); put(OPERA, 12.8, -24.6, 0.38, 0, 'stand', plain); put(OPERA, 7.4, 24.6, 0.38, Math.PI, 'stand', plain);
  put(OPERA, 15.6, -20.4, 0.21, 0.6, 'phone', plain); put(OPERA, 3.4, 20.6, 0.21, 2.4, 'stand'); put(OPERA, 4.3, 20.2, 0.21, -1.2, 'crossed'); put(OPERA, 24.6, -3.4, 0.21, -R, 'phone', plain);
  walk(OPERA, [[-48.6, -30], [-52, 10], [-54.6, 46]], 0.2, 0.35); walk(OPERA, [[-54.8, 44], [-52.4, 12], [-49, -26]], 0.2, 0.7); put(OPERA, -50.2, 6.2, 0.2, R, 'phone', plain); put(OPERA, -51.6, 25, 0.2, -R, 'stand');   // the river pavement
  walk(OPERA, [[-57, 40.4], [-64.4, 42.4], [-66, 47.2], [-63.5, 53], [-56, 62]], 0.2, 0.5); put(OPERA, -71.4, 41.2, 0.23, R, 'phone', plain); put(OPERA, -70.6, 40.6, 0.23, -0.4, 'stand'); put(OPERA, -78.4, 49, 0.2, R, 'stand', plain);   // the garden by the courts
  walk(OPERA, [[-44, 1], [-9, 1], [2.6, 4.4], [6, 18], [9.4, 23.4]], 0.24, 0.2); walk(OPERA, [[50, -6.6], [25, -6.6], [21, -17], [11, -23.6]], 0.24, 0.6);
  // The Landmark, the bank and the museum: a doorman, people under the portico and at the stop, visitors in the museum garden, walkers both ways
  put(ROWF, -23.4, 113.4, 0.44, R, 'stand', plain); put(ROWF, -20.6, 117.6, 0.4, 0.5, 'phone', plain); put(ROWF, -19.8, 118.5, 0.4, Math.PI + 0.5, 'stand'); put(ROWF, -19.8, 72, 0.38, -R, 'phone');
  put(ROWF, -18.6, 154.2, 0.38, R, 'stand'); put(ROWF, -18.5, 157, 0.38, R, 'phone', plain); put(ROWF, -46.5, 169.6, 0.37, -R, 'stand'); put(ROWF, -46.3, 171, 0.37, -R, 'crossed', plain); put(ROWF, -27.4, 172.8, 0.15, 0.3, 'phone', plain);
  walk(ROWF, [[-18.9, 66], [-18.9, 142], [-20.1, 149], [-20.1, 188]], 0.38, 0.15); walk(ROWF, [[-20.0, 186], [-20.0, 150], [-18.7, 141], [-18.7, 66]], 0.38, 0.62); walk(ROWF, [[-19.4, 168.6], [-43, 168.6]], 0.16, 0.4); walk(ROWF, [[-19.8, 212], [-19.8, 280]], 0.38, 0.8);
  // 3T: guests on the low chairs (they face each other along the pavement), two people at the door, one looking at the menu
  for (const [z, s] of [[262.9, -1], [262.9, 1], [265.6, 1], [268.3, -1], [268.3, 1]]) put(ROWF, -20.5, z + s * 0.82, 0.38, s > 0 ? Math.PI : 0, 'sit', plain);
  for (const [x, z, s] of [[-27.4, 297.2, -1], [-27.4, 297.2, 1], [-27.4, 303.6, 1], [-33.4, 308.6, -1], [-37.4, 308.6, 1]]) put(ROWF, x, z + s * 0.82, 0.03, s > 0 ? Math.PI : 0, 'sit', plain);   // the red corner cafe
  put(ROWF, -26.6, 283.2, 0.03, -R, 'stand', plain); put(ROWF, -26.4, 284.8, 0.03, -R, 'phone'); put(ROWF, -26.2, 294.6, 0.03, 0.6, 'phone', plain);
  put(ROWF, -21.9, 271.6, 0.36, -R, 'phone', plain); put(ROWF, -21.6, 270.2, 0.36, -R, 'stand'); walk(ROWF, [[-18.9, 284], [-18.9, 214]], 0.38, 0.3);
  // Starbucks at The Waterfront: guests under the umbrellas, inside at the counter, two baristas. World positions printed from waterfrontCafe.js (the city is built after the people).
  const W = -RY;   // a world heading for put(), which adds RY
  [[-197.29, -51.84, 2.88], [-196.88, -53.38, -0.26], [-196.33, -55.63, 2.98], [-196.07, -57.21, -0.16], [-196.82, -64.58, -2.71], [-197.49, -66.03, 0.43]].forEach(([x, z, f], i) => { if (i !== 3) put(WORLD, x, z, 0.18, W + f, 'sit', plain); });
  put(WORLD, -197.98, -56.71, 0.29, W + 1.41 + Math.PI, 'stand', plain); put(WORLD, -197.77, -61.05, 0.29, W + 1.69 + Math.PI, 'phone', plain); put(WORLD, -198.92, -58.41, 0.29, W + 1.48, 'stand', plain); put(WORLD, -198.97, -61.33, 0.29, W + 1.73, 'stand', plain);
  // the Hilton: two staff at the doors, guests by the car and at the desk
  put(WORLD, -405.5, 549.6, 0.31, W + 1.93, 'stand', plain); put(WORLD, -403.6, 555.4, 0.31, W + 1.93, 'stand', plain); put(WORLD, -404.1, 551.4, 0.31, W + 2.6, 'phone', plain); put(WORLD, -403.6, 550.6, 0.31, W - 0.6, 'stand', plain);
  // Nguyễn Huệ walking street, the park behind the Majestic, and doormen at the hotels on the river road
  for (const [b, w, s] of [[-3.6, 0, 0.2], [-3.2, 0, 1.1], [2.65, 1, 0.5], [3.1, 1, 1.5], [2.85, 0, 1.9]]) { const q = [-306, -260, -220, -188].map((k, i) => walkSpot(k, b + (i % 2 ? 0.5 : 0))); walk(WORLD, w ? q : q.reverse(), 0.08, s); }
  for (const [i, s, d, pose] of [[0, 1, -0.5, 'sit'], [0, 1, 0.5, 'sit'], [1, -1, 0.3, 'sit'], [2, 1, -0.4, 'sit'], [3, -1, 0.5, 'sit'], [3, -1, -0.4, 'sit']]) { const [x, z] = walkSpot(-298 + i * 20.5 + d, s * 4.55), [p, q] = walkSpot(-298 + i * 20.5 + d, 0); put(WORLD, x, z, 0.07, W + Math.atan2(p - x, q - z), pose, plain); }
  for (const [b, w, s, from, to] of [[-3.4, 0, 0.3, -160, -92], [2.8, 1, 1.2, -158, -94], [0.4, 0, 0.7, -64, -16], [2.6, 1, 1.7, -62, -15], [-1.5, 1, 0.1, 0, 48]]) { const q = [from, (from + to) / 2, to].map((k, i) => walkSpot(k, b + (i % 2 ? 0.5 : 0))); walk(WORLD, w ? q : q.reverse(), 0.08, s); }
  for (const [a, s, pose] of [[-150.5, 1, 'sit'], [-129, -1, 'sit'], [-53.5, 1, 'sit'], [-52.6, 1, 'sit'], [30, -1, 'sit']]) { const [x, z] = walkSpot(a, s * 4.55), [p, q] = walkSpot(a, 0); put(WORLD, x, z, 0.07, W + Math.atan2(p - x, q - z), pose, plain); }
  // guests under the parasols at IFC One Saigon
  ifcSeats().forEach(([x, z, ry], i) => { if ([1, 4, 7, 9, 12, 15].includes(i)) return; const matrix = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0.04, z), phase = 40 + i; crowd.add(lookFor(23210 + i, { pose: 'sit', ...plain }), () => ({ matrix, phase })); });
  pocketSeats().forEach(([x, z, ry], i) => { const matrix = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0.02, z), phase = 60 + i; crowd.add(lookFor(23240 + i, { pose: 'sit', ...plain }), () => ({ matrix, phase })); });
  // families watching the jets
  for (const [a, b, kid] of [[-250, -2.75, 1], [-249.2, -3.15, 0], [-240, 2.7, 0], [-239.3, 2.65, 1], [-128, 2.75, 1], [-127.2, 3.1, 0], [-120, -2.8, 0]]) { const [x, z] = walkSpot(a, b), [p, q] = walkSpot(a, 0); crowd.add(kid ? childLook(23010 - Math.round(a)) : lookFor(23010 - Math.round(a), { pose: 'phone', ...plain }), ((matrix, phase) => () => ({ matrix, phase }))(new THREE.Matrix4().makeRotationY(Math.atan2(p - x, q - z)).setPosition(x, 0.08, z), -a)); }
  // Hàm Nghi corner: people passing the Customs House and the round tower
  walk(WORLD, [[-368.8, 948], [-369.4, 970], [-370, 992]], 0.08, 0.4); walk(WORLD, [[-375.9, 990], [-375.6, 970], [-375.2, 950]], 0.08, 1.3); walk(WORLD, [[-462, 1063.5], [-436, 1064.5], [-410, 1065.5]], 0.08, 0.8); walk(WORLD, [[-394, 1056], [-392, 1070], [-394, 1086]], 0.08, 1.6);
  put(WORLD, -596.9, 986.5, 0.02, W + 1.6, 'sit', plain); put(WORLD, -590.95, 986.8, 0.02, W - 1.6, 'sit', plain); put(WORLD, -587.9, 987.1, 0.02, W + 1.6, 'sit', plain); put(WORLD, -600.5, 985.6, 0.05, W + 3, 'stand', plain);
  walk(WORLD, [[-503, 929], [-520, 947], [-535, 964]], 0.08, 0.5); walk(WORLD, [[-618, 985.4], [-640, 983.5], [-656, 982.6]], 0.08, 1.2);
  { const [x, z] = walkSpot(-305, 1.2), [p, q] = walkSpot(-305, 2.6); put(WORLD, x, z, 0.08, W + Math.atan2(p - x, q - z), 'stand', plain); put(WORLD, p, q, 0.08, W + Math.atan2(x - p, z - q), 'phone', plain); }
  put(WORLD, -350.2, 775.6, 0.34, W + 1.2, 'stand', plain); put(WORLD, -342.4, 687.2, 0.33, W + 1.5, 'stand', plain); put(WORLD, -340.8, 661.6, 0.18, W + 1.5, 'stand', plain);
  put(WORLD, -413.4, 537.2, 0.43, W + R, 'stand', plain); put(WORLD, -413.5, 539.3, 0.43, W + R, 'stand', plain); put(WORLD, -411.5, 537.4, 0.43, W - R, 'stand', plain);
  // the Renaissance: two doormen on the step, a guest arriving, two in the lobby
  const REN = (x, z) => { const c = Math.cos(1.5), s = Math.sin(1.5); return [-351.5 + x * c + z * s, 627.2 - x * s + z * c]; }, RF = W + 1.5;
  put(REN, 18.8, 2.6, 0.31, RF + R, 'stand', plain); put(REN, 18.8, -2.6, 0.31, RF + R, 'stand', plain); put(REN, 20.6, 0.6, 0.21, RF - R, 'stand', plain); put(REN, 15.7, -3.6, 0.48, RF + 0.4, 'phone', plain); put(REN, 16.0, -4.6, 0.48, RF + 0.4, 'stand', plain);
  // inside the two corner cafes: guests at the window tables, one barista behind each counter
  for (const u of [-7.8, -5.2, 2.6, 5.2]) for (const e of u === 2.6 ? [1] : [-1, 1]) put(ROWF, -31.45, 284 - u + e * 0.72, 0.34, e > 0 ? Math.PI : 0, 'sit', plain);
  put(ROWF, -33.65, 286.2, 0.34, R, 'stand', plain);
  for (const u of [-4.25, 0.95, 3.55]) for (const e of u === 0.95 ? [-1] : [-1, 1]) put(ROWF, -31.45, 300.05 - u + e * 0.72, 0.34, e > 0 ? Math.PI : 0, 'sit', plain);
  put(ROWF, -37.85, 301.2, 0.34, R, 'stand', plain);
  walk(HOTEL, [[31.8, -15], [32.2, 30]], 0.45, 0.6); walk(HOTEL, [[27, 9.4], [18.6, 9.4]], 0.47, 1.2);
}
