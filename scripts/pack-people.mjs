// Repack the people models with finer-than-visible rounding: positions to 14 bits (about 0.05 mm), light directions to 10 bits (0.23 degrees).
// Everything else is copied byte for byte. No package needed: the encoder is below and is checked with three's own decoder.
// Run: node scripts/pack-people.mjs in.glb out.glb 10 14   (then raise PACKED in src/city/people.js, browsers keep models for a year)
import fs from 'node:fs';import zlib from 'node:zlib';
const {MeshoptDecoder:D}=await import(process.cwd()+'/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js');await D.ready;
// EXT_meshopt_compression mode ATTRIBUTES (codec v0)
export function enc(src,count,stride){const out=[0xa0];const maxB=Math.min(256,Math.floor(8192/stride)&~15);const last=src.slice(0,stride);
 for(let o=0;o<count;o+=maxB){const n=Math.min(maxB,count-o),pad=(n+15)&~15;for(let k=0;k<stride;k++){const d=new Uint8Array(pad);let p=last[k];for(let i=0;i<n;i++){const v=src[(o+i)*stride+k],x=(v-p)&255;d[i]=((x&128)?((~(x<<1))&255):((x<<1)&255));p=v}last[k]=p;
  const G=pad/16,h=new Array((G+3)>>2).fill(0),body=[];for(let g=0;g<G;g++){const q=d.subarray(g*16,g*16+16);let best=3,bs=16;if(q.every(v=>!v)){best=0}else for(const[m,b]of[[1,2],[2,4]]){const s=(1<<b)-1;let z=2*b;for(const v of q)if(v>=s)z++;if(z<bs){bs=z;best=m}}
   h[g>>2]|=best<<((g&3)*2);if(best===3)body.push(...q);else if(best){const b=best===1?2:4,s=(1<<b)-1,ex=[];for(let i=0;i<16;i+=8/b){let y=0;for(let c=0;c<8/b;c++){const v=q[i+c];y=(y<<b)|(v>=s?s:v);if(v>=s)ex.push(v)}body.push(y)}body.push(...ex)}}
  for(const v of h)out.push(v);for(const v of body)out.push(v)}}
 const t=Math.max(32,stride);for(let i=stride;i<t;i++)out.push(0);for(let i=0;i<stride;i++)out.push(src[i]);return Buffer.from(out)}
export function repack(file,NB=10,PB=14){const b=fs.readFileSync(file),jn=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+jn)),bin=b.subarray(28+jn);
 const use=new Map();for(const m of j.meshes)for(const p of m.primitives)for(const[k,a]of Object.entries(p.attributes)){const v=j.accessors[a].bufferView;(use.get(v)??use.set(v,new Set()).get(v)).add(k)}
 let maxN=0,maxP=0;const parts=[];let off=0;const put=x=>{const p=(4-off%4)%4;if(p){parts.push(Buffer.alloc(p));off+=p}const o=off;parts.push(x);off+=x.length;return o};
 j.bufferViews.forEach((v,i)=>{const e=v.extensions?.EXT_meshopt_compression;if(!e){v.byteOffset=put(bin.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength));return}
  const s=bin.subarray(e.byteOffset??0,(e.byteOffset??0)+e.byteLength);const k=use.get(i),kind=k?.size===1?[...k][0]:null;let data=s;
  if((kind==='POSITION'||kind==='NORMAL')&&e.byteStride===8&&!((e.filter??'NONE')!=='NONE')){const raw=new Uint8Array(e.count*8);D.decodeGltfBuffer(raw,e.count,8,s,e.mode,e.filter);const A=new Int16Array(raw.buffer),Q=new Int16Array(A.length);
   if(kind==='POSITION'){const st=1<<(16-PB);for(let n=0;n<A.length;n++)Q[n]=n%4===3?0:Math.max(-32767,Math.min(32767,Math.round(A[n]/st)*st));
     // store the small numbers and let the scale of the node carry the step
     for(let n=0;n<A.length;n++)maxP=Math.max(maxP,n%4===3?0:Math.abs(A[n]-Q[n]));data=enc(new Uint8Array(Q.buffer),e.count,8)}
   else{const one=(1<<(NB-1))-1;for(let n=0;n<e.count;n++){let x=A[n*4],y=A[n*4+1],z=A[n*4+2];const l=Math.abs(x)+Math.abs(y)+Math.abs(z)||1;x/=l;y/=l;if(z<0){const X=(1-Math.abs(y))*(x>=0?1:-1),Y=(1-Math.abs(x))*(y>=0?1:-1);x=X;y=Y}Q[n*4]=Math.round(x*one);Q[n*4+1]=Math.round(y*one);Q[n*4+2]=one}
     data=enc(new Uint8Array(Q.buffer),e.count,8);const t=new Uint8Array(e.count*8);D.decodeGltfBuffer(t,e.count,8,data,'ATTRIBUTES','OCTAHEDRAL');const T=new Int16Array(t.buffer);
     for(let n=0;n<e.count;n++){const a=[0,1,2].map(c=>A[n*4+c]),c=[0,1,2].map(q=>T[n*4+q]);const dot=a.reduce((s,v,i)=>s+v*c[i],0)/(Math.hypot(...a)*Math.hypot(...c));maxN=Math.max(maxN,Math.acos(Math.min(1,dot))*57.2958)}e.filter='OCTAHEDRAL'}
   if(kind==='POSITION'){const t=new Uint8Array(e.count*8);D.decodeGltfBuffer(t,e.count,8,data,'ATTRIBUTES','NONE');if(Buffer.compare(Buffer.from(t.buffer),Buffer.from(Q.buffer)))throw new Error('round trip failed')}}
  e.byteOffset=put(data);e.byteLength=data.length});
 j.buffers[0].byteLength=off;let js=Buffer.from(JSON.stringify(j));js=Buffer.concat([js,Buffer.alloc((4-js.length%4)%4,32)]);let B=Buffer.concat(parts);B=Buffer.concat([B,Buffer.alloc((4-B.length%4)%4)]);
 const H=Buffer.alloc(20);H.write('glTF');H.writeUInt32LE(2,4);H.writeUInt32LE(28+js.length+B.length,8);H.writeUInt32LE(js.length,12);H.write('JSON',16);const h2=Buffer.alloc(8);h2.writeUInt32LE(B.length);h2.write('BIN\0',4);
 return {glb:Buffer.concat([H,js,h2,B]),maxN,maxP,before:b}}
if(process.argv[2]){const [f,o,nb,pb]=process.argv.slice(2);const br=x=>zlib.brotliCompressSync(x,{params:{[zlib.constants.BROTLI_PARAM_QUALITY]:5}}).length;const r=repack(f,+nb||10,+pb||14);if(o!=='-')fs.writeFileSync(o,r.glb);const mb=n=>(n/1e6).toFixed(2);
 console.log(f.split('/').pop(),'normals',nb,'positions',pb,'| file',mb(r.before.length),'->',mb(r.glb.length),'| download',mb(br(r.before)),'->',mb(br(r.glb)),'| largest normal change',r.maxN.toFixed(2)+'deg','largest move',r.maxP,'steps')}
