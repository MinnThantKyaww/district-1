// The street food of the riverside market: bánh mì carts, stall fronts and signs.
// After photos of Saigon's push carts (quanghuyplaza.com, inoxkimnguyen.vn, noithatthoithuong.vn) and night markets (vinwonders.com,
// kichcaudulichtphcm.vn): a steel frame under a small gabled roof, a sign band, printed panels with pictures of the food, golden loaves
// heaped behind clear glass, a fold-out shelf; after dark the signs and panels are lit boxes and a lamp lights the food.
// The food pictures are drawn here; the names are dishes, not brands, and no phone numbers.
import * as THREE from 'three';
import { v3, box, cyl, ball, rod, merge, paint, canvasTexture, rng } from './kit.js';
import { soft } from './shape3d.js';
import { glowAtNight, MOOD } from './paint.js';
import { surfaced } from './textures.js';

// ---- paint for things that stand under a lamp of their own: after dark they show their own colours, most between y0 and y1 ----
export function lamplit(y0, y1, power = 0.5) {
  const m = surfaced(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 }));
  const before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (shader, renderer) => {
    before.call(m, shader, renderer);
    shader.uniforms.uNightL = MOOD.uNight;
    shader.vertexShader = 'varying float vLampY;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLampY = position.y;');
    shader.fragmentShader = 'varying float vLampY;\nuniform float uNightL;\n' + shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += diffuseColor.rgb * mix(vec3(0.16, 0.15, 0.13), vec3(1.0, 0.78, 0.5) * ${power.toFixed(3)}, uNightL) * smoothstep(${(y0 - 0.55).toFixed(2)}, ${y0.toFixed(2)}, vLampY) * (1.0 - 0.75 * smoothstep(${y1.toFixed(2)}, ${(y1 + 0.5).toFixed(2)}, vLampY));`);
  };
  m.customProgramCacheKey = () => key + `|lamplit${y0},${y1},${power}`;
  return m;
}

// ---- a loaf of bánh mì: short, fat, tapered, browned on top, with three pale scores ----
let LOAF = null;
export function loaf(x, y, z, { len = 0.3, ry = 0, rz = 0, tone = 1 } = {}) {
  if (!LOAF) {
    const pos = [], col = [], R = 11, S = 8, at = (i, k) => {
      const t = i / R, a = (k / S) * Math.PI * 2, r = 0.155 * Math.pow(Math.sin(Math.PI * (0.03 + 0.94 * t)), 0.62), up = Math.cos(a);
      return [t - 0.5, Math.max(-0.1, up * r * 0.86), Math.sin(a) * r, up, t];
    };
    const crust = new THREE.Color(0xd07a1c), gold = new THREE.Color(0xf6b344), pale = new THREE.Color(0xffe7b0), c = new THREE.Color();
    const put = (p) => {
      pos.push(p[0], p[1], p[2]);
      c.copy(gold).lerp(crust, Math.max(0, p[3]) * 0.75 + (Math.abs(p[4] - 0.5) > 0.42 ? 0.3 : 0));
      const s = (p[4] * 11 + p[2] * 9) % 3; if (p[3] > 0.55 && p[4] > 0.15 && p[4] < 0.85 && s < 0.9) c.lerp(pale, 0.75);
      col.push(c.r, c.g, c.b);
    };
    for (let i = 0; i < R; i++) for (let k = 0; k < S; k++) { const a = at(i, k), b = at(i + 1, k), d = at(i + 1, k + 1), e = at(i, k + 1); [a, d, b, a, e, d].forEach(put); }
    LOAF = new THREE.BufferGeometry();
    LOAF.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); LOAF.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    LOAF.computeVertexNormals();
  }
  const g = LOAF.clone();
  if (tone !== 1) { const a = g.attributes.color.array; for (let i = 0; i < a.length; i++) a[i] *= tone; }
  return g.scale(len, len, len).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, ry, rz)).setPosition(x, y, z));
}

// ---- pictures of food, drawn for the panels ----
const disc = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
export function drawSandwich(c, x, y, w, a = -0.22) {
  c.save(); c.translate(x, y); c.rotate(a); c.lineCap = 'round';
  const h = w * 0.17;
  const bread = (dy, up) => { const g = c.createLinearGradient(0, dy - h, 0, dy + h); g.addColorStop(0, up ? '#c9782a' : '#e9b661'); g.addColorStop(1, up ? '#f0bd63' : '#b96a22'); c.fillStyle = g; c.beginPath(); c.ellipse(0, dy, w / 2, h, 0, 0, 7); c.fill(); };
  c.fillStyle = '#0003'; c.beginPath(); c.ellipse(4, h * 1.9, w * 0.48, h * 0.6, 0, 0, 7); c.fill();
  bread(h * 0.75, false);
  for (let i = 0; i < 17; i++) { const u = -0.45 + i * 0.056; disc(c, u * w, h * 0.22 + (i % 2) * 3, h * 0.42, i % 2 ? '#7cc23f' : '#4f9c2e'); }
  for (let i = 0; i < 9; i++) { const u = -0.4 + i * 0.1; c.fillStyle = i % 2 ? '#f3b9a8' : '#c9573f'; c.beginPath(); c.ellipse(u * w, h * 0.02, w * 0.075, h * 0.24, 0, 0, 7); c.fill(); }
  c.lineWidth = w * 0.012; for (let i = 0; i < 26; i++) { const u = -0.43 + i * 0.034; c.strokeStyle = i % 3 ? '#ff9130' : '#fff6e2'; c.beginPath(); c.moveTo(u * w, h * 0.05); c.lineTo((u + 0.03) * w, -h * (0.15 + (i % 4) * 0.06)); c.stroke(); }
  bread(-h * 0.72, true);
  c.strokeStyle = '#fbe2ac'; c.lineWidth = h * 0.2; for (const u of [-0.24, 0, 0.24]) { c.beginPath(); c.moveTo((u - 0.05) * w, -h * 0.72); c.lineTo((u + 0.05) * w, -h * 1.3); c.stroke(); }
  c.restore();
}
// kind: soup, rice, grill, pancake, rolls, drink, sweet
function drawDish(c, x, y, r, kind) {
  const R = rng(kind.length * 31 + Math.round(x)), dot = (n, colors, s, spread = 0.62) => { for (let i = 0; i < n; i++) { const a = R() * 6.3, d = Math.sqrt(R()) * r * spread; disc(c, x + Math.cos(a) * d, y + Math.sin(a) * d, r * s * (0.7 + R() * 0.6), colors[i % colors.length]); } };
  disc(c, x + r * 0.06, y + r * 0.09, r * 1.02, '#0004');
  if (kind === 'drink' || kind === 'sweet') {
    const w = r * 0.62, top = y - r * 0.72, bot = y + r * 0.9;
    disc(c, x, y, r, '#fff3d6');
    const g = c.createLinearGradient(0, top, 0, bot); if (kind === 'drink') { g.addColorStop(0, '#f4f0a8'); g.addColorStop(1, '#b8c94a'); } else { g.addColorStop(0, '#fffaf0'); g.addColorStop(0.35, '#7fc65a'); g.addColorStop(0.65, '#a8402c'); g.addColorStop(1, '#f2c14a'); }
    c.fillStyle = g; c.beginPath(); c.moveTo(x - w, top + r * 0.2); c.lineTo(x + w, top + r * 0.2); c.lineTo(x + w * 0.72, bot); c.lineTo(x - w * 0.72, bot); c.fill();
    c.fillStyle = '#ffffff99'; for (let i = 0; i < 5; i++) { c.save(); c.translate(x - w * 0.5 + i * w * 0.25, top + r * (0.36 + (i % 2) * 0.14)); c.rotate(i); c.fillRect(-r * 0.09, -r * 0.09, r * 0.18, r * 0.18); c.restore(); }
    c.strokeStyle = '#e23b2e'; c.lineWidth = r * 0.08; c.beginPath(); c.moveTo(x + r * 0.1, top + r * 0.4); c.lineTo(x + r * 0.34, top - r * 0.2); c.stroke();
    return;
  }
  disc(c, x, y, r, '#f7f4ea'); c.strokeStyle = '#2f62a8'; c.lineWidth = r * 0.05; c.beginPath(); c.arc(x, y, r * 0.93, 0, 7); c.stroke();
  if (kind === 'soup') { disc(c, x, y, r * 0.8, '#b9691f'); disc(c, x, y, r * 0.74, '#cf8330'); c.strokeStyle = '#fff4d8'; c.lineWidth = r * 0.055; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(x - r * 0.1 + (R() - 0.5) * r * 0.5, y + r * 0.12 + (R() - 0.5) * r * 0.5, r * (0.18 + R() * 0.25), R() * 6, R() * 6 + 3); c.stroke(); } for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? '#8a3a28' : '#a85a42'; c.beginPath(); c.ellipse(x + r * (0.1 + i * 0.09), y - r * (0.34 - i * 0.09), r * 0.24, r * 0.12, 0.5 + i * 0.3, 0, 7); c.fill(); } dot(22, ['#58a636', '#3f8a2a', '#7cc551'], 0.05, 0.6); dot(6, ['#e23322'], 0.05, 0.55); }
  if (kind === 'rice') { disc(c, x - r * 0.18, y + r * 0.05, r * 0.5, '#fffdf4'); dot(20, ['#fffef8', '#f0ead8'], 0.05, 0.5); c.fillStyle = '#8c3f1c'; c.beginPath(); c.ellipse(x + r * 0.22, y - r * 0.18, r * 0.46, r * 0.26, 0.4, 0, 7); c.fill(); c.strokeStyle = '#5a2410'; c.lineWidth = r * 0.05; for (let i = -2; i < 3; i++) { c.beginPath(); c.moveTo(x + r * (0.22 + i * 0.14), y - r * 0.4); c.lineTo(x + r * (0.3 + i * 0.14), y + r * 0.02); c.stroke(); } disc(c, x - r * 0.3, y - r * 0.4, r * 0.24, '#fffdf6'); disc(c, x - r * 0.3, y - r * 0.4, r * 0.11, '#ffb21e'); for (let i = 0; i < 4; i++) disc(c, x + r * (0.05 + i * 0.16), y + r * 0.55 - i * r * 0.05, r * 0.13, i % 2 ? '#8ccf5a' : '#e8402c'); }
  if (kind === 'grill') { c.strokeStyle = '#fff8e6'; c.lineWidth = r * 0.06; for (let i = 0; i < 12; i++) { c.beginPath(); c.arc(x - r * 0.3, y + r * 0.15, r * (0.08 + i * 0.03), i, i + 3.4); c.stroke(); } for (let i = 0; i < 6; i++) { disc(c, x + r * (0.02 + (i % 3) * 0.24), y - r * (0.32 - Math.floor(i / 3) * 0.3), r * 0.16, i % 2 ? '#7c3315' : '#9c4a1e'); } dot(16, ['#4f9c2e', '#7cc23f'], 0.08, 0.35); for (let i = 0; i < 6; i++) disc(c, x + r * (0.3 + (i % 3) * 0.1), y + r * (0.36 + Math.floor(i / 3) * 0.12), r * 0.07, i % 2 ? '#ff9130' : '#fff2dc'); }
  if (kind === 'pancake') { const g = c.createLinearGradient(x, y - r * 0.5, x, y + r * 0.4); g.addColorStop(0, '#ffd34a'); g.addColorStop(1, '#d98a16'); c.fillStyle = g; c.beginPath(); c.arc(x, y + r * 0.22, r * 0.74, Math.PI, 0); c.fill(); for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#f07a4a' : '#fff4dc'; c.beginPath(); c.ellipse(x - r * 0.55 + i * r * 0.22, y + r * 0.24, r * 0.1, r * 0.07, 0, 0, 7); c.fill(); } for (let i = 0; i < 9; i++) disc(c, x - r * 0.6 + i * r * 0.15, y + r * 0.48, r * 0.13, i % 2 ? '#7cc23f' : '#4f9c2e'); }
  if (kind === 'rolls') { for (let i = 0; i < 4; i++) { const yy = y - r * 0.44 + i * r * 0.28; c.fillStyle = '#fbf6ea'; c.beginPath(); c.roundRect(x - r * 0.62, yy, r * 1.05, r * 0.24, r * 0.12); c.fill(); for (let k = 0; k < 5; k++) { c.fillStyle = ['#ff8f6a', '#6db544', '#ffb089', '#8ccf5a', '#ff8f6a'][k]; c.beginPath(); c.ellipse(x - r * 0.46 + k * r * 0.19, yy + r * 0.12, r * 0.085, r * 0.065, 0, 0, 7); c.fill(); } } disc(c, x + r * 0.62, y + r * 0.42, r * 0.22, '#f7f4ea'); disc(c, x + r * 0.62, y + r * 0.42, r * 0.17, '#8a3f16'); }
}

// ---- one sheet for every sign and panel, so they all draw in one go ----
export const STALLS = [
  { name: 'PHỞ BÒ', sub: 'NƯỚC DÙNG NINH 12 GIỜ', dishes: ['soup', 'soup', 'drink'], bg: '#8f1d16' }, { name: 'CƠM TẤM', sub: 'SƯỜN NƯỚNG · BÌ · CHẢ', dishes: ['rice', 'grill', 'rice'], bg: '#a33216' },
  { name: 'BÚN CHẢ', sub: 'NƯỚNG THAN HOA', dishes: ['grill', 'rolls', 'grill'], bg: '#174a7e' }, { name: 'HỦ TIẾU', sub: 'KHÔ · NƯỚC', dishes: ['soup', 'drink', 'soup'], bg: '#12586c' },
  { name: 'BÁNH XÈO', sub: 'GIÒN RỤM · TÔM THỊT', dishes: ['pancake', 'rolls', 'pancake'], bg: '#a8620c' }, { name: 'GỎI CUỐN', sub: 'CUỐN TƯƠI MỖI NGÀY', dishes: ['rolls', 'pancake', 'rolls'], bg: '#7c4a12' },
  { name: 'NƯỚC MÍA', sub: 'MÁT LẠNH · TẮC', dishes: ['drink', 'drink', 'sweet'], bg: '#1d6a3a' }, { name: 'CHÈ BA MÀU', sub: 'ĐẬU · THẠCH · NƯỚC CỐT DỪA', dishes: ['sweet', 'drink', 'sweet'], bg: '#5c2a6a' },
];
const S = 2048, FONT = (w, px) => `${w} ${px}px "Avenir Next", "Segoe UI", system-ui, sans-serif`;
const RECT = {};   // name -> [x, y, w, h] on the sheet
STALLS.forEach((_, i) => { RECT['sign' + i] = [(i % 2) * 1024, Math.floor(i / 2) * 150, 1024, 150]; RECT['front' + i] = [(i % 2) * 1024, 600 + Math.floor(i / 2) * 235, 1024, 235]; });
RECT.band0 = [0, 1540, 1024, 148]; RECT.band1 = [1024, 1540, 1024, 148];
RECT.panel0 = [0, 1688, 512, 188]; RECT.panel1 = [512, 1688, 512, 188]; RECT.side0 = [1024, 1688, 216, 188]; RECT.side1 = [1240, 1688, 216, 188]; RECT.badge = [1460, 1690, 184, 184];
let BOARDS = null;
function sheet() {
  if (BOARDS) return BOARDS;
  const fit = (c, text, w, weight, px) => { do { c.font = FONT(weight, px); px -= 3; } while (c.measureText(text).width > w && px > 12); };
  const map = canvasTexture(S, S, (c) => {
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const at = (k, f) => { const [x, y, w, h] = RECT[k]; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); f(w, h); c.restore(); };
    // cement-tile band (gạch bông): small quatrefoils, the pattern of old Saigon floors
    const tiles = (w, y, s, a, b) => { for (let x = 0; x < w; x += s) { c.fillStyle = a; c.fillRect(x, y, s, s); c.fillStyle = b; for (const [u, v] of [[0.5, 0.2], [0.8, 0.5], [0.5, 0.8], [0.2, 0.5]]) { c.beginPath(); c.arc(x + u * s, y + v * s, s * 0.19, 0, 7); c.fill(); } disc(c, x + s / 2, y + s / 2, s * 0.1, a); c.strokeStyle = '#0002'; c.lineWidth = 1; c.strokeRect(x, y, s, s); } };
    STALLS.forEach((s, i) => {
      at('sign' + i, (w, h) => {
        c.fillStyle = s.bg; c.fillRect(0, 0, w, h); c.strokeStyle = '#f7d68a'; c.lineWidth = 5; c.strokeRect(9, 9, w - 18, h - 18); c.lineWidth = 2; c.strokeRect(18, 18, w - 36, h - 36);
        for (const x of [95, w - 95]) drawDish(c, x, h / 2, 52, s.dishes[x < 200 ? 0 : 1]);
        c.fillStyle = '#fff3d2'; fit(c, s.name, w - 370, 800, 92); c.fillText(s.name, w / 2, h * 0.43);
        c.fillStyle = '#f7d68a'; fit(c, s.sub, w - 380, 600, 27); c.fillText(s.sub, w / 2, h * 0.79);
      });
      at('front' + i, (w, h) => {
        const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#fff6df'); g.addColorStop(1, '#f6e2b4'); c.fillStyle = g; c.fillRect(0, 0, w, h);
        c.fillStyle = s.bg + '22'; for (let k = 0; k < 24; k++) { c.beginPath(); c.moveTo(w / 2, h * 1.1); c.arc(w / 2, h * 1.1, w, k * 0.2618, k * 0.2618 + 0.13); c.fill(); }
        s.dishes.forEach((d, k) => drawDish(c, w * (0.16 + k * 0.34), h * 0.47, 70, d));
        c.fillStyle = s.bg; for (const k of [0, 1]) { fit(c, ['NÓNG HỔI', 'NGON LÀNH'][k], 170, 800, 34); c.fillText(['NÓNG', 'NGON'][k], w * (0.33 + k * 0.34), h * 0.36); c.fillText(['HỔI', 'LÀNH'][k], w * (0.33 + k * 0.34), h * 0.56); }
        tiles(w, h - 40, 40, s.bg, '#f7d68a'); c.fillStyle = s.bg; c.fillRect(0, 0, w, 10);
      });
    });
    [['#b3201a', '#ffd23c', 'BÁNH MÌ SÀI GÒN'], ['#f4b51f', '#8f1d16', 'BÁNH MÌ THỊT NƯỚNG']].forEach(([bg, ink, name], i) => {
      at('band' + i, (w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = ink; c.fillRect(0, 0, w, 8); c.fillRect(0, h - 8, w, 8); drawSandwich(c, 98, h * 0.53, 150); drawSandwich(c, w - 98, h * 0.53, 150, 0.22); fit(c, name, w - 380, 900, 92); c.fillStyle = ink; c.fillText(name, w / 2, h * 0.54); });
      at('panel' + i, (w, h) => {
        const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, i ? '#f8c53a' : '#c62a1e'); g.addColorStop(1, i ? '#ee8f1c' : '#8f1712'); c.fillStyle = g; c.fillRect(0, 0, w, h);
        c.fillStyle = '#ffffff1c'; for (let k = 0; k < 9; k++) disc(c, w * 0.72 + Math.cos(k) * 150, h / 2 + Math.sin(k * 2.1) * 90, 30 + k * 5, '#ffffff12');
        drawSandwich(c, w * 0.29, h * 0.56, 245);
        c.textAlign = 'left'; c.fillStyle = i ? '#7c1a10' : '#ffe9b0'; c.font = FONT(800, 22); c.fillText('NÓNG GIÒN', w * 0.57, 27);
        c.font = FONT(600, 18); [['Thịt nguội', '25K'], ['Heo quay', '30K'], ['Chả cá', '25K'], ['Ốp la', '20K'], ['Đặc biệt', '35K']].forEach(([a, b], k) => { c.textAlign = 'left'; c.fillText(a, w * 0.57, 57 + k * 26); c.textAlign = 'right'; c.fillText(b, w - 20, 57 + k * 26); });
        c.textAlign = 'center';
      });
      at('side' + i, (w, h) => { c.fillStyle = i ? '#ee9d1f' : '#a81e17'; c.fillRect(0, 0, w, h); disc(c, w / 2, h * 0.44, 66, '#ffffff22'); drawSandwich(c, w / 2, h * 0.46, 165); c.fillStyle = i ? '#7c1a10' : '#ffe08a'; c.font = FONT(900, 30); c.fillText('BÁNH MÌ', w / 2, h * 0.86); });
    });
    at('badge', (w, h) => { disc(c, w / 2, h / 2, w / 2, '#fff3d2'); c.strokeStyle = '#b3201a'; c.lineWidth = 7; c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 8, 0, 7); c.stroke(); drawSandwich(c, w / 2, h * 0.53, 132); });
  }, { repeat: false });
  BOARDS = glowAtNight(new THREE.MeshStandardMaterial({ map, emissiveMap: map, roughness: 0.5 }), 0xffe2b8, 0.62);
  return BOARDS;
}
export const boardMaterial = () => sheet();
// a printed board, w x h metres, its middle at (x, y, z), facing +z turned by ry (and leaned back by rx); a disc when round
export function board(name, w, h, x, y, z, ry = 0, rx = 0, round = false) {
  const g = (round ? new THREE.CircleGeometry(w / 2, 28) : new THREE.PlaneGeometry(w, h)).toNonIndexed(), [rx0, ry0, rw, rh] = RECT[name], uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (rx0 + 1 + uv.getX(i) * (rw - 2)) / S, 1 - (ry0 + 1 + (1 - uv.getY(i)) * (rh - 2)) / S);
  return g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')).setPosition(x, y, z));
}

// a woven bamboo lampshade on a cord, its bulb apart (bulbs glow after dark)
export function bambooLamp(x, y, z, top) {
  const parts = [rod(v3(x, top, z), v3(x, y + 0.1, z), 0.006, 0.006, 0x2b2622, 4)];
  for (let i = 0; i < 4; i++) parts.push(cyl(0.05 + i * 0.045, 0.05 + (i + 1) * 0.045, 0.045, i % 2 ? 0xc08a48 : 0xd9a861, x, y + 0.09 - i * 0.043, z, 16));
  parts.push(paint(new THREE.TorusGeometry(0.23, 0.011, 5, 20).rotateX(Math.PI / 2).translate(x, y - 0.062, z), 0x8f5f2a));
  return parts;
}

// ---- the bánh mì cart. Local +z is the customers' side. Returns merged parts: solid, glass, boards, glow ----
export function banhMiCart(style) {
  const R = rng(91 + style), p = [], glass = [], boards = [], glow = [];
  const wood = style === 1, FRAME = wood ? 0x7a4a26 : 0xc3c9cd, STEEL = 0xd2d7da, W = 0.9, D = 0.38, T = wood ? 0.05 : 0.036;
  // cabinet, corner posts, rails
  p.push(box(W * 2, 0.7, D * 2, wood ? 0x8a5a30 : 0xaeb5ba, 0, 0.57, 0));
  for (const x of [-W, W]) for (const z of [-D, D]) p.push(box(T, 1.78, T, FRAME, x, 1.08, z));
  for (const y of [0.22, 0.92, 1.64, 1.94]) { for (const z of [-D, D]) p.push(box(W * 2 + T, T * 0.8, T, FRAME, 0, y, z)); for (const x of [-W, W]) p.push(box(T, T * 0.8, D * 2, FRAME, x, y, 0)); }
  boards.push(board('panel' + style, W * 2 - 0.05, 0.64, 0, 0.57, D + 0.021), board('side' + style, D * 2 - 0.05, 0.64, W + 0.021, 0.57, 0, Math.PI / 2), board('side' + style, D * 2 - 0.05, 0.64, -W - 0.021, 0.57, 0, -Math.PI / 2));
  // two cupboard doors for the vendor
  for (const s of [-1, 1]) p.push(box(0.82, 0.6, 0.02, wood ? 0x9a6838 : 0xc9cfd3, s * 0.43, 0.57, -D - 0.012), box(0.02, 0.16, 0.03, 0x55595d, s * 0.07, 0.6, -D - 0.03));
  // counter, glass box (front and ends; the back is open to the vendor), glass shelf
  p.push(box(W * 2 + 0.06, 0.035, D * 2 + 0.08, STEEL, 0, 0.945, 0));
  glass.push(box(W * 2 - T, 0.66, 0.008, 0xffffff, 0, 1.3, D - 0.004), box(0.008, 0.66, D * 2 - T, 0xffffff, -W + 0.004, 1.3, 0), box(0.008, 0.66, D * 2 - T, 0xffffff, W - 0.004, 1.3, 0));
  p.push(box(W * 2 - T, 0.014, 0.5, 0xdfe9ea, 0, 1.3, 0.1), box(W * 2 - T, 0.02, 0.014, FRAME, 0, 1.3, -0.15));
  // sign band on four sides, a little gabled roof of folded sheet with a painted valance
  boards.push(board('band' + style, W * 2, 0.27, 0, 1.79, D + 0.024), board('band' + style, W * 2, 0.27, 0, 1.79, -D - 0.024, Math.PI));
  for (const s of [-1, 1]) p.push(box(0.02, 0.27, D * 2, style ? 0xf4b51f : 0xb3201a, s * (W + 0.012), 1.79, 0));
  const pitch = 0.34, half = 0.6;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 11; i++) p.push(box(0.196, 0.022 + (i % 2) * 0.012, half / Math.cos(pitch), wood ? (i % 2 ? 0xb3372a : 0xc4483a) : (i % 2 ? 0xd9dee1 : 0xc6ccd0), -0.98 + i * 0.196, 2.12, s * half / 2, 0, s * pitch));
    p.push(box(2.18, 0.035, 0.03, FRAME, 0, 2.02, s * half));
  }
  p.push(cyl(0.028, 0.028, 2.18, FRAME, 0, 2.245, 0, 8, 0, Math.PI / 2));
  for (const x of [-1.06, 1.06]) { const tri = new THREE.Shape([new THREE.Vector2(-0.52, 0), new THREE.Vector2(0.52, 0), new THREE.Vector2(0, 0.2)]); p.push(paint(new THREE.ExtrudeGeometry(tri, { depth: 0.02, bevelEnabled: false }).rotateY(Math.PI / 2).translate(x - 0.01, 2.02, 0), style ? 0xf4b51f : 0xb3201a)); }
  // the loaves: heaped on the shelf, some in a basket below
  for (let k = 0; k < 30; k++) { const row = k < 14 ? 0 : k < 24 ? 1 : 2, n = [14, 10, 6][row], i = k - [0, 14, 24][row]; p.push(loaf(-0.76 + ((i + 0.5) / n) * 1.52 * (1 - row * 0.1) + row * 0.076, 1.342 + row * 0.066, 0.1 + R.range(-0.03, 0.03), { len: R.range(0.31, 0.35), ry: Math.PI / 2 + R.range(-0.16, 0.16), rz: 0, tone: R.range(0.9, 1.06) })); }
  // steel trays of fillings on the counter: pâté, chả lụa, roast pork, pickles, cucumber, herbs
  const tray = (x, w, c) => { p.push(box(w, 0.07, 0.36, STEEL, x, 0.995, 0.12), box(w - 0.025, 0.012, 0.335, c, x, 1.028, 0.12)); };
  const xs = [-0.73, -0.44, -0.15, 0.14, 0.43, 0.72];
  tray(xs[0], 0.27, 0xb98258); p.push(soft(0.2, 0.05, 0.25, 0.02, 0xc98f63, xs[0], 1.05, 0.12), box(0.012, 0.01, 0.2, 0xd5d9dc, xs[0] + 0.03, 1.08, 0.16, 0.3));
  tray(xs[1], 0.27, 0xf3ddd0); for (let i = 0; i < 12; i++) p.push(cyl(0.055, 0.055, 0.014, i % 2 ? 0xf7d9cc : 0xefc4b4, xs[1] - 0.06 + (i % 2) * 0.12, 1.045 + (i % 3) * 0.004, -0.01 + Math.floor(i / 2) * 0.05, 12, 0.35));
  tray(xs[2], 0.27, 0x6e2c14); for (let i = 0; i < 12; i++) p.push(box(0.1, 0.022, 0.035, i % 3 ? 0x9a4520 : 0xe0a070, xs[2] - 0.055 + (i % 2) * 0.11, 1.046, -0.01 + Math.floor(i / 2) * 0.05, R.range(-0.2, 0.2)));
  tray(xs[3], 0.27, 0xf0e8d6); for (let i = 0; i < 34; i++) { const x = xs[3] + R.range(-0.1, 0.1), z = 0.12 + R.range(-0.13, 0.13), a = R() * 3; p.push(rod(v3(x - Math.cos(a) * 0.04, 1.04 + R() * 0.025, z - Math.sin(a) * 0.04), v3(x + Math.cos(a) * 0.04, 1.045 + R() * 0.025, z + Math.sin(a) * 0.04), 0.005, 0.005, i % 3 ? 0xff8a24 : 0xfff6e4, 4)); }
  tray(xs[4], 0.27, 0xd5e8b4); for (let i = 0; i < 14; i++) p.push(cyl(0.034, 0.034, 0.008, i % 2 ? 0xc9e59c : 0x9ccf62, xs[4] - 0.07 + (i % 3) * 0.07, 1.04 + (i % 2) * 0.006, 0.0 + Math.floor(i / 3) * 0.055, 10, 0.3));
  tray(xs[5], 0.27, 0x2f6e20); for (let i = 0; i < 26; i++) p.push(ball(0.026, i % 3 ? 0x4d9c2c : 0x79c144, xs[5] + R.range(-0.1, 0.1), 1.045 + R() * 0.02, 0.12 + R.range(-0.13, 0.13), 0, 1.3, 0.45, 1));
  for (let i = 0; i < 7; i++) p.push(rod(v3(xs[5] - 0.06 + i * 0.02, 1.05, 0.0), v3(xs[5] - 0.05 + i * 0.02, 1.062, 0.05), 0.007, 0.002, 0xe02c1c, 4));
  // the fold-out shelf with the board, sauces and paper bags
  p.push(box(0.5, 0.022, 0.66, STEEL, W + 0.29, 0.94, 0), rod(v3(W + 0.02, 0.62, 0.26), v3(W + 0.46, 0.93, 0.26), 0.01, 0.01, 0x8d9498, 5), rod(v3(W + 0.02, 0.62, -0.26), v3(W + 0.46, 0.93, -0.26), 0.01, 0.01, 0x8d9498, 5));
  p.push(box(0.26, 0.026, 0.36, 0xc99a62, W + 0.19, 0.965, -0.08), loaf(W + 0.19, 1.005, -0.06, { len: 0.3, ry: 1.45 }), box(0.025, 0.012, 0.24, 0xd8dcdf, W + 0.29, 0.985, -0.1, 0.2), box(0.03, 0.022, 0.1, 0x2b2622, W + 0.26, 0.988, -0.25, 0.2));
  [[0x4a1c0c, 0xd8322a], [0xd8322a, 0x2e8a3a], [0xe6a51e, 0xd8322a], [0xf4efe2, 0x2f62a8]].forEach(([c, cap], i) => p.push(cyl(0.03, 0.034, 0.17, c, W + 0.13 + i * 0.09, 1.04, 0.24, 10), cyl(0.012, 0.02, 0.06, cap, W + 0.13 + i * 0.09, 1.15, 0.24, 8)));
  for (let i = 0; i < 4; i++) p.push(box(0.17, 0.27, 0.01, i % 2 ? 0xe9d3a4 : 0xf6ecd6, W + 0.42, 1.09, -0.2 + i * 0.016, 0, 0.05 * i));
  // wheels: four rubber castors, or two spoked cart wheels and a leg on the wooden one
  if (wood) {
    for (const z of [-D - 0.07, D + 0.07]) {
      p.push(paint(new THREE.TorusGeometry(0.29, 0.03, 8, 28).translate(-0.42, 0.32, z), 0x1b1b1c), paint(new THREE.TorusGeometry(0.262, 0.01, 5, 28).translate(-0.42, 0.32, z), 0xc9ced1), cyl(0.035, 0.035, 0.06, 0x8a8f94, -0.42, 0.32, z, 10, Math.PI / 2));
      for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.2832; p.push(rod(v3(-0.42, 0.32, z), v3(-0.42 + Math.cos(a) * 0.262, 0.32 + Math.sin(a) * 0.262, z), 0.004, 0.004, 0xc9ced1, 3)); }
      p.push(box(0.05, 0.24, 0.05, FRAME, 0.8, 0.12, z * 0.8));
    }
    p.push(rod(v3(-W, 0.88, 0.26), v3(-W - 0.5, 0.98, 0.26), 0.018, 0.018, FRAME, 6), rod(v3(-W, 0.88, -0.26), v3(-W - 0.5, 0.98, -0.26), 0.018, 0.018, FRAME, 6), rod(v3(-W - 0.5, 0.98, 0.3), v3(-W - 0.5, 0.98, -0.3), 0.022, 0.022, 0x3a2a1c, 7));
  } else for (const x of [-W + 0.1, W - 0.1]) for (const z of [-D + 0.08, D - 0.08]) p.push(cyl(0.085, 0.085, 0.05, 0x1f2022, x, 0.085, z, 16, Math.PI / 2), cyl(0.035, 0.035, 0.056, 0xb4babe, x, 0.085, z, 10, Math.PI / 2), box(0.06, 0.09, 0.07, 0x8d9498, x, 0.18, z));
  // the lamp: a tube under the sign band, and small bulbs along the eave
  glow.push(cyl(0.014, 0.014, 1.5, 0xffffff, 0, 1.615, D - 0.06, 8, 0, Math.PI / 2));
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) glow.push(ball(0.026, 0xffffff, -1 + i * 0.25, 1.975, s * (half + 0.01), 1));
  return { solid: merge(p), glass: merge(glass), boards: merge(boards), glow: merge(glow) };
}

// triangular pennant for the strings over the plaza, its top edge at (x, y, z)
export function pennant(color, x, y, z, ry, w = 0.34, h = 0.44) {
  const tri = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(0, -h), new THREE.Vector2(w / 2, 0)]);
  return paint(new THREE.ExtrudeGeometry(tri, { depth: 0.01, bevelEnabled: false }).rotateY(ry).translate(x, y, z), color);
}
export const bulbMaterial = (power = 2.6) => glowAtNight(new THREE.MeshStandardMaterial({ color: 0xfff4dc, roughness: 0.35 }), 0xffc070, power);
