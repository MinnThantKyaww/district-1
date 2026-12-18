// Light you can see: warm pools on the ground under lamps and soft halos round their heads,
// both only after dark, and thin layers of river mist drifting just above the water.
import * as THREE from 'three';
import { MOOD } from './paint.js';

// pools: [{x, y, z, r, color, power}], halos at {x, y, z}
// sheen (0 = off): on asphalt, the lamp's glint on the road surface: a soft streak from the lamp's foot toward the viewer,
// the way street lights shine on a road at night; strongest looking along the road toward the lamps
export function lightPools(spots, { radius = 6, color = 0xffc070, power = 0.55, halo = 1.1, haloHeight = 0, falloff = 2.2, sheen = 0 } = {}) {
  const group = new THREE.Group();
  if (!spots.length) return group;
  const col = new THREE.Color(color);
  const uniforms = { uNight: MOOD.uNight, uColor: { value: col }, uPower: { value: power }, uFall: { value: falloff }, uSheen: { value: sheen } };
  const flat = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6,
      vertexShader: `varying vec2 vUv; varying vec3 vW, vC; varying float vR;
        void main(){
          vUv = uv - 0.5;
          vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
          vW = w.xyz; vC = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          vR = length(vec3(instanceMatrix[0][0], instanceMatrix[0][1], instanceMatrix[0][2])) * 0.5;
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: `uniform float uNight, uPower, uFall, uSheen; uniform vec3 uColor; varying vec2 vUv; varying vec3 vW, vC; varying float vR;
        void main(){
          float d = length(vUv) * 2.0; float a = pow(max(1.0 - d, 0.0), uFall);
          vec3 c = uColor * a * uPower;
          if (uSheen > 0.0) {
            // the glint runs from the lamp's foot toward the camera, narrow near the lamp and widening as it comes closer
            vec2 toCam = cameraPosition.xz - vC.xz; float camD = max(length(toCam), 0.001); vec2 dir = toCam / camD;
            vec2 p = vW.xz - vC.xz; float along = dot(p, dir), across = abs(dot(p, vec2(-dir.y, dir.x)));
            float len = min(vR, camD * 0.85);
            float w = 0.28 + max(along, 0.0) * 0.045;
            float streak = exp(-pow(across / w, 2.0)) * smoothstep(-0.6, 0.8, along) * (1.0 - smoothstep(len * 0.35, len, along));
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
  const m = new THREE.Matrix4(), s = new THREE.Vector3();
  spots.forEach((p, i) => {
    s.set(p.r ?? radius, 1, p.r ?? radius);
    flat.setMatrixAt(i, m.compose(new THREE.Vector3(p.x, p.y ?? 0.12, p.z), new THREE.Quaternion(), s));
    const h = p.halo ?? halo;
    ball.setMatrixAt(i, m.compose(new THREE.Vector3(p.x - (p.dx ?? 0), (p.hy ?? haloHeight) , p.z - (p.dz ?? 0)), new THREE.Quaternion(), s.set(h, h, h)));
  });
  flat.frustumCulled = ball.frustumCulled = false;
  flat.renderOrder = ball.renderOrder = 5;
  group.add(flat, ball);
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
