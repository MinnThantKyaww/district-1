// The speed dial on the bike: a dark glass disc with twelve arc segments that light up white with speed, drawn on a canvas.
// Rebuilt from the published site on 2026-12-24 after the original file was lost.


// km/h at the end of the dial
const TOP = 120;
const START = 140 * Math.PI / 180;
const SWEEP = 260 * Math.PI / 180;
const SEGMENTS = 12;
const GAP = 0.035;
export function speedometer() {
  let e = document.getElementById('speedo'), t = e.querySelector('canvas'), n = t.getContext('2d'), r = document.getElementById('kmh'), i = false, a = 0, o = -1, s = 0, c = '', l = () => Math.round(e.clientWidth * Math.min(2, devicePixelRatio || 1));
  function u(e) {
    let r = l();
    if (!r) return;
    if (r !== s) { s = t.width = t.height = r; }
    let i = r / 2, a = r * 0.055, o = i * 0.86, c = START + SWEEP * Math.min(1, e / TOP);
    n.clearRect(0, 0, r, r);
    n.fillStyle = 'rgba(16,22,38,.78)';
    n.beginPath();
    n.arc(i, i, i * 0.99, 0, 7);
    n.fill();
    let u = Math.min(1, e / TOP);
    if (e > 0.5) {
      n.save();
      n.beginPath();
      n.arc(i, i, i * 0.99, 0, 7);
      n.clip();
      n.strokeStyle = `rgba(255,255,255,${0.1 + 0.12 * u})`;
      n.lineWidth = a * 1.4;
      n.shadowColor = '#fff';
      n.shadowBlur = r * (0.09 + 0.09 * u);
      n.beginPath();
      n.arc(i, i, o, START, c);
      n.stroke();
      n.stroke();
      let e = i + Math.cos(c) * o, t = i + Math.sin(c) * o, s = n.createRadialGradient(e, t, 0, e, t, r * 0.2);
      s.addColorStop(0, 'rgba(255,255,255,.75)');
      s.addColorStop(0.3, 'rgba(255,255,255,.22)');
      s.addColorStop(1, 'rgba(255,255,255,0)');
      n.fillStyle = s;
      n.fillRect(0, 0, r, r);
      n.restore();
    }
    n.lineWidth = a;
    n.lineCap = 'butt';
    for (let e = 0; e < SEGMENTS; e++) {
      let t = START + SWEEP * e / SEGMENTS + GAP / 2, a = START + SWEEP * (e + 1) / SEGMENTS - GAP / 2, s = Math.min(a, Math.max(t, c));
      n.strokeStyle = 'rgba(255,255,255,.17)';
      n.beginPath();
      n.arc(i, i, o, s, a);
      n.stroke();
      if (s > t) {
        n.save();
        n.strokeStyle = '#fff';
        n.shadowColor = 'rgba(255,255,255,.9)';
        n.shadowBlur = r * 0.035;
        n.beginPath();
        n.arc(i, i, o, t, s);
        n.stroke();
        n.restore();
      }
    }
  }
  return {
    get on() {
      return i;
    },
    update(e, t) {
      if (e !== null !== i && (i = e !== null, document.body.dataset.speedo = i ? '1' : '0', o = -1, c = '', a = 0), !i) return;
      a += (e - a) * Math.min(1, t * 9);
      if (Math.abs(a - o) > 0.2 || l() !== s) { u(a); o = a; }
      let n = String(Math.round(e));
      if (n !== c) { r.textContent = c = n; }
    }
  };
}
