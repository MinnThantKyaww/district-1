import * as THREE from 'three';

// Ground-level control: walk on foot or ride a bicycle, first person.
// 1 unit = 1 m. Yaw 0 looks north (-z), yaw grows turning left. Nothing here builds the city; it only moves the camera
// and shows a pair of handlebars in front of it on the bike.

export const GROUND_WIDE = 96;               // horizontal view in degrees when on the ground (the city views are much tighter)
const EYE = { walk: 1.7, bike: 1.5 };        // eye height above the land (land is y = 0)
const WALK = { speed: 1.9, run: 4.8, side: 0.8 };
const BIKE = { top: 5.6, sprint: 9, push: 3.4, brake: 7, coast: 0.9, turn: 1.45 };
const PITCH_LIMIT = 1.25;                    // about 70 degrees up or down
const BIKE_PITCH = -0.09;                    // the head hangs a little forward on a bike

const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
const clamp = THREE.MathUtils.clamp;

// handlebars, grips, brake levers, stem and a bell, built in camera space (the camera looks down -z)
function bikeBars() {
  const metal = new THREE.MeshStandardMaterial({ color: 0x23272e, roughness: 0.38, metalness: 0.7 });
  const silver = new THREE.MeshStandardMaterial({ color: 0xc9ced6, roughness: 0.3, metalness: 0.9 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.92, metalness: 0 });
  const bell = new THREE.MeshStandardMaterial({ color: 0xe9d9a8, roughness: 0.28, metalness: 0.85 });
  const g = new THREE.Group();
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.frustumCulled = false;   // it rides on the camera, so never cull it
    m.userData.noShrink = true;
    g.add(m);
    return m;
  };
  // the bar: a gentle riser that sweeps back towards the rider at both ends
  const curve = new THREE.CatmullRomCurve3([
    [-0.36, 0.035, 0.1], [-0.31, 0.012, 0.03], [-0.2, 0, 0], [0, 0, 0], [0.2, 0, 0], [0.31, 0.012, 0.03], [0.36, 0.035, 0.1],
  ].map((p) => new THREE.Vector3(...p)));
  add(new THREE.TubeGeometry(curve, 48, 0.0115, 12), metal, 0, 0, 0);
  for (const s of [-1, 1]) {
    // rubber grip lying along the bar end, with a rounded cap
    add(new THREE.CylinderGeometry(0.0185, 0.0185, 0.115, 16), rubber, s * 0.352, 0.035, 0.1, 0, 0, Math.PI / 2);
    add(new THREE.SphereGeometry(0.0195, 14, 10), rubber, s * 0.41, 0.035, 0.1);
    // brake lever, silver, reaching forward from the grip
    add(new THREE.CylinderGeometry(0.0055, 0.0055, 0.1, 8), silver, s * 0.3, 0.012, 0.045, Math.PI / 2, 0, 0);
  }
  // stem and the top of the steering tube
  add(new THREE.BoxGeometry(0.05, 0.034, 0.1), metal, 0, -0.008, 0.045);
  add(new THREE.CylinderGeometry(0.016, 0.016, 0.34, 14), metal, 0, -0.17, 0.09);
  // bell on the bar
  add(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 14), metal, 0.13, 0.014, 0.0);
  add(new THREE.SphereGeometry(0.03, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), bell, 0.13, 0.02, 0.0);
  g.position.set(0, -0.2, -0.55);
  g.visible = false;
  return g;
}

// `wants()` says which kind of ground control is allowed right now ('walk', 'bike' or null);
// `engaged()` is told when a drag takes over the camera
export function makeRider({ camera, controls, canvas, scene, bounds, wants, engaged }) {
  const bars = bikeBars();
  camera.add(bars);
  scene.add(camera);                           // a camera only draws its own children when it is part of the scene
  canvas.style.touchAction = 'none';

  const maxPolar = controls.maxPolarAngle;
  const dir = new THREE.Vector3();
  let kind = null;
  let yaw = 0, pitch = 0, lookYaw = 0, lookPitch = 0;
  let fwd = 0, side = 0, steer = 0, lean = 0, phase = 0, baseY = 0, bob = 0;
  let drag = null;                             // { id, x, y } while a finger or the mouse is down

  const api = {
    get on() { return kind !== null; },
    get kind() { return kind; },
    get kmh() { return Math.abs(fwd) * 3.6; },
    enter(k) {
      camera.getWorldDirection(dir);
      yaw = Math.atan2(-dir.x, -dir.z);
      pitch = clamp(Math.asin(clamp(dir.y, -1, 1)), -0.7, 0.5);
      lookYaw = lookPitch = 0;
      fwd = side = steer = lean = bob = 0;
      baseY = camera.position.y;
      kind = k;
      controls.maxPolarAngle = Math.PI;        // the orbit limit would stop you looking up
      bars.visible = k === 'bike';
    },
    leave() {
      if (!kind) return;
      kind = null;
      drag = null;
      controls.maxPolarAngle = maxPolar;
      bars.visible = false;
      bars.rotation.set(0, 0, 0);
    },
    turnAround() { yaw += Math.PI; },
    update(dt, held) {
      if (!kind) return;
      const key = (a, b) => (held.has(a) ? 1 : 0) - (held.has(b) ? 1 : 0);
      const forward = key('KeyW', 'KeyS');
      const sideways = key('KeyD', 'KeyA');
      const turnKey = key('ArrowLeft', 'ArrowRight');   // positive = left
      const fast = held.has('ShiftLeft') || held.has('ShiftRight');

      if (kind === 'walk') {
        yaw += turnKey * 1.8 * dt;
        const top = fast ? WALK.run : WALK.speed;
        fwd += (forward * top - fwd) * ease(7, dt);
        side += (sideways * top * WALK.side - side) * ease(7, dt);
        const stride = Math.min(1, (Math.abs(fwd) + Math.abs(side)) / WALK.speed);
        phase += (Math.abs(fwd) + Math.abs(side)) * dt * 4.2;
        bob = Math.sin(phase) * 0.028 * stride;
      } else {
        const top = fast ? BIKE.sprint : BIKE.top;
        if (forward > 0) fwd += BIKE.push * (fast ? 1.6 : 1) * dt;
        else if (forward < 0) fwd -= BIKE.brake * dt;
        else fwd -= Math.sign(fwd) * Math.min(Math.abs(fwd), BIKE.coast * dt);
        if (fwd > top) fwd += (top - fwd) * ease(1.2, dt);
        fwd = clamp(fwd, -1.2, Math.max(top, fwd));
        const want = clamp(sideways - turnKey, -1, 1);       // D or right arrow steers right
        steer += (want - steer) * ease(6, dt);
        const grip = clamp(Math.abs(fwd) / 2.5, 0.3, 1);
        yaw -= steer * BIKE.turn * grip * dt * (fwd < -0.05 ? -1 : 1);
        side = 0;
        phase += fwd * dt * 1.9;
        bob = Math.sin(phase * 2) * 0.006 * Math.min(1, Math.abs(fwd) / 3);
        lean += (steer * Math.min(1, Math.abs(fwd) / 5) * 0.07 - lean) * ease(5, dt);
        bars.rotation.y = -steer * 0.28;
        bars.rotation.z = -lean * 0.8;
        // the head comes back to look straight ahead once you let go of the mouse
        if (!drag) {
          lookYaw *= Math.exp(-2.5 * dt);
          lookPitch *= Math.exp(-2.5 * dt);
        }
        pitch += (BIKE_PITCH - pitch) * ease(2, dt);
      }

      const sy = Math.sin(yaw), cy = Math.cos(yaw);
      camera.position.x += (-sy * fwd + cy * side) * dt;
      camera.position.z += (-cy * fwd - sy * side) * dt;
      if (bounds) {
        camera.position.x = clamp(camera.position.x, bounds.x0, bounds.x1);
        camera.position.z = clamp(camera.position.z, bounds.z0, bounds.z1);
      }
      baseY += (EYE[kind] - baseY) * ease(5, dt);            // drops gently to eye height when you come in from the air
      camera.position.y = baseY + bob;

      const yw = yaw + lookYaw, p = clamp(pitch + lookPitch, -PITCH_LIMIT, PITCH_LIMIT);
      dir.set(-Math.sin(yw) * Math.cos(p), Math.sin(p), -Math.cos(yw) * Math.cos(p));
      controls.target.copy(camera.position).addScaledVector(dir, 5);
    },
    // call after controls.update(): it has just aimed the camera, so a lean on top of that does not build up
    roll() {
      if (kind === 'bike' && lean) camera.rotateZ(-lean);
    },
  };

  // drag to look around. Dragging right turns the view left, like pulling the world (as in Street View)
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    if (!kind) {
      const k = wants();
      if (!k) return;
      api.enter(k);
      engaged?.();
    }
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    canvas.setPointerCapture?.(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id || !kind) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.x = e.clientX; drag.y = e.clientY;
    if (kind === 'walk') {
      yaw += dx * 0.0045;
      pitch = clamp(pitch + dy * 0.004, -PITCH_LIMIT, PITCH_LIMIT);
    } else {
      lookYaw = clamp(lookYaw + dx * 0.0045, -2.2, 2.2);
      lookPitch = clamp(lookPitch + dy * 0.004, -0.9, 0.9);
    }
  });
  const end = (e) => { if (drag && e.pointerId === drag.id) drag = null; };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);

  return api;
}
