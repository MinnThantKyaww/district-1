// Saigon Marina IFC and its riverfront fireworks stage, on the District 1 bank north of Ba Son bridge.
// Place: Google Maps pins "Saigon Marina IFC Fireworks Stage" at 10.78139 N, 106.70830 E, which is
// about (-132, -153) in this world: a strip of cleared lot between the bank and the riverside road.
// The towers (three apartment towers of 47, 47 and 36 floors and a 55-floor commercial tower) are from
// the Grand Marina Saigon / Saigon Marina IFC press pieces; where exactly each stands, and the look of the
// stage, are my reading of the satellite view and the Maps photo (a big LED wall, side screens, a truss).
// Local frame of the site: +x toward the river, +z along the bank toward the bridge, origin at the pin.
import * as THREE from 'three';
import { coatedGlass } from './materials.js';
import { riverSurface, reflectingPond } from './riverWaves.js';
import { grainGround } from './textures.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { v3, box, cyl, ball, rod, merge, mesh, canvasTexture, rng, instances, paint, distToLine } from './kit.js';
import { glowAtNight, boostAtNight, lightWindows, MOOD } from './paint.js';
import { lightPools } from './glow.js';
import { lookFor, childLook } from './people.js';
import { onMarinaRoad } from './marinaRoad.js';
import { plant, youngTree, shadeTree, shrub, palm, flowerClump, grassTuft, grassMaterial, leafMaterial, windTime } from './plants.js';
import { parasol } from './parasol.js';
import { roofLounge } from './marinaRoof.js';
import { treeRemoved } from './treefix.js';

export const MARINA = { x: -132, z: -153, ry: -0.2403 }; // site origin and the turn that lines +x up with the river
const SB = { x: -206.8, z: -65.3, ry: -0.347, k: 0.62 }; // Starbucks - The Waterfront Saigon (Google Maps pin 10.78059, 106.70775); set at the foot of the OSM Waterfront block, which stands about 60 m south-west of the pin
const BANK = 40;       // the river's edge, in metres from the pin
const QUAY_TOP = 0.1;

const TRIM = 0xe9e6dd, CONCRETE = 0xcfc8b8, DARK = 0x2b2e35, STEEL = 0x8c939b, BLACK = 0x15171b;

const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, ...o });
const emissive = (color, glow, boost = 0) => {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
  return boost ? boostAtNight(Object.assign(m, { emissive: new THREE.Color(color) }), boost, glow) : glowAtNight(m, color, glow);
};

// the same window-grid glass the far skyline uses, so the new towers sit in it
// quiet: for the Marina towers. Large calm panes with hairline joints and thin floor lines, each pane tilted a hair, so the mirror reads first
export function glassMaterial(calm = false, quiet = false) {
  // a curtain wall, not a mosaic: slim aluminium mullions every 1.3 m, a dark spandrel band at each floor slab,
  // calm glass that shifts tone a little floor by floor, and sky reflected more strongly at glancing angles
  // coated mirror glass (materials.js): the real sky, skyline and land in the panes; mullions and spandrels are masked
  // below to matte metal so only the glass mirrors
  const glazed = coatedGlass({ vertexColors: true, roughness: 0.05, color: 0xb4bac2, mirror: 1.8 });
  glazed.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.55, frameMask);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularColor *= mix(1.0, 0.12, frameMask) * darkGlass;');
    shader.vertexShader = 'varying vec3 vTall;\n' + shader.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vTall = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = 'varying vec3 vTall;\n' + shader.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(normal + mat3(viewMatrix) * paneTilt);').replace('#include <color_fragment>', `float frameMask = 0.0, darkGlass = 1.0; vec3 paneTilt = vec3(0.0);
      #include <color_fragment>
      {
        vec3 face = normalize(cross(dFdx(vTall), dFdy(vTall)));
        float along = abs(face.x) > abs(face.z) ? vTall.z : vTall.x;
        vec2 cell = vec2(along / ${quiet ? '3.0' : '1.3'}, vTall.y / 3.4), f = fract(cell);
        float wall = step(abs(face.y), 0.5);
        float fade = 1.0 - smoothstep(0.25, 0.9, max(fwidth(cell.x), fwidth(cell.y)));
        float mull = ${quiet ? '0.0' : '1.0 - smoothstep(0.035, 0.08, min(f.x, 1.0 - f.x))'};
        float spand = ${quiet ? '0.55 * (1.0 - smoothstep(0.035, 0.06, f.y))' : '1.0 - smoothstep(0.15, 0.2, f.y)'};
        float pane = fract(sin(dot(floor(cell), vec2(12.99, 78.23))) * 43758.5);
        float storey = fract(sin(floor(cell.y) * 91.7 + floor(cell.x / 5.0) * 7.3) * 43758.5);
        vec3 V = normalize(cameraPosition - vTall);
        float fres = pow(1.0 - abs(dot(face, V)), 3.0);
        vec3 base = diffuseColor.rgb;
        vec3 sky = vec3(0.62, 0.74, 0.86) * (0.8 + 0.35 * smoothstep(0.0, 220.0, vTall.y));
        vec3 glassy = base * (0.8 + 0.08 * pane + 0.14 * storey);
        glassy = mix(glassy, sky, 0.06 + 0.12 * fres);   // the real reflection now comes from the mirror map; a little haze stays far off
        frameMask = max(mull * 0.9, spand) * wall * fade;
        // only blue glass mirrors: the cream slabs, planters, fins and roofs merged into the same mesh stay matte
        darkGlass = mix(${quiet ? '1.0' : '0.3'}, 1.0, smoothstep(0.05, 0.3, base.b));   // near-black residential glass reflects less than bright office glass
        frameMask = max(frameMask, max(1.0 - wall, 1.0 - step(base.r * 1.4 + 0.002, base.b)));   // glass = clearly bluer than red, dark navy included
        ${quiet ? 'paneTilt = wall * fade * 0.008 * (vec3(pane, fract(pane * 7.3), fract(pane * 13.7)) - 0.5);' : ''}
        glassy = mix(glassy, base * 0.42, spand);
        glassy = mix(glassy, vec3(0.8, 0.83, 0.85), mull * 0.8);
        diffuseColor.rgb = mix(base * mix(1.0, 0.86, 1.0 - fade), mix(base, glassy, fade), wall);
      }`);
  };
  glazed.customProgramCacheKey = () => 'curtain-wall-mirror' + (quiet ? '-quiet' : '');
  return lightWindows(glazed, 2.6, 3.4, calm);   // calm: warm, softer window lights, no pink or blue tower tint (Nexus, Waterfront, Le Meridien)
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

// the residential slabs of Grand Marina (aerial photo): near-black glass, thin pale floor bands, a low plinth and a notched roof
function slab(parts, { x, z, w, d, floors, glass }) {
  // Grand Marina Saigon from the TwoG aerial and the night photo: dark glass shafts wrapped in pale vertical fins, dark corner columns,
  // a terrace ledge every 8 floors and a crown that steps in twice under a dark cap
  const h = floors * 3.4, base = 10, out = [];
  const FIN = 0xe4dfd2, DK = 0x2c3744;
  out.push(box(w * 1.14, base, d * 1.12, 0x4a4d52, 0, base / 2, 0), box(w * 1.2, 0.6, d * 1.18, FIN, 0, base + 0.3, 0));
  out.push(box(w, h, d, glass, 0, base + h / 2, 0));
  // vertical fins: pale, projecting, the main rhythm from far away
  const nl = Math.max(3, Math.round(w / 8)), ns = Math.max(3, Math.round(d / 8));   // half the fins it had, and slimmer: calm glass between them
  for (let i = 0; i <= nl; i++) for (const sg of [-1, 1]) out.push(box(0.5, h, 0.7, FIN, -w / 2 + 1.6 + (i * (w - 3.2)) / nl, base + h / 2, sg * (d / 2 + 0.5)));
  for (let i = 0; i <= ns; i++) for (const sg of [-1, 1]) out.push(box(0.7, h, 0.5, FIN, sg * (w / 2 + 0.5), base + h / 2, -d / 2 + 1.6 + (i * (d - 3.2)) / ns));
  // dark corner columns
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) out.push(box(1.5, h, 1.5, DK, sx * (w / 2 - 0.2), base + h / 2, sz * (d / 2 - 0.2)));
  // terrace ledges every 8 floors
  for (let f = 12; f < floors - 4; f += 12) out.push(box(w + 1.8, 0.5, d + 1.8, FIN, 0, base + f * 3.4, 0), box(w + 0.2, 0.9, d + 0.2, DK, 0, base + f * 3.4 - 0.7, 0));
  // crown: a ledge, two set-back blocks and a dark cap
  const top = base + h;
  out.push(box(w * 1.04, 1.2, d * 1.04, 0x8b939b, 0, top + 0.6, 0));
  out.push(box(w * 0.8, 7, d * 0.8, glass, 0, top + 4.7, 0), box(w * 0.86, 0.7, d * 0.86, FIN, 0, top + 8.4, 0));
  out.push(box(w * 0.58, 5, d * 0.58, 0x39414b, 0, top + 11.2, 0), box(w * 0.64, 0.6, d * 0.64, 0x9aa2aa, 0, top + 14, 0));
  for (const g of out) parts.push(g.applyMatrix4(new THREE.Matrix4().makeRotationY(MARINA.ry).setPosition(x, 0, z)));
}

// a hipped roof: a w x d base with a ridge 2*rl long along x, h high (flat-shaded, built from triangles so it reads as a real roof)
function hip(w, d, h, rl, color, x = 0, y = 0, z = 0) {
  const A = [-w / 2, 0, d / 2], B = [w / 2, 0, d / 2], C = [w / 2, 0, -d / 2], D = [-w / 2, 0, -d / 2], R1 = [rl, h, 0], R0 = [-rl, h, 0];
  const tris = [A, B, R1, A, R1, R0, C, D, R0, C, R0, R1, B, C, R1, D, A, R0];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(), 3));
  g.computeVertexNormals();
  g.translate(x, y, z);
  return paint(g, color);
}

// the real tower (photos): a plain square shaft with a bronze edge column, a band of nine projecting gold ledges,
// a slightly narrower upper block and a helipad roof. About 240 m, 55 floors, screens on all four faces.
// BM Windows elevation and the Blue Oblong street photo. The five outer
// terraces alternate with recessed decks. Dimensions below are visual estimates.
// CTBUH lists 240 m: the parapet is at 231 and the roof plant tops out at 240 (it was 7 m higher)
const ICON = { lower: 144, ledges: 34, upper: 43 };
const gardens = [1.16,1.04,1.22,1.07,1.25,1.08,1.21,1.05,1.12].map((scale,i)=>({
  scale, y: 10 + ICON.lower + 1.15 + i * (ICON.ledges - 2.6) / 8,
  dx: [0,0,-1,-.4,0,.6,1,0,0][i]
}));
// the podium (mia.vn aerial of the river front, baodautu.vn street view): a tall ground floor and four full storeys behind cream piers,
// each storey under a deep cream slab with planting on its edge; the slabs start and stop at different points, so the ends step.
// y is the slab's centre; x0..x1 and z0..z1 its edges (local, +x the river). Heights are read off the photo by its people and doors.
const DECKS = [
  { y: 7.0, x0: -22.2, x1: 24.2, z0: -43, z1: 18.3 },
  { y: 11.2, x0: -23.2, x1: 25.2, z0: -45, z1: 12.5 },
  { y: 15.4, x0: -22.6, x1: 24.4, z0: -44.4, z1: 15.5 },
  { y: 19.6, x0: -23.4, x1: 25.4, z0: -39.5, z1: 17.8 },
  { y: 23.8, x0: -22.0, x1: 23.6, z0: -37.5, z1: 16.6 },
];
const WALL = 19.6, wallEnd = [-39, -39, -39, -34.5];   // the glass line behind the slabs, and where each upper storey stops
function iconTower(parts, leds, gold, { x, z, w, d, glass }) {
  const base = 10, ry = MARINA.ry, out = [], metal = [], strips = [];
  const y1 = base + ICON.lower, y2 = y1 + ICON.ledges, y3 = y2 + ICON.upper;
  const slabs = [], CREAM = 0xe4d8c0, BRONZE = 0x8a6f52, lobby = [], room = [], face = w * .6;
  // storeys: dark glass set back behind the slabs, slim dark mullions, cream piers running up through all of them
  lobby.push(box(14 + WALL, 6.5, 56.9, 0x294555, (14 - WALL) / 2, 3.35, -10.55), box(7.5, 6.5, 21.6, 0x294555, 17.8, 3.35, -28.2));
  for (let i = 0; i < 4; i++) {
    const a = DECKS[i].y, b = DECKS[i + 1].y, h = b - a, z0 = wallEnd[i], zl = 17.9 - z0, zc = (17.9 + z0) / 2;
    lobby.push(box(WALL * 2, h, zl, 0x294555, 0, a + h / 2, zc));
    for (const side of [-1, 1]) for (let z = z0; z <= 17.9; z += 3.5) metal.push(box(.09, h, .07, 0x2a2826, side * (WALL + .05), a + h / 2, z));
    for (let x2 = -WALL; x2 <= WALL; x2 += 3.92) metal.push(box(.07, h, .09, 0x2a2826, x2, a + h / 2, z0 - .05));
  }
  for (let z = -39; z < -17; z += 4.4) metal.push(box(.09, 6.4, .08, 0x8f7656, 21.62, 3.35, z));
  for (let z = -39; z <= 17.9; z += 4.4) metal.push(box(.09, 6.4, .08, 0x8f7656, -WALL - .06, 3.35, z));
  for (let x2 = -WALL; x2 <= 21.5; x2 += 4.4) metal.push(box(.08, 6.4, .09, 0x8f7656, x2, 3.35, -39.06));
  metal.push(box(.1, .16, 22, 0x8f7656, 21.62, 3.2, -28), box(.1, .16, 56.9, 0x8f7656, -WALL - .06, 3.2, -10.55), box(41, .16, .1, 0x8f7656, 1, 3.2, -39.06));
  gold.push(box(.06, .12, 21.6, 0xffffff, 21.64, 5.9, -28), box(.06, .12, 56, 0xffffff, -WALL - .08, 5.9, -10.55), box(40.6, .12, .06, 0xffffff, 1, 5.9, -39.08));
  const pierZ = [-35.6, -28.6, -21.6, -14.6, -7.6, 0, 7.6, 14.6];
  for (const z of pierZ) for (const side of [-1, 1]) {
    const low = side < 0 ? 0 : 7, top = z < -34 ? 19.6 : 23.4;
    metal.push(box(.9, top - low, 1.7, CREAM, side * (WALL + .3), (top + low) / 2, z));
    if (side > 0 && z) metal.push(box(1.0, 6.5, 1.7, CREAM, face + .75, 3.35, z));
  }
  for (const x2 of [-13, -4.5, 4.5, 13]) metal.push(box(1.7, 19.6, .9, CREAM, x2, 9.8, -39.2));
  for (const { y, x0, x1, z0, z1 } of DECKS) {
    const W = x1 - x0, D = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    slabs.push(box(W, .95, D, CREAM, cx, y, cz));
    metal.push(box(W - .5, .1, D - .5, BRONZE, cx, y - .5, cz),       // the slab and its bronze soffit
      box(W + .16, .1, D + .16, 0xeae2d2, cx, y + .44, cz));                                                // a pale lip along the top edge
    for (const xe of [x0 + .85, x1 - .85]) metal.push(box(1.1, .1, D - .8, 0x40342a, xe, y + .52, cz));    // soil behind the lip
    metal.push(box(W - .8, .1, 1.1, 0x40342a, cx, y + .52, z0 + .85));
    gold.push(box(.1, .09, D - .4, 0xffffff, x1 - .35, y - .56, cz), box(.1, .09, D - .4, 0xffffff, x0 + .35, y - .56, cz), box(W - .4, .09, .1, 0xffffff, cx, y - .56, z0 + .35));
  }
  // the roof terrace at the far end: its rail. The deck and the lounge under the raking roof are in marinaRoof.js
  const roofY = 24.3;
  for (let k = 0; k <= 16; k++) metal.push(box(.06, 1.05, .06, 0xc9c6be, -20 + k * 2.5, roofY + .55, -35.6));
  metal.push(box(40, .06, .08, 0xc9c6be, 0, roofY + 1.1, -35.6));
  for (const side of [-1, 1]) { metal.push(box(.08, .06, 52, 0xc9c6be, side * 20.6, roofY + 1.1, -9.6)); for (let z = -35.6; z <= 16.4; z += 2.6) metal.push(box(.06, 1.05, .06, 0xc9c6be, side * 20.6, roofY + .55, z)); }

  // the double-height lobby on the fountain side: clear glass between bronze mullions, a lit travertine room behind it with the
  // building's gold arches (maisonoffice.vn, NAI interior photos), round columns, desks and seats
  for (let bay = -6; bay <= 6; bay++) {
    const z = bay * 2.6;
    metal.push(box(.16, 6.3, .09, 0xa98a5e, face + .06, 3.35, z - 1.3));
    if (Math.abs(bay) <= 1) {
      metal.push(box(.14, 2.9, .07, 0xa98a5e, face + .08, 1.65, z));
      for (const side of [-1, 1]) metal.push(box(.08, 1.3, .05, 0xe1c59a, face + .2, 1.45, z + side * .16));
    }
  }
  metal.push(box(.16, 6.3, .09, 0xa98a5e, face + .06, 3.35, 16.9), box(.2, .16, 33.8, 0xa98a5e, face + .06, 3.12, 0), box(.2, .14, 33.8, 0xa98a5e, face + .06, .28, 0));
  room.push(box(7.4, .1, 34.4, 0xe2d8c6, 17.8, .16, 0), box(.2, 6.3, 34.4, 0xd8c9ae, 14.2, 3.35, 0), box(7.4, .12, 34.4, 0xf0e8da, 17.8, 6.5, 0),
    box(7.4, 6.3, .2, 0xd8c9ae, 17.8, 3.35, -17.1), box(7.4, 6.3, .2, 0xd8c9ae, 17.8, 3.35, 17.1));
  for (let z = -16; z <= 16; z += 1.6) room.push(box(.05, 6.1, .05, 0xbda988, 14.33, 3.35, z));
  for (const z of [-11, 11]) room.push(cyl(.75, .75, 6.2, 0xeee6d8, 17.6, 3.3, z, 24));
  for (let k = 0; k < 4; k++) {
    const r = 2.5 - k * .32, at = 15.1 - k * .22;
    gold.push(paint(new THREE.TorusGeometry(r, .07, 8, 28, Math.PI).rotateY(Math.PI / 2).translate(at, 2.4, 0), 0xffffff));
    for (const side of [-1, 1]) gold.push(cyl(.07, .07, 2.2, 0xffffff, at, 1.3, side * r, 8));
  }
  room.push(box(.1, 4.2, 3, 0x6d5130, 14.36, 2.2, 0));
  for (const z of [-7, 7]) {
    room.push(box(1.0, 1.05, 4.2, 0x7a5a3a, 16.6, .74, z), box(1.2, .08, 4.4, 0xf3ede0, 16.6, 1.3, z));
    gold.push(box(.05, .07, 4.1, 0xffffff, 17.13, .5, z));
  }
  for (const z of [-13.6, 13.6]) for (const q of [-1, 1]) room.push(box(.9, .42, 1.7, 0x5d6b62, 19.6, .45, z + q * 1.2), box(.25, .8, 1.7, 0x53615a, 19.1, .75, z + q * 1.2));
  for (let z = -15; z <= 15; z += 3) gold.push(box(6.6, .05, .12, 0xffffff, 17.8, 6.42, z));
  // the entrance canopy, slim and higher than the doors
  metal.push(box(5.8, .24, 13.8, 0x3d4a50, face + 2.84, 4.2, 0), box(.15, .34, 13.95, 0xb59a72, face + 5.78, 4.2, 0));
  for (const side of [-1, 1]) {
    metal.push(cyl(.13, .16, 3.95, 0x94765c, face + 4.85, 2.15, side * 6.3, 14));
    gold.push(box(5.1, .06, .14, 0xffffff, face + 3.05, 4.05, side * 5.95));
  }
  gold.push(box(.18, .07, 12.1, 0xffffff, face + 5.5, 4.05, 0));
  room.push(box(.06, 4.7, 10.5, 0xd8c9ae, -24.95, 2.6, -1));   // the lit hall behind the garden door at the back
  leds.room = merge(room);
  leds.slabs = merge(slabs);
  const from = [out, metal, gold, lobby].map((l) => l.length);     // from here on: the shaft
  out.push(box(w, ICON.lower, d, glass, 0, base + ICON.lower / 2, 0));
  // the back of the shaft comes down to the ground behind the podium: glass, a stone plinth, the fins, and a lit garden door under a canopy
  out.push(box(4.1, base - .02, d, glass, -w / 2 + 2.05, base / 2 + .01, 0));
  metal.push(box(4.3, .7, d + .3, 0xb9b0a0, -w / 2 + 2.05, .35, 0));
  for (let i = 0; i <= 6; i++) metal.push(box(.38, base, .16, 0x4d5256, -w / 2 - .15, base / 2, w * (i / 6 - .5)));
  for (const s of [-1, 1]) metal.push(box(1.1, 5.4, .9, CREAM, -w / 2 - .35, 2.7, s * 5.2));
  metal.push(box(4.6, .28, 12.4, 0x3d4a50, -w / 2 - 2.0, 5.3, 0), box(.14, .4, 12.5, 0xb59a72, -w / 2 - 4.3, 5.3, 0));
  lobby.push(box(.12, 4.9, 9.4, 0x294555, -w / 2 - .3, 2.6, 0));
  for (let k = -3; k <= 3; k++) metal.push(box(.16, 4.9, .09, 0xa98a5e, -w / 2 - .38, 2.6, k * 1.5));
  metal.push(box(.16, .12, 9.4, 0xa98a5e, -w / 2 - .38, 3.0, 0));
  gold.push(box(.06, .1, 9.2, 0xffffff, -w / 2 - .4, 4.95, 0), box(3.8, .05, .14, 0xffffff, -w / 2 - 2.1, 5.14, -4.6), box(3.8, .05, .14, 0xffffff, -w / 2 - 2.1, 5.14, 4.6));
  // Recessed curtain wall behind the sky gardens.
  const core = w * .86, mid = y1 + ICON.ledges / 2;
  lobby.push(box(core, ICON.ledges, core, 0x294555, 0, mid, 0));
  for (const side of [-1,1]) for (let i = -3; i <= 3; i++) {
    const a = core * i / 6, edge = side * core / 2;
    metal.push(box(.11, ICON.ledges, .18, 0x25282a, a, mid, edge),
      box(.18, ICON.ledges, .11, 0x25282a, edge, mid, a));
  }

  for (const {scale,y,dx} of gardens) {
    const W=w*scale, D=d*scale;
    metal.push(box(W,1.15,D,0xe4d8c0,dx,y-.2,0), box(W+.14,.1,D+.14,0xeae2d2,dx,y+.36,0), box(W-.6,.12,D-.6,0x8a6f52,dx,y-.82,0));   // deep cream fascias, as in the aerial photo
    for (const side of [-1,1]) {
      // Recess the planting so the champagne fascia and warm soffit remain visible.
      metal.push(box(W-.8,.62,1.25,0xc6af89,dx,y+.58,side*(D/2-1)),
        box(1.25,.62,D-3,0xc6af89,dx+side*(W/2-1),y+.58,0));
      gold.push(box(W,.15,.14,0xffffff,dx,y-.7,side*(D/2+.02)),
        box(.14,.15,D,0xffffff,dx+side*(W/2+.02),y-.7,0));
    }
  }
  out.push(box(w * 0.98, ICON.upper, d * 0.98, glass, 0, y2 + ICON.upper / 2, 0));
  // Vertical fins carry narrow blue-white light channels. The flag covers the fins at night.
  const cap = w*.98, reveal = y3-14;
  for (const [start, end, width] of [[base,y1,w],[y2,reveal-1.6,cap],[reveal+1.6,y3,cap]]) {
    const h=end-start, centre=(start+end)/2;
    for (const side of [-1,1]) for (let i=0;i<=6;i++) {   // seven fins a side (there were 21, too many lines)
      const a=width*(i/6-.5), r=side*(width/2+.15);
      metal.push(box(.16,h,.38,0x4d5256,a,centre,r),box(.38,h,.16,0x4d5256,r,centre,a));
      strips.push(box(.10,h,.06,0xffffff,a,centre,r+side*.21),box(.06,h,.10,0xffffff,r+side*.21,centre,a));
    }
  }
  metal.push(box(cap+.44,3.2,cap+.44,0x18202a,0,reveal,0));
  for (const side of [-1,1]) {
    for (let i=0;i<12;i++) {
      const a=cap*((i+.5)/12-.5), r=side*(cap/2+.22);
      metal.push(box(.12,8.2,.52,0x565b5f,a,y3-4.1,r),box(.52,8.2,.12,0x565b5f,r,y3-4.1,a));
    }
    for (const level of [reveal-1.6,reveal+1.6,y3]) {
      metal.push(box(cap+1,.28,.6,0x949490,0,level,side*(cap/2+.24)),
        box(.6,.28,cap+1,0x949490,side*(cap/2+.24),level,0));
    }
  }
  metal.push(box(cap+.9,1.4,cap+.9,0x414953,0,y3+.7,0));
  gold.push(box(cap+1,.21,cap+1,0xffffff,0,y3+1.35,0));
  const frame = new THREE.Matrix4().makeRotationY(ry).setPosition(x,0,z);
  leds.band.push(merge(strips).applyMatrix4(shaftMatrix()).applyMatrix4(frame));

  // the roof (saigonoffice.com.vn aerial): two stepped plant rooms in pale louvres, a planted edge, and the window-cleaning crane
  for (const [pw, pd, ph, py, px2, pz2] of [[25, 23, 4.6, y3 + 1.4, 1, 0], [15, 13, 3.0, y3 + 6, 3, -1]]) {
    metal.push(box(pw, ph, pd, 0x8f9698, px2, py + ph / 2, pz2), box(pw + .5, .3, pd + .5, 0xc9ccca, px2, py + ph, pz2));
    for (let y = py + .5; y < py + ph - .3; y += .55) metal.push(box(pw + .16, .12, pd + .16, 0x6c7376, px2, y, pz2));
  }
  metal.push(box(2.2, 1.6, 2.2, 0x5a6064, -2, y3 + 9.9, 2), cyl(.35, .4, 2.4, 0x5a6064, -2, y3 + 11.6, 2, 12), box(13, .5, .5, 0x71787c, 1.5, y3 + 12.6, 2, 0, 0, .06), box(1.8, .8, .9, 0x5a6064, -5.2, y3 + 12.2, 2));
  const wide = shaftMatrix();
  [out, metal, gold, lobby].forEach((l, i) => { for (const part of l.slice(from[i])) part.applyMatrix4(wide); });
  leds.lobby = merge(lobby).applyMatrix4(frame);
  leds.frame = merge(metal).applyMatrix4(frame);
  leds.room.applyMatrix4(frame);
  leds.slabs.applyMatrix4(frame);
  for (const g of out) parts.push(g.applyMatrix4(new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z)));
  leds.beacon.push(new THREE.SphereGeometry(0.5, 10, 8).translate(8, y3 + 9.7, -6).applyMatrix4(shaftMatrix()).applyMatrix4(new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z)));
  return { y1, y2, y3 };
}

// the front of the tower (Maps, the user's photos and the TikTok flycam): a lawn with a patterned flower parterre,
// the old red-brick Ba Son building at one corner, paths, hedges and a lit pavilion on the quay
function front(g, lead) {
  const f = new THREE.Group();
  f.position.set(lead.x, 0, lead.z);
  f.rotation.y = MARINA.ry;
  g.add(f);
  const ground = [], steel = [], brick = [], roof = [], glowParts = [], pavGlow = [], hedge = [];
  // the lawn, from the podium path to the quay. It stops at z 29.8: it used to run on under the stage forecourt, the terraces and a sound tower.
  // Mown in 3 m stripes (the real lawn is striped), with grass grain and short tufts along its edges
  {
    const turf = [], X0 = 40.3, X1 = 71.9, Z0 = -59, Z1 = 29.8;
    for (let z = Z0, k = 0; z < Z1 - 0.01; z += 3, k++) { const l = Math.min(3, Z1 - z); turf.push(box(X1 - X0, 0.16, l, k % 2 ? 0x5b8a36 : 0x6b9a40, (X0 + X1) / 2, 0.1, z + l / 2)); }
    const lawn = mesh(merge(turf), grainGround(std({ roughness: 1 })), false);
    f.add(lawn);
    // the blades are drawn round the camera by carpet.js, which asks marinaLawn() below where the grass is
  }
  // the quay walk: the river wall is at site x 41.0 along the south stretch, but north of site z -59 the bank is at x 40.0 and bends inland at z -112, so the walk is 3.4 m wide there and 2.7 m (ending on the wall) on the north stretch, and stops at site z -97, where the bank starts to turn away
  ground.push(box(3.4, 0.2, 52.4, 0xd8d0be, 73.6, 0.14, 32.8), box(2.4, 0.2, 33.6, 0xd8d0be, 73.0, 0.14, -10.2));   // the north part is 0.3 m narrower and 4.4 m shorter: its edge stuck out beyond the veneer coping as a pale ledge
  // the quay walk was one flat slab: it gets alternating warm and pale granite bands every 1.8 m with fine joints, and a pale border line along both edges (my guess at the pattern;
  // river promenades such as Boat Quay and the Bund use banded granite like this)
  for (const [cx, w, z0, z1] of [[73.6, 3.4, 6.6, 59], [73.0, 2.4, -27, 6.6]]) {
    for (let z = z0, k = 0; z < z1 - 0.05; z += 1.8, k++) {
      const l = Math.min(1.8, z1 - z);
      ground.push(box(w - 0.5, 0.012, l - 0.04, k % 2 ? 0xc6bca4 : 0xe4dcc9, cx, 0.246, z + l / 2), box(w, 0.012, 0.04, 0xa59d8b, cx, 0.246, z));
    }
    ground.push(box(0.22, 0.014, z1 - z0, 0xeee8d8, cx - w / 2 + 0.11, 0.247, (z0 + z1) / 2), box(0.22, 0.014, z1 - z0, 0xeee8d8, cx + w / 2 - 0.11, 0.247, (z0 + z1) / 2));
  }
  // cross paths. The south one is 2.2 m wide and lies between the café sail and the raised planting strip (at 3.2 m half of it ran under the strip)
  const cross = [[-30, 3.2], [28.75, 2.2]];
  for (const [z, wide] of cross) ground.push(box(34, 0.2, wide, 0xd8d0be, 56, 0.14, z));
  ground.push(box(3.6, 0.2, 79.85, 0xd8d0be, 38.5, 0.14, -10.075));                          // path along the podium; it ends at the south cross path (it ran on through the strip and into the stage)
  // Connect the lobby threshold to the existing fountain walk at x=36.7.
  const threshold = lead.w * .6, run = 36.7 - threshold;
  ground.push(box(run,.15,13.8,0x88857e,threshold+run/2,.155,0));
  for (let row=0;row<10;row++) for (let bay=-4;bay<=4;bay++) {
    ground.push(box(run/10-.024,.02,1.47,Math.abs(bay)===4 ? 0x9d978b : (row+bay)%2 ? 0xded5c4 : 0xd3caba,
      threshold+(row+.5)*run/10,.24,bay*1.5));
  }
  for (const side of [-1,1]) ground.push(box(run,.022,.1,0xeee7d4,threshold+run/2,.24,side*5.26));
  f.add(lightPools([-4,0,4].map(z=>({x:24.8,y:.26,z,r:4.3,hy:2.9,halo:.08})),{power:.72,color:0xffd391}));
  // the three plain paths get the same banded granite as the quay walk: a pale border line each side, alternating panels 2.4 m long with fine joints. The border lines and panels stop
  // where the paths cross, so no two layers lie on the same height (that would flicker)
  {
    const inX = (z) => Math.abs(Math.abs(z) - 30) < 1.9;   // z inside a cross path
    for (const [z0, z1] of [[-50, -31.9], [-28.1, 27.6]]) {
      for (const sx of [-1, 1]) ground.push(box(0.18, 0.014, z1 - z0, 0xeee8d8, 38.5 + sx * 1.71, 0.247, (z0 + z1) / 2));
    }
    for (let z = -50, k = 0; z < 27; z += 2.4, k++) {
      const zc = z + 1.2;
      if (inX(zc) || inX(z + 0.2) || inX(z + 2.2)) continue;
      ground.push(box(3.0, 0.012, 2.36, k % 2 ? 0xc9bfa7 : 0xe4dcc9, 38.5, 0.246, zc), box(3.6, 0.012, 0.04, 0xa59d8b, 38.5, 0.246, z));
    }
    for (const [cz, wide] of cross) {
      for (const sz of [-1, 1]) ground.push(box(31.6, 0.014, 0.18, 0xeee8d8, 56.1, 0.247, cz + sz * (wide / 2 - 0.09)));
      for (let x = 40.3, k = 0; x < 71.7; x += 2.4, k++) {
        const l = Math.min(2.4, 71.7 - x);
        ground.push(box(l - 0.04, 0.012, wide - 0.4, k % 2 ? 0xc9bfa7 : 0xe4dcc9, x + l / 2, 0.246, cz), box(0.04, 0.012, wide, 0xa59d8b, x, 0.246, cz));
      }
    }
  }
  f.add(mesh(merge(ground), std({ roughness: 0.95 })));
  // the parterre: concentric diamonds of red, yellow and pink bedding on a green field
  const stairShrubs = [], PS = 0.46, PX = 64.2;   // the parterre is scaled to fit between the granite steps and the quay walk (it used to reach out over the river wall)   // PX: the parterre centre in x; it moved 1.8 m off the river so the quay walk can pass between its hedge and the railing
  const bed = canvasTexture(512, 448, (c, w, h) => {
    c.fillStyle = '#4f8f36'; c.fillRect(0, 0, w, h);
    c.translate(w / 2, h / 2);
    const cols = ['#c8303a', '#f2c230', '#e86aa0', '#f7f1d8', '#c8303a', '#f2c230'];
    for (let k = 6; k >= 1; k--) { c.save(); c.rotate(Math.PI / 4); c.fillStyle = cols[6 - k]; c.fillRect(-k * 26, -k * 26, k * 52, k * 52); c.restore(); }
    c.fillStyle = '#3f7a2d'; c.beginPath(); c.arc(0, 0, 22, 0, 6.3); c.fill();
  }, { repeat: false });
  const bedMesh = new THREE.Mesh(new THREE.PlaneGeometry(30 * PS, 26 * PS).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: bed, roughness: 0.95 }));
  bedMesh.position.set(PX, 0.22, 0);
  bedMesh.receiveShadow = true;
  f.add(bedMesh);
  // box hedge round the parterre
  for (const sz of [-1, 1]) hedge.push(box(31 * PS, 0.8, 0.9, 0x2f6a2a, PX, 0.6, sz * 13.6 * PS), box(0.9, 0.8, 27.6 * PS, 0x2f6a2a, PX + sz * 15.4 * PS, 0.6, 0));
  // the old red-brick building at the corner, hipped roof and white trim
  brick.push(box(17, 6.5, 9, 0xb55c48, 54, 3.4, -44), box(17.6, 0.5, 9.6, 0xe9e3d4, 54, 6.8, -44), box(17.4, 0.9, 9.4, 0x9a8f80, 54, 0.55, -44));
  // hipped clay-tile roof with two chimneys, tall arched windows with white frames and sills, a pedimented door, a string course
  const tile = [hip(19.4, 11, 3.3, 3.4, 0xa4442e, 54, 7.05, -44), box(7.4, 0.22, 0.5, 0x8c3a28, 54, 10.4, -44), box(1, 2.4, 1, 0x9a4a38, 50.5, 9.3, -44.6), box(1.3, 0.2, 1.3, 0xe9e3d4, 50.5, 10.5, -44.6), box(1, 2.4, 1, 0x9a4a38, 57.5, 9.3, -44.6), box(1.3, 0.2, 1.3, 0xe9e3d4, 57.5, 10.5, -44.6)];
  const trim = [box(17.3, 0.22, 0.24, 0xe9e3d4, 54, 5.0, -39.4)], glass = [];
  for (let i = 0; i < 8; i++) {
    const wx = 47.525 + i * 1.85;
    if (i === 3 || i === 4) { if (i === 3) { trim.push(box(2.1, 2.7, 0.14, 0xf0ebdc, 54, 2.35, -39.48), box(2.6, 0.3, 0.45, 0xf0ebdc, 54, 3.85, -39.4), box(1.8, 0.3, 0.9, 0xcdc6b6, 54, 0.95, -39.1)); glass.push(box(0.85, 2.4, 0.08, 0x2a3a4a, 53.5, 2.2, -39.4), box(0.85, 2.4, 0.08, 0x2a3a4a, 54.5, 2.2, -39.4)); } continue; }
    trim.push(box(1.05, 2.1, 0.12, 0xf0ebdc, wx, 2.95, -39.47), cyl(0.525, 0.525, 0.12, 0xf0ebdc, wx, 3.98, -39.47, 16, Math.PI / 2), box(1.3, 0.12, 0.3, 0xe9e3d4, wx, 1.85, -39.4));
    glass.push(box(0.8, 2.0, 0.06, 0x2a3a4a, wx, 2.95, -39.4), cyl(0.4, 0.4, 0.06, 0x2a3a4a, wx, 3.95, -39.4, 16, Math.PI / 2));
    trim.push(box(0.95, 1.0, 0.1, 0xf0ebdc, wx, 5.75, -39.45)); glass.push(box(0.75, 0.8, 0.06, 0x2a3a4a, wx, 5.75, -39.4));
  }
  f.add(mesh(merge(tile), std({ roughness: 0.75, side: THREE.DoubleSide })), mesh(merge(trim), std({ roughness: 0.7 })),
    new THREE.Mesh(merge(glass), glowAtNight(new THREE.MeshStandardMaterial({ color: 0x2a3a4a, roughness: 0.2, metalness: 0.4 }), 0xffd890, 1.1)));
  {   // the river end, the path end and the back were blank brick: the front's bays run on round them, tall arched windows below, small ones above
    const panes = [], bay = (along, face, ry) => {
      const put = (geo) => geo.applyMatrix4(new THREE.Matrix4().makeRotationY(ry).setPosition(ry === Math.PI ? along : face, 0, ry === Math.PI ? face : along)), add = (...l) => brick.push(...l.map(put));
      add(box(1.34, 2.3, 0.1, 0xefe8d9, 0, 2.2, 0.04), cyl(0.67, 0.67, 0.1, 0xefe8d9, 0, 3.35, 0.04, 28, Math.PI / 2), box(1.5, 0.14, 0.26, 0xefe8d9, 0, 1.05, 0.1), box(1.2, 1.24, 0.1, 0xefe8d9, 0, 5.35, 0.04), box(1.36, 0.12, 0.22, 0xefe8d9, 0, 4.7, 0.1), box(0.22, 0.34, 0.16, 0xefe8d9, 0, 4.1, 0.1));
      panes.push(...[box(1.04, 2.2, 0.06, 0x2b3b45, 0, 2.24, 0.08), cyl(0.52, 0.52, 0.06, 0x2b3b45, 0, 3.34, 0.08, 28, Math.PI / 2), box(0.92, 0.96, 0.06, 0x2b3b45, 0, 5.35, 0.08)].map(put));
      add(box(0.05, 2.7, 0.03, 0xefe8d9, 0, 2.5, 0.12), box(1.04, 0.05, 0.03, 0xefe8d9, 0, 2.5, 0.12), box(1.04, 0.05, 0.03, 0xefe8d9, 0, 3.32, 0.12), box(0.05, 0.96, 0.03, 0xefe8d9, 0, 5.35, 0.12), box(0.92, 0.05, 0.03, 0xefe8d9, 0, 5.35, 0.12));
    };
    for (let i = 0; i < 6; i++) bay(47.35 + i * 2.66, -48.5, Math.PI);
    for (const [face, ry] of [[62.5, Math.PI / 2], [45.5, -Math.PI / 2]]) for (const z of [-46.6, -44, -41.4]) bay(z, face, ry);
    for (let i = 0; i <= 6; i++) brick.push(box(0.42, 6.4, 0.26, 0xdfd0bb, 46.02 + i * 2.66, 3.4, -48.56));
    for (const face of [45.44, 62.56]) for (const z of [-48.1, -45.3, -42.7, -39.9]) brick.push(box(0.26, 6.4, 0.42, 0xdfd0bb, face, 3.4, z));
    f.add(new THREE.Mesh(merge(panes), glowAtNight(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0.4 }), 0xffc98a, 0.7)));
  }
  for (let i = 0; i < 9; i++) if (i !== 4) brick.push(box(0.5, 6.4, 0.4, 0xdfd0bb, 46.6 + i * 1.85, 3.4, -39.3));   // (none in front of the door)
  // a second low pavilion with a blue roof, and wide granite steps up to the podium
  {   // the garden pavilion: a glazed room on a stone plinth under a blue hipped roof with a lantern, a counter inside, planters at both ends
    // (on the north lawn beside the cross path: at z 36 it stood on the planting strip and the ends of the stage terraces)
    const cx = 65.6, cz = -35.4, wh = [], gl = [], blue = [], inside = [], pl = [];
    wh.push(box(9.6, 0.3, 5.6, 0xcfc8b8, cx, 0.3, cz), box(9.2, 0.2, 5.2, 0xe9e3d4, cx, 0.5, cz));
    for (const sz of [-1, 1]) {
      for (let i = 0; i <= 6; i++) wh.push(box(0.14, 2.7, 0.14, 0xf4efe4, cx - 4.5 + i * 1.5, 1.95, cz + sz * 2.4));
      wh.push(box(9.1, 0.12, 0.16, 0xf4efe4, cx, 3.25, cz + sz * 2.4), box(9.1, 0.1, 0.14, 0xf4efe4, cx, 1.1, cz + sz * 2.4), box(9.1, 0.08, 0.12, 0xf4efe4, cx, 2.5, cz + sz * 2.4));
      gl.push(box(8.9, 2.1, 0.04, 0x9fd3d8, cx, 2.15, cz + sz * 2.4));
    }
    for (const sx of [-1, 1]) {
      for (let k = 0; k <= 3; k++) wh.push(box(0.14, 2.7, 0.14, 0xf4efe4, cx + sx * 4.5, 1.95, cz - 2.4 + k * 1.6));
      wh.push(box(0.16, 0.12, 4.9, 0xf4efe4, cx + sx * 4.5, 3.25, cz), box(0.14, 0.1, 4.9, 0xf4efe4, cx + sx * 4.5, 1.1, cz));
      gl.push(box(0.04, 2.1, 4.7, 0x9fd3d8, cx + sx * 4.5, 2.15, cz));
      pl.push(box(0.9, 0.55, 5.4, 0xdad7cf, cx + sx * 5.5, 0.4, cz));
    }
    inside.push(box(5.2, 1.0, 0.7, 0x6f5a45, cx, 1.0, cz - 1.3), box(5.4, 0.08, 0.9, 0xd8cfbf, cx, 1.54, cz - 1.3), box(4.6, 0.1, 0.4, 0x8a6a48, cx, 2.2, cz - 2.2), box(0.06, 0.5, 0.06, 0x3a3d44, cx - 1.6, 0.95, cz + 0.2), box(1.1, 0.06, 1.1, 0x8a6a48, cx - 1.6, 1.25, cz + 0.2), box(1.1, 0.06, 1.1, 0x8a6a48, cx + 1.6, 1.25, cz + 0.2), box(0.06, 0.5, 0.06, 0x3a3d44, cx + 1.6, 0.95, cz + 0.2));
    blue.push(hip(11.2, 7.4, 1.7, 3.0, 0x4a78b8, cx, 3.3, cz), box(11.2, 0.2, 7.4, 0xf4efe4, cx, 3.2, cz), box(3.6, 0.5, 2.4, 0xf4efe4, cx, 5.2, cz), hip(4.4, 3.2, 0.9, 0.4, 0x4a78b8, cx, 5.45, cz));
    {   // glazed-tile roof detail: horizontal tile courses on every slope, cream hip and ridge caps, a finial on the lantern (the roof used to be one flat blue)
      const A1 = Math.atan(1.7 / 3.7), A2 = Math.atan(1.7 / 2.6), rn = [], capc = 0xf1ead8;   // the ridge is 6 m long (hip rl 3.0), so the end slopes are 2.6 m deep and steeper than the long ones
      for (let q = 1; q <= 6; q++) {
        const t = q * 0.135, y = 3.3 + 1.7 * t + 0.045, len = 11.2 - 5.2 * t;
        for (const sz of [-1, 1]) rn.push(box(len, 0.05, 0.16, 0x6d97d2, cx, y, cz + sz * 3.7 * (1 - t), 0, -sz * A1));
        const lz = 7.4 * (1 - t);
        for (const sx of [-1, 1]) rn.push(box(0.16, 0.05, lz, 0x6d97d2, cx + sx * (5.6 - 2.6 * t), y, cz, 0, 0, -sx * A2));
      }
      {   // the lantern roof (4.4 x 3.2 m base, ridge 0.8 m, 0.9 m high, sitting at y 5.45) gets the same courses: three on each slope
        const L1 = Math.atan(0.9 / 1.6), L2 = Math.atan(0.9 / 1.8);
        for (let q = 1; q <= 3; q++) {
          const t = q * 0.22, y = 5.45 + 0.9 * t + 0.04, len = 4.4 - 3.6 * t;
          for (const sz of [-1, 1]) rn.push(box(len, 0.04, 0.12, 0x6d97d2, cx, y, cz + sz * 1.6 * (1 - t), 0, -sz * L1));
          for (const sx of [-1, 1]) rn.push(box(0.12, 0.04, 3.2 * (1 - t), 0x6d97d2, cx + sx * (2.2 - 1.8 * t), y, cz, 0, 0, -sx * L2));
        }
      }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) rn.push(rod(v3(cx + sx * 5.6, 3.3, cz + sz * 3.7), v3(cx + sx * 3.0, 5.0, cz), 0.09, 0.07, capc, 5));
      rn.push(box(6.0, 0.14, 0.22, capc, cx, 5.0, cz));
      rn.push(rod(v3(cx, 6.2, cz), v3(cx, 7.1, cz), 0.07, 0.015, 0xe0b24a, 6), ball(0.14, 0xe0b24a, cx, 6.25, cz));
      blue.push(...rn);
    }
    pavGlow.push(box(8.8, 0.06, 4.6, 0xffffff, cx, 3.1, cz));
    pavGlow.push(box(8.4, 0.05, 4.3, 0xffffff, cx, 0.62, cz), box(4.4, 0.4, 0.06, 0xffffff, cx, 2.0, cz - 1.9));   // warm floor and a lit shelf, seen through the glass at night
    f.add(mesh(merge(wh), std({ roughness: 0.6 })), mesh(merge(pl), std({ roughness: 0.85 })), mesh(merge(inside), std({ roughness: 0.8 })), mesh(merge(blue), std({ roughness: 0.55, side: THREE.DoubleSide })),
      new THREE.Mesh(merge(gl), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.04, metalness: 0.4, transparent: true, opacity: 0.38, depthWrite: false })));
    const sp = []; for (const sx of [-1, 1]) for (let k = 0; k < 5; k++) sp.push({ x: cx + sx * 5.5, y: 0.65, z: cz - 2.1 + k * 1.05, ry: k * 1.9, s: 0.8 });
    f.add(instances(shrub(822, [0x3f8a2e, 0x57a23a]), leafMaterial, sp, false));
  }
  // wide granite steps: dark risers, pale treads with a proud nosing, cut joints every 4 m, steel handrails dividing the flight into three,
  // low planters with clipped shrubs at both ends of the top terrace
  const stepLeds = [];
  for (let i = 0; i < 5; i++) {
    const h = 0.3 + i * 0.3, x0 = 47.3 + i * 1.7;
    stepLeds.push(box(0.03, 0.04, 51.6, 0xffffff, x0 - 0.02, h - 0.13, 0));                              // warm LED line under each nosing, on at night
    brick.push(box(i === 4 ? 3.0 : 1.5, 0.01, 8, 0x8a8273, i === 4 ? 49 + i * 1.7 : x0 + 0.9, h + 0.004, 0));   // a darker granite band inlaid down the middle of each tread
    brick.push(box(3.4, h - 0.06, 52, 0x9a9080, 49 + i * 1.7, (h - 0.06) / 2, 0));                     // riser block
    brick.push(box(3.4, 0.07, 52, i % 2 ? 0xc4b89e : 0xcbbfa6, 49 + i * 1.7, h - 0.035, 0));         // tread slab
    brick.push(box(0.14, 0.09, 52.2, 0xe2d8c2, x0 + 0.03, h - 0.02, 0));                               // nosing
    for (let z = -24; z <= 24; z += 4) brick.push(box(i === 4 ? 3.2 : 1.6, 0.012, 0.03, 0x8f887a, i === 4 ? 49 + i * 1.7 : x0 + 0.9, h + 0.002, z));
  }
  f.add(new THREE.Mesh(merge(stepLeds), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xfff1d6 }), 0xffc680, 2.4)));
  // seating and planting set into the flight (Google Images: Shutterstock "sunlit urban plaza staircase", Chief Bricks granite steps, Wuhan MixC terraces): timber bench blocks on the lower treads and planter boxes with grasses higher up, staggered so the long flight is no longer one plain slab
  for (const sz of [-1, 1]) {
    for (const zz of [11.5, 17, 22.5]) {
      const z = sz * zz, th = 0.3 + 1 * 0.3;                                                      // lower treads: benches
      brick.push(box(1.1, 0.4, 3.2, 0x8a8a86, 51.2, th + 0.2, z));
      for (let q = 0; q < 4; q++) brick.push(box(1.18, 0.05, 0.7, q % 2 ? 0x9a6b3e : 0xa8764a, 51.2, th + 0.43, z - 1.2 + q * 0.8));
    }
    for (const zz of [13.5, 20]) {
      const z = sz * zz, th = 0.3 + 3 * 0.3;                                                      // higher treads: planter boxes
      brick.push(box(1.5, 0.55, 3.4, 0xb8b2a4, 54.6, th + 0.275, z), box(1.6, 0.06, 3.5, 0xd8d2c4, 54.6, th + 0.58, z), box(1.2, 0.03, 3.0, 0x3b2f26, 54.6, th + 0.57, z));
      for (let q = -1; q <= 1; q++) stairShrubs.push({ x: 54.6, y: th + 0.58, z: z + q * 1.0, ry: q * 2 + sz, s: 0.75 });
    }
  }
  brick.push(box(0.4, 1.6, 52.6, 0xcfc8b8, 58.1, 0.8, 0), box(0.5, 0.1, 52.8, 0xe9e3d4, 58.1, 1.62, 0));
  // its river side: honed granite panels in three tones with open joints, on a dark plinth, and a clipped hedge at the foot
  for (let z = -26.3, k = 0; z < 26; z += 2.63, k++) brick.push(box(0.05, 1.22, 2.59, [0xd8d0bf, 0xc9c0ae, 0xd1c8b7][(k * 2 + (k >> 2)) % 3], 58.31, 0.94, z + 1.315));
  brick.push(box(0.06, 0.3, 52.6, 0x7f7869, 58.32, 0.16, 0));
  for (let z = -25.6; z <= 25.6; z += 0.8) if (Math.abs(z) > 7.4) stairShrubs.push({ x: 58.95, y: 0.16, z, ry: z * 5, s: 0.7 });  // the back wall of the top terrace, with a coping
  for (const zr of [-8.7, 8.7]) {
    steel.push(rod(v3(47.5, 1.2, zr), v3(54.3, 2.4, zr), 0.035, 0.035, 0xc9d0d4, 8));
    for (let i = 0; i < 5; i++) steel.push(rod(v3(47.5 + i * 1.7, 0.3 + i * 0.3, zr), v3(47.5 + i * 1.7, 1.2 + i * 0.3, zr), 0.03, 0.03, 0xaeb6bb, 6));
  }
  // the top terrace is planted and furnished, so the long flight does not read as a bare grey slab: a clipped shrub strip with flower drifts along the back wall, and timber benches facing the river
  const terraceFlowers = [[], []], tr = rng(909);
  for (let z = -23; z <= 23; z += 0.95) { stairShrubs.push({ x: 57.45, y: 1.5, z: z + tr.range(-0.12, 0.12), ry: tr() * 6.3, s: 0.8 }); if (Math.abs(z) < 21) terraceFlowers[Math.floor((z + 23) / 6) % 2].push({ x: 56.5, y: 1.5, z: z + 0.4, ry: tr() * 6.3, s: 0.7 }); }
  for (let z = -18; z <= 18; z += 9) { if (Math.abs(z) < 1) continue; brick.push(box(0.5, 0.08, 2.0, 0x9a6b3e, 55.6, 1.95, z), box(0.08, 0.5, 2.0, 0x8a5c32, 55.95, 2.2, z, 0, 0, -0.15), box(0.1, 0.45, 0.1, 0x2f3238, 55.6, 1.72, z - 0.8), box(0.1, 0.45, 0.1, 0x2f3238, 55.6, 1.72, z + 0.8)); }
  for (const sz of [-1, 1]) brick.push(box(2.4, 0.7, 2.4, 0xcfc8b8, 56.4, 1.85, sz * 24.2), box(2.6, 0.08, 2.6, 0xe9e3d4, 56.4, 2.23, sz * 24.2));
  for (const sz of [-1, 1]) for (const dz of [-0.6, 0.6]) stairShrubs.push({ x: 56.4, y: 2.2, z: sz * 24.2 + dz, ry: dz * 3, s: 0.8 });
  // four single-colour flower beds on the plain grass strip between the podium path and the granite steps (found with a numeric scan: no trees or props there),
  // each with a low stone kerb, dark soil, a clipped shrub row at the back and a packed drift of one flower colour (Glass House recipe: one colour per bed)
  const bedFlowers = Array.from({ length: 7 }, () => []), bedRng = rng(931);
  [[12.5, 0, 0xe0407a], [20.5, 1, 0xf7f1d8], [-12.5, 2, 0xf2c230], [-20.5, 3, 0xe8563c], [-37, 4, 0x9b6bd6], [-44.5, 5, 0xf29a2e], [-52, 6, 0xf7f1d8]].forEach(([bz, bi]) => {
    const bx = 43.6, bw = 4.2, bd = 6.4;
    brick.push(box(bw + 0.5, 0.2, 0.22, 0xcfc8b8, bx, 0.28, bz - bd / 2), box(bw + 0.5, 0.2, 0.22, 0xcfc8b8, bx, 0.28, bz + bd / 2), box(0.22, 0.2, bd, 0xcfc8b8, bx - bw / 2, 0.28, bz), box(0.22, 0.2, bd, 0xcfc8b8, bx + bw / 2, 0.28, bz), box(bw, 0.1, bd, 0x4a3a2c, bx, 0.23, bz));
    for (let k = 0; k < 4; k++) stairShrubs.push({ x: bx + bw / 2 - 0.55, y: 0.26, z: bz - bd / 2 + 0.8 + k * (bd - 1.6) / 3, ry: k * 2, s: 0.7 });
    for (let k = 0; k < 120; k++) bedFlowers[bi].push({ x: bx - bw / 2 + 0.35 + bedRng() * (bw - 1.5), y: 0.26, z: bz - bd / 2 + 0.4 + bedRng() * (bd - 0.8), ry: bedRng() * 6.3, s: 0.5 + bedRng() * 0.25 });
  });
  {   // the empty north lawn (scan: nothing at x 62..76, z -46..-36): a wide lavender bed with a kerb, a clipped shrub rim, and two timber benches facing the river
    const bx = 67, bz = -48.4, bw = 7, bd = 9, lav = [];
    brick.push(box(bw + 0.5, 0.2, 0.22, 0xcfc8b8, bx, 0.28, bz - bd / 2), box(bw + 0.5, 0.2, 0.22, 0xcfc8b8, bx, 0.28, bz + bd / 2), box(0.22, 0.2, bd, 0xcfc8b8, bx - bw / 2, 0.28, bz), box(0.22, 0.2, bd, 0xcfc8b8, bx + bw / 2, 0.28, bz), box(bw, 0.1, bd, 0x4a3a2c, bx, 0.23, bz));
    for (let k = 0; k < 7; k++) stairShrubs.push({ x: bx - bw / 2 + 0.6, y: 0.26, z: bz - bd / 2 + 0.7 + k * (bd - 1.4) / 6, ry: k * 2.3, s: 0.7 });
    for (let k = 0; k < 220; k++) lav.push({ x: bx - bw / 2 + 1.1 + bedRng() * (bw - 1.7), y: 0.26, z: bz - bd / 2 + 0.4 + bedRng() * (bd - 0.8), ry: bedRng() * 6.3, s: 0.42 + bedRng() * 0.22 });
    f.add(instances(flowerClump(950, 0x9b6bd6), leafMaterial, lav, false));
    for (const bzz of [-52, -45]) brick.push(box(0.5, 0.08, 2.0, 0x9a6b3e, bx + bw / 2 + 1.6, 0.5, bzz), box(0.08, 0.5, 2.0, 0x8a5c32, bx + bw / 2 + 1.95, 0.75, bzz, 0, 0, -0.15), box(0.1, 0.45, 0.1, 0x2f3238, bx + bw / 2 + 1.6, 0.25, bzz - 0.8), box(0.1, 0.45, 0.1, 0x2f3238, bx + bw / 2 + 1.6, 0.25, bzz + 0.8));
  }
  for (let bi = 0; bi < 7; bi++) f.add(instances(flowerClump(940 + bi, [0xe0407a, 0xf7f1d8, 0xf2c230, 0xe8563c, 0x9b6bd6, 0xf29a2e, 0xf7f1d8][bi]), leafMaterial, bedFlowers[bi], false));
  f.add(mesh(merge(brick), std({ roughness: 0.85 })), mesh(merge(hedge), std({ roughness: 1 })));
  f.add(instances(shrub(824, [0x3a7a30, 0x4a8f34]), leafMaterial, stairShrubs, false), instances(flowerClump(825, 0xe0407a), leafMaterial, terraceFlowers[0], false), instances(flowerClump(826, 0xf7f1d8), leafMaterial, terraceFlowers[1], false));
  {   // the box hedge round the parterre gets leaves: a close row of clipped shrubs on top of the green core, so it reads as a hedge and not a green wall
    const hs = [], hr = rng(707);
    for (let x = PX - 15.4 * PS; x <= PX + 15.4 * PS + 0.01; x += 0.9) for (const sz of [-1, 1]) hs.push({ x, y: 0.82, z: sz * 13.6 * PS + hr.range(-0.1, 0.1), ry: hr() * 6.3, s: 0.9 });
    for (let z = -12.9 * PS; z <= 12.9 * PS + 0.01; z += 0.9) for (const sx of [-1, 1]) hs.push({ x: PX + sx * 15.4 * PS + hr.range(-0.1, 0.1), y: 0.82, z, ry: hr() * 6.3, s: 0.9 });
    f.add(instances(shrub(823, [0x2f6a2a, 0x3a7a30, 0x2a5e24]), leafMaterial, hs, false));
  }
  // the lit pavilion on the quay: white tiered roof on posts, glowing from inside
  const px = 67, pz = 24;   // (moved 2 m off the river: its posts stood in the quay walk where people stroll)
  // round grey steel tube posts with a base plate, two collars and a head bracket, as on the tensile market roofs in Wikimedia Commons (Ver-o-Peso Market, Belém: thick round posts with collars, a dome cap at each peak)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const qx = px + sx * 4.2, qz = pz + sz * 3;
    steel.push(cyl(0.13, 0.15, 3.6, 0xaab0b6, qx, 1.9, qz, 12), cyl(0.3, 0.3, 0.06, 0x7a8087, qx, 0.27, qz, 12), cyl(0.18, 0.18, 0.1, 0x8d9399, qx, 0.55, qz, 12), cyl(0.17, 0.17, 0.1, 0x8d9399, qx, 3.35, qz, 12), box(0.5, 0.1, 0.5, 0x7a8087, qx, 3.72, qz));
  }
  steel.push(box(9.6, 0.25, 7.2, 0xf4efe4, px, 3.8, pz), box(9.6, 0.07, 7.2, 0xcfc3ad, px, 0.205, pz), box(8.6, 0.075, 6.2, 0xe0d6c2, px, 0.208, pz));   // the café floor is flush paving now (warm granite with a paler field), not a raised cream plate that seemed to float
  roof.length = 0;
  {   // a tensile-fabric canopy like the white sails at Boat Quay (Wikimedia Commons photos): peaks to a mast, concave sides, edges that droop between the posts
    const HX = 5.3, HZ = 4.1, sail = new THREE.PlaneGeometry(HX * 2, HZ * 2, 18, 14).rotateX(-Math.PI / 2), pa = sail.attributes.position;
    for (let i = 0; i < pa.count; i++) {
      const nx = pa.getX(i) / HX, nz = pa.getZ(i) / HZ, r = Math.min(1, Math.pow(Math.pow(Math.abs(nx), 4) + Math.pow(Math.abs(nz), 4), 0.25));
      pa.setY(i, 3.95 + 3.2 * Math.pow(1 - r, 1.8) + 0.5 * Math.pow(Math.abs(nx * nz), 1.5));
    }
    sail.computeVertexNormals(); sail.translate(px, 0, pz);
    roof.push(paint(sail, 0xfbf4e2));
    {   // the hemmed edge: a cable running round the perimeter of the sail and tight at each corner, as on the Ver-o-Peso Market roofs (Wikimedia Commons)
      const ey = (nx, nz) => 3.95 + 0.5 * Math.pow(Math.abs(nx * nz), 1.5);
      const edge = [];
      for (let k = 0; k < 20; k++) edge.push([-1 + 2 * k / 20, -1]);
      for (let k = 0; k < 20; k++) edge.push([1, -1 + 2 * k / 20]);
      for (let k = 0; k < 20; k++) edge.push([1 - 2 * k / 20, 1]);
      for (let k = 0; k < 20; k++) edge.push([-1, 1 - 2 * k / 20]);
      for (let k = 0; k < edge.length; k++) {
        const [ax, az] = edge[k], [bx2, bz2] = edge[(k + 1) % edge.length];
        steel.push(rod(v3(px + ax * HX, ey(ax, az) - 0.02, pz + az * HZ), v3(px + bx2 * HX, ey(bx2, bz2) - 0.02, pz + bz2 * HZ), 0.045, 0.045, 0xe9e5d8, 5));
      }
    }
    steel.push(cyl(0.05, 0.09, 2.6, 0xdfdcd2, px, 7.4, pz, 8), ball(0.13, 0xdfdcd2, px, 8.75, pz));
    steel.push(ball(0.55, 0xece8dc, px, 7.2, pz, 2, 1, 0.3, 1), cyl(0.62, 0.62, 0.05, 0xb8bdc2, px, 7.05, pz, 16));   // dome cap ring at the peak                                      // the mast and finial
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) steel.push(rod(v3(px + sx * 4.2, 3.9, pz + sz * 3), v3(px + sx * 5.25, 4.4, pz + sz * 4.05), 0.04, 0.04, 0xdfdcd2, 6));   // corner stays
  }
  glowParts.push(box(8.6, 0.12, 6.2, 0xffffff, px, 3.62, pz));
  f.add(mesh(merge(steel), std({ roughness: 0.6 })), mesh(merge(roof), std({ roughness: 0.75, side: THREE.DoubleSide })));
  {   // three café tables under the canopy: round top with a coral cloth, steel pedestal, four white chairs (Boat Quay photo: tables and white plastic chairs under the sails)
    const fur = [];
    for (const [tx, tz, rot] of [[-2.7, -0.9, 0.2], [2.6, 1.0, 0.9], [-0.2, 1.7, 0.5]]) {
      const X = px + tx, Z = pz + tz;
      fur.push(cyl(0.05, 0.05, 0.7, 0xbfc5cb, X, 0.65, Z, 8), cyl(0.28, 0.3, 0.05, 0xbfc5cb, X, 0.32, Z, 12), cyl(0.5, 0.5, 0.05, 0xf3efe6, X, 1.02, Z, 16), cyl(0.5, 0.58, 0.28, 0xd9604c, X, 0.88, Z, 16));
      for (let k = 0; k < 4; k++) {
        const a = rot + k * Math.PI / 2, cx = X + Math.cos(a) * 0.82, cz = Z + Math.sin(a) * 0.82;
        fur.push(box(0.42, 0.05, 0.42, 0xf4f1ea, cx, 0.5, cz, -a), box(0.42, 0.42, 0.05, 0xf4f1ea, cx + Math.cos(a) * 0.19, 0.74, cz + Math.sin(a) * 0.19, -a));
        for (const [qx, qz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) fur.push(cyl(0.02, 0.02, 0.5, 0xbfc5cb, cx + qx * Math.cos(-a) - qz * Math.sin(-a), 0.25, cz + qx * Math.sin(-a) + qz * Math.cos(-a), 6));
      }
    }
    f.add(mesh(merge(fur), std({ roughness: 0.6 })));
  }
  f.add(new THREE.Mesh(merge(glowParts), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xfff3d8 }), 0xffe2a8, 2.2)));
  if (pavGlow.length) f.add(new THREE.Mesh(merge(pavGlow), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xffe9c4 }), 0xffc77a, 0.9)));   // the blue-roof pavilion's lit ceiling and floor: softer and warmer than the café canopy (they blew out to flat white)
  // lamp bollards along the paths, with soft pools; low yellow-lit planters toward the podium
  // (the row of short path bollards at lead x 73.8 is gone: it stood on the river railing line, and the big lamps and the river bollards of the promenade already light and edge the walk)
  f.add(lightPools([{ x: PX, y: 0.3, z: 0, r: 22, halo: 0 }, { x: px, y: 0.3, z: pz, r: 12, hy: 3.6, halo: 0.5 }, { x: 54, y: 0.3, z: -44, r: 12, halo: 0 }], { power: 0.5, color: 0xffe2b8 }));

  // ---- the south side, between the tower and the bridge (the user's two ground photos): a glass skirt sloping out from
  // the base, striped granite paving, lawn beds edged in pale stone, young trees held by timber stakes, a gravel bed, event umbrellas
  const sg = [], sTurf = [], sStone = [], sPara = [], youngSpots = [];
  sg.push(box(58, 0.14, 74, 0x8f9195, -11, 0.09, 61));                                                // grey paving
  for (let z = 30; z < 96; z += 6) sg.push(box(58, 0.16, 2.4, 0xe3dcc6, -11, 0.1, z));                // cream bands across it
  const lawnBed = (x0, x1, z0, z1) => {
    for (let z = z0, k = 0; z < z1 - 0.01; z += 3, k++) { const l = Math.min(3, z1 - z); sTurf.push(box(x1 - x0, 0.22, l, k % 2 ? 0x5b8a36 : 0x6b9a40, (x0 + x1) / 2, 0.12, z + l / 2)); }   // mown stripes
    sStone.push(box(x1 - x0 + 1.2, 0.28, 0.6, 0xdad7cf, (x0 + x1) / 2, 0.14, z0 - 0.3), box(x1 - x0 + 1.2, 0.28, 0.6, 0xdad7cf, (x0 + x1) / 2, 0.14, z1 + 0.3),
      box(0.6, 0.28, z1 - z0, 0xdad7cf, x0 - 0.3, 0.14, (z0 + z1) / 2), box(0.6, 0.28, z1 - z0, 0xdad7cf, x1 + 0.3, 0.14, (z0 + z1) / 2));
    for (let i = 0; i < 5; i++) youngSpots.push({ x: x0 + 3 + ((i * 7.3) % (x1 - x0 - 6)), y: 0.2, z: z0 + 3 + ((i * 11.1) % (z1 - z0 - 6)), ry: i * 1.7, s: 0.9 + (i % 3) * 0.1 });
  };
  lawnBed(-38, -14, 34, 62); lawnBed(-8, 12, 57, 90); lawnBed(-38, -14, 70, 92);
  sg.push(box(10, 0.16, 28, 0xc4b99d, 12, 0.12, 40));                                                 // gravel bed
  sStone.push(box(10.8, 0.3, 0.5, 0xcfcac0, 12, 0.15, 25.7), box(10.8, 0.3, 0.5, 0xcfcac0, 12, 0.15, 54.3), box(0.5, 0.3, 28.6, 0xcfcac0, 6.6, 0.15, 40), box(0.5, 0.3, 28.6, 0xcfcac0, 17.4, 0.15, 40));
  {   // the gravel bed (lead x 7 to 17, z 26 to 54) was a plain grey slab: now a planted gravel garden, a meandering line of pale stepping stones, clipped shrub mounds and drifts of white, yellow and
      // lavender flowers (the 'dry garden' beds of Singapore and Marina Bay plazas; the plant choice is a guess)
    const gr = rng(808), pathX = (z) => 12 + 1.7 * Math.sin((z - 26) * 0.32), shr = [], dr = [[0xf7f1d8, []], [0xf2c230, []], [0x9b6bd6, []]];
    for (let z = 26.8; z < 53.4; z += 0.7) sg.push(box(9.6, 0.004, 0.05, 0xa89d82, 12, 0.202, z));   // raked lines in the gravel
    for (let z = 27.2; z < 53; z += 1.15) { const px = pathX(z) + (gr() - 0.5) * 0.25; sStone.push(box(1.25, 0.05, 0.8, gr() < 0.5 ? 0xe6dfcd : 0xd2cab6, px, 0.225, z + (gr() - 0.5) * 0.2, (gr() - 0.5) * 0.5)); }
    for (let k = 0; k < 26; k++) { const z = 27.5 + gr() * 25, x = 8 + gr() * 8; if (Math.abs(x - pathX(z)) > 1.6) shr.push({ x, y: 0.2, z, ry: gr() * 6.3, s: 0.9 + gr() * 0.6 }); }
    for (const [i, [col, sp]] of dr.entries()) { const cz = 30 + i * 9, cx = 9.6 + (i % 2) * 5.6; for (let k = 0; k < 90; k++) { const a = gr() * 6.3, rr = gr() * 2.8, x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr * 1.3; if (Math.abs(x - pathX(z)) > 1.2 && x > 7.4 && x < 16.6 && z > 26.6 && z < 53.4) sp.push({ x, y: 0.2, z, ry: gr() * 6.3, s: 0.6 + gr() * 0.35 }); } }
    f.add(lightPools([{ x: 12, y: 0.3, z: 33, r: 9, halo: 0 }, { x: 12, y: 0.3, z: 47, r: 9, halo: 0 }], { power: 0.55, color: 0xffe2b8 }));   // soft warm pools so the garden is not black at night
    f.add(instances(shrub(826, [0x3a7a30, 0x4f9438]), leafMaterial, shr, false));
    for (const [col, sp] of dr) if (sp.length) f.add(instances(flowerClump(960 + dr.findIndex((d) => d[0] === col), col), leafMaterial, sp, false));
  }
  for (const [ux, uz, uc] of [[-4, 36, 0xfbf8ef], [-4, 44, 0xf3f0e6], [2, 40, 0xfbf8ef], [-10, 40, 0xf3f0e6], [-2, 52, 0xfbf8ef]]) sPara.push(...parasol(ux, 0.16, uz, uc, { r: 1.5, rim: 2.2 }));
  f.add(mesh(merge(sTurf), grainGround(std({ roughness: 1 })), false), mesh(merge(sg), std({ roughness: 0.9 })), mesh(merge(sStone), std({ roughness: 0.8 })), mesh(merge(sPara), std({ roughness: 0.75, side: THREE.DoubleSide })), plant(youngTree(21), youngSpots.filter((_, k) => k % 2 === 0)), plant(youngTree(22), youngSpots.filter((_, k) => k % 2 === 1)));
  // the glass skirt: a canted wall of teal glass that slopes out from the shaft to the paving
  // Land on the paving just before the gravel border.
  const rise = 13.8, faceZ = SHAFT.z + lead.d * SHAFT.sz / 2, skirtRun = 25.2 - faceZ, skirtW = lead.w * SHAFT.sx * 0.92;
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(skirtW, 0.3, Math.hypot(rise, skirtRun))
    .rotateX(Math.atan2(rise, skirtRun)).translate(SHAFT.x, 0.16 + rise / 2, faceZ + skirtRun / 2), new THREE.MeshStandardMaterial({ color: 0x7ec7cb, roughness: 0.08, metalness: 0.5, transparent: true, opacity: 0.8 }));
  f.add(skirt);
  f.add(lightPools([{ x: -11, y: 0.3, z: 61, r: 34, halo: 0 }], { power: 0.4, color: 0xffe6c0 }));

  // ---- the park lawn dressed like the developer's render of the tower park: shade trees in loose groups along the cross paths and
  // the lawn edges (kept clear of the parterre, the brick house and the pavilions), and timber benches facing the lawn on the podium path
  const r = rng(404), clear = (x, z) => !(x > 47 && x < 85 && Math.abs(z) < 17) && !(x > 43 && x < 65 && z > -50 && z < -37) && Math.hypot(x - 67, z - 24) > 8.5 && z < 26 && !(x > 57 && x < 75 && z > -42 && z < -31);   // none on the stage side of the lawn;   // keep trees 5 m clear of the blue-roof pavilion (they stood 3 to 4 m from its roof edge), and off the four stage terraces (lead x 52.9 to 65, z 37 on): two big trees stood in the steps
  const big = [], small = [];
  for (const zc of [-30, 30]) for (let x = 42; x <= 76; x += 6.5 + r() * 2) for (const side of [-1, 1]) {
    if (r() < 0.45) continue;
    const t = { x: x + r.range(-1, 1), y: 0.12, z: zc + side * r.range(4.5, 6.5), ry: r() * 6.3, s: r.range(0.9, 1.15) };
    if (t.z > -57 && t.z < 57 && clear(t.x, t.z)) (r() < 0.6 ? big : small).push(t);
  }
  for (const side of [-1, 1]) for (let x = 44; x <= 76; x += 8 + r() * 3) { const t = { x, y: 0.12, z: side * r.range(52, 56), ry: r() * 6.3, s: r.range(0.85, 1.05) }; if (clear(t.x, t.z)) big.push(t); }
  if (big.length) f.add(plant(shadeTree(41, [0x4a9a20, 0x5aa824]), big));
  if (small.length) f.add(plant(youngTree(42), small));
  const bench = [], benchLeg = [];
  for (let z = -48; z <= 24; z += 12) {
    if (Math.abs(z) < 4 || Math.abs(Math.abs(z) - 30) < 4) continue;
    bench.push(box(0.55, 0.1, 2.2, 0x8a6a48, 40.6, 0.5, z), box(0.12, 0.55, 2.2, 0x7a5c3d, 40.3, 0.85, z));
    for (const dz of [-0.9, 0.9]) benchLeg.push(box(0.5, 0.45, 0.1, 0x2d3036, 40.6, 0.25, z + dz));
  }
  if (bench.length) f.add(mesh(merge(bench), std({ roughness: 0.8 })), mesh(merge(benchLeg), std({ roughness: 0.6 })));

  // ---- the parterre gets real flowers: clumps of one colour per ring of the painted diamonds (same ring order as the texture),
  // so the bed stands up from the grass instead of lying flat
  {
    const fr = rng(505), ringCol = [0xc8303a, 0xf2c230, 0xe86aa0, 0xf7f1d8, 0xc8303a, 0xf2c230];   // outside in, as in the texture
    const buckets = new Map(), R1 = 2.15;                                                          // half-diagonal of one ring step, metres
    for (let gx = -13; gx <= 13; gx += 0.95) for (let gz = -13; gz <= 13; gz += 0.95) {
      const x = gx + fr.range(-0.3, 0.3), z = gz + fr.range(-0.3, 0.3), d = Math.abs(x) + Math.abs(z), k = Math.ceil(d / R1);   // k = 1 at the centre ... 6 at the rim
      if (k < 1 || k > 6 || d < 1.5 || Math.abs(x) > 14.2 || Math.abs(z) > 12.2) continue;
      const within = d - (k - 1) * R1;
      if (within < 0.35 || within > R1 - 0.35) continue;                                           // leave the seam between rings clear
      const col = ringCol[6 - k];
      if (!buckets.has(col)) buckets.set(col, []);
      buckets.get(col).push({ x: PX + x * PS, y: 0.22, z: z * PS, ry: fr() * 6.3, s: fr.range(0.85, 1.2) * 0.7 });
    }
    let n = 0;
    for (const [col, spots] of buckets) f.add(instances(flowerClump(610 + n++, col), leafMaterial, spots, false));
    // four raised round planters in the corners of the bed (they were flat painted discs): stone rim, dark soil, a clipped shrub with a ring of flowers
    const rim = [], soil = [], pFl = new Map(), pSh = [];
    for (const [cx, cz] of [[-5.1, -4.0], [5.1, -4.0], [-5.1, 4.0], [5.1, 4.0]]) {
      const X = PX + cx, Z = cz;
      rim.push(cyl(0.95, 1.02, 0.34, 0xe4dccb, X, 0.39, Z, 24), cyl(1.0, 1.0, 0.06, 0xf3eee2, X, 0.58, Z, 24));
      soil.push(cyl(0.82, 0.82, 0.3, 0x4a3a2c, X, 0.42, Z, 20));
      pSh.push({ x: X, y: 0.56, z: Z, ry: fr() * 6.3, s: 0.8 });
      for (let k = 0; k < 11; k++) { const a = k / 11 * Math.PI * 2 + fr() * 0.3, col = k % 2 ? 0xf2c230 : 0xc8303a; if (!pFl.has(col)) pFl.set(col, []); pFl.get(col).push({ x: X + Math.cos(a) * 0.62, y: 0.56, z: Z + Math.sin(a) * 0.62, ry: fr() * 6.3, s: 0.65 }); }
    }
    f.add(mesh(merge(rim), std({ roughness: 0.75 })), mesh(merge(soil), std({ roughness: 1 })), instances(shrub(830, [0x2f6a2a, 0x3a7a30, 0x2a5e24]), leafMaterial, pSh, false));
    for (const [col, spots] of pFl) f.add(instances(flowerClump(640 + n++, col), leafMaterial, spots, false));
  }

  // ---- the musical fountain plaza. Looked at three Wikimedia Commons photos of the Margaret Island musical fountain (Budapest, 01/03/07): a wide shallow
  // two-tier basin with a thick pale stone coping of flat slabs, one tall THICK white centre column with foam at its foot, soft fan-shaped plumes in a
  // ring, thick arcs flung outward over the water, small splashes on the surface, violet-pink light at dusk. Yerevan Republic Square for the paving.
  // Guessed: the exact spot and jet layout at Marina (no photo of it was found).
  {
    const FX = 43.4, paving = [], stone = [], slabs = [], spots = [];
    paving.push(cyl(5.3, 5.3, 0.1, 0xd6cdb9, FX, 0.2, 0, 56));
    for (const r of [4.75, 5.15]) paving.push(paint(new THREE.RingGeometry(r - 0.05, r + 0.05, 56).rotateX(-Math.PI / 2).translate(FX, 0.256, 0), 0xb9ae98));
    for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; paving.push(box(0.045, 0.012, 0.4, 0xb9ae98, FX + Math.cos(a) * 4.95, 0.256, Math.sin(a) * 4.95, -a + Math.PI / 2)); }
    stone.push(cyl(3.95, 4.0, 0.36, 0xd8c8a2, FX, 0.38, 0, 56));                                       // outer wall of the basin
    for (let k = 0; k < 28; k++) { const a = (k + 0.5) / 28 * Math.PI * 2; slabs.push(box(0.5, 0.14, 0.95, k % 2 ? 0xf0dfba : 0xe2cf9f, FX + Math.cos(a) * 3.98, 0.6, Math.sin(a) * 3.98, -a)); }   // coping slabs
    stone.push(cyl(1.75, 1.8, 0.3, 0xcfc5ae, FX, 0.55, 0, 40));                                        // the raised inner basin
    for (let k = 0; k < 16; k++) { const a = (k + 0.5) / 16 * Math.PI * 2; slabs.push(box(0.3, 0.1, 0.62, k % 2 ? 0xf0dfba : 0xe2cf9f, FX + Math.cos(a) * 1.83, 0.74, Math.sin(a) * 1.83, -a)); }
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2 + 0.3; spots.push(cyl(0.12, 0.12, 0.02, 0xffffff, FX + Math.cos(a) * 4.6, 0.262, Math.sin(a) * 4.6, 10)); }
    f.add(mesh(merge(paving), std({ roughness: 0.85 })), mesh(merge(stone), std({ roughness: 0.75 })), mesh(merge(slabs), std({ roughness: 0.65 })));
    f.add(new THREE.Mesh(merge(spots), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xcfd6d8 }), 0xd8a8ff, 2.0)));
    // water: outer pool, and a raised inner pool; both clear turquoise like the photos
    const wmat = new THREE.MeshStandardMaterial({ color: 0x1fb0c4, emissive: 0x0a5f6e, emissiveIntensity: 0.55, roughness: 0.05, metalness: 0.25, transparent: true, opacity: 0.97 });
    riverSurface(wmat);
    const w2 = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.62, 0.04, 40), wmat); w2.position.set(FX, 0.725, 0);
    f.add(w2);
    // the outer pool mirrors the tower, the jets and the sky, with the river's own waves bending the picture (a second render, only within 48 m of it)
    const pond = reflectingPond(new THREE.CircleGeometry(3.72, 64), new THREE.MeshStandardMaterial({ color: 0x10a0ac, roughness: 0.07, metalness: 0.25, emissive: 0x04606a, envMapIntensity: 0.8 }), 1.7);
    const co = Math.cos(MARINA.ry), si = Math.sin(MARINA.ry);
    pond.position.set(lead.x + FX * co, 0.606, lead.z - FX * si);
    g.add(pond);
    // a slim lamp ring under the coping (it was a 1.3 m wide opaque band that hid most of the water)
    f.add(new THREE.Mesh(new THREE.RingGeometry(3.56, 3.7, 64).rotateX(-Math.PI / 2).translate(FX, 0.61, 0), glowAtNight(new THREE.MeshStandardMaterial({ color: 0x7fd0d8, side: THREE.DoubleSide }), 0xb07cff, 0.8)));
    const Y0 = 0.76, tubes = [];
    const up = (g, x, z, y = Y0) => { g.translate(FX + x, y, z); tubes.push(g); };
    up(new THREE.CylinderGeometry(0.1, 0.24, 5.6, 14, 1, true).translate(0, 2.8, 0), 0, 0);              // the thick centre column
    up(new THREE.CylinderGeometry(0.06, 0.14, 3.4, 10, 1, true).translate(0, 1.7, 0), 0, 0);               // a second, shorter one inside it
    const bouquet = (cx, cz, y, h, n, reach, phase) => {                                                // a nozzle throwing a fan of thin arcs, like the soft plumes in the photos
      for (let k = 0; k < n; k++) {
        const a = phase + k / n * Math.PI * 2, rr = reach * (0.6 + 0.4 * ((k * 7) % 5) / 4), hh = h * (0.65 + 0.35 * ((k * 3) % 4) / 3);
        const from = new THREE.Vector3(FX + cx, y, cz), to = new THREE.Vector3(FX + cx + Math.cos(a) * rr, 0.62, cz + Math.sin(a) * rr);
        tubes.push(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(from, from.clone().lerp(to, 0.5).setY(y + hh), to), 16, 0.032, 5));
      }
    };
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + 0.2; bouquet(Math.cos(a) * 1.05, Math.sin(a) * 1.05, Y0, 1.7, 7, 0.9, a); }
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; bouquet(Math.cos(a) * 2.7, Math.sin(a) * 2.7, 0.62, 1.2, 6, 0.8, a); }
    const arc = (r0, r1, a, h, r) => {
      const from = new THREE.Vector3(FX + Math.cos(a) * r0, Y0, Math.sin(a) * r0), to = new THREE.Vector3(FX + Math.cos(a) * r1, 0.63, Math.sin(a) * r1);
      tubes.push(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(from, from.clone().lerp(to, 0.5).setY(Y0 + h), to), 24, r, 7));
    };
    for (let k = 0; k < 14; k++) arc(1.5, 3.4, k / 14 * Math.PI * 2 + 0.22, 2.1 + (k % 2) * 0.6, 0.065);   // thick arcs flung outward, as in photo 1
    for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2 + 0.1; up(new THREE.CylinderGeometry(0.05, 0.1, 0.5, 6, 1, true).translate(0, 0.25, 0), Math.cos(a) * 3.5, Math.sin(a) * 3.5, 0.62); }   // short nozzle sprays on the rim
    const jetMat = new THREE.ShaderMaterial({
      uniforms: { uTime: windTime, uNight: MOOD.uNight }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uTime; uniform float uNight; varying vec2 vUv;
        void main(){
          float run = 0.5 + 0.5 * sin(vUv.y * 24.0 + vUv.x * 6.0 - uTime * 9.0);
          float edge = 0.55 + 0.45 * sin(vUv.x * 40.0 + uTime * 3.0);
          vec3 col = mix(vec3(0.7, 0.86, 0.94), vec3(1.0), run * 0.7);
          vec3 tint = mix(vec3(0.62, 0.38, 1.0), vec3(1.0, 0.4, 0.72), 0.5 + 0.5 * sin(vUv.x * 9.0 + uTime * 0.6));
          col = mix(col, tint, uNight * 0.75);
          gl_FragColor = vec4(col, (0.3 + 0.2 * run + 0.06 * edge) * (1.0 - 0.45 * vUv.y) * (1.0 - 0.4 * uNight));
          #include <colorspace_fragment>
        }`,
    });
    f.add(new THREE.Mesh(mergeGeometries(tubes.map((g) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('normal'); return n; })), jetMat));
    // splashes where the water lands: each one a soft patch of foam with rings that spread and fade, so the mirror shows between them
    const splash = [];
    const drop = (r, x, y, z) => {
      const q = new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2).translate(FX + x, y, z);
      q.setAttribute('phase', new THREE.Float32BufferAttribute(new Array(4).fill((splash.length * 0.618) % 1), 1));
      splash.push(q);
    };
    drop(1.1, 0, 0.75, 0);
    for (const [n, r0, off, size, y] of [[8, 1.05, 0.2, 0.42, 0.752], [14, 3.2, 0.22, 0.5, 0.616], [10, 2.7, 0, 0.55, 0.618], [10, 2.1, 0.4, 0.42, 0.62]])
      for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + off; drop(size, Math.cos(a) * r0, y, Math.sin(a) * r0); }
    f.add(new THREE.Mesh(mergeGeometries(splash), new THREE.ShaderMaterial({
      uniforms: { uTime: windTime, uNight: MOOD.uNight }, transparent: true, depthWrite: false,
      vertexShader: 'attribute float phase; varying vec2 vUv; varying float vP; void main(){ vUv = uv; vP = phase; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uTime; uniform float uNight; varying vec2 vUv; varying float vP;
        void main(){
          vec2 q = vUv * 2.0 - 1.0; float d = length(q), a = atan(q.y, q.x);
          d += 0.035 * sin(a * 5.0 + vP * 40.0 + uTime) + 0.02 * sin(a * 9.0 - uTime * 1.7);
          float ring = 0.0;
          for (int i = 0; i < 2; i++) { float t = fract(uTime * 0.55 + vP + float(i) * 0.5); ring += exp(-pow((d - t * 0.9) / 0.055, 2.0)) * (1.0 - t); }
          float froth = exp(-d * d * 14.0) * (0.7 + 0.3 * sin(a * 7.0 + uTime * 6.0 + vP * 20.0));
          float alpha = (ring * 0.3 + froth * 0.6) * (1.0 - smoothstep(0.8, 1.0, d));
          gl_FragColor = vec4(mix(vec3(0.9, 0.97, 1.0), vec3(0.8, 0.68, 0.98), uNight * 0.7), alpha);
          #include <colorspace_fragment>
        }`,
    })));
    const seats = [];                                                                                    // two curved stone benches on the paving, as at plaza fountains (Yerevan photos)
    for (const sd of [-1, 1]) for (let k = 0; k < 6; k++) {
      const a = sd * Math.PI / 2 + (k - 2.5) * 0.17, bx = FX + Math.cos(a) * 5.9, bz = Math.sin(a) * 5.9;
      seats.push(box(0.55, 0.12, 1.05, 0xe9dcc0, bx, 0.62, bz, -a), box(0.4, 0.38, 0.9, 0xcdbf9d, bx, 0.4, bz, -a));
    }
    f.add(mesh(merge(seats), std({ roughness: 0.7 })));
    f.add(lightPools([{ x: FX, y: 0.65, z: 0, r: 8, hy: 1.4, halo: 0.3 }], { power: 0.5, color: 0xc9a8ff }));
  }

  // ---- the glass skirt gets a steel frame: edge rails and mullions, so it reads as a glazed canopy and not a loose plank
  {
    const sk = new THREE.Group(), W = skirtW, fr = [];
    // the same slope as the glass (the frame had stayed at the glass's old, steeper pose)
    sk.position.set(SHAFT.x, 0.16 + rise / 2, faceZ + skirtRun / 2);
    sk.rotation.x = Math.atan2(rise, skirtRun);
    sk.scale.z = Math.hypot(rise, skirtRun) / 14;
    for (const z of [-7, 7]) fr.push(box(W + 0.3, 0.34, 0.3, 0xdfe6e8, 0, 0.05, z));
    for (const x of [-W / 2, W / 2]) fr.push(box(0.3, 0.34, 14.2, 0xdfe6e8, x, 0.05, 0));
    for (let i = 1; i < 8; i++) fr.push(box(0.14, 0.3, 14, 0xdfe6e8, -W / 2 + (W / 8) * i, 0.05, 0));
    for (const z of [-3.5, 0, 3.5]) fr.push(box(W, 0.26, 0.12, 0xdfe6e8, 0, 0.05, z));
    sk.add(mesh(merge(fr), std({ roughness: 0.35, metalness: 0.5 })));
    f.add(sk);
  }
}

// is this world spot mown Marina lawn? Gives the height of the turf there, or null (carpet.js grows short blades on it)
export function marinaLawn(wx, wz) {
  const c = Math.cos(MARINA.ry), s = Math.sin(MARINA.ry), dx = wx + 150, dz = wz + 225;
  const x = dx * c - dz * s, z = dx * s + dz * c;                                  // the lead tower's own frame
  for (const [x0, x1, z0, z1] of [[-38, -14, 34, 62], [-8, 12, 57, 90], [-38, -14, 70, 92]]) if (x > x0 + 0.15 && x < x1 - 0.15 && z > z0 + 0.15 && z < z1 - 0.15) return 0.23;
  if (x < 40.5 || x > 71.7 || z < -58.8 || z > 27.4) return null;
  if (x > 46.2 && x < 59.4 && Math.abs(z) < 26.9) return null;                       // the granite steps
  if (x > 56.6 && Math.abs(z) < 7) return null;                                    // the parterre and its hedge
  if (Math.hypot(x - 43.4, z) < 6.5 || Math.abs(z + 30) < 1.75) return null;       // the fountain, the cross path
  if (x < 46.1 && [12.5, 20.5, -12.5, -20.5, -37, -44.5, -52].some((b) => Math.abs(z - b) < 3.5)) return null;   // flower beds
  if (x > 61.8 && z > 20) return null;                                             // the café floor
  if (x > 45.6 && x < 63.4 && z > -52.6 && z < -37.4) return null;                 // the brick house
  if (x > 59.4 && x < 72 && z > -39.6 && z < -31.2 || x > 63 && x < 71 && z > -53.4 && z < -43.4) return null;     // the blue pavilion, the lavender
  return 0.18;
}

// the riverside park's path (Marina site frame), and whether a world spot is on it: no tree is planted there
const PARK_WAY = [[-19, 50], [-9, 57.5], [-3, 65.5], [8, 72], [20, 78.5], [BANK - 12, 81.5], [BANK - 7.6, 81.5]];
export function onParkPath(wx, wz, pad = 2.6) {
  const c = Math.cos(MARINA.ry), s = Math.sin(MARINA.ry), dx = wx - MARINA.x, dz = wz - MARINA.z;
  return distToLine(PARK_WAY, dx * c - dz * s, dx * s + dz * c) < pad;
}

// The shaft above the podium. Masterise gives a standard floor of 1,843 m2, so the real tower is about 43 m a side; it was modelled 36 m square,
// which made it look too tall and thin. Everything on the shaft is built 36 m square and stretched here to 43 x 41 m. It stands flush with the
// lobby on the river side and the glass skirt on the bridge side, and grows toward the back, where it comes down to the ground.
const SHAFT = { sx: 43 / 36, sz: 41 / 36, x: -3, z: -1 };
const shaftMatrix = () => new THREE.Matrix4().makeScale(SHAFT.sx, 1, SHAFT.sz).setPosition(SHAFT.x, 0, SHAFT.z);
export function marina() {
  const g = new THREE.Group(), random = rng(77);
  g.name = 'marina';

  // ---------- the towers ----------
  const glass = glassMaterial(true, true);
  const gl = [], leds = { band: [], beacon: [] };
  const blue = 0x7a9fb8, teal = 0x6e9aa0, slate = 0x8296aa, silver = 0x93aab8;
  const sites = [
    { x: -150, z: -225, w: 36, d: 36, floors: 55, glass: 0x2a4560, crown: 'icon' },   // the lead tower: 55 floors, about 240 m, screens on every face
    { x: -252, z: -258, w: 30, d: 28, floors: 47, glass: 0x6f9ccc, crown: 'flat' },   // apartment tower 2
    { x: -226, z: -262, w: 28, d: 26, floors: 36, glass: 0x82abd6, crown: 'flat' },
    { x: -244, z: -292, w: 30, d: 28, floors: 52, glass: 0x75a0d0, crown: 'flat' },  // apartment tower 3
  ];
  const goldLines = [];
  iconTower(gl, leds, goldLines, sites[0]);
  for (const s of sites.slice(1)) slab(gl, { ...s, glass: 0x2f4560 });   // near-black blue glass, as in the aerial and night photos (was 0x4a6e98, read too light once mirrored)
  // the podium terraces are planted: leafy shrubs on the edge strips of the four cream slabs (same numbers as iconTower), a few in flower
  {
    const T = sites[0], R = new THREE.Matrix4().makeRotationY(MARINA.ry), tr = rng(808), shr = [], blm = [];
    for (const { y, x0, x1, z0, z1 } of DECKS) {
      const put = (lx, lz) => {
        if (tr() < 0.1) return;                                                       // small gaps, as on the real ledges
        const v = new THREE.Vector3(lx + tr.range(-0.15, 0.15), 0, lz + tr.range(-0.2, 0.2)).applyMatrix4(R);
        (tr() < 0.04 ? blm : shr).push({ x: T.x + v.x, y: y + 0.42, z: T.z + v.z, ry: tr() * 6.3, s: tr.range(1.0, 1.55), sy: tr.range(0.6, 0.85) });
      };
      for (let lz = z0 + 2; lz < z1 - 0.6; lz += 1.25) { put(x0 + 0.8, lz); put(x1 - 0.8, lz); }
      for (let lx = x0 + 0.8; lx < x1; lx += 1.25) put(lx, z0 + 0.8);
    }
    // the sky gardens high on the shaft: use the same offsets as the stepped slab edges
    const sky = [];
    for (const {scale,y,dx} of gardens) {
      const half = T.w*scale/2-1;
      const plantAt = (x,z) => {
        const v = new THREE.Vector3(x+dx,0,z).applyMatrix4(shaftMatrix()).applyMatrix4(R);
        sky.push({x:T.x+v.x,y:y+.74,z:T.z+v.z,ry:tr()*6.28,s:tr.range(1.65,2.15),sy:.53});
      };
      for (const side of [-1,1]) {
        for (let i=-half+.5;i<half;i+=1.85) plantAt(i,side*half);
        for (let i=-half+2;i<half-1;i+=1.85) plantAt(side*half,i);
      }
    }
    {   // and round the edge of the roof
      const top = 10 + ICON.lower + ICON.ledges + ICON.upper + 1.35;
      for (let a = -15.5; a <= 15.5; a += 1.7) for (const side of [-1, 1]) for (const [lx, lz] of [[a, side * 15.6], [side * 15.6, a]]) {
        const v = new THREE.Vector3(lx, 0, lz).applyMatrix4(shaftMatrix()).applyMatrix4(R);
        sky.push({ x: T.x + v.x, y: top, z: T.z + v.z, ry: tr() * 6.3, s: tr.range(1.2, 1.9), sy: .8 });
      }
    }
    g.add(instances(shrub(813, [0x396531, 0x59803b, 0x31562a]), leafMaterial, sky, false));
    g.add(instances(shrub(811, [0x2f6a28, 0x44803a, 0x275a22]), leafMaterial, shr, false), instances(flowerClump(812, 0xe0407a), leafMaterial, blm.map((p) => ({ ...p, s: p.s * 1.1 })), false));
  }
  const goldMoved = goldLines.map((m) => m.applyMatrix4(new THREE.Matrix4().makeRotationY(MARINA.ry).setPosition(sites[0].x, 0, sites[0].z)));
  g.add(mesh(merge(gl), glass, false));
  g.add(mesh(leds.lobby, coatedGlass({color:0x263e4b, roughness:.17, mirror:1.1}), false));
  g.add(mesh(leds.frame, std({roughness:.55,metalness:.12}), false), mesh(leds.slabs, std({ roughness: 0.75 })));
  const room = mesh(leds.room, boostAtNight(Object.assign(std({ roughness: 0.6 }), { emissive: new THREE.Color(0xffd9a4) }), 0.16, 0.3), false);
  room.receiveShadow = false;   // an indoor room: the sun's shadow map only speckled it
  g.add(room);
  {
    const T = sites[0], own = new THREE.Group();
    own.position.set(T.x, 0, T.z); own.rotation.y = MARINA.ry; g.add(own);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.05, 6.3, 33.8).translate(T.w * 0.6, 3.35, 0), new THREE.MeshStandardMaterial({ color: 0x9fc0c4, roughness: 0.05, metalness: 0.5, transparent: true, opacity: 0.12, depthWrite: false }));
    const lounge = roofLounge(); lounge.position.z = -1;       // clear of the wider shaft
    own.add(pane, lounge);
    // MARINA CENTRAL in white letters near the top of the river and bridge faces, as in the aerial photos
    const map = canvasTexture(1024, 400, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '500 150px "Helvetica Neue", Arial, sans-serif'; c.letterSpacing = '26px'; c.fillText('MARINA', w / 2 + 13, h * 0.28); c.fillText('CENTRAL', w / 2 + 13, h * 0.74); }, { repeat: false });
    const letters = glowAtNight(new THREE.MeshStandardMaterial({ map, transparent: true, alphaTest: 0.3, roughness: 0.4 }), 0xf4f8ff, 1.5);
    letters.emissiveMap = map;
    const yN = 10 + ICON.lower + ICON.ledges + ICON.upper - 6.4, out = T.w * 0.49 + 0.72;
    for (const a of [0, Math.PI / 2]) { const n = new THREE.Mesh(new THREE.PlaneGeometry(17, 6.64), letters); n.position.set(SHAFT.x + Math.sin(a) * (out * SHAFT.sx + 0.1), yN, SHAFT.z + Math.cos(a) * (out * SHAFT.sz + 0.1)); n.scale.setScalar(1.15); n.rotation.y = a; own.add(n); }
  }
  if (leds.band.length) g.add(new THREE.Mesh(merge(leds.band), glowAtNight(new THREE.MeshStandardMaterial({ color: 0x5c656b, roughness: 0.4 }), 0x77b4ff, 1.45)));
  // the lead tower wears an LED matrix on every face: a red field, and the yellow stars of National Day on the upper block
  const pix = (c, w, h) => { c.fillStyle = 'rgba(0,0,0,0.72)'; for (let y = 0; y < h; y += 4) c.fillRect(0, y + 3, w, 1); for (let x = 0; x < w; x += 4) c.fillRect(x + 3, 0, 1, h); };
  const star = (c, cx, cy, R) => { c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? R * 0.4 : R, a = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } c.closePath(); c.fill(); };
  // the screens are alive: words run down the shaft and change, a light band climbs, the flag ripples and the star pulses
  const dyn = (w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; return { cv, c: cv.getContext('2d'), tx }; };
  const lowerLed = dyn(128, 512), upperLed = dyn(256, 256);
  const stripes = lowerLed.tx, stars = upperLed.tx;
  const words = ['VIỆT NAM', '80 NĂM QUỐC KHÁNH', 'TỰ DO · HẠNH PHÚC', 'VƯƠN MÌNH', 'SÀI GÒN'];
  const drawLower = (t) => {
    const c = lowerLed.c;
    c.fillStyle = '#a80f1c'; c.fillRect(0, 0, 128, 512);
    for (let x = 0; x < 128; x += 4) { c.fillStyle = x % 8 ? '#ff2a3a' : '#ff6a70'; c.fillRect(x, 0, 2, 512); }
    const word = words[Math.floor(t / 9) % words.length];
    c.save(); c.translate(64, 0); c.rotate(Math.PI / 2);
    c.font = '800 54px "Helvetica Neue", Arial, sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'left';
    const len = c.measureText(word).width + 120, y0 = -((t * 70) % len);
    for (let k = 0; k < 3; k++) {
      c.fillStyle = '#ffffff'; c.fillText(word, y0 + k * len, 0);
      c.fillStyle = 'rgba(179,16,30,0.55)'; for (let x = y0 + k * len; x < y0 + k * len + len; x += 5) c.fillRect(x, -36, 1.5, 72);
    }
    c.restore();
    const band = 512 - ((t * 130) % 700);
    const gr = c.createLinearGradient(0, band - 60, 0, band + 60); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,200,200,0.38)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = gr; c.fillRect(0, band - 60, 128, 120);
    lowerLed.tx.needsUpdate = true;
  };
  const drawUpper = (t) => {
    const c = upperLed.c;
    for (let y = 0; y < 256; y += 4) { const l = 38 + 8 * Math.sin(y * 0.05 - t * 2.2); c.fillStyle = `hsl(352, 82%, ${l}%)`; c.fillRect(0, y, 256, 4); }
    c.fillStyle = '#ffd84a'; star(c, 128, 134, 88 + 7 * Math.sin(t * 2.4));
    pix(c, 256, 256);
    upperLed.tx.needsUpdate = true;
  };
  drawLower(0); drawUpper(0);
  let ledClock = 0;
  const lead = sites[0], skinMat = (map) => new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const lowerSkin = new THREE.Mesh(new THREE.BoxGeometry(lead.w + 1, ICON.lower, lead.d + 1).translate(0, 10 + ICON.lower / 2, 0).applyMatrix4(shaftMatrix()), skinMat(stripes));
  const upperSkin = new THREE.Mesh(new THREE.BoxGeometry(lead.w * 0.98 + 1.16, ICON.upper, lead.d * 0.98 + 1.16).translate(0, 10 + ICON.lower + ICON.ledges + ICON.upper / 2, 0).applyMatrix4(shaftMatrix()), skinMat(stars));
  const ledSkin = new THREE.Group();
  ledSkin.add(lowerSkin, upperSkin);
  ledSkin.position.set(lead.x, 0, lead.z);
  ledSkin.rotation.y = MARINA.ry;
  ledSkin.visible = false;
  g.add(ledSkin);
  g.add(mesh(merge(goldMoved), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xffe2a0 }), 0xffc472, 1.1), false));
  g.add(new THREE.Mesh(merge(leds.beacon), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xff4040 }), 0xff2a2a, 3.6)));

  // ---------- the riverfront site ----------
  const site = new THREE.Group();
  site.position.set(MARINA.x, 0, MARINA.z);
  site.rotation.y = MARINA.ry;
  g.add(site);

  const ground = [], steel = [], black = [], trim = [], strips = [];
  const plazaTrees = [];
  // a long paved forecourt behind a stone quay, with the kerb on the water's edge
  ground.push(box(66, 0.16, 118, 0xd3cbb9, (BANK - 66 / 2 - 4), 0.07, 0));                  // plaza paving x -29..37
  ground.push(box(7, 0.2, 118, 0xe3dccb, BANK - 3.5, 0.1, 0));                              // the promenade strip
  ground.push(box(1.28, 3.3, 118, 0x9b9488, BANK + 0.44, -1.55, 0));                           // quay wall down to the water
  ground.push(box(1.8, 0.33, 118, 0xbdb6a6, BANK - 0.1, 0.145, 0));                            // coping stone
  // the quay face is coursed granite, not a bare slab: a joint every 0.55 m up the wall, staggered vertical joints, a dark wet band at the waterline, iron mooring rings
  for (let y = -2.3; y <= -0.1; y += 0.55) ground.push(box(0.05, 0.035, 118, 0x6f695e, BANK + 1.08, y, 0));
  for (let row = 0; row < 5; row++) for (let z = -57 + (row % 2) * 1.6; z < 58; z += 3.2) ground.push(box(0.05, 0.5, 0.035, 0x6f695e, BANK + 1.08, -2.0 + row * 0.55, z));
  // every block has its own warm granite tone and stands a little proud, so the joints read as cut lines; the lowest course is wet and darker
  for (let row = 0; row < 4; row++) for (let z = -57 + (row % 2) * 1.6, k = 0; z < 55; z += 3.2, k++) ground.push(box(0.06, 0.505, 3.15, [[0x8d877a, 0x857f73, 0x938d80], [0xb9b0a0, 0xaca393, 0xc4bbab]][row ? 1 : 0][(k * 7 + row * 5) % 3], BANK + 1.09, -2.025 + row * 0.55, z + 1.6));
  ground.push(box(0.06, 0.5, 118, 0x5f6a63, BANK + 1.08, -2.25, 0), box(0.3, 0.12, 118, 0xd2ccbd, BANK + 0.85, 0.26, 0));
  for (let z = -54; z <= 54; z += 12) ground.push(cyl(0.2, 0.2, 0.08, 0x2f3238, BANK + 1.11, -0.7, z, 10, 0, Math.PI / 2));
  // (the quay wall faces are at x BANK+1.08: the city's own river wall mesh had its face at x 41.01 to 41.02 between site z 53 and 58, 1 to 2 cm in front of this wall's old face at 41.00, so its weathered blue-grey texture showed through as a patch)
  // north end of the Marina quay: the city's own river wall (from the map) lies 1.0 m further inland (face at site x 40.0), so the Marina wall used to end in a
  // 1 m step. A short angled wall return (face from x 41.0 at z -59 to x 40.0 at z -65) now leads one wall into the other, with the same coursing and coping.
  // The same wall continues north as a veneer in front of the city's wall (a ray scan at y -1.2 gave the city wall's face at site x 40.07 at z -65, 39.87 at -90, 39.65 at -95,
  // 39.08 at -100, 38.51 at -105 and 37.94 at -110, where it turns back to the river), so the whole quay shows one stone and one coursing instead of the city's blue-grey texture.
  // Each face point is at least 8 cm in front of the city wall. The first legs are a long, gentle return from the Marina wall (0.9 m over 27 m; the 6 m return it had before read as a hard step when seen head-on from the river).
  {
    const pts = [[BANK + 1.08, -59], [40.78, -66], [40.5, -73], [40.3, -80], [40.15, -86], [39.97, -90], [39.95, -93], [39.75, -95], [39.16, -100], [38.59, -105], [38.02, -110]];
    for (let i = 0; i + 1 < pts.length; i++) {
      const [fx, fz] = pts[i], [tx, tz] = pts[i + 1], L = Math.hypot(fx - tx, tz - fz), ry = Math.atan2(fx - tx, fz - tz);
      const nx = -(fz - tz) / L, nz = (fx - tx) / L;            // inward (west) normal of the face line
      const mx = (fx + tx) / 2, mz = (fz + tz) / 2, ex = i === 0 ? 0.1 : 0.2;
      ground.push(box(1.28, 3.3, L + ex, 0x9b9488, mx + nx * 0.64, -1.55, mz + nz * 0.64, ry));
      ground.push(box(1.8, 0.33, L + ex, 0xbdb6a6, mx + nx * 1.1, 0.145, mz + nz * 1.1, ry), box(0.3, 0.12, L + ex, 0xd2ccbd, mx + nx * 0.15, 0.26, mz + nz * 0.15, ry));
      for (let y = -2.3; y <= -0.1; y += 0.55) ground.push(box(0.05, 0.035, L + ex, 0x6f695e, mx - nx * 0.01, y, mz - nz * 0.01, ry));
      ground.push(box(0.06, 0.5, L + ex, 0x5f6a63, mx - nx * 0.01, -2.25, mz - nz * 0.01, ry));
      const dx = (tx - fx) / L, dz = (tz - fz) / L, n = Math.max(1, Math.round(L / 3.2)), bl = L / n;   // the same toned granite blocks as the Marina wall
      for (let row = 0; row < 4; row++) for (let q = 0; q < n; q++) { const s = (q + 0.5) * bl; ground.push(box(0.06, 0.505, bl - 0.05, [[0x8d877a, 0x857f73, 0x938d80], [0xb9b0a0, 0xaca393, 0xc4bbab]][row ? 1 : 0][(q * 7 + i * 4 + row * 5) % 3], fx + dx * s - nx * 0.02, -2.025 + row * 0.55, fz + dz * s - nz * 0.02, ry)); }
    }
  }
  // the event forecourt in front of the stage was one flat beige slab: now a granite pattern, wide tone bands along the stage, fine joints every 2.4 m each way, and a darker
  // border band where it meets the promenade (the paving of Boat Quay / Marina Bay promenades, from the earlier Wikimedia photos)
  for (let k = 0; k < 6; k++) ground.push(box(2.9, 0.025, 112, k % 2 ? 0xc9c0ab : 0xdad2bf, 11 + k * 3.0 - 6.2, 0.162, 0));
  for (let x = 4.8; x <= 18.6; x += 3.0) ground.push(box(0.07, 0.03, 112, 0xa59d8b, x, 0.168, 0));
  for (let z = -54; z <= 54; z += 2.4) ground.push(box(14.4, 0.03, 0.06, 0xa59d8b, 11.6, 0.169, z));
  ground.push(box(0.5, 0.035, 112, 0x8f877a, 18.8, 0.17, 0));
  // the open plaza south of the stage (site x -29 to -3, z 20 to 58) was a bare pale slab: it gets the same tone bands and joints as the forecourt, a pale border, and a round
  // inlay of concentric stone rings with spokes at its centre (granite plaza medallions, as on Boat Quay / Marina Bay; ring widths and tones are my guess), four benches round it, and four staked young trees
  // the 8 m strip between the plazas and the forecourt (site x -3 to 4.8) was the bare slab: the same tone bands, joints every 2.4 m, and a border where it meets the forecourt
  for (let k = 0; k < 3; k++) ground.push(box(2.6, 0.025, 112, k % 2 ? 0xc9c0ab : 0xdad2bf, -1.7 + k * 2.6, 0.162, 0));
  for (let z = -54; z <= 54; z += 2.4) ground.push(box(7.8, 0.03, 0.06, 0xa59d8b, 0.9, 0.169, z));
  // (the same plaza is mirrored on the north side of the stage, site z -58 to -20, which was still a bare pale slab with a loose map footway zig-zagging over it)
  for (const sg of [1, -1]) {
    const PZ = 39 * sg;
    for (let k = 0; k < 8; k++) ground.push(box(2.9, 0.025, 38, k % 2 ? 0xc9c0ab : 0xdad2bf, -27.55 + k * 3.0, 0.162, PZ));
    for (let z = 21.8; z < 58; z += 2.4) ground.push(box(24, 0.03, 0.06, 0xa59d8b, -15.5, 0.169, z * sg));
    ground.push(box(24.6, 0.035, 0.5, 0x8f877a, -15.5, 0.17, 20.3 * sg), box(24.6, 0.035, 0.5, 0x8f877a, -15.5, 0.17, 57.8 * sg), box(0.5, 0.035, 38, 0x8f877a, -3.2, 0.17, PZ));
    const MX = -15.5, MZ = PZ;
    for (const [r, col, y] of [[10, 0xcfc6b2, 0.172], [9.4, 0xe3dbc8, 0.176], [7.4, 0xb9b09c, 0.18], [6.8, 0xe6dfcd, 0.184], [3.6, 0xc4bba7, 0.188], [3.0, 0xefe9d8, 0.192]]) ground.push(cyl(r, r, 0.03, col, MX, y, MZ, 48));
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; ground.push(box(0.14, 0.034, 6.4, 0xa59d8b, MX + Math.sin(a) * 5.2, 0.196, MZ + Math.cos(a) * 5.2, a)); }
    ground.push(cyl(0.9, 0.9, 0.05, 0x9b9488, MX, 0.2, MZ, 24), cyl(0.5, 0.5, 0.06, 0xd9a441, MX, 0.21, MZ, 24));   // a bronze-coloured centre disc
    for (let k = 0; k < 3; k++) {   // three benches facing the inlay (the fourth, to the south-west, would stand on the road's asphalt): stone ends, timber seat and back
      const a0 = Math.PI / 4 + k * Math.PI / 2, a = sg > 0 ? a0 : Math.PI - a0, bx = MX + Math.sin(a0) * 11.8, bz = (39 + Math.cos(a0) * 11.8) * sg;   // (mirrored for the north plaza)
      trim.push(box(2.0, 0.07, 0.5, 0x8a6a48, bx, 0.52, bz, a), box(2.0, 0.4, 0.07, 0x8a6a48, bx + Math.sin(a) * 0.27, 0.78, bz + Math.cos(a) * 0.27, a));
      ground.push(box(0.12, 0.45, 0.45, 0x8f877a, bx + Math.cos(a) * 0.85, 0.3, bz - Math.sin(a) * 0.85, a), box(0.12, 0.45, 0.45, 0x8f877a, bx - Math.cos(a) * 0.85, 0.3, bz + Math.sin(a) * 0.85, a));
    }
    plazaTrees.push({ x: -25, y: 0.12, z: 26 * sg, ry: 1, s: 0.95 }, { x: -6, y: 0.12, z: 26 * sg, ry: 3, s: 0.95 }, { x: -5, y: 0.12, z: 44 * sg, ry: 4, s: 0.95 });
    // (the north plaza's fourth tree is gone: that corner lies inside the tower's podium)
  }
  // stepped terraces facing the stage
  for (let i = 0; i < 4; i++) ground.push(box(5.5, 0.34, 56 - i * 6, i % 2 ? 0xbcae92 : 0xe2d8c2, 21 + i * 2.2, 0.18 + i * 0.34 + 0.17, 0));
  // the terraces read as stone steps with timber seats (Bing Images: riverside amphitheatre steps, stone risers with a plank seat along each tread, stone paving behind; the proportions are guessed)
  for (let i = 0; i < 4; i++) {
    const L = 56 - i * 6, top = 0.18 + i * 0.34 + 0.34, xf = 18.25 + i * 2.2;              // length along z, tread height, the front (stage side) edge
    ground.push(box(0.14, 0.05, L, 0xeee8d8, xf + 0.07, top + 0.025, 0));                    // pale nosing along the front edge
    strips.push(box(0.12, 0.07, L - 0.6, 0xffffff, xf + 0.05, top - 0.02, 0));              // a thin LED line under the nosing, lit at night, so the steps read in the dark
    ground.push(box(0.04, 0.3, L - 0.4, 0x8f877a, xf - 0.01, top - 0.17, 0));                // a darker riser panel, so each step has a shadowed face
    for (let z = -L / 2 + 2.4; z < L / 2 - 1; z += 2.4) ground.push(box(i === 3 ? 5.2 : 2.0, 0.012, 0.045, 0xa59d8b, xf + (i === 3 ? 2.7 : 1.2), top + 0.006, z));   // paving joints across the tread
    for (let z = -L / 2 + 1.6; z + 8 <= L / 2 - 1.6; z += 8.4) trim.push(box(0.5, 0.08, 8.2, 0x9a6e44, xf + 0.6, top + 0.04, z + 4), box(0.5, 0.2, 0.3, 0x3c3f45, xf + 0.6, top - 0.06, z + 0.4), box(0.5, 0.2, 0.3, 0x3c3f45, xf + 0.6, top - 0.06, z + 7.8));   // timber seat planks in bays, with a gap between bays
  }
  // planting at the tier ends and on the two lawn strips (they were bare turf and bare steps)
  {
    const tsh = [], tfl = [[], [], []], tr3 = rng(931);
    for (let i = 0; i < 4; i++) { const L = 56 - i * 6, top = 0.18 + i * 0.34 + 0.34; for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) { tsh.push({ x: 21 + i * 2.2 + 0.2 + k * 0.9, y: top, z: sd * (L / 2 + 1.0), ry: k * 2.1, s: 0.8 }); if (k === 1) tfl[(i + (sd > 0 ? 1 : 0)) % 3].push({ x: 21 + i * 2.2 + 1.0, y: top, z: sd * (L / 2 + 1.9), ry: i, s: 0.9 }); } }
    for (const sd of [-1, 1]) {
      for (let x = -2; x <= 29; x += 1.9) tsh.push({ x, y: 0.6, z: sd * 33 + sd * (2.0 + tr3.range(-0.2, 0.2)), ry: tr3() * 6.3, s: 0.72 });   // a clipped rim on the road side of each strip
      for (let d = 0; d < 5; d++) for (let k = 0; k < 6; k++) tfl[(d + (sd > 0 ? 1 : 0)) % 3].push({ x: -1.5 + d * 6.2 + tr3.range(-1.3, 1.3), y: 0.6, z: sd * 33 + tr3.range(-1.5, 1.5), ry: tr3() * 6.3, s: 0.85 + tr3() * 0.25 });   // one-colour drifts along the strip
    }
    site.add(instances(shrub(932, [0x3a7a30, 0x4a8f34]), leafMaterial, tsh, false), instances(flowerClump(933, 0xe0407a), leafMaterial, tfl[0], false), instances(flowerClump(934, 0xf7f1d8), leafMaterial, tfl[1], false), instances(flowerClump(935, 0xf2c038), leafMaterial, tfl[2], false));
  }
  // planting strips beside the terraces
  site.add(mesh(merge([-1, 1].map((s) => box(34, 0.5, 5, 0x5f9038, 14, 0.35, s * 33))), grainGround(std({ roughness: 1 })), false));
  // a pale granite kerb round each raised lawn strip, so the 0.5 m slab reads as a planted bed and not a floating block; the soil shows as a dark line under the turf
  for (const s of [-1, 1]) {
    ground.push(box(34.6, 0.36, 0.3, 0xd8d0be, 14, 0.5, s * 33 - 2.65), box(34.6, 0.36, 0.3, 0xd8d0be, 14, 0.5, s * 33 + 2.65), box(0.3, 0.36, 5.6, 0xd8d0be, 14 - 17.15, 0.5, s * 33), box(0.3, 0.36, 5.6, 0xd8d0be, 14 + 17.15, 0.5, s * 33));
    ground.push(box(34, 0.1, 5, 0x6b5640, 14, 0.12, s * 33));
  }
  g.userData.ground = ground.length;

  // the stage: deck, apron, LED wall, side screens, truss and roof
  const SX = -4, SW = 22, SD = 34, SH = 1.5;
  ground.push(box(SW, SH, SD, DARK, SX, SH / 2, 0), box(SW + 0.6, 0.3, SD + 0.6, 0x24272d, SX, SH + 0.05, 0));   // the deck edge is dark like the deck (a pale steel rim read as a white plate under the stage)
  ground.push(box(2, 1.1, SD - 6, 0x202328, SX + SW / 2 + 1.6, 0.55, 0));                   // front step
  trim.push(box(SW - 2, 0.12, SD - 2, 0x3b3e47, SX, SH + 0.28, 0));
  // back truss frame: aluminium box truss (four chords with zigzag diagonals), as in the Google Images photos of outdoor concert stages
  // (Guangzhou Meile aluminium LED-screen truss, Made-in-China outdoor concert line array stage, Shutterstock stage truss banner)
  const lattice = (x0, y0, z0, x1, y1, z1, side, col = 0xb9bfc6) => {
    const a = v3(x1 - x0, y1 - y0, z1 - z0), len = a.length(); a.normalize();
    const up = Math.abs(a.y) < 0.9 ? v3(0, 1, 0) : v3(1, 0, 0), u = up.clone().cross(a).normalize(), w = a.clone().cross(u).normalize(), h = side / 2;
    const cs = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i, j]) => u.clone().multiplyScalar(i * h).add(w.clone().multiplyScalar(j * h)));
    const n = Math.max(1, Math.round(len / side)), at = (t, c) => v3(x0 + (x1 - x0) * t + c.x, y0 + (y1 - y0) * t + c.y, z0 + (z1 - z0) * t + c.z);
    for (const c of cs) steel.push(rod(at(0, c), at(1, c), 0.04, 0.04, col, 4));
    for (let k = 0; k < n; k++) for (let f = 0; f < 4; f++) {
      const c0 = cs[f], c1 = cs[(f + 1) % 4], t0 = k / n, t1 = (k + 1) / n;
      steel.push(k % 2 ? rod(at(t0, c1), at(t1, c0), 0.022, 0.022, col, 4) : rod(at(t0, c0), at(t1, c1), 0.022, 0.022, col, 4));
    }
  };
  for (const sz of [-1, 1]) for (const sx of [-1, 1]) {
    const px = SX + sx * (SW / 2 - 1), pz = sz * (SD / 2 - 1.2);
    lattice(px, SH, pz, px, 19.4, pz, 0.9);
    steel.push(box(1.6, 0.12, 1.6, 0x6b717a, px, SH + 0.06, pz), rod(v3(px, 7, pz), v3(px + sx * 2.4, SH, pz + sz * 2.4), 0.05, 0.05, 0xb9bfc6, 5));   // base plate and an angled leg stay
  }
  for (const sz of [-1, 1]) lattice(SX - SW / 2 + 1, 20, sz * (SD / 2 - 1.2), SX + SW / 2 - 1, 20, sz * (SD / 2 - 1.2), 1.1);   // roof beams along the stage front and back
  for (const sx of [-1, 1]) lattice(SX + sx * (SW / 2 - 1), 20, -(SD / 2 - 1.2), SX + sx * (SW / 2 - 1), 20, SD / 2 - 1.2, 1.1);   // and along both sides
  for (let i = -3; i <= 3; i++) lattice(SX - SW / 2 + 1, 19.2, i * 4.6, SX + SW / 2 - 1, 19.2, i * 4.6, 0.6);                   // cross trusses that carry the lights
  black.push(box(0.8, 14, SD - 4, BLACK, SX - SW / 2 + 0.6, 7.5 + SH, 0));                   // the wall behind the screen
  // roof panels over the stage (a flat acoustic roof with a slight pitch)
  black.push(box(SW - 1, 0.4, SD - 1.4, 0x1c1f24, SX, 20.8, 0));
  // spot-light bars on the front truss and delay speaker stacks on both sides
  const spots = [];
  for (let i = -6; i <= 6; i++) { black.push(box(0.9, 0.9, 0.9, 0x23262c, SX + SW / 2 - 2, 18.5, i * 2.4)); spots.push(box(0.5, 0.5, 0.35, 0xffffff, SX + SW / 2 - 1.5, 18.5, i * 2.4)); }
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
    const sy = 1.62 + k * 2.41, sz = s * (SD / 2 + 3);   // on the paving, cabinet on cabinet (they started 1.7 m up in the air, with gaps between them)
    if (!k) steel.push(box(2.8, 0.26, 2.8, 0x2c2f35, SX + 2, 0.29, sz));
    black.push(box(2.2, 2.4, 2.2, 0x1c1f24, SX + 2, sy, sz));
    steel.push(box(0.06, 2.1, 1.95, 0x3a3e46, SX + 3.13, sy, sz), box(0.12, 0.18, 0.5, 0x5a5f68, SX + 2, sy + 1.12, sz - 0.7), box(0.12, 0.18, 0.5, 0x5a5f68, SX + 2, sy + 1.12, sz + 0.7));   // grille face and corner fittings
    for (const dy of [-0.55, 0.55]) { black.push(cyl(0.5, 0.42, 0.08, 0x121418, SX + 3.17, sy + dy, sz, 14, 0, Math.PI / 2)); steel.push(cyl(0.14, 0.14, 0.1, 0x6b717a, SX + 3.2, sy + dy, sz, 8, 0, Math.PI / 2)); }   // two woofer cones with dust caps
  }
  // two tall LED columns on either side of the stage
  const columns = [];
  const LZ = SD / 2 + 4.4;   // close to the stage, clear of the sound towers that used to stand in front of the screens
  for (const s of [-1, 1]) {
    black.push(box(2.6, 15 + SH, 1.4, BLACK, SX + SW / 2 + 2, (15 + SH) / 2, s * LZ), box(3.2, 0.35, 2.0, 0x2c2f35, SX + SW / 2 + 2, 0.3, s * LZ));   // the column stands on the ground (its foot floated 1.5 m above the lawn) with a steel base plate
    columns.push(box(0.2, 13.6, 1.2, 0xffffff, SX + SW / 2 + 2 + 1.31, 7.6 + SH, s * LZ));
  }
  // line-array speaker hangs beside each LED column, built from Google Images photos (Facebook / Beta Three Audio post, ElectronicsHub 4-way guide, Q-SYS flown vs floor):
  // a rigging frame under the truss with two hoist chains, three deeper subwoofer cabinets at the top, then twelve wide trapezoid cabinets that fan open in a J-curve,
  // each with a dark grille and slot rows, and a black cable run down the back
  for (const s of [-1, 1]) {
    const hx = SX + SW / 2 + 3.9, hz = s * (SD / 2 + 8);
    black.push(box(0.7, 0.35, 3.4, 0x2c2f35, hx, 19.35, hz), box(0.35, 0.9, 0.3, 0x23262c, hx, 19.75, hz - 1.2), box(0.35, 0.9, 0.3, 0x23262c, hx, 19.75, hz + 1.2));
    // the sound tower: two lattice legs and a header truss carry the hang (its chains used to end in the open air), on outrigger feet with
    // concrete ballast and raking stays behind, as outdoor ground-support PA towers stand
    for (const dz of [-2.2, 2.2]) {
      lattice(hx, 0.4, hz + dz, hx, 20.9, hz + dz, 0.5);
      steel.push(box(4.4, 0.16, 0.36, 0x6b717a, hx - 0.7, 0.26, hz + dz), box(0.9, 0.1, 0.9, 0x6b717a, hx, 0.4, hz + dz), rod(v3(hx - 0.2, 10, hz + dz), v3(hx - 2.7, 0.35, hz + dz), 0.06, 0.06, 0xb9bfc6, 6));
      trim.push(box(1.2, 0.85, 1.0, 0xb9b3a6, hx - 2.3, 0.76, hz + dz));
    }
    lattice(hx, 20.9, hz - 2.6, hx, 20.9, hz + 2.6, 0.6);
    for (const dz of [-1.2, 1.2]) steel.push(rod(v3(hx, 19.9, hz + dz), v3(hx, 20.65, hz + dz), 0.05, 0.05, 0xaeb6bb, 6), box(0.16, 0.16, 0.16, 0xd8d8d8, hx, 19.2, hz + dz));   // chains up to the truss and shackles
    let cx = 0, cy = 18.7, prev = 0;
    for (let k = 0; k < 15; k++) {
      const sub = k < 3, th = sub ? -0.01 * k : -(0.006 * (k - 3) + 0.0014 * (k - 3) * (k - 3)), hh = sub ? 1.15 : 0.95, dd = sub ? 1.9 : 1.4, ww = sub ? 3.1 : 3.0;
      const mid = (th + prev) / 2;
      prev = th;
      // step down by the previous cabinet's half height and this one's half height along the bent axis
      if (k > 0) { const hp = (k - 1) < 3 ? 1.15 : 0.95; const step = (hp + hh) / 2 + 0.03; cx += Math.sin(mid) * step; cy -= Math.cos(mid) * step; }
      const c = Math.cos(th), sn = Math.sin(th), px = hx + cx, py = cy;
      black.push(box(dd, hh, ww, sub ? 0x15171b : 0x1b1d22, px, py, hz, 0, 0, th));
      const fx = px + (dd / 2) * c, fy = py + (dd / 2) * sn;                                             // front face centre
      steel.push(box(0.07, hh * 0.8, ww * 0.88, sub ? 0x32353c : 0x4a4f58, fx, fy, hz, 0, 0, th));                                         // grille plate
      if (!sub) for (const dy of [-0.26, -0.09, 0.09, 0.26]) steel.push(box(0.05, 0.035, ww * 0.84, 0x2a2d33, fx + 0.04 * c - dy * sn, fy + 0.04 * sn + dy * c, hz, 0, 0, th));   // slot rows
      else for (const dz of [-0.9, 0.9]) black.push(cyl(0.38, 0.38, 0.06, 0x0b0c0f, fx + 0.04 * c, fy + 0.04 * sn, hz + dz, 14, 0, Math.PI / 2 + th));   // sub ports
      steel.push(box(0.1, hh * 0.9, 0.12, 0x6b717a, px - (dd / 2) * c, py - (dd / 2) * sn, hz - ww / 2 - 0.04, 0, 0, th), box(0.1, hh * 0.9, 0.12, 0x6b717a, px - (dd / 2) * c, py - (dd / 2) * sn, hz + ww / 2 + 0.04, 0, 0, th));   // rigging strips on the back corners
    }
    {   // a ground stack of sub cabinets under the hang so the array touches the ground: stacked cabinets with a steel plinth, as in the flown-vs-ground-stacked photos
      const bot = cy - 0.55, nb = Math.max(1, Math.round((bot - 0.3) / 1.15)), bh = (bot - 0.3) / nb;
      steel.push(box(2.3, 0.3, 3.5, 0x2c2f35, hx, 0.3, hz));
      for (let k = 0; k < nb; k++) {
        const yy = 0.3 + bh * (k + 0.5);
        black.push(box(1.9, bh - 0.04, 3.1, 0x15171b, hx, yy, hz));
        steel.push(box(0.07, (bh - 0.04) * 0.8, 2.7, 0x32353c, hx + 0.97, yy, hz));
        for (const dz of [-0.9, 0.9]) black.push(cyl(0.38, 0.38, 0.06, 0x0b0c0f, hx + 1.0, yy, hz + dz, 14, 0, Math.PI / 2));
      }
    }
    for (const dz of [-1.0, 0.3]) black.push(rod(v3(hx - 0.7, 19, hz + dz), v3(hx - 1.1 + 0.5, cy + 0.4, hz + dz + 0.1), 0.03, 0.03, 0x0e0f12, 5));   // cables down the back
  }
  for (let i = -4; i <= 4; i++) { black.push(box(1.6, 1.2, 1.6, 0x1b1d22, SX + SW / 2 + 1.6, 1.7, i * 3.4)); steel.push(box(0.06, 0.9, 1.3, 0x3a3e46, SX + SW / 2 + 2.43, 1.7, i * 3.4), cyl(0.3, 0.3, 0.06, 0x101215, SX + SW / 2 + 2.47, 1.85, i * 3.4, 12, 0, Math.PI / 2)); }   // front-fill subs now stand on the step (they floated 0.4 m above it), with a grille plate and a cone
  // (the black front-of-house booth that stood 24 m in front of the stage is gone: a plain box with a roof that blocked the screen and had no reference)

  // promenade: railing, lamp posts, benches, bollards
  const lampHeads = [], lampSpots = [];
  // the river railing now matches the city's grey-blue balustrade that runs along the whole bank (riverwalk.js, from Street View): square posts with a cap and
  // a pyramid every 3 m, close balusters every 21 cm, scalloped arches under a top rail, and a low rail. (It was a stainless Boat Quay rail, so the railing changed style
  // at the junction with the park.) On the quay deck at y 0.2, so every height is the riverwalk's lowered by 0.12.
  const RB = 0x7d8f95, RC = 0x8a9ca2, RX0 = BANK - 0.6;
  // from z 40 the line eases 1.2 m toward the river so that at z 57 it meets the city's balustrade, which starts at x 40.66 (a ray scan): the two runs used to stop 1.3 m apart
  const RXf = (z) => { const t = Math.min(1, Math.max(0, (z - 40) / 17)); return RX0 + 1.2 * t * t * (3 - 2 * t); };
  for (let z = -96; z <= 57; z += 3) {   // it runs along the north stretch too (site z -96 to -57) and stops where the bank bends inland
    if (Math.abs(z) < 1) continue;   // the gate to the jetty (harbour walkway) at z 0: no post and no rails between the two gate posts at z -3 and 3
    const RX = RXf(z);
    steel.push(box(0.2, 1.3, 0.2, RB, RX, 0.85, z), box(0.28, 0.1, 0.28, RC, RX, 1.53, z), cyl(0.01, 0.15, 0.2, RC, RX, 1.66, z, 4, 0, 0, Math.PI / 4));
    if (z < 57 && z !== -3 && z !== 0) {
      const X1 = RXf(z + 3), ry = Math.atan2(X1 - RX, 3), at = (u) => RX + (X1 - RX) * u;   // a panel from this post to the next, along the (slightly bent) line
      steel.push(box(0.1, 0.1, 3, RB, at(0.5), 1.28, z + 1.5, ry), box(0.07, 0.07, 3, RB, at(0.5), 0.46, z + 1.5, ry));
      for (let k = 1; k <= 13; k++) steel.push(box(0.045, 0.85, 0.045, RB, at(k / 14), 0.8, z + 3 / 14 * k));
      for (let k = 1; k <= 11; k += 2) { const g = new THREE.TorusGeometry(0.2, 0.02, 4, 8, Math.PI); g.rotateY(Math.PI / 2 + ry); g.translate(at((k + 1) / 14), 0.93, z + 3 / 14 * (k + 1)); steel.push(paint(g, RB)); }
    }
  }
  {   // the railing follows the wall veneer north to z -108 (it stopped at -96 and the lawn edge beyond was open): the line keeps 0.25 m inside the wall face, which turns west at 0.118 m per metre
    const XN = (z) => RX0 + 0.118 * (z + 96);
    for (let z = -96; z > -108; z -= 3) {
      const xa = XN(z), xb = XN(z - 3), ry = Math.atan2(xb - xa, -3), at = (u) => xa + (xb - xa) * u;
      steel.push(box(0.2, 1.3, 0.2, RB, xb, 0.85, z - 3), box(0.28, 0.1, 0.28, RC, xb, 1.53, z - 3), cyl(0.01, 0.15, 0.2, RC, xb, 1.66, z - 3, 4, 0, 0, Math.PI / 4));
      steel.push(box(0.1, 0.1, 3, RB, at(0.5), 1.28, z - 1.5, ry), box(0.07, 0.07, 3, RB, at(0.5), 0.46, z - 1.5, ry));
      for (let k = 1; k <= 13; k++) steel.push(box(0.045, 0.85, 0.045, RB, at(k / 14), 0.8, z - 3 / 14 * k));
      for (let k = 1; k <= 11; k += 2) { const g = new THREE.TorusGeometry(0.2, 0.02, 4, 8, Math.PI); g.rotateY(Math.PI / 2 + ry); g.translate(at((k + 1) / 14), 0.93, z - 3 / 14 * (k + 1)); steel.push(paint(g, RB)); }
    }
  }
  { const x0 = RXf(57), len = 1.2, zc = 57 + len / 2;   // a last short panel closes the 1.2 m between this line's end post and the city balustrade's first post (z 58.2)
    steel.push(box(0.1, 0.1, len, RB, x0 + 0.03, 1.28, zc, 0.05), box(0.07, 0.07, len, RB, x0 + 0.03, 0.46, zc, 0.05));
    for (let k = 1; k <= 5; k++) steel.push(box(0.045, 0.85, 0.045, RB, x0 + 0.005 * k, 0.8, 57 + len / 6 * k)); }
  {   // the forecourt between the plazas and the promenade (x 5 to 33, 118 m long) was one flat pale slab: long bands 3.5 m wide in two tones, a joint at each band edge and a cross joint every 3.5 m (a guess at big granite slabs; the bands run along the river like the promenade)
    for (let k = 0; k < 8; k++) {
      const x = 5 + 1.75 + k * 3.5;
      if (k % 2) ground.push(box(3.44, 0.008, 118, 0xe0d8c6, x, 0.158, 0));
      ground.push(box(0.06, 0.008, 118, 0xa59d8b, 5 + k * 3.5, 0.1585, 0));
    }
    for (let z = -57; z <= 57; z += 3.5) ground.push(box(28, 0.006, 0.05, 0xb3ab99, 19, 0.1655, z));
  }
  {   // the banded quay walk of the tower frame ended at z -6.6: south of it the river promenade (64 m) was one plain pale strip once the stray footway was gone. It now continues in the same granite
    const cx = 39.0, w = 3.4, z0 = -6.6, z1 = 57;
    ground.push(box(w, 0.2, z1 - z0, 0xd8d0be, cx, 0.14, (z0 + z1) / 2));
    for (let z = z0, k = 0; z < z1 - 0.05; z += 1.8, k++) {
      const l = Math.min(1.8, z1 - z);
      ground.push(box(w - 0.5, 0.012, l - 0.04, k % 2 ? 0xc6bca4 : 0xe4dcc9, cx, 0.246, z + l / 2), box(w, 0.012, 0.04, 0xa59d8b, cx, 0.246, z));
    }
    ground.push(box(0.22, 0.014, z1 - z0, 0xeee8d8, cx - w / 2 + 0.11, 0.247, (z0 + z1) / 2));
  }
  for (let z = -45; z <= 45; z += 18) if (z + 9 !== 0) steel.push(box(0.75, 0.5, 2.2, 0x3a3d43, BANK - 3.0, 0.27, z + 9), box(0.8, 0.06, 2.3, 0x4a4d54, BANK - 3.0, 0.54, z + 9));   // granite seat blocks: 3 m back from the edge, so the strollers pass between them and the railing
  for (let z = -54; z <= 54; z += 18) steel.push(box(0.6, 0.45, 2.2, 0x7a6248, BANK - 8, 0.3, z + 8), box(0.12, 0.8, 2.2, 0x7a6248, BANK - 8.3, 0.8, z + 8));   // benches run along the walk and face the river, backrest on the lawn side
  const quayLamps = [];
  for (let z = -90; z <= 54; z += 12) quayLamps.push([z < -58 ? BANK - 2.6 : BANK - 5, z === -90 ? -93.5 : z]);   // the northmost lamp moves 3.5 m north: a river-bank tree stands 0.6 m from its spot
  quayLamps.push([-4.4, -49], [-4.4, -29], [-4.4, 29], [-4.4, 49], [-28.5, -50], [-28.5, -30], [-28.5, 30]);   // (none at -28.5, 50: that is the road)   // and on the west edge of the plazas, where the speaker shadows leave the paving dark in the evening   // and four on the east edge of the two plazas, which were dark at night
  for (const [LX, z] of quayLamps) {   // big double lamps every 12 m instead of 18, replacing the rows of small bollards
    if (LX > 0 && Math.abs(z + 42) < 1) continue;   // that spot is inside the white café pavilion (lead 69,24): no lamp post through its floor
    const DK = 0x2b2f35;   // on the north stretch the paving is only 2 m wide, so the lamps stand on its inner edge                                                              // dark iron lamp post, after the Singapore river-quay lamps (Coleman Bridge, Boat Quay)
    steel.push(cyl(0.3, 0.34, 0.5, DK, LX, 0.25, z, 12), cyl(0.2, 0.3, 0.5, DK, LX, 0.7, z, 12), cyl(0.07, 0.15, 5.6, DK, LX, 3.5, z, 12), cyl(0.15, 0.15, 0.14, DK, LX, 1.5, z, 12), cyl(0.13, 0.13, 0.12, DK, LX, 5.5, z, 12), cyl(0.1, 0.07, 0.3, DK, LX, 6.5, z, 12));
    for (const sd of [-1, 1]) {                                                                         // two curved arms, a lantern at the end of each
      steel.push(rod(v3(LX, 6.0, z), v3(LX + sd * 0.5, 6.45, z), 0.05, 0.04, DK, 6), rod(v3(LX + sd * 0.5, 6.45, z), v3(LX + sd * 1.1, 6.35, z), 0.04, 0.04, DK, 6));
      steel.push(cyl(0.0, 0.3, 0.2, DK, LX + sd * 1.1, 6.82, z, 4, 0, 0, Math.PI / 4), cyl(0.2, 0.2, 0.05, DK, LX + sd * 1.1, 6.18, z, 8));   // roof and base plate of the lantern
      lampHeads.push(box(0.3, 0.5, 0.3, 0xffffff, LX + sd * 1.1, 6.5, z));
    }
    lampSpots.push({ x: LX + 1.1, y: 0.25, z, r: 10, hy: 6, halo: 0.9 }, { x: LX - 1.1, y: 0.25, z, r: 8, hy: 6, halo: 0.5 });
  }
  for (let z = -57; z <= 57; z += 19) if (Math.abs(z) > 2) steel.push(cyl(0.2, 0.22, 0.7, 0x2d3036, BANK - 2.4, 0.45, z, 12), cyl(0.205, 0.205, 0.07, 0xe9e3d2, BANK - 2.4, 0.62, z, 12), cyl(0.12, 0.2, 0.1, 0x3b4048, BANK - 2.4, 0.84, z, 12));

  // jetty to the barges and the piles under it
  const JX0 = BANK + 0.5, JX1 = BANK + 30;
  ground.push(box(JX1 - JX0, 0.3, 4.4, 0x8a6a48, (JX0 + JX1) / 2, 0.0, 0));
  for (let x = JX0 + 1; x < JX1; x += 4) for (const s of [-1, 1]) steel.push(cyl(0.22, 0.26, 4.2, 0x4a4036, x, -2.0, s * 2.0, 8));
  for (let x = JX0 + 2; x < JX1; x += 6) steel.push(box(0.1, 1.0, 0.1, STEEL, x, 0.6, 2.1), box(0.1, 1.0, 0.1, STEEL, x, 0.6, -2.1));
  trim.push(box(JX1 - JX0, 0.08, 0.1, 0xf2efe6, (JX0 + JX1) / 2, 1.1, 2.1), box(JX1 - JX0, 0.08, 0.1, 0xf2efe6, (JX0 + JX1) / 2, 1.1, -2.1));
  // jetty detail (Wikimedia / Bing photos of timber piers: boards with dark joints, capped piles with a wet band, cross braces, bollards on the end)
  for (let x = JX0 + 0.4; x < JX1; x += 0.55) black.push(box(0.035, 0.012, 4.4, 0x5a432c, x, 0.158, 0));
  for (let x = JX0 + 1; x < JX1; x += 4) for (const sd of [-1, 1]) {
    black.push(box(0.5, 0.12, 0.5, 0x3a2f26, x, 0.0 - 0.04, sd * 2.0), cyl(0.27, 0.27, 0.35, 0x2e2a26, x, -1.85, sd * 2.0, 8));
    if (x + 4 < JX1) steel.push(rod(v3(x, -1.8, sd * 2.0), v3(x + 4, -0.3, sd * 2.0), 0.04, 0.04, 0x5a4a3a, 5), rod(v3(x, -0.3, sd * 2.0), v3(x + 4, -1.8, sd * 2.0), 0.04, 0.04, 0x5a4a3a, 5));
  }
  for (const sd of [-1, 1]) steel.push(cyl(0.2, 0.26, 0.6, 0x2d3036, JX1 - 0.7, 0.45, sd * 1.6, 10), cyl(0.28, 0.2, 0.1, 0x3b4048, JX1 - 0.7, 0.8, sd * 1.6, 10));

  // trees on the lawn strips and a few along the promenade
  const crowns = [], trunks = [], lawnTrees = [], quayTrees = [];
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) lawnTrees.push({ x: i * 5.2, y: 0.1, z: s * (33 + random.range(-1.2, 1.2)), ry: random() * 6.3, s: random.range(0.85, 1.1) });
  for (let z = -48; z <= 48; z += 24) if (Math.abs(z) > 20) quayTrees.push({ x: BANK - 11, y: 0.1, z, ry: random() * 6.3, s: 0.75 });   // none in front of the stage (z -17..17): it hid the LED wall from the steps and the river
  site.add(plant(shadeTree(31, [0x4a9a20, 0x5aa824]), lawnTrees), plant(youngTree(33), quayTrees), plant(youngTree(34), plazaTrees));

  // ---------- night decoration: fairy lights in the trees, LED edges, light arches ----------
  const fairy = [];
  const siteWorld = (x, z) => [MARINA.x + x * Math.cos(MARINA.ry) + z * Math.sin(MARINA.ry), MARINA.z - x * Math.sin(MARINA.ry) + z * Math.cos(MARINA.ry)];
  const wrap = (x, y, z, r) => { if (treeRemoved(...siteWorld(x, z))) return; for (let k = 0; k < 16; k++) { const a = k * 2.4, e = (k % 5) / 5; fairy.push(new THREE.SphereGeometry(0.05, 5, 4).translate(x + Math.cos(a) * r * (0.55 + 0.4 * e), y + (e - 0.3) * r, z + Math.sin(a) * r * (0.55 + 0.4 * e))); } };
  // (the fairy-light wraps over the two lawn strips are gone: no tree stood there, so the bulbs hung in mid-air)
  for (let z = -48; z <= 48; z += 24) if (Math.abs(z) > 20) wrap(BANK - 11, 3.2, z, 1.2);   // bulbs: tiny and dark by day (they were 18 cm cream balls that read as floating balls round the young trees), glowing at night, kept inside the crown (radius 1.5)
  // (the short LED tabs at the ends of the four terraces are gone: they read as loose floating bars)
  strips.push(box(0.34, 0.1, 118, 0xffffff, BANK + 0.9, 0.28, 0));
  // the LED edge along the stage front is its own mesh: dark like the deck by day (the shared pale strip material read as a white plate under the stage), lit at night
  site.add(new THREE.Mesh(box(0.26, 0.1, SD + 0.6, 0xffffff, SX + SW / 2 + 0.4, SH + 0.38, 0), glowAtNight(new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.6 }), 0x7ec0ff, 1.5)));   // (5 to 20 cm strips shimmered and crawled when the camera moved; now 26 to 34 cm wide)
  // (the three white light arches over the promenade are removed at the user's request: thick white tubes by day whose legs ran into the paving)
  site.add(new THREE.Mesh(merge(fairy), glowAtNight(new THREE.MeshStandardMaterial({ color: 0x6a8f2e }), 0xffd9a0, 3.2)));
  site.add(new THREE.Mesh(merge(strips), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xa39e93, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 0x7ec0ff, 1.5)   /* stone grey by day: pale blue read as a plastic strip */));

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
  const hull = [], deck = [], tubes = [], mast = [], red = [], green = [], work = [], bargeBlack = [];
  for (const bz of [-36, 0, 36]) {
    const bx = BANK + 52;
    hull.push(box(24, 1.7, 8.4, 0x2b5486, bx, -1.65, bz), box(24.6, 0.25, 8.9, 0x697682, bx, -0.74, bz));   // painted blue hull (TurboSquid / Dredge Brokers flat-deck barge photos)
    hull.push(box(1.4, 1.2, 8.6, 0x2f3a46, bx + 12.5, -1.35, bz, 0, 0, 0.5));
    deck.push(box(23.2, 0.12, 7.8, 0x4a4f55, bx, -0.6, bz));
    // mortar racks, as on real fireworks barges (Flickr "Marquette fireworks platform: mortars on barge", Getty Sydney harbour mortar racks, found with Bing Images):
    // timber-framed racks of 3 x 3 coloured fibre tubes with open dark mouths, in two rows either side of a central aisle, yellow cables along the aisle,
    // a yellow control cabin at the stern, painted safety lines, and tyre fenders hung on the hull sides
    const tubeCols = [0x4f9a4a, 0xb9855a, 0xc9622e];
    for (const sd of [-1, 1]) for (let i = 0; i < 8; i++) {
      const rx = bx - 8.4 + i * 2.4, rz = bz + sd * 1.95, tc = tubeCols[(i + (sd > 0 ? 1 : 0)) % 3], th = i % 2 ? 1.05 : 1.35;
      deck.push(box(2.0, 0.14, 2.0, 0xb98f5a, rx, -0.46, rz));
      for (const [ax, az] of [[-0.95, -0.95], [0.95, -0.95], [0.95, 0.95], [-0.95, 0.95]]) deck.push(box(0.1, th * 0.8, 0.1, 0xc8a06a, rx + ax, -0.39 + th * 0.4, rz + az));
      deck.push(box(2.0, 0.08, 0.1, 0xc8a06a, rx, -0.39 + th * 0.6, rz - 0.95), box(2.0, 0.08, 0.1, 0xc8a06a, rx, -0.39 + th * 0.6, rz + 0.95));
      for (let a2 = -1; a2 <= 1; a2++) for (let b2 = -1; b2 <= 1; b2++) {
        tubes.push(cyl(0.25, 0.25, th, tc, rx + a2 * 0.62, -0.39 + th / 2, rz + b2 * 0.62, 7));
        bargeBlack.push(cyl(0.19, 0.19, 0.02, 0x14161a, rx + a2 * 0.62, -0.38 + th, rz + b2 * 0.62, 7));
      }
    }
    deck.push(box(2.6, 2.1, 3.0, 0xe2b934, bx - 10.4, 0.45, bz), box(2.8, 0.14, 3.2, 0x5d6469, bx - 10.4, 1.55, bz), box(0.04, 0.7, 2.2, 0x2a3138, bx - 9.08, 0.7, bz));   // yellow control cabin with a window strip
    deck.push(box(23.2, 0.02, 0.16, 0xe6c84a, bx, -0.53, bz - 3.55), box(23.2, 0.02, 0.16, 0xe6c84a, bx, -0.53, bz + 3.55));   // painted safety lines
    for (const cz of [-0.35, 0.35]) mast.push(rod(v3(bx - 8.8, -0.5, bz + cz), v3(bx + 10, -0.5, bz + cz), 0.03, 0.03, 0xe8c030, 4));   // firing cables along the aisle
    for (let i = 0; i < 4; i++) deck.push(box(0.5, 0.25, 0.4, 0xd96a1e, bx - 6 + i * 4.2, -0.45, bz + (i % 2 ? 0.6 : -0.6)));   // firing boxes
    // from the barge photos (TurboSquid flat deck barge, Dredge Brokers work barge, found with Bing Images): a deck-edge rubbing strake, twin bollards on plates at the corners,
    // a slim rail on posts with two wires, and chains that hang each tyre
    for (const e of [-1, 1]) {   // raked bow and stern (the photos show sloped plate ends, not square boxes), with a deck-colour cap and a fender strip
      hull.push(box(2.6, 1.75, 8.4, 0x2b5486, bx + e * 12.55, -1.62, bz, 0, 0, -e * 0.5), box(0.9, 0.25, 8.9, 0x697682, bx + e * 13.1, -0.74, bz), box(0.2, 0.3, 8.4, 0x1a1c20, bx + e * 13.45, -1.1, bz));
    }
    for (const sd of [-1, 1]) {
      deck.push(box(24.2, 0.12, 0.12, 0x9aa5ae, bx, -0.9, bz + sd * 4.26));
      for (const cxm of [-10.9, 10.5]) { deck.push(box(0.8, 0.05, 0.6, 0x5d6469, bx + cxm, -0.52, bz + sd * 3.3)); for (const dd of [-0.18, 0.18]) bargeBlack.push(cyl(0.12, 0.15, 0.4, 0x1a1c20, bx + cxm + dd, -0.3, bz + sd * 3.3, 8), cyl(0.18, 0.14, 0.07, 0x23262b, bx + cxm + dd, -0.08, bz + sd * 3.3, 8)); }
      for (let i = -2; i <= 2; i++) mast.push(rod(v3(bx + i * 4.5, -0.55, bz + sd * 4.15), v3(bx + i * 4.5, -1.15, bz + sd * 4.4), 0.025, 0.025, 0x6b717a, 4));
      for (let x = -11; x <= 11; x += 2.75) mast.push(rod(v3(bx + x, -0.54, bz + sd * 3.85), v3(bx + x, 0.4, bz + sd * 3.85), 0.03, 0.03, 0xc9d0d4, 5));
      for (const ry of [0.38, -0.05]) mast.push(rod(v3(bx - 11, ry, bz + sd * 3.85), v3(bx + 11, ry, bz + sd * 3.85), 0.014, 0.014, 0xc9d0d4, 4));
    }
    for (const sd of [-1, 1]) for (let i = -2; i <= 2; i++) bargeBlack.push(cyl(0.36, 0.36, 0.3, 0x17181b, bx + i * 4.5, -1.25, bz + sd * 4.5, 10, Math.PI / 2));   // tyre fenders
    mast.push(cyl(0.12, 0.16, 5, 0x4a4f55, bx - 11, 1.9, bz, 6));
    work.push(box(0.9, 0.35, 0.5, 0xffffff, bx - 11, 4.6, bz));
    red.push(new THREE.SphereGeometry(0.28, 6, 4).translate(bx + 11.6, 0.3, bz - 3.7));
    green.push(new THREE.SphereGeometry(0.28, 6, 4).translate(bx + 11.6, 0.3, bz + 3.7));
  }
  site.add(mesh(merge(hull), std({ roughness: 0.7 })), mesh(merge(deck), std({ roughness: 0.9 })), mesh(merge(tubes), std({ roughness: 0.8 })), mesh(merge(mast), std()), mesh(merge(bargeBlack), std({ roughness: 0.9 })));
  site.add(new THREE.Mesh(merge(work), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xffffff }), 0xfff0d0, 3.2)));
  site.add(new THREE.Mesh(merge(red), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xff3a2a }), 0xff2a1a, 3)), new THREE.Mesh(merge(green), glowAtNight(new THREE.MeshStandardMaterial({ color: 0x40ff80 }), 0x30ff70, 3)));
  site.add(lightPools([-36, 0, 36].map((z) => ({ x: BANK + 52, y: -0.5, z, r: 16, halo: 0 })), { power: 0.35, color: 0xffd9a0 }));

  // the wall of slender dark towers that runs north along the bank beyond the lead tower (aerial photo), with low
  // white townhouses with red-tile roofs between them and the water
  const U = [0.238, -0.971], R = [0.971, 0.238], lead0 = sites[0];
  const tall = [], rowGl = [];
  [[58, 0x5a92c8], [52, 0x669fd4], [60, 0x5088be], [50, 0x72a9d9], [56, 0x5a92c8], [48, 0x669fd4]].forEach(([floors, glass], k) => {
    const sd = 100 + k * 26;
    slab(rowGl, { x: lead0.x + U[0] * sd + R[0] * (k % 2 ? -14 : -8), z: lead0.z + U[1] * sd + R[1] * (k % 2 ? -14 : -8), w: 22, d: 32, floors, glass });
  });
  g.add(mesh(merge(rowGl), glass, false));
  const homes = [], tiles = [];
  for (let sd = 78; sd <= 240; sd += 11) {
    const hx = lead0.x + U[0] * sd + R[0] * 19, hz = lead0.z + U[1] * sd + R[1] * 19, wob = (Math.sin(sd) * 0.5);
    homes.push(box(9, 7.5, 8.4, 0xefece4, hx, 3.75, hz, MARINA.ry + wob * 0.1), box(9.6, 0.4, 9, 0xd9d3c2, hx, 7.7, hz, MARINA.ry + wob * 0.1));
    tiles.push(cyl(0, 6.6, 2.6, 0xb5543a, hx, 9, hz, 4, 0, 0, MARINA.ry + Math.PI / 4 + wob * 0.1));
  }
  g.add(mesh(merge(homes), std({ roughness: 0.85 })), mesh(merge(tiles), std({ roughness: 0.8 })));

  front(g, sites[0]);

  // ---------- Ba Son metro station, gate 3 (Google Maps pin 10.781938, 106.708449, about (-115, -214), which is on the road
  // itself in the map data, so the entrance stands a few metres toward the river). The photo behind the link would not open for me:
  // a steel-and-glass canopy over a stair down, a lit gate sign and the line-1 red are my guess from how the other Ba Son exits look.
  const makeGate = (gx, gz, num) => {
  const gateG = new THREE.Group();
  gateG.position.set(gx, 0, gz);
  gateG.rotation.y = MARINA.ry;
  g.add(gateG);
  const gSteel = [], gGlass = [], gSign = [];
  gSteel.push(box(10, 0.3, 7, 0xb9b5aa, 0, 0.15, 0));                                      // paved apron
  gSteel.push(box(6.4, 0.2, 3.6, 0x1a1c20, 0, 0.32, 0));                                   // the dark stair well
  for (let i = 0; i < 6; i++) gSteel.push(box(6, 0.1, 0.5, 0x3a3d44, 0, 0.36 - i * 0.04, -1.4 + i * 0.55));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) gSteel.push(box(0.22, 3.8, 0.22, 0x8c939b, sx * 3.5, 2.0, sz * 2.2));
  for (const sx of [-1, 1]) { gSteel.push(box(0.08, 1.0, 3.8, 0x8c939b, sx * 3.1, 0.9, 0)); gSteel.push(box(0.08, 0.08, 3.8, 0xdcdcdc, sx * 3.1, 1.4, 0)); }
  gSteel.push(box(8.2, 0.3, 5.4, 0x3a3d44, 0, 3.95, 0), box(8.6, 0.12, 5.8, 0xe9e6dd, 0, 4.15, 0));
  gGlass.push(box(8.0, 0.08, 5.2, 0x9fc4d6, 0, 4.35, 0));
  gateG.add(mesh(merge(gSteel), std({ roughness: 0.6, metalness: 0.2 })), mesh(merge(gGlass), std({ roughness: 0.1, transparent: true, opacity: 0.55 }), false));
  const signTex = canvasTexture(512, 80, (c) => {
    c.fillStyle = '#f4f2ec'; c.fillRect(0, 0, 512, 80);
    c.fillStyle = '#d5232f'; c.beginPath(); c.arc(40, 40, 28, 0, 6.3); c.fill();
    c.fillStyle = '#fff'; c.font = '700 34px Arial, sans-serif'; c.textAlign = 'center'; c.fillText('M', 40, 52);
    c.fillStyle = '#16355f'; c.font = '700 34px "Helvetica Neue", Arial, sans-serif'; c.textAlign = 'left'; c.fillText('GA BA SON', 86, 38);
    c.fillStyle = '#d5232f'; c.font = '600 22px "Helvetica Neue", Arial, sans-serif'; c.fillText(`CỬA SỐ ${num} · GATE ${num}`, 86, 66);
    c.fillStyle = '#16355f'; c.beginPath(); c.arc(462, 40, 26, 0, 6.3); c.fill(); c.fillStyle = '#fff'; c.font = '700 40px Arial'; c.textAlign = 'center'; c.fillText(String(num), 462, 54);
  }, { repeat: false });
  const signMat = boostAtNight(new THREE.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: new THREE.Color(0xffffff), roughness: 0.5 }), 0.12, 0.7);
  const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 1.0), signMat);
  signMesh.position.set(0, 3.2, 2.81);
  const signBack = signMesh.clone(); signBack.rotation.y = Math.PI; signBack.position.z = 2.59;
  // the 'GA BA SON / GATE n' board is not added any more: it hung in the middle of the entrance and read as a wrong, floating billboard
  gateG.add(new THREE.Mesh(merge([box(7.8, 0.12, 0.12, 0xffffff, 0, 3.78, 2.55), box(7.8, 0.12, 0.12, 0xffffff, 0, 3.78, -2.55)]), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xfff1d6 }), 0xfff0d0, 2.2)));
  gateG.add(lightPools([{ x: 0, y: 0.3, z: 0, r: 11, hy: 3.7, halo: 0.6 }], { power: 0.8, color: 0xffe6c0 }));
  };
  // (gate 3 at (-129, -208) is removed at the user's request: a canopy over a stair stood against the tower base and read as a wrong, floating booth)
  void makeGate;
  // (gate 2 at (-166, -119), Google Maps pin 'Cửa 2 - Ga Ba Son', is removed too: the same small canopy booth stood on the road edge by the bridge approach)

  // ---------- Công viên gầm cầu Ba Son: the small park beside the bridge approach (Google Maps pin 10.78088, 106.70822) ----------
  // Satellite view: a green wedge between the approach road and the river bank, a path down from gate 2 to a stone river edge with
  // railing, bollards and steps to the water, mature trees, benches, and the sunflower-view lookout of the reviews.
  {
    const pk = new THREE.Group();
    pk.position.set(MARINA.x, 0, MARINA.z);
    pk.rotation.y = MARINA.ry;
    site.parent.add(pk);
    const rnd = rng(55), pg = [], stone = [], lamps = [], wood = [], trees = [], youngs = [], shrubs = [];
    const Z0 = 58, Z1 = 96;
    {   // the lawn wedge, mown in stripes like the Marina lawns (it was one flat bright green)
      const turf = [];
      for (let k = 0; k < 12; k++) turf.push(box(4, 0.2, Z1 - Z0, k % 2 ? 0x4f7f2c : 0x5f9038, -8 + k * 4, 0.09, (Z0 + Z1) / 2));
      pk.add(mesh(merge(turf), grainGround(std({ roughness: 1 })), false));
    }
    pg.push(box(8, 0.2, Z1 - Z0, 0xe3dccb, BANK - 3.5, 0.11, (Z0 + Z1) / 2));                          // river-edge promenade
    pg.push(box(1.28, 3.3, Z1 - Z0, 0x9b9488, BANK + 0.44, -1.55, (Z0 + Z1) / 2));                        // quay wall
    stone.push(box(1.8, 0.33, Z1 - Z0, 0xbdb6a6, BANK - 0.1, 0.145, (Z0 + Z1) / 2));                      // coping
    // the winding path from gate 2 (local -25, 41) through the lawn to the river edge
    const way = PARK_WAY;
    {   // one smooth curve of pale paving with a joint every 1.3 m and a stone edge on both sides (it was straight strips with notched corners)
      const line = new THREE.CatmullRomCurve3(way.map(([x, z]) => v3(x, 0, z)), false, 'centripetal').getSpacedPoints(50);
      for (let i = 0; i < line.length - 1; i++) {
        const a = line[i], b = line[i + 1], L = a.distanceTo(b), ry = Math.atan2(b.x - a.x, b.z - a.z), mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, cx = Math.cos(ry), cz = -Math.sin(ry);
        stone.push(box(2.6, 0.16, L + 0.35, i % 6 === 5 ? 0xb9ab92 : 0xd9d4c8, mx, 0.19, mz, ry), box(2.5, 0.01, 0.035, 0xa39c8c, a.x, 0.274, a.z, ry));
        for (const sd of [-1.36, 1.36]) stone.push(box(0.16, 0.22, L + 0.12, 0xb0a999, mx + cx * sd, 0.2, mz + cz * sd, ry));
      }
    }
    // Curved white planters with a timber seat round them, as in the new Tôn Đức Thắng riverside park (Mực Tím / Tuổi Trẻ photo): an oval
    // white bowl, a ring of radial timber boards at seat height, a low clipped bed inside. Their places here are a guess.
    {
      const bowl = [], seat = [], green = [], bloom = [], glow = [];
      const oval = (cx, cz, a, b, turn, k) => { const u = Math.cos(k) * a, w = Math.sin(k) * b; return [cx + u * Math.cos(turn) + w * Math.sin(turn), cz - u * Math.sin(turn) + w * Math.cos(turn)]; };
      const ring = (cx, cz, turn, prof) => {   // prof: [half length, half width, height] from the outside in
        const pos = [], idx = [], N = 48;
        for (const [a, b, y] of prof) for (let i = 0; i <= N; i++) { const [x, z] = oval(cx, cz, a, b, turn, i / N * Math.PI * 2); pos.push(x, y, z); }
        for (let r = 0; r < prof.length - 1; r++) for (let i = 0; i < N; i++) { const p = r * (N + 1) + i, q = p + N + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); }
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); return geo;
      };
      for (const [cx, cz, turn] of [[BANK - 5.4, 70, 1.5], [BANK - 5.4, 77.2, 1.64]]) {
        bowl.push(ring(cx, cz, turn, [[2.3, 1.45, 0.1], [2.62, 1.78, 0.4], [2.62, 1.78, 0.45], [1.95, 1.12, 0.45], [1.84, 1.02, 0.86], [1.74, 0.92, 0.9], [1.62, 0.8, 0.9], [1.6, 0.78, 0.74]]));
        for (let i = 0; i < 44; i++) { const k = i / 44 * Math.PI * 2, [x0, z0] = oval(cx, cz, 2.0, 1.17, turn, k), [x1, z1] = oval(cx, cz, 2.66, 1.82, turn, k); seat.push(box(0.24, 0.05, Math.hypot(x1 - x0, z1 - z0), i % 3 ? 0xa8663a : 0x98592f, (x0 + x1) / 2, 0.485, (z0 + z1) / 2, Math.atan2(x1 - x0, z1 - z0))); }
        for (let i = 0; i < 34; i++) { const [x, z] = oval(cx, cz, 1.4 * Math.sqrt(rnd()), 0.62 * Math.sqrt(rnd()), turn, rnd() * 6.3); (i % 6 ? green : bloom).push({ x, y: 0.72, z, ry: rnd() * 6.3, s: 0.42 + rnd() * 0.12 }); }
        glow.push({ x: cx, y: 0.24, z: cz, r: 3.6, halo: 0 });
      }
      const white = new THREE.Mesh(merge(bowl), new THREE.MeshStandardMaterial({ color: 0xefece4, roughness: 0.55, side: THREE.DoubleSide })); white.castShadow = white.receiveShadow = true;
      pk.add(white, mesh(merge(seat), std({ roughness: 0.65 })), instances(shrub(971, [0x3a7a30, 0x4f8f3a, 0x2f6a28]), leafMaterial, green, false), instances(flowerClump(972, 0xf0a6b8), leafMaterial, bloom, false), lightPools(glow, { power: 0.5, color: 0xffd9a0 }));
    }
    // steel railing and bollards along the river edge, with a gap and granite steps down to the water
    // (the park's own thin steel rail is gone: the city's grey-blue balustrade along the whole bank stands within 1 m of it, so the park had two fences side by side)
    for (let z = Z0 + 3; z <= Z1; z += 6) { if (z > 77 && z < 86) continue; stone.push(cyl(0.16, 0.18, 0.5, 0x3a3d44, BANK - 1.5, 0.35, z, 8)); }
    // steps going down to the water: each tread a little darker toward the water, with a stone cheek wall on both sides that follows the flight down (it was a bare block jutting out of a bare wall)
    for (let i = 0; i < 6; i++) {
      const wet = [0xc9c3b4, 0xc0baab, 0xb3ad9f, 0x9d9a8f, 0x858578, 0x6d6e66][i];
      stone.push(box(2.3 - i * 0.04, 0.5, 6.0, wet, BANK - 0.2 + i * 0.7, -0.1 - i * 0.5, 81.5));
      for (const sd of [-1, 1]) {
        const top = -0.1 - i * 0.5 + 0.25 + 0.35;
        stone.push(box(0.76, top + 2.8, 0.4, 0xa39d90, BANK - 0.2 + i * 0.7, (top - 2.8) / 2, 81.5 + sd * 3.2), box(0.82, 0.07, 0.48, 0xcfc9ba, BANK - 0.2 + i * 0.7, top + 0.035, 81.5 + sd * 3.2));
      }
    }
    // the quay wall: coursed granite blocks (a joint every 0.55 m up the face, staggered vertical joints), a darker wet band at the waterline and an iron mooring ring every 12 m
    for (let y = -2.3; y <= -0.1; y += 0.55) stone.push(box(0.05, 0.035, Z1 - Z0, 0x6f695e, BANK + 1.08, y, (Z0 + Z1) / 2));
    for (let row = 0; row < 5; row++) for (let z = Z0 + (row % 2) * 1.6 + 1.5; z < Z1; z += 3.2) { if (z > 77.5 && z < 85.5) continue; stone.push(box(0.05, 0.5, 0.035, 0x6f695e, BANK + 1.08, -2.0 + row * 0.55, z)); }
    stone.push(box(0.06, 0.5, Z1 - Z0, 0x5f6a63, BANK + 1.08, -2.25, (Z0 + Z1) / 2));
    for (let z = Z0 + 6; z < Z1; z += 12) { if (z > 77 && z < 86) continue; stone.push(cyl(0.2, 0.2, 0.08, 0x2f3238, BANK + 1.11, -0.7, z, 10, 0, Math.PI / 2)); }
    stone.push(box(0.3, 0.12, Z1 - Z0, 0xd2ccbd, BANK + 0.85, 0.26, (Z0 + Z1) / 2));   // a pale lip on the coping edge
    // benches, lamps and a low welcome stone
    for (const [bx, bz, br] of [[10, 62, 0.2], [BANK - 6.2, 66, Math.PI / 2], [BANK - 6.2, 90, Math.PI / 2], [18, 88, -0.5], [-2, 78, 0.9]]) {
      wood.push(box(0.5, 0.08, 2.0, 0x9a6b3e, bx, 0.52, bz, br), box(0.08, 0.5, 2.0, 0x8a5c32, bx - 0.25 * Math.cos(br), 0.8, bz + 0.25 * Math.sin(br), br));
      for (const e of [-0.8, 0.8]) stone.push(box(0.42, 0.42, 0.08, 0x2f3238, bx + Math.sin(br) * e, 0.29, bz + Math.cos(br) * e, br));   // legs under the ends of the seat, turned with it
    }
    const lampPts = [[-7.5, 54.5], [-8, 66], [14, 73], [BANK - 5, 62], [BANK - 5, 74], [BANK - 5, 90]];
    // the park lamps are now the same black double lantern as the Marina quay (they were a plain pole with a ball): base, collar, tall pole, two curved arms with lanterns
    for (const [lx, lz] of lampPts) {
      const DK = 0x2b2f35;
      stone.push(cyl(0.3, 0.34, 0.5, DK, lx, 0.25, lz, 12), cyl(0.2, 0.3, 0.5, DK, lx, 0.7, lz, 12), cyl(0.07, 0.15, 5.6, DK, lx, 3.5, lz, 12), cyl(0.15, 0.15, 0.14, DK, lx, 1.5, lz, 12), cyl(0.13, 0.13, 0.12, DK, lx, 5.5, lz, 12), cyl(0.1, 0.07, 0.3, DK, lx, 6.5, lz, 12));
      for (const sd of [-1, 1]) {
        stone.push(rod(v3(lx, 6.0, lz), v3(lx + sd * 0.5, 6.45, lz), 0.05, 0.04, DK, 6), rod(v3(lx + sd * 0.5, 6.45, lz), v3(lx + sd * 1.1, 6.35, lz), 0.04, 0.04, DK, 6), cyl(0.0, 0.3, 0.2, DK, lx + sd * 1.1, 6.82, lz, 4, 0, 0, Math.PI / 4), cyl(0.2, 0.2, 0.05, DK, lx + sd * 1.1, 6.18, lz, 8));
        lamps.push(box(0.3, 0.5, 0.3, 0xffffff, lx + sd * 1.1, 6.5, lz));
      }
    }
    // trees: shade trees on the lawn, young staked trees along the path, shrubs at the edges
    // (a trunk keeps 3 m from the path and 5.5 m from the next trunk; they were dropped anywhere, one stood on the path)
    for (let k = 0; k < 200 && trees.length < 9; k++) {
      const x = -6 + rnd() * 36, z = Z0 + 4 + rnd() * (Z1 - Z0 - 8);
      const cr = Math.cos(MARINA.ry), sr = Math.sin(MARINA.ry);
      if (onMarinaRoad(MARINA.x + x * cr + z * sr, MARINA.z - x * sr + z * cr) || distToLine(way, x, z) < 3 || trees.some((t) => Math.hypot(t.x - x, t.z - z) < 5.5) || lampPts.some(([a, b]) => Math.hypot(a - x, b - z) < 2.5)) continue;
      trees.push({ x, y: 0.15, z, ry: rnd() * 6.3, s: 0.85 + rnd() * 0.35 });
    }
    for (let i = 0; i < 5; i++) if (i !== 2) {   // on the river side of the path, 2.6 m from its middle
      const [ax, az] = way[i], [bx, bz] = way[i + 1], l = Math.hypot(bx - ax, bz - az);
      youngs.push({ x: (ax + bx) / 2 + (bz - az) / l * 2.6, y: 0.2, z: (az + bz) / 2 - (bx - ax) / l * 2.6, ry: i, s: 0.95 });
    }
    for (let i = 0; i < 12; i++) shrubs.push({ x: -10 + rnd() * 44, y: 0.15, z: Z0 + 2 + rnd() * (Z1 - Z0 - 4), ry: rnd() * 6.3, s: 0.7 + rnd() * 0.5 });
    pk.add(mesh(merge(pg), std({ roughness: 0.95 })), mesh(merge(stone), std({ roughness: 0.8 })), mesh(merge(wood), std({ roughness: 0.8 })));
    pk.add(new THREE.Mesh(merge(lamps), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xfff1d6 }), 0xfff0d0, 2.4)));
    pk.add(plant(shadeTree(41, [0x3c8c1e, 0x4a9a20]), trees), plant(youngTree(43), youngs), plant(shrub(47), shrubs));
    pk.add(lightPools([...lampPts.map(([x, z]) => ({ x, y: 0.3, z, r: 7, halo: 0 })), { x: BANK - 5, y: 0.3, z: 82, r: 9, halo: 0 }], { power: 0.6, color: 0xffe2b8 }));
    // the park's name on a low stone sign beside the path
    const nameTex = canvasTexture(512, 96, (c) => {
      c.fillStyle = '#2f5d3a'; c.fillRect(0, 0, 512, 96);
      c.fillStyle = '#f4f2ec'; c.font = '700 34px "Helvetica Neue", Arial, sans-serif'; c.textAlign = 'center'; c.fillText('CÔNG VIÊN GẦM CẦU BA SON', 256, 44);
      c.font = '500 22px "Helvetica Neue", Arial, sans-serif'; c.fillStyle = '#cfe8c8'; c.fillText('Saigon Riverfront Park', 256, 76);
    }, { repeat: false });
    const nameSign = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.86), boostAtNight(new THREE.MeshStandardMaterial({ map: nameTex, emissiveMap: nameTex, emissive: new THREE.Color(0xffffff), roughness: 0.6 }), 0.1, 0.5));
    nameSign.position.set(-12, 1.1, 51.4);
    nameSign.rotation.y = -0.5;
    pk.add(nameSign);
    pk.add(mesh(merge([box(5, 0.5, 0.7, 0x9b9488, -12, 0.35, 51, -0.5)]), std({ roughness: 0.8 })));
  }

  // ---------- the spiral concrete stair from the park up to the bridge approach (user's photo of the stair under Cầu Ba Son) ----------
  // a stout central column, a stair that winds round it with stained concrete edges, a round landing at each turn and a grey steel
  // railing with ball posts
  const spiral = (x, z, H, turns, dir = 1) => {
    const sg = new THREE.Group();
    sg.position.set(x, 0, z);
    const conc = [], steel = [];
    conc.push(cyl(1.5, 1.7, H + 0.8, 0xc9c3b4, 0, (H + 0.8) / 2, 0, 18));                                  // column
    conc.push(cyl(3.9, 3.9, 0.55, 0xb9b2a2, 0, H, 0, 24));                                                  // top landing
    conc.push(cyl(3.7, 3.7, 0.5, 0xb4ad9d, 0, H * 0.5 - 0.1, 0, 24));                                      // middle landing
    const N = Math.round(turns * 20), R = 3.1;
    for (let i = 0; i <= N; i++) {
      const a = dir * (i / N) * turns * Math.PI * 2, y = 0.2 + (i / N) * (H - 0.5);
      conc.push(box(1.9, 0.3, 1.2, i % 2 ? 0xbcb5a5 : 0xc4bdad, Math.cos(a) * R, y, Math.sin(a) * R, -a + Math.PI / 2));
      if (i % 2 === 0) {
        steel.push(cyl(0.04, 0.04, 1.05, 0x8d969a, Math.cos(a) * (R + 1.0), y + 0.6, Math.sin(a) * (R + 1.0), 5));
        if (i % 6 === 0) steel.push(ball(0.12, 0x9aa3a6, Math.cos(a) * (R + 1.0), y + 1.15, Math.sin(a) * (R + 1.0), 1));
      }
      if (i < N) { const b = dir * ((i + 1) / N) * turns * Math.PI * 2, y2 = 0.2 + ((i + 1) / N) * (H - 0.5);
        const ax = Math.cos(a) * (R + 1.0), az = Math.sin(a) * (R + 1.0), bx = Math.cos(b) * (R + 1.0), bz = Math.sin(b) * (R + 1.0);
        steel.push(rod(v3(ax, y + 1.1, az), v3(bx, y2 + 1.1, bz), 0.03, 0.03, 0x8d969a, 5), rod(v3(ax, y + 0.65, az), v3(bx, y2 + 0.65, bz), 0.025, 0.025, 0x8d969a, 5));
      }
    }
    sg.add(mesh(merge(conc), std({ roughness: 0.95 })), mesh(merge(steel), std({ roughness: 0.5, metalness: 0.4 })));
    return sg;
  };
  // top of the stair meets the deck edge: the deck here is 12.7 m up (bridge.js), its park-side edge about 13 m from the centre line
  const stair = spiral(-144, -91.5, 12.4, 2.6, 1);
  g.add(stair);
  {
    const link = [], rails = [];
    const ang = Math.atan2(-0.54, 0.84);                                   // direction from the stair toward the deck edge
    const lx = -144 - 0.54 * 3.5, lz = -91.5 + 0.84 * 3.5;
    link.push(box(2.6, 0.5, 5.6, 0xb4ad9d, lx, 12.2, lz, Math.atan2(-0.54, 0.84)));
    for (const sd of [-1, 1]) rails.push(box(0.06, 1.0, 5.6, 0x8d969a, lx + sd * 1.3 * 0.84, 12.95, lz + sd * 1.3 * 0.54, Math.atan2(-0.54, 0.84)));
    g.add(mesh(merge(link), std({ roughness: 0.95 })), mesh(merge(rails), std({ roughness: 0.5, metalness: 0.4 })));
  }

  // ---------- Starbucks - The Waterfront Saigon (Google Maps pin 10.78059, 106.70775, shop G.02 at the foot of The Waterfront) ----------
  // From the Maps night photo: a dark curved canopy over a glazed shopfront, a white STARBUCKS fascia, lime-green backlit slats on the
  // back wall, big potted palms and a dark stone planter ledge with warm uplights along the front, and the standing tower sign.
  {
    const sb = new THREE.Group();
    sb.position.set(SB.x, 0, SB.z);
    sb.rotation.y = SB.ry; sb.scale.setScalar(SB.k);   // at the road face of The Waterfront tower, scaled to fit the 9 m of pavement
    g.add(sb);
    const dk = [], stoneB = [], wd = [], blk = [], glassB = [], led = [], palms = [];
    dk.push(box(15, 0.22, 22, 0x6f6c66, 5.5, 0.11, 0));                                                    // terrace paving
    dk.push(box(8, 0.3, 19, 0x4a4540, -2, 0.15, 0));                                                       // shop floor
    dk.push(box(0.4, 4.6, 19.4, 0x232528, -6.2, 2.5, 0));                                                  // back wall
    for (const z of [-9.6, 9.6]) dk.push(box(8.4, 4.6, 0.4, 0x232528, -2, 2.5, z));                         // side walls
    // glazed front: dark mullions every 2.4 m, glass between, and a timber bar ledge inside
    for (let z = -9.6; z <= 9.7; z += 2.4) blk.push(box(0.14, 4.1, 0.14, 0x1b1d20, 2.1, 2.35, z));
    blk.push(box(0.14, 0.14, 19.4, 0x1b1d20, 2.1, 4.4, 0), box(0.14, 0.14, 19.4, 0x1b1d20, 2.1, 0.5, 0));
    glassB.push(box(0.06, 3.8, 19.2, 0x9fb8c0, 2.1, 2.4, 0));
    wd.push(box(1.0, 0.1, 14, 0x9a6b3e, 0.9, 1.0, 0), box(0.7, 0.9, 13.6, 0x6e4a2a, 0.9, 0.5, 0));       // bar ledge and base
    for (let z = -6; z <= 6; z += 1.5) wd.push(cyl(0.22, 0.22, 0.06, 0x2a2c30, 0.2, 0.75, z, 10), cyl(0.04, 0.04, 0.7, 0x2a2c30, 0.2, 0.4, z, 6));  // stools
    for (const z of [-4.5, 0, 4.5]) { wd.push(box(1.6, 0.08, 1.6, 0x9a6b3e, -2.8, 0.78, z), cyl(0.06, 0.06, 0.6, 0x2a2c30, -2.8, 0.45, z, 6)); }     // tables
    wd.push(box(4.5, 1.0, 1.0, 0xe9e5db, -4.4, 0.65, -6), box(4.5, 0.12, 1.2, 0x9a6b3e, -4.4, 1.2, -6));    // counter
    // curved roof canopy: a slab that rolls over at the front, with a lit underside
    dk.push(box(11.5, 0.45, 20.2, 0x1d1f23, 0.2, 4.9, 0));
    blk.push(cyl(0.45, 0.45, 20.2, 0x1d1f23, 6.0, 4.78, 0, 16, Math.PI / 2, 0));
    led.push(box(0.06, 0.1, 20, 0xfff0c8, 6.4, 4.45, 0), box(8, 0.05, 0.1, 0xfff0c8, 1.2, 4.62, 9.6), box(8, 0.05, 0.1, 0xfff0c8, 1.2, 4.62, -9.6));
    // the dark planter ledge across the front with warm uplights
    // (the long black planter ledge across the shop front was removed)
    // outdoor tables and chairs on the terrace
    for (const [tx, tz] of [[5.2, -6], [5.2, -1.5], [5.2, 3], [5.2, 7.5]]) {
      blk.push(cyl(0.55, 0.55, 0.06, 0x1d1f23, tx, 0.78, tz, 14), cyl(0.05, 0.05, 0.7, 0x1d1f23, tx, 0.4, tz, 6));
      for (const [cx, cz] of [[-0.9, 0], [0.9, 0]]) blk.push(box(0.5, 0.06, 0.5, 0x1d1f23, tx + cx, 0.48, tz + cz), box(0.06, 0.5, 0.5, 0x1d1f23, tx + cx * 1.2, 0.75, tz + cz));
    }
    // two big potted palms and a stack of clipped shrubs on the ledge
    for (const [px2, pz2] of [[8.4, -8], [8.4, 8.2], [8.4, 0]]) { stoneB.push(cyl(0.7, 0.55, 0.9, 0x2a2c2e, px2, 0.55, pz2, 12)); palms.push({ x: px2, y: 0.9, z: pz2, ry: px2 * pz2, s: 0.55 }); }
    // the Starbucks shop (glazed front, bar, counter, tables, palms, slats and the STARBUCKS fascia) is removed at the user's request: it stood behind the tower base and only a sign and a dark box showed. Only the paving stays.
    sb.add(mesh(merge(dk.slice(0, 1)), std({ roughness: 0.85 })));   // dk[0] is the terrace paving
    // lime-green backlit slats on the back wall, a white STARBUCKS fascia, and the tower sign standing at the corner
    const slatTex = canvasTexture(256, 64, (c) => { c.fillStyle = '#2c3a14'; c.fillRect(0, 0, 256, 64); for (let x = 0; x < 256; x += 12) { c.fillStyle = '#9ac52b'; c.fillRect(x, 0, 8, 64); } }, { repeat: false });
    const slatMat = boostAtNight(new THREE.MeshStandardMaterial({ map: slatTex, emissiveMap: slatTex, emissive: new THREE.Color(0xffffff), roughness: 0.7 }), 0.1, 0.9);
    const slats = new THREE.Mesh(new THREE.PlaneGeometry(18.6, 2.6), slatMat);
    slats.position.set(-5.95, 3.1, 0); slats.rotation.y = Math.PI / 2;   // (not added: the shop is removed)
    const fascia = canvasTexture(512, 64, (c) => { c.fillStyle = '#1a1c1f'; c.fillRect(0, 0, 512, 64); c.fillStyle = '#fff'; c.font = '700 40px "Helvetica Neue", Arial, sans-serif'; c.textAlign = 'center'; c.fillText('S T A R B U C K S', 256, 46); }, { repeat: false });
    const fMat = boostAtNight(new THREE.MeshStandardMaterial({ map: fascia, emissiveMap: fascia, emissive: new THREE.Color(0xffffff), roughness: 0.5 }), 0.15, 0.8);
    const fa = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.25), fMat);
    fa.position.set(6.5, 4.85, -3); fa.rotation.y = Math.PI / 2;   // (not added: the shop is removed)
    const wfTex = canvasTexture(256, 128, (c) => { c.fillStyle = '#111317'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#fff'; c.font = '700 26px "Helvetica Neue", Arial, sans-serif'; c.textAlign = 'left'; c.fillText('THE', 70, 50); c.font = '700 30px Georgia, serif'; c.fillText('WATERFRONT', 70, 82); c.font = '500 16px Arial'; c.fillText('SAIGON', 70, 106); c.fillRect(22, 28, 10, 70); c.fillRect(36, 38, 10, 60); }, { repeat: false });
    const wfMat = boostAtNight(new THREE.MeshStandardMaterial({ map: wfTex, emissiveMap: wfTex, emissive: new THREE.Color(0xffffff), roughness: 0.5 }), 0.12, 0.7);
    const wfSign = new THREE.Mesh(new THREE.BoxGeometry(0.5, 3.0, 6), new THREE.MeshStandardMaterial({ color: 0x15171a }));
    wfSign.position.set(11.8, 1.5, 12.2); sb.add(wfSign);
    const wfFace = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 2.9), wfMat);
    wfFace.position.set(12.07, 1.5, 12.2); wfFace.rotation.y = Math.PI / 2; sb.add(wfFace);
    // the tower's wide granite entrance steps, with steel hand rails down both sides and along the top (Street View, Jun 2024)
    {
      const gran = [], steel = [];
      for (let i = 0; i < 5; i++) gran.push(box(0.5, 0.86 - i * 0.17, 17, 0x6f6e6c, 10.9 + i * 0.5, (0.86 - i * 0.17) / 2, 0));
      for (const z of [-8.9, 8.9]) {
        steel.push(rod(v3(10.8, 1.05, z), v3(13.4, 0.35, z), 0.04, 0.04, 0xcfd3d6, 5), rod(v3(10.8, 0.55, z), v3(13.4, 0.1, z), 0.025, 0.025, 0xcfd3d6, 5));
        for (const t of [0, 0.5, 1]) steel.push(cyl(0.03, 0.03, 1.1 - t * 0.7, 0xcfd3d6, 10.8 + t * 2.6, (1.1 - t * 0.7) / 2, z, 6));
      }
      steel.push(rod(v3(10.8, 1.05, -8.9), v3(10.8, 1.05, 8.9), 0.04, 0.04, 0xcfd3d6, 5));
      sb.add(mesh(merge(gran), std({ roughness: 0.75 })), mesh(merge(steel), std({ roughness: 0.25, metalness: 0.8 })));
      // the curved stainless canopy rings that wrap the tower base: two bands sweeping round the front
      const ring = (r, y, h, th) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 48, 1, true, -th / 2 + Math.PI / 2, th), std({ color: 0xdfe3e6, roughness: 0.5, metalness: 0.25, side: THREE.DoubleSide })); m.position.set(-14, y, 0); m.castShadow = true; return m; };
      // (the floating stainless rings that cut through the trees at this corner are gone: the tower's own cantilever canopy carries the line)
      void ring;
    }
    // the rest of The Waterfront's street front, north of the shop (Street View, Jun 2024): grey stone pavement, a black marble planter wall
    // full of shrubs and palms, the wide steps up to a bronze-framed glass entrance, then a granite wall with steel rails, the dark
    // car-park mouth with yellow-black kerbs and the black leasing hoarding above it.
    {
      const st = [], mar = [], gl = [], brz = [], steelR = [], kerb = [], shrubs = [], pl = [];
      st.push(box(5.5, 0.18, 38, 0xaaa59a, 12.6, 0.09, 29.5));   // (the tower's street-front pavement was a dark grey slab (Street View shows grey stone); it is now a warm light granite in two tones, so it matches the plazas next to it)
      st.push(box(19, 0.2, 62, 0xa8a398, 19, 0.1, 20));                                                        // a broad stone pavement so the shop front never stands on the carriageway
      for (let x = 11, k = 0; x < 28; x += 3.2, k++) st.push(box(3.14, 0.203, 62, k % 2 ? 0xb9b3a5 : 0x9f9a8f, x + 1.6, 0.1, 20), box(0.06, 0.205, 62, 0x7d786e, x, 0.1, 20));
      for (let z = -10; z < 50; z += 3.2) st.push(box(19, 0.206, 0.06, 0x7d786e, 19, 0.1, z));                                              // pavement
      for (let z = 11; z < 48; z += 2.6) st.push(box(5.5, 0.19, 0.05, 0x857f73, 12.6, 0.1, z));
      st.push(box(15, 0.9, 22, 0x6c6b69, 0.5, 0.45, 22));                                                      // raised terrace in front of the lobby
      for (let i = 0; i < 7; i++) st.push(box(0.46, 0.9 - i * 0.125, 9.2, i % 2 ? 0x686765 : 0x726f6c, 7.9 + i * 0.46, (0.9 - i * 0.125) / 2, 22));   // seven shallow stone treads
      mar.push(box(1.1, 1.0, 7.2, 0x15171a, 8.8, 0.5, 14.8), box(1.1, 1.0, 9, 0x15171a, 8.8, 0.5, 29.4));      // black marble planter walls either side
      mar.push(box(1.3, 0.1, 7.4, 0x24272b, 8.8, 1.05, 14.8), box(1.3, 0.1, 9.2, 0x24272b, 8.8, 1.05, 29.4));
      const R = rng(9);
      for (const zc of [14.8, 29.4]) for (let k = 0; k < 9; k++) shrubs.push(ball(0.3, 0x4f7f2a, 8.8 + (R() - 0.5) * 0.4, 1.9 + R() * 0.5, zc + (R() - 0.5) * (zc < 20 ? 6.2 : 8), 1, 0.5, 2.6, 0.5));   // spiky agave and fern fans
      for (const zc of [14.8, 29.4]) for (let k = 0; k < 14; k++) shrubs.push(ball(0.75 + R() * 0.45, [0x2f6a2a, 0x3a7a30, 0x255a26][k % 3], 8.8 + (R() - 0.5) * 0.4, 1.35 + R() * 0.3, zc + (R() - 0.5) * (zc < 20 ? 6.4 : 8.2), 1, 1, 0.8, 1));
      for (const [px2, pz2] of [[8.8, 13], [8.8, 17], [8.8, 27], [8.8, 31.5]]) pl.push({ x: px2, y: 1.0, z: pz2, ry: pz2, s: 0.7 });
      // glazed entrance with bronze frames and etched doors
      gl.push(box(0.12, 4.4, 24, 0x1f3038, -2.6, 3.1, 22));
      for (let z = 10.5; z <= 33.6; z += 2.3) brz.push(box(0.2, 4.5, 0.18, 0x8a7550, -2.5, 3.1, z));
      brz.push(box(0.2, 0.2, 24, 0x8a7550, -2.5, 5.3, 22), box(0.2, 0.2, 24, 0x8a7550, -2.5, 0.95, 22));
      brz.push(box(0.35, 3.4, 0.35, 0xa88d5e, -2.3, 2.7, 19), box(0.35, 3.4, 0.35, 0xa88d5e, -2.3, 2.7, 25), box(0.35, 0.3, 6.35, 0xa88d5e, -2.3, 4.45, 22));
      // the stainless canopy over the entrance
      steelR.push(box(8.6, 0.32, 26, 0xc9ced2, 2.6, 5.9, 22), cyl(0.4, 0.4, 26.2, 0xdfe3e6, 6.9, 5.78, 22, 16, Math.PI / 2, 0), box(7.2, 0.26, 25, 0xc9ced2, 1.8, 4.7, 22), cyl(0.28, 0.28, 25.2, 0xdfe3e6, 5.5, 4.65, 22, 14, Math.PI / 2, 0));
      for (let z = 10.8; z <= 33.4; z += 2.8) steelR.push(rod(v3(-2.2, 5.9, z), v3(5.2, 4.75, z), 0.07, 0.07, 0xb7bcc0, 5));
      for (let x = -1; x < 7; x += 1.4) steelR.push(box(0.03, 0.34, 25.9, 0x9ea4a8, x, 5.9, 22));   // panel joints on the canopy soffit
      // car-park wall and rails
      for (let z = 34.4; z < 47.8; z += 1.3) st.push(box(1.5, 1.1, 1.26, [0x8c8d90, 0x838488, 0x939499, 0x7e7f84][Math.floor(z / 1.3) % 4], 8.9, 0.65, z + 0.63));
      steelR.push(rod(v3(8.4, 1.55, 34.2), v3(8.4, 1.55, 47.8), 0.04, 0.04, 0xcfd3d6, 5), rod(v3(8.4, 1.25, 34.2), v3(8.4, 1.25, 47.8), 0.03, 0.03, 0xcfd3d6, 5), rod(v3(8.4, 0.95, 34.2), v3(8.4, 0.95, 47.8), 0.03, 0.03, 0xcfd3d6, 5));
      for (let z = 34.4; z <= 47.8; z += 2.2) steelR.push(cyl(0.03, 0.03, 0.65, 0xcfd3d6, 8.4, 1.45, z, 5));
      mar.push(box(0.2, 5.4, 12, 0x0b0c0d, -1.5, 3.2, 41));
      st.push(box(1.6, 6.2, 1.3, 0x77787b, -1.2, 3.1, 34.6), box(1.6, 6.2, 1.3, 0x77787b, -1.2, 3.1, 47.4), box(1.6, 1.0, 13.2, 0x7c7d80, -1.2, 5.9, 41));
      for (let k = 0; k < 10; k++) mar.push(box(0.12, 0.14, 3.6, 0x3a3c3f, -1.0, 1.4 + k * 0.38, 32.6));   // louvred vents beside the ramp
      for (const [zz, tx] of [[38, 'LỐI RA'], [44, 'LỐI VÀO']]) { const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.9), new THREE.MeshStandardMaterial({ map: canvasTexture(256, 90, (c, w, h) => { c.fillStyle = '#b8742a'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '700 34px Arial'; c.textAlign = 'center'; c.fillText(tx, w / 2 + 20, 56); c.fillStyle = '#c0261f'; c.beginPath(); c.arc(38, 45, 16, 0, 7); c.fill(); c.fillStyle = '#fff'; c.fillRect(28, 41, 20, 8); }), roughness: 0.6 })); sg.position.set(-1.3, 4.3, zz); sg.rotation.y = Math.PI / 2; sb.add(sg); }
      { const doorTex = canvasTexture(256, 256, (c, w, h) => { c.fillStyle = '#1a140f'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c4a465'; c.lineWidth = 2; for (let a = 0; a < 7; a++) { c.beginPath(); c.ellipse(w / 2, h * 0.75, 22 + a * 14, 90 + a * 14, 0, Math.PI, 2 * Math.PI); c.stroke(); } for (let k = -4; k <= 4; k++) { c.beginPath(); c.moveTo(w / 2, h * 0.75); c.quadraticCurveTo(w / 2 + k * 30, h * 0.4, w / 2 + k * 22, h * 0.05); c.stroke(); } });
        const door = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 3.4), new THREE.MeshStandardMaterial({ map: doorTex, roughness: 0.25, metalness: 0.5 })); door.position.set(-2.3, 2.2, 22); door.rotation.y = Math.PI / 2; sb.add(door); }                                                    // the dark car-park mouth
      for (let z = 34.5; z < 47.5; z += 1.2) kerb.push(box(0.5, 0.2, 0.6, Math.floor(z / 1.2) % 2 ? 0xe9b92c : 0x1a1b1d, 10.2, 0.28, z));
      sb.add(mesh(merge(st), std({ roughness: 0.9 })), mesh(merge(mar), std({ roughness: 0.3, metalness: 0.2 })), mesh(merge(shrubs), std({ roughness: 0.95 })), mesh(merge(brz), std({ roughness: 0.4, metalness: 0.6 })), mesh(merge(steelR), std({ roughness: 0.25, metalness: 0.8 })), mesh(merge(kerb), std({ roughness: 0.8 })));
      sb.add(mesh(merge(gl), std({ roughness: 0.08, metalness: 0.7 }), false), plant(palm(11), pl));
      const hoard = canvasTexture(512, 256, (c, w, h) => { c.fillStyle = '#0d0e10'; c.fillRect(0, 0, w, h); c.fillStyle = '#e8e8e8'; c.font = '600 30px "Helvetica Neue", Arial'; c.fillText('THE WATERFRONT SAIGON', 40, 60); c.fillStyle = '#5fe0a0'; c.fillRect(40, 150, 300, 4); c.fillStyle = '#fff'; c.font = '700 42px "Helvetica Neue", Arial'; c.fillText('EXCLUSIVE LEASING AGENT', 40, 140); c.font = '800 46px "Helvetica Neue", Arial'; c.fillText('CBRE', 380, 60); });
      const hd = new THREE.Mesh(new THREE.PlaneGeometry(12, 5.2), new THREE.MeshStandardMaterial({ map: hoard, roughness: 0.6 }));
      hd.position.set(-1.35, 7.3, 41); hd.rotation.y = Math.PI / 2; sb.add(hd);
    }
    sb.add(lightPools([{ x: 5.5, y: 0.3, z: 0, r: 14, hy: 3, halo: 0.4 }, { x: -2, y: 0.4, z: 0, r: 10, halo: 0 }], { power: 0.9, color: 0xffd9a0 }));
  }

  // ---------- the fireworks: rockets rise from the barges, burst, and fall away ----------
  const BURSTS = 14, PER = 230, N = BURSTS * PER;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const dot = canvasTexture(64, 64, (c) => { const r = c.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,0.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = r; c.fillRect(0, 0, 64, 64); }, { repeat: false });
  const sparks = new THREE.Points(geo, new THREE.PointsMaterial({ map: dot, size: 2.6, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  sparks.frustumCulled = false;
  site.add(sparks);
  // a soft halo round every spark, so the bursts shine
  const halo = new THREE.Points(geo, new THREE.PointsMaterial({ map: dot, size: 10, vertexColors: true, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  halo.frustumCulled = false;
  site.add(halo);
  const palette = [[1, 0.78, 0.35], [1, 0.35, 0.5], [0.4, 0.8, 1], [0.7, 0.55, 1], [0.5, 1, 0.6], [1, 1, 1]];
  const dirs = [];
  for (let i = 0; i < PER; i++) { const u = Math.random() * 2 - 1, a = Math.random() * 6.283, r = Math.sqrt(1 - u * u), k = 0.55 + Math.random() * 0.45; dirs.push([r * Math.cos(a) * k, u * k, r * Math.sin(a) * k]); }
  const shells = Array.from({ length: BURSTS }, (_, i) => ({ k: 1, life: 3.2, id: i, t0: -i * 1.1, from: [0, 0, 0], at: [0, 0, 0], c: palette[0], up: 1.3 }));
  const arm = (b, now) => {
    const bz = [-36, 0, 36][Math.floor(Math.random() * 3)];
    b.t0 = now + Math.random() * 0.8; b.up = 1.2 + Math.random() * 0.5; b.flat = 1;
    b.from = [BANK + 52 + (Math.random() - 0.5) * 16, 2, bz + (Math.random() - 0.5) * 5];
    b.at = [b.from[0] + (Math.random() - 0.5) * 50, 72 + Math.random() * 40, b.from[2] + (Math.random() - 0.5) * 60];
    b.c = palette[Math.floor(Math.random() * palette.length)];
    b.r = 12 + Math.random() * 10; b.k = 1; b.life = 3.2;
    if (b.id >= 9) { // from the tower itself: sparks up from the roof, and flat rings of light out from the ledges
      const ring = b.id % 2 === 0;
      b.from = [-35 + (Math.random() - 0.5) * 6, ring ? 175 : 243, -66 + (Math.random() - 0.5) * 6];
      b.at = ring ? [b.from[0], 178, b.from[2]] : [b.from[0] + (Math.random() - 0.5) * 24, 262 + Math.random() * 30, b.from[2] + (Math.random() - 0.5) * 24];
      b.r = ring ? 62 : 48 + Math.random() * 24; b.flat = ring ? 0.12 : 1; b.up = ring ? 0.3 : 1.0; b.k = 2.3; b.life = 4.4;
    }
  };
  shells.forEach((b, i) => { arm(b, 0); b.t0 = -i * 1.1; });   // every rocket is set up from the start (radius, flatness, position), still staggered mid-show; before, the first ones had no radius, so their sparks were NaN when the page opened at night
  let clock = 0, last = performance.now();
  g.userData.update = () => {
    const nowMs = performance.now(), dt = Math.min(0.1, (nowMs - last) / 1000); last = nowMs; clock += dt;
    ledClock += dt;
    if (ledSkin.visible && ledClock > 0.08) { ledClock = 0; drawLower(clock); drawUpper(clock); }
    // Keep both animated Vietnam screens fully lit throughout the night.
    const lit = Math.min(1, Math.max(0, MOOD.uNight.value - 0.2) * 1.4);
    lowerSkin.material.opacity = upperSkin.material.opacity = lit;
    ledSkin.visible = lit > 0.01;
    lowerSkin.material.color.setHSL(0.99, 0.2, 0.92);
    const on = MOOD.uNight.value > 0.5;
    sparks.visible = halo.visible = on;
    if (!on) return;
    shells.forEach((b, bi) => {
      let age = clock - b.t0;
      if (age > b.up + b.life) { arm(b, clock); age = clock - b.t0; }
      for (let i = 0; i < PER; i++) {
        const o = (bi * PER + i) * 3;
        let x = 0, y = 0, z = 0, f = 0;
        if (age < 0) f = 0;
        else if (age < b.up) { // the rocket: only the first few sparks draw it, with a short tail
          const p = age / b.up, q = i < 8 ? Math.max(0, p - i * 0.02) : -1;
          if (q >= 0) { x = b.from[0] + (b.at[0] - b.from[0]) * q; y = b.from[1] + (b.at[1] - b.from[1]) * q; z = b.from[2] + (b.at[2] - b.from[2]) * q; f = 0.9 - i * 0.1; }
        } else {
          const e = age - b.up, d = dirs[i], sp = b.r * (1 - Math.exp(-e * 2.2)) / 1.0;
          x = b.at[0] + d[0] * sp; y = b.at[1] + d[1] * b.flat * sp - 5.5 * e * e; z = b.at[2] + d[2] * sp;
          f = Math.max(0, 1 - e / b.life) * (e < 0.12 ? 1.8 : 1) * (0.72 + 0.28 * Math.sin(clock * 26 + i * 1.7));
        }
        if (f > 0) { pos[o] = x; pos[o + 1] = y; pos[o + 2] = z; } else { pos[o] = pos[o + 1] = pos[o + 2] = 0; pos[o + 1] = -500; }
        col[o] = b.c[0] * f * 0.8 * b.k; col[o + 1] = b.c[1] * f * 0.8 * b.k; col[o + 2] = b.c[2] * f * 0.8 * b.k;
      }
    });
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
  };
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

// visitors from the shared Rocketbox crowd: on the striped paving south of the tower, on the lawn steps and along the quay.
// Positions are given in the lead tower's frame (x toward the river, z toward the bridge) and turned to world.
export function marinaPeople(crowd) {
  const random = rng(4417), lead = { x: -150, z: -225 }, c = Math.cos(MARINA.ry), sn = Math.sin(MARINA.ry);
  let seed = 11200;
  const put = (lx, lz, pose) => {
    const matrix = new THREE.Matrix4().makeRotationY(random() * 6.3).setPosition(lead.x + lx * c + lz * sn, 0.12, lead.z - lx * sn + lz * c);
    crowd.add(lookFor(seed++, { pose }), () => ({ matrix, phase: seed }));
  };
  const poses = ['stand', 'stand', 'phone', 'crossed', 'walk'];
  // customers on the Starbucks terrace (frame at the shop, front facing the river side)
  const sc = Math.cos(SB.ry), ss = Math.sin(SB.ry);
  const putSb = (lx, lz, pose) => {
    lx *= SB.k; lz *= SB.k;
    const matrix = new THREE.Matrix4().makeRotationY(random() * 6.3).setPosition(SB.x + lx * sc + lz * ss, 0.25, SB.z - lx * ss + lz * sc);
    crowd.add(lookFor(seed++, { pose }), () => ({ matrix, phase: seed }));
  };
  for (let i = 0; i < 9; i++) random.pick(['stand', 'phone', 'crossed', 'sit']), random(), random();   // (the terrace crowd was removed; the draws stay so the other people keep their places)
  void putSb;
  // people who stand still do not freeze mid-stride: a 'walk' pose that goes nowhere is shown as standing (the draws stay the same)
  const still = (pose) => (pose === 'walk' ? 'stand' : pose);
  // fewer people standing about (the plaza was laggy and crowded at the metro entrance); the draws are kept
  // people used to stand on the lawn beds and their kerbs: keep them on open paving, clear of the three beds (with a 1.4 m margin) and of the parasol bases
  const onBed = (x, z) => [[-38, -14, 34, 62], [-8, 12, 52, 90], [-38, -14, 70, 92]].some(([x0, x1, z0, z1]) => x > x0 - 1.4 && x < x1 + 1.4 && z > z0 - 1.4 && z < z1 + 1.4);
  for (let i = 0; i < 30; i++) { const x = -36 + random() * 54, z = 32 + random() * 62, pose = still(random.pick(poses)); if (i % 5 < 2 && !onBed(x, z)) put(x, z, pose); }   // the open paving
  // (these used to stand on the lawn strip at x 20 to 36: now the same few people stand on the quay walk, on paving behind the fence, spread along it)
  for (let i = 0; i < 22; i++) { const x = 20 + random() * 16, z = 6 + random() * 22, pose = still(random.pick(poses)); if (i % 3 === 0) put(72.9 + ((x - 20) / 16 - 0.5) * 0.7, -28 + (z - 6) / 22 * 78, pose); }
  // strollers: they walk along the paths and turn at each end, so the plaza is alive (positions in the tower frame, like the rest)
  const stroll = (pts, count, lane = 0.8) => {
    const segs = [];
    let L = 0;
    for (let k = 0; k < pts.length - 1; k++) { const l = Math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]); segs.push([pts[k], pts[k + 1], l, L]); L += l; }
    for (let i = 0; i < count; i++) {
      const speed = random.range(0.8, 1.35), offset = random() * 2 * L, side = (i % 3 - 1) * lane, matrix = new THREE.Matrix4(), mySeed = seed++;
      crowd.add(lookFor(mySeed, { pose: 'walk' }), (t) => {
        const d = (offset + t * speed) % (2 * L), back = d > L, a = back ? 2 * L - d : d;
        const sg = segs.find((q) => a <= q[3] + q[2]) ?? segs[segs.length - 1], f = Math.min(1, (a - sg[3]) / sg[2]);
        let dx = (sg[1][0] - sg[0][0]) / sg[2], dz = (sg[1][1] - sg[0][1]) / sg[2];
        const lx = sg[0][0] + dx * f * sg[2] - dz * side, lz = sg[0][1] + dz * f * sg[2] + dx * side;
        if (back) { dx = -dx; dz = -dz; }
        const wx = dx * c + dz * sn, wz = dz * c - dx * sn;
        matrix.makeRotationY(Math.atan2(wx, wz)).setPosition(lead.x + lx * c + lz * sn, 0.12, lead.z - lx * sn + lz * c);
        return { matrix, phase: t * speed * 4.6 + i };
      });
    }
  };
  // walking together: a couple, and a parent with a child (and a second child a step behind), who share one path, speed and turn-round point so they stay a group
  const strollGroup = (pts, members, lane = 0) => {
    const segs = [];
    let L = 0;
    for (let k = 0; k < pts.length - 1; k++) { const l = Math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]); segs.push([pts[k], pts[k + 1], l, L]); L += l; }
    const speed = random.range(0.7, 1.0), offset = random() * 2 * L;
    members.forEach(([look, side, lag], i) => {
      const matrix = new THREE.Matrix4();
      crowd.add(look, (t) => {
        const d = (offset + t * speed - lag) % (2 * L), dd = d < 0 ? d + 2 * L : d, back = dd > L, a = back ? 2 * L - dd : dd;
        const sg = segs.find((q) => a <= q[3] + q[2]) ?? segs[segs.length - 1], f = Math.min(1, (a - sg[3]) / sg[2]);
        let dx = (sg[1][0] - sg[0][0]) / sg[2], dz = (sg[1][1] - sg[0][1]) / sg[2];
        const sd = side + lane, lx = sg[0][0] + dx * f * sg[2] - dz * sd, lz = sg[0][1] + dz * f * sg[2] + dx * sd;
        if (back) { dx = -dx; dz = -dz; }
        const wx = dx * c + dz * sn, wz = dz * c - dx * sn;
        matrix.makeRotationY(Math.atan2(wx, wz)).setPosition(lead.x + lx * c + lz * sn, 0.12, lead.z - lx * sn + lz * c);
        return { matrix, phase: t * speed * 4.6 + i * 1.7 };
      });
    });
  };
  const adult = (extra = {}) => lookFor(seed++, { pose: 'walk', ...extra });
  // quay walk (2 m wide, centre x 72.9): a couple side by side, and a mother with two children one behind the other
  strollGroup([[72.9, -26], [72.9, 50]], [[adult(), -0.32, 0], [adult(), 0.32, 0]]);
  strollGroup([[72.9, -20], [72.9, 46]], [[adult({ scale: 1.0 }), 0.3, 0], [childLook(seed++, { pose: 'walk' }), -0.2, 0.9], [childLook(seed++, { pose: 'walk' }), 0.25, 1.9]]);
  // the podium path (x 38.5): a father with a small child, and two friends
  strollGroup([[38.5, -46], [38.5, 26]], [[adult(), 0.3, 0], [childLook(seed++, { pose: 'walk' }), -0.25, 0.7]]);
  strollGroup([[38.5, -40], [38.5, 20]], [[adult(), -0.3, 0], [adult(), 0.3, 0.2]]);
  stroll([[72.9, -30], [72.9, 52]], 4, 0.4);                        // the quay walk: in the tower frame the river railing is at x 74.0 and the big lamps at x 69.6, so the paved strip is x 71.9 to 74.0 inside the fence along the whole quay (the wide promenade only starts at z 6.6), so the strollers keep to x 72.5 to 73.3: on paving, behind the fence
  // the path along the podium is 100 m long (z -50 to 50), but the raised lawn strip of the stage terraces lies across it at z 30 to 35 and the stage truss starts at z 48: the strollers use the two paved stretches only
  stroll([[38.5, -48], [38.5, 28.5]], 2);
  stroll([[38.5, 36.5], [38.5, 46]], 1);
  stroll([[41, 28.75], [72.4, 28.75]], 2, 0.4);                              // the cross paths over the lawn
  stroll([[41, -30], [72.4, -30]], 2, 0.6);
  // guests at the roof lounge: at the bar, between the sofas and by the river rail (marinaRoof.js)
  for (const [lx, lz, y, ry, pose] of [[-4.6, -27.0, 24.58, -1.6, 'stand'], [-4.5, -30.2, 24.58, -1.4, 'phone'], [2.6, -27.4, 24.58, 0.6, 'stand'], [3.4, -26.9, 24.58, -2.4, 'crossed'], [17.2, -27.4, 24.42, 1.6, 'stand'], [-5.0, -21.2, 24.42, 0.4, 'phone']]) {
    const matrix = new THREE.Matrix4().makeRotationY(MARINA.ry + ry).setPosition(lead.x + lx * c + lz * sn, y, lead.z - lx * sn + lz * c);
    crowd.add(lookFor(11900 + Math.round(lx * 7 + lz), { pose }), () => ({ matrix, phase: lx }));
  }
  stroll([[-30, 28], [-11, 28], [-11, 94]], 3, 1.0);                 // across the striped paving, along the 6 m open channel between the lawn beds (it used to cut across a bed)

}
