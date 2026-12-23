import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Radii and dimensions are in unscaled phone pixels, matching the HTML hit targets.
function outline(w,h,r) {
  const s = new T.Shape(), x=w/2-r, y=h/2-r;
  s.absarc(x,y,r,0,Math.PI/2);
  s.absarc(-x,y,r,Math.PI/2,Math.PI);
  s.absarc(-x,-y,r,Math.PI,1.5*Math.PI);
  s.absarc(x,-y,r,1.5*Math.PI,2*Math.PI);
  s.closePath();
  return s;
}

export function handset(scene,grain) {
  const metal = new T.MeshStandardMaterial({color:0x92999f,metalness:.84,roughness:.27,bumpMap:grain,bumpScale:.025});
  const seal = new T.MeshStandardMaterial({color:0x07090e,roughness:.58,metalness:.52});
  const lens = new T.MeshStandardMaterial({color:0x18274b,metalness:.45,roughness:.14});
  const mask = new T.MeshBasicMaterial({colorWrite:false});
  const glass = new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{
      halfSize:{value:new T.Vector2()}, sun:{value:new T.Vector3()},
      tint:{value:new T.Color()}, daylight:{value:1}, tilt:{value:new T.Vector2()}
    },
    vertexShader:`
      varying vec2 p;
      void main(){
        p=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 p;
      uniform vec2 halfSize,tilt;
      uniform vec3 tint,sun;
      uniform float daylight;
      void main(){
        // Signed distance to the curved perimeter. Roll the normal at the lip.
        vec2 q=abs(p)-halfSize+36.;
        vec2 rim=max(q,0.);
        float edge=smoothstep(32.,36.,length(rim));
        vec3 n=normalize(vec3(tilt+p*.00024+sign(p)*rim*.014*edge,1.));
        vec3 eye=normalize(vec3(-p,630.));
        vec3 ray=reflect(-eye,n);
        float fresnel=.035+.965*pow(1.-max(dot(n,eye),0.),5.);
        float sky=smoothstep(-.35,.58,ray.y);
        float cloud=exp(-pow(abs(ray.x-.38*ray.y+.18),2.)*38.);
        float glint=pow(max(dot(ray,sun),0.),50.);
        // Soft breaks in the reflected sky suggest distant buildings.
        float u=ray.x*7.+sun.x*2.;
        float roof=fract(sin(floor(u)*12.91)*713.1)*.34-.22;
        float gap=smoothstep(.0,.05,fract(u))*(1.-smoothstep(.95,1.,fract(u)));
        float skyline=1.-gap*(1.-smoothstep(roof-.025,roof+.025,ray.y));
        float streak=exp(-pow(abs(ray.x-.38*ray.y+.29),2.)*650.);
        float light=daylight*((.38*sky+.72*cloud+.21*streak)*(.37+.63*skyline)+glint);
        float a=min(.19,fresnel+light*.105)+edge*.32;
        gl_FragColor=vec4(mix(vec3(.36,.47,.63),tint,.68)+vec3(glint*.23),a);
        #include <colorspace_fragment>
      }`
  });
  const body=new T.Group();
  scene.add(body);
  function add(g,m,x,y,z) {
    const mesh=new T.Mesh(g,m);
    mesh.position.set(x,y,z);
    body.add(mesh);
    return mesh;
  }
  function resize(w,h) {
    for(const m of body.children) m.geometry.dispose();
    body.clear();
    body.position.y=h/2;
    const slab=(width,height,r,depth,b)=>new T.ExtrudeGeometry(outline(width,height,r),{
      depth,bevelSize:b,bevelThickness:b,bevelSegments:4,curveSegments:12
    });
    // Write only depth inside the display. The browser composites the live HTML
    // through this opening, while the lens and reflective cover sit above it.
    add(new T.ShapeGeometry(outline(w-15,h-15,34),12),mask,0,0,3).renderOrder=-1;
    add(slab(w-3,h-3,41,13,2.6),metal,0,0,-16);
    add(slab(w-8,h-8,38,2,1.25),seal,0,0,-1);
    glass.uniforms.halfSize.value.set(w/2-5,h/2-5);
    add(slab(w-12,h-12,35,1,1),glass,0,0,4);
    for(const [side,offset,len] of [[-1,90,23],[-1,121,23],[1,113,37]]) {
      add(new RoundedBoxGeometry(5,len,6,3,2),metal,side*(w/2+1.4),h/2-offset,-7);
    }
    for(const side of [-1,1]) for(const end of [-1,1]) {
      add(new T.BoxGeometry(3.1,2,12),seal,side*(w/2-.3),end*(h/2-47),-9);
    }
    const y=h/2-23;
    add(slab(70,15,7.4,.5,.8),seal,0,y,3.2);
    add(new T.SphereGeometry(3.6,24,12),lens,25,y,4).scale.z=.36;
    add(new RoundedBoxGeometry(30,1.6,1,2,.7),seal,0,h/2-5,3);
  }
  function light(key,sky,lean,pitch) {
    const u=glass.uniforms;
    u.sun.value.copy(key.position).normalize();
    u.tint.value.copy(sky.color).lerp(key.color,.38);
    u.daylight.value=Math.min(1,key.intensity/2.7);
    u.tilt.value.set(-.065+lean*.2+key.position.x*.085,.105+pitch*.65);
  }
  return {resize,light};
}
