import * as T from 'three';
import {gameState as g} from '../core/gameState.js';
import {districts} from '../world/capital.js';
import {stopAttack} from '../combat/encounter.js';
import {findPath,occ} from '../world/world.js';
import {resetInput} from '../player/controls.js';
import {say} from './hud.js';

const $=id=>document.getElementById(id);
const camera=new T.OrthographicCamera(-36,36,32,-32,.1,190);
camera.position.set(34.5,98,92);camera.lookAt(34.5,0,33);camera.updateMatrixWorld();
const project=(x,z)=>new T.Vector3(x,0,z).project(camera);
let captured=false;
function capture(){
 if(captured)return;
 const canvas=$('cityView'),renderer=g.renderer,scene=g.scene;
 const size=renderer.getSize(new T.Vector2()),ratio=renderer.getPixelRatio(),fog=scene.fog;
 const hidden=g.ents.map(e=>[e.mesh,e.mesh.visible]);
 const people=g.town.people.map(p=>p.root.visible);
 for(const p of g.town.people)p.root.visible=true;
 const opacity=g.facades.map(f=>f.mesh.material.opacity);
 try{
  for(const [m] of hidden)m.visible=false;
  for(const {mesh} of g.facades){mesh.material.opacity=1;mesh.material.depthWrite=true}
  scene.fog=new T.Fog(0x9cd5ce,166,184);
  renderer.setPixelRatio(1);
  renderer.setSize(canvas.width,canvas.height,false);
  renderer.render(scene,camera);
  canvas.getContext('2d').drawImage(renderer.domElement,0,0);
  captured=true;
 }finally{
  scene.fog=fog;
  renderer.setSize(size.x,size.y,false);renderer.setPixelRatio(ratio);
  for(const [m,v] of hidden)m.visible=v;
  g.town.people.forEach((p,i)=>p.root.visible=people[i]);
  g.facades.forEach(({mesh},i)=>{mesh.material.opacity=opacity[i];mesh.material.depthWrite=true});
  if(g.started)renderer.render(scene,g.camera);
 }
}
function moveMark(el,x,z){
 const p=project(x,z);
 el.style.left=50*(1+p.x)+'%';el.style.top=50*(1-p.y)+'%';
}
export function initTown(){
 const dialog=$('cityBook'),map=$('cityPlan'),list=$('cityList'),walk=$('cityWalk');
 const pins=[],rows=[];
 let chosen=0;
 const select=i=>{
  chosen=i;
  const [n,x,z,sub]=districts[i];
  $('cityName').textContent=n;$('cityDetail').textContent=sub;
  for(let j=0;j<districts.length;j++){
   for(const b of [pins[j],rows[j]])b.setAttribute('aria-pressed',String(i===j));
  }
  const d=Math.round(Math.hypot(x-g.P.x,z-g.P.z));
  walk.disabled=!g.started||!!g.P.dash||!d;
  walk.textContent=!g.started?'Inicie uma jornada para ir':g.P.dash?'Aguarde a esquiva':d?'Traçar rota a pé':'Você está aqui';
 };
 districts.forEach(([name,x,z],i)=>{
  const pin=document.createElement('button'),row=document.createElement('button');
  pin.textContent=i+1;pin.title=name;pin.setAttribute('aria-label',name);
  pin.className='cityPin';moveMark(pin,x,z);
  row.innerHTML='<i>'+(i+1)+'</i><span>'+name+'</span>';
  row.onclick=pin.onclick=()=>select(i);
  rows.push(row);pins.push(pin);map.append(pin);list.append(row);
 });
 function open(){
  if(g.optionsOpen||g.journalOpen||g.ccOpen&&g.started||!g.started&&!$('cover')||document.querySelector('dialog[open]'))return;
  resetInput();g.optionsOpen=true;
  try{capture()}catch(err){g.optionsOpen=false;throw err}
  const mark=$('cityHero'),p=g.P;
  mark.hidden=!g.started||g.ZN[p.tx][p.tz]!==0;
  if(!mark.hidden)moveMark(mark,p.x,p.z);
  let best=0,near=10;
  if(g.started)districts.forEach(([,x,z],i)=>{const d=Math.hypot(p.x-x,p.z-z);if(d<near){best=i;near=d}});
  dialog.showModal();select(best);dialog.scrollTop=0;
 }
 function close(){
  if(dialog.contains(document.activeElement))document.activeElement.blur();
  dialog.close();resetInput();g.optionsOpen=false;
 }
 $('cityCover').disabled=false;
 $('cityCover').onclick=$('cityOpen').onclick=open;
 $('cityClose').onclick=close;
 $('cityPins').onclick=()=>{
  const hidden=map.classList.toggle('clean');$('cityPins').textContent=hidden?'Mostrar pontos':'Ocultar pontos';
 };
 dialog.oncancel=e=>{e.preventDefault();close()};
 dialog.onkeydown=e=>{if(!dialog.open)return;e.stopPropagation();if(e.key.toLowerCase()==='v'&&!e.repeat)close()};
 window.addEventListener('keydown',e=>{
  if(e.key.toLowerCase()!=='v'||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.matches?.('input,textarea,select'))return;
  e.preventDefault();open();
 });
 walk.onclick=()=>{
  const p=g.P,[name,x,z]=districts[chosen];
  const route=findPath(Math.round(p.x),Math.round(p.z),x,z,p);
  if(!route){$('cityDetail').textContent='Caminho bloqueado. Tente novamente.';return}
  if(occ(x,z,p))route.pop();
  stopAttack();p.vx=p.vz=p.spd=0;p.path=route;p.stp=1;
  close();say('A caminho de <b>'+name+'</b> · '+route.length+' passos','sys');
 };
}
