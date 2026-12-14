// Saigon Marina IFC and its riverfront fireworks stage, on the District 1 bank north of Ba Son bridge.
// Place: Google Maps pins "Saigon Marina IFC Fireworks Stage" at 10.78139 N, 106.70830 E, which is
// about (-132, -153) in this world: a strip of cleared lot between the bank and the riverside road.
// The towers (three apartment towers of 47, 47 and 36 floors and a 60-floor commercial tower) are from
// the Grand Marina Saigon / Saigon Marina IFC press pieces; where exactly each stands, and the look of the
// stage, are my reading of the satellite view and the Maps photo (a big LED wall, side screens, a truss).
// Local frame of the site: +x toward the river, +z along the bank toward the bridge, origin at the pin.
import * as THREE from 'three';
import { v3, box, cyl, ball, rod, merge, mesh, canvasTexture, rng } from './kit.js';
import { glowAtNight, boostAtNight, lightWindows, MOOD } from './paint.js';
import { lightPools } from './glow.js';
import { lookFor } from './people.js';
import { plant, youngTree, shadeTree, shrub, palm } from './plants.js';
import { parasol } from './parasol.js';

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
export function glassMaterial() {
  // a curtain wall, not a mosaic: slim aluminium mullions every 1.3 m, a dark spandrel band at each floor slab,
  // calm glass that shifts tone a little floor by floor, and sky reflected more strongly at glancing angles
  const glazed = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.25 });
  glazed.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying vec3 vTall;\n' + shader.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vTall = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = 'varying vec3 vTall;\n' + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      {
        vec3 face = normalize(cross(dFdx(vTall), dFdy(vTall)));
        float along = abs(face.x) > abs(face.z) ? vTall.z : vTall.x;
        vec2 cell = vec2(along / 1.3, vTall.y / 3.4), f = fract(cell);
        float wall = step(abs(face.y), 0.5);
        float fade = 1.0 - smoothstep(0.25, 0.9, max(fwidth(cell.x), fwidth(cell.y)));
        float mull = 1.0 - smoothstep(0.035, 0.08, min(f.x, 1.0 - f.x));
        float spand = 1.0 - smoothstep(0.15, 0.2, f.y);
        float pane = fract(sin(dot(floor(cell), vec2(12.99, 78.23))) * 43758.5);
        float storey = fract(sin(floor(cell.y) * 91.7 + floor(cell.x / 5.0) * 7.3) * 43758.5);
        vec3 V = normalize(cameraPosition - vTall);
        float fres = pow(1.0 - abs(dot(face, V)), 3.0);
        vec3 base = diffuseColor.rgb;
        vec3 sky = vec3(0.62, 0.74, 0.86) * (0.8 + 0.35 * smoothstep(0.0, 220.0, vTall.y));
        vec3 glassy = base * (0.8 + 0.08 * pane + 0.14 * storey);
        glassy = mix(glassy, sky, 0.22 + 0.5 * fres);
        glassy = mix(glassy, base * 0.42, spand);
        glassy = mix(glassy, vec3(0.8, 0.83, 0.85), mull * 0.8);
        diffuseColor.rgb = mix(base * mix(1.0, 0.86, 1.0 - fade), mix(base, glassy, fade), wall);
      }`);
  };
  glazed.customProgramCacheKey = () => 'curtain-wall';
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

// the residential slabs of Grand Marina (aerial photo): near-black glass, thin pale floor bands, a low plinth and a notched roof
function slab(parts, { x, z, w, d, floors, glass }) {
  const h = floors * 3.4, base = 8, out = [];
  out.push(box(w * 1.12, base, d * 1.1, 0x4a4d52, 0, base / 2, 0));
  out.push(box(w, h, d, glass, 0, base + h / 2, 0));
  for (let f = 6; f < floors; f += 6) out.push(box(w + 0.5, 0.35, d + 0.5, 0xdfe9f2, 0, base + f * 3.4, 0));
  for (let i = -1; i <= 1; i++) out.push(box(0.6, h, d + 0.4, 0x35597f, i * w * 0.32, base + h / 2, 0));        // dark mullion strips up the long faces
  out.push(box(w * 1.02, 1.0, d * 1.02, 0x6b7279, 0, base + h + 0.5, 0), box(w * 0.7, 4, d * 0.7, 0x3b4148, 0, base + h + 3, 0));
  for (const g of out) parts.push(g.applyMatrix4(new THREE.Matrix4().makeRotationY(MARINA.ry).setPosition(x, 0, z)));
}

// the real tower (photos): a plain square shaft with a bronze edge column, a band of nine projecting gold ledges,
// a slightly narrower upper block and a helipad roof. About 240 m, 55 floors, screens on all four faces.
const ICON = { lower: 140, ledges: 26, upper: 62 };
function iconTower(parts, leds, gold, { x, z, w, d, glass }) {
  const base = 10, ry = MARINA.ry, out = [];
  const y1 = base + ICON.lower, y2 = y1 + ICON.ledges, y3 = y2 + ICON.upper;
  // the terraced podium (photos): it runs out along the SIDE of the tower, away from the bridge, in four cream slabs that get shorter as
  // they rise, each with a planting strip on its edge and columns under it. The river face has only the glass entrance.
  out.push(box(w * 1.2, 2.6, d * 1.5, 0x3a3d44, 0, 1.3, -d * 0.2));
  for (let t = 0; t < 4; t++) {
    const ext = 26 - t * 6, y = 2.6 + t * 1.85 + 0.45, z0 = -(d / 2 + ext), z1 = d * 0.6, xw = w * 1.25 - t * 1.5, zc = (z0 + z1) / 2, zl = z1 - z0;
    out.push(box(xw, 0.9, zl, 0xe6dfcd, 0, y, zc));
    out.push(box(xw, 0.8, 1.5, 0x3f7a35, 0, y + 0.8, z0 + 0.75));
    out.push(box(1.4, 0.7, zl - 2, 0x3f7a35, xw / 2 - 0.7, y + 0.75, zc), box(1.4, 0.7, zl - 2, 0x3f7a35, -xw / 2 + 0.7, y + 0.75, zc));
    gold.push(box(xw + 0.2, 0.07, 0.1, 0xffffff, 0, y + 0.5, z0));
    for (let x = -xw / 2 + 2; x <= xw / 2 - 1; x += 6) out.push(box(0.8, 1.85, 0.8, 0xd9d2c0, x, y - 1.4, z0 + 1.5));
  }
  out.push(box(2, 5.4, d * 0.9, 0x6fb3b8, w / 2 + 0.6, 3.4, 0));                                  // teal glass entrance at the foot
  out.push(box(10, 0.3, d * 0.9 + 1, 0x4d7a82, w / 2 + 5, 6.2, 0));
  out.push(box(w, ICON.lower, d, glass, 0, base + ICON.lower / 2, 0));
  out.push(box(w * 0.94, ICON.ledges, d * 0.94, 0x2c3138, 0, y1 + ICON.ledges / 2, 0));               // dark core behind the ledges
  for (let i = 0; i < 9; i++) {
    const y = y1 + 1.2 + i * (ICON.ledges - 2.4) / 8, k = 1.1 + (i % 2) * 0.09 - Math.abs(i - 4) * 0.012;
    out.push(box(w * k, 1.5, d * k, 0xe6dfcd, 0, y, 0));
    for (const sx of [-1, 1]) out.push(box(w * k + 0.4, 0.6, 1.2, 0x4a7f3a, 0, y + 1.0, sx * (d * k / 2 - 0.4)), box(1.2, 0.6, d * k + 0.4, 0x4a7f3a, sx * (w * k / 2 - 0.4), y + 1.0, 0));
    gold.push(box(w * k + 0.2, 0.08, d * k + 0.2, 0xffffff, 0, y + 0.85, 0));
  }
  // the sky park on top of the podium (video: wood decking, railings, yellow edge light)
  out.push(box(w * 1.2, 0.2, d * 1.2, 0x9a6f45, 0, 10.2, 0));
  for (let i = -6; i <= 6; i++) for (const sx of [-1, 1]) out.push(box(0.08, 1.0, 0.08, 0xd9d9d9, i * w * 0.1, 10.8, sx * d * 0.6), box(0.08, 1.0, 0.08, 0xd9d9d9, sx * w * 0.6, 10.8, i * d * 0.1));
  for (const sx of [-1, 1]) out.push(box(w * 1.2, 0.06, 0.06, 0xd9d9d9, 0, 11.3, sx * d * 0.6), box(0.06, 0.06, d * 1.2, 0xd9d9d9, sx * w * 0.6, 11.3, 0));
  out.push(box(w * 0.98, ICON.upper, d * 0.98, glass, 0, y2 + ICON.upper / 2, 0));
  out.push(box(w * 1.04, 1.4, d * 1.04, 0x6b4a3a, 0, y3 + 0.7, 0), box(w * 0.2, 1.1, d * 1.04, TRIM, w * 0.4, y3 + 1.0, 0));
  out.push(cyl(7.5, 7.5, 0.5, 0xc9ccd0, 0, y3 + 1.6, 0, 20));                                          // helipad
  out.push(box(7, 0.08, 1.2, 0xffffff, 0, y3 + 1.9, 0), box(1.2, 0.08, 7, 0xffffff, 0, y3 + 1.9, 0));
  out.push(cyl(0.25, 0.4, 14, STEEL, w * 0.35, y3 + 8, d * 0.35, 6));
  for (const g of out) parts.push(g.applyMatrix4(new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z)));
  leds.beacon.push(new THREE.SphereGeometry(0.9, 8, 6).translate(w * 0.35, y3 + 15.5, d * 0.35).applyMatrix4(new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z)));
  return { y1, y2, y3 };
}

// the front of the tower (Maps, the user's photos and the TikTok flycam): a lawn with a patterned flower parterre,
// the old red-brick Ba Son building at one corner, paths, hedges and a lit pavilion on the quay
function front(g, lead) {
  const f = new THREE.Group();
  f.position.set(lead.x, 0, lead.z);
  f.rotation.y = MARINA.ry;
  g.add(f);
  const ground = [], steel = [], brick = [], roof = [], glowParts = [], hedge = [];
  ground.push(box(42, 0.16, 118, 0x5f9a3e, 56, 0.1, 0));                                     // lawn from the podium to the quay
  ground.push(box(5, 0.2, 118, 0xd8d0be, 76, 0.14, 0));                                       // the quay walk
  for (const z of [-30, 30]) ground.push(box(34, 0.2, 3.2, 0xd8d0be, 56, 0.14, z));            // cross paths
  ground.push(box(3.6, 0.2, 100, 0xd8d0be, 38.5, 0.14, 0));                                  // path along the podium
  f.add(mesh(merge(ground), std({ roughness: 0.95 })));
  // the parterre: concentric diamonds of red, yellow and pink bedding on a green field
  const bed = canvasTexture(512, 448, (c, w, h) => {
    c.fillStyle = '#4f8f36'; c.fillRect(0, 0, w, h);
    c.translate(w / 2, h / 2);
    const cols = ['#c8303a', '#f2c230', '#e86aa0', '#f7f1d8', '#c8303a', '#f2c230'];
    for (let k = 6; k >= 1; k--) { c.save(); c.rotate(Math.PI / 4); c.fillStyle = cols[6 - k]; c.fillRect(-k * 26, -k * 26, k * 52, k * 52); c.restore(); }
    c.fillStyle = '#3f7a2d'; c.beginPath(); c.arc(0, 0, 22, 0, 6.3); c.fill();
    for (const [x, y] of [[-190, -150], [190, -150], [-190, 150], [190, 150]]) { c.fillStyle = '#f2c230'; c.beginPath(); c.arc(x, y, 26, 0, 6.3); c.fill(); c.fillStyle = '#c8303a'; c.beginPath(); c.arc(x, y, 12, 0, 6.3); c.fill(); }
  }, { repeat: false });
  const bedMesh = new THREE.Mesh(new THREE.PlaneGeometry(30, 26).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: bed, roughness: 0.95 }));
  bedMesh.position.set(66, 0.22, 0);
  bedMesh.receiveShadow = true;
  f.add(bedMesh);
  // box hedge round the parterre
  for (const sz of [-1, 1]) hedge.push(box(31, 0.8, 0.9, 0x2f6a2a, 66, 0.6, sz * 13.6), box(0.9, 0.8, 27.6, 0x2f6a2a, 66 + sz * 15.4, 0.6, 0));
  // the old red-brick building at the corner, hipped roof and white trim
  brick.push(box(17, 6.5, 9, 0xb55c48, 54, 3.4, -44), box(17.6, 0.5, 9.6, 0xe9e3d4, 54, 6.8, -44), box(16.6, 0.4, 8.6, 0xcfc9ba, 54, 7.2, -44));
  for (let i = 0; i < 9; i++) brick.push(box(0.5, 6.4, 0.4, 0xdfd0bb, 46.6 + i * 1.85, 3.4, -39.3));
  brick.push(box(17, 0.4, 0.2, 0xe9e3d4, 54, 7.6, -39.6), box(17, 0.4, 0.2, 0xe9e3d4, 54, 7.6, -48.4));
  // a second low pavilion with a blue roof, and wide granite steps up to the podium
  brick.push(box(9, 3, 5, 0xf4efe4, 60, 1.6, 36), box(9.8, 0.5, 5.8, 0x4a78b8, 60, 3.4, 36));
  for (let i = 0; i < 5; i++) brick.push(box(3.4, 0.3 + i * 0.3, 52, i % 2 ? 0xbfb8a8 : 0xcdc6b6, 49 + i * 1.7, (0.3 + i * 0.3) / 2, 0));
  f.add(mesh(merge(brick), std({ roughness: 0.85 })), mesh(merge(hedge), std({ roughness: 1 })));
  // the lit pavilion on the quay: white tiered roof on posts, glowing from inside
  const px = 69, pz = 24;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) steel.push(box(0.3, 3.6, 0.3, 0xf4efe4, px + sx * 4.2, 1.9, pz + sz * 3));
  steel.push(box(9.6, 0.25, 7.2, 0xf4efe4, px, 3.8, pz), box(9, 0.15, 6.6, 0xf4efe4, px, 0.3, pz));
  roof.length = 0;
  roof.push(cyl(0, 6.8, 2.6, 0xfbf4e2, px, 5.2, pz, 4, 0, 0, Math.PI / 4), cyl(0, 3.6, 1.6, 0xfbf4e2, px, 6.8, pz, 4, 0, 0, Math.PI / 4));
  glowParts.push(box(8.6, 0.12, 6.2, 0xffffff, px, 3.62, pz), box(3, 0.1, 3, 0xffffff, px, 0.45, pz));
  f.add(mesh(merge(steel), std({ roughness: 0.6 })), mesh(merge(roof), std({ roughness: 0.7 })));
  f.add(new THREE.Mesh(merge(glowParts), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xfff3d8 }), 0xffe2a8, 2.2)));
  // lamp bollards along the paths, with soft pools; low yellow-lit planters toward the podium
  const bol = [], pools = [];
  for (let z = -54; z <= 54; z += 9) { bol.push(cyl(0.18, 0.2, 0.9, 0x2d3036, 76 - 2.2, 0.55, z, 8)); bol.push(box(0.3, 0.12, 0.3, 0xffffff, 76 - 2.2, 1.05, z)); pools.push({ x: 76 - 2.2, y: 0.25, z, r: 6, halo: 0.3 }); }
  f.add(mesh(merge(bol.filter((_, i) => i % 2 === 0)), std({ roughness: 0.6 })));
  f.add(new THREE.Mesh(merge(bol.filter((_, i) => i % 2 === 1)), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xfff1d6 }), 0xffe0a8, 2.2)));
  f.add(lightPools(pools, { power: 0.5, color: 0xffd9a0 }));
  f.add(lightPools([{ x: 66, y: 0.3, z: 0, r: 22, halo: 0 }, { x: px, y: 0.3, z: pz, r: 12, hy: 3.6, halo: 0.5 }, { x: 54, y: 0.3, z: -44, r: 12, halo: 0 }], { power: 0.5, color: 0xffe2b8 }));

  // ---- the south side, between the tower and the bridge (the user's two ground photos): a glass skirt sloping out from
  // the base, striped granite paving, lawn beds edged in pale stone, young trees held by timber stakes, a gravel bed, event umbrellas
  const sg = [], sStone = [], sPara = [], youngSpots = [];
  sg.push(box(58, 0.14, 74, 0x8f9195, -11, 0.09, 61));                                                // grey paving
  for (let z = 30; z < 96; z += 6) sg.push(box(58, 0.16, 2.4, 0xe3dcc6, -11, 0.1, z));                // cream bands across it
  const lawnBed = (x0, x1, z0, z1) => {
    sg.push(box(x1 - x0, 0.22, z1 - z0, 0x62a042, (x0 + x1) / 2, 0.12, (z0 + z1) / 2));
    sStone.push(box(x1 - x0 + 1.2, 0.28, 0.6, 0xdad7cf, (x0 + x1) / 2, 0.14, z0 - 0.3), box(x1 - x0 + 1.2, 0.28, 0.6, 0xdad7cf, (x0 + x1) / 2, 0.14, z1 + 0.3),
      box(0.6, 0.28, z1 - z0, 0xdad7cf, x0 - 0.3, 0.14, (z0 + z1) / 2), box(0.6, 0.28, z1 - z0, 0xdad7cf, x1 + 0.3, 0.14, (z0 + z1) / 2));
    for (let i = 0; i < 5; i++) youngSpots.push({ x: x0 + 3 + ((i * 7.3) % (x1 - x0 - 6)), y: 0.2, z: z0 + 3 + ((i * 11.1) % (z1 - z0 - 6)), ry: i * 1.7, s: 0.9 + (i % 3) * 0.1 });
  };
  lawnBed(-38, -14, 34, 62); lawnBed(-8, 12, 52, 90); lawnBed(-38, -14, 70, 92);
  sg.push(box(10, 0.16, 28, 0x9d9d9a, 12, 0.12, 40));                                                 // gravel bed
  sStone.push(box(10.8, 0.3, 0.5, 0xcfcac0, 12, 0.15, 25.7), box(10.8, 0.3, 0.5, 0xcfcac0, 12, 0.15, 54.3), box(0.5, 0.3, 28.6, 0xcfcac0, 6.6, 0.15, 40), box(0.5, 0.3, 28.6, 0xcfcac0, 17.4, 0.15, 40));
  for (const [ux, uz, uc] of [[-4, 36, 0xfbf8ef], [-4, 44, 0xf3f0e6], [2, 40, 0xfbf8ef], [-10, 40, 0xf3f0e6], [-2, 52, 0xfbf8ef]]) sPara.push(...parasol(ux, 0.12, uz, uc, { r: 1.5, rim: 2.2 }));
  f.add(mesh(merge(sg), std({ roughness: 0.9 })), mesh(merge(sStone), std({ roughness: 0.8 })), mesh(merge(sPara), std({ roughness: 0.75, side: THREE.DoubleSide })), plant(youngTree(21), youngSpots.filter((_, k) => k % 2 === 0)), plant(youngTree(22), youngSpots.filter((_, k) => k % 2 === 1)));
  // the glass skirt: a canted wall of teal glass that slopes out from the shaft to the paving
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(lead.w * 0.92, 0.3, 14).rotateX(0.9).translate(0, 8.5, lead.d / 2 + 4.3), new THREE.MeshStandardMaterial({ color: 0x7ec7cb, roughness: 0.08, metalness: 0.5, transparent: true, opacity: 0.8 }));
  f.add(skirt);
  f.add(lightPools([{ x: -11, y: 0.3, z: 61, r: 34, halo: 0 }], { power: 0.4, color: 0xffe6c0 }));

  // ---- the park lawn dressed like the developer's render of the tower park: shade trees in loose groups along the cross paths and
  // the lawn edges (kept clear of the parterre, the brick house and the pavilions), and timber benches facing the lawn on the podium path
  const r = rng(404), clear = (x, z) => !(x > 47 && x < 85 && Math.abs(z) < 17) && !(x > 43 && x < 65 && z > -50 && z < -37) && Math.hypot(x - 69, z - 24) > 8.5 && !(x > 53 && x < 68 && z > 31 && z < 41);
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
  for (let z = -48; z <= 48; z += 12) {
    if (Math.abs(z) < 4 || Math.abs(Math.abs(z) - 30) < 4) continue;
    bench.push(box(0.55, 0.1, 2.2, 0x8a6a48, 40.6, 0.5, z), box(0.12, 0.55, 2.2, 0x7a5c3d, 40.3, 0.85, z));
    for (const dz of [-0.9, 0.9]) benchLeg.push(box(0.5, 0.45, 0.1, 0x2d3036, 40.6, 0.25, z + dz));
  }
  if (bench.length) f.add(mesh(merge(bench), std({ roughness: 0.8 })), mesh(merge(benchLeg), std({ roughness: 0.6 })));
}

export function marina() {
  const g = new THREE.Group(), random = rng(77);
  g.name = 'marina';

  // ---------- the towers ----------
  const glass = glassMaterial();
  const gl = [], leds = { band: [], beacon: [] };
  const blue = 0x7a9fb8, teal = 0x6e9aa0, slate = 0x8296aa, silver = 0x93aab8;
  const sites = [
    { x: -150, z: -225, w: 36, d: 36, floors: 55, glass: 0x5a8fc6, crown: 'icon' },   // the lead tower: 55 floors, about 240 m, screens on every face
    { x: -252, z: -258, w: 30, d: 28, floors: 47, glass: 0x6f9ccc, crown: 'flat' },   // apartment tower 2
    { x: -226, z: -262, w: 28, d: 26, floors: 36, glass: 0x82abd6, crown: 'flat' },
    { x: -244, z: -292, w: 30, d: 28, floors: 52, glass: 0x75a0d0, crown: 'flat' },  // apartment tower 3
  ];
  const goldLines = [];
  iconTower(gl, leds, goldLines, sites[0]);
  for (const s of sites.slice(1)) slab(gl, { ...s, glass: 0x5a92c8 });
  const goldMoved = goldLines.map((m) => m.applyMatrix4(new THREE.Matrix4().makeRotationY(MARINA.ry).setPosition(sites[0].x, 0, sites[0].z)));
  g.add(mesh(merge(gl), glass, false));
  if (leds.band.length) g.add(new THREE.Mesh(merge(leds.band), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xdfeaff, roughness: 0.4 }), 0x7fa4e0, 0.9)));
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
  const lowerSkin = new THREE.Mesh(new THREE.BoxGeometry(lead.w + 2.8, ICON.lower, lead.d + 2.8).translate(0, 10 + ICON.lower / 2, 0), skinMat(stripes));
  const upperSkin = new THREE.Mesh(new THREE.BoxGeometry(lead.w * 0.98 + 2.4, ICON.upper, lead.d * 0.98 + 2.4).translate(0, 10 + ICON.lower + ICON.ledges + ICON.upper / 2, 0), skinMat(stars));
  const ledSkin = new THREE.Group();
  ledSkin.add(lowerSkin, upperSkin);
  ledSkin.position.set(lead.x, 0, lead.z);
  ledSkin.rotation.y = MARINA.ry;
  ledSkin.visible = false;
  g.add(ledSkin);
  g.add(mesh(merge(goldMoved), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xffe2a0 }), 0xffb090, 0.45), false));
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
  // line-array speaker hangs beside each LED column: twelve cabinets that fan downward, each with a grille, rigged from a bar,
  // and a row of subwoofers on the deck below
  for (const s of [-1, 1]) {
    const hx = SX + SW / 2 + 3.9, hz = s * (SD / 2 + 8);
    black.push(box(0.5, 0.5, 3.2, 0x2c2f35, hx, 19.2, hz));
    for (let k = 0; k < 12; k++) {
      const y = 18 - k * 1.05, tilt = -0.02 * k;
      black.push(box(1.4, 1.0, 3.0, 0x1b1d22, hx, y, hz, 0, 0, tilt));
      steel.push(box(0.06, 0.78, 2.6, 0x4a4f58, hx + 0.72, y, hz, 0, 0, tilt));
    }
  }
  for (let i = -4; i <= 4; i++) black.push(box(1.6, 1.2, 1.6, 0x1b1d22, SX + SW / 2 + 1.6, SH + 0.6, i * 3.4));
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
  const crowns = [], trunks = [], lawnTrees = [], quayTrees = [];
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) lawnTrees.push({ x: i * 5.2, y: 0.1, z: s * (33 + random.range(-1.2, 1.2)), ry: random() * 6.3, s: random.range(0.85, 1.1) });
  for (let z = -48; z <= 48; z += 24) quayTrees.push({ x: BANK - 11, y: 0.1, z, ry: random() * 6.3, s: 0.75 });
  site.add(plant(shadeTree(31, [0x4a9a20, 0x5aa824]), lawnTrees), plant(youngTree(33), quayTrees));

  // ---------- night decoration: fairy lights in the trees, LED edges, light arches ----------
  const fairy = [], strips = [], arches = [];
  const wrap = (x, y, z, r) => { for (let k = 0; k < 16; k++) { const a = k * 2.4, e = (k % 5) / 5; fairy.push(new THREE.SphereGeometry(0.13, 5, 4).translate(x + Math.cos(a) * r * (0.55 + 0.4 * e), y + (e - 0.3) * r, z + Math.sin(a) * r * (0.55 + 0.4 * e))); } };
  for (const s of [-1, 1]) for (let i = 0; i < 6; i += 2) wrap(i * 5.2, 5.6, s * 33, 3.2);
  for (let z = -48; z <= 48; z += 24) wrap(BANK - 11, 4.3, z, 2.4);
  for (let i = 0; i < 4; i++) strips.push(box(5.5, 0.06, 0.16, 0xffffff, 21 + i * 2.2, 0.18 + i * 0.34 + 0.38, -(56 - i * 6) / 2), box(5.5, 0.06, 0.16, 0xffffff, 21 + i * 2.2, 0.18 + i * 0.34 + 0.38, (56 - i * 6) / 2));
  strips.push(box(0.2, 0.08, 118, 0xffffff, BANK + 0.9, 0.26, 0), box(0.14, 0.08, SD + 0.6, 0xffffff, SX + SW / 2 + 0.4, SH + 0.36, 0));
  for (const az of [-36, 0, 36]) {
    const cx = BANK - 7.5, N = 14;
    for (let k = 0; k < N; k++) {
      const a0 = (k / N) * Math.PI, a1 = ((k + 1) / N) * Math.PI;
      arches.push(rod(v3(cx + Math.cos(a0) * 4.6, Math.sin(a0) * 5.6 + 0.3, az), v3(cx + Math.cos(a1) * 4.6, Math.sin(a1) * 5.6 + 0.3, az), 0.09, 0.09, 0xffffff, 5));
    }
  }
  site.add(new THREE.Mesh(merge(fairy), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xffe9c0 }), 0xffd9a0, 2.6)));
  site.add(new THREE.Mesh(merge(strips), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xcfe6ff }), 0x6fb8ff, 2.2)));
  site.add(new THREE.Mesh(merge(arches), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xffe8cc }), 0xffbe80, 2.6)));
  site.add(lightPools([-36, 0, 36].map((z) => ({ x: BANK - 7.5, y: 0.25, z, r: 7, halo: 0 })), { power: 0.45, color: 0xffc890 }));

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
  gSign.push(box(7.6, 1.1, 0.18, 0xffffff, 0, 3.2, 2.7));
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
  gateG.add(signMesh, signBack);
  gateG.add(new THREE.Mesh(merge([box(7.8, 0.12, 0.12, 0xffffff, 0, 3.78, 2.55), box(7.8, 0.12, 0.12, 0xffffff, 0, 3.78, -2.55)]), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xfff1d6 }), 0xfff0d0, 2.2)));
  gateG.add(lightPools([{ x: 0, y: 0.3, z: 0, r: 11, hy: 3.7, halo: 0.6 }], { power: 0.8, color: 0xffe6c0 }));
  };
  makeGate(-129, -208, 3);
  makeGate(-166, -119, 2); // Google Maps pin 'Cửa 2 - Ga Ba Son' 10.78108, 106.70798, on the bridge-approach road edge

  // ---------- Công viên gầm cầu Ba Son: the small park beside the bridge approach (Google Maps pin 10.78088, 106.70822) ----------
  // Satellite view: a green wedge between the approach road and the river bank, a path down from gate 2 to a stone river edge with
  // railing, bollards and steps to the water, mature trees, benches, and the sunflower-view lookout of the reviews.
  {
    const pk = new THREE.Group();
    pk.position.set(MARINA.x, 0, MARINA.z);
    pk.rotation.y = MARINA.ry;
    site.parent.add(pk);
    const rnd = rng(55), pg = [], stone = [], rail = [], lamps = [], wood = [], trees = [], youngs = [], shrubs = [];
    const Z0 = 58, Z1 = 96;
    pg.push(box(48, 0.2, Z1 - Z0, 0x62a042, 14, 0.09, (Z0 + Z1) / 2));                                  // the lawn wedge
    pg.push(box(8, 0.2, Z1 - Z0, 0xe3dccb, BANK - 3.5, 0.11, (Z0 + Z1) / 2));                          // river-edge promenade
    pg.push(box(1.2, 3.3, Z1 - Z0, 0x9b9488, BANK + 0.4, -1.55, (Z0 + Z1) / 2));                        // quay wall
    stone.push(box(1.8, 0.28, Z1 - Z0, 0xbdb6a6, BANK - 0.1, 0.12, (Z0 + Z1) / 2));                      // coping
    // the winding path from gate 2 (local -25, 41) through the lawn to the river edge
    const way = [[-25, 46], [-18, 58], [-6, 66], [8, 72], [22, 78], [BANK - 7, 82]];
    for (let i = 0; i < way.length - 1; i++) {
      const [ax, az] = way[i], [bx, bz] = way[i + 1], L = Math.hypot(bx - ax, bz - az);
      stone.push(box(2.6, 0.16, L + 0.5, 0xd9d4c8, (ax + bx) / 2, 0.19, (az + bz) / 2, Math.atan2(bx - ax, bz - az)));
      stone.push(box(0.14, 0.2, L + 0.5, 0xb9b3a6, (ax + bx) / 2 + 1.35 * Math.cos(Math.atan2(bx - ax, bz - az)), 0.2, (az + bz) / 2 - 1.35 * Math.sin(Math.atan2(bx - ax, bz - az)), Math.atan2(bx - ax, bz - az)));
    }
    // steel railing and bollards along the river edge, with a gap and granite steps down to the water
    for (let z = Z0; z <= Z1; z += 2.4) {
      if (z > 78 && z < 85) continue;
      rail.push(box(0.08, 1.05, 0.08, 0x8c939b, BANK - 0.7, 0.62, z));
      if (z + 2.4 <= Z1 && !(z + 2.4 > 78 && z < 85)) rail.push(box(0.06, 0.06, 2.4, 0xdcdcdc, BANK - 0.7, 1.1, z + 1.2));
    }
    for (let z = Z0 + 3; z <= Z1; z += 6) { if (z > 77 && z < 86) continue; stone.push(cyl(0.16, 0.18, 0.5, 0x3a3d44, BANK - 1.5, 0.35, z, 8)); }
    for (let i = 0; i < 6; i++) stone.push(box(2.2 - i * 0.05, 0.5, 6.6, 0xc4beb0, BANK - 0.2 + i * 0.7, -0.1 - i * 0.5, 81.5));   // steps going down to the water
    // benches, lamps and a low welcome stone
    for (const [bx, bz, br] of [[10, 62, 0.2], [BANK - 6.2, 66, Math.PI / 2], [BANK - 6.2, 90, Math.PI / 2], [18, 88, -0.5], [-2, 78, 0.9]]) {
      wood.push(box(0.5, 0.08, 2.0, 0x9a6b3e, bx, 0.52, bz, br), box(0.08, 0.5, 2.0, 0x8a5c32, bx - 0.25 * Math.cos(br), 0.8, bz + 0.25 * Math.sin(br), br));
      stone.push(box(0.12, 0.5, 0.12, 0x2f3238, bx, 0.28, bz - 0.8, br), box(0.12, 0.5, 0.12, 0x2f3238, bx, 0.28, bz + 0.8, br));
    }
    const lampPts = [[-18, 56], [-3, 63], [14, 73], [BANK - 5, 62], [BANK - 5, 74], [BANK - 5, 90]];
    for (const [lx, lz] of lampPts) { stone.push(cyl(0.07, 0.1, 4.2, 0x2f3238, lx, 2.2, lz, 8)); lamps.push(new THREE.SphereGeometry(0.28, 8, 6).translate(lx, 4.4, lz)); }
    // trees: shade trees on the lawn, young staked trees along the path, shrubs at the edges
    for (let i = 0; i < 9; i++) trees.push({ x: -6 + rnd() * 36, y: 0.15, z: Z0 + 4 + rnd() * (Z1 - Z0 - 8), ry: rnd() * 6.3, s: 0.85 + rnd() * 0.35 });
    for (let i = 0; i < way.length; i++) youngs.push({ x: way[i][0] + 3.5, y: 0.2, z: way[i][1] - 1, ry: i, s: 0.95 });
    for (let i = 0; i < 12; i++) shrubs.push({ x: -10 + rnd() * 44, y: 0.15, z: Z0 + 2 + rnd() * (Z1 - Z0 - 4), ry: rnd() * 6.3, s: 0.7 + rnd() * 0.5 });
    pk.add(mesh(merge(pg), std({ roughness: 0.95 })), mesh(merge(stone), std({ roughness: 0.8 })), mesh(merge(rail), std({ roughness: 0.5, metalness: 0.3 })), mesh(merge(wood), std({ roughness: 0.8 })));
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
    nameSign.position.set(-14, 1.1, 60.6);
    nameSign.rotation.y = -0.5;
    pk.add(nameSign);
    pk.add(mesh(merge([box(5, 0.5, 0.7, 0x9b9488, -14, 0.35, 60.2, -0.5)]), std({ roughness: 0.8 })));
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
    sb.add(mesh(merge(dk), std({ roughness: 0.85 })), mesh(merge(stoneB), std({ roughness: 0.8 })), mesh(merge(wd), std({ roughness: 0.75 })), mesh(merge(blk), std({ roughness: 0.5, metalness: 0.2 })));
    sb.add(mesh(merge(glassB), std({ roughness: 0.05, metalness: 0.6, transparent: true, opacity: 0.28 }), false));
    sb.add(new THREE.Mesh(merge(led), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xfff1d6 }), 0xffd9a0, 1.8)));
    sb.add(plant(palm(7), palms));
    // lime-green backlit slats on the back wall, a white STARBUCKS fascia, and the tower sign standing at the corner
    const slatTex = canvasTexture(256, 64, (c) => { c.fillStyle = '#2c3a14'; c.fillRect(0, 0, 256, 64); for (let x = 0; x < 256; x += 12) { c.fillStyle = '#9ac52b'; c.fillRect(x, 0, 8, 64); } }, { repeat: false });
    const slatMat = boostAtNight(new THREE.MeshStandardMaterial({ map: slatTex, emissiveMap: slatTex, emissive: new THREE.Color(0xffffff), roughness: 0.7 }), 0.1, 0.9);
    const slats = new THREE.Mesh(new THREE.PlaneGeometry(18.6, 2.6), slatMat);
    slats.position.set(-5.95, 3.1, 0); slats.rotation.y = Math.PI / 2; sb.add(slats);
    const fascia = canvasTexture(512, 64, (c) => { c.fillStyle = '#1a1c1f'; c.fillRect(0, 0, 512, 64); c.fillStyle = '#fff'; c.font = '700 40px "Helvetica Neue", Arial, sans-serif'; c.textAlign = 'center'; c.fillText('S T A R B U C K S', 256, 46); }, { repeat: false });
    const fMat = boostAtNight(new THREE.MeshStandardMaterial({ map: fascia, emissiveMap: fascia, emissive: new THREE.Color(0xffffff), roughness: 0.5 }), 0.15, 0.8);
    const fa = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.25), fMat);
    fa.position.set(6.5, 4.85, -3); fa.rotation.y = Math.PI / 2; sb.add(fa);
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
      st.push(box(5.5, 0.18, 38, 0x7e7d7b, 12.6, 0.09, 29.5));
      st.push(box(19, 0.2, 62, 0x7a7977, 19, 0.1, 20));                                                        // a broad stone pavement so the shop front never stands on the carriageway
      for (let x = 11; x < 28; x += 3.2) st.push(box(0.06, 0.205, 62, 0x5f5e5b, x, 0.1, 20));
      for (let z = -10; z < 50; z += 3.2) st.push(box(19, 0.205, 0.06, 0x5f5e5b, 19, 0.1, z));                                              // pavement
      for (let z = 11; z < 48; z += 2.6) st.push(box(5.5, 0.19, 0.05, 0x65645f, 12.6, 0.1, z));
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
      b.from = [-35 + (Math.random() - 0.5) * 6, ring ? 168 : 243, -66 + (Math.random() - 0.5) * 6];
      b.at = ring ? [b.from[0], 172, b.from[2]] : [b.from[0] + (Math.random() - 0.5) * 24, 262 + Math.random() * 30, b.from[2] + (Math.random() - 0.5) * 24];
      b.r = ring ? 62 : 48 + Math.random() * 24; b.flat = ring ? 0.12 : 1; b.up = ring ? 0.3 : 1.0; b.k = 2.3; b.life = 4.4;
    }
  };
  let clock = 0, last = performance.now();
  g.userData.update = () => {
    const nowMs = performance.now(), dt = Math.min(0.1, (nowMs - last) / 1000); last = nowMs; clock += dt;
    ledClock += dt;
    if (ledSkin.visible && ledClock > 0.08) { ledClock = 0; drawLower(clock); drawUpper(clock); }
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
  for (let i = 0; i < 30; i++) put(-36 + random() * 54, 32 + random() * 62, random.pick(poses));     // the paving and beds
  for (let i = 0; i < 22; i++) put(20 + random() * 16, 6 + random() * 22, random.pick(poses));       // the lawn steps and the quay walk
}
