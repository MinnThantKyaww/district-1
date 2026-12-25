// Light you can see: warm pools on the ground under lamps and soft halos round their heads,
// both only after dark, and thin layers of river mist drifting just above the water.
import * as THREE from 'three';
import { MOOD } from './paint.js';

// pools: [{x, y, z, r, color, power, ry?, stretch?: [along, across]}], halos at {x, y, z}
// sheen (0 = off): on asphalt, the lamp's glint on the road surface: a soft streak from the lamp's foot toward the viewer,
// the way street lights shine on a road at night; strongest looking along the road toward the lamps
export function lightPools(spots, { radius = 6, color = 0xffc070, power = 0.55, halo = 1.1, haloHeight = 0, falloff = 2.2, sheen = 0, fade = 0.55 } = {}) {
  const group = new THREE.Group();
  if (!spots.length) return group;
  const col = new THREE.Color(color);
  if (col.b > 0.4 && col.r >= col.b) col.lerp(new THREE.Color(0xffc47e), 0.55);   // street light in Saigon is warm: the near-white lamps read as grey ground
  const uniforms = { uNight: MOOD.uNight, uColor: { value: col }, uPower: { value: power }, uFall: { value: falloff }, uSheen: { value: sheen }, uFade: { value: fade } };
  // The pool is light falling on the ground, not paint on it (polish 2026-12-20). Two layers share one shape:
  // - "lift" multiplies the ground by (1 + light): grass turns a lit green, pavers keep their joints, a bench seat shows its
  //   grain. Everything is lit in its own colour, the way a lamp shows the real surface at night.
  // - "spill" adds a little of the lamp's colour, so even near-black ground (wet asphalt, dark soil) shows the pool, and the
  //   road glint (sheen) lives here too.
  // The shape follows a real lamp over flat ground: brightest straight under it, a long soft tail (illuminance ~ cos³),
  // faded to nothing at the edge so no rim shows. aK is the lamp's height over the pool's radius (from hy when given).
  // aBend (slope, curvature) bends the pool along its own z axis to lie on a sloping, curving road (the bridge ramps): a flat
  // disc on a 7 % ramp sank under the asphalt on the uphill side and the light ended in a hard straight line (2026-12-21)
  const vertexShader = `attribute float aK; attribute vec2 aBend; varying vec2 vUv; varying vec3 vW, vC; varying float vR, vK;
    void main(){
      vUv = uv - 0.5; vK = aK;
      vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
      vC = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
      vec2 along = normalize((modelMatrix * instanceMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xz);
      float dz = dot(w.xz - vC.xz, along);
      w.y += aBend.x * dz + 0.5 * aBend.y * dz * dz;
      vW = w.xyz;
      vR = length(vec3(instanceMatrix[0][0], instanceMatrix[0][1], instanceMatrix[0][2])) * 0.5;
      gl_Position = projectionMatrix * viewMatrix * w;
    }`;
  const shape = `uniform float uNight, uPower, uFall, uSheen, uFade; uniform vec3 uColor; varying vec2 vUv; varying vec3 vW, vC; varying float vR, vK;
    float poolShape(){
      float d = length(vUv) * 2.0;
      float k = vK * (2.2 / uFall);                                // a steeper falloff setting: a tighter hot spot
      float q = d / k, e = 1.0 / pow(1.0 + q * q, 1.5);           // cos³ law of a lamp at height k over the ground
      float edge = 1.0 - smoothstep(uFade, 1.0, d);                // and gone by the edge of the disc (fade: where that starts; lower is softer)
      return e * edge;
    }
    vec3 poolColor(float a){ return mix(uColor, vec3(1.0, 0.97, 0.9), 0.15 * a * a); }   // the hot centre a touch whiter (0.3 read as a white spot)`;
  const bent = spots.some((p) => p.bend);
  const plane = new THREE.PlaneGeometry(1, 1, bent ? 2 : 1, bent ? 24 : 1).rotateX(-Math.PI / 2);   // rows to bend along
  const ks = new Float32Array(spots.length), bend = new Float32Array(spots.length * 2);
  spots.forEach((p, i) => {
    const r = p.r ?? radius, h = p.hy !== undefined ? p.hy - (p.y ?? 0.12) : r * 0.45;
    ks[i] = THREE.MathUtils.clamp(h / r, 0.22, 0.9);
    if (p.bend) bend.set(p.bend, i * 2);
  });
  plane.setAttribute('aK', new THREE.InstancedBufferAttribute(ks, 1));
  plane.setAttribute('aBend', new THREE.InstancedBufferAttribute(bend, 2));
  const lift = new THREE.InstancedMesh(plane, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor,
    vertexShader,
    fragmentShader: shape + `
      void main(){
        float a = poolShape();
        // wide wash pools (flood masts, plazas) overlap and multiply on top of each other, so they lift less; and the brightest
        // part is eased off, so pale paving under many lamps stays stone-coloured instead of burning white
        float g = a * uPower * 11.0 * clamp(12.0 / vR, 0.22, 1.0);   // 7 before the night went deeper (2026-12-25)
        g = g / (1.0 + 0.5 * g);   // eased harder (was 0.35): pale stone under several lamps burned white
        gl_FragColor = vec4(poolColor(a) * g * uNight, 1.0);   // ground × (1 + this)
      }`,
  }), spots.length);
  const flat = new THREE.InstancedMesh(plane, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6,
    vertexShader,
    fragmentShader: shape + `
      void main(){
        float a = poolShape();
        vec3 c = poolColor(a) * a * uPower * 0.24;
        if (uSheen > 0.0) {
          // the glint runs from the lamp's foot toward the camera, narrow near the lamp and widening as it comes closer
          vec2 toCam = cameraPosition.xz - vC.xz; float camD = max(length(toCam), 0.001); vec2 dir = toCam / camD;
          vec2 p = vW.xz - vC.xz; float along = dot(p, dir), across = abs(dot(p, vec2(-dir.y, dir.x)));
          // (2026-12-20) from eye height a short bright streak foreshortened into a white puff floating on the asphalt. Now it
          // starts soft, runs long toward the viewer and fades out along its length, the way a lamp's smeared reflection does
          float len = min(vR * 1.6, camD * 0.9);
          float w = 0.35 + max(along, 0.0) * 0.07;
          float streak = exp(-pow(across / w, 2.0)) * smoothstep(0.0, 3.0, along) * exp(-max(along, 0.0) / (len * 0.45)) * (1.0 - smoothstep(len * 0.6, len, along));
          // seen from above, a road gives no glint; it shows when looking low along it
          float graze = 1.0 - smoothstep(0.25, 0.75, (cameraPosition.y - vW.y) / camD);
          c += uColor * streak * graze * uSheen;
        }
        gl_FragColor = vec4(c * uNight, 1.0);
      }`,
  }), spots.length);
  const ball = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv - 0.5; vec4 c = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float s = length(vec3(instanceMatrix[0][0], instanceMatrix[0][1], instanceMatrix[0][2])); c.xy += position.xy * s; gl_Position = projectionMatrix * c; }`,
      fragmentShader: `uniform float uNight, uPower; uniform vec3 uColor; varying vec2 vUv;
        void main(){ float d = length(vUv) * 2.0; float a = pow(max(1.0 - d, 0.0), 3.0); gl_FragColor = vec4(uColor * a * 0.9 * uNight, 1.0); }`,
    }), spots.length);
  const m = new THREE.Matrix4(), s = new THREE.Vector3(), Y_AXIS = new THREE.Vector3(0, 1, 0);
  spots.forEach((p, i) => {
    const st = p.stretch ?? [1, 1];
    s.set((p.r ?? radius) * st[0], 1, (p.r ?? radius) * st[1]);
    m.compose(new THREE.Vector3(p.x, p.y ?? 0.12, p.z), new THREE.Quaternion().setFromAxisAngle(Y_AXIS, p.ry ?? 0), s);
    lift.setMatrixAt(i, m); flat.setMatrixAt(i, m);
    const h = p.halo ?? halo;
    ball.setMatrixAt(i, m.compose(new THREE.Vector3(p.x - (p.dx ?? 0), (p.hy ?? haloHeight), p.z - (p.dz ?? 0)), new THREE.Quaternion(), s.set(h, h, h)));
  });
  lift.frustumCulled = flat.frustumCulled = ball.frustumCulled = false;
  lift.renderOrder = flat.renderOrder = ball.renderOrder = 5;
  group.add(lift, flat, ball);
  return group;
}

// mist sheets just over the river: they only show where nothing taller is in front of them
export function riverMist() {
  const layers = [[0.9, 0.95], [2.4, 0.75], [4.6, 0.55]];
  const group = new THREE.Group();
  const mats = layers.map(([y, a], k) => {
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { uTime: { value: 0 }, uHaze: MOOD.uHaze, uNight: MOOD.uNight, uAlpha: { value: a }, uSeed: { value: k * 17.3 } },
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float uTime, uAlpha, uSeed, uNight; uniform vec3 uHaze; varying vec3 vW;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1,0)), f.x), mix(h(i + vec2(0,1)), h(i + vec2(1,1)), f.x), f.y); }
        void main(){
          vec2 p = vW.xz * 0.006 + vec2(uTime * 0.004, uTime * 0.0025) + uSeed;
          float f = n(p) * 0.55 + n(p * 2.3 + 4.0) * 0.3 + n(p * 5.1 + 9.0) * 0.15;
          float bank = smoothstep(0.30, 0.62, f);
          float near = smoothstep(30.0, 150.0, distance(vW.xz, cameraPosition.xz));
          float far = 1.0 - smoothstep(900.0, 1900.0, distance(vW.xz, cameraPosition.xz));
          float above = smoothstep(0.0, 25.0, cameraPosition.y - vW.y) * 0.0 + 1.0;
          vec3 c = mix(uHaze * 1.6 + 0.12, vec3(0.20, 0.27, 0.46), uNight);
          gl_FragColor = vec4(c, bank * near * far * uAlpha * above * mix(0.8, 1.15, uNight));
        }`,
    });
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(4200, 4200).rotateX(-Math.PI / 2), mat);
    sheet.position.y = y;
    sheet.renderOrder = 4;
    sheet.frustumCulled = false;
    group.add(sheet);
    return mat;
  });
  return { group, update: (t) => mats.forEach((m) => (m.uniforms.uTime.value = t)) };
}
