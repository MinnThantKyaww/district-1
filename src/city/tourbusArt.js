// The paint on the red sightseeing bus, after photos of the real one (KKday side view; vietbalotour.com): a bronze drum over the tail with
// Bến Thành market in front of it, a lotus, city towers round the front wheel, yellow and pink ribbons on the nose. No phone number or web address.
import { canvasTexture, rng } from './kit.js';

export const ART = { z0: -6, z1: 6, y0: 0.3, y1: 4.1, w: 3584, h: 1134 };
export function livery(frontLeft) {
  const random = rng(31);
  return canvasTexture(ART.w, ART.h, (c, w, h) => {
    const X = (z) => ((frontLeft ? ART.z1 - z : z - ART.z0) / 12) * w;
    const Y = (y) => ((ART.y1 - y) / (ART.y1 - ART.y0)) * h;
    const M = w / 12; // pixels per metre
    const back = frontLeft ? 1 : -1; // which way on the picture is the rear

    c.fillStyle = '#e3241a';
    c.fillRect(0, 0, w, h);

    // bronze drum: rings of gold patterns round a many-pointed star
    const cx = X(-3.75), cy = Y(1.95);
    const glow = c.createRadialGradient(cx, cy, 0, cx, cy, 2.6 * M);
    glow.addColorStop(0, '#d9480c');
    glow.addColorStop(0.55, '#ee5a10');
    glow.addColorStop(1, '#e3241a');
    c.fillStyle = glow;
    c.fillRect(cx - 2.8 * M, 0, 5.6 * M, h);
    c.save();
    c.translate(cx, cy);
    c.scale(1.12, 1.12);
    c.strokeStyle = c.fillStyle = '#ffc23a';
    const circle = (r, width) => { c.lineWidth = width; c.beginPath(); c.arc(0, 0, r * M, 0, 7); c.stroke(); };
    c.beginPath();
    for (let i = 0; i <= 28; i++) {
      const a = (i / 28) * Math.PI * 2, r = (i % 2 ? 0.2 : 0.58) * M;
      c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    c.fill();
    for (const r of [0.64, 0.72, 0.98, 1.06, 1.46, 1.54, 1.86, 2.1]) circle(r, r > 1.4 ? 5 : 7);
    const ring = (r, count, draw) => {
      for (let i = 0; i < count; i++) {
        c.save();
        c.rotate((i / count) * Math.PI * 2);
        c.translate(0, -r * M);
        draw(i);
        c.restore();
      }
    };
    const dot = (size) => () => { c.beginPath(); c.arc(0, 0, size, 0, 7); c.fill(); };
    ring(0.85, 40, () => { c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 13, 0, 7); c.stroke(); dot(4)(); });
    ring(1.14, 90, dot(5));
    // flying birds with long beaks
    ring(1.3, 18, () => {
      c.beginPath();
      c.moveTo(-34, 4); c.lineTo(-6, -6); c.lineTo(-14, -26); c.lineTo(6, -6); c.lineTo(22, -8); c.lineTo(44, -2); c.lineTo(20, 2); c.lineTo(2, 12); c.lineTo(-10, 6);
      c.fill();
    });
    ring(1.66, 64, () => { c.beginPath(); c.moveTo(-14, 16); c.lineTo(0, -18); c.lineTo(14, 16); c.fill(); });
    ring(1.98, 34, (i) => { // dancers and boats
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(0, 22); c.lineTo(0, -8); c.moveTo(-18, i % 2 ? -20 : 6); c.lineTo(0, 0); c.lineTo(18, -18); c.moveTo(-12, 28); c.lineTo(0, 16); c.lineTo(12, 28);
      c.stroke();
      c.beginPath(); c.arc(0, -18, 8, 0, 7); c.fill();
    });
    ring(2.2, 120, () => c.fillRect(-4, -10, 8, 20));
    c.restore();

    // big lotus behind the middle
    const lx = X(0.55), ly = Y(0.48);
    for (const [turn, long, wide, colour] of [[-1.25, 1.2, 0.3, '#f0308c'], [1.25, 1.2, 0.3, '#f0308c'], [-0.78, 1.45, 0.34, '#f4467e'], [0.78, 1.45, 0.34, '#f4467e'], [-0.34, 1.6, 0.36, '#fb6a6a'], [0.34, 1.6, 0.36, '#fb6a6a'], [0, 1.72, 0.4, '#ff8f5a']]) {
      c.save();
      c.translate(lx, ly);
      c.rotate(turn);
      const g = c.createLinearGradient(0, 0, 0, -long * M);
      g.addColorStop(0, '#ffb020');
      g.addColorStop(1, colour);
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(-wide * M * 1.3, -long * M * 0.45, -wide * M * 0.5, -long * M * 0.85, 0, -long * M);
      c.bezierCurveTo(wide * M * 0.5, -long * M * 0.85, wide * M * 1.3, -long * M * 0.45, 0, 0);
      c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.35)';
      c.lineWidth = 4;
      c.stroke();
      c.restore();
    }

    // sweeping ribbons under the front
    for (const [lift, width, colour] of [[0.05, 150, '#ffd21e'], [-0.32, 60, '#ff4f8e'], [-0.5, 40, '#ffffff']]) {
      c.strokeStyle = colour;
      c.lineWidth = width;
      c.beginPath();
      c.moveTo(X(4.72), Y(1.7 + lift));
      c.bezierCurveTo(X(4.85), Y(1.15 + lift), X(5.05), Y(0.8 + lift), X(5.75), Y(0.42 + lift));
      c.stroke();
    }

    // a fan of city towers round the front wheel
    c.save();
    c.translate(X(3.65), Y(0.5));
    for (let i = 0; i < 26; i++) {
      const a = -1.42 + (i / 25) * 2.84, tall = (0.34 + random() * 0.42 + 0.22 * Math.cos(a)) * M, wide = (0.13 + random() * 0.07) * M;
      c.save();
      c.rotate(a);
      c.translate(0, -0.66 * M);
      c.fillStyle = ['#f7f5ef', '#a9bccd', '#dfe6ec', '#7f97ad', '#c9b9a2'][i % 5];
      c.fillRect(-wide / 2, -tall, wide, tall);
      if (i % 5 === 0) c.fillRect(-3, -tall - 40, 6, 40);
      if (i % 4 === 1) { c.beginPath(); c.moveTo(-wide / 2, -tall + 1); c.lineTo(0, -tall - wide * 0.7); c.lineTo(wide / 2, -tall + 1); c.fill(); }
      if (i % 7 === 3) { c.beginPath(); c.arc(0, -tall, wide / 2, Math.PI, 0); c.fill(); }
      c.fillStyle = ['#8ba0b4', '#5b7690', '#7d93a8', '#4e6880', '#9a8a74'][i % 5];
      for (let y = -tall + 8; y < -6; y += 13) c.fillRect(-wide / 2 + 5, y, wide - 10, 5);
      c.restore();
    }
    c.restore();

    // Bến Thành market with its clock tower, at the back
    const mx = X(-4.62);
    const block = (dz, y, wide, tall, fill) => { c.fillStyle = fill; c.fillRect(mx + dz * M * back - (wide * M) / 2, Y(y + tall), wide * M, tall * M); };
    const roofRed = '#c0432c', wall = '#f7f3ea', shade = '#9fb4cc';
    for (const d of [-0.78, 0.78]) { block(d, 0.42, 0.95, 0.72, wall); block(d, 1.12, 1.02, 0.2, roofRed); block(d, 1.1, 1.06, 0.04, '#7d2a1a'); }
    block(0, 0.4, 2.3, 0.75, wall);
    block(0, 1.15, 2.45, 0.1, roofRed);
    block(0, 1.25, 1.05, 0.9, wall); block(0.4, 1.25, 0.25, 0.9, '#d8dfe8');
    block(0, 2.15, 1.2, 0.08, shade);
    block(0, 2.23, 0.8, 0.28, wall);
    block(0, 2.51, 0.95, 0.07, roofRed);
    block(0, 2.58, 0.1, 0.22, wall);
    c.fillStyle = '#ffffff';
    c.strokeStyle = '#34495e';
    c.lineWidth = 8;
    c.beginPath(); c.arc(mx, Y(1.72), 0.24 * M, 0, 7); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(mx, Y(1.88)); c.lineTo(mx, Y(1.72)); c.lineTo(mx + 30, Y(1.65)); c.stroke();
    c.fillStyle = '#5a7ea6';
    for (const dz of [-0.85, -0.45, 0.45, 0.85]) {
      c.beginPath(); c.arc(mx + dz * M, Y(0.78), 0.12 * M, Math.PI, 0); c.fill();
      c.fillRect(mx + dz * M - 0.12 * M, Y(0.78), 0.24 * M, 0.34 * M);
    }
    c.beginPath(); c.arc(mx, Y(0.72), 0.24 * M, Math.PI, 0); c.fill();
    c.fillRect(mx - 0.24 * M, Y(0.72), 0.48 * M, 0.32 * M);

    // an official-tour stamp, as on the real bus's shoulder
    c.save(); c.translate(X(3.45), Y(2.78)); c.strokeStyle = c.fillStyle = '#ffffff'; c.lineWidth = 7; c.beginPath(); c.arc(0, 0, 56, 0, 7); c.stroke(); c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 46, 0, 7); c.stroke();
    c.textAlign = 'center'; c.font = '800 30px "Helvetica Neue", Arial, sans-serif'; c.fillText('CITY', 0, -4); c.fillText('TOUR', 0, 25); c.restore();
    // the nose and the tail end in plain paint, so the picture never smears across the front or the back
    for (const [z0, z1, inner, col] of [[5.52, 6, 5.42, '227,36,26'], [-6, -5.74, -5.66, '217,58,14']]) { const g = c.createLinearGradient(X(inner), 0, X(z0 > 0 ? z0 : z1), 0); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(1, `rgb(${col})`); c.fillStyle = g; c.fillRect(Math.min(X(z0 > 0 ? inner : z0), X(z0 > 0 ? z1 : inner)), 0, Math.abs(X(z0 > 0 ? z1 : z0) - X(inner)), h); }
    // lettering
    c.textBaseline = 'alphabetic';
    c.textAlign = 'center';
    const write = (text, z, y, size, fill, weight = 800) => {
      c.font = `${weight} ${size}px "Helvetica Neue", Arial, sans-serif`;
      c.lineJoin = 'round';
      c.lineWidth = size * 0.12;
      c.strokeStyle = '#b5160e';
      c.strokeText(text, X(z), Y(y));
      c.fillStyle = fill;
      c.fillText(text, X(z), Y(y));
    };
    write('HO CHI MINH', 1.35, 2.62, 150, '#ffffff');
    write('City SIGHTSEEING', -2.1, 2.64, 104, '#ffd51e');
    write('Hop on · Hop off city tour', 0.55, 2.43, 46, '#ffffff', 600);
    c.font = '800 138px Georgia, "Times New Roman", serif'; c.lineWidth = 16; c.strokeStyle = '#b5160e'; c.strokeText('HOP ON - HOP OFF', X(0.3), Y(0.86)); c.fillStyle = '#ffffff'; c.fillText('HOP ON - HOP OFF', X(0.3), Y(0.86));
    // the white slanted flash with the name, on the pillar between the driver's window and the first passenger window
    if (!frontLeft) return;   // the door stands there on the kerb side
    const p = [X(4.62), Y(1.28)], q = [X(4.12), Y(2.4)], turn = Math.atan2(q[1] - p[1], q[0] - p[0]), long = Math.hypot(q[0] - p[0], q[1] - p[1]);
    c.save(); c.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); c.rotate(frontLeft ? turn : turn + Math.PI);
    c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(-long / 2, -30, long, 60, 26); c.fill();
    c.fillStyle = '#e3241a'; c.font = '800 44px "Helvetica Neue", Arial, sans-serif'; c.textBaseline = 'middle'; c.fillText('HOPON-HOPOFF', 0, 3, long - 30); c.restore();
  }, { repeat: false });
}


// front and back lettering in one picture, four strips: name band, LED sign, rear name, number plate. `glow` draws only what gives light.
export const SIGNS = { band: [0, 0.34], led: [0.34, 0.56], rear: [0.56, 0.84], plate: [0.86, 1] };   // from the top
export function signs(glow) {
  return canvasTexture(1024, 640, (c, w, h) => {
    c.fillStyle = glow ? '#3a0906' : '#e3241a'; c.fillRect(0, 0, w, h);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const dim = (hex) => (glow ? { '#ffffff': '#5a5a5a', '#ffd51e': '#5a4a0a' }[hex] : hex), F = '"Helvetica Neue", Arial, sans-serif';
    c.font = `800 74px ${F}`; c.fillStyle = dim('#ffd51e'); c.fillText('CITY TOUR', w / 2, 62);
    c.font = `900 104px ${F}`; c.fillStyle = dim('#ffffff'); c.fillText('HO CHI MINH', w / 2, 154);
    c.fillStyle = glow ? '#000' : '#120404'; c.fillRect(0, h * 0.34, w, h * 0.22);
    c.font = `800 104px ${F}`; c.fillStyle = '#ff3a1c'; c.fillText('HOP ON - HOP OFF', w / 2, h * 0.455, w - 60);
    c.fillStyle = glow ? '#000' : '#120404'; for (let x = 0; x < w; x += 8) c.fillRect(x, h * 0.34, 1.6, h * 0.22); for (let y = h * 0.34; y < h * 0.56; y += 8) c.fillRect(0, y, w, 1.6);   // the dots of the LED board
    c.font = `900 96px ${F}`; c.fillStyle = dim('#ffffff'); c.fillText('HO CHI MINH', w / 2, h * 0.655); c.font = `800 62px ${F}`; c.fillStyle = dim('#ffd51e'); c.fillText('City SIGHTSEEING', w / 2, h * 0.775);
    c.fillStyle = glow ? '#000' : '#f2c21c'; c.fillRect(0, h * 0.86, w, h * 0.14); c.fillStyle = glow ? '#000' : '#15161a'; c.font = `800 78px ${F}`; c.fillText('CITY  TOUR', w / 2, h * 0.935);
  }, { repeat: false });
}
