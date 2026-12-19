import * as T from 'three';
// Two dynamic batches: solid anime cel-ink facets and additive luminous energy. No per-particle meshes.
const colors=new Map();
const {sin,cos,PI,abs,max}=Math;
const TAU=PI*2;
const hash=i=>{const n=sin(i*78.233+12.71)*43758.5453;return n-Math.floor(n)};
const vertexShader=`
 attribute vec4 ink;
 attribute vec2 falloff;
 varying vec4 vInk;
 varying vec2 vFall;
 void main(){
  vInk=ink;vFall=falloff;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`;
const fragmentShader=`
 varying vec4 vInk;
 varying vec2 vFall;
 void main(){
  float d2=dot(vFall,vFall);
  float alpha=max(0.,1.-d2);
  // Crisp anime luminous core with smooth outer aura. Solid triangles keep vFall=(0,0) -> alpha=1.
  float soft=alpha*alpha;
  float core=soft*soft;
  vec3 col=mix(vInk.rgb, vec3(1.0), core*0.28*step(0.001, d2));
  gl_FragColor=vec4(col, vInk.a*soft*(.52+.48*core));
  #include <colorspace_fragment>
 }`;
class Batch{
 constructor(scene,light){
  this.max=36864;
  this.geo=new T.BufferGeometry();
  const attr=(key,n)=>{
   const a=new T.BufferAttribute(new Float32Array(this.max*n),n);
   this.geo.setAttribute(key,a.setUsage(T.DynamicDrawUsage));return a;
  };
  this.xyz=attr('position',3);this.ink=attr('ink',4);this.uv=attr('falloff',2);
  const mat=new T.ShaderMaterial({vertexShader,fragmentShader,side:T.DoubleSide,transparent:true,
    blending:light?T.AdditiveBlending:T.NormalBlending,depthWrite:false});
  mat.forceSinglePass=true;
  this.mesh=new T.Mesh(this.geo,mat);this.mesh.name=light?'Luz':'Facetas';
  this.mesh.frustumCulled=false;this.mesh.visible=false;this.mesh.renderOrder=light?5:4;
  this.n=0;scene.add(this.mesh);
 }
 put(x,y,z,color,alpha,u=0,v=0){
  if(this.n>=this.max)return;
  if(!colors.has(color))colors.set(color,new T.Color(color));
  const c=colors.get(color),i=this.n++;
  this.xyz.setXYZ(i,x,y,z);this.ink.setXYZW(i,c.r,c.g,c.b,alpha);this.uv.setXY(i,u,v);
 }
 tri(a,b,c,col,alpha){
  if(this.n+3>this.max)return;
  this.put(...a,col,alpha);this.put(...b,col,alpha);this.put(...c,col,alpha);
 }
 quad(a,b,c,d,col,alpha){
  if(this.n+6>this.max)return;
  this.tri(a,b,c,col,alpha);this.tri(c,d,a,col,alpha);
 }
 end(){
  this.mesh.visible=this.n>0;
  this.geo.setDrawRange(0,this.n);
  if(this.n)for(const a of [this.xyz,this.ink,this.uv]){
   a.clearUpdateRanges();a.addUpdateRange(0,this.n*a.itemSize);a.needsUpdate=true;
  }
 }
 dispose(){this.mesh.removeFromParent();this.mesh.material.dispose();this.geo.dispose()}
}
export class Brush{
 constructor(scene,height=()=>0){
  this.base=new Batch(scene,false);this.lit=new Batch(scene,true);
  this.height=height;
  this.right=new T.Vector3();this.up=new T.Vector3();this.view=new T.Vector3();
 }
 begin(camera){
  this.base.n=this.lit.n=0;
  camera.updateMatrixWorld();
  this.right.setFromMatrixColumn(camera.matrixWorld,0);
  this.up.setFromMatrixColumn(camera.matrixWorld,1);
  this.view.setFromMatrixColumn(camera.matrixWorld,2);
 }
 end(){this.base.end();this.lit.end()}
 dispose(){this.base.dispose();this.lit.dispose()}
 glow(x,y,z,r,color,alpha,ratio=1){
  if(alpha<.005||r<.001||this.lit.n+6>this.lit.max)return;
  const a=this.right,b=this.up;
  for(let i=0;i<6;i++){
   const u=i===0||i===4||i===5?-1:1,v=i===0||i===1||i===5?-1:1;
   this.lit.put(x+r*(a.x*u+b.x*v*ratio),y+r*(a.y*u+b.y*v*ratio),z+r*(a.z*u+b.z*v*ratio),color,alpha,u,v);
  }
 }
 // Crisp 4-point camera-facing anime diamond / sparkle
 diamond(x,y,z,rx,ry,col,alpha,rot=0,lit=true){
  const batch=lit?this.lit:this.base;
  if(alpha<.005||rx<.001||ry<.001||batch.n+6>batch.max)return;
  const a=this.right,b=this.up,cr=cos(rot),sr=sin(rot);
  const ux=(a.x*cr+b.x*sr)*rx, uy=(a.y*cr+b.y*sr)*rx, uz=(a.z*cr+b.z*sr)*rx;
  const vx=(-a.x*sr+b.x*cr)*ry, vy=(-a.y*sr+b.y*cr)*ry, vz=(-a.z*sr+b.z*cr)*ry;
  batch.quad(
   [x+vx,y+vy,z+vz],
   [x+ux,y+uy,z+uz],
   [x-vx,y-vy,z-vz],
   [x-ux,y-uy,z-uz],
   col,alpha
  );
 }
 // Iconic anime 4-point lens-flare starburst
 star(x,y,z,r,c,a=1){
  if(a<.005||r<.001)return;
  this.glow(x,y,z,r*1.55,c,a*.58);
  this.diamond(x,y,z,r*1.45,r*.12,c,a*.85,0,true);
  this.diamond(x,y,z,r*.12,r*1.45,c,a*.85,0,true);
  this.diamond(x,y,z,r*.98,r*.065,0xffffff,a,0,true);
  this.diamond(x,y,z,r*.065,r*.98,0xffffff,a,0,true);
  this.diamond(x,y,z,r*.55,r*.05,0xfff9e2,a*.65,PI*.25,true);
  this.diamond(x,y,z,r*.05,r*.55,0xfff9e2,a*.65,PI*.25,true);
 }
 line(x,y,z,u,v,w,r,col,alpha=1,taper=1,lit=false){
  const batch=lit?this.lit:this.base;
  if(alpha<.005||r<.0001||batch.n+6>batch.max)return;
  const d=this.view;
  let ax=(v-y)*d.z-(w-z)*d.y,ay=(w-z)*d.x-(u-x)*d.z,az=(u-x)*d.y-(v-y)*d.x;
  const f=r/(Math.hypot(ax,ay,az)||1);ax*=f;ay*=f;az*=f;
  batch.quad([x-ax,y-ay,z-az],[x+ax,y+ay,z+az],[u+ax*taper,v+ay*taper,w+az*taper],[u-ax*taper,v-ay*taper,w-az*taper],col,alpha);
 }
 // Height is relative to the terrain at each vertex. Helices rise along the arc.
 arc(x,z,y,r,width,col,alpha,start=0,sweep=TAU,rise=0,n=44,taper=false,lit=false){
  const batch=lit?this.lit:this.base;
  if(alpha<.005||r<=0||batch.n+6*n>batch.max)return;
  let a,b;
  for(let i=0;i<=n;i++){
   const k=i/n,ang=start+k*sweep,s=sin(ang),c=cos(ang),w=width*(taper?sin(k*PI)**.62:1);
   const X=x+r*s,Z=z+r*c,Y=this.height(X,Z)+y+rise*k;
   const p=[X-w*s,Y,Z-w*c],q=[X+w*s,Y+abs(rise)*w*.43,Z+w*c];
   if(i)batch.quad(a,b,q,p,col,alpha);
   a=p;b=q;
  }
 }
 // True 3D Anime Crescent Slash: inked contrast outer edge + blazing luminous crescent + hot white core
 slash(x,z,y,r,width,col,core,alpha,start,sweep,rise=0,tilt=0,n=28){
  if(alpha<.005||r<=0)return;
  const baseY=this.height(x,z)+y;
  const ct=cos(tilt),st=sin(tilt);
  const paintRibbon=(batch,radScale,wScale,c,a)=>{
   if(batch.n+6*n>batch.max)return;
   let pa,pb;
   for(let i=0;i<=n;i++){
    const k=i/n,ang=start+k*sweep;
    // Asymmetric anime crescent profile: sharp tip at head, long sweeping tail
    const prof=sin(k*PI)**.58*(.35+.65*k);
    const w=width*wScale*prof,R=r*radScale;
    const s=sin(ang),cs=cos(ang);
    // Tilt the slash plane along the mid-swing axis
    const mid=start+sweep*.5,rel=ang-mid;
    const tiltY=sin(rel)*r*st*0.55;
    const cx=x+R*s, cz=z+R*cs, cy=baseY+rise*(k-.5)+tiltY;
    const tx=s*ct, tz=cs*ct, ty=st*sin(rel)*0.35;
    const p=[cx-w*tx,cy-w*ty,cz-w*tz],q=[cx+w*tx,cy+w*ty,cz+w*tz];
    if(i)batch.quad(pa,pb,q,p,c,a);
    pa=p;pb=q;
   }
  };
  // 1. Saturated ink veil on base batch for anime readability against bright terrain
  paintRibbon(this.base,0.96,1.18,col,alpha*0.62);
  // 2. Blazing additive anime energy blade
  paintRibbon(this.lit,1.02,0.88,col,alpha*0.92);
  // 3. Razor-sharp hot white leading cutting edge
  paintRibbon(this.lit,1.09,0.22,core,alpha);
 }
 // 3D Tilted Anime Shockwave Ring
 ring(x,y,z,r,width,col,alpha,tiltX=0,tiltZ=0,n=24,lit=true){
  const batch=lit?this.lit:this.base;
  if(alpha<.005||r<=0||width<=0||batch.n+6*n>batch.max)return;
  const cx=cos(tiltX),sx=sin(tiltX),cz=cos(tiltZ),sz=sin(tiltZ);
  let pa,pb;
  for(let i=0;i<=n;i++){
   const ang=TAU*i/n,s=sin(ang),c=cos(ang);
   const pt=rad=>{
    const lx=rad*s, lz=rad*c;
    // Rotate around X then Z
    const y1=-lz*sx, z1=lz*cx;
    return [x+lx*cz-y1*sz, y+lx*sz+y1*cz, z+z1];
   };
   const p=pt(max(.01,r-width)), q=pt(r+width);
   if(i)batch.quad(pa,pb,q,p,col,alpha);
   pa=p;pb=q;
  }
 }
 // Radial Anime Impact Action / Speed Lines (camera-facing)
 speedLines(x,y,z,r0,r1,count,col,alpha,seed=0){
  if(alpha<.005||r1<=r0)return;
  const a=this.right,b=this.up;
  for(let i=0;i<count;i++){
   const ang=TAU*(i+hash(seed*31+i)*.65)/count;
   const len=r0+(r1-r0)*(.55+.45*hash(seed*17+i*3));
   const start=r0*(.7+.5*hash(seed*11+i));
   const ca=cos(ang),sa=sin(ang);
   const dx=a.x*ca+b.x*sa, dy=a.y*ca+b.y*sa, dz=a.z*ca+b.z*sa;
   this.line(
    x+dx*start, y+dy*start, z+dz*start,
    x+dx*len,   y+dy*len,   z+dz*len,
    (r1-r0)*.024, i%3?col:0xffffff, alpha*(.65+.35*hash(seed+i*7)), 0, true
   );
  }
 }
 // Towering Anime Light Pillar / Sky Beam
 pillar(x,z,r,tall,col,core,alpha,spin=0){
  if(alpha<.005||r<.01||tall<.05)return;
  const y0=this.height(x,z)+.04, y1=y0+tall;
  // Crossed luminous vertical ribbons (3 planes = looks solid from every angle)
  for(let i=0;i<3;i++){
   const ang=spin+i*PI/3, dx=sin(ang)*r, dz=cos(ang)*r;
   this.lit.quad([x-dx,y0,z-dz],[x+dx,y0,z+dz],[x+dx*.72,y1,z+dz*.72],[x-dx*.72,y1,z-dz*.72],col,alpha*.42);
   const cdx=dx*.34, cdz=dz*.34;
   this.lit.quad([x-cdx,y0,z-cdz],[x+cdx,y0,z+cdz],[x+cdx*.55,y1,z+cdz*.55],[x-cdx*.55,y1,z-cdz*.55],core,alpha*.72);
  }
  this.glow(x,y0+.35,z,r*1.85,col,alpha*.55);
 }
 // Jagged Anime Lightning / Energy Bolt
 bolt(x0,y0,z0,x1,y1,z1,width,col,alpha,segs=7,jitter=.22,seed=0){
  if(alpha<.005)return;
  const d=this.view;
  let px=x0,py=y0,pz=z0;
  for(let i=1;i<=segs;i++){
   const k=i/segs, env=sin(k*PI);
   const jx=(hash(seed*19+i*7)-.5)*2*jitter*env;
   const jy=(hash(seed*23+i*11)-.5)*2*jitter*env;
   const jz=(hash(seed*29+i*13)-.5)*2*jitter*env;
   const nx=x0+(x1-x0)*k+jx, ny=y0+(y1-y0)*k+jy, nz=z0+(z1-z0)*k+jz;
   this.line(px,py,pz,nx,ny,nz,width*1.9,col,alpha*.65,1,true);
   this.line(px,py,pz,nx,ny,nz,width*.55,0xffffff,alpha,1,true);
   px=nx;py=ny;pz=nz;
  }
 }
 spike(x,y,z,r,h,dx,dz,col,edge,a=1){
  const tip=[x+dx,y+h,z+dz],foot=[x,y-r,z];
  const corners=[[x-r,y,z],[x,y,z+r],[x+r,y,z],[x,y,z-r]];
  for(let k=0;k<4;k++){
   const p=corners[k],q=corners[(k+1)%4];
   this.base.tri(p,q,tip,k===0?edge:col,a*(k===1?.69:1));
   this.base.tri(q,p,foot,col,a*.73);
  }
 }
}
