import {gates} from '../world/realms.js';
import {gameState as g} from '../core/gameState.js';
import {effect,worldFX} from './effects.js';
import {cue,room,updateListener} from './audio.js';
import {renderDopamineFX} from '../combat/dopamine.js';
import {renderProgressionFX} from '../combat/progression.js';
import {renderUltimateFX} from '../combat/ultimate.js';
import {renderTowerFX} from '../combat/tower.js';
import {renderAnimeDuelFX} from '../combat/animeDuel.js';
import {renderSeaProgressionFX} from '../combat/seaProgression.js';
import {renderChroniclesFX} from '../quest/chronicles.js';
import {renderForgeAndElementsFX} from '../combat/forgeAndElements.js';
import {renderAnimePowersFX} from '../combat/animePowers.js';
import {renderLivingWorldFX} from '../world/livingWorld.js';
const {sin,cos,PI,hypot,abs}=Math;
let gait=0,ambience=1.4,river=0,fire=0,coals=0,step=1,torches;
const forge={x:40,z:26.46};
const near=(a,b)=>hypot(a.x-b.x,a.z-b.z);
function surroundings(dt){
 const p=g.P,z=g.ZN[p.tx]?.[p.tz],tile=g.G[p.tx]?.[p.tz];
 updateListener();
 room(z===6);
 if(!p.dash&&!g.mounted&&p.spd>.42){
  gait+=dt*p.spd;
  if(gait>1.08){
   gait%=1.08;step*=-1;
   const a=p.mesh.rotation.y;
   const foot={x:p.x+step*.13*cos(a)-.11*sin(a),z:p.z-step*.13*sin(a)-.11*cos(a)};
   const sound=tile===4?'wood':tile===2||tile===7||tile===8?'stone':tile===1||tile===9?'sand':'grass';
   cue(sound,foot,p.spd>3?.94:.63);
   if(!g.reduce)effect('dust',foot);
  }
 }
 if((ambience-=dt)<=0){
  ambience=3.4+Math.random()*4.16;
  cue(z===6||z===4?'drop':z===5||Math.random()<.52?'leaves':'bird',
    {x:p.x+Math.random()*8-4,z:p.z+Math.random()*4-2});
 }
 if((river-=dt)<=0){
  river=.96;
  let point,d=4.51;
  for(let x=p.tx-4;x<=p.tx+4;x++)for(let z=p.tz-4;z<=p.tz+4;z++){
   if(g.G[x]?.[z]!==3)continue;
   const dist=hypot(p.x-x,p.z-z);
   if(dist<d){point={x,z};d=dist}
  }
  if(point)cue('stream',point,1-d/5);
 }
 if(near(p,forge)<8){
  if((fire-=dt)<=0){fire=.81;cue('cinder',forge)}
  if((coals-=dt)<=0){
   coals=.42;
   if(!g.reduce)effect('forge',forge);
  }
 }
}
function projectiles(b,density){
 for(const shot of g.pr){
  const {x,y,z}=shot.m.position;
  const a=shot.a,dist=hypot(x-a[0],z-a[1])||1,dx=(x-a[0])/dist,dz=(z-a[1])/dist;
  const length=Math.min(dist,g.reduce?.34:1.07),color=shot.tint;
  b.line(x,y,z,x-length*dx,y+.028,z-length*dz,.059,color,.91,0);
  if(!density)continue;
  if(density>=1)b.line(x,y,z,x-length*.72*dx,y+.02,z-length*.72*dz,.022,0xfff6de,.86,0);
  b.star(x,y,z,.24,color,.92);
  const samples=Math.round(5*density);
  for(let i=1;i<=samples;i++){
   const k=i/(samples+1);
   b.glow(x-length*k*dx,y+.059*sin(shot.t*8-k*3),z-length*k*dz,.21*(1-k),color,.75*(1-k*k));
  }
 }
}
function statuses(b,t,density){
 const p=g.P;
 for(const m of g.ents){
  if(m.kind!=='m'||near(m,p)>10)continue;
  const {x,z}=m,y=m.mesh.position.y;
  if(m.wind){
   const progress=1-m.wind.left/m.wind.time;
   const angle=m.mesh.rotation.y,dy=y+m.mesh.userData.r.height;
   b.glow(x+.29*cos(angle),y+(dy-y)*.6,z-.29*sin(angle),.34+.31*progress,0xff4627,.32+.44*progress);
  }
  if(!density)continue;
  if(m.st.stun)for(let j=0;j<3;j++){
   const a=t*4+j*2.094;
   b.star(x+.33*cos(a),y+m.mesh.userData.r.height+.06,z+.33*sin(a),.14,0xffe064);
  }
  if(m.st.slow)b.arc(x,z,.097,.53,.031,0x69d1ff,.92,2*t,5.1,0,21,true);
  if(m.st.burn)for(let i=0;i<6;i++){
   const v=(t*1.7+.37*i)%1;
   b.glow(x+.37*sin(i*8),y+.27+1.17*v,z+.37*cos(i*8),.19*(1-v)+.09,i%2?0xff5c26:0xffb141,1-v,1.4);
  }
 }
 for(const [name,col] of [['guard',0x98d9ff],['haste',0x97ffce],['rage',0xd595ff]]){
  if(!(p.b[name]>0))continue;
  b.arc(p.x,p.z,.089,.66,.024,col,.74,0,PI*2);
  if(density)for(let i=0;i<3;i++){
   const a=t*2+i*2.094;
   b.arc(p.x,p.z,.18,.65,.028,col,.78,a,1.56,.24,14,true);
   b.glow(p.x+sin(a)*.65,p.mesh.position.y+.18,p.z+cos(a)*.65,.22,col,.68);
  }
 }
}
function atmosphere(b,t,n){
 if(!n)return;
 const p=g.P,zone=g.ZN[p.tx][p.tz];
 for(const r of gates)if(near(p,r)<12){
   const col=parseInt(r.color.slice(1),16),{x,z}=r;
   b.glow(x,g.getHeightAt(x,z)+1.35,z,.68,col,.53);
   if(r.id){
    const h=g.getHeightAt(x,z-4),top=[4.51,4.27,4.88,3.78,3.17][r.id-7];
    const lamp=r.id===7?0xffdf7a:col;
    b.glow(x,h+top,z-3.49,1.23,lamp,.42+.11*sin(t*3));
    if(r.id===7){
     const a=t*1.1,u=x+cos(a)*5.3,v=z-4+sin(a)*5.3;
     b.line(u,h+top-.22,v,x,h+top,z-4,.81,lamp,.12,.03);
     b.star(x,h+top,z-3.46,.364,lamp,.92);
    }
    for(const s of [-1,1]){
     const y=h+[3.31,1.74,2.79,3.58,2.82][r.id-7];
     b.glow(x+s*3.5,y,z-1.82,.967,col,.57+.18*sin(t*3.7+s));
     b.star(x+s*3.5,y,z-1.812,.161,col,.81);
    }
   }
   for(let i=0;i<3;i++)b.arc(x,z,.112,.98,.034,col,.81,t*1.15+i*2*PI/3,1.64,.16,18,true);
 }
 if(zone===11){
  for(let x=p.tx-7;x<=p.tx+7;x++)for(let z=p.tz-7;z<=p.tz+7;z++)if(g.G[x]?.[z]===15){
    b.glow(x,g.getHeightAt(x,z)+.17,z,1.12,0xff5921,.36+.14*sin(t*3+x+z));
  }
 }
 torches??=g.OB.filter(o=>['lamp','torch','fire','lantern'].includes(o.t));
 for(const o of torches){
  if(abs(o.x-p.x)>8||abs(o.z-p.z)>7)continue;
  const y=g.getHeightAt(o.x,o.z)+(o.t==='lantern'||o.t==='lamp'?1.83:o.t==='fire'?.48:1.49);
  b.glow(o.x,y,o.z,.54+.038*sin(t*6+o.x),0xffac45,.37);
 }
 if(zone===0){
  for(const x of [34,56])if(hypot(p.x-x,p.z-31)<14){
   b.star(x,2.22,31,.31,0x93faff,.65+.26*sin(t*3));
   for(let j=0;j<8;j++){
    const a=j*PI/4,k=(t*1.44+j*.21)%1,r=.654+.565*k;
    b.glow(x+r*sin(a),1.28+.39*k-1.224*k*k,31+r*cos(a),.114,0xdcfcff,.97);
    b.arc(x+1.24*sin(a),31+1.24*cos(a),.435,.112*k+.04,.013,0x9affff,1-k,0,PI*2,0,10);
   }
  }
  if(abs(p.x-49)<12)for(let j=0;j<24;j++){
   const x=49+sin(j*13)*1.28,z=p.tz-7+j*.6;
   if(g.G[Math.round(x)]?.[Math.round(z)]===3)b.glow(x,.041,z,.261,0x55eaea,.52+.4*sin(t*3+j),.18);
  }
  for(const o of g.byT.blossom)if(near(p,o)<12)for(let j=0;j<6*n;j++){
   const k=(t*.24+j*.173+o.x*.194)%1,x=o.x+sin(11*j+3*k)*1.47,z=o.z+cos(3*j+6*k)*1.28;
   b.line(x,2.77*(1-k),z,x+.11,2.78*(1-k)+.065*sin(7*k),z+.045,.065,0xff92ac,sin(k*PI),.22);
  }
 }
 if(near(p,forge)<9)b.glow(forge.x,.74,forge.z,.89,0xff8c39,.42+.08*sin(t*8));
 // Stable world-space cells keep pollen and falling leaves independent of camera rotation.
 const ox=Math.floor(p.x/5),oz=Math.floor(p.z/5);
 for(let i=ox-1;i<=ox+1;i++)for(let j=oz-1;j<=oz+1;j++){
  for(let k=0;k<(zone===9?13:5)*n;k++){
   const seed=7.287*i+5.363*j+k*4.286;
   const v=(t*.16+abs(sin(seed))*19)%1;
   const x=5*i+2.5+2.21*sin(seed*3.15)+.51*sin(6*v+seed);
   const z=5*j+2.5+2.3*cos(seed*2.23)+.45*cos(v*6);
   if(x<0||z<0||x>=g.W-1||z>=g.W-1)continue;
   const alpha=Math.max(0,1-near({x,z},p)/8.3)*sin(PI*v);
   if(alpha<.06)continue;
   const leaf=zone===8||zone===2||zone===1&&k===0;
   const y=g.getHeightAt(x,z)+.23+(leaf||zone===9?3.6*(1-v):2.3*v);
   if(zone===9)b.glow(x,y,z,.072,0xf6fcff,alpha);
   else if(zone===11)b.line(x,y,z,x+.03,y+.124,z,.028,0xff6124,alpha,.1);
   else if(leaf)b.line(x,y,z,x+.115*cos(v*13),y+.076,z+.095*sin(v*11),.048,k%2?0xffaf4b:0xffdc7d,alpha,.12);
   else b.glow(x,y,z,.067+.053*abs(sin(seed)),zone===10?0xffdc76:zone>=4?0x95dbff:0xffdc76,alpha*.93);
  }
 }
}
export function updateCues(dt){
 surroundings(dt);
 worldFX().render(dt,g.camera,(b,t,n)=>{
  projectiles(b,n);statuses(b,t,n);atmosphere(b,t,n);renderDopamineFX(b,t);renderProgressionFX(b,t);renderUltimateFX(b,t);renderTowerFX(b,t);renderAnimeDuelFX(b,t);renderSeaProgressionFX(b,t);renderChroniclesFX(b,t);renderForgeAndElementsFX(b,t);renderAnimePowersFX(b,t,n);renderLivingWorldFX(b,t,n);
 });
}
