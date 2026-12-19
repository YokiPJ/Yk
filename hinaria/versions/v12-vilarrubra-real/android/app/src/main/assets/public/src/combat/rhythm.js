// Echoes • distances in world units, all timers in simulation seconds.
export const profiles = {
 rat:      ['Bote',          .51, .86, 1.55],
 bandit:   ['Investida',     .63,1.08, 1.72],
 skeleton: ['Corte sombrio', .68,1.28, 1.78],
 troll:    ['Abalo',         .92,2.34, 1.98],
 orc:      ['Ruptura',       .82,1.58, 2.04]
};
export const DODGE_CD=2.4, DODGE_TIME=.28;
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const reach=c=>c.rng===1?1.79:c.rng+.35;
export function warning(e,p){
 const [label,time,radius]=profiles[e.k];
 const gap=distance(e,p)||1;
 const step=e.k==='troll'?0:Math.min(gap,1.52);
 return {label,time,left:time,radius,x:e.x+(p.x-e.x)/gap*step,z:e.z+(p.z-e.z)/gap*step};
}
export function impact(mark,p){
 return distance(mark,p)>mark.radius?'miss':p.evade>0?'dodge':'hit';
}
export function direction(g){
 const {keys:k,yaw,P:p}=g;
 const x=Number(!!(k.d||k.ArrowRight))-Number(!!(k.a||k.ArrowLeft))+(g.jx||0);
 const z=Number(!!(k.s||k.ArrowDown))-Number(!!(k.w||k.ArrowUp))+(g.jz||0);
 const angle=Math.hypot(x,z)>.05?Math.atan2(x,z)+yaw:
   g.tgt?Math.atan2(p.x-g.tgt.x,p.z-g.tgt.z):p.mesh.rotation.y;
 return {x:Math.sin(angle),z:Math.cos(angle)};
}
// Stop at the first obstruction, even on a long frame. Never slide through a corner.
export function advanceDodge(p,dt,blocked){
 const d=p.dash, u=d.t/DODGE_TIME;
 d.t=Math.min(DODGE_TIME,d.t+dt);
 const v=d.t/DODGE_TIME;
 const delta=2.55*((1-u)**2-(1-v)**2);
 const count=Math.ceil(delta/.075);
 for(let i=0;i<count;i++){
  const x=p.x+d.x*delta/count, z=p.z+d.z*delta/count;
  if(blocked(x,z))break;
  p.x=x;p.z=z;
 }
 p.tx=Math.round(p.x);p.tz=Math.round(p.z);
 if(v>=1)p.dash=null;
}
export function clearLine(a,b,grid){
 const n=Math.ceil(distance(a,b)*5);
 for(let i=1;i<n;i++){
  const x=Math.round(a.x+(b.x-a.x)*i/n),z=Math.round(a.z+(b.z-a.z)*i/n);
  if(grid[x]?.[z])return false;
 }
 return true;
}
export function chain(p,t,clock){
 const index=p.chainTarget===t && clock<p.chainUntil ? p.chain%3+1 : 1;
 p.chainTarget=t;p.chain=index;p.chainUntil=clock+1.56;
 return index;
}
