/** Viajantes de Hinária • Cel-shaded Anime 12-joint articulated rigs. */
import {buildDuo} from './duo.js';
import * as T from 'three';
import {Form,joint,animePaint,addOutline,smoothMount,shadow,sides,pi} from '../assets/sculpt.js';
import {accessories} from './weaponModels.js';

const gold=0xffca61, pearl=0xfff3d9, ink=0x211c35;
export const travelers=[
 // nome, título, forma, pele, cabelo, luz, íris, tecido, sombra, contraste
 ['Liora','Oráculo da Lua','moon',0xffdbc8,0x393773,0x9188ff,0x50e8ee,0x7651cc,0x252047,0x6af5e3],
 ['Kael','Correio do Sol','sun',0xe59867,0xd93029,0xffaf48,0xffae19,0xe64422,0x222337,0x19c6b6],
 ['Yura','Raposa da Neve','fox',0xffdbbb,0xfff2db,0xffae9d,0xff7039,0xfdf1d8,0x462337,0xe12a3f],
 ['Nilo','Príncipe das Marés','tide',0x965136,0x163258,0x2bcbcc,0x72eeff,0x167a91,0x152343,0x59fae5],
 ['Mei','Flor de Cerejeira','bloom',0xffcda7,0xe75984,0xffbcbd,0xa2d84a,0xb92759,0x381e3e,0x8cedb6],
 ['Soren','Corvo da Geada','crow',0xf5c4ae,0xc4dcf3,0xffffff,0x6d8aff,0x354267,0x181b33,0x7dceff],
 ['Naruto','Naruto Uzumaki','naruto',0xffc088,0xffd32d,0xfff1a2,0x22afff,0xff7014,0x142961,0x55baff],
 ['Luffy','Monkey D. Luffy','luffy',0xffcda1,0x181825,0x584843,0x231922,0xde1932,0x55162a,0xffba43],
 ['Goku','Son Goku','goku',0xffc594,0x151520,0x3d3c55,0x191824,0xff6b14,0x15358a,0xffe44d],
 ['Zoro','Roronoa Zoro','zoro',0xf4c7a0,0x43a858,0x8ae89c,0x2a332e,0x1d5438,0x152922,0x8e2438],
 ['Sasuke','Sasuke Uchiha','sasuke',0xf7cdb0,0x171926,0x3a4060,0x181824,0xedeff5,0x23294a,0x8f4dff],
 ['Jotaro','Jotaro Kujo','jotaro',0xf2c69e,0x171820,0x383c52,0x1f6b56,0x181a26,0x10121b,0xffd24a],
].map(([n,title,id,s,h,shine,eye,c,d,a])=>({n,title,id,s,h,shine,eye,c,d,a}));
const hex=c=>'#'+c.toString(16).padStart(6,'0');

// Painted in local coordinates, not a camera-facing sprite. Resting & battle expressions cached per traveler.
const faces=new Map();
function portrait(v,battle=false){
 if(typeof document==='undefined')return null;
 const key=v.id+(battle?'_b':'');
 if(faces.has(key))return faces.get(key);
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=512;
 const ctx=canvas.getContext('2d');
 const fierce=battle||['crow','sun','tide'].includes(v.id);
 function path(color,d,width=0){
  const p=new Path2D(d);
  if(width){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.stroke(p)}
  else{ctx.fillStyle=color;ctx.fill(p)}
 }
 function oval(color,x,y,w,h,angle=0){
  ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,w,h,angle,0,pi*2);ctx.fill();
 }
 ctx.fillStyle=hex(v.s);ctx.fillRect(0,0,512,512);
 for(const side of sides){
  ctx.save();ctx.translate(256,0);ctx.scale(side,1);
  const blush=ctx.createRadialGradient(124,360,1,124,360,68);
  blush.addColorStop(0,'#fb485e64');blush.addColorStop(1,'#ea405000');
  oval(blush,124,360,69,62);
  for(let i=0;i<3;i++)path('#a526444a','M'+(108+i*13)+' 361l6 -9',3);
  const line='#28182d';
  path(line,fierce?'M41 239Q99 202 158 209Q118 188 47 220Z':'M41 219Q99 188 158 221Q99 202 51 229Z');
  const socket=fierce?'M39 283Q89 250 161 249Q156 350 67 326Z':'M39 284Q67 217 163 258Q163 351 62 331Z';
  path('#fffaf5',socket);
  ctx.save();ctx.clip(new Path2D(socket));
  oval(line,97,283,44,61);
  const iris=ctx.createLinearGradient(0,252,0,337);
  iris.addColorStop(0,'#201934');iris.addColorStop(.69,hex(v.eye));iris.addColorStop(1,'#fff9c7');
  oval(iris,97,282,39,56);oval('#231932',97,277,21,35);
  oval('#ffffff',81,263,12,14);oval('#fffde7',115,307,7,7);
  oval('#ffffffcc',72,308,3,5);
  ctx.restore();
  path(line,fierce?'M37 288Q89 257 157 260L179 229Q152 241 122 242Q58 251 37 288':'M35 292Q68 231 153 268L158 293L183 243L162 251L172 231L150 244Q61 210 35 292');
  path(line,'M115 331Q143 324 151 309',4);
  if(v.id==='fox')path('#ca3745','M139 362L188 331L176 354Z');
  if(v.id==='sun')for(let j=0;j<4;j++)oval('#944938',59+j*13,350+(j%2)*7,3,3);
  ctx.restore();
 }
 path('#99483e9a','M254 344l-5 10 9 2',4);
 if(battle){
  path('#28182d','M220 396Q256 381 292 396Q276 413 256 413Q236 413 220 396Z');
  path('#fffaf5','M230 395Q256 387 282 395Q256 404 230 395Z');
 }else{
  path('#692337',fierce?'M231 397Q256 401 282 389':'M232 392Q256 411 280 392',5);
 }
 if(v.id==='tide'||v.id==='moon')path(hex(v.a),'M256 211l11 19-11 17-11-17Z');
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 faces.set(key,map);return map;
}
function headMesh(head,v,map=portrait(v,false)){
 const geo=new T.SphereGeometry(1,40,32);
 const {position:p,uv}=geo.attributes;
 for(let i=0;i<p.count;i++){
  const y=p.getY(i), jaw=1-.38*Math.pow(Math.max(0,-y),2);
  const x=p.getX(i)*jaw,z=p.getZ(i);
  p.setXYZ(i,x*.335,y*.354,z*.315+.042*Math.max(0,-y));
  uv.setXY(i,z>=0?.5+x*.5:0,.5+y*.5);
 }
 geo.computeVertexNormals();
 const norm=geo.attributes.normal;
 for(let i=0;i<norm.count;i++){
  if(Math.hypot(norm.getX(i),norm.getY(i),norm.getZ(i))<.5)norm.setXYZ(i,0,p.getY(i)>=0?1:-1,0);
 }

 const face=new T.Mesh(geo,animePaint({map,color:map?0xffffff:v.s,vertexColors:false,face:true}));
 face.name='Expressão';addOutline(face,0.010,0x1c1028);head.add(face);return face;
}

const mount=(form,node,mat,name)=>smoothMount(form,node,mat,name,0.46,0.011);

// A tapered, bent lock. Sections go from tip to root, with a band of reflected light.
function lock(f,v,x,y,z,u,h,w,side=0,col=v.h,light=v.shine){
 const at=(t,r,c)=>[y+(h-y)*t,w*r,w*r*.60,x+(u-x)*t+side*Math.sin(pi*t),z+.045*Math.sin(pi*t),c];
 f.loft(col,[at(0,.013,col),at(.27,.65,col),at(.58,1,col),at(.68,.99,light),at(.76,.97,col),at(1,.56,col)],12);
}
function flower(f,x,y,z,r){
 for(let i=0;i<5;i++){
  const a=i*2*pi/5;
  f.oval(i%2?pearl:0xffcbc0,x-Math.sin(a)*r*.67,y+Math.cos(a)*r*.67,z,r*.44,r*.71,r*.25,a,10);
 }
 f.oval(gold,x,y,z+.02,r*.37);
}
function style(r,v,mat){
 const {id,h,shine,a,d}=v, f=new Form();
 const short=['sun','tide','crow'].includes(id);
 const resting=portrait(v,false), active=portrait(v,true);
 const face=headMesh(r.head,v,resting);
 r.expression={face,resting,active};
 f.oval(h,0,.069,-.072,.381,.369,.325,0,32);
 // Forehead fringe, graduated temple pieces and sculpted back layers.
 f.loft(h,[[.145,.34,.332],[.232,.35,.321],[.34,.281,.255],[.423,.153,.136],[.45,.046,.04]],28);
 for(const s of sides){
  f.oval(v.s,s*.314,-.082,-.001,.061,.086,.056,0,14);
  f.oval(gold,s*.343,-.145,.062,.026);
  f.gem(a,s*.343,-.212,.065,.027,.055,.026);
  lock(f,v,s*.30,short?-.17:-.34,.174,s*.26,.345,.086,s*.05);
  lock(f,v,s*.363,short?-.08:-.244,.077,s*.207,.383,.098,s*.062);
  for(let j=0;j<4;j++){
   const ang=(j+.55)*.394;
   lock(f,v,s*.36*Math.cos(ang),short?-.275:-.42,-.081-.326*Math.sin(ang),s*.27*Math.cos(ang),.284,.098,s*.05);
  }
 }
 const bangs=id==='crow'?[[-.29,-.115,-.015],[-.19,-.178,.044],[-.085,-.058,.086],[.055,.088,.142],[.229,.059,.16]]:
 id==='sun'?[[-.25,.039,-.18],[-.052,.106,-.15],[.035,-.027,.078],[.18,.06,.128],[.248,.153,.18]]:
 id==='moon'?[[-.25,.041,-.179],[-.138,.06,-.091],[-.015,.016,.006],[.108,.066,.085],[.237,.051,.18]]:
 [[-.267,-.028,-.15],[-.131,.043,-.06],[.013,-.043,-.05],[.113,.065,.04],[.256,.018,.14]];
 for(const [x,y,u] of bangs){
  const z=.315-.88*x*x;
  lock(f,v,x,y,z-.013,u,.315-Math.abs(u)*.38,.091,(x-u)*-.145);
 }
 if(id==='moon'){
  for(const s of sides){
   f.ring(gold,s*.351,.134,.041,.116,.018,0,s*.32,24);
   f.gem(a,s*.353,.107,.094,.04,.079,.027);
   const j=joint(r.head,'Mecha lunar',s*.32,.131,-.103),tail=new Form();
   lock(tail,v,s*.245,-1.181,-.239,0,.037,.142,s*.077);
   lock(tail,v,s*.137,-.91,-.154,0,.069,.11,s*.033,0x554695,shine);
   tail.ring(gold,s*.168,-.537,-.209,.134,.014,pi/2);
   mount(tail,j,mat,'Seda lunar');r.locks.push(j);
  }
  f.gem(gold,.225,.193,.336,.049,.089,.027).gem(a,.225,.193,.358,.028,.043,.024);
  f.gem(gold,.288,.151,.293,.024,.045,.016);
 }else if(id==='sun'){
  for(let j=-3;j<=3;j++){
   const x=j*.099;
   f.loft(h,[[.194,.111,.16,x,-.007],[.395-.012*j*j,.103,.121,x*1.08,.079,0xee5522],
    [.48-Math.abs(j)*.041,.065,.084,x*1.41+.011,.118,shine],[.635-Math.abs(j)*.072+(j%2)*.03,.002,.002,x*1.67+.08,.121]],10);
  }
  for(const s of sides)f.gem(a,s*.324,.055,.18,.048,.126,.041,-s*.5);
 }else if(id==='fox'){
  for(const s of sides){
   f.loft(h,[[.191,.139,.113,s*.253,-.028],[.352,.112,.086,s*.3,-.035],[.589,.006,.005,s*.398,-.015]],14);
   f.tri(0xed777c,[s*.192,.276,.067],[s*.393,.554,.023],[s*.376,.262,.067]);
   f.oval(a,s*.33,.154,.153,.089,.046,.047,-s*.32);
   f.ring(gold,s*.357,.128,.183,.058,.012);
  }
  flower(f,.288,.148,.289,.071);
 }else if(id==='tide'){
  for(const s of sides){
   f.loft(gold,[[.107,.073,.09,s*.339,.037],[.223,.07,.069,s*.428,.01],[.371,.041,.056,s*.484,-.03],[.483,.005,.004,s*.452,-.09]],12);
   for(let i=0;i<7;i++){
    const x=s*(.361+.047*Math.sin(i*.67));
    f.oval(i===4?gold:i%2?0x11567b:h,x,.048-i*.092,-.065,.072,.088,.082,s*.36,12);
   }
   f.gem(a,s*.329,-.622,-.092,.065,.133,.05);
  }
  f.ring(gold,0,.184,.035,.367,.016,pi/2,0,32);
 }else if(id==='bloom'){
  for(const s of sides){
   f.oval(h,s*.328,.265,-.064,.181,.192,.174,0,24);
   f.ring(d,s*.339,.265,-.051,.16,.022,0,s*.41,24);
   flower(f,s*.303,.241,.226,.09);
   for(let j=0;j<2;j++)lock(f,v,s*(.418-j*.075),-.478+j*.135,-.012,s*.38,.237,.033,s*.045,a,pearl);
  }
 }else{
  for(let j=-2;j<=2;j++){
   const x=j*.112;
   f.gem(j===0?a:d,x,.355-.014*j*j,.253,.063,.204-.034*Math.abs(j),.044,-j*.31);
   f.gem(pearl,x,.357-.014*j*j,.295,.024,.093,.016,-j*.31);
  }
  for(const s of sides)for(let i=0;i<3;i++)f.gem(d,s*(.34+i*.026),-.017+i*.066,.124,.045,.144,.047,-s*.92);
 }
 mount(f,r.head,mat,'Cabelo e adornos');
}

function outfit(r,v,mat,armor){
 const {id,c,d,a}=v,trim=[gold,0xda8450,0x96a6c8,0xf2f4ff][armor];
 const robe=['moon','fox','bloom'].includes(id), wing=id==='crow', sea=id==='tide';
 const wy=r.baseWaist, dy=-wy, dHip=r.dHip, kLeg=r.kLeg, kTorso=r.kTorso, kArm=r.kArm;

 // 1. Lower skirt / pelvis on r.unit (shifted up cleanly to sleek hip height)
 const pelvis=new Form();
 pelvis.loft(d,[[.588,.218,.15],[.758,.166,.115]],22);
 if(robe){
  pelvis.loft(c,[[.42,.335,.268,0,-.026,trim],[.45,.329,.263,0,-.025,d],[.50,.307,.246,0,-.019,c],[.744,.188,.141]],24);
  for(let i=0;i<16;i++){
   const t=2*pi*i/16;
   pelvis.gem(i%2?a:gold,.276*Math.sin(t),.56,.228*Math.cos(t)-.02,.018,.036,.018);
  }
 }else{
  pelvis.loft(c,[[.558,.253,.183,0,0,trim],[.596,.242,.181],[.73,.178,.125]],20);
 }
 pelvis.loft(a,[[.689,.221,.171,0,0,trim],[.709,.221,.17],[.79,.195,.152,0,0,trim]],20);
 pelvis.gem(d,0,.74,.181,.083,.086,.029).gem(trim,0,.74,.206,.055,.064,.014);
 pelvis.scale(.92,1,.92).translate(0,dHip,0);
 mount(pelvis,r.unit,mat,'Cintura de '+v.n);

 // 2. Articulated Upper Body on r.chest (sleek anime torso proportion)
 const body=new Form();
 body.loft(d,[[.74+dy,.166,.115],[.87+dy,.164,.12],[1.063+dy,.236,.151],[1.157+dy,.228,.125],[1.20+dy,.099,.085]],22);
 body.cyl(v.s,0,1.208+dy,0,.089,.073,.152,18);
 for(const s of sides){
  body.loft(c,[[.764+dy,.073,.067,s*.104,.063],[1.066+dy,.097,.112,s*.124,.051],[1.153+dy,.107,.105,s*.119,.033],[1.187+dy,.052,.074,s*.09,.018]],16);
  body.rod(trim,[s*.16,1.152+dy,.135],[0,.897+dy,.149],.018,.012,10);
  if(id==='fox'||id==='bloom')body.beam(a,[s*.139,1.164+dy,.146],[0,.952+dy,.161],.052,.026);
  if(sea||wing)for(let j=0;j<3;j++)body.rod(trim,[0,1.009-j*.06+dy,.158],[s*.141,1.04-j*.06+dy,.157],.007,.007,8);
 }
 body.loft(id==='sun'?a:c,[[1.11+dy,.183,.181],[1.17+dy,.265,.217],[1.24+dy,.206,.163],[1.265+dy,.157,.15]],22);
 body.gem(trim,0,1.119+dy,.209,.067,.092,.029).gem(a,0,1.118+dy,.239,.041,.061,.019);
 if(id==='bloom')flower(body,0,1.128+dy,.241,.069);
 body.scale(.92,kTorso,.92);
 mount(body,r.chest,mat,'Veste de '+v.n);

 r.cape=joint(r.chest,'Cauda e fitas',0,((id==='fox'?.737:1.14)+dy)*kTorso,-.145);
 const back=new Form();
 if(id==='fox'){
  back.loft(pearl,[[-.164,.064,.09,0,-.19,a],[-.078,.138,.215,0,-.14,0xd55a3b],[.122,.194,.211,.104,-.324,0xff9458],
   [.284,.16,.17,.215,-.411,pearl],[.417,.114,.126,.283,-.433],[.607,.004,.004,.389,-.424]],18);
 }else if(wing){
  for(const s of sides)for(let j=0;j<6;j++){
   const x=s*(.19+.074*j),y=-.422+.083*j;
   back.gem(j%2?c:d,x,y,-.144,.093,.378-j*.017,.062,-s*(.18+j*.194));
   back.gem(a,x,y-.056,-.205,.019,.182,.013,-s*(.18+j*.194));
  }
 }else if(id==='sun'||id==='bloom'){
  for(const s of sides){
   back.oval(a,s*.106,-.018,-.068,.157,.088,.072,s*.29,14);
   lock(back,v,s*.319,-.806+.109*s,-.18,0,.021,.072,s*.098,a,pearl);
  }
 }else{
  back.loft(d,[[-.86,.35,.047,0,-.23,trim],[-.819,.352,.055,0,-.217,c],[-.068,.239,.042,0,-.077],[.022,.171,.051,0,-.023]],20);
  back.gem(trim,0,-.46,-.231,.146,.214,.026).gem(d,0,-.46,-.252,.108,.167,.027).gem(a,0,-.46,-.271,.049,.087,.017);
 }
 back.scale(.94,1.16,.94);
 mount(back,r.cape,mat,'Adorno dorsal');

 // 3. Articulated Sleek Long Legs (Hip -> Thigh -> Knee -> Shin/Boot at y=0)
 const kneeOff=.325;
 const hands=[new Form(),new Form()];
 accessories(r.role,...hands);
 for(const s of sides){
  const leg=joint(r.unit,s<0?'Perna D':'Perna E',s*.10,r.hip,0);
  r.legs.push(leg);
  const thigh=new Form();
  thigh.loft(d,[[-kneeOff,.082,.088],[-.19,.098,.109],[-.02,.106,.11],[.044,.088,.105]],16);
  if(!robe)thigh.cyl(c,0,-.125,0,.126,.104,.218,16);
  thigh.scale(.88,kLeg,.88);
  mount(thigh,leg,mat,'Coxa');

  const knee=joint(leg,s<0?'Joelho D':'Joelho E',0,-kneeOff*kLeg,0);
  r.knees.push(knee);
  const shin=new Form();
  shin.loft(d,[[-.295,.076,.086],[-.066,.091,.084],[.01,.082,.088]],16);
  shin.loft(id==='fox'?c:d,[[-.326,.092,.153,0,.052,ink],[-.283,.094,.16,0,.054],[-.22,.081,.124,0,.036],[-.145,.08,.096],[-.008,.099,.096,0,0,trim],[.02,.10,.10]],16);
  shin.gem(a,0,-.071,.098,.037,.069,.017);
  shin.scale(.88,kLeg,.88);
  mount(shin,knee,mat,'Botas');

  // 4. Articulated Sleek Arms (Shoulder -> Upper Sleeve -> Elbow -> Forearm/Hand/Weapon)
  const arm=joint(r.chest,s<0?'Braço D':'Braço E',s*.242,(1.095+dy)*kTorso,0);
  if(s<0)r.armR=arm;else r.armL=arm;
  const elbowOff=.235;
  const upper=new Form();
  upper.loft(c,[[-elbowOff,.081,.084],[-.046,.102,.109],[.038,.093,.087],[.081,.053,.061]],16);
  upper.oval(armor?trim:d,0,.006,0,.131,.103,.134,0,16);
  upper.cyl(trim,0,-.052,0,.139,.135,.027,16);
  upper.gem(a,0,-.016,.139,.039,.055,.018);
  upper.scale(.86,kArm,.86);
  mount(upper,arm,mat,'Manga');

  const elbow=joint(arm,s<0?'Cotovelo D':'Cotovelo E',0,-elbowOff*kArm,0);
  if(s<0)r.elbowR=elbow;else r.elbowL=elbow;
  const cuff=robe?.158:.089;
  const fore=new Form();
  fore.loft(c,[[-.184,cuff,cuff,0,0,trim],[-.16,cuff,cuff,0,0,a],[-.122,cuff*.91,cuff*.91],[.015,.081,.084]],16);
  fore.oval(d,0,-.246,0,.076,.103,.088,0,14);
  fore.scale(.86,kArm,.86);
  mount(fore,elbow,mat,'Antebraço');

  const held=hands[s<0?0:1];
  if(held.xyz.length){
   const grip=joint(elbow,'Insígnia',s*(s>0?.068:r.role==='mage'||r.role==='druid'?.072:.038),-(s>0?.19:.252)*kArm,.048);
   if(s<0){r.weapon=grip;grip.rotation.y=r.aim?-.966:-.28}
   else {grip.rotation.set(-.18,1.02,.12)}
   smoothMount(held,grip,mat,'Classe',0.58,0.010);
  }
 }
}
export function travelerRig(v,role,armor=0){
 const root=new T.Group(),unit=joint(root,'Tronco'),mat=animePaint({side:T.DoubleSide});
 const baseHip=.671, hip=.91, dHip=hip-baseHip, baseWaist=.74, waistY=baseWaist+dHip;
 const kLeg=hip/baseHip, kTorso=1.15, kArm=1.18;
 const chest=joint(unit,'Peito',0,waistY,0);
 const r=root.userData.r={unit,chest,waistY,baseWaist,dHip,kLeg,kTorso,kArm,role,hip,legs:[],knees:[],locks:[],amp:.88,aim:role==='ranger',sw:1.72,height:2.32};
 root.name=v.n;
 // Sleek 4.7-head anime proportion: proportional head seated right atop the elongated neck!
 r.head=joint(chest,'Cabeça',0,(1.28-baseWaist)*kTorso+.225,0);
 r.head.scale.setScalar(.73);
 if(['naruto','luffy','goku','zoro','sasuke','jotaro'].includes(v.id))buildDuo(r,v,mat,headMesh,mount);
 else{
  style(r,v,mat);
  outfit(r,v,mat,armor);
 }
 shadow(root,.39,.313);
 return root;
}
