import { nearDeck } from './bridge.js';
// Everything around the detailed area: simpler land, buildings, trees, skyline.
import { roadSurface, wornPaint } from './roadwear.js';
import { tdtCrossings } from './tdtroad.js';
import { meadow, lotGround } from './textures.js';
import { grainGround, texture } from './textures.js';
import { facades, showNear } from './facades.js';
import * as THREE from 'three';
import { riverSurface } from './riverWaves.js';
import { v3, rng, box, cyl, merge, mesh, solid, inside, distToLine, walkLine, canvasTexture, paint, instances } from './kit.js';
import { flatPolygons, ribbons } from './shapes.js';
import { heroTrees } from './herotrees.js';
import { airLife } from './airlife.js';
import { parkForest, grassTuft, shrub, flowerClump, leafMaterial, grassMaterial, shadeTree, plant } from './plants.js';
import { lightWindows, NOISE, floodlit } from './paint.js';
import { ZONE, EDGE, inGalleria, inMetropole, inDjoy, inOpera, inPier, inStageArea, inCentral, inSkyled, inWild, onRiverWalk, shoreAt, WILD_POND, wildPondRim } from './layout.js';
import { skyled } from './skyled.js';
import { stagePark } from './stage.js';
import { residence } from './residence.js';
import { galleria } from './galleria.js';
import { metropole } from './metropole.js';
import { streets, STREET_WAYS, treePits } from './streets.js';
import { treeRemoved } from './treefix.js';
import { exhibition, EXHIBITION } from './exhibition.js';
import { marina, glassMaterial, MARINA, onParkPath } from './marina.js';
import { marinaRoad, marinaRoadDrawn } from './marinaRoad.js';
import { marinaCourt } from './marinaCourt.js';
import { underBridge } from './underBridge.js';
import { thiSach } from './thiSach.js';
import { museumBlock, museumBlockRings, inMuseumBlock } from './museumBlock.js';
import { nexus, inNexusBlock, roadside, waterfront, inWaterfront, merRoadClear, lotteRoadClear } from './nexus.js';
import { southRow, inSouthRow } from './tdtrow.js';
import { inBachDang } from './bachdang.js';
import { BANK } from './riverwalk.js';
import { streetShops } from './nguyenHue.js';
import { circleTowers, inCircleTowers, inVcbFront, inMelinhDoors, inMeLinh, towerWalls, STATUE } from './circletowers.js';
import { d1Streets, d1Infill } from './d1streets.js';
import { squareTrees } from './hotelBack.js';
import { bdPark, inBdPark } from './bdpark.js';
import { melinhSite, MELINH_LOT, inMelinhLot, MARKET } from './melinhsite.js';
import { squareBack, HILTON_BACK } from './squareBack.js';
import { riverWalk, inRiverWalk, inBankSouth } from './riverwalk.js';
import { quayWall } from './quaywall.js';
import { riverJetty } from './riverJetty.js';

const LAND = 2200;
export const ROAD_WIDTH = {
  trunk: 18, primary: 18, secondary: 14, tertiary: 11, residential: 7, unclassified: 7,
  primary_link: 8, secondary_link: 8, tertiary_link: 7, living_street: 5, service: 4.5,
  pedestrian: 5, footway: 2.2, path: 2, cycleway: 2, steps: 2, construction: 8,
};
const nearBank = (p) => { let m = 1e9; for (let i = 0; i < BANK.length - 1; i++) { const [ax, az] = BANK[i], [bx, bz] = BANK[i + 1], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - az) * dz) / (dx * dx + dz * dz))); m = Math.min(m, Math.hypot(p[0] - ax - dx * t, p[1] - az - dz * t)); } return m < 15; };
const SOFT = new Set(['pedestrian', 'footway', 'path', 'cycleway', 'steps']);
// the visible ground: a crop of the map data. Outside it nothing is built or drawn.
let crop = null, ground = null;   // crop: where things are built; ground: the visible slab, a little wider so the drone view never sees the cut
const outside = (x, z) => crop && !(x > crop.x0 && x < crop.x1 && z > crop.z0 && z < crop.z1);
// the full slab keeps the river holes intact; fragments beyond the crop are discarded in the shader
let riverRing = null;
const inRiver = (x, z) => riverRing && inside(riverRing, x, z);
// footprints of the mapped blocks that are really built, so the tourist in Play cannot walk through them (player.js)
export const SOLID = [];
// is (x, z) on the ground that is drawn, at least `m` metres in from its edge (Play keeps the tourist on it)
// the playable ground's edges { x0, x1, z0, z1 } once built (the mini-map draws this much)
export const mapBounds = () => ground;
export const onMap = (x, z, m = 0) => !ground || (x > ground.x0 + m && x < ground.x1 - m && z > ground.z0 + m && z < ground.z1 - m);
const towerBases = [], endShrubs = [];   // filled while building: filler tower podiums and the ends of dead-end roads, planted later
function keepInside(m) {
  const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey ? m.customProgramCacheKey() : '', c = ground;
  m.onBeforeCompile = (sh, r) => {
    if (prev) prev.call(m, sh, r);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vKeep;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKeep = (modelMatrix * vec4(position, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vKeep;').replace('void main() {', `void main() {\n if (vKeep.x > ${c.x1.toFixed(1)} || vKeep.x < ${c.x0.toFixed(1)} || vKeep.z > ${c.z1.toFixed(1)} || vKeep.z < ${c.z0.toFixed(1)}) discard;`)
      // the ground melts into the haze over its last 450 m, so the world has no hard edge against the sky
      .replace('#include <fog_fragment>', `#ifdef USE_FOG
        { float edge = min(min(vKeep.x - ${c.x0.toFixed(1)}, ${c.x1.toFixed(1)} - vKeep.x), min(vKeep.z - ${c.z0.toFixed(1)}, ${c.z1.toFixed(1)} - vKeep.z));
          gl_FragColor.rgb = mix(fogColor, gl_FragColor.rgb, smoothstep(0.0, 450.0, edge)); }
        #endif
        #include <fog_fragment>`);
  };
  m.customProgramCacheKey = () => prevKey + 'keep' + [c.x0, c.x1, c.z0, c.z1].map(Math.round).join('_');
  return m;
}
// the river wall (the side of the land slab): granite courses with joints, rain stains from the coping,
// a pale coping band, and a dark wet band with green algae at the waterline (Glass House method: no flat colour)
function riverWall(m) {
  // scanned granite (Poly Haven granite_wall, CC0) for the stone grain, bumps and shine, laid on in world space along the wall
  const col = texture('granite_wall'), nor = texture('granite_wall', 'normal'), rough = texture('granite_wall', 'rough');
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uWallCol = { value: col }; sh.uniforms.uWallNor = { value: nor }; sh.uniforms.uWallRough = { value: rough };
    sh.vertexShader = 'varying vec3 vWallP; varying vec3 vWallN;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWallP = (modelMatrix * vec4(transformed, 1.0)).xyz; vWallN = mat3(modelMatrix) * objectNormal;');
    sh.fragmentShader = 'varying vec3 vWallP; varying vec3 vWallN;\nuniform sampler2D uWallCol, uWallNor, uWallRough;\n' + NOISE + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float wallWet = 0.0; vec2 wallUV = vec2(0.0);
      {
        vec3 P = vWallP, N = normalize(vWallN);
        float u = abs(N.x) > abs(N.z) ? P.z : P.x, y = P.y;
        wallUV = vec2(u, y) / 3.2;
        float row = floor(y / 0.62);
        float uu = u / 1.3 + 0.5 * mod(row, 2.0);
        vec2 id = vec2(floor(uu), row), f = vec2(fract(uu), fract(y / 0.62));
        float edge = min(min(f.x, 1.0 - f.x) * 1.3, min(f.y, 1.0 - f.y) * 0.62);
        float joint = 1.0 - smoothstep(0.008, 0.022, edge);
        float h = fract(sin(dot(id, vec2(12.99, 78.23))) * 43758.5);
        vec3 c = vec3(0.60, 0.58, 0.53) * (0.84 + 0.26 * h) * (0.88 + 0.24 * noise(P * 5.0));
        vec3 scan = texture2D(uWallCol, wallUV).rgb / max(textureLod(uWallCol, wallUV, 12.0).rgb, vec3(0.05));
        scan = mix(vec3(dot(scan, vec3(0.3, 0.55, 0.15))), scan, 0.35);   // keep the grain, lose the scan's green cast
        c = vec3(0.60, 0.58, 0.53) * (0.9 + 0.12 * h) * (0.92 + 0.16 * noise(P * 5.0)) * scan;   // the scan's own courses are the joints
        // rain stains running down from the coping, in uneven streaks
        float streak = noise(vec3(u * 1.7, 0.0, 3.0)) * noise(vec3(u * 0.31, 1.0, 7.0));
        c *= 1.0 - 0.4 * smoothstep(0.06, 0.26, streak) * smoothstep(-1.6, -0.3, y);
        // the coping: a pale concrete band along the top
        c = mix(c, vec3(0.80, 0.78, 0.73) * (0.93 + 0.1 * noise(P * 3.0)) * mix(vec3(1.0), scan, 0.7), step(-0.38, y));
        // wet and dark below the high-tide line (the river rises 2-3 m), green algae just above the water
        float tide = -1.3 + 0.12 * sin(u * 0.23) + 0.05 * sin(u * 1.1 + 2.0);
        float wetMask = clamp((tide + 0.15 - y) / 0.35, 0.0, 1.0); wallWet = wetMask;
        float slimeMask = clamp((-1.95 - y + 0.08 * sin(u * 1.7)) / 0.35, 0.0, 1.0);
        vec3 wall = c * mix(vec3(1.0), vec3(0.2, 0.23, 0.17), wetMask);
        wall = mix(wall, vec3(0.05, 0.09, 0.03), slimeMask * 0.8);
        diffuseColor.rgb = wall;
      }`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = mix(0.55 + 0.45 * texture2D(uWallRough, wallUV).r, 0.32, wallWet);   // wet stone shines
      `).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        vec3 Nw = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
        if (abs(Nw.y) < 0.5) {
          vec3 T = normalize(cross(vec3(0.0, 1.0, 0.0), Nw));
          vec3 tn = texture2D(uWallNor, wallUV).xyz * 2.0 - 1.0; tn.xy *= 1.3;
          normal = normalize((viewMatrix * vec4(normalize(T * tn.x + vec3(0.0, 1.0, 0.0) * tn.y + Nw * tn.z), 0.0)).xyz);
        }
      }`);
  };
  m.customProgramCacheKey = () => 'river-wall';
  return m;
}
const flat = (color) => keepInside(grainGround(new THREE.MeshStandardMaterial({ color, roughness: 0.95 })));

// a short pause so the browser can paint and animate between the big pieces of the build
const breathe = () => new Promise((r) => setTimeout(r, 0));

export async function buildFar(map) {
  const g = new THREE.Group();
  const random = rng(5);
  const detailed = ([x, z]) => inside(ZONE, x, z);
  const clear = (ring) => !ring.some(detailed);

  // the map data stops at z = 1400 and cuts the river off square there; carry the channel on, bending east, out to the haze
  { const ring = map.river[0], i = ring.findIndex((p, k) => p[1] >= 1399 && ring[(k + 1) % ring.length][1] >= 1399 && p[0] > 0);
    if (i >= 0) ring.splice(i + 1, 0, [215, 1560], [300, 1760], [410, 1960], [70, 1960], [-40, 1760], [-120, 1560]); }
  // land with the river cut out, so the banks are real walls
  const L = LAND;
  // the ground is cropped to the area that holds any map data (plus a margin) instead of a 4400 m square,
  // so the river outline always lies inside the slab and nothing floats off its edge
  let [bx0, bz0, bx1, bz1] = [1e9, 1e9, -1e9, -1e9];
  for (const rings of [map.river, map.buildings, map.green, map.roads.map((r) => r.pts)]) for (const r of rings) for (const [x, z] of r) { bx0 = Math.min(bx0, x); bz0 = Math.min(bz0, z); bx1 = Math.max(bx1, x); bz1 = Math.max(bz1, z); }
  const M = 120;
  // the crop: where most of the buildings are (3rd to 97th percentile of their centres) plus a margin,
  // always keeping the hand-built area; sparse outskirts and the blank ground round them are dropped
  const cxs = [], czs = [];
  for (const r of map.buildings) { cxs.push(r.reduce((a, p) => a + p[0], 0) / r.length); czs.push(r.reduce((a, p) => a + p[1], 0) / r.length); }
  const pct = (a, q) => { const b = [...a].sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(q * b.length))]; };
  // the north-east side (Landmark 81) keeps the full extent of the data; the west and south sides are cropped tight
  crop = { x0: Math.min(pct(cxs, 0.32) + 130, -100), x1: bx1 + M, z0: bz0 - M, z1: Math.max(pct(czs, 0.72) - 130, 1180) };
  ground = { x0: crop.x0 - 600, x1: crop.x1, z0: crop.z0, z1: crop.z1 + 800 };
  g.userData.bounds = ground;
  riverRing = map.river[0];
  const inSlab = (x, z) => !outside(x, z);
  // the map's river edge pokes land blocks out past the riverwalk's balustrade here and there: pull every river vertex that lies 0.3 to 4.5 m on the water side of the walk back to the walk's edge
  for (const ring of [...map.river, ...map.green]) for (const pt of ring) {   // (the green polygons too, so no grass hangs over the water)
    let best = null;
    for (let i = 0; i < BANK.length - 1; i++) {
      const [ax, az] = BANK[i], [bx, bz] = BANK[i + 1], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((pt[0] - ax) * dx + (pt[1] - az) * dz) / l2)), qx = ax + dx * t, qz = az + dz * t, d = Math.hypot(pt[0] - qx, pt[1] - qz);
      if (!best || d < best.d) best = { d, qx, qz, wx: -dz / Math.sqrt(l2), wz: dx / Math.sqrt(l2), t, i };
    }
    if (best && best.d > 0.3 && best.d < 9 && best.t > 0.02 && best.t < 0.98 && ((pt[0] - best.qx) * best.wx + (pt[1] - best.qz) * best.wz) > 0 && !inBachDang(best.qx, best.qz)) { pt[0] = best.qx + best.wx * 0.25; pt[1] = best.qz + best.wz * 0.25; }
  }
  const land = new THREE.Shape([[bx0 - M, bz0 - M], [bx1 + M, bz0 - M], [bx1 + M, bz1 + M], [bx0 - M, bz1 + M]].map(([x, z]) => new THREE.Vector2(x, z)));
  for (const ring of map.river) land.holes.push(new THREE.Path(ring.map(([x, z]) => new THREE.Vector2(x, z))));
  const slab = new THREE.ExtrudeGeometry(land, { depth: 6, bevelEnabled: false });
  slab.rotateX(Math.PI / 2);
  const slabMesh = new THREE.Mesh(slab, [
    keepInside(meadow(new THREE.MeshStandardMaterial({ color: 0xc2c79a, roughness: 1, side: THREE.DoubleSide }))),
    keepInside(riverWall(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, side: THREE.DoubleSide }))),
  ]);
  slabMesh.receiveShadow = true;
  g.add(slabMesh);
  await breathe();

  g.add(flatPolygons(map.green.filter((r) => !r.every(detailed) && !outside(r[0][0], r[0][1]) && r[0][0] !== MELINH_LOT[0][0]), 0.03, Object.assign(flat(0x4c8226), { polygonOffset: true, polygonOffsetFactor: -1.6, polygonOffsetUnits: -4 }), [wildPondRim(0.97).map(([x, z]) => [WILD_POND.x + x, WILD_POND.z + z])]));   // no lawn under the swan lake: from far off this offset drew the grass over the water
  // in front of the city paving (0.022, offset -1): that drew over these lawns when seen from the pavement
  // (Glass House greens, not neon: was 0x52a62a)
  g.add(flatPolygons(map.water.filter((r) => clear(r) && !r.some(([x, z]) => inNexusBlock(x, z) || inSouthRow(x, z)) && !inCentral(r[0][0], r[0][1]) && !r.some(([x, z]) => Math.hypot(x - STATUE.x, z - STATUE.z) < 52) && r.every(([x, z]) => inSlab(x, z))), 0.25, riverSurface(new THREE.MeshStandardMaterial({ color: 0x2f8f94, roughness: 0.3 }))));
  const roads = [], paths = [], marked = [];
  for (const [ri, r] of map.roads.entries()) {
    for (let i = 1; i < r.pts.length; i++) {
      const seg = [r.pts[i - 1], r.pts[i]];
      if (merRoadClear((seg[0][0] + seg[1][0]) / 2, (seg[0][1] + seg[1][1]) / 2) || lotteRoadClear((seg[0][0] + seg[1][0]) / 2, (seg[0][1] + seg[1][1]) / 2) || detailed([(seg[0][0] + seg[1][0]) / 2, (seg[0][1] + seg[1][1]) / 2]) || ri in STREET_WAYS || outside(seg[0][0], seg[0][1])) continue; // the main streets are drawn in streets.js
      if (SOFT.has(r.kind) && nearBank(seg[0]) && nearBank(seg[1])) continue;   // pale footway strips running alongside the riverwalk's kerb (they tapered into wedges); the walk has its own pavement
      if (SOFT.has(r.kind) && (seg[0][0] + seg[1][0]) / 2 > -300 && (seg[0][0] + seg[1][0]) / 2 < -268 && (seg[0][1] + seg[1][1]) / 2 > 388 && (seg[0][1] + seg[1][1]) / 2 < 452) continue;   // loose map footways beside the walk: bachdang.js lays one straight brick pavement along the road edge instead
      if (marinaRoadDrawn(ri, (seg[0][0] + seg[1][0]) / 2, (seg[0][1] + seg[1][1]) / 2)) continue;   // Tôn Đức Thắng beside the Marina: marinaRoad.js
      if (ri === 2015 || ri === 2016 || ri === 2017 /* ran straight through the tower */ || ri === 961 || ri === 2020 || (ri === 959 && seg[0][1] < -45) || (ri === 1269 && seg[0][1] > -199)) continue;   // these map footways are the granite footway of marinaRoad.js now
      if (ri === 930 || ri === 931) continue; // southQuay builds the landing on piles
      if (ri === 954 || ri === 953 || ri === 897 || ri === 1104) continue;   // 897/1104: loose brick footway strips ending in the grass lot beside the red building   // the diagonal brick branches that zigzagged to the bank and into the lawn: only the straight footway along the road (937) stays
      if (SOFT.has(r.kind)) {   // the Marina forecourt, promenade and plazas have their own paving at the same height (0.2): a map footway lying there flickered against it, so footways stay out of that block
        const dx = (seg[0][0] + seg[1][0]) / 2 - MARINA.x, dz = (seg[0][1] + seg[1][1]) / 2 - MARINA.z, cs = Math.cos(MARINA.ry), sn = Math.sin(MARINA.ry);
        const sx = dx * cs - dz * sn, sz = dx * sn + dz * cs;
        if (sx > -32 && sx < 42 && sz > -62 && sz < 60) continue;
        if (sx > 2 && sx < 44 && sz > -130 && sz < -50) continue;   // and off the Marina's front lawn, which has its own paths
      }
      // These map paths represent the former floating dock. The model
      // supplies a single ramp, pontoon and a shoreside promenade here.
      if (ri === 161 || ri === 934 || ri === 935 || (ri === 932 && seg[0][1] < 927) || ri === 936) continue;
      if (ri === 2021) continue;   // a loose footway that zig-zagged over the bare plaza north of the stage (lead frame (31,34) to (19,42))
      if (ri === 1673) continue;   // a map service road that ran diagonally through the Marina lawn, the quay walk and past the fountain (lead frame (93,-103) to (-9,93)): it is gone, the Marina has its own paths
      // The station forecourt replaces the service loop. Its two remaining
      // end segments used to poke through the grass beside the footpath.
      if (ri === 874) continue;
      if (ri === 1636 || ri === 1637) continue;   // the Opera Residence's court and its way in: residence.js paves them
      if (ri === 951 || ri === 952) continue;   // the little service loop that turned off the main road into the Bạch Đằng lawn at z 468 is closed: the lawn is not open to traffic
      { const mx = (seg[0][0] + seg[1][0]) / 2, mz = (seg[0][1] + seg[1][1]) / 2; if (mx > -299 && mx < -279 && mz > 450 && mz < 546) continue; }   // the Bạch Đằng verge is grass with its own brick path
      (SOFT.has(r.kind) ? paths : roads).push({ pts: seg, width: ROAD_WIDTH[r.kind] ?? 5 });
      if (!SOFT.has(r.kind) && !(ri in STREET_WAYS) && (ROAD_WIDTH[r.kind] ?? 5) >= 7 && seg[0][0] > 150 && seg[0][1] > -20 && seg[0][1] < 640) marked.push({ a: seg[0], b: seg[1], ri });
    }
  }
  // Fill the narrow seam between the frontage lane and the north arc of the square.
  roads.push({ pts: [[-349, 455.3], [-335, 454.4], [-322, 454.5]], width: 3 });
  g.add(ribbons(paths, 0.2, flat(0xe6d9b8)), ribbons(roads, 0.3, roadSurface(flat(0x55565a), { mode: 'ribbon', total: 7, gutter: 0, seed: 6 })));   // wheel tracks, patches and sealed cracks (roadwear.js)
  // lane markings on the Thủ Thiêm side streets (x > 150): a white dashed centre line and solid edge lines; left out near junctions
  {
    const count = new Map(), key = (p) => `${Math.round(p[0] / 4)},${Math.round(p[1] / 4)}`;
    for (const r of map.roads) for (const p of r.pts) count.set(key(p), (count.get(key(p)) ?? 0) + 1);
    const junction = (x, z) => { for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) if ((count.get(`${Math.round(x / 4) + dx},${Math.round(z / 4) + dz}`) ?? 0) > 1) return true; return false; };
    const marks = [];
    for (const { a, b, ri } of marked) {
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 12) continue;
      const tx = (b[0] - a[0]) / len, tz = (b[1] - a[1]) / len, ry = Math.atan2(-tz, tx), hw = (ROAD_WIDTH[map.roads[ri].kind] ?? 7) / 2 - 0.5;
      for (let d = 7; d < len - 7; d += 6) {
        const x = a[0] + tx * (d + 1.5), z = a[1] + tz * (d + 1.5);
        if (junction(x, z)) continue;
        marks.push(box(3, 0.02, 0.15, 0xe8e4d8, x, 0.325, z, ry));
      }
      if (len > 24) for (const s of [-1, 1]) marks.push(box(len - 14, 0.02, 0.14, 0xe8e4d8, (a[0] + b[0]) / 2 - tz * hw * s, 0.325, (a[1] + b[1]) / 2 + tx * hw * s, ry));
    }
    if (marks.length) g.add(mesh(merge(marks.map((m) => { m.deleteAttribute('uv'); return m.index ? m.toNonIndexed() : m; })), wornPaint(flat(0xe8e4d8), { wear: 0.8, seed: 12 }), false));
    // dead-end roads stop in a turning bulb with two bollards and a few shrubs, not in the bare grass
    const bulbs = [], posts = [];
    for (const r of map.roads) {
      if (SOFT.has(r.kind) || (ROAD_WIDTH[r.kind] ?? 5) < 4.5) continue;
      for (const [i, j] of [[0, 1], [r.pts.length - 1, r.pts.length - 2]]) {
        const [ex, ez] = r.pts[i], [px, pz] = r.pts[j];
        if (ex < 150 || ez < -20 || ez > 800 || (count.get(key(r.pts[i])) ?? 0) > 1 || junction(ex, ez) || outside(ex, ez) || inRiver(ex, ez)) continue;
        const L = Math.hypot(ex - px, ez - pz) || 1, dx = (ex - px) / L, dz = (ez - pz) / L, rad = (ROAD_WIDTH[r.kind] ?? 5) / 2 + 2.6;
        const cx = ex + dx * rad * 0.55, cz = ez + dz * rad * 0.55;
        // The D2 approach continues onto the bridge. A map segment ending here
        // must not spawn a turning circle, bollards or shrubs on the carriageway.
        if (ex > 260 && ez > 140 && ez < 240 && nearDeck(cx, cz, rad + 1)) continue;
        const disc = new THREE.CircleGeometry(rad, 28).rotateX(-Math.PI / 2).translate(cx, 0.305, cz);
        disc.deleteAttribute('uv'); bulbs.push(disc);
        for (const sgn of [-1, 1]) { const bx = cx + dx * (rad + 0.6) - dz * sgn * 1.6, bz = cz + dz * (rad + 0.6) + dx * sgn * 1.6; const b = box(0.3, 0.9, 0.3, 0xd8d3c4, bx, 0.75, bz); b.deleteAttribute('uv'); posts.push(b.index ? b.toNonIndexed() : b); }
        for (let k = 0; k < 5; k++) { const a = -1.2 + k * 0.6; endShrubs.push({ x: cx + dx * (rad + 2.4) * Math.cos(a) - dz * (rad + 2.4) * Math.sin(a), z: cz + dz * (rad + 2.4) * Math.cos(a) + dx * (rad + 2.4) * Math.sin(a), s: 0.9 + (k % 3) * 0.25, ry: k * 1.7 }); }
      }
    }
    if (bulbs.length) g.add(mesh(merge(bulbs), flat(0x55565a), false));
    if (posts.length) g.add(mesh(merge(posts), flat(0xd8d3c4), false));
  }
  { const patch = box(9.0, 0.04, 1.8, 0x55565a, -328.25, 0.3, 454.25); patch.deleteAttribute('uv'); const pm = new THREE.Mesh(patch.index ? patch.toNonIndexed() : patch, flat(0x4a4b4f)); pm.receiveShadow = true; g.add(pm); }   // a thin gap between two road ribbons let the green map ground show as a stray sliver on the road (x -332..-324.5, z 453.75..454.75)
  await breathe();

  map.buildings.push(...d1Infill(map).map((ring) => Object.assign(ring, { filler: Math.hypot(ring[0][0] - STATUE.x, ring[0][1] - STATUE.z) > 130 })));
  const levels = buildings(g, map, random, clear);
  await breathe();
  const forest = trees(g, map, random);
  await breathe();
  g.userData.update = (camera) => {
    showNear(levels, camera);
    forest.userData.update(camera);
    g.userData.marina?.();
  };
  // is this spot on a carriageway near The Metropole? (its trees, hedges and lamps stay off the asphalt)
  const metroRoads = map.roads.map((r, id) => [r.pts, (STREET_WAYS[id] ?? ROAD_WIDTH[r.kind] ?? 5) / 2, r.kind]).filter(([pts, , kind]) => !SOFT.has(kind) && pts.some(([x, z]) => x > 280 && x < 660 && z > -20 && z < 340));
  const onMetroRoad = (x, z, pad = 1) => metroRoads.some(([pts, hw]) => pts.some(([bx, bz], i) => {
    if (!i) return false;
    const [ax, az] = pts[i - 1], dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(x - ax - dx * t, z - az - dz * t) < hw + pad;
  }));
  g.add(residence(), galleria(onMetroRoad), metropole(onMetroRoad), circleTowers(), melinhSite(), squareBack());
  await breathe();
  g.add(streets(map), stagePark(map), d1Streets(map), bdPark());
  await breathe();
  g.add(exhibition(), skyled());
  await breathe();
  g.add(marinaRoad(), marinaCourt(), underBridge(), museumBlock(), museumBlock('square'), museumBlock('hue'), thiSach(), squareTrees());
  const harbour = marina();
  g.add(harbour);
  g.userData.marina = harbour.userData.update;
  g.add(nexus(), roadside(), waterfront(), southRow(), riverWalk(), riverJetty(), quayWall(map.river), tdtCrossings());
  await breathe();
  skyline(g, random, map);
  lots(g, map);
  lawnZone(g, map, RIVER_LAWN, 9301, 22);
  lawnZone(g, map, EXPO_LAWN, 9302, 0, (x, z) => inside(EXPO_BIG, x, z));
  // one hero tree on each big open lawn of the Thủ Thiêm bank: [x, z, kind, turn, scale]
  const heroes = heroTrees([[328, 161, 'rain', 0.4, 0.95], [354, 112, 'flame', 1.7, 1.0], [110, 518, 'flame', 0.8, 1.05], /* the two rain trees at [30, 575] and [17, 548] stood 29 m and 12 m from the fountain and hid it from the drone and the walk (removed on request) */ [-1, 608, 'flame', 1.2, 0.95], [-6, 655, 'rain', 3.1, 1.1], [-8, 705, 'flame', 0.4, 1.0]]);   // more character trees on the bank lawns along the LED board
  g.add(heroes);
  { const prev = g.userData.update; g.userData.update = (camera) => { prev?.(camera); heroes.userData.update(camera); }; }
  steppingPaths(g, map);
  g.add(airLife());
  return g;
}

// a front for the buildings far away: frames, dark panes and floor lines
function facade(wall, glass, random) {
  return canvasTexture(512, 512, (c) => {
    c.fillStyle = wall;
    c.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 4; y++) {
      c.fillStyle = 'rgba(0,0,0,0.16)';
      c.fillRect(0, y * 128 + 112, 512, 8);
      for (let x = 0; x < 4; x++) {
        c.fillStyle = '#e8e4da';
        c.fillRect(x * 128 + 20, y * 128 + 24, 88, 84);
        c.fillStyle = random() < 0.08 ? '#a98f63' : glass;
        c.fillRect(x * 128 + 25, y * 128 + 29, 78, 74);
        c.fillStyle = 'rgba(190,215,235,0.28)';
        c.fillRect(x * 128 + 25, y * 128 + 29, 78, 22);
        c.fillStyle = '#e8e4da';
        c.fillRect(x * 128 + 62, y * 128 + 29, 4, 74);
      }
    }
  });
}

// Blocks taken out because they stood in something else (a scan of every footprint, 2026-12-22): three ran into the Marina apartment towers,
// one stood with its corner on a street and inside its two neighbours, and one came through the back wall of a hand-built Tôn Đức Thắng front. [x, z] is the middle of the block.
const CLASH = [[-236, -314], [-138, -426], [-108, -485], [-436, -194], [-383, 686]];
// The map draws some buildings twice, whole and in parts. A part that fills most of its building, or is only a small piece of it, is left out:
// two blocks in one place made the roofs and walls flicker. A real tower on a podium stays, pulled in a little so its walls do not lie in the podium's.
const ringArea = (r) => Math.abs(r.reduce((s, [x, z], i) => { const [u, v] = r[(i + 1) % r.length]; return s + x * v - u * z; }, 0) / 2);
function doubled(rings) {
  const box = rings.map((r) => [Math.min(...r.map((p) => p[0])), Math.min(...r.map((p) => p[1])), Math.max(...r.map((p) => p[0])), Math.max(...r.map((p) => p[1]))]);
  const size = rings.map(ringArea), drop = new Set(), tower = new Set();
  const order = rings.map((_, i) => i).sort((a, b) => size[b] - size[a] || a - b);
  order.forEach((i, n) => {
    const b = box[i], r = rings[i];
    const cx = r.reduce((s, p) => s + p[0], 0) / r.length, cz = r.reduce((s, p) => s + p[1], 0) / r.length;
    for (const j of order.slice(0, n)) {
      const a = box[j];
      if (drop.has(j) || b[0] < a[0] - 1 || b[1] < a[1] - 1 || b[2] > a[2] + 1 || b[3] > a[3] + 1) continue;
      const within = r.filter(([x, z]) => inside(rings[j], x + (cx - x) * 0.06, z + (cz - z) * 0.06)).length;
      if (within < r.length * 0.9) continue;
      if (size[i] > size[j] * 0.7 || size[i] < 160 || tower.has(j)) drop.add(i); else tower.add(i);
    }
  });
  return { drop, tower };
}

// [middle x, z, height]: read off the Google satellite view (December 2026) from roofs and shadows; the metres are estimates. Park Hyatt Saigon, the
// market hall on Nguyễn Siêu, the block beside the Opera House, the red-roofed buildings of Nhi Đồng 2 hospital, hotels and houses on Lê Thánh Tôn
const LOW = [[-683.5, 270.5, 33], [-563, 234, 13], [-590, 365, 27], [-740, -10, 13], [-680, -83, 14], [-684, -12, 21], [-758, 89, 20], [-771, 77, 18],
  [-567, -53, 36], [-586, -95, 22], [-596, -98, 22], [-580, -90, 22], [-542, -87, 42], [-754.7, 165.8, 24], [-591.3, 177.6, 38], [-627.7, 31.1, 22]];
const RIVER_FRONT = 170;   // metres from the bank: about the first two blocks
function buildings(g, map, random, clear) {
  const { drop, tower } = doubled(map.buildings);
  const styles = [
    ['#fbeccb', '#3f7fa8'], ['#f3bc94', '#3d6f98'], ['#cfe6da', '#2f7a98'], ['#fff6e6', '#4f98c4'], ['#79bce0', '#1f6a9c'], ['#f6dc92', '#4a8290'],
  ].map(([wall, glass]) => {
    const tex = facade(wall, glass, random);
    tex.repeat.set(1 / 13, 1 / 13);
    return floodlit(lightWindows(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }), 3.25, 3.25, 'far'), 0xffb672, 0.3, 11, 0.12);   // street light on the lower walls after dark
  });
  // roof coverings: pale concrete, weathered grey, soft terracotta tile, green-grey membrane, whitewashed
  const roofs = [0xc9c3b4, 0x9a968c, 0xc4876a, 0x7f9a90, 0xe2dccb, 0x6d7076].map(flat);
  const byStyle = styles.map(() => []);
  const tops = [], clutter = [], trims = [];
  const extrude = (ring, height) => {
    const shape = new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    return geo;
  };
  const detailed3d = [];
  // The Hallmark, The METT and the strip beside it are built by hand (metropole.js). The generic block is still worked out and then taken back,
  // so the random heights and styles of every other building stay as they were.
  let undo = null;
  const mark = (gone = false) => ({ from: detailed3d.length, tops: tops.length, clutter: clutter.length, trims: trims.length, style: byStyle.map((l) => l.length), gone });
  const takeBack = () => {
    if (!undo) return;
    if (undo.gone) for (let i = undo.from; i < detailed3d.length; i++) detailed3d[i].gone = true;   // facades.js still draws its random numbers, so most other fronts stay as they were
    else detailed3d.length = undo.from;
    tops.length = undo.tops; clutter.length = undo.clutter; trims.length = undo.trims;
    byStyle.forEach((l, i) => (l.length = undo.style[i]));
    undo = null;
  };
  for (const [at, mapped] of map.buildings.entries()) {
    let ring = mapped;
    takeBack();
    if (ring.length < 3 || !clear(ring)) continue;
    const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
    if ((cz < -550 && cx < 900) || outside(cx, cz) || ring.some(([x, z]) => outside(x, z)) || inRiver(cx, cz) || ring.some(([x, z]) => inRiver(x, z))) continue;   // nothing stands in the water
    if ((inGalleria(cx, cz) && !(cx > 378 && cx < 385 && cz > 160)) || inOpera(cx, cz) || inPier(cx, cz) || inStageArea(cx, cz) || inCentral(cx, cz) || inSkyled(cx, cz, 4)) continue;
    if (Math.hypot(cx - EXHIBITION.x, cz - EXHIBITION.z) < 12) continue; // built by hand
    if (inWaterfront(cx, cz)) continue; // The Waterfront Saigon, built by hand
    if (inMelinhLot(cx, cz)) continue; // the block with the low market building (melinhsite.js): the satellite view shows no tower there
    if (Math.abs(cx + 328) < 6 && Math.abs(cz - 952) < 8) continue; // the blue four-storey block beside the Thủ Ngữ flagpole: removed at the user's request, the park is left open
    if (cx > 404 && cx < 426 && cz > -50 && cz < -13) continue; // the peach six-storey block beside the Galleria: removed at the user's request
    if (inSouthRow(cx, cz) || inBankSouth(cx, cz) || inBachDang(cx, cz) || inCircleTowers(cx, cz)) continue; // the frontage south of Lotte, built by hand; the open bank with the floating restaurant
    if (inNexusBlock(cx, cz)) continue; // The Nexus, Lotte Hotel and Le Méridien, built by hand
    { // the Saigon Marina IFC tower stands alone on the riverfront: nothing beside it or in front, only blocks behind
      const dx = cx + 150, dz = cz + 225;
      if (Math.hypot(dx, dz) < 165 && dx * 0.971 + dz * 0.238 > -45) continue;
    }
    if (Math.hypot(cx+345.45,cz-1120)<2 || inMetropole(cx, cz) || cx > 378 && cx < 385 && cz > 160 && cz < 170) undo = mark();   // the second test: the Galleria's third building
    if (!undo && inMuseumBlock(cx, cz)) undo = mark(true);   // the low houses behind the museum, built by hand (museumBlock.js)
    if (!undo && (drop.has(at) || CLASH.some(([x, z]) => Math.hypot(cx - x, cz - z) < 2))) undo = mark(true);
    if (!undo) SOLID.push(ring);
    const size = (Math.max(...xs) - Math.min(...xs)) * (Math.max(...zs) - Math.min(...zs));
    if (tower.has(at)) {   // 0.7 m in from the podium's walls
      const mx = ring.reduce((s, p) => s + p[0], 0) / ring.length, mz = ring.reduce((s, p) => s + p[1], 0) / ring.length;
      ring = ring.map(([x, z]) => { const d = Math.hypot(x - mx, z - mz) || 1; return [x + ((mx - x) / d) * 0.9, z + ((mz - z) / d) * 0.9]; });
    }
    let height = random.range(7, 17);
    if (size > 900 && random() < 0.55) height = random.range(35, 95);
    else if (size > 350) height = random.range(14, 34);
    const style = height > 45 && random() < 0.7 ? 4 : Math.floor(random() * styles.length);
    // close enough to see: real windows and balconies
    // The District 1 river frontage faces the Thủ Thiêm promenade. Its footprints
    // are mapped, but the source snapshot has no height tags. Give these blocks
    // steady, footprint-scaled mid-rise massing; the named skyline towers nearby
    // are modeled separately from their real floor counts.
    const d1River = cx > -700 && cx < -150 && cz > 400 && cz < 1150;
    if (d1River) {
      const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs));
      const floors = THREE.MathUtils.clamp(Math.round(4 + span * 0.18), 4, 17);
      height = (Math.hypot(cx - -524, cz - 963) < 4 ? 5 : floors) * 3.3;   // the triangle on Hải Triều opposite Bitexco is low (satellite; the exact number of floors is a guess)
    }
    const facadeStyle = d1River
      ? (Math.max(...xs) - Math.min(...xs) > 38 || Math.max(...zs) - Math.min(...zs) > 38
        ? 4
        : Math.abs(Math.round(cx * 11 + cz * 7)) % styles.length)
      : style;
    // the map has no heights; the random ones made 60 to 95 m slabs out of low buildings on the skyline behind the river road
    const known = LOW.find(([x, z]) => Math.hypot(cx - x, cz - z) < 4);
    if (known) height = known[2];
    let plain;   // false: a river-front block with real windows; true: one behind it
    if (!ring.filler && (Math.hypot(cx - 60, cz - 60) < 850 || d1River)) {
      // framed windows and mirror glass only on the blocks along the river (the owner's rule, 2026-12-23); the ones behind get the plain painted
      // front. facades.js still draws its random numbers for them, so the river blocks stay as they were
      plain = distToLine(map.river[0], cx, cz) > RIVER_FRONT;
      detailed3d.push({ ring, height, look: facadeStyle, gone: plain });
    }
    if (ring.filler || plain !== false) {
      byStyle[plain && facadeStyle === 4 ? [0, 2, 3, 5][at % 4] : plain ? facadeStyle : style].push(extrude(ring, height));
      // distant blocks are no longer bare boxes: a darker stone base, a cornice band under the roof and a parapet lip (grown 0.2-0.35 m past the wall)
      const grow = (m) => { const gx = ring.reduce((a, p) => a + p[0], 0) / ring.length, gz = ring.reduce((a, p) => a + p[1], 0) / ring.length; return ring.map(([x, z]) => { const d = Math.hypot(x - gx, z - gz) || 1; return [x + ((x - gx) / d) * m, z + ((z - gz) / d) * m]; }); };
      const slab = (r, y0, h, c) => { const e = extrude(r, h); e.translate(0, y0, 0); trims.push(paint(e, c)); };
      slab(grow(0.22), 0, 3.4, 0x9a9283);
      slab(grow(0.3), 3.4, 0.25, 0xd9d2c1);
      if (height > 8) slab(grow(0.3), height - 0.6, 0.6, 0xe6dfcf);
      slab(grow(0.18), height, 0.5, 0xcfc8b6);
    }
    tops.push({ ring, height, roof: Math.floor(random() * roofs.length), plain });
    for (let k = 0; k < (size > 200 ? 3 : 1); k++) {
      const x = cx + random.range(-4, 4), z = cz + random.range(-4, 4);
      if (!inside(ring, x, z)) continue;
      const kind = random();
      if (kind < 0.4) clutter.push(box(random.range(1.5, 3.5), random.range(0.8, 2.2), random.range(1.5, 3.5), random.pick([0xd8d4c8, 0x7d878d, 0xc9c3b4]), x, height + 1, z));
      else if (kind < 0.75) { // a stair house with a flat lid and a door
        const w = random.range(2.2, 3.6), d = random.range(2.2, 3.4);
        clutter.push(box(w, 2.6, d, 0xe4dfd2, x, height + 1.45, z), box(w + 0.3, 0.18, d + 0.3, 0xb7b2a6, x, height + 2.85, z), box(0.9, 1.8, 0.06, 0x4a5258, x, height + 1.05, z + d / 2 + 0.02));
      } else { // a round water tank on legs, the white or blue of every Saigon roof
        const col = random.pick([0xe8edf0, 0x3f7fc0, 0xd8dde0]);
        clutter.push(cyl(0.9, 0.9, 1.6, col, x, height + 1.9, z, 14), cyl(0.92, 0.92, 0.08, 0x8a9096, x, height + 2.72, z, 14), box(0.1, 1.0, 0.1, 0x6a7076, x - 0.6, height + 0.5, z - 0.6), box(0.1, 1.0, 0.1, 0x6a7076, x + 0.6, height + 0.5, z + 0.6));
      }
    }
  }
  takeBack();
  SOLID.push(...museumBlockRings(), HILTON_BACK, MARKET, ...towerWalls());
  byStyle.forEach((list, i) => {
    if (list.length) g.add(mesh(mergeKeepUv(list), styles[i]));
  });
  roofs.forEach((mat, i) => {
    const mine = tops.filter((t) => t.roof === i);
    g.add(flatPolygons(mine.map((t) => t.ring), mine.map((t) => t.height + 0.15), mat));
  });
  g.add(streetShops(tops.filter((t) => t.plain)));
  if (clutter.length) g.add(mesh(merge(clutter)));
  if (trims.length) g.add(mesh(merge(trims)));

  return facades(g, detailed3d);
}

function mergeKeepUv(list) {
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv']) {
    const size = list[0].attributes[name].itemSize;
    const arr = new Float32Array(list.reduce((n, g) => n + g.attributes[name].array.length, 0));
    let o = 0;
    for (const g of list) {
      arr.set(g.attributes[name].array, o);
      o += g.attributes[name].array.length;
    }
    out.setAttribute(name, new THREE.BufferAttribute(arr, size));
  }
  return out;
}

function trees(g, map, random) {
  const spots = [[], []];
  // every carriageway, so no tree stands on asphalt (streets.js ways are 11 m + kerbs)
  const asphalt = [];
  map.roads.forEach((r, id) => {
    if (SOFT.has(r.kind)) return;
    const hw = (id in STREET_WAYS ? STREET_WAYS[id] + 1.2 : ROAD_WIDTH[r.kind] ?? 5) / 2;
    for (let i = 1; i < r.pts.length; i++) asphalt.push([r.pts[i - 1], r.pts[i], hw]);
  });
  const onRoad = (x, z, pad = 1.8) => asphalt.some(([[ax, az], [bx, bz], hw]) => {
    const m = hw + pad;
    if (Math.min(ax, bx) > x + m || Math.max(ax, bx) < x - m || Math.min(az, bz) > z + m || Math.max(az, bz) < z - m) return false;
    const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1;
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / l));
    return Math.hypot(x - ax - dx * t, z - az - dz * t) < m;
  });
  // one trunk per 4 m cell at most: double-mapped roads and overlapping rules stacked trees inside each other
  const taken = new Map(), GAP = 4;
  const crowded = (x, z) => {
    const i = Math.floor(x / GAP), j = Math.floor(z / GAP);
    for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) if ((taken.get(`${a},${b}`) ?? []).some(([px, pz]) => Math.hypot(px - x, pz - z) < GAP)) return true;
    const k = `${i},${j}`; if (!taken.has(k)) taken.set(k, []); taken.get(k).push([x, z]);
    return false;
  };
  const add = (x, z, a = 0.6, b = 1.1) => {
    if (onRoad(x, z)) return;
    if (outside(x, z)) return;
    if (inBdPark(x, z)) return;
    // Keep the crossing route and the quay waiting areas clear of trunks.
    if (z > 766 && z < 792 && x > -321 && x < -293 &&
        (Math.abs(z - 788.4) < 3 || Math.abs(x + 297 + (z - 771) * 0.91) < 4)) return;
    if (z > 717 && z < 855 && x > -326 && x < -280) return;
    if (z > 926 && z < 1011 && x > -340 && x < -310) return;
    if (z > 891 && z < 929 && x > -329 && x < -306) return;
    if (z > 1009 && z < 1166 && x > -386 && x < -317) return; // keep the canal walk clear
    if (inVcbFront(x, z) || inMelinhDoors(x, z) || inMelinhLot(x, z, 3) || inside(ZONE, x, z) || inDjoy(x, z) || inGalleria(x, z) || inMetropole(x, z) || inOpera(x, z) || inPier(x, z) || inStageArea(x, z) || inCentral(x, z) || inSkyled(x, z, 3) || inWild(x, z) || inNexusBlock(x, z) || inSouthRow(x, z) || inWaterfront(x, z) || inRiverWalk(x, z) || inBachDang(x, z) || inMeLinh(x, z)) return; // those places plant their own
    const spot = { x, z, ry: random() * 6, s: random.range(a, b) }, kind = random() < 0.5 ? 0 : 1;
    if (!onParkPath(x, z) && !crowded(x, z)) spots[kind].push(spot);   // (after the random calls, so no other tree moves)
  };
  const nearCentre = (x, z) => Math.hypot(x - 60, z - 60) < 1100;
  for (const ring of map.green) {
    const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]);
    const area = (Math.max(...xs) - Math.min(...xs)) * (Math.max(...zs) - Math.min(...zs));
    for (let i = 0; i < Math.min(260, area / 90); i++) {
      const x = random.range(Math.min(...xs), Math.max(...xs)), z = random.range(Math.min(...zs), Math.max(...zs));
      if (nearCentre(x, z) && inside(ring, x, z) && !inside(map.river[0], x, z)) {
        add(x, z);
        // on the Thủ Thiêm bank, trees stand in small groves instead of single dots on a flat lawn
        if (x > 150 && z > 40 && z < 620) for (let k = 0; k < 2; k++) add(x + random.range(-6, 6), z + random.range(-6, 6), 0.5, 1.0);
      }
    }
  }
  for (const r of map.roads) {
    if (!['primary', 'secondary', 'tertiary', 'trunk', 'residential'].includes(r.kind)) continue;
    const edge = (ROAD_WIDTH[r.kind] ?? 7) / 2 + 2.5; // on the verge, past the kerb
    for (const p of walkLine(r.pts, 16, 8)) {
      for (const s of [-edge, edge]) {
        const x = p.x + p.nx * s, z = p.z + p.nz * s;
        if (nearCentre(x, z) && random() < 0.55 && !inside(map.river[0], x, z)) add(x, z, 0.5, 0.8);
      }
    }
  }
  // green fringe along the river
  const ring = [...map.river[0], map.river[0][0]];
  for (const p of walkLine(ring, 7)) {
    if (!nearCentre(p.x, p.z) || distToLine(EDGE, p.x, p.z) < 12) continue;
    const s = inside(map.river[0], p.x + p.nx * 6, p.z + p.nz * 6) ? -1 : 1;
    add(p.x + p.nx * s * random.range(5, 12), p.z + p.nz * s * random.range(5, 12), 0.5, 0.9);
  }
  // Thủ Thiêm's new quarter (east bank): only a green fringe along each side of the river. The far field stays bare on purpose (every tree
  // costs triangles and the drone view must keep its frame rate). The fringe is invented from the satellite look, not surveyed.
  const newTown = (x, z) => z > 200;   // any river bank beyond the centre: both sides, to the end of the channel
  const lot = rng(4417);
  for (const p of walkLine([...map.river[0], map.river[0][0]], 9)) {
    if (!newTown(p.x, p.z) || nearCentre(p.x, p.z)) continue;
    const sg = inside(map.river[0], p.x + p.nx * 6, p.z + p.nz * 6) ? -1 : 1, d = lot.range(6, 16);
    if (!inRiver(p.x + p.nx * sg * d, p.z + p.nz * sg * d)) add(p.x + p.nx * sg * d, p.z + p.nz * sg * d, 0.6, 1.0);
  }
  // Move fringe trees inland after seeding so the rest of the forest stays put.
  const forestSpots = spots.flat();
  for (const tree of forestSpots) {
    if (!onRiverWalk(tree.x, tree.z, 0.8)) continue;
    const x = shoreAt(tree.z) + 8.8;
    for (const dz of [0, 4, -4, 8, -8]) {
      const z = tree.z + dz;
      if (onRiverWalk(x, z, 0.8) || onRoad(x, z) || inSkyled(x, z, 1)) continue;
      if (forestSpots.some(t => t !== tree && Math.hypot(t.x - x, t.z - z) < GAP)) continue;
      tree.x = x; tree.z = z;
      break;
    }
  }
  // District 1 is paved from house to house: its street trees stand in square soil beds, turned to the nearest street, not straight in the stone
  const paved = forestSpots.filter((p) => p.x > -640 && p.x < -150 && p.z > -140 && p.z < 1080 && !treeRemoved(p.x, p.z) && !map.green.some((r) => inside(r, p.x, p.z)));
  for (const p of paved) {
    let best = 1e9;
    for (const [[ax, az], [bx, bz]] of asphalt) { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1, k = Math.min(1, Math.max(0, ((p.x - ax) * dx + (p.z - az) * dz) / l)), d = Math.hypot(p.x - ax - dx * k, p.z - az - dz * k); if (d < best) { best = d; p.along = Math.atan2(dx, dz); } }
  }
  g.add(treePits(paved, 0.03));
  const forest = parkForest(forestSpots);
  g.add(forest);
  return forest;
}

// one tower of the far city: podium, shaft and crown, in four kinds
function tower(random, w, h, color, x, z, turn) {
  const d = w * random.range(0.62, 0.85), kind = Math.floor(random() * 4);
  const base = random.range(7, 14), trim = 0xe9e6dd, dark = 0x5d6f7c;
  const parts = [box(w * 1.35, base, d * 1.35, 0xd9d3c4, 0, base / 2, 0), box(w * 1.42, 0.9, d * 1.42, trim, 0, base, 0)];
  const slab = (sw, sh, sd, c, y, sx = 0, sz = 0) => parts.push(box(sw, sh, sd, c, sx, y + sh / 2, sz));
  // the podium is no longer a bare slab: a glazed ground-floor shopfront on every face, a canopy, a string course and corner piers
  { const pw = w * 1.35 / 2 + 0.05, pd = d * 1.35 / 2 + 0.05, gh = Math.min(4.2, base - 1.5);
    parts.push(box(w * 1.35 - 1.2, gh, 0.12, 0x3a4a52, 0, gh / 2 + 0.3, pd), box(w * 1.35 - 1.2, gh, 0.12, 0x3a4a52, 0, gh / 2 + 0.3, -pd),
      box(0.12, gh, d * 1.35 - 1.2, 0x3a4a52, pw, gh / 2 + 0.3, 0), box(0.12, gh, d * 1.35 - 1.2, 0x3a4a52, -pw, gh / 2 + 0.3, 0),
      box(w * 1.35 + 1.6, 0.25, d * 1.35 + 1.6, 0xd8d0be, 0, gh + 0.7, 0), box(w * 1.35 + 0.4, 0.4, d * 1.35 + 0.4, 0xf1ece0, 0, gh + 1.4, 0));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push(box(0.8, gh + 0.7, 0.8, 0xe9e1d0, sx * pw, (gh + 0.7) / 2, sz * pd)); }
  let top = h;
  if (kind === 0) { // stepped glass tower with an open crown
    slab(w, h * 0.68, d, color, base);
    slab(w * 0.82, h * 0.2, d * 0.82, color, base + h * 0.68);
    slab(w * 0.62, h * 0.12, d * 0.62, color, base + h * 0.88);
    for (const [y, k] of [[0.68, 1.04], [0.88, 0.86], [1, 0.66]]) slab(w * k, 0.8, d * k, trim, base + h * y);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) slab(0.8, 5, 0.8, trim, base + h, sx * w * 0.29, sz * d * 0.29);
    slab(w * 0.66, 0.6, d * 0.66, trim, base + h + 5);
    top = h + 5.6;
  } else if (kind === 1) { // two slabs held by a darker core
    slab(w * 0.42, h, d, color, base, -w * 0.29);
    slab(w * 0.42, h * 0.9, d, color, base, w * 0.29);
    slab(w * 0.2, h * 1.05, d * 0.7, dark, base);
    for (const sx of [-0.29, 0.29]) slab(w * 0.46, 1, d * 1.06, trim, base + h * (sx < 0 ? 1 : 0.9), w * sx);
    top = h * 1.05;
  } else if (kind === 2) { // flats: balconies on every floor and a core on each side
    slab(w * 0.92, h, d * 0.86, color, base);
    for (let y = 3.4; y < h; y += 3.4) slab(w, 0.38, d * 0.95, trim, base + y);
    for (const sx of [-0.2, 0.2]) slab(w * 0.07, h + 2, d, trim, base, w * sx);
    slab(w * 0.5, 4, d * 0.5, 0xd0c9b8, base + h);
    top = h + 4;
  } else { // eight-sided glass with bright fins
    parts.push(cyl(w * 0.5, w * 0.54, h, color, 0, base + h / 2, 0, 8));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      parts.push(box(0.8, h + 3, 0.8, trim, Math.sin(a) * w * 0.53, base + (h + 3) / 2, Math.cos(a) * w * 0.53));
    }
    parts.push(cyl(w * 0.34, w * 0.48, 5, color, 0, base + h + 2.5, 0, 8), cyl(0.3, 0.8, h * 0.14, trim, 0, base + h + 5 + h * 0.07, 0, 6));
    top = h + 5;
  }
  // shaft detail, all plain boxes: a sky-lobby band every ~26 m, slim corner fins, and a parapet with a crown lip, so the
  // shaft is no longer one smooth block (kinds 0, 1 and 3; kind 2 already has its balcony slabs)
  if (kind !== 2) {
    for (let y = 26; y < h - 8; y += 26) slab(w * 1.03, 0.7, d * 1.03, trim, base + y);
    if (kind !== 3) for (const sx of [-1, 1]) for (const sz of [-1, 1]) slab(0.7, h * 0.97, 0.7, trim, base, sx * w * 0.5, sz * d * 0.5);
  }
  slab(w * 0.7, 0.9, d * 0.7, trim, base + top);
  slab(w * 0.5, 0.5, d * 0.5, dark, base + top + 0.9);
  top += 1.4;
  for (let i = 0; i < 3; i++) slab(random.range(2, 5), random.range(1.2, 3), random.range(2, 4), i ? 0xb9bfc2 : dark, base + top, random.range(-0.18, 0.18) * w, random.range(-0.18, 0.18) * d);
  towerBases.push({ x, z, turn, w: w * 1.35, d: d * 1.35 });
  const place = new THREE.Matrix4().makeRotationY(turn).setPosition(x, 0, z);
  return parts.map((g) => g.applyMatrix4(place));
}

// filler towers stay off every mapped road and building (a tower's podium reaches ~0.9 w)
function keepClear(map) {
  // filler towers stay off every mapped road and building (a tower's podium reaches ~0.9 w)
  const segs = [];
  for (const r of map.roads) for (let i = 1; i < r.pts.length; i++) segs.push([r.pts[i - 1], r.pts[i]]);
  // thousands of points ask this: the roads are sorted into 40 m squares and each building has its box, so only what is close is measured
  const CELL = 40, cells = new Map(), key = (i, j) => i * 4096 + j;
  for (const s of segs) {
    const [[ax, az], [bx, bz]] = s;
    for (let i = Math.floor(Math.min(ax, bx) / CELL); i <= Math.floor(Math.max(ax, bx) / CELL); i++) for (let j = Math.floor(Math.min(az, bz) / CELL); j <= Math.floor(Math.max(az, bz) / CELL); j++) {
      const k = key(i, j); if (cells.has(k)) cells.get(k).push(s); else cells.set(k, [s]);
    }
  }
  const boxes = map.buildings.map((b) => { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const [x, z] of b) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } return { b, x0, x1, z0, z1 }; });
  const roadNear = (x, z, pad) => {
    for (let i = Math.floor((x - pad) / CELL); i <= Math.floor((x + pad) / CELL); i++) for (let j = Math.floor((z - pad) / CELL); j <= Math.floor((z + pad) / CELL); j++) if (cells.get(key(i, j))?.some((s) => segNear(s, x, z, pad))) return true;
    return false;
  };
  const segNear = ([[ax, az], [bx, bz]], x, z, pad) => {
    if (Math.min(ax, bx) > x + pad || Math.max(ax, bx) < x - pad || Math.min(az, bz) > z + pad || Math.max(az, bz) < z - pad) return false;
    const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1;
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / l));
    return Math.hypot(x - ax - dx * t, z - az - dz * t) < pad;
  };
  const builtNear = (x, z, pad) => boxes.some(({ b, x0, x1, z0, z1 }) => x > x0 - pad && x < x1 + pad && z > z0 - pad && z < z1 + pad && (b.some(([bx, bz]) => Math.abs(bx - x) < pad && Math.abs(bz - z) < pad) || inside(b, x, z)));
  return { roadNear, builtNear };
}

// the bare riverside ground behind the SKY LED park was map ground showing through (a flat tan field with trees on a grid): a mown
// lawn in 6 m cells (kept off roads, buildings and the river), trees in irregular groves with room between crowns, and edge planting
function lawnZone(g, map, RL, seed, maxGroves, skip = () => false) {
  const { roadNear, builtNear } = keepClear(map);
  const cells = [], ok = (x, z) => !outside(x, z) && !inRiver(x, z) && !roadNear(x, z, 6) && !builtNear(x, z, 12) && !inSkyled(x, z, 8) && !inCentral(x, z) && !inStageArea(x, z) && !skip(x, z);
  for (let x = RL.x0; x < RL.x1; x += 5) for (let z = RL.z0; z < RL.z1; z += 5) {
    if ([[0, 0], [5, 0], [0, 5], [5, 5], [2.5, 2.5]].every(([dx, dz]) => ok(x + dx, z + dz))) cells.push([[x, z], [x + 5, z], [x + 5, z + 5], [x, z + 5]]);
  }
  if (!cells.length) return;
  g.add(flatPolygons(cells, 0.05, keepInside(lotGround(new THREE.MeshStandardMaterial({ color: 0x6fa83a, roughness: 0.95 }), 'lite'))));
  const rnd = rng(seed), kept = [], trees = [], tufts = [], shrubs = [], blooms = [[], [], []];
  if (seed === 9301) { // (the riverside lawn only: nothing is changed behind the river-front buildings) soft sun-dried, deep and clover patches over the mown lawn, so it is not one flat green (alpha falls to nothing at the rim)
    const tex = canvasTexture(128, 128, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.55, '#6c6c6c'); gr.addColorStop(1, '#000000'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }, { repeat: false });
    const pr = rng(seed + 5), sets = [[], [], []], pg = new THREE.PlaneGeometry(2, 1).rotateX(-Math.PI / 2);
    for (const c of cells) if (pr() < 0.3) {
      const k = Math.floor(pr() * 3), px = c[0][0] + 2.5 + (pr() - 0.5) * 4, pz = c[0][1] + 2.5 + (pr() - 0.5) * 4, ry = pr() * 3.1;
      let size = 4 + pr() * pr() * 12;
      // a patch reaches its size from its centre in every direction (the plane turns): shrink it until a ring of points at that reach is still on the lawn,
      // so it no longer lies over the river, a road or a building (some used to hang over the wall onto the water)
      const ring = [0, 1, 2, 3, 4, 5, 6, 7].map((n) => [Math.cos(n * 0.785), Math.sin(n * 0.785)]);
      while (size > 1.5 && !ring.every(([dx, dz]) => ok(px + dx * size, pz + dz * size))) size -= 1;
      if (size > 1.5) sets[k].push({ x: px, y: 0.075, z: pz, ry, s: size });
    }
    [0xa9a14a, 0x3f6a22, 0x86b83a].forEach((col, i) => { if (!sets[i].length) return; const m = new THREE.MeshStandardMaterial({ color: col, roughness: 1, transparent: true, opacity: 0.3, alphaMap: tex, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); const im = instances(pg, m, sets[i], false); im.receiveShadow = true; g.add(im); });
  }
  const cx = (c) => c[0][0] + 2.5, cz = (c) => c[0][1] + 2.5;
  const room = (x, z, s) => !kept.some((q) => Math.hypot(x - q.x, z - q.z) < 3.4 * (s + q.s));
  // groves: a centre, then 2 to 3 more trees 5 to 8 m round it, each with its own size and turn; singles between the groves
  for (let n = 0, groves = 0; n < 900 && groves < maxGroves; n++) {
    const c = cells[Math.floor(rnd() * cells.length)], gx = cx(c), gz = cz(c);
    if (!room(gx, gz, 1.1) || kept.some((q) => Math.hypot(gx - q.x, gz - q.z) < 17)) continue;
    const members = 3 + Math.floor(rnd() * 2);
    for (let k = 0; k < members; k++) {
      const a = rnd() * 6.3, r = k ? 4.5 + rnd() * 2.5 : 0, x = gx + Math.cos(a) * r, z = gz + Math.sin(a) * r, s = 0.85 + rnd() * 0.45;
      if (!ok(x, z) || !room(x, z, s)) continue;
      kept.push({ x, z, s }); trees.push({ x, z, ry: rnd() * 6.3, s });
      for (let b = 0; b < 3; b++) { const bx = x + (rnd() - 0.5) * 7, bz = z + (rnd() - 0.5) * 7; if (ok(bx, bz) && kept.every((q) => Math.hypot(bx - q.x, bz - q.z) > 1.6)) (rnd() < 0.7 ? tufts : shrubs).push({ x: bx, z: bz, s: 0.9 + rnd() * 0.9, ry: rnd() * 6.3 }); }
      if (rnd() < 0.5) blooms[Math.floor(rnd() * 3)].push({ x: x + 1.5, y: 0.05, z: z + 1.2, s: 1.0, ry: rnd() * 6 });
    }
    groves++;
  }
  if (seed === 9301) { // (riverside lawn only) one-colour flower drifts and shrub clumps between the groves, so the wide mown lawn has beds to look at and nothing bare in the middle
    const dr = rng(seed + 9);
    for (let n = 0, made = 0; n < 500 && made < 18; n++) {
      const c = cells[Math.floor(dr() * cells.length)], gx = cx(c) + (dr() - 0.5) * 3, gz = cz(c) + (dr() - 0.5) * 3;
      if (!ok(gx, gz) || kept.some((q) => Math.hypot(gx - q.x, gz - q.z) < 6) || kept.some((q) => q.drift && Math.hypot(gx - q.x, gz - q.z) < 18)) continue;
      kept.push({ x: gx, z: gz, s: 0.3, drift: true });
      const col = made % 3, count = 14 + Math.floor(dr() * 8);
      for (let k = 0; k < count; k++) { const a = dr() * 6.3, r = Math.sqrt(dr()) * 3.2, x = gx + Math.cos(a) * r * 1.4, z = gz + Math.sin(a) * r; if (ok(x, z)) blooms[col].push({ x, y: 0.05, z, s: 1.0 + dr() * 0.6, ry: dr() * 6.3 }); }
      for (let k = 0; k < 4; k++) { const a = dr() * 6.3, x = gx + Math.cos(a) * (2.6 + dr()), z = gz + Math.sin(a) * (2.2 + dr()); if (ok(x, z)) shrubs.push({ x, z, s: 1.0 + dr() * 0.8, ry: dr() * 6.3 }); }
      made++;
    }
  }
  // nothing grows on the river walk (filtered after the draws, so the rest keeps its places)
  for (const list of [trees, tufts, shrubs, ...blooms]) for (let i = list.length - 1; i >= 0; i--) if (onRiverWalk(list[i].x, list[i].z, list === trees ? 1 : 0.6)) list.splice(i, 1);
  if (trees.length) g.add(plant(shadeTree(seed % 97, [0x4a9a20, 0x62ad24]), trees));
  if (tufts.length) g.add(instances(grassTuft(41), grassMaterial, tufts, false));
  if (shrubs.length) g.add(instances(shrub(43), leafMaterial, shrubs, false));
  [0xf2c230, 0xff9ac8, 0xf4fbff].forEach((c, i) => { if (blooms[i].length) g.add(instances(flowerClump(45 + i, c), leafMaterial, blooms[i], false)); });
}
const RIVER_LAWN = { x0: -40, x1: 70, z0: 600, z1: 905 };   // bounds of the riverside lawn; the cells are cut to the bank, roads and buildings
const EXPO_LAWN = { x0: 170, x1: 345, z0: 385, z1: 535 };    // the Exhibition Center's side lawns (its own groves are planted in exhibition.js)
const EXPO_FOOT = [[225, 426], [301, 442], [293, 482], [216, 465]];
const EXPO_BIG = EXPO_FOOT.map(([x, z]) => [259 + (x - 259) * 1.25, 454 + (z - 454) * 1.25]);

// winding stepping-stone paths across the big lawns (the Glass House recipe: separate stones, sand between them, fallen petals);
// each stone is dropped if it would land on a road, a hand-built place or the river
function steppingPaths(g, map) {
  const { roadNear } = keepClear(map);
  const random = rng(6612), stones = [], sand = [], petals = [];
  const paths = [
    [[334, 130], [340, 140], [343, 151], [349, 162], [356, 176]],      // Galleria lawn, past the two hero trees
    [[64, 524], [78, 530], [92, 536], [104, 530], [110, 520]],          // kite lawn, to the flame tree
    [[38, 553], [32, 563], [30, 573], [34, 585]],                       // riverside park, between the two hero trees
  ];
  const tints = [0xb9b4a6, 0xc6c0b0, 0xaaa597, 0xcfc9ba, 0xbdb6a2];
  for (const pts of paths) {
    const line = [];
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az);
      for (let t = 0; t < L; t += 0.95) { const k = t / L; line.push([ax + (bx - ax) * k + Math.sin(t * 1.3 + ax) * 0.25, az + (bz - az) * k + Math.cos(t * 1.1 + az) * 0.25, Math.atan2(-(bz - az), bx - ax)]); }
    }
    const kept = line.filter(([x, z]) => !outside(x, z) && !inRiver(x, z) && !roadNear(x, z, 4) && !inGalleria(x, z) && !inMetropole(x, z) && !inOpera(x, z));
    for (const [x, z, ry] of kept) {
      const w = 0.55 + random() * 0.3, d = 0.4 + random() * 0.25;
      const b = box(w, 0.07, d, tints[Math.floor(random() * tints.length)], x, 0.1, z, ry + (random() - 0.5) * 0.6);
      b.deleteAttribute('uv'); stones.push(b.index ? b.toNonIndexed() : b);
      const sd = box(w + 0.5, 0.02, d + 0.5, 0xdccfa8, x, 0.07, z, ry); sd.deleteAttribute('uv'); sand.push(sd.index ? sd.toNonIndexed() : sd);
      if (random() < 0.35) { const p = box(0.14, 0.012, 0.09, random() < 0.5 ? 0xf2a0b8 : 0xf7f2ea, x + (random() - 0.5) * 1.6, 0.115, z + (random() - 0.5) * 1.6, random() * 6); p.deleteAttribute('uv'); petals.push(p.index ? p.toNonIndexed() : p); }
    }
  }
  if (sand.length) g.add(mesh(merge(sand), flat(0xdccfa8), false));
  if (stones.length) g.add(mesh(merge(stones), flat(0xbdb6a2)));
  if (petals.length) g.add(mesh(merge(petals), flat(0xf2a0b8), false));
}

// the open ground behind SKY LED, laid out as planned city lots (by eye): mown lawn blocks, dry grass, a darker field and
// a few bare earth lots, flat patches only (no trees, no tall parts), kept off roads, buildings, the river and hand-built places
function lots(g, map) {
  const { roadNear, builtNear } = keepClear(map);
  const rnd = rng(9091), groups = { lawn: [], dry: [], field: [], earth: [] }, placed = [];
  for (let n = 0, made = 0; n < 700 && made < 26; n++) {
    const w = rnd.range(36, 96), d = rnd.range(28, 64), cx = rnd.range(160, 430), cz = rnd.range(545, 790);
    const pts = [];
    for (const fx of [-0.5, 0, 0.5]) for (const fz of [-0.5, 0, 0.5]) pts.push([cx + fx * w, cz + fz * d]);
    if (pts.some(([x, z]) => outside(x, z) || inRiver(x, z) || roadNear(x, z, 9) || builtNear(x, z, 14) || inSkyled(x, z, 14) || inCentral(x, z) || inStageArea(x, z))) continue;
    if (placed.some(([px, pz, pw, pd]) => Math.abs(px - cx) < (pw + w) / 2 + 6 && Math.abs(pz - cz) < (pd + d) / 2 + 6)) continue;
    placed.push([cx, cz, w, d]);
    const kind = ['lawn', 'lawn', 'dry', 'field', 'earth'][made % 5];
    groups[kind].push([[cx - w / 2, cz - d / 2], [cx + w / 2, cz - d / 2], [cx + w / 2, cz + d / 2], [cx - w / 2, cz + d / 2]]);
    made++;
  }
  // a thin pale kerb round each lot, so the patches read as planned plots and not pasted squares
  const kerb = [];
  for (const [cx, cz, w, d] of placed) for (const [kx, kz, kw, kd] of [[0, -d / 2, w, 0.6], [0, d / 2, w, 0.6], [-w / 2, 0, 0.6, d], [w / 2, 0, 0.6, d]]) { const b = box(kw, 0.12, kd, 0xcfc9b8, cx + kx, 0.1, cz + kz); b.deleteAttribute('uv'); kerb.push(b.index ? b.toNonIndexed() : b); }
  if (kerb.length) g.add(mesh(merge(kerb), flat(0xcfc9b8), false));
  const tone = { lawn: 0x6fa83a, dry: 0xa9a45c, field: 0x4d8a2c, earth: 0xae8a5c };
  for (const [kind, rings] of Object.entries(groups)) if (rings.length) g.add(flatPolygons(rings, 0.05, keepInside(lotGround(new THREE.MeshStandardMaterial({ color: tone[kind], roughness: 0.95 }), kind))));
  // planting round the lots in drifts (no trees): grass tufts, a few shrubs and one-colour flower clumps along two sides of each,
  // so no kerb stands bare; few instances, all in three batches
  const tufts = [], shrubs = [], blooms = [[], [], []], pr = rng(9092);
  placed.forEach(([cx, cz, w, d], i) => {
    for (const side of [0, 1, 2, 3]) {
      if (pr() < 0.35) continue;
      const along = side < 2, len = along ? w : d, n = 5 + Math.floor(pr() * 5), start = pr() * len * 0.5;
      for (let k = 0; k < n; k++) {
        const t = start + (k / n) * len * 0.5 + pr() * 2, off = 1.0 + pr() * 2.2, sgn = side % 2 ? 1 : -1;
        const x = along ? cx - w / 2 + t : cx + sgn * (w / 2 + off), z = along ? cz + sgn * (d / 2 + off) : cz - d / 2 + t;
        if (outside(x, z) || inRiver(x, z) || roadNear(x, z, 6)) continue;
        const r = pr();
        if (r < 0.62) tufts.push({ x, z, s: 0.9 + pr() * 1.0, ry: pr() * 6 });
        else if (r < 0.8) shrubs.push({ x, z, s: 0.8 + pr() * 0.9, ry: pr() * 6 });
        else blooms[(i + side) % 3].push({ x, y: 0.05, z, s: 0.9 + pr() * 0.6, ry: pr() * 6 });
      }
    }
  });
  // planting at the foot of each filler tower on the Thủ Thiêm bank, and at the ends of dead-end roads
  for (const t of towerBases) {
    if (t.x < 150 || t.z < 40 || t.z > 900) continue;
    const c = Math.cos(t.turn), sn = Math.sin(t.turn), hw = t.w / 2 + 2.2, hd = t.d / 2 + 2.2, per = 2 * (hw + hd), n = Math.min(22, Math.round(per / 4));
    for (let k = 0; k < n; k++) {
      const u = (k / n) * per, lx = u < 2 * hw ? -hw + u : u < 2 * hw + 2 * hd ? hw : u < 4 * hw + 2 * hd ? hw - (u - 2 * hw - 2 * hd) : -hw;
      const lz = u < 2 * hw ? -hd : u < 2 * hw + 2 * hd ? -hd + (u - 2 * hw) : u < 4 * hw + 2 * hd ? hd : hd - (u - 4 * hw - 2 * hd);
      const x = t.x + lx * c + lz * sn, z = t.z - lx * sn + lz * c;
      if (outside(x, z) || inRiver(x, z) || roadNear(x, z, 5)) continue;
      (k % 3 === 0 ? shrubs : tufts).push({ x, z, s: k % 3 === 0 ? 1.0 + (k % 4) * 0.2 : 1.1 + (k % 3) * 0.3, ry: k * 1.3 });
      if (k % 5 === 0) blooms[k % 3].push({ x: x + 0.8, y: 0.05, z: z + 0.6, s: 1.1, ry: k });
    }
  }
  shrubs.push(...endShrubs);
  if (tufts.length) g.add(instances(grassTuft(31), grassMaterial, tufts, false));
  if (shrubs.length) g.add(instances(shrub(33), leafMaterial, shrubs, false));
  [0xf2c230, 0xff9ac8, 0xf4fbff].forEach((c, i) => { if (blooms[i].length) g.add(instances(flowerClump(35 + i, c), leafMaterial, blooms[i], false)); });
}

// the far city: Landmark 81 and the towers around it
function skyline(g, random, map) {
  const { roadNear, builtNear } = keepClear(map);
  const glass = [0x8fb0c4, 0x9fbccb, 0xb9c6cc, 0x7d9db4, 0xd8d3c4, 0x6f98b4, 0x86b3ab, 0xcbb99c];
  const parts = [], bd = g.userData.bounds;
  const onGround = (x, z, w) => !outside(x - w, z - w) && !outside(x + w, z + w);   // towers hanging past the cropped ground are not built
  const cluster = (cx, cz, spread, count, lo, hi) => {
    for (let i = 0; i < count; i++) {
      const h = random.range(lo, hi), w = random.range(18, 34);
      const color = random.pick(glass), x = cx + random.range(-spread, spread), z = cz + random.range(-spread, spread), turn = random() * 1.5;
      if (!onGround(x, z, w) || inRiver(x, z) || inRiver(x + w, z + w) || inRiver(x - w, z - w) || inRiver(x + w, z - w) || inRiver(x - w, z + w)) continue;
      if ((x > -60 && x < 340 && z > 280 && z < 660) || inSkyled(x, z, 30)) continue; // not on the places built by hand
      if (roadNear(x, z, w * 0.95 + 8) || builtNear(x, z, w * 0.9)) continue; // nor on real streets and blocks
      parts.push(...tower(random, w, h, color, x, z, turn));
    }
  };
  // The northern Vinhomes and Thảo Điền skyline remains a distant silhouette;
  // the District 1 frontage and open Thủ Thiêm river lots stay tied to mapped
  // footprints and the hand-built landmarks on their surveyed sites.
  cluster(1180, -1450, 300, 38, 90, 170);
  cluster(900, -300, 320, 30, 30, 110);
  // Landmark 81: a bundle of square tubes stepping up to a spire
  const [lx, lz] = [1345, -1660];
  // a small patch of grass under Landmark 81, which stands beyond the cropped ground
  const pad = new THREE.Mesh(new THREE.CircleGeometry(170, 48).rotateX(-Math.PI / 2).translate(lx, 0.05, lz), meadow(new THREE.MeshStandardMaterial({ color: 0xc2c79a, roughness: 1 })));
  pad.receiveShadow = true;
  g.add(pad);
  let k = 0;
  for (let ix = -2; ix <= 2; ix++) {
    for (let iz = -2; iz <= 2; iz++) {
      const ring = Math.max(Math.abs(ix), Math.abs(iz));
      const h = 390 - ring * 95 - ((k++ * 37) % 60);
      parts.push(box(11, h, 11, k % 2 ? 0x9db7c8 : 0x88a5ba, lx + ix * 11.5, h / 2, lz + iz * 11.5));
    }
  }
  parts.push(box(3, 75, 3, 0xd5dde2, lx, 425, lz));
  g.add(mesh(merge(parts), glassMaterial(), false));   // the same curtain-wall glass as the landmark towers
}
