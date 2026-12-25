// The small area that is built in full detail: the Thủ Thiêm bank under the
// Ba Son tower. Metres, x = east, z = south. Taken from OpenStreetMap and the
// satellite view.
import { inside, distToLine } from './kit.js';

export const EDGE = [[216, -52], [188, -4], [166, 38], [140, 105], [128, 123], [97, 185], [86, 200], [73, 216], [65, 232], [61, 246], [67, 257], [76, 266], [78, 271], [74, 277]];
export const ZONE = [...EDGE, [340, 277], [340, -52]];
export const BOUNDS = { x0: 40, x1: 340, z0: -60, z1: 290 };

export const WALK = [[82, 283], [78, 268], [70, 254], [70, 240], [78, 222], [97, 202], [122, 148], [162, 72], [172, 64], [189, 64], [203, 71], [313, 133], [340, 148]];
// the paved line people walk: WALK, but bent inland at the notch in the river wall, where WALK runs into the railing
export const FOOTWAY = [[84.6, 283], [82, 270], [80.6, 265.5], [72.2, 254], [70.4, 247], ...WALK.slice(3)];
export const ROAD = [[123, 289], [113, 286.5], [103, 282.5], [95, 276.5], [90, 268], [88.5, 258], [90, 246], [104, 213], [125, 166], [142, 130], [152, 112], [168, 83], [174, 78], [181, 75], [188, 76], [200, 81], [302, 138], [340, 157]];
export const PARK_PATH = [[299, -55], [276, -56], [267, -36], [261, -10], [262, 3], [272, 27], [265, 49], [258, 75], [266, 91], [283, 104], [312, 116]];

// OM Nướng and Sunday Game: two big tents side by side in the corner by the bridge (satellite, Dec 2026)
// sizes and offsets read off the satellite (car ≈ 4.5 m for scale): OM 28 m across, about 6 m from the
// riverside road and 18 m from the bridge; the second canopy 22 m across to its south-east
export const TENTS = [{ x: 158.3, z: 153.9, r: 14 }, { x: 184.8, z: 173.4, r: 11 }];
// the crescent of kitchen and coffee rooms that wraps OM's east side (angles as atan2(dz, dx))
// the OM / NƯỚNG marquee sign at the entrance from the riverside path (kept clear of trees)
export const OM_SIGN = (() => { const t = TENTS[0], a = Math.PI * 0.95; return { x: t.x + Math.cos(a) * (t.r + 6.2) + 2.6, z: t.z + Math.sin(a) * (t.r + 6.2) + 3.2, a }; })();
export const OM_CRESCENT = { from: -1.22, to: 1.4, inner: 1.6, outer: 6.4 };
export const inCrescent = (x, z, pad = 0) => {
  const t = TENTS[0], d = Math.hypot(x - t.x, z - t.z), a = Math.atan2(z - t.z, x - t.x);
  return a > OM_CRESCENT.from - 0.08 && a < OM_CRESCENT.to + 0.08 && d > t.r + OM_CRESCENT.inner - 1 - pad && d < t.r + OM_CRESCENT.outer + pad;
};
// Sunday Game: a big green-roofed hall beside the bridge, east of OM (satellite)
export const SUNDAY = { x: 202.5, z: 157.4, w: 34, d: 22, ry: -0.519 };
// the open lot of packed sand that fills the D-Joy block (satellite): trees only in a belt round its edge
export const LOT = [[156, 132], [238, 132], [262, 172], [270, 212], [268, 250], [232, 262], [222, 290], [169, 301], [140, 290], [118, 264], [136, 206], [150, 165]];
export const inLot = (x, z, belt = 0) => inside(LOT, x, z) && distToLine([...LOT, LOT[0]], x, z) > belt;
// two grey court slabs out on the sand (satellite, placed by their offsets from the pickleball block, which sits on road N12): a long one with two courts end to end in the middle of the
// lot, and a wide one with three courts side by side south-west of it; the kids' electric cars run round them
export const PADS = [{ x: 186.3, z: 243.4, w: 11.8, d: 46, ry: -0.4, courts: [[0, -11.5], [0, 11.5]] }, { x: 172.6, z: 277.1, w: 26.5, d: 19, ry: -0.34, courts: [[-8.6, 0], [0, 0], [8.6, 0]] }];
export const padAt = (p, lx, lz) => [p.x + lx * Math.cos(p.ry) + lz * Math.sin(p.ry), p.z - lx * Math.sin(p.ry) + lz * Math.cos(p.ry)];
export const inPads = (x, z, pad = 0) => PADS.some((p) => { const dx = x - p.x, dz = z - p.z, lx = dx * Math.cos(p.ry) - dz * Math.sin(p.ry), lz = dx * Math.sin(p.ry) + dz * Math.cos(p.ry); return Math.abs(lx) < p.w / 2 + pad && Math.abs(lz) < p.d / 2 + pad; });
// D-Joy's pickleball courts, along road N12: centre, turn and size
export const DJOY = { x: 214.6, z: 275.7, ry: -0.35, w: 37, d: 53 }; // clear of the Opera residence podium, on the open sand toward the bouncy castle
// the bouncy-castle playground, back on the open sand in front of the trees at the bridge corner
export const CASTLE = { x: 242, z: 196, r: 10 };
export const djoyAt = (x, z) => [DJOY.x + x * Math.cos(DJOY.ry) + z * Math.sin(DJOY.ry), DJOY.z - x * Math.sin(DJOY.ry) + z * Math.cos(DJOY.ry)];
const DJOY_EDGE = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => djoyAt((a * (DJOY.w + 5)) / 2, (b * (DJOY.d + 5)) / 2));
export const inDjoy = (x, z) => inside(DJOY_EDGE, x, z);
export const YARD = [[148, 140], [236, 140], [236, 200], [140, 200]];
export const RUIN = { x0: 196, x1: 228, z0: 28, z1: 56 };
export const MARKET = [[135, 206], [250, 206], [250, 262], [112, 262]];

// the apartment block east of the courts (its own model, see residence.js)
export const OPERA = [[309.9, 200.4], [380.1, 240], [383.1, 249.1], [370.3, 275.6], [351.7, 318.2], [339.6, 348.2], [332.7, 351.2], [258.4, 323.3], [254.7, 314.3], [270.9, 277.3], [292.9, 230.8]];
export const inOpera = (x, z) => inside(OPERA, x, z);

// Thủ Thiêm waterbus station on the bank south of the courts (pier.js).
// Local -x points at the river, z runs along the bank.
export const PIER = { x: 77.1, z: 351.4, ry: -0.327 };
// Shared deck dimensions in station coordinates. Negative x runs toward the river.
export const WATERBUS = { ground: 0.34, dock: -1.65, bank: -22.6, inner: -50, length: 52, shift: 12, foot: -33 };
export function pierFloor(x, z, radius = 0.3) {
  // Pier 3 on the Bạch Đằng side (bachdang.js pier3): the gangway from the plaza down to the pontoon
  if (x > -314 && x < -292 && Math.abs(z - 910) < 18) {
    const u = x + 312, v = Math.abs(z - 910);
    if (u >= 13 + radius && u <= 18.7 - radius && v <= 17.6 - radius) return -1.5;
    if (u >= 13 + radius || v > 1.35 - radius) return null;
    return 0.06 - 1.56 * Math.max(0, Math.min(1, u / 13));
  }
  // the speed ferry wharf (bachdang.js pier3(PIER2, true)): the open passage through the terminal, its gangway and the pontoon
  if (x > -293.4 && x < -265 && Math.abs(z - 742) < 18) {
    const u = x + 285, v = Math.abs(z - 742);
    if (u >= 13 + radius && u <= 18.7 - radius && v <= 17.6 - radius) return -1.5;
    if (u >= 13 + radius) return null;
    if (u <= 0.95) return v < 3.6 - radius ? 0.18 : null;
    return v > 1.35 - radius ? null : 0.18 - 1.68 * Math.min(1, (u - 0.95) / 12.05);
  }
  const dx = x - PIER.x, dz = z - PIER.z;
  if (Math.abs(dx) > 75 || Math.abs(dz) > 60) return null;
  const c = Math.cos(PIER.ry), s = Math.sin(PIER.ry);
  const u = dx * c - dz * s, v = Math.abs(dx * s + dz * c - WATERBUS.shift);
  const { ground, dock, bank, inner, length, foot } = WATERBUS;
  if (u >= inner - 6.8 + radius && u <= inner - radius && v <= length / 2 - 0.2 - radius) return dock;
  const top = bank - 0.2;
  if (u < inner - radius || u > top + 2 || v > 1.75 - radius) return null;
  return dock + (ground - dock) * Math.max(0, Math.min(1, (u - foot) / (top - foot)));
}
export const pierAt = (x, z) => [PIER.x + x * Math.cos(PIER.ry) + z * Math.sin(PIER.ry), PIER.z - x * Math.sin(PIER.ry) + z * Math.cos(PIER.ry)];
const PIER_EDGE = [[-30, -37], [15, -37], [15, 37], [-30, 37]].map(([x, z]) => pierAt(x, z));
export const inPier = (x, z) => inside(PIER_EDGE, x, z);

// Thủ Thiêm Riverstage and its gardens, across the road from the station
// (stage.js), with the car park and the temple beyond
const STAGE = [[124, 322], [232, 325], [198, 430], [196, 452], [82, 452], [93, 420]];
const CAR_PARK = [[234, 356], [306, 356], [286, 420], [213, 420]];
const TEMPLE = [[80, 449], [184, 455], [178, 512], [76, 512]];
export const inStage = (x, z) => inside(STAGE, x, z);
export const inStageArea = (x, z) => inStage(x, z) || inside(CAR_PARK, x, z) || inside(TEMPLE, x, z);

// Công viên Trung Tâm (centralpark.js): x of the river edge and of the road
// at a given z, both from OpenStreetMap
const along = (line) => (z) => {
  let i = 1;
  while (i < line.length - 1 && line[i][1] < z) i++;
  const [x0, z0] = line[i - 1], [x1, z1] = line[i];
  return x0 + ((x1 - x0) * (z - z0)) / (z1 - z0);
};
export const riverAt = along([[34, 407], [31, 442], [21, 493], [10, 531], [5, 558], [-6, 594], [-14, 640]]);
export const roadAt = along([[82, 413], [75, 440], [68, 469], [66, 478], [60, 504], [54, 541], [49, 579], [44, 625]]);
// the river wall's surveyed line south of the park (the park's own edge line runs up to 10 m out over the water there), and the two joined into one shore
export const bankS = (z) => { const P = [[588, -3.5], [600, -7], [620, -10.5], [640, -14], [660, -19.8], [680, -24.8], [700, -19.5], [720, -17.4], [740, -18.5]]; let k = 0; while (k < P.length - 2 && z > P[k + 1][0]) k++; const [z0, x0] = P[k], [z1, x1] = P[k + 1]; return x0 + ((x1 - x0) * (z - z0)) / (z1 - z0); };
export const shoreAt = (z) => (z < 600 ? riverAt(z) : bankS(z));
// the river walk in front of the SKY LED board (centralpark.js draws it, far.js keeps its planting off it)
export const onRiverWalk = (x, z, pad = 0.6) => z > 414 - pad && z < 736 + pad && x > shoreAt(z) + 3.4 - pad && x < shoreAt(z) + 7 + pad;
export const inCentral = (x, z) => (z > 410 && z < 616 && x > riverAt(z) - 2 && x < roadAt(z) - 4)
  || (z > 488 && z < 556 && x > roadAt(z) + 6 && x < 171);

// SKY LED Thủ Thiêm (skyled.js): centre, turn and size of the three screens.
// base is the height of the lower edge, depth how far the frame reaches back.
export const SKYLED = [
  { x: 56.2, z: 636, ry: -0.11, len: 190, h: 15, base: 10, depth: 9, px: 4096, art: ['hello', 'river', 'newYear'],
    names: [[-47, 'BIZMAN SKY LED THỦ THIÊM', 34], [47, 'BIZMAN SKY LED THỦ THIÊM', 34]] },
  { x: 224.5, z: 378, ry: -0.32, len: 58.4, h: 17.1, base: 21, depth: 6.5, px: 1536, art: ['coffee', 'night'], names: [[0, 'BIZMAN MEDIA', 24]] },
  { x: 51, z: 800, ry: -0.03, len: 50, h: 12, base: 9, depth: 6.5, px: 1280, art: ['boat', 'river'], names: [[0, 'BIZMAN MEDIA', 22]] },
];
export const inSkyled = (x, z, pad = 0) => SKYLED.some((s) => {
  const dx = x - s.x, dz = z - s.z, c = Math.cos(s.ry), n = Math.sin(s.ry);
  const across = dx * c - dz * n, along = dx * n + dz * c;
  return across > -3 - pad && across < s.depth + 2 + pad && Math.abs(along) < s.len / 2 + 3 + pad;
});

// the flower meadow and pond in the park (wildlife.js)
export const WILD = { x: 338, z: -98, r: 25 };
// the swan lake in the meadow and its uneven edge; `k` shrinks it (1 = the water's edge)
export const WILD_POND = { x: WILD.x - 6, z: WILD.z + 5, rx: 11, rz: 8 };
export const pondWobble = (a) => 1 + 0.08 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 7);
export const wildPondRim = (k = 1) => Array.from({ length: 72 }, (_, i) => {
  const a = (i / 72) * Math.PI * 2, w = pondWobble(a) * k;
  return [Math.cos(a) * WILD_POND.rx * w, Math.sin(a) * WILD_POND.rz * w];
});
export const inWild = (x, z, pad = 3) => Math.hypot(x - WILD.x, z - WILD.z) < WILD.r + pad;

export const BRIDGE_AT = (x) => 50 + 0.571 * (x - 73); // z of the bridge centre line
export const underBridge = (x, z, pad = 18) => Math.abs(z - BRIDGE_AT(x)) * 0.868 < pad;

export const GARDEN_PATCH = { x: 222, z: -4, r: 27 }; // kept clear for garden.js
export const PLAY = { x: 262, z: 232, hx: 13.5, hz: 11 }; // the children's playground (playground.js)
export const inPlay = (x, z, pad = 0) => Math.abs(x - PLAY.x) < PLAY.hx + pad && Math.abs(z - PLAY.z) < PLAY.hz + pad;

// is this spot free for trees and plants?
export function isOpen(x, z, pad = 0, bridge = 19) {
  if (!inside(ZONE, x, z)) return false;
  if (Math.hypot(x - GARDEN_PATCH.x, z - GARDEN_PATCH.z) < GARDEN_PATCH.r + pad) return false;
  if (distToLine(EDGE, x, z) < 2 + pad) return false;
  if (distToLine(ROAD, x, z) < 6.5 + pad || distToLine(WALK, x, z) < 3 + pad) return false;
  if (distToLine(PARK_PATH, x, z) < 1.8 + pad) return false;
  if (underBridge(x, z, bridge + pad)) return false;
  if (TENTS.some((t) => Math.hypot(x - t.x, z - t.z) < t.r + 6 + pad)) return false;
  if (Math.hypot(x - OM_SIGN.x, z - OM_SIGN.z) < 9 + pad) return false;
  if (inCrescent(x, z, 1 + pad) || Math.hypot(x - SUNDAY.x, z - SUNDAY.z) < SUNDAY.w / 2 + 1 + pad) return false;
  if (inDjoy(x, z) || inSkyled(x, z, pad) || inWild(x, z)) return false;
  if (x > RUIN.x0 - pad && x < RUIN.x1 + pad && z > RUIN.z0 - pad && z < RUIN.z1 + pad) return false;
  if (inside(YARD, x, z) || inside(MARKET, x, z) || inLot(x, z, 5 + pad) || inPads(x, z, 2 + pad)) return false;
  if (Math.hypot(x - CASTLE.x, z - CASTLE.z) < CASTLE.r + pad) return false;
  return true;
}

// The Galleria Residence (galleria.js), lot 1.16 of The Metropole Thủ Thiêm at the
// foot of the Ba Son bridge ramp. Two outlines from OpenStreetMap: the north
// building (one tower and its wing) and the south building (two towers joined
// by a base). The garden court between them is the gap between the two.
export const GALLERIA_N = [[417.1, 57.2], [450.5, 18.8], [498.4, 60.0], [499.1, 68.4], [485.4, 85.9], [443.6, 48.4], [427.9, 66.5]];
export const GALLERIA_S = [[411.8, 63.9], [389.8, 92.3], [372, 118.2], [399.2, 136.3], [411.8, 117.3], [420.2, 124.5], [403.8, 147.9], [430.5, 166.2], [454.9, 128.4], [479.6, 93.2], [454.2, 75.7], [434, 104.7], [425, 99.7], [428.7, 94.8], [413.7, 83.4], [422.5, 72]];
export const GALLERIA_COURT = [[422.5, 72], [427.9, 66.5], [443.6, 48.4], [485.4, 85.9], [479.6, 93.2], [454.2, 75.7], [434, 104.7], [425, 99.7], [428.7, 94.8], [413.7, 83.4]];
// the third building (OSM 1125), on the corner by the bridge road: a four-storey base in an L, one long tower over the leg along the bridge road
export const GALLERIA_W = [[407.9, 203.8], [340.3, 165.4], [355, 141.2], [365.5, 126.8], [376.2, 133.1], [370.2, 150.4], [422.3, 179.8]];
export const GALLERIA_W_TOWER = [[407.9, 203.8], [340.3, 165.4], [354.2, 141.3], [421.6, 179.5]];
export const inGalleria = (x, z) => inside(GALLERIA_N, x, z) || inside(GALLERIA_S, x, z) || inside(GALLERIA_COURT, x, z) || inside(GALLERIA_W, x, z);
// the three towers behind it (metropole.js). The Hallmark and The METT stand on their OpenStreetMap outlines (1319, 1320); The Crest is not in the
// map data, its outline is read off Google Maps. The thin outline 1321 beside The METT is not on Google Maps or in the photos, so nothing stands there.
export const HALLMARK = [[510.6, 223.6], [491.9, 257.2], [430.4, 223.2], [449, 189.6]];
export const METT = [[553.4, 173.8], [525.2, 212.6], [516.1, 206.1], [520.7, 199.8], [479.5, 177], [490, 158.3], [496.9, 150.3], [539.5, 174], [544.3, 167.4]];
export const CREST = [[515.5, 87.7], [576.8, 121.5], [556.5, 158.3], [495.2, 124.5]];
const METRO_STRIP = [[491.8, 122.7], [458.9, 171.4], [469.1, 178.2], [502, 129.5]];
export const inMetropole = (x, z) => [HALLMARK, METT, CREST, METRO_STRIP].some((r) => inside(r, x, z));
