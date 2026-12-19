import {gameState as g} from '../core/gameState.js';
import {CONFIG} from '../core/config.js';
import {OFFSET} from '../world/capital.js';
import {gates,home,realms,routes} from '../world/realms.js';
import {findPath,inSafeZone,occ} from '../world/world.js';
import {stopAttack} from '../combat/encounter.js';
import {resetInput} from '../player/controls.js';
import {say,updateWorldUI} from './hud.js';
import {play} from '../resonance/effects.js';

const $=s=>document.getElementById(s), dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const visited=r=>r===home||g.LM.some(l=>l.n===r.site&&l.f);
const available=r=>r.id<=8||r.id===12||visited(r);
const seal=r=>Boolean(r.seal&&g.seals.includes(r.id));

let selected=home,point,canvas,ctx,terrain,dialog;
const unit=1024/g.W,px=x=>(x+.5)*unit;
const ink='#111424',gold='#fbd083';
function line(c,points,color,width,fill=false){
 c.beginPath();for(const [x,y] of points)c.lineTo(x,y);
 c.strokeStyle=c.fillStyle=color;c.lineWidth=width;fill?c.fill():c.stroke();
}
function circle(c,x,y,r,color,width=0){
 c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=c.strokeStyle=color;
 if(width){c.lineWidth=width;c.stroke()}else c.fill();
}
// The relief is shaded from the playable height field. Every waterway, path and clearing follows the world grid.
function chart(){
 const a=document.createElement('canvas');a.width=a.height=1024;
 const c=a.getContext('2d'),color=CONFIG.BIOME_MINIMAP_COLORS;
 let seed=281;
 const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
 const n=document.createElement('canvas');n.width=n.height=g.W;
 const low=n.getContext('2d');
 for(let z=0;z<g.W;z++)for(let x=0;x<g.W;x++){
  const type=g.G[x][z],water=type===3;
  const bright=.93+(rnd()-.5)*.19+Math.min(.26,(g.getHeightAt(x-1,z-1)-g.getHeightAt(x,z))*.42);
  const zId=g.ZN[x][z], tId=zId<=11?zId+3:16+(zId-12);
  const ground=zId>=7?(color[tId]||[150,132,77]):[150,132,77];
  const rgb=water?[30,91,116]:type===1?ground:(color[type]||color[0]);
  low.fillStyle='rgb('+rgb.map(v=>Math.floor(v*bright)).join(',')+')';low.fillRect(x,z,1,1);
 }
 c.drawImage(n,0,0,a.width,a.height);
 for(let z=0;z<g.W;z++)for(let x=0;x<g.W;x++){
  const X=px(x),Z=px(z),type=g.G[x][z],id=g.ZN[x][z];
  if(type===3){
   if(rnd()<.23)line(c,[[X-5,Z],[X+1,Z+1],[X+7,Z]],'#a1edff70',1.3);
   for(const [u,v] of [[0,1],[0,-1],[1,0],[-1,0]])if(g.G[x+u]?.[z+v]!==3){
    line(c,[[X+4*u-4*v,Z+4*v+4*u],[X+4*u+4*v,Z+4*v-4*u]],'#99ebb4bb',2.1);
   }
  }else if((type===1&&id<7)||type===4){
   c.fillStyle=type===4?'#ab7044':'#e9b97295';c.fillRect(X-4,Z-4,8,8);
  }else if(g.B[x][z]&&rnd()<.44){
   const h=8+rnd()*12,w=4+h*.22;
   const m=id===9||id===5||id===11||id===10||id===6;
   if(id===0) c.fillStyle='#523937',c.fillRect(X-4,Z-4,8,8);
   else{
    line(c,[[X-w,Z+4],[X,Z-h],[X+w,Z+4]],m?'#302a3b99':'#1a2825a8',0,true);
    line(c,[[X-w,Z+4],[X,Z-h],[X-1,Z+1]],m?'#ffe7bd87':'#9aba546b',0,true);
    if(id===9)line(c,[[X-w*.51,Z-h*.43],[X,Z-h],[X+w*.51,Z-h*.43],[X,Z-h*.59]],'#e8f9ff',0,true);
   }
  }
 }
 for(const road of routes){
  const pts=road.map(([x,z])=>[px(x),px(z)]);
  c.lineJoin='round';c.lineCap='round';
  line(c,pts,'#422630af',8);line(c,pts,'#f7c374',4);
 }
 const vignette=c.createRadialGradient(512,512,70,512,512,714);
 vignette.addColorStop(0,'#10132919');vignette.addColorStop(.73,'#1111243a');vignette.addColorStop(1,'#090e1eaf');
 c.fillStyle=vignette;c.fillRect(0,0,a.width,a.height);
 for(let i=0;i<=g.W;i+=16){
  const v=unit*i;
  line(c,[[0,v],[1024,v]],'#edd09920',1);line(c,[[v,0],[v,1024]],'#edd09920',1);
 }
 for(let i=0;i<24000;i++){
  c.fillStyle=rnd()>.5?'#ffe5a31c':'#230b1d20';c.fillRect(rnd()*1024,rnd()*1024,2,2);
 }
 c.textAlign='center';c.textBaseline='middle';c.font='bold 22px Georgia';
 for(const [x,z,title] of [[17,43,'Floresta Densa'],[49,10,'Ruínas de Ardu'],[51,37,'Terras Perigosas'],[55,57,'Caverna Sombria']]){
  c.lineWidth=5;c.strokeStyle='#151327bb';c.strokeText(title,px(x+OFFSET),px(z+OFFSET));
  c.fillStyle='#ffedc9';c.fillText(title,px(x+OFFSET),px(z+OFFSET));
 }
 for(const h of [...g.town.homes,...g.town.buildings,...g.HO.filter(h=>!h.district)]){
  const x=px(h.x),z=px(h.z);
  c.fillStyle='#f1c594';c.fillRect(x-7,z-4,14,9);
  line(c,[[x-10,z-4],[x,z-14],[x+10,z-4]],'#994528',0,true);
 }
 c.save();c.translate(935,944);
 circle(c,0,0,36,'#101325ac');circle(c,0,0,36,gold,1.6);
 for(let j=0;j<8;j++){
  c.rotate(Math.PI/4);const l=j%2?46:26;
  line(c,[[-7,0],[0,-l],[0,0]],gold,0,true);line(c,[[7,0],[0,-l],[0,0]],'#96643d',0,true);
 }
 c.fillStyle=gold;c.fillText('N',0,-57);c.restore();
 return a;
}
function diamond(x,y,r,color){
 line(ctx,[[x-r,y],[x,y-r],[x+r,y],[x,y+r]],color,0,true);
}
function render(){
 const c=ctx;
 terrain??=chart();c.drawImage(terrain,0,0);
 c.textAlign='center';c.textBaseline='middle';
 for(const chest of g.CH)if(chest.o||g.LM.some(l=>l.f&&dist(l,chest)<10)){
  c.fillStyle=ink;c.fillRect(px(chest.x)-9,px(chest.z)-7,18,14);
  c.fillStyle=chest.o?'#948e91':gold;c.fillRect(px(chest.x)-7,px(chest.z)-5,14,10);
 }
 for(const r of gates){
  const x=px(r.x),z=px(r.z),active=selected===r;
  if(r!==home){
   const a=px(r.bx),b=px(r.bz);
   circle(c,a,b,21,ink);circle(c,a,b,20,seal(r)?gold:'#ff8881',3);
   c.fillStyle=seal(r)?gold:(r.seal?'#ffb2a4':r.color);c.font='bold 28px sans-serif';c.fillText(seal(r)?'✓':(r.seal?'♛':'⚔'),a,b+1);
  }
  if(active){circle(c,x,z,31,r.color,3);circle(c,x,z,38,'#fff7cd9e',2)}
  diamond(x,z,26,ink);diamond(x,z,21,r.color);diamond(x,z,16,ink);
  circle(c,x,z,8,r.color,available(r)?0:3);
  c.font='bold 27px Georgia';
  const w=c.measureText(r.name).width+25,a=Math.min(1011-w/2,Math.max(13+w/2,x)),b=z+51;
  c.fillStyle=active?'#321f21':'#101225eb';c.strokeStyle=active?gold:'#edc0808a';c.lineWidth=2;
  c.beginPath();c.roundRect(a-w/2,b-21,w,42,5);c.fill();c.stroke();
  c.fillStyle=active?gold:'#fff3d9';c.fillText(r.name,a,b+1);
 }
 if(point){
  const x=px(point.x),z=px(point.z);
  circle(c,x,z,16,ink,7);circle(c,x,z,16,gold,3);diamond(x,z,7,gold);
 }
 if(g.started&&g.P.path.length){
  const path=[[px(g.P.x),px(g.P.z)],...g.P.path.map(([x,z])=>[px(x),px(z)])];
  c.save();c.setLineDash([8,6]);line(c,path,'#79edff',5);c.restore();
 }
 if(g.started){
  const x=px(g.P.x),z=px(g.P.z);
  circle(c,x,z,16,'#102537');circle(c,x,z,11,'#fff');circle(c,x,z,6,'#17cfe4');
 }
}
function nearestFree(x,z,range=3){
 for(let i=0;i<=range;i++)for(let u=x-i;u<=x+i;u++)for(let v=z-i;v<=z+i;v++){
  if(u>=0&&v>=0&&u<g.W&&v<g.W&&g.RC[u*g.W+v]&&!occ(u,v,g.P))return {x:u,z:v};
 }
}
function restriction(){
 const p=g.P;
 if(!g.started)return 'Inicie ou continue uma jornada para viajar.';
 if(p.dash||p.strike||p.at>0||g.pr.length||g.t-(p.lastFight??-10)<4||
   (!inSafeZone(p.tx,p.tz)&&g.ents.some(e=>e.kind==='m'&&(e.wind||dist(e,p)<e.K.ag+.6))))return 'Afaste-se dos inimigos e aguarde o fim do combate.';
 if(!available(selected))return 'Visite o portal a pé para liberar a viagem rápida.';
 return '';
}
function select(r,target=null){
 selected=r;point=target;render();
 const warn=restriction(),name=point?'Destino · '+point.x+' / '+point.z:r.name;
 dialog.style.setProperty('--region',r.color);
 $('atlasName').textContent=name;
 $('atlasInfo').textContent=point?(CONFIG.ZONE_NAMES[g.ZN[point.x][point.z]]||'Travessia'):r.site+'   ·   Nv. '+(r.minLv||r.level)+'–'+(r.maxLv||r.level+10);
 $('atlasStory').textContent=r.story;
 $('atlasBoss').hidden=r===home;
 $('atlasBoss').textContent=(seal(r)?'✓  ':(r.seal?'♛  ':'⚔  '))+(r.boss||'')+(r.id===11&&g.seals.length<4?' · Adormecido':'');
 $('atlasWalk').disabled=!g.started||!!g.P.dash;
 $('atlasWalk').textContent=point?'Ir até o ponto':'Ir a pé';
 $('atlasTrip').disabled=!!warn;
 $('atlasTrip').hidden=!!point;
 $('atlasTip').textContent=point?'A rota termina no caminho livre mais próximo.':warn||'Portal liberado para viagem rápida.';
 $('atlasProgress').textContent=g.seals.length===5?'Eclipse vencido':g.seals.length+' / 5 selos';
 $('atlasPlaces').textContent=g.LM.filter(l=>l.f).length+' / '+g.LM.length+' locais   ·   '+g.CH.filter(c=>c.o).length+' / '+g.CH.length+' baús';
 for(const [i,b] of [...$('atlasList').children].entries()){
  b.setAttribute('aria-pressed',gates[i]===r);b.lastChild.textContent=seal(gates[i])?'✓':available(gates[i])?'◆':'◇';
 }
}
function close(){
 if(dialog.contains(document.activeElement))document.activeElement.blur();
  dialog.close();g.optionsOpen=false;resetInput();
}
function open(){
 if(g.optionsOpen||g.journalOpen||g.started&&g.ccOpen||!g.started&&!$('cover')||document.querySelector('dialog[open]'))return;
 resetInput();g.optionsOpen=true;
 dialog.showModal();dialog.scrollTop=0;
 select(g.started?realms.find(r=>r.id===g.ZN[g.P.tx][g.P.tz])||home:realms[0]);
}
function walk(){
 const p=g.P,t=point||selected,d=nearestFree(t.x,t.z);
 const path=d&&findPath(Math.round(p.x),Math.round(p.z),d.x,d.z,p);
 if(!path){$('atlasTip').textContent='Rota bloqueada. Selecione outro ponto.';return}
 stopAttack();p.vx=p.vz=p.spd=0;p.path=path;p.stp=1;close();
 say('Rota traçada · '+path.length+' passos. WASD ou Esc interrompe a rota.','sys');
}
function travel(){
 if(restriction())return;
 const p=g.P,d=selected===home?nearestFree(34,35,2):nearestFree(selected.x,selected.z+1,2);
 if(!d){$('atlasTip').textContent='O local está ocupado.';return}
 stopAttack();Object.assign(p,{x:d.x,z:d.z,tx:d.x,tz:d.z,vx:0,vz:0,spd:0});
 p.mesh.position.set(p.x,g.getHeightAt(p.x,p.z),p.z);
 g.hist.length=0;g.hT=0;g.L.copy(p.mesh.position);g.Z=0;
 $('qb')?.classList.remove('on');g.yaw=0;g.arrival=selected===home?0:3.2;
 close();play('revive',p);updateWorldUI(0);
}
export function initAtlas(){
 dialog=$('atlas');canvas=$('atlasMap');ctx=canvas.getContext('2d');
 for(const r of gates){
  const b=document.createElement('button');b.innerHTML='<span>'+r.name+'</span><b></b>';
  b.style.setProperty('--tone',r.color);b.onclick=()=>select(r);$('atlasList').append(b);
 }
 $('atlasCover').disabled=false;
 $('atlasCover').onclick=$('atlasOpen').onclick=$('mm').onclick=open;
 $('atlasClose').onclick=close;
 dialog.oncancel=e=>{e.preventDefault();close()};
 dialog.onkeydown=e=>{if(!dialog.open)return;e.stopPropagation();if(!e.repeat&&e.key.toLowerCase()==='g')close()};
 window.addEventListener('keydown',e=>{
  if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.key.toLowerCase()!=='g'||e.target.matches?.('input,textarea,select'))return;
  e.preventDefault();open();
 });
 $('atlasWalk').onclick=walk;$('atlasTrip').onclick=travel;
 $('atlasBoss').onclick=()=>select(selected,{x:selected.bx,z:selected.bz+3});
 canvas.onclick=e=>{
  const a=canvas.getBoundingClientRect(),p={x:Math.floor((e.clientX-a.left)*g.W/a.width),z:Math.floor((e.clientY-a.top)*g.W/a.height)};
  if(p.x<0||p.z<0||p.x>=g.W||p.z>=g.W)return;
  for(const r of gates){
   if(dist(r,p)<5||Math.abs(r.x-p.x)<18&&Math.abs(p.z-r.z-8)<4)return select(r);
   if(r.boss&&Math.hypot(p.x-r.bx,p.z-r.bz)<5)return select(r,{x:r.bx,z:r.bz+3});
  }
  select(realms.find(r=>r.id===g.ZN[p.x][p.z])||home,p);
 };
}
