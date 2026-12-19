import {settle,stroll} from './residents.js';
import * as T from 'three';
import {Form,sides,pi,tint,staticPaint} from '../assets/sculpt.js';
import {buildVillageHouseV6,gateway,bridge} from './v6Architecture.js';
import {cityBridges} from './capital.js';
const stone=0xb4988a,ivory=0xffebbd,cream=0xf5d79f,shade=0x726178,dark=0x372237,gold=0xffbb48,
 red=0xc52a43,ruby=0x902037,blue=0x28589b,sea=0x199397,oak=0x783744,glass=0x5addf6,light=0xffdc6d;
const {sin,cos}=Math;
function asset(f,name){
 const root=new T.Group();root.name=name;f.mount(root,staticPaint,name);return root;
}
function cap(f,x,y,z,r,h,c){
 for(let i=0;i<6;i++){
  const a=1-i/6,b=a-1/6;
  f.cyl(tint(c,1+i*.053),x,y+h*(i+.5)/6,z,Math.max(.021,r*b*.95),r*(a+.075),h/6+.034,10);
 }
 f.cyl(gold,x,y+.03,z,r*1.112,r*1.069,.066,10).rod(gold,[x,y+h-.22,z],[x,y+h+.48,z],.047)
  .rock(light,x,y+h+.341,z,.139,.21,.139);
}
function windowPane(f,x,y,z,s=1,iris=light){
 f.box(dark,x,y,z,.55*s,1.03*s,.108).box(iris,x,y,z+.066,.363*s,.867*s,.055)
  .box(oak,x,y,z+.112,.049,.915*s,.045).box(oak,x,y+.08*s,z+.115,.414*s,.061,.048)
  .box(cream,x,y-.525*s,z+.101,.753*s,.121,.206)
  .gem(gold,x,y+.593*s,z+.041,.304*s,.157*s,.089);
}
function doorway(f,x,z,h=2.36){
 f.box(dark,x,h*.5,z,1.899,h,.14).cyl(dark,x,h,z,.95,.95,.135,24,pi/2);
 for(let j=-4;j<=4;j++){
  const y=h+Math.sqrt(.823-.04*j*j);
  f.box(j%2?0x754435:0x8c4833,x+j*.194,y*.5,z+.075,.187,y,.145);
 }
 for(let j=0;j<=14;j++){
  const a=j*pi/14;
  f.box(j===7?gold:ivory,x+cos(a)*1.015,h+sin(a)*1.015,z+.105,.29,j===7?.33:.21,.324,0,0,a);
 }
 for(const s of sides){
  f.box(cream,x+s*1.015,h*.5,z+.123,.26,h,.3);
  for(const y of [.47,1.72])f.box(dark,x+s*.54,y,z+.171,.669,.103,.091);
  f.ring(gold,x+s*.197,1.17,z+.164,.104,.024);
 }
 for(let j=0;j<3;j++)f.box(stone,x,.08+j*.093,z+.451-j*.14,2.62-j*.22,.13,.58);
}
function clock(f,x,y,z,r){
 f.cyl(dark,x,y,z,r,r,.233,32,pi/2).cyl(0xffe6af,x,y,z+.121,r*.87,r*.87,.042,32,pi/2).ring(gold,x,y,z+.146,r*.933,r*.078,0,0,32);
 for(let j=0;j<12;j++){
  const a=pi*j/6;
  f.box(oak,x+r*.72*sin(a),y+r*.72*cos(a),z+.166,.06,r*.18,.062,0,0,-a);
 }
 f.rod(dark,[x,y,z+.21],[x-r*.49,y+r*.21,z+.21],.065,.033)
  .rod(dark,[x,y,z+.21],[x+r*.42,y+r*.53,z+.21],.056,.026).rock(red,x,y,z+.25,.096);
}
function tower(f,x,z,h,r,c){
 f.cyl(stone,x,.284,z,r*1.15,r*1.213,.63,10).cyl(ivory,x,h/2,z,r*.93,r,h,10);
 for(const y of [.644,h*.54,h-.38,h-.071])f.cyl(y>h-.45?gold:stone,x,y,z,r*1.055,r*1.04,.137,10);
 for(let j=0;j<8;j++){
  const a=j*pi/4;
  f.box(shade,x+sin(a)*r*.94,h-.82,z+cos(a)*r*.94,.153,.655,.083,0,a);
 }
 cap(f,x,h,z,r*1.14,2.23*r,c);
}
function castle(){
 const f=new Form();
 f.box(shade,0,.34,0,12,.8,5.71).box(cream,0,2.21,0,10.7,4.21,4.65);
 for(let j=0;j<5;j++)f.box(tint(blue,.8+.09*j),0,4.45+j*.34,0,10.9-j*.51,.421,5.23-j*.94);
 for(const s of sides){
  for(const k of sides)tower(f,5.36*s,1.99*k,k===1?4.89:6.26,1.13,blue);
  tower(f,s*2.87,-1.4,6.825,.872,sea);
  for(let i=0;i<3;i++)for(const y of [1.58,3.39])windowPane(f,s*(2.05+i),y,2.34,1.01,i%2?glass:light);
  f.box(ruby,s*1.53,2.84,2.91,.536,2.3,.129).gem(gold,s*1.53,2.8,2.99,.204,.463,.042);
 }
 tower(f,0,-.68,8.29,1.547,blue);
 f.box(ivory,0,2.52,1.87,3.49,5,1.963);
 cap(f,0,5.034,1.87,2,1.981,blue);
 doorway(f,0,2.86);f.ring(gold,0,4.16,2.94,.674,.085).gem(sea,0,4.16,2.91,.584,.591,.185);
 return asset(f,'Palácio das Sete Torres');
}
function hall(){
 const f=new Form();
 f.box(shade,0,.22,0,7,.49,4.7).box(ivory,0,1.98,0,6.72,3.59,4.24);
 for(let i=0;i<7;i++){
  f.box(tint(red,.84+.073*i),0,3.8+i*.297,0,7.12-i*.052,.338,4.88-.687*i);
 }
 for(const s of sides){
  for(const x of [1.81,3.18]){
   f.box(oak,x*s,1.96,2.125,.184,3.666,.198).box(gold,x*s,3.56,2.145,.349,.185,.366);
  }
  for(const y of [1.16,2.718])windowPane(f,s*2.48,y,2.16,1.056);
  f.box(oak,2.41*s,1.922,2.11,1.68,.175,.21);
  f.box(red,1.536*s,2.75,2.462,.532,2.153,.087).gem(light,1.536*s,2.671,2.523,.221,.463,.053);
  f.cyl(dark,s*3.035,4.92,-1,.29,.31,2.467,7).cyl(stone,s*3.035,6.118,-1,.385,.385,.22,7);
 }
 f.box(cream,0,3.29,1.186,2.74,6.52,2.32).box(oak,0,3.747,1.148,2.998,.25,2.7);
 for(const s of sides)f.box(oak,s*1.303,4.992,2.39,.131,2.812,.155);
 doorway(f,0,2.362,2.044);clock(f,0,5.046,2.456,1.065);
 cap(f,0,6.45,1.163,1.944,2.203,sea);
 return asset(f,'Paço do Relógio');
}
function academy(stars){
 const f=new Form(),c=stars?0x63489c:0x226990;
 f.cyl(shade,0,.281,0,2.582,2.643,.609,12).cyl(ivory,0,2.052,0,2.262,2.331,3.994,12);
 for(const y of [.571,3.6,4.05])f.cyl(gold,0,y,0,2.473,2.456,.176,16);
 f.oval(c,0,4.057,0,2.427,2.17,2.427,0,18);
 for(let j=0;j<8;j++){
  f.ring(gold,0,4.083,0,2.24,.039,0,j*pi/8,28);
 }
 for(const s of sides){
  tower(f,2.67*s,.026,stars?3.34:4.883,.839,c);
  windowPane(f,1.68*s,1.924,1.545,.91,glass);
 }
 doorway(f,0,2.29,1.77);
 f.cyl(gold,0,6.325,0,.113,.19,1.121,8).gem(glass,0,6.995,0,.318,.641,.301);
 if(stars)f.ring(gold,0,6.99,0,.917,.089,.734,.282,24);
 return asset(f,stars?'Observatório de Yoki':'Capela dos Vitrais');
}
function spring(){
 const f=new Form();
 f.cyl(shade,0,.081,0,1.61,1.671,.15,28).cyl(cream,0,.224,0,1.51,1.56,.242,28)
  .cyl(sea,0,.36,0,1.404,1.41,.127,28).ring(ivory,0,.398,0,1.421,.106,pi/2,0,32)
  .cyl(stone,0,.808,0,.192,.482,.834,12).cyl(gold,0,1.127,0,.789,.22,.19,18)
  .cyl(glass,0,1.239,0,.77,.77,.065,18).ring(cream,0,1.272,0,.78,.057,pi/2)
  .cyl(ivory,0,1.456,0,.074,.217,.51,10).gem(glass,0,2.113,0,.284,.577,.285)
  .ring(gold,0,2.123,0,.489,.039,.9,.51);
 for(let i=0;i<8;i++){
  const a=pi*i/4;
  f.rock(gold,1.414*sin(a),.461,1.414*cos(a),.124);
  for(let j=0;j<7;j++){
   const p=t=>[(.654+.565*t)*sin(a),1.28+.39*t-1.224*t*t,(.654+.565*t)*cos(a)];
   f.rod(j%2?0x55caf6:0x94e6ff,p(j/7),p((j+1)/7),.034,.039,5);
  }
 }
 return asset(f,'Fonte da Aurora');
}
function pergola(){
 const f=new Form();
 for(const s of sides){
  for(const k of sides)f.cyl(ivory,s*2,1.19,k*.862,.144,.205,2.42,8);
  f.box(oak,0,2.311,s*.862,5.42,.18,.212);
 }
 for(let i=-5;i<=5;i++){
  f.box(oak,i*.486,2.49,0,.18,.15,2.79);
  f.rock(0x388448,i*.454,2.613,.75*cos(i*1.44),.74,.341,.807);
  for(let j=0;j<4;j++)f.rock(j%2?0xff7594:red,i*.49+.195*cos(j),2.82+.184*sin(j),.69*cos(i*1.44)+.416*sin(j*3.8),.144);
 }
 f.box(stone,0,.271,0,4.544,.56,1.42).box(0x3c914c,0,.617,0,4.131,.344,1.28);
 return asset(f,'Pérgola das Rosas');
}
function watch(){
 const f=new Form();
 tower(f,0,0,3.56,1.024,red);
 f.box(ruby,0,2.04,1.048,.648,1.436,.086).gem(gold,0,2.174,1.116,.254,.413,.055);
 return asset(f,'Torre da guarda');
}
function launch(){
 const f=new Form();
 f.loft(0x874531,[[0,.374,1.26],[.396,.606,1.773],[.49,.581,1.72,0,0,cream]],8)
  .box(0xb26e3d,0,.518,0,.948,.106,2.572).cyl(oak,0,1.56,0,.036,.063,2.23,8);
 for(const s of sides){
  f.rod(gold,[0,2.49,0],[.553*s,.721,.36],.015);
  f.box(cream,0,.631,s*.928,.973,.087,.281);
 }
 for(let j=0;j<8;j++){
  const a=j*pi/8;
  f.box(j%3?ivory:red,0,.973+.19*j,.25*sin(a),1.21-.057*j,.207,.048,0,.27);
 }
 f.box(ruby,.25,2.686,0,.523,.222,.059);
 return asset(f,'Barco do canal');
}
export function registerRoyal(table){
 let f=new Form();
 f.box(shade,0,.262,0,1.003,.592,1.059);
 for(let i=0;i<6;i++){
  const y=.582+i*.278;
  f.box(i%2?stone:0xc5a588,0,y,0,.994,.262,.862);
  if(i%2)f.box(0x9c7e6d,0,y,0,.024,.277,.875);
 }
 f.box(cream,0,2.19,0,1.003,.201,1.022).box(stone,0,2.48,0,.479,.41,.918);
 table.rampart=f.geometry();
 f=new Form();
 f.cyl(oak,0,.571,0,.087,.174,1.254,8);
 for(let i=0;i<4;i++)f.rock([0x175844,0x1a7452,0x32844a,0x5baa4d][i],0,.984+i*.47,0,.66-.11*i,.874,.66-.11*i);
 table.cypress=f.geometry();
 f=new Form();
 f.cyl(oak,0,.781,0,.112,.221,1.584,8);
 for(let i=0;i<10;i++){
  const a=i*2.4,x=.838*sin(a),z=.76*cos(a),y=1.714+i*.114;
  f.rod(oak,[0,1.11,0],[x,y,z],.101,.057)
   .rock([0xfa8186,0xf05983,0xffb2a5][i%3],x,y,z,.824,.678,.825,0,1)
   .rock(0xffcab3,x+.26,y+.412,z,.496,.283,.493);
 }
 f.rock(0xffadb0,0,2.813,0,1.117,.671,1.04,0,1);table.blossom=f.geometry();
 f=new Form();
 for(const s of sides)f.box(oak,s*.583,.246,0,.122,.54,.62).box(oak,s*.583,.697,-.246,.114,.706,.094);
 for(let j=0;j<3;j++)f.box(0xae5937,0,.52,j*.163-.16,1.626,.079,.146);
 f.box(0xb9633a,0,.912,-.232,1.562,.265,.082);
 table.bench=f.geometry();
 f=new Form();
 f.cyl(stone,0,.197,0,.205,.306,.449,8).cyl(oak,0,1.493,0,.051,.095,2.928,8)
  .gem(gold,0,3.029,0,.137,.27,.133).box(gold,0,2.771,0,1.279,.078,.069)
  .box(red,0,2.143,.081,1.014,1.18,.075).gem(red,0,1.55,.081,.51,.412,.046)
  .gem(light,0,2.046,.134,.332,.481,.067).gem(sea,0,2.046,.199,.19,.32,.06);
 table.pennant=f.geometry();
}
export function buildRoyal(g,building,place){
 const t=g.town,cache=new Map();
 t.rotors=[];t.boats=[];
 function install(key,make,x,z,rotation=0){
  if(!cache.has(key))cache.set(key,make());
  const root=cache.get(key).clone();
  root.rotation.y=rotation;building(root,x,z);
  const rotor=root.getObjectByName('Velas');if(rotor)t.rotors.push(rotor);
 }
 for(const h of t.homes)install(h.district+h.variant,()=>buildVillageHouseV6(h),h.x,h.z,h.r);
 for(const c of t.buildings){
  if(c.type==='forge')continue;
  const factory={palace:castle,hall,fountain:spring,observatory:()=>academy(true),belfry:()=>academy(false),garden:pergola};
  install(c.type,factory[c.type],c.x,c.z);
 }
 for(const o of t.towers)install('watch',watch,o.x,o.z);
 for(const v of t.gates)install('gate',gateway,v.x,v.z,v.vertical?pi/2:0);
 for(const z of cityBridges)place(bridge(3.65,3),49,z,0);
 for(const z of [9,27,39,50,60])t.boats.push(place(launch(),49,z,.014));
 settle(g);
 g.windmill=null;
}
export function animateRoyal(g,dt){
 const t=g.town;
 stroll(g,dt);
 if(g.reduce)return;
 for(const rotor of t.rotors)rotor.rotation.z+=dt*.54;
 for(const boat of t.boats){
  const phase=boat.position.z+g.t*1.34;
  boat.position.y=.018+.048*sin(phase);boat.rotation.z=.051*sin(phase*.88);
  boat.rotation.y=.192+.14*cos(phase*.72);
 }
}
