import { handset } from './handset.js';
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SUN_DIR } from './paint.js';

// Phone-local coordinates in CSS pixels, with the origin at the lower bezel.
// The transparent canvas inherits the phone's spring motion and never takes input.
export function buildMount(phone, world) {
  const canvas = phone.querySelector('.cradle');
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!gl) return () => {};
  const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true });
  renderer.setPixelRatio(Math.min(2, Math.max(1.5, devicePixelRatio)));
  const scene = new T.Scene(), camera = new T.OrthographicCamera(-170,170,0,-150,1,800);
  camera.position.z = 400;
  const sky = world.children.find(o => o.isHemisphereLight);
  const sun = world.children.find(o => o.isDirectionalLight && o.castShadow);
  const fill = new T.HemisphereLight(), key = new T.DirectionalLight();
  const bounce = new T.DirectionalLight(0xc4daff, 1.3);
  bounce.position.set(-2,3,4);
  scene.add(fill, key, bounce);

  // Broad sky and horizon reflections for curved surfaces. GPU render targets
  // from the city cannot be shared between the two WebGL contexts.
  const pixels = new Uint8Array(256*128*4);
  for (let y=0;y<128;y++) for (let x=0;x<256;x++) {
    const horizon = Math.exp(-(((y-68)/8)**2));
    const skyLevel = y<64 ? 44 : 135;
    const reflection = skyLevel + horizon*(55+45*Math.cos(x*Math.PI/32));
    pixels.set([reflection*.88,reflection*.94,reflection,255],4*(y*256+x));
  }
  const env = new T.DataTexture(pixels,256,128);
  env.mapping=T.EquirectangularReflectionMapping;
  env.colorSpace=T.SRGBColorSpace;
  env.needsUpdate=true;
  scene.environment=env;

  // Fine cast-metal grain. Separate surface roughness keeps the pads matte.
  const data = new Uint8Array(128 * 128);
  let seed = 97;
  for (let i=0; i<data.length; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    data[i] = seed >>> 24;
  }
  const grain = new T.DataTexture(data,128,128,T.RedFormat);
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  grain.minFilter = T.LinearMipmapLinearFilter;
  grain.magFilter = T.LinearFilter;
  grain.generateMipmaps = grain.needsUpdate = true;
  const finish = (color,metalness,roughness,bumpScale) => new T.MeshStandardMaterial({
    color,metalness,roughness,...(bumpScale ? {bumpMap:grain,bumpScale} : {})
  });
  const alloy = finish(0x414447,.55,.43,.16), rubber = finish(0x202123,.02,.84,.09);
  const steel = finish(0x999b9c,.76,.29), black = finish(0x0d0e10,.1,.68);
  const tube = finish(0x36393b,.47,.36,.08);
  const lamp = new T.MeshBasicMaterial({transparent:true});
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  // Batch static pieces by material, retaining independent upper and lower jaws.
  function assembly() {
    const parts = new Map();
    function part(g,m,x,y,z,rx=0,ry=0,rz=0) {
      if (g.index) g = g.toNonIndexed();
      g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
      if (!parts.has(m)) parts.set(m,[]);
      parts.get(m).push(g);
    }
    const box = (m,x,y,z,w,h,d,r,...rot) => part(new RoundedBoxGeometry(w,h,d,2,r),m,x,y,z,...rot);
    const cyl = (m,x,y,z,r,h,rx=0,rz=0,n=32) => part(new T.CylinderGeometry(r,r,h,n),m,x,y,z,rx,0,rz);
    function bolt(x,y,z,r) {
      cyl(black,x,y,z,r+1,1.4,Math.PI/2);
      cyl(steel,x,y,z+1,r,1.5,Math.PI/2);
      cyl(black,x,y,z+1.8,r*.57,.3,Math.PI/2,0,6);
    }
    function finishGroup() {
      const group = new T.Group();
      for (const [m,list] of parts) group.add(new T.Mesh(mergeGeometries(list),m));
      scene.add(group);
      return group;
    }
    return {part,box,cyl,bolt,finishGroup};
  }

  function jaws(sign) {
    const {box,bolt,finishGroup} = assembly();
    for (const side of [-1,1]) {
      // Two stepped shoulders wrap from behind the rim onto the glass border.
      const y = -sign*58;
      box(alloy,side*154,y,-5,14,49,22,4);
      box(black,side*149,y,5,12,42,6,2);
      box(rubber,side*147,y,9,14,39,8,3);
      for(let k=-2;k<=2;k++) box(rubber,side*146,y+k*5,13,10,1.7,1.6,.7);
      bolt(side*157,y+sign*19,6,2.6);
    }
    return finishGroup();
  }
  const upper = jaws(1), lower = jaws(-1);
  const {part,box,cyl,bolt,finishGroup} = assembly();
  const half = Math.PI/2;
  const bend = new T.CatmullRomCurve3([
    [-134,-174,-52],[-106,-86,-24],[-78,-69,-13],[0,-69,-13],
    [78,-69,-13],[106,-86,-24],[134,-174,-52]
  ].map(p=>new T.Vector3(...p)));
  part(new T.TubeGeometry(bend,64,12,24),tube,0,0,0);
  for(const side of [-1,1]) {
    cyl(rubber,side*31,-69,-13,14,9,0,half);
    cyl(black,side*27,-69,-13,15,3,0,half);
    bolt(side*19,-68,7,4.6);
  }
  box(alloy,0,-67,-12,57,36,37,7);
  box(black,0,-76,6,51,2,2,.7);
  box(alloy,0,-47,-10,25,29,25,5);
  box(black,0,-3,-8,53,10,17,4);
  part(new T.SphereGeometry(14,32,20),rubber,0,-14,-9);
  cyl(alloy,0,-27,-9,16,12);
  cyl(black,0,-34,-9,14,4);
  cyl(lamp,0,-35,-9,14.5,1.6);
  for(let i=0;i<32;i++) {
    const a=i*Math.PI/16;
    cyl(alloy,16*Math.sin(a),-27,-9+16*Math.cos(a),1.1,10,0,0,8);
  }
  // Side tension screw and fluted thumb wheel.
  cyl(steel,17,-44,-10,4,14,0,half);
  cyl(alloy,28,-44,-10,10,13,0,half);
  for(let i=0;i<20;i++) {
    const a=i*Math.PI/10;
    cyl(alloy,28,-44+10*Math.sin(a),-10+10*Math.cos(a),1,11,0,half,8);
  }
  const base = finishGroup();
  const device = handset(scene,grain);
  let width=0, height=0, phase, last='';
  const size = new ResizeObserver(([entry])=>{
    const h = Math.round(entry.borderBoxSize[0].blockSize);
    const w = Math.round(entry.borderBoxSize[0].inlineSize);
    if (!h || !w || (h===height && w===width)) return;
    width=w;
    device.resize(w,h);
    camera.left=-w/2-20;
    camera.right=w/2+20;
    height=h;
    upper.position.y=h;
    camera.top=h+20;
    camera.updateProjectionMatrix();
    renderer.setSize(w+40,h+170,false);
    last='';
  });
  size.observe(phone);
  canvas.addEventListener('webglcontextlost',()=>phone.classList.remove('has-device'));
  canvas.addEventListener('webglcontextrestored',()=>{last='';});
  return (heading,lean,pitch,t) => {
    if (!height || document.body.classList.contains('quiet')) return;
    const state=phone.dataset.phase;
    const pulse=state==='offer' && !reduced.matches;
    const riding=phone.classList.contains("mounted");
    const stamp=[riding,height,heading.toFixed(3),lean.toFixed(3),pitch.toFixed(3),state,
      sun.color.getHex(),sky.color.getHex(),sun.intensity,pulse?Math.floor(t*24):0].join('/');
    if (stamp===last) return;
    last=stamp;
    if (state!==phase || !phase) {
      phase=state;
      lamp.color.set(getComputedStyle(phone).getPropertyValue('--lamp').trim());
    }
    lamp.opacity = pulse ? .65 + .35*Math.cos(t*10) : 1;
    // Player forward is +Z, while the mount camera looks down -Z.
    const yaw = Math.PI - heading;
    scene.environmentRotation.y = yaw;
    scene.environmentIntensity = .25 + .42*sky.intensity;
    key.color.copy(sun.color);
    key.intensity=sun.intensity;
    key.position.copy(SUN_DIR).applyAxisAngle(T.Object3D.DEFAULT_UP,yaw);
    fill.color.copy(sky.color);
    fill.groundColor.copy(sky.groundColor);
    fill.intensity=sky.intensity;
    bounce.intensity=.55+sky.intensity*.8;
    const turn=Math.max(-.24,Math.min(.24,lean*.48));
    base.rotation.set(.12+pitch,turn,0);
    upper.rotation.y=lower.rotation.y=turn*.26;
    upper.visible=lower.visible=base.visible=riding;
    device.light(key,sky,lean,pitch);
    renderer.render(scene,camera);
    phone.classList.add('has-device');
  };
}
