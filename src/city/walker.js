import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { shoreAt, roadAt } from './layout.js';

async function loadWalker(root) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const {scene} = await loader.loadAsync('/models/people_small/m09.glb');
  scene.updateMatrixWorld(true);
  // Unpack each pose in metres before interpolating. The packed scales differ.
  function pose(name) {
    const src = scene.getObjectByName(name + '_hi');
    const geo = src.geometry.clone();
    for (const key of ['position','normal']) {
      const attr = geo.attributes[key];
      const dst = new T.Float32BufferAttribute(new Float32Array(attr.count*3),3);
      for(let i=0;i<attr.count;i++) dst.setXYZ(i,attr.getX(i),attr.getY(i),attr.getZ(i));
      geo.setAttribute(key,dst);
    }
    geo.applyMatrix4(src.matrixWorld);
    geo.computeBoundingBox();
    geo.translate(0,-geo.boundingBox.min.y,0);
    return geo;
  }
  const mat = scene.getObjectByName('walk0_hi').material;
  mat.transparent=false; mat.alphaTest=.5; mat.side=T.DoubleSide;
  if(mat.map) mat.map.anisotropy=16;
  const frames=Array.from({length:8},(_,i)=>pose('walk'+i));
  const geo=frames[0].clone();
  for(const key of ['position','normal']) geo.morphAttributes[key]=frames.map(f=>f.attributes[key]);
  const moving=new T.Mesh(geo,mat), idle=new T.Mesh(pose('stand'),mat);
  for(const mesh of [moving,idle]){
    mesh.castShadow=true; mesh.receiveShadow=true; mesh.userData.noShrink=true;
    root.add(mesh);
  }
  return (phase,walking)=>{
    idle.visible=!walking; moving.visible=walking;
    const f=Math.floor(phase), w=moving.morphTargetInfluences;
    w.fill(0); w[f]=1-(phase-f); w[(f+1)%8]=phase-f;
  };
}

export function makeWalker(scene,camera,controls,canvas) {
  const player=new T.Group();
  scene.add(player);
  player.visible=false;
  player.position.set(shoreAt(510)+5.2,.11,510);
  let yaw=-.22, pitch=.23, phase=0, speed=0, drag, animate, loading=false;
  player.rotation.y=yaw+Math.PI;
  canvas.addEventListener('pointerdown',e=>{
    if(!player.visible) return;
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};
  });
  canvas.addEventListener('pointermove',e=>{
    if(!player.visible || drag?.id!==e.pointerId) return;
    yaw-=(e.clientX-drag.x)*.005;
    pitch=T.MathUtils.clamp(pitch+(e.clientY-drag.y)*.004,.04,.85);
    drag.x=e.clientX; drag.y=e.clientY;
  });
  canvas.addEventListener('lostpointercapture',()=>{drag=null;});
  const aim=new T.Vector3(), desired=new T.Vector3();
  return {
    get active(){return player.visible;},
    set(active){
      player.visible=active; drag=null; speed=0;
      if(active){
        controls.enabled=false;
        if(!loading){
          loading=true;
          loadWalker(player).then(fn=>{animate=fn;}).catch(error=>{loading=false;console.error(error);});
        }
      }
    },
    update(dt,keys){
      const p=player.position;
      yaw+=(keys.has('ArrowLeft')-keys.has('ArrowRight'))*dt*2;
      const f=keys.has('KeyW')-keys.has('KeyS'), r=keys.has('KeyD')-keys.has('KeyA');
      const length=Math.hypot(f,r);
      const pace=keys.has('ShiftLeft')||keys.has('ShiftRight')?3.25:1.65;
      speed=T.MathUtils.damp(speed,length?pace:0,14,dt);
      const dx=(r*Math.cos(yaw)-f*Math.sin(yaw))/Math.max(1,length);
      const dz=(-f*Math.cos(yaw)-r*Math.sin(yaw))/Math.max(1,length);
      const x=p.x,z=p.z;
      const nz=T.MathUtils.clamp(z+dz*dt*speed,419,731);
      const nx=T.MathUtils.clamp(x+dx*dt*speed,shoreAt(nz)+2.9,roadAt(nz)-9.7);
      if(Math.hypot(nx-28.5,nz-545.5)>6.9){p.x=nx;p.z=nz;}
      const travelled=Math.hypot(p.x-x,p.z-z);
      if(length){
        const delta=Math.atan2(dx,dz)-player.rotation.y;
        player.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-16*dt));
      }
      p.y=Math.hypot(p.x-28.5,p.z-545.5)<15.6?.21:.105;
      phase=(phase+travelled*8/1.48)%8;
      animate?.(phase,travelled>.00001);
      aim.copy(p); aim.y+=1.07;
      desired.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
      desired.multiplyScalar(3.95).add(aim);
      if(dt===0) camera.position.copy(desired);
      else camera.position.lerp(desired,1-Math.exp(-12*dt));
      controls.target.copy(aim);
      camera.lookAt(aim);
    }
  };
}
