import { buildMount } from './mount3d.js';

// a mass on a spring: [position, velocity]; k stiffness, c damping (both per second)
const spring = (s, target, k, c, dt) => { s[1] += (k * (target - s[0]) - c * s[1]) * dt; s[0] += s[1] * dt; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const DEG = 180 / Math.PI;

export function mountMotion(phone, player, world) {
  let render;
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
      if (!player.active || dt <= 0) return;
      render ??= buildMount(phone, world);
      if (!mounted) {
        render(player.where().ry,0,0,t);
        return;
      }
      // asked for less motion (the system's setting): half the tilt and sway, no road buzz, no vibration
      const amp = reduce.matches ? 0.5 : 1, lively = !reduce.matches;
      dt = Math.min(dt, 0.1);
      t += dt;
      // what the bike is doing: speed and its change, how fast it turns, the jump and kerbs
      const w = player.where(), now = player.kmh ?? 0, lift = player.lift ?? 0;
      render(w.ry, player.bikeLean ?? 0, player.bikePitch ?? 0, t);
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
