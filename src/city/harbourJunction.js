// Hàm Nghi meets Tôn Đức Thắng. The map uses overlapping 18 m ribbons.
// Mark the outside envelope, leaving turns open across the junction.
import * as THREE from 'three';
import { box, cyl, ball, merge, mesh, instances } from './kit.js';
import { MAT } from './materials.js';
import { shrub, leafMaterial, shadeTree, plant } from './plants.js';
import { glowAtNight } from './paint.js';
import { wornPaint } from './roadwear.js';

export function harbourJunction(map) {
  const group = new THREE.Group(), stone = [], white = [], gold = [], metal = [];
  const red = [], green = [], bushes = [], trees = [];
  const band = (list, x, z, X, Z, width = .16, y = .316, height = .012, colour = 0xe9e6da) =>
    list.push(box(width,height,Math.hypot(X-x,Z-z),colour,(x+X)/2,y,(z+Z)/2,Math.atan2(X-x,Z-z)));
  const kerb = (x,z,X,Z) => band(stone,x,z,X,Z,.32,.27,.32,0xbeb8a8);
  // Main boulevard. Keep six travel lanes, a low planted separator and
  // a generous opening in front of the crosswalk.
  const mid = x => 1028.8 + (x+380)*.045;
  for (let x=-510;x<-380;x+=2) {
    const z=mid(x), Z=mid(x+2);
    for (const s of [-1,1]) {
      if(s>0) kerb(x,z+s*21,x+2,Z+s*21);   // the north side is a planted strip now (hamNghi.js)
      band(white,x,z+s*(s>0?20.48:16.3),x+2,Z+s*(s>0?20.48:16.3));
      band(gold,x,z+s*2.25,x+2,Z+s*2.25,.15,.317,.012,0xe4b34b);
      kerb(x,z+s*1.7,x+2,Z+s*1.7);
      for (const lane of s<0?[6.8,11.4]:[6.8,11.4,16]) if ((x+510)%10<4)
        band(white,x,z+s*lane,x+2,Z+s*lane);
    }
    band(stone,x,z,x+2,Z,3.2,.29,.32,0x628238);
    for(const side of [-.85,.85]) bushes.push({x:x+1,y:.44,z:z+side,s:1.05,ry:x});
    if((x+510)%14===0) trees.push({x:x+1,z,y:.44,s:.79,ry:x});
  }
  for (const x of [-510,-380]) {
    stone.push(cyl(1.84,1.84,.44,0xbeb8a8,x,.21,mid(x),24),cyl(1.56,1.56,.08,0x637739,x,.45,mid(x),24));
    bushes.push({x,z:mid(x),y:.47,s:1.35});
  }
  // Pedestrian approaches at the three mouths. Keep stripes out of turns.
  for(let i=0;i<36;i++){
    const z=1009.4+i*1.1;
    band(white,-377.8,z,-373.6,z,.54);
  }
  band(white,-379.4,1031,-379.4,1048.5,.4);
  for(let i=0;i<26;i++){
    const x=-365.8+i*1.1,z=1004.4+.09*(x+352);
    band(white,x+.18,z-2,x-.18,z+2,.56);
  }
  // Face the harbour crossing with a flush kerb opening and short edge lines.
  band(white,-336.75,991.5,-337.59,1002.13);
  for (const [x,z,X,Z] of [[-336.69,995,-337.35,1003.1],[-337.7,1008.4,-338.04,1013.1]]) {
    kerb(x,z,X,Z);
    band(stone,x+.14,z,X+.14,Z,.27,.335,.07,0x9b9989);
  }
  metal.push(box(.32,.018,.94,0x313438,-337.66,.314,1009.47,-.082));
  for (let i=0;i<8;i++) metal.push(box(.28,.023,.036,0x6c6d63,-337.66,.322,1009.04+i*.12,-.082));
  // Kerb and painted guidance around the eastern slip road.
  const slip = [...map.roads[506].pts.slice().reverse(),...map.roads[1775].pts.slice().reverse().slice(1)];
  for (let i=1;i<slip.length;i++){
    const [x,z]=slip[i-1], [X,Z]=slip[i];
    band(white,x+8.45,z,X+8.45,Z);
    kerb(x+9,z,X+9,Z);
    if (i>1) for(const dx of [-3,3]) band(white,x+dx,z,(x+X)/2+dx,(z+Z)/2);
  }
  // City-bound arc, with dashed dividers along the curve.
  const way=map.roads[124].pts;
  for(let i=2;i<way.length-1;i++){
    const [x,z]=way[i-1], [X,Z]=way[i], len=Math.hypot(X-x,Z-z);
    const ux=(X-x)/len, uz=(Z-z)/len;
    const seg=(off,t,end,list,w)=>band(list,x+uz*off+ux*t,z-ux*off+uz*t,x+uz*off+ux*end,z-ux*off+uz*end,w);
    for(const s of [-1,1]){
      seg(8.5*s,0,len,white,.16);
      for(let j=0;j<len;j+=9) seg(3*s,j,Math.min(j+3,len),white,.16);
    }
  }
  // Drain slots sit inside the gutter, behind the continuous white line.
  for(let z=730;z<1000;z+=19){
    if(Math.abs(z-787)<6) continue;
    const x=-319.4-(z-787.6)*.082-.24;
    metal.push(box(.36,.021,.88,0x363a3b,x,.306,z,-.082));
    for(let j=-4;j<=4;j++) metal.push(box(.33,.024,.027,0x83847d,x-j*.007,.32,z+j*.088,-.082));
  }
  // Signal heads facing the incoming traffic.
  for (const [x,z,ry,go] of [[-336.2,1009.2,Math.PI,true],[-369.1,1005,Math.PI,true],[-379,1051,-Math.PI/2,false],[-379,1006,-Math.PI/2,false]]) {
    metal.push(cyl(.092,.14,4.7,0x394543,x,2.56,z,12),cyl(.205,.25,.52,0x243536,x,.5,z,12),
      box(.55,1.48,.36,0x202e31,x,4.18,z,ry));
    for(let i=0;i<3;i++){
      const y=4.63-i*.45;
      const lens=go && i===2 ? green : !go && i===0 ? red : metal;
      lens.push(ball(.172,lens===metal?0x142225:0xffffff,x+.17*Math.sin(ry),y,z+.17*Math.cos(ry),1));
      metal.push(box(.42,.055,.4,0x273437,x+.3*Math.sin(ry),y+.18,z+.3*Math.cos(ry),ry));
    }
  }
  const markings = wornPaint(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.86}),{wear:.6,seed:78});
  group.add(mesh(merge([...white,...gold]),markings,false),mesh(merge(stone),MAT.stone()),
    mesh(merge(metal)),instances(shrub(820,[0x467529,0x799d36]),leafMaterial,bushes,false),
    plant(shadeTree(821,[0x427433,0x82aa42]),trees));
  for(const [lights,colour] of [[red,0xff3523],[green,0x20e68c]])
    group.add(mesh(merge(lights),glowAtNight(new THREE.MeshStandardMaterial({color:colour}),colour,1.4),false));
  return group;
}
