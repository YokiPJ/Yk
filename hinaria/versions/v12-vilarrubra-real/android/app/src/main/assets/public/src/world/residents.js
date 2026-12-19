import * as T from 'three';
import {Form,joint,sides,pi,shadow,animePaint,smoothMount} from '../assets/sculpt.js';

// Pedestrian lanes are separate from quest NPCs. Residents pause for the hero.
export const walks=[
 [29,34,39,34],[32,36,32,44],[36,37,36,43],[39,30,36,30],[29,30,29,36],
 [8,33,13,33],[15,31,20,31],[11,36,18,36],[19,34,23,34],[12,19,12,27],
 [21,14,27,14],[31,14,37,14],[23,21,38,21],[8,14,12,14],
 [41,34,47,34],[52,35,61,35],[52,21,61,21],[52,14,59,14],
 [29,55,38,55],[10,55,19,55],[20,45,30,45],[44,45,59,45],[54,55,62,55],
 [43,16,43,28],[44,32,44,42],[57,43,57,47],[34,17,34,22]
];
const {cos,sin}=Math;
const cream=0xfde4b3,gold=0xf3a94b,brown=0x50303b;
const resMat=animePaint();
function resident(i,uniform){
 const root=new T.Group(),torso=joint(root,'Tronco',0,.70),head=joint(torso,'Cabeça',0,.61,.01);
 head.scale.setScalar(.84);
 const robe=uniform?0x385e93:[0xb94537,0x257c78,0xa55080,0x754ab4,0x27669d,0xd68222][i%6];
 const skin=[0xf3b37a,0xab6941,0xe9aa82,0x88492e][i%4],hair=[0x4d2a2d,0x412332,0xd67435,0xffc961,0x444450][i%5];
 const f=new Form(),h=new Form(),legs=[],arms=[];
 f.loft(robe,[[-.22,.22,.16],[.08,.165,.135],[.38,.225,.16],[.45,.115,.105]],12)
  .cyl(brown,0,.034,0,.19,.198,.071,12).box(gold,0,.028,.19,.098,.072,.026)
  .cyl(cream,0,.43,0,.14,.24,.105,12).gem(gold,0,.34,.168,.058,.082,.026);
 if(i%2&&!uniform)f.loft(cream,[[-.24,.235,.105,0,.10],[.09,.12,.046,0,.11]],12);
 smoothMount(f,torso,resMat,'Traje',0.45,0.008);
 h.oval(skin,0,.068,0,.23,.25,.22,0,14).oval(hair,0,.175,-.052,.248,.21,.228,0,14);
 for(const s of sides){
  h.oval(brown,s*.085,.075,.208,.032,.048,.02,0,10).oval(0xffffff,s*.085-.008,.09,.222,.01,.012,.006,0,6);
  h.oval(skin,s*.22,.065,0,.042,.065,.045,0,10);
  h.oval(hair,s*.175,.21,.102,.072,.092,.058,s*.2,10);
 }
 if(uniform){
  h.cyl(0x5a6681,0,.288,0,.186,.282,.206,12).cyl(gold,0,.192,0,.287,.296,.048,12).gem(0xb92336,0,.493,0,.091,.243,.221);
 }else if(i%3===0){
  h.cyl(0xd99344,0,.266,0,.398,.416,.048,16).cyl(0xebbb61,0,.347,0,.131,.245,.156,14)
   .cyl(robe,0,.304,0,.221,.246,.056,14);
 }else if(i%3===1)h.oval(hair,0,.249,-.227,.165,.162,.145,0,12);
 else h.oval(robe,0,.344,0,.255,.102,.258,0,14).oval(gold,0,.452,0,.056,.056,.056,0,10);
 smoothMount(h,head,resMat,'Rosto',0.45,0.008);
 for(const s of sides){
  const leg=joint(root,'Passo',s*.102,.68,0),arm=joint(torso,'Braço',s*.215,.36,0);
  smoothMount(new Form().cyl(0x382c45,0,-.30,0,.082,.064,.58,10).oval(brown,0,-.62,.042,.082,.062,.135,0,10),leg,resMat,'Perna',0.45,0.007);
  smoothMount(new Form().cyl(robe,0,-.17,0,.086,.064,.38,10).oval(skin,0,-.39,.025,.062,.08,.066,0,10),arm,resMat,'Braço',0.45,0.007);
  arm.rotation.z=s*.138;legs.push(leg);arms.push(arm);
 }
 shadow(root,.292,.243);
 root.scale.setScalar(uniform?0.84:0.70+i%4*.028);
 return {root,torso,legs,arms,head};
}
export function settle(g){
 const t=g.town;
 const posts=[[63,43],[63,47],[63,53],[63,57],[43,63],[47,63],[55,63],[59,63],[32,13],[36,13]];
 t.people=[...walks,...posts].map(([x,z,u=x,v=z],i)=>{
  const distance=Math.hypot(x-u,z-v),actor=resident(i,!distance);
  actor.root.position.set(x,0,z);actor.root.rotation.y=distance?Math.atan2(u-x,v-z):x===63?-pi/2:z===63?pi:0;
  g.scene.add(actor.root);
  return {...actor,x,z,u,v,distance,time:i*2.158,phase:i,heading:actor.root.rotation.y};
 });
}
export function stroll(g,dt){
 for(const person of g.town.people){
  const {x,z,u,v,root,torso,legs,arms,head,distance}=person;
  const near=Math.hypot(root.position.x-g.P.x,root.position.z-g.P.z);
  root.visible=near<Math.max(14,g.zoom*17);
  if(!root.visible)continue;
  const duration=distance/.926,period=duration+2.25;
  const a=person.time%(2*period),out=a<period,t=Math.min(duration,(a%period));
  const fraction=distance?(out?t/duration:1-t/duration):0;
  const X=x+(u-x)*fraction,Z=z+(v-z)*fraction;
  const pause=near<1.19;
  if(!pause)person.time+=dt;
  const stepping=!pause&&t<duration;
  if(stepping)person.phase+=dt*5.1;
  const angle=pause?Math.atan2(g.P.x-X,g.P.z-Z):person.heading+(distance&&!out?pi:0);
  const diff=angle-root.rotation.y;
  root.rotation.y+=Math.atan2(sin(diff),cos(diff))*Math.min(1,dt*9);
  if(distance)root.position.set(X,g.getHeightAt(X,Z),Z);
  const stride=stepping?.412*sin(person.phase):0;
  for(let j=0;j<2;j++){
   const s=j?1:-1;
   legs[j].rotation.x+=(stride*s-legs[j].rotation.x)*Math.min(1,dt*14);
   arms[j].rotation.x=-legs[j].rotation.x*.74;
  }
  torso.position.y=.70+(g.reduce?0:stepping?.037*Math.abs(cos(person.phase)):.013*sin(g.t*2.61+x));
  head.rotation.y=g.reduce?0:.166*sin(g.t*1.3+z);
 }
}
