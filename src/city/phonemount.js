// The bike phone mount for the delivery phone (delivery.js): four rubber-lined corner claws round the phone, and under it a
// ball joint with a lock ring, a short stem and a two-bolt clamp on the handlebar. Drawn after real claw mounts (the
// rubber-cornered handlebar holders and the black anodised aluminium holders Saigon delivery riders fit to the mirror
// stem): no brand marks. The lock ring carries a thin status light in the phone's phase colour (--lamp).
//
// mountMotion() makes the phone ride with the bike, on springs that overshoot a little like a real mount flexing: it banks
// with the lean, tips back when you pull away and forward when you brake, slides out in a turn, hums with road buzz that
// grows with speed, kicks on kerbs and on landing from a jump, and shakes briefly (a phone vibrating) when an order rings.
// It keeps still under the pointer so a button never moves away from a click, and calms down while the phone is open. For
// players whose system asks for reduced motion it keeps a gentle half of the tilt and sway, without the buzz or vibration.

const S = 64, O = 8, R = 42;   // a claw's box (px), how far it reaches outside the phone, the phone's corner radius
const C = O + R;               // the corner arc's centre in the top-left claw's box

// one corner claw: an aluminium arm hugging the corner just outside the phone, rubber lips over the frame at both ends of
// the arm, a rubber liner where it touches, and a screw. fx, fy mirror it to the other corners (the light stays top left).
function claw(name, fx, fy) {
  const X = (x) => +(fx ? S - x : x).toFixed(2), Y = (y) => +(fy ? S - y : y).toFixed(2);
  const sw = (s) => (fx !== fy ? 1 - s : s);
  const p = (x, y) => `${X(x)} ${Y(y)}`;
  const ro = R + 8.5, ri = R + 0.5, cap = (ro - ri) / 2, end = S - cap, rl = R + 0.3;
  const arm = `M${p(C - ro, end)}L${p(C - ro, C)}A${ro} ${ro} 0 0 ${sw(1)} ${p(C, C - ro)}L${p(end, C - ro)}`
    + `A${cap} ${cap} 0 0 ${sw(1)} ${p(end, C - ri)}L${p(C, C - ri)}A${ri} ${ri} 0 0 ${sw(0)} ${p(C - ri, C)}`
    + `L${p(C - ri, end)}A${cap} ${cap} 0 0 ${sw(1)} ${p(C - ro, end)}Z`;
  const edge = `M${p(C - ro + 0.7, end - 4)}L${p(C - ro + 0.7, C)}A${ro - 0.7} ${ro - 0.7} 0 0 ${sw(1)} ${p(C, C - ro + 0.7)}L${p(end - 4, C - ro + 0.7)}`;
  const liner = `M${p(C - rl, end)}L${p(C - rl, C)}A${rl} ${rl} 0 0 ${sw(1)} ${p(C, C - rl)}L${p(end, C - rl)}`;
  const rect = (x, y, w, h) => `x="${fx ? S - x - w : x}" y="${fy ? S - y - h : y}" width="${w}" height="${h}"`;
  const k = C - (ri + ro) / 2 * Math.SQRT1_2;   // the screw, half way round the arm
  const g = `pc-${name}`;
  return `<svg class="claw ${name}" viewBox="0 0 ${S} ${S}" aria-hidden="true"><defs>`
    + `<linearGradient id="${g}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6b7581"/><stop offset=".35" stop-color="#2f363f"/><stop offset=".7" stop-color="#1a1f26"/><stop offset="1" stop-color="#0d1015"/></linearGradient>`
    + `<linearGradient id="${g}h" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f1f5f8" stop-opacity=".85"/><stop offset=".45" stop-color="#cfd7de" stop-opacity=".25"/><stop offset=".7" stop-color="#cfd7de" stop-opacity="0"/></linearGradient>`
    + `<pattern id="${g}r" width="2.4" height="2.4" patternUnits="userSpaceOnUse"><rect width="2.4" height="2.4" fill="#262b33"/><rect width="1" height="2.4" fill="#101318"/></pattern></defs>`
    + `<path d="${liner}" fill="none" stroke="#06080b" stroke-width="1.8"/>`
    + `<path d="${arm}" fill="url(#${g}a)" stroke="#07090d" stroke-width=".8"/>`
    + `<path d="${edge}" fill="none" stroke="url(#${g}h)" stroke-width="1.1"/>`
    // the rubber grips pressing on the black glass border at both ends of the arm
    + `<rect ${rect(6.5, 44, 8.5, 16)} rx="3" fill="url(#${g}r)" stroke="#04060a" stroke-width=".8"/>`
    + `<rect ${rect(44, 6.5, 16, 8.5)} rx="3" fill="url(#${g}r)" stroke="#04060a" stroke-width=".8"/>`
    + `<circle cx="${X(k)}" cy="${Y(k)}" r="2.3" fill="#0b0e12" stroke="#7d8894" stroke-width=".6"/>`
    + `<path d="M${X(k) - 1.1} ${Y(k)}h2.2M${X(k)} ${Y(k) - 1.1}v2.2" stroke="#3c444d" stroke-width=".7"/></svg>`;
}

// under the phone: the ball joint in its socket, the knurled lock ring with its light, the stem, the clamp and the bar
const STAND = `<svg class="stand" viewBox="0 0 300 88" aria-hidden="true"><defs>
  <linearGradient id="pm-bar" x2="0" y2="1"><stop offset="0" stop-color="#05080c"/><stop offset=".13" stop-color="#3a434d"/><stop offset=".27" stop-color="#bcc5ce"/><stop offset=".37" stop-color="#59636e"/><stop offset=".62" stop-color="#1d242c"/><stop offset=".86" stop-color="#0a0e13"/><stop offset="1" stop-color="#262c34"/></linearGradient>
  <linearGradient id="pm-fade"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".24" stop-color="#fff"/><stop offset=".76" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <mask id="pm-ends"><rect width="300" height="88" fill="url(#pm-fade)"/></mask>
  <linearGradient id="pm-stem"><stop offset="0" stop-color="#0a0e13"/><stop offset=".2" stop-color="#4f5a66"/><stop offset=".36" stop-color="#a3aeb9"/><stop offset=".5" stop-color="#4a5560"/><stop offset=".78" stop-color="#1a2028"/><stop offset="1" stop-color="#0b0f14"/></linearGradient>
  <linearGradient id="pm-block" x2=".3" y2="1"><stop offset="0" stop-color="#6f7a85"/><stop offset=".12" stop-color="#3a434d"/><stop offset=".55" stop-color="#1f252d"/><stop offset="1" stop-color="#0c1015"/></linearGradient>
  <radialGradient id="pm-ball" cx=".36" cy=".3" r=".78"><stop offset="0" stop-color="#d5dde4"/><stop offset=".22" stop-color="#77828e"/><stop offset=".6" stop-color="#2a323b"/><stop offset="1" stop-color="#090c10"/></radialGradient>
  <pattern id="pm-knurl" width="3.2" height="10" patternUnits="userSpaceOnUse"><rect width="3.2" height="10" fill="#1a2027"/><rect width="1.2" height="10" fill="#4a535d"/></pattern>
  <pattern id="pm-rib" width="8" height="3" patternUnits="userSpaceOnUse"><rect width="8" height="3" fill="#15191e"/><rect width="8" height="1.1" fill="#090b0e"/></pattern>
  <g id="pm-bolt"><circle r="4.2" fill="#0b0f13" stroke="#76818d" stroke-width=".7"/><path d="M-2.4 0l1.2-2.1h2.4L2.4 0l-1.2 2.1h-2.4z" fill="#262d35" stroke="#05070a" stroke-width=".5"/></g>
 </defs>
 <g mask="url(#pm-ends)">
  <rect y="54" width="300" height="22" rx="11" fill="url(#pm-bar)"/>
  <path d="M0 59.6h300" stroke="#eef3f7" stroke-opacity=".38" stroke-width=".8"/>
 </g>
 <rect x="117" y="51.5" width="9" height="27" rx="2.5" fill="url(#pm-rib)" stroke="#05070a" stroke-width=".6"/>
 <rect x="174" y="51.5" width="9" height="27" rx="2.5" fill="url(#pm-rib)" stroke="#05070a" stroke-width=".6"/>
 <rect x="142" y="28" width="16" height="24" fill="url(#pm-stem)"/>
 <rect x="124" y="45" width="52" height="37" rx="8" fill="url(#pm-block)" stroke="#06080b" stroke-width="1.2"/>
 <path d="M131 46.6h38" stroke="#d3dae1" stroke-opacity=".5" stroke-width=".9"/>
 <path d="M125.5 65h49" stroke="#05070a" stroke-width="1.5"/><path d="M125.5 66.4h49" stroke="#5a6470" stroke-opacity=".5" stroke-width=".6"/>
 <use href="#pm-bolt" x="134" y="56"/><use href="#pm-bolt" x="166" y="56"/>
 <path d="M127 0h46l-7 9h-32z" fill="#12171d" stroke="#05070a" stroke-width=".8"/>
 <circle cx="150" cy="13" r="12" fill="url(#pm-ball)" stroke="#05070a" stroke-width=".8"/>
 <rect x="133" y="22" width="34" height="11" rx="4" fill="url(#pm-knurl)" stroke="#06080b" stroke-width="1"/>
 <path d="M135 23.4h30" stroke="#c9d1d8" stroke-opacity=".45" stroke-width=".7"/>
 <rect class="lamp" x="135.5" y="30.4" width="29" height="1.8" rx=".9"/>
</svg>`;

export const mountMarkup = () => `<div class="cradle" aria-hidden="true">${claw('tl', 0, 0)}${claw('tr', 1, 0)}${claw('bl', 0, 1)}${claw('br', 1, 1)}${STAND}</div>`;

// a mass on a spring: [position, velocity]; k stiffness, c damping (both per second)
const spring = (s, target, k, c, dt) => { s[1] += (k * (target - s[0]) - c * s[1]) * dt; s[0] += s[1] * dt; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const DEG = 180 / Math.PI;

export function mountMotion(phone, player) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const roll = [0, 0], pitch = [0, 0], sway = [0, 0], drop = [0, 0];
  let mounted = false, t = 0, buzzT = 0, kmh = 0, accel = 0, yawRate = 0, lastRy = null, lastY = null, lastLift = 0, fallSpeed = 0, calm = 1;
  const still = () => { roll[0] = roll[1] = pitch[0] = pitch[1] = sway[0] = sway[1] = drop[0] = drop[1] = 0; phone.style.removeProperty('transform'); phone.style.removeProperty('--gx'); };
  return {
    // the phone vibrating as an order rings
    buzz() { buzzT = 0.5; },
    update(dt, raised) {
      const riding = !!(player.active && player.riding);
      if (riding !== mounted) { mounted = riding; phone.classList.toggle('mounted', riding); lastRy = lastY = null; still(); }
      if (!mounted || dt <= 0) return;
      // asked for less motion (the system's setting): half the tilt and sway, no road buzz, no vibration
      const amp = reduce.matches ? 0.5 : 1, lively = !reduce.matches;
      dt = Math.min(dt, 0.1);
      t += dt;
      // what the bike is doing: speed and its change, how fast it turns, the jump and kerbs
      const w = player.where(), now = player.kmh ?? 0, lift = player.lift ?? 0;
      accel += ((now - kmh) / 3.6 / dt - accel) * Math.min(1, dt * 6);   // m/s², smoothed
      kmh = now;
      if (lastRy !== null) { let d = w.ry - lastRy; d = Math.atan2(Math.sin(d), Math.cos(d)); yawRate += (d / dt - yawRate) * Math.min(1, dt * 8); }
      lastRy = w.ry;
      const v = kmh / 3.6, fast = clamp(kmh / 45, 0, 1);
      if (lift > 0) fallSpeed = (lastLift - lift) / dt;                    // how fast it is coming down
      else if (lastLift > 0) { drop[1] += clamp(fallSpeed, 0, 9) * 34 * amp; roll[1] += (Math.sin(t * 7) > 0 ? 1 : -1) * clamp(fallSpeed, 0, 9) * 3 * amp; }   // landed
      lastLift = lift;
      if (lastY !== null && lift === 0) { const step = w.y - lastY; if (Math.abs(step) > 0.04 && Math.abs(step) < 0.6) drop[1] += clamp(Math.abs(step), 0, 0.4) * 260 * amp; }   // a kerb
      lastY = w.y;
      // open, the phone settles so it can be read and pressed; under the pointer it holds still
      calm += ((raised ? 0.3 : 1) * amp - calm) * Math.min(1, dt * 5);
      if (phone.matches(':hover,:has(:focus-visible)')) return;
      const lean = (player.bikeLean ?? 0) * DEG, slope = (player.bikePitch ?? 0) * DEG;
      for (let n = Math.ceil(dt / 0.008), h = dt / n; n > 0; n--) {
        spring(roll, clamp(lean * 0.16, -4.5, 4.5) * calm, 150, 11, h);
        spring(pitch, clamp(-accel * 0.55 + slope * 0.3, -3.5, 3.5) * calm, 120, 10, h);
        spring(sway, clamp(-yawRate * v * 1.1, -6, 6) * calm, 90, 9, h);
        spring(drop, clamp(-lift * 3, -5, 0) * calm, 170, 12, h);
      }
      // road buzz (a few tenths of a pixel at speed) and the order's vibration
      const hum = lively ? fast * calm : 0;
      let x = sway[0], y = drop[0] + (Math.sin(t * 41.3) * 0.6 + Math.sin(t * 67.1 + 1.3) * 0.4) * 0.5 * hum;
      let r = roll[0] + Math.sin(t * 33.7 + 0.7) * 0.1 * hum;
      if (buzzT > 0) { buzzT -= dt; const k = lively ? clamp(buzzT / 0.5, 0, 1) ** 1.5 : 0, b = Math.sin(t * 2 * Math.PI * 23); r += b * 1.3 * k; x += b * 1.4 * k; }
      phone.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) perspective(1100px) rotateX(${pitch[0].toFixed(2)}deg) rotateZ(${r.toFixed(2)}deg)`;
      phone.style.setProperty('--gx', (r * 9 + x * 1.5).toFixed(1) + 'px');   // the glass's sheen slides as it tilts
    },
  };
}
