// Two hotels on the Huấn Nghiệp block behind Melinh Point (Công trường Mê Linh, west side), from the Google Maps satellite view and OSM plots:
//   The Myst Đồng Khởi: a boutique hotel on the triangular block north of Huấn Nghiệp, between the Hilton and Melinh Point (guessed 12 storeys:
//   cream slab edges, warm timber louvre fins, glazed bays, a lit lobby and a rooftop terrace with a small pool);
//   Hotel Grand Saigon: the long wedge south of Huấn Nghiệp (OSM way 127, 2,500 m2): sand-coloured, arched base, balconied shaft,
//   a copper-roofed top storey (the satellite shows copper roofs and a blue pool behind it).
// Heights, colours and the facade rhythm are judged from the satellite and from pictures, not surveyed. Names are plain lettering, no logos.
import * as THREE from 'three';
import { coatedGlass } from './materials.js';
import { riverSurface } from './riverWaves.js';
import { box, cyl, merge, mesh, paint, canvasTexture, batch } from './kit.js';
import { glowAtNight, lightWindows } from './paint.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { shopPane, shopMaterial } from './melinhsquare.js';

const clean = (p) => { const f = p.index ? p.toNonIndexed() : p; f.deleteAttribute('uv'); return f; };
const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, ...o });

export function arch(w, h, depth, color, u, y, out, rim = 0) {
  const path = (p, ww, hh) => { const r = ww / 2; p.moveTo(-r, 0); p.lineTo(r, 0); p.lineTo(r, hh - r); p.absarc(0, hh - r, r, 0, Math.PI, false); p.lineTo(-r, 0); return p; };
  const shape = path(new THREE.Shape(), w + rim * 2, h + rim);
  if (rim) shape.holes.push(path(new THREE.Path(), w, h));
  return paint(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 12 }).translate(u, y, out), color);
}

// build one face in its own space (u along the wall, y up, out from the middle), then turn it to side k of the building
function onFaces(lists, w, d, fill) {
  for (let k = 0; k < 4; k++) {
    const part = lists.map(() => []), wide = k % 2 ? d : w, half = (k % 2 ? w : d) / 2;
    fill(part, wide, half, k);
    part.forEach((list, i) => { for (const g of list) lists[i].push(g.rotateY(k * Math.PI / 2)); });
  }
}

function sign(text, w, h, ink, bg, x, y, z, turn) {
  const map = canvasTexture(1024, Math.round(1024 * h / w), (c, cw, ch) => {
    c.clearRect(0, 0, cw, ch);
    if (bg) { c.fillStyle = bg; c.fillRect(0, 0, cw, ch); }
    c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle';
    let size = ch * 0.62; c.font = `600 ${size}px Georgia, serif`;
    size = Math.min(size, size * cw * 0.9 / c.measureText(text).width); c.font = `600 ${size}px Georgia, serif`;
    c.fillText(text, cw / 2, ch / 2);
  });
  const mat = glowAtNight(new THREE.MeshStandardMaterial({ map, transparent: true, alphaTest: 0.3, roughness: 0.4 }), 0xffe2a8, 1.5);
  mat.emissiveMap = map;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(x, y, z); m.rotation.y = turn;
  return m;
}

export function mystHotel({ x, z }, ry) {
  const g = new THREE.Group(), stone = [], wood = [], glass = [], lit = [], pool = [], pics = [];
  const W = 20, D = 14, BASE = 7, FL = 3.3, TOP = 46;
  const CREAM = 0xf0e8d8, SHADE = 0xd8cdb6, TIMBER = 0x9a6b44, DARK = 0x3b3835, PANE = 0x3e5a66, SLATE = 0x59595b;
  stone.push(box(W + 1.6, BASE, D + 1.6, SLATE, 0, BASE / 2, 0), box(W + 2.4, 0.5, D + 2.4, SHADE, 0, 0.25, 0), box(W + 2.2, 0.5, D + 2.2, CREAM, 0, BASE, 0));
  stone.push(box(W, TOP - BASE, D, CREAM, 0, (BASE + TOP) / 2, 0));
  // slab edges on every floor, a deeper band every fourth floor
  for (let y = BASE + FL; y < TOP; y += FL) stone.push(box(W + 0.5, 0.22, D + 0.5, SHADE, 0, y, 0));
  for (let y = BASE + FL * 4; y < TOP - 3; y += FL * 4) stone.push(box(W + 1.0, 0.5, D + 1.0, CREAM, 0, y, 0));
  // crown: deep roof slab, a plant screen, a glass-railed rooftop terrace with a small lit pool
  stone.push(box(W + 1.8, 0.9, D + 1.8, CREAM, 0, TOP + 0.1, 0), box(W - 5, 3.6, D - 4, SHADE, 0, TOP + 2.3, 0), box(W - 2, 0.3, D - 1.5, DARK, 0, TOP + 4.4, 0));
  pool.push(box(6.4, 0.16, 3.2, 0x59c7d6, 2.8, TOP + 0.62, -1.6));
  for (const u of [-W / 2 + 0.5, W / 2 - 0.5]) for (let v = -D / 2 + 0.6; v <= D / 2 - 0.5; v += 2.3) wood.push(box(0.1, 1.15, 0.1, 0x2b2b2b, u, TOP + 1.25, v));
  glass.push(box(0.04, 1.0, D - 1.2, 0x9fd0e4, -W / 2 + 0.5, TOP + 1.3, 0), box(0.04, 1.0, D - 1.2, 0x9fd0e4, W / 2 - 0.5, TOP + 1.3, 0));
  lit.push(box(W + 2.4, 0.12, D + 2.4, 0xffd9a0, 0, BASE - 0.4, 0), box(W + 0.4, 0.1, D + 0.4, 0xffd9a0, 0, TOP - 0.3, 0));
  for (const dx of [-W / 2 + 1.2, W / 2 - 1.2]) stone.push(box(0.35, 0.3, D - 3.6, DARK, dx, TOP + 4.1, 0));
  onFaces([stone, wood, glass, lit, pics], W, D, ([st, wd, gl, lamps, pc], wide, half, k) => {
    const out = half + 0.8;
    // ground floors: tall lit lobby glazing between slate piers, a slim projecting canopy
    const lobby = Math.floor((wide - 2) / 3.2), lp = (wide - 2) / lobby;
    for (let i = 0; i < lobby; i++) {
      const u = -wide / 2 + 1 + (i + 0.5) * lp;
      gl.push(box(lp - 0.55, 4.8, 0.14, PANE, u, 2.9, out + 0.05));
      pc.push(shopPane(lp - 0.75, 4.3, u, 2.75, out + 0.16, i + k)); st.push(box(0.07, 4.3, 0.08, DARK, u, 2.75, out + 0.2), box(lp - 0.6, 0.35, 0.1, DARK, u, 0.72, out + 0.18));
      st.push(box(0.35, 5.6, 0.5, SLATE, u + lp / 2, 2.8, out + 0.1));
    }
    st.push(box(wide + 0.6, 0.35, 2.2, CREAM, 0, 5.7, out + 0.9));
    lamps.push(box(wide - 0.8, 0.09, 0.09, 0xffd9a0, 0, 5.48, out + 1.95));
    // shaft: vertical timber fins every 2.2 m with a glazed bay between them, balconette glass at every floor
    const bays = Math.floor((wide - 1) / 2.2), pitch = (wide - 1) / bays;
    for (let i = 0; i <= bays; i++) wd.push(box(0.2, TOP - BASE - 1, 0.36, TIMBER, -wide / 2 + 0.5 + i * pitch, (BASE + TOP) / 2 + 0.4, half + 0.18));
    for (let y = BASE + 1.9; y < TOP - 1.2; y += FL) for (let i = 0; i < bays; i++) {
      const u = -wide / 2 + 0.5 + (i + 0.5) * pitch;
      gl.push(box(pitch - 0.45, 2.1, 0.14, PANE, u, y, half + 0.04));
      gl.push(box(pitch - 0.35, 0.9, 0.05, 0x9fd0e4, u, y - 0.95, half + 0.42));
    }
  });
  g.add(mesh(merge(stone.map(clean)), std({ roughness: 0.68 })), mesh(merge(wood.map(clean)), std({ roughness: 0.8 })),
    mesh(merge(glass.map(clean)), lightWindows(coatedGlass({ vertexColors: true, roughness: 0.05, color: 0xd2d8de, mirror: 1.6 }), 2.2, FL, true)),
    new THREE.Mesh(merge(lit.map(clean)), glowAtNight(std({ roughness: 0.5 }), 0xffc878, 1.0)),
    new THREE.Mesh(merge(pool.map(clean)), riverSurface(glowAtNight(std({ roughness: 0.1, metalness: 0.2 }), 0x7fe0ea, 0.9))));
  for (let k = 0; k < 4; k++) {
    const half = (k % 2 ? W : D) / 2 + 1.7, turn = k * Math.PI / 2;
    g.add(sign('THE MYST ĐỒNG KHỞI', 11, 1.1, '#f3e7cf', 'rgba(43,40,38,0.92)', Math.sin(turn) * half, 6.9, Math.cos(turn) * half, turn));
  }
  g.add(new THREE.Mesh(mergeGeometries(pics), shopMaterial()));
  batch(g);
  g.position.set(x, 0, z); g.rotation.y = ry;
  return g;
}

export function grandSaigon({ x, z }, ry) {
  const g = new THREE.Group(), stone = [], copper = [], glass = [], lit = [], pool = [], arched = [], pics = [];
  const W = 45, D = 21, BASE = 9, FL = 3.3, TOP = 43;
  const SAND = 0xe3d2a8, SHADE = 0xc9b88e, ROSE = 0xb69a74, COPPER = 0xb86b3a, PANE = 0x44606c, CREAM = 0xf3ead2;
  stone.push(box(W + 2, BASE, D + 2, ROSE, 0, BASE / 2, 0), box(W + 3, 0.6, D + 3, SHADE, 0, 0.3, 0), box(W + 3, 0.9, D + 3, CREAM, 0, BASE, 0));
  stone.push(box(W, TOP - BASE, D, SAND, 0, (BASE + TOP) / 2, 0));
  for (let y = BASE + FL * 3; y < TOP - 5; y += FL * 3) stone.push(box(W + 0.9, 0.4, D + 0.9, SHADE, 0, y, 0));
  // the copper-roofed top storey: a hipped roof with a deep eave, a dark ridge and a small lantern
  stone.push(box(W + 2.4, 1.0, D + 2.4, CREAM, 0, TOP + 0.1, 0));
  copper.push(box(W + 1.6, 5, D + 1.6, COPPER, 0, TOP + 3, 0), box(W - 6, 2.2, D - 6, 0x9a5a30, 0, TOP + 6.1, 0), box(W - 18, 1.2, D - 16, 0x7d4526, 0, TOP + 7.7, 0));
  pool.push(box(8, 0.18, 4, 0x4fb4d8, W / 2 - 7, BASE + 0.62, D / 2 - 4));
  stone.push(box(W + 2.6, 0.4, D + 2.6, CREAM, 0, TOP + 5.9, 0));
  lit.push(box(W + 3.2, 0.14, D + 3.2, 0xffd9a0, 0, BASE - 0.5, 0), box(W + 2.6, 0.12, D + 2.6, 0xffd9a0, 0, TOP - 0.4, 0));
  onFaces([stone, glass, lit, arched, pics], W, D, ([st, gl, lamps, ag, pc], wide, half, k) => {
    const out = half + 1;
    // arched ground floor and mezzanine: tall arches with lit glass, a sand pier between each
    const arches = Math.floor((wide - 2) / 5.2), ap = (wide - 2) / arches;
    for (let i = 0; i < arches; i++) {
      const u = -wide / 2 + 1 + (i + 0.5) * ap;
      st.push(arch(ap - 1.9, 6.2, 0.35, CREAM, u, 0.7, out, 0.4));
      ag.push(arch(ap - 1.9, 6.2, 0.12, PANE, u, 0.7, out));
      pc.push(shopPane(ap - 2.0, 3.5, u, 2.5, out + 0.135, i + k));   // the lit lobby and shops behind timber-framed doors
      for (const o of [-0.5, -0.17, 0.17, 0.5]) st.push(box(0.1, 3.5, 0.1, 0x4a3626, u + o * (ap - 2.0), 2.5, out + 0.16));
      st.push(box(ap - 1.95, 0.16, 0.12, 0x4a3626, u, 4.25, out + 0.16), box(ap - 1.95, 0.08, 0.1, 0x4a3626, u, 3.35, out + 0.16), box(ap - 2.0, 0.5, 0.1, 0x5d4530, u, 1.0, out + 0.16), ...[-0.12, 0.12].map((o) => box(0.05, 0.6, 0.08, 0xd8b56a, u + o, 2.1, out + 0.22)));
    }
    // shaft: window bays with shuttered frames, a balconette rail under every window, strong corner quoins
    const bays = Math.floor((wide - 2) / 3.0), pitch = (wide - 2) / bays;
    for (let y = BASE + 2.0; y < TOP - 1.4; y += FL) for (let i = 0; i < bays; i++) {
      const u = -wide / 2 + 1 + (i + 0.5) * pitch;
      gl.push(box(1.45, 2.05, 0.14, PANE, u, y, half + 0.04));
      st.push(box(2.0, 0.22, 0.5, SHADE, u, y - 1.2, half + 0.18), box(0.2, 2.2, 0.2, SHADE, u - 0.85, y, half + 0.12), box(0.2, 2.2, 0.2, SHADE, u + 0.85, y, half + 0.12));
    }
    for (const u of [-wide / 2 + 0.7, wide / 2 - 0.7]) st.push(box(1.3, TOP - BASE, 0.6, SHADE, u, (BASE + TOP) / 2, half + 0.2));
  });
  g.add(mesh(merge(stone.map(clean)), std({ roughness: 0.7 })),
    mesh(merge(copper.map(clean)), std({ roughness: 0.38, metalness: 0.45 })),
    mesh(merge(arched.map(clean)), glowAtNight(coatedGlass({ vertexColors: true, roughness: 0.05, color: 0xd2d8de, mirror: 1.6 }), 0xffc878, 0.3)),   // big arched glass: an even warm lobby glow, not the room grid (which drew lit squares inside the arches)
    mesh(merge(glass.map(clean)), lightWindows(coatedGlass({ vertexColors: true, roughness: 0.05, color: 0xd2d8de, mirror: 1.6 }), 3.0, FL, true)),
    new THREE.Mesh(merge(lit.map(clean)), glowAtNight(std({ roughness: 0.5 }), 0xffc878, 1.0)),
    new THREE.Mesh(merge(pool.map(clean)), riverSurface(glowAtNight(std({ roughness: 0.1, metalness: 0.2 }), 0x7fd8f0, 0.8))));
  for (let k = 0; k < 2; k++) {
    const turn = k * Math.PI, half = D / 2 + 1.7;
    g.add(sign('HOTEL GRAND SAIGON', 14, 1.15, '#f3e7cf', 'rgb(70,46,30)', Math.sin(turn) * half, 7.95, Math.cos(turn) * half, turn));
  }
  g.add(new THREE.Mesh(mergeGeometries(pics), shopMaterial()));
  batch(g);
  g.position.set(x, 0, z); g.rotation.y = ry;
  return g;
}
