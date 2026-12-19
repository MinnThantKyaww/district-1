import * as T from 'three';
import { shoreAt } from './layout.js';
import './ride.css';

const V = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
const up = V(0,1,0);
const group = (p,x=0,y=0,z=0) => {
  const o = new T.Group();
  p.add(o); o.position.set(x,y,z); return o;
};
const paint = (color,metalness=0,roughness=.62) => new T.MeshStandardMaterial({color,metalness,roughness});
const rubber=paint(0x182035), navy=paint(0x193254), enamel=paint(0x00bcb3,.42,.24);
const gold=paint(0xffc831,.35,.25), silver=paint(0xbad0d6,.72,.26), skin=paint(0xc28158);
const coral=paint(0xff512f), cream=paint(0xfff3de);
const sphere=new T.SphereGeometry(1,24,16), tube=new T.CylinderGeometry(1,1,1,14);
function part(p,geo,m,x=0,y=0,z=0) {
  const o=new T.Mesh(geo,m); p.add(o); o.position.set(x,y,z);
  o.castShadow=true; o.receiveShadow=true; o.userData.noShrink=true; return o;
}
function oval(p,m,x,y,z,a,b,c){
  const o=part(p,sphere,m,x,y,z); o.scale.set(a,b,c); return o;
}
function fit(o,a,b,r) {
  o.position.lerpVectors(a,b,.5);
  o.scale.set(r,a.distanceTo(b),r);
  o.quaternion.setFromUnitVectors(up,V().subVectors(b,a).normalize());
  return o;
}
const rod=(p,m,a,b,r)=>fit(part(p,tube,m),a,b,r);
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

// The crowd's high-detail seated pose is baked. Fit it to the saddle and
// blend the motion of each knee, ankle and grip into the original vertices.
async function cityCyclist(body){
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const gltf=await loader.loadAsync('/models/people_small/m09.glb');
  const source=gltf.scene.getObjectByName('ride_hi');
  source.updateMatrixWorld(true);
  const geo=source.geometry.clone(), raw=geo.attributes.position;
  const pos=new T.Float32BufferAttribute(new Float32Array(raw.count*3),3);
  const weights=[[],[]], smooth=T.MathUtils.smoothstep;
  for(let i=0;i<pos.count;i++){
    const p=V().fromBufferAttribute(raw,i).applyMatrix4(source.matrixWorld);
    const {x,y,z}=p;
    const s=x<0?1:-1;
    const leg=1-smooth(y,.91,1.01);
    const foot=1-smooth(y,.44,.81);
    const knee=leg*(1-foot)*smooth(z,-.20,.08);
    const hand=smooth(z,.01,.38)*smooth(y,1,1.1);
    const bend=smooth(y,1.02,1.58);
    const nx=-x*(1-.22*leg)+s*hand*.096;
    const ny=.95+(y-.799)*.92-hand*.18;
    const nz=-z-.006-bend*.235-hand*.048;
    pos.setXYZ(i,nx,ny,nz);
    if(knee+foot+hand>0) weights[s>0?1:0].push({i,nx,ny,nz,knee,foot,hand});
  }
  geo.setAttribute('position',pos);
  geo.computeVertexNormals();
  const mat=source.material;
  mat.side=T.DoubleSide; mat.alphaTest=.5; mat.transparent=false; mat.depthWrite=true;
  if(mat.map) mat.map.anisotropy=16;
  const human=group(body); human.visible=false;
  const mesh=part(human,geo,mat);
  mesh.frustumCulled=false;
  oval(human,gold,0,1.842,-.105,.128,.099,.151);
  for(const s of [-1,1]) oval(human,navy,s*.05,1.896,-.105,.014,.044,.121);
  return {human,move(s,k,a,h){
    for(const w of weights[s>0?1:0]){
      pos.setXYZ(w.i,w.nx+w.hand*(h.x-s*.312),
        w.ny+w.knee*(k.y-.89)+w.foot*(a.y-.54)+w.hand*(h.y-1.09),
        w.nz+w.knee*(k.z+.13)+w.foot*(a.z+.20)+w.hand*(h.z+.49));
    }
    pos.needsUpdate=true;
  }};
}

function model(scene) {
  const root=group(scene), body=group(root), rider=group(body);
  const fork=group(body,0,0,-.55), wheels=[];
  for(const front of [false,true]){
    const wheel=group(front?fork:body,0,.34,front?0:.55);
    wheels.push(wheel);
    for(const [r,w,m] of [[.317,.023,rubber],[.289,.012,silver],[.306,.004,cream]]){
      const ring=part(wheel,new T.TorusGeometry(r,w,10,52),m);
      ring.rotation.y=Math.PI/2;
    }
    for(let j=0;j<20;j++){
      const a=j*Math.PI/10;
      rod(wheel,silver,V(j%2?.027:-.027,0,0),V(0,.29*Math.cos(a),.29*Math.sin(a)),.0018);
    }
    rod(wheel,rubber,V(-.07,0,0),V(.07,0,0),.026);
  }
  const hub=V(0,.33,.09), seat=V(0,.91,.22), neck=V(0,.83,-.48);
  for(const [a,b] of [[hub,seat],[seat,neck],[hub,neck]]) rod(body,enamel,a,b,.029);
  for(const s of [-1,1]){
    const rear=V(s*.058,.34,.55);
    rod(body,enamel,hub,rear,.014); rod(body,enamel,seat,rear,.014);
    rod(fork,enamel,V(s*.054,.34,0),V(0,.83,.07),.018);
  }
  oval(body,rubber,0,.93,.2,.105,.032,.166);
  rod(fork,silver,V(0,.8,.07),V(0,1.09,.06),.023);
  rod(fork,rubber,V(-.34,1.09,.06),V(.34,1.09,.06),.017);
  oval(fork,gold,.135,1.122,.055,.037,.032,.037);
  oval(fork,rubber,.135,1.153,.055,.009,.005,.009);
  const legs=[];
  for(const s of [-1,1]){
    const hand=V(s*.312,1.09,.06);
    rod(fork,navy,V(s*.238,1.09,.06),V(s*.405,1.09,.06),.026);
    for(let j=0;j<9;j++) {
      const x=s*(.244+j*.019);
      rod(fork,rubber,V(x,1.09,.06),V(x+s*.005,1.09,.06),.027);
    }
    rod(fork,gold,V(s*.219,1.09,.06),V(s*.237,1.09,.06),.022);
    rod(fork,silver,V(s*.218,1.09,.06),V(s*.342,1.07,-.018),.008);
    const cable=new T.CatmullRomCurve3([V(s*.22,1.09,.06),V(s*.17,.99,-.06),V(-s*.055,.91,-.07),V(0,.68,0)]);
    part(fork,new T.TubeGeometry(cable,18,.004,6),rubber);
    oval(fork,rubber,hand.x,hand.y+.013,hand.z,.056,.046,.064);
    oval(fork,enamel,hand.x,1.142,.065,.041,.009,.041);
    for(let j=0;j<4;j++) oval(fork,navy,s*(.278+j*.022),1.106,.021,.012,.028,.027);
    const elbow=V(s*.28,1.21,-.2);
    rod(rider,coral,V(s*.155,1.435,-.09),elbow,.062);
    oval(rider,coral,elbow.x,elbow.y,elbow.z,.062,.062,.062);
    const forearm=rod(body,skin,elbow,V(s*.31,1.09,-.49),.043);
    const cuff=part(body,tube,navy);
    legs.push({s,hand,elbow,forearm,cuff,thigh:part(body,tube,navy),shin:part(body,tube,skin),
      knee:oval(body,navy,0,0,0,.063,.065,.064),shoe:oval(body,cream,0,0,0,.063,.051,.132),crank:part(body,tube,silver)});
  }
  oval(rider,navy,0,1.01,.19,.174,.114,.154);
  oval(rider,coral,0,1.27,.043,.206,.315,.137).rotation.x=-.53;
  const pack=group(rider,0,1.32,.173); pack.rotation.x=-.53;
  oval(pack,navy,0,0,0,.154,.21,.078);
  oval(pack,enamel,0,-.06,.046,.126,.105,.047);
  rod(pack,cream,V(-.09,-.05,.09),V(.09,-.05,.09),.009);
  oval(rider,skin,0,1.59,-.163,.116,.15,.127);
  oval(rider,rubber,0,1.61,-.115,.122,.139,.113);
  oval(rider,gold,0,1.702,-.165,.151,.113,.184);
  for(const s of [-1,1]) oval(rider,navy,s*.061,1.77,-.16,.017,.039,.134);
  let avatar,requested=false;
  return {root,body,pose(angle,steer,chase,crankAngle){
    if(!requested){
      requested=true;
      cityCyclist(body).then(result=>{avatar=result;}).catch(error=>console.warn('Using backup cyclist',error));
    }
    if(avatar) avatar.human.visible=chase;
    rider.visible=chase && !avatar; fork.rotation.y=steer;
    for(const wheel of wheels) wheel.rotation.x=-angle;
    for(const l of legs){
      const grip=l.hand.clone().applyQuaternion(fork.quaternion).add(fork.position);
      fit(l.forearm,chase ? l.elbow : V(l.s*.395,1.16,.09),grip,.044);
      fit(l.cuff,grip.clone().lerp(l.elbow,.12),grip.clone().lerp(l.elbow,.26),.049);
      const a=crankAngle+(l.s<0?Math.PI:0);
      const hip=V(l.s*.106,1,.19), ankle=V(l.s*.134,.41+.163*Math.cos(a),.09-.163*Math.sin(a));
      const line=ankle.clone().sub(hip);
      const knee=hip.clone().lerp(ankle,.5).addScaledVector(V(0,-line.z,line.y).normalize(),Math.sqrt(Math.max(0,.403**2-line.lengthSq()/4)));
      for(const item of [l.thigh,l.shin,l.knee,l.shoe]) item.visible=!avatar;
      l.forearm.visible=l.cuff.visible=!chase || !avatar;
      if(avatar && chase) avatar.move(l.s,knee,ankle,grip);
      fit(l.thigh,hip,knee,.071); fit(l.shin,knee,ankle,.047); l.knee.position.copy(knee);
      l.shoe.position.copy(ankle); l.shoe.position.z-=.04;
      fit(l.crank,hub,ankle.clone().add(V(0,-.07,0)),.013);
    }
  }};
}

export function makeRide(scene,camera,controls) {
  const bike=model(scene);
  bike.root.visible=false;
  const panel=document.createElement('div');
  panel.id='ride';
  panel.innerHTML=`<div class="bearing"></div>
    <div class="dial"><b>0</b><small>KM/H</small></div>
    <div class="tools"><button id="perspective">Chase cam</button><button id="reverse">Turn around</button></div>
    <div class="drive"><button data-ride="left" aria-label="Steer left">◀</button>
    <button data-ride="right" aria-label="Steer right">▶</button>
    <button data-ride="stop">Brake</button><button data-ride="go">Pedal</button></div>
    <div class="guide">W pedal · S brake · A D steer · Space stop</div>`;
  document.body.append(panel);
  const speed=panel.querySelector('b'), bearing=panel.querySelector('.bearing'), dial=panel.querySelector('.dial');
  const held=new Map(), touches=new Map();
  let active=false,chase=false,z=510,dir=-1,v=0,angle=0,crankAngle=0,offset=0,steer=0,lean=0;
  const keys={KeyW:'go',ArrowUp:'go',KeyS:'stop',ArrowDown:'stop',Space:'stop',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right'};
  const clear=()=>{held.clear();touches.clear();};
  addEventListener('blur',()=>{clear();v=0;});
  addEventListener('keydown',e=>{
    if(!active || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]') || !keys[e.code]) return;
    if(e.code==='Space' && e.target.matches('button:focus-visible')) return;
    e.preventDefault(); e.stopImmediatePropagation(); if(keys[e.code]==='stop'){held.delete('KeyW');held.delete('ArrowUp');} held.set(e.code,performance.now());
  },true);
  addEventListener('keyup',e=>held.delete(e.code),true);
  for(const b of panel.querySelectorAll('[data-ride]')){
    b.onpointerdown=e=>{e.preventDefault(); b.setPointerCapture(e.pointerId); touches.set(e.pointerId,b.dataset.ride);};
    b.onlostpointercapture=b.onpointercancel=b.onpointerup=e=>touches.delete(e.pointerId);
  }
  const down=action=>[...held.keys()].some(k=>keys[k]===action)||[...touches.values()].includes(action);
  const reverse=()=>{clear();dir*=-1;steer=lean=v=0;};
  panel.querySelector('#reverse').onclick=reverse;
  panel.querySelector('#perspective').onclick=e=>{
    chase=!chase; e.currentTarget.textContent=chase?'First person':'Chase cam';
  };
  const centre=q=>shoreAt(q)+5.2;
  return {
    set(on){
      if(active===on) return;
      active=on; clear(); v=steer=lean=0;
      controls.enabled=!on;
      bike.root.visible=on;
      document.body.classList.toggle('cycling',on);
    },
    update(dt){
      if(document.querySelector('dialog[open]')){clear();v=0;}
      for(const [key,last] of held) if(performance.now()-last>1600) held.delete(key);
      const brake=down('stop'), pedal=down('go');
      const accel=brake?-6.8:pedal?2.8-.037*v*v:-.42-.023*v*v;
      v=T.MathUtils.clamp(v+dt*accel,0,8.5);
      const input=Number(down('right'))-Number(down('left'));
      steer=T.MathUtils.damp(steer,input,8,dt);
      const slope=(centre(z+2)-centre(z-2))/4;
      const side=steer*.42, travel=v*dt/Math.hypot(1,slope+side);
      const next=z+dir*travel;
      offset=T.MathUtils.clamp(offset-dir*side*travel,-1.27,1.27);
      z=T.MathUtils.clamp(next,421,729);
      if(next!==z) reverse();
      angle+=v*dt/.34;
      if(pedal && !brake) crankAngle+=v*dt/.82;
      const yaw=Math.atan(slope)+(dir>0?Math.PI:0)-steer*.28;
      lean=T.MathUtils.damp(lean,-steer*v*.018,6,dt);
      bike.root.position.set(centre(z)+offset,.105,z);
      bike.root.rotation.y=yaw; bike.body.rotation.z=lean;
      bike.pose(angle,-steer*.19,chase,crankAngle);
      const bob=.012*Math.sin(angle*.92)*Math.min(1,v/3);
      const local=(x,y,d)=>V(x,y,d).applyQuaternion(bike.root.quaternion).add(bike.root.position);
      camera.position.copy(chase?local(0,2.12,3.65):local(-lean*.85,1.56+bob,.16));
      controls.target.copy(chase?local(0,1.01,-1.9):local(-lean*.85,-.76,-9));
      camera.lookAt(controls.target);
      camera.rotateZ(lean*.3);
      speed.textContent=Math.round(v*3.6);
      dial.style.setProperty('--arc',v/8.5*268+'deg');
      const heading=(360-Math.round(yaw*180/Math.PI))%360;
      bearing.textContent=['N','NE','E','SE','S','SW','W','NW'][Math.round(heading/45)%8]+'   ·   '+heading+'°   /   Riverside';
    }
  };
}
