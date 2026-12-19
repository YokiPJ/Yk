/**
 * Sessão Anime (Naruto, Luffy, Goku & Zoro) • 12 juntas articuladas + Transformações 3D Reais
 * - Naruto -> Modo Kurama (KCM): traje/cabelo chakra dourado, olhos de raposa, magatamas e manto 3D
 * - Luffy  -> Gear 5 (Nika): cabelo branco flamejante, roupa toda branca, faixa lilás, nuvem Hagoromo 3D e chapéu nas costas
 * - Goku   -> Super Saiyajin (SSJ): cabelo dourado espetado para cima, olhos verde-esmeralda e sobrancelhas douradas
 * - Zoro   -> Rei do Inferno (Santoryu): bandana preta na cabeça, 3ª katana (Wado Ichimonji) na boca e lâminas com Haki
 */
import * as T from 'three';
import {Form,joint,sides,pi,animePaint,smoothMount} from '../assets/sculpt.js';

const navy=0x122556,blue=0x20499c,silver=0xb8cee5,orange=0xff7716,cream=0xfff4db,
      blond=0xffd32d,black=0x191824,red=0xce1528,wine=0x8c1025,lemon=0xffcc28,
      straw=0xeaaa48,edge=0xa56528,moss=0x45ad5c,mossHi=0x7ce68f,coatGreen=0x1d593b,
      coatDark=0x123826,sashRed=0x961f36,gold=0xffcb52,enmaPurple=0x6f2ca8,steel=0xcce0f5,
      kcmGold=0xffb824,kcmBright=0xfff08a,kcmCore=0xff7b14,g5White=0xf6f8ff,g5Cloud=0xe2ebff;

const maps=new Map();

function expression(v,battle,tf=null){
 if(typeof document==='undefined')return null;
 const key=`${v.id}_${Number(battle)}_${tf||'base'}`;
 if(maps.has(key))return maps.get(key);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
 const c=canvas.getContext('2d'),id=v.id;
 const kcm=id==='naruto'&&tf==='kcm';
 const g5=id==='luffy'&&tf==='gear5';
 const ssj=id==='goku'&&tf==='ssj';
 const asura=id==='zoro'&&tf==='asura';
 const susanoo=id==='sasuke'&&tf==='susanoo';
 const starplat=id==='jotaro'&&tf==='starplatinum';
 const ink=kcm?'#2b1204':'#211a28';

 c.fillStyle=kcm?'#ffd06e':'#'+v.s.toString(16).padStart(6,'0');
 c.fillRect(0,0,512,512);
 c.lineCap='round';c.lineJoin='round';
 function path(d,color=ink,w=0){
  const shape=new Path2D(d);
  if(!w){c.fillStyle=color;c.fill(shape)}
  else{c.strokeStyle=color;c.lineWidth=w;c.stroke(shape)}
 }
 function oval(x,y,r,h,fill){
  c.beginPath();c.ellipse(x,y,r,h,0,0,2*pi);c.fillStyle=fill;c.fill();
 }
 for(const side of sides){
  c.save();c.translate(256,0);c.scale(side,1);
  if(id==='naruto'||id==='luffy'){
   const blush=c.createRadialGradient(146,337,2,146,337,62);
   blush.addColorStop(0,kcm?'#ff781c55':'#ef553b59');blush.addColorStop(1,'#f65e3a00');
   oval(146,337,66,66,blush);
  }
  if(id==='naruto'){
   path('M26 245 Q92 184 157 212 Q112 201 44 252Z',kcm?'#3a1400':'#713619');
   path('M30 240 Q102 188 146 209 Q93 195 37 234Z',kcm?'#ffaa1c':'#e17515');
   const eye='M37 267Q92 210 162 255Q154 326 74 312Q49 307 37 267Z';
   path(eye,kcm?'#fff3b0':'#fffdf5');
   c.save();c.clip(new Path2D(eye));
   const iris=c.createLinearGradient(0,237,0,318);
   if(kcm){
    iris.addColorStop(0,'#c42200');iris.addColorStop(.52,'#ff8800');iris.addColorStop(1,'#fff266');
    oval(96,270,41,47,ink);oval(96,270,36,42,iris);
    oval(96,270,7,35,'#1c0600'); // Kurama vertical fox slit pupil!
    oval(82,254,9,9,'#fff');
   }else{
    iris.addColorStop(0,'#0a2959');iris.addColorStop(.55,'#0986d4');iris.addColorStop(1,'#83fffd');
    oval(96,270,41,47,ink);oval(96,270,36,42,iris);oval(96,267,18,25,'#10102d');
    oval(82,254,10,10,'#fff');oval(112,290,6,5,'#c7fffe');
   }
   c.restore();
   path('M33 270Q87 196 172 250L153 277L155 254Q95 221 33 270');
   path('M69 311Q113 324 149 297',ink,3);
   path('M119 331Q154 319 207 320 M122 350L199 356 M118 368L178 391',kcm?'#1a0a00':'#572d2b',kcm?8:5);
  }else if(id==='luffy'){
   if(g5){
    // Swirling white Gear 5 Nika eyebrows + crimson ringed eyes!
    path('M42 224 Q108 176 164 220 Q176 202 158 194','#ffffff',11);
    path('M42 224 Q108 176 164 220','#241c34',3);
    oval(104,272,56,51,ink);oval(104,272,52,47,'#ffffff');
    oval(102,272,33,34,'#a8102c');oval(102,272,25,26,'#ff4d6d');
    oval(102,272,16,17,'#ffffff');oval(102,272,10,11,'#1a0c1c');
    oval(92,260,7,7,'#ffffff');
   }else{
    path(battle?'M46 219Q113 184 160 222':'M46 223Q107 180 162 228',ink,4);
    if(battle){
     oval(104,270,59,53,ink);oval(104,272,55,50,'#fffdf8');oval(101,270,16,17,ink);
     oval(96,264,4,4,'white');
    }else{
     path('M39 295 Q102 194 164 281 Q105 231 46 298Z');
     path('M51 267Q104 210 152 261','#753b31',3);
    }
   }
   if(side===1)path('M91 319 Q138 334 178 300 M117 315l-2 17 M145 312l4 15','#572832',4);
  }else if(id==='goku'){
   // Dragon Ball eyebrows (golden in SSJ!) + glowing emerald-teal SSJ eyes!
   const browCol=ssj?'#f2bd1d':ink;
   path(battle||ssj?'M20 250 L156 196 L150 218 L24 264 Z':'M26 238 L154 202 L148 220 L30 250 Z',browCol);
   if(ssj)path('M20 250 L156 196 L150 218 L24 264 Z','#7a5200',3);
   const eye=battle||ssj?'M26 266 L152 224 L146 310 L44 312 Z':'M30 264 L152 232 L146 314 L46 314 Z';
   path(eye,'#ffffff');
   c.save();c.clip(new Path2D(eye));
   if(ssj){
    const ssjEye=c.createLinearGradient(0,234,0,312);
    ssjEye.addColorStop(0,'#008f7a');ssjEye.addColorStop(.55,'#19e6b8');ssjEye.addColorStop(1,'#b8fff0');
    oval(92,276,36,44,'#0d3b38');oval(92,276,31,38,ssjEye);oval(92,276,12,17,'#09211f');
    oval(80,262,10,10,'#ffffff');
   }else{
    oval(92,276,34,42,ink);oval(92,276,22,29,'#141522');oval(80,262,9,9,'#ffffff');
   }
   c.restore();
   path(eye,ink,6);
  }else if(id==='zoro'){
   path('M24 246 L154 200 L148 218 L28 258 Z',asura?'#101512':'#1d4d2c');
   if(side===1){
    path('M42 284 Q96 274 148 286',ink,7);
    path('M96 190 L108 358','#6e2b36',8);
    path('M94 192 L106 356','#a6505c',3);
   }else{
    const eye='M30 264 L154 236 L146 306 L48 308 Z';
    path(eye,asura?'#fff2f4':'#fffdf8');
    c.save();c.clip(new Path2D(eye));
    if(asura){
     // Glowing King-of-Hell crimson/emerald Demon Eye!
     oval(96,274,34,40,'#2b0612');
     oval(96,274,26,31,'#ff2e4c');
     oval(96,274,11,15,'#ffffff');
    }else{
     oval(96,274,30,36,ink);oval(96,274,23,28,'#3a5446');oval(96,274,11,14,ink);
     oval(86,264,7,7,'#ffffff');
    }
    c.restore();
    path(eye,ink,6);
   }
  }else if(id==='sasuke'){
   // Cool sharp Uchiha eyebrows & almond eyes -> Mangekyo Sharingan (right) + Rinnegan (left) in Susanoo!
   path(battle||susanoo?'M28 242 Q94 202 156 226 Q110 212 34 252 Z':'M30 236 Q96 204 156 232 Q104 220 38 246 Z',ink);
   const eye='M34 274 Q94 234 156 262 Q148 318 76 312 Q46 306 34 274 Z';
   path(eye,susanoo&&side===1?'#e9d8fd':'#fffdf8');
   c.save();c.clip(new Path2D(eye));
   if(susanoo&&side===1){
    // Iconic Purple Rinnegan with concentric ripple rings!
    oval(95,274,40,42,'#6b21a8');
    oval(95,274,32,34,'#9333ea');
    oval(95,274,23,25,'#c084fc');
    oval(95,274,14,15,'#7e22ce');
    oval(95,274,6,7,'#1a0826');
    c.strokeStyle='#240836';c.lineWidth=3;
    for(const rr of [13,22,31]){c.beginPath();c.arc(95,274,rr,0,2*pi);c.stroke();}
   }else if(susanoo){
    // Crimson Mangekyo Sharingan!
    oval(95,274,38,40,'#2b050b');
    oval(95,274,31,33,'#e11d48');
    oval(95,274,18,19,'#180408');
    oval(95,274,8,9,'#fb7185');
    oval(83,262,7,7,'#ffffff');
   }else{
    oval(95,274,34,38,'#11111a');
    oval(95,274,22,26,'#1e2030');
    oval(83,262,8,8,'#ffffff');
   }
   c.restore();
   path('M30 276 Q92 228 162 260 L152 272 Q94 244 34 278 Z',ink);
   path('M64 312 Q106 318 144 300',ink,3);
  }else if(id==='jotaro'){
   // Chiseled JoJo brow, intense emerald-gold eyes & iconic Stardust Crusaders cheek/jaw shading lines!
   path(battle||starplat?'M22 246 L156 196 L150 218 L26 260 Z':'M26 238 L154 202 L148 220 L30 250 Z',ink);
   const eye='M30 264 L152 234 L144 308 L46 310 Z';
   path(eye,'#fffdf8');
   c.save();c.clip(new Path2D(eye));
   oval(94,274,32,38,ink);
   oval(94,274,25,30,starplat?'#2dd4bf':'#248f72');
   oval(94,274,11,14,ink);
   oval(83,263,8,8,'#ffffff');
   c.restore();
   path(eye,ink,6);
   // Iconic Araki JoJo facial hatching lines under cheekbones & jaw
   path('M58 326 L124 342 M66 340 L118 352 M138 308 L156 364','#7a4b36',3.5);
  }
  c.restore();
 }
 path('M252 289L243 327L255 333',kcm?'#a84c0c':'#aa5133',4);
 if(g5){
  const grin='M134 344Q256 374 378 344Q356 468 256 468Q156 468 134 344Z';
  path(grin,'#ffffff');path(grin,ink,6);
  path('M158 370L172 392Q256 382 340 392L354 370','#7d6678',3.5);
 }else if(id==='goku'){
  if(battle||ssj){
   const shout='M174 374 Q256 352 338 374 Q324 446 256 446 Q188 446 174 374 Z';
   path(shout,'#8f1c2b');path('M186 376 Q256 364 326 376 L316 394 Q256 386 196 394 Z','#ffffff');path(shout,ink,6);
  }else{
   const grin='M166 370 Q256 388 346 366 Q326 436 256 434 Q186 436 166 370 Z';
   path(grin,'#fffdf7');path(grin,ink,5);
   path('M184 388 Q256 404 328 386','#8c6e72',3);
  }
 }else if(id==='zoro'){
  if(battle||asura){
   const snarl='M178 378 Q256 362 334 378 Q316 426 256 426 Q196 426 178 378 Z';
   path(snarl,'#fffdf8');path(snarl,ink,5);
   path('M192 394 Q256 390 320 394',ink,3);
  }else{
   path('M200 392 Q264 398 318 376',ink,6);
  }
 }else if(id==='sasuke'){
  if(battle||susanoo){
   const grit='M196 384 Q256 370 316 384 Q302 414 256 414 Q210 414 196 384 Z';
   path(grit,'#fffdf8');path(grit,ink,5);
   path('M206 396 Q256 393 306 396',ink,3);
  }else{
   path('M212 390 Q262 398 308 380',ink,5.5);
  }
 }else if(id==='jotaro'){
  if(battle||starplat){
   // Fierce "ORA!" shout
   const ora='M182 374 Q256 356 330 374 Q316 438 256 438 Q196 438 182 374 Z';
   path(ora,'#7a1826');path('M194 376 Q256 366 318 376 L310 392 Q256 384 202 392 Z','#ffffff');path(ora,ink,6);
  }else{
   // Stoic JoJo scowl
   path('M204 394 Q256 384 308 396',ink,6);
   path('M232 412 L280 412','#7a4b36',3);
  }
 }else if(battle||kcm){
  path(id==='naruto'?'M205 389Q250 378 306 388':'M171 372Q258 426 341 369',ink,5);
 }else{
  const grin=id==='naruto'?'M157 373Q244 387 355 367Q326 447 251 442Q180 438 157 373Z':
    'M136 346Q253 370 376 346Q353 467 256 468Q158 465 136 346Z';
  path(grin,'#fffdf7');path(grin,ink,5);
  path(id==='naruto'?'M175 386Q247 411 340 384':'M158 368L171 390Q257 377 342 390L354 368','#90646a',3);
 }
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
 maps.set(key,tex);return tex;
}

function tufts(f,n,colOverride=null){
 const col=colOverride??(n?blond:black);
 for(let i=0;i<18;i++){
  const a=2*pi*i/18,x=Math.sin(a),z=Math.cos(a);
  if(z>.51)continue;
  const y=(n?-.082:-.162)-.046*Math.cos(i*5);
  f.loft(col,[[y,.002,.002,.389*x,.372*z],[.057,.084,.079,.29*x,.273*z],[.165,.058,.051,.263*x,.249*z]],10);
 }
}

function ninjaHead(f,r,mat,tf){
 f.oval(blond,0,.149,-.053,.386,.331,.34,0,28);
 tufts(f,true);
 for(const [count,radius,y,reach,h] of [[14,.276,.221,.481,.408],[10,.191,.313,.366,.541],[6,.093,.374,.17,.612]]){
  for(let i=0;i<count;i++){
   const a=2*pi*(i+.33)/count,x=Math.sin(a),z=Math.cos(a),lift=.047*Math.cos(i*8.1);
   const end=[h+lift,.002,.002,reach*x+.048,reach*z-.031];
   f.loft(blond,[[y-.032,.096,.097,x*radius,z*radius-(z>.56?.051:0)],[y+.032,.094,.095,x*radius*1.1,z*radius*1.1-(z>.56?.062:0)],
    [(y+h+lift)/2,.071,.071,x*(radius+reach)/2,z*(radius+reach)/2,0xffdf3a],end],8);
  }
 }
 f.loft(blue,[[.063,.366,.345],[.092,.38,.356],[.225,.382,.358],[.256,.356,.34]],36);
 f.loft(silver,[[.083,.218,.036,0,.337],[.102,.24,.055,0,.337],[.215,.24,.055,0,.337],[.235,.219,.042,0,.337]],32);
 for(const s of sides)for(const y of [.115,.159,.201])f.oval(0x485473,s*.191,y,.371,.011,.011,.009);
 const leaf=[[.077,.217],[.031,.193],[.003,.201],[-.023,.198],[-.045,.179],[-.052,.138],[-.087,.125],[-.053,.17],
 [-.05,.132],[.021,.118],[.043,.132],[.048,.16],[.031,.181],[.006,.18],[-.009,.162],[-.002,.147],[.014,.15]];
 for(let i=1;i<leaf.length;i++)f.rod(navy,[...leaf[i-1],.396],[...leaf[i],.396],.0055);
 for(const s of sides){
  const knot=joint(r.head,'Laço da bandana',.06,.131,-.334);
  r.locks.push(knot);
  smoothMount(new Form().loft(navy,[[-.54+s*.061,.04,.014,s*.19,-.148],[-.268,.042,.02,s*.124,-.115],[0,.032,.015]],10),knot,mat,'Fita');
 }

 // Hidden 3D KCM2 Kurama Chakra Fox-Ear Horns & Swept Crown Flames (shown in Modo Kurama!)
 const kf=new Form();
 for(const s of sides){
  // Main swept-back fox-ear chakra horns
  kf.loft(kcmCore,[
   [.22,.088,.082,s*.17,-.01,kcmCore],
   [.41,.068,.062,s*.24,-.12,kcmGold],
   [.58,.005,.005,s*.31,-.26,kcmBright]
  ],10);
  // Secondary back-swept chakra flame tufts
  kf.loft(kcmGold,[
   [.26,.064,.060,s*.08,-.08,kcmGold],
   [.42,.048,.045,s*.14,-.22,kcmBright],
   [.54,.004,.004,s*.20,-.36,0xffffff]
  ],8);
 }
 const horns=smoothMount(kf,r.head,animePaint({side:T.DoubleSide}),'Chamas Kurama',0.44,0.007);
 horns.visible=false;
 tf.showParts.push(horns);
}

function pirateHead(head,r,tf){
 // Base Black Hair
 const hf=new Form();
 hf.oval(black,0,.097,-.068,.381,.331,.345,0,30);
 tufts(hf,false,black);
 for(const [x,tip,y] of [[-.255,-.30,-.135],[-.189,-.13,.043],[-.088,-.025,.104],[.016,.088,.044],[.133,.207,.059],[.214,.275,-.1]]){
  const z=.337-.92*x*x;
  hf.loft(black,[[y,.001,.001,tip,z],[y+.119,.046,.032,x,z],[.26,.113,.061,x,z-.025]],10);
 }
 const baseHair=smoothMount(hf,head,animePaint({side:T.DoubleSide}),'Cabelo',0.46,0.011);
 tf.hideParts.push(baseHair);

 // Dedicated Gear 5 White Billowing Flame-Cloud Hair (proportional to Luffy's head!)
 const wf=new Form();
 wf.oval(g5White,0,.12,-.055,.39,.34,.35,0,28);
 tufts(wf,false,g5White);
 for(let i=0;i<12;i++){
  const a=2*pi*i/12, sx=Math.sin(a), cz=Math.cos(a);
  const h=.46+.06*Math.sin(i*3.4);
  wf.loft(g5White,[
   [.18,.115,.105,sx*.26,cz*.25-.04,g5White],
   [.34,.090,.082,sx*.37,cz*.35-.06,g5Cloud],
   [h,.004,.004,sx*.48,cz*.45-.08,0xffffff]
  ],9);
 }
 for(const [x,tip,y] of [[-.25,-.30,-.11],[-.17,-.12,.05],[-.07,-.02,.10],[.03,.09,.05],[.14,.21,.06],[.22,.28,-.09]]){
  const z=.34-.90*x*x;
  wf.loft(g5White,[[y,.002,.002,tip,z],[y+.12,.050,.034,x,z],[.27,.115,.062,x,z-.025]],10);
 }
 const whiteHair=smoothMount(wf,head,animePaint({side:T.DoubleSide}),'Cabelo Gear 5',0.46,0.010);
 whiteHair.visible=false;
 tf.showParts.push(whiteHair);

 // Straw Hat (moves from head to back in Gear 5!)
 const hat=new Form();
 hat.loft(straw,[[-.025,.582,.563],[0,.618,.595],[.018,.618,.595],[.026,.574,.566],[.064,.408,.397]],48);
 hat.loft(straw,[[.029,.416,.409],[.189,.393,.388],[.286,.336,.33],[.336,.235,.229],[.35,.122,.12]],40);
 hat.loft(red,[[.054,.427,.416],[.134,.408,.405]],48);
 hat.ring(edge,0,.003,0,.602,.013,pi/2,0,56);
 for(let i=0;i<56;i++){
  const a=i*2*pi/56,s=Math.sin(a),c=Math.cos(a),r2=.503+.045*Math.sin(i*12);
  hat.rod(edge,[s*r2,.033,c*r2],[s*(r2+.043),.028,c*(r2+.043)],.004);
  if(i%2)hat.rod(edge,[s*.391,.183,c*.391],[s*.386,.203,c*.386],.0045);
 }
 const mesh=smoothMount(hat,head,animePaint({side:T.DoubleSide}),'Chapéu de palha',0.42);
 mesh.position.set(0,.186,-.015);mesh.rotation.x=-.201;
 r.strawHat=mesh;
}

function gokuHead(r,tf){
 const spike=(form,col,hi,bx,by,bz,tx,ty,tz,w)=>{
  form.loft(col,[[by,w,w*.8,bx,bz,col],[by+(ty-by)*.52,w*.72,w*.58,bx+(tx-bx)*.52,bz+(tz-bz)*.52,hi],[ty,.004,.004,tx,tz,hi]],9);
 };

 // 1. Base Goku Asymmetric Black Hair ('Cabelo Saiyajin')
 const hf=new Form(), col=0x151520, hi=0x2a2a3f;
 hf.oval(col,0,.13,-.05,.38,.33,.34,0,28);
 spike(hf,col,hi,-.22,.22,-.04,-.72,.38,-.12,.14);
 spike(hf,col,hi,-.24,.10,-.02,-.76,.08,-.08,.13);
 spike(hf,col,hi,-.22,-.02,-.06,-.60,-.18,-.10,.11);
 spike(hf,col,hi,-.16,.28,-.06,-.50,.66,-.14,.13);
 spike(hf,col,hi,.22,.24,-.04,.68,.44,-.10,.14);
 spike(hf,col,hi,.24,.08,-.02,.70,.08,-.08,.13);
 spike(hf,col,hi,.20,-.04,-.06,.54,-.18,-.10,.11);
 spike(hf,col,hi,0,.30,-.06,.06,.78,-.14,.15);
 spike(hf,col,hi,.12,.28,-.08,.36,.72,-.18,.13);
 spike(hf,col,hi,-.08,.24,-.16,-.18,.62,-.48,.13);
 spike(hf,col,hi,.08,.20,-.18,.22,.50,-.52,.13);
 spike(hf,col,hi,0,.08,-.22,0,.12,-.58,.14);
 spike(hf,col,hi,-.14,.24,.24,-.20,.02,.35,.075);
 spike(hf,col,hi,.02,.26,.26,.06,.05,.37,.072);
 spike(hf,col,hi,.16,.24,.23,.24,.04,.34,.072);
 const baseHair=smoothMount(hf,r.head,animePaint({side:T.DoubleSide}),'Cabelo Saiyajin',0.46,0.011);
 tf.hideParts.push(baseHair);

 // 2. Compact, Swept-Back Chunky Golden Super Saiyan Hair (classic DBZ silhouette!)
 const sf=new Form(), gCol=0xffdc38, gHi=0xfff8a6;
 const ssjSpike=(bx,by,bz,tx,ty,tz,w)=>{
  sf.loft(gCol,[
   [by,w,w*.86,bx,bz,gCol],
   [by+(ty-by)*.54,w*.84,w*.68,bx+(tx-bx)*.50,bz+(tz-bz)*.46-.03,gHi],
   [ty,.005,.005,tx,tz,gHi]
  ],10);
 };
 sf.oval(gCol,0,.15,-.06,.385,.325,.355,0,28);
 for(const [bx,by,bz,tx,ty,tz,w] of [
  // Central & upper-crown chunky locks swept back
  [0,.28,-.06,0,.74,-.34,.21],
  [-.15,.26,-.06,-.32,.68,-.36,.195],
  [.15,.26,-.06,.32,.68,-.36,.195],
  // Mid & lower side locks pulled tighter and swept rearward
  [-.24,.19,-.06,-.52,.50,-.34,.185],
  [.24,.19,-.06,.52,.50,-.34,.185],
  [-.25,.10,-.06,-.52,.24,-.28,.165],
  [.25,.10,-.06,.52,.24,-.28,.165],
  // Full back crown volume swept back
  [-.13,.21,-.18,-.26,.56,-.56,.185],
  [.13,.21,-.18,.26,.56,-.56,.185],
  [0,.14,-.22,0,.36,-.60,.195],
  // Bold iconic SSJ forehead bangs
  [-.16,.24,.21,-.23,.04,.34,.095],
  [0,.26,.24,.03,.09,.36,.088],
  [.16,.24,.21,.23,.04,.34,.095],
 ]){
  ssjSpike(bx,by,bz,tx,ty,tz,w);
 }
 const ssjHair=smoothMount(sf,r.head,animePaint({side:T.DoubleSide}),'Cabelo SSJ',0.46,0.010);
 ssjHair.visible=false;
 tf.showParts.push(ssjHair);
}

function katanaForm(hiltCol,guardCol,bladeCol=steel){
 const f=new Form();
 f.rod(hiltCol,[0,0,-.24],[0,0,.14],.022,.020,10)
  .cyl(guardCol,0,0,.14,.058,.058,.024,14,pi/2)
  .box(bladeCol,0,.01,.66,.016,.042,1.02)
  .gem(0xffffff,0,.015,1.22,.010,.026,.14);
 return f;
}

function zoroHead(f,r,tf){
 // Base Moss-Green Marimo Hair + 3 Golden Earrings
 f.oval(moss,0,.145,-.055,.375,.32,.335,0,28);
 for(const [count,rad,y,reach,h] of [[15,.27,.20,.45,.36],[11,.19,.29,.35,.48],[6,.09,.35,.18,.55]]){
  for(let i=0;i<count;i++){
   const a=2*pi*(i+.2)/count,x=Math.sin(a),z=Math.cos(a),lift=.032*Math.cos(i*6.5);
   f.loft(moss,[[y-.025,.088,.088,x*rad,z*rad-(z>.55?.04:0)],[y+.03,.082,.082,x*rad*1.08,z*rad*1.08-(z>.55?.05:0)],
    [(y+h+lift)/2,.062,.062,x*(rad+reach)/2,z*(rad+reach)/2,mossHi],[h+lift,.003,.003,reach*x,reach*z-.02]],8);
  }
 }
 for(const [x,tip,y] of [[-.22,-.24,.06],[-.12,-.10,.11],[.02,.04,.10],[.14,.16,.09],[.22,.25,.05]]){
  const z=.32-.85*x*x;
  f.loft(moss,[[y,.002,.002,tip,z],[y+.10,.048,.032,x,z],[.24,.082,.052,x,z-.03]],9);
 }
 for(let i=0;i<3;i++){
  f.rod(gold,[.345,-.12,.005+i*.026],[.352,-.205,.005+i*.026],.012,.010,8);
 }

 // === ZORO REI DO INFERNO / SANTORYU 3D TRANSFORMATION ===
 // 1. Iconic Black Combat Bandana (Tenugui) wrapped over Zoro's head + trailing knot tails!
 const bf=new Form(), bandCol=0x161b18, bandEdge=0x26382c;
 bf.loft(bandCol,[[.08,.365,.348],[.15,.392,.368,0,-.02,bandEdge],[.28,.378,.358,0,-.03,bandCol],[.39,.295,.28,0,-.04],[.45,.14,.13,0,-.05]],32);
 // Knotted bandana tails streaming behind his head
 bf.oval(bandCol,0,.15,-.37,.08,.075,.07,0,12);
 for(const s of sides){
  bf.loft(bandCol,[[-.22,.038,.014,s*.22,-.52],[-.02,.046,.018,s*.14,-.44],[.14,.032,.015,s*.04,-.37]],10);
 }
 const headBandana=smoothMount(bf,r.head,animePaint({side:T.DoubleSide}),'Bandana Zoro',0.44,0.009);
 headBandana.visible=false;
 tf.showParts.push(headBandana);

 // 2. 3rd Katana — WADO ICHIMONJI (white hilt + gold guard + sleek Haki blade) clenched IN HIS MOUTH!
 const mouthPivot=joint(r.head,'Wado Boca',0,-.192,.284);
 mouthPivot.rotation.set(0,.09,-.16);
 const mf=new Form();
 // Seated right at mouth origin (0,0,0), tilted slightly down with razor-thin blade
 mf.rod(cream,[-.19,0,0],[.14,0,0],.019,.017,10)
   .cyl(gold,-.19,0,0,.021,.021,.024,10,0,0,pi/2)
   .cyl(gold,.14,0,0,.050,.050,.016,14,0,0,pi/2)
   .box(0x1f2836,.71,.002,0,1.12,.024,.008)
   .box(0x5eff96,.71,.011,0,1.08,.008,.010)
   .gem(0xffffff,1.33,.004,0,.13,.015,.006);
 smoothMount(mf,mouthPivot,animePaint({side:T.DoubleSide}),'Wado Ichimonji',0.50,0.004);
 mouthPivot.visible=false;
 tf.showParts.push(mouthPivot);
}

function sasukeHead(f){
 // Classic Uchiha spiky blue-black hair with back duckbutt flares & long face-framing bangs!
 const col=0x161824, hi=0x2c3354;
 f.oval(col,0,.135,-.06,.378,.325,.342,0,28);
 const spike=(bx,by,bz,tx,ty,tz,w)=>{
  f.loft(col,[[by,w,w*.82,bx,bz,col],[by+(ty-by)*.54,w*.74,w*.60,bx+(tx-bx)*.54,bz+(tz-bz)*.54,hi],[ty,.004,.004,tx,tz,hi]],9);
 };
 // Back spiky crown & duckbutt flares
 spike(0,.28,-.10,0,.68,-.36,.15);
 spike(-.15,.25,-.10,-.38,.60,-.38,.14);
 spike(.15,.25,-.10,.38,.60,-.38,.14);
 spike(-.23,.15,-.10,-.58,.36,-.34,.13);
 spike(.23,.15,-.10,.58,.36,-.34,.13);
 spike(-.22,.02,-.12,-.52,.08,-.30,.12);
 spike(.22,.02,-.12,.52,.08,-.30,.12);
 spike(0,.14,-.20,0,.34,-.56,.15);
 spike(-.12,.06,-.20,-.24,.16,-.50,.13);
 spike(.12,.06,-.20,.24,.16,-.50,.13);
 // Signature long face-framing Uchiha side bangs + center forehead parting
 for(const s of sides){
  f.loft(col,[
   [-.22,.010,.008,s*.24,.30,col],
   [-.02,.048,.026,s*.25,.29,hi],
   [.18,.075,.042,s*.22,.23,col],
   [.29,.082,.050,s*.16,.12,col]
  ],10);
 }
 spike(-.07,.27,.21,-.12,.05,.35,.068);
 spike(.07,.27,.21,.12,.05,.35,.068);
}

function jotaroHead(f){
 // Iconic Jotaro Kujo black student cap seamlessly fused into his hair at the back + gold emblem & brim!
 const cap=0x151722, hair=0x1a1c28, brim=0x0e1018;
 // Back hair merging out of the torn back of the cap
 f.oval(hair,0,.11,-.07,.375,.315,.335,0,28);
 for(const s of sides){
  f.loft(hair,[[-.18,.028,.022,s*.29,-.04],[-.02,.058,.044,s*.31,-.04],[.15,.068,.052,s*.26,-.06]],9);
  for(let j=0;j<3;j++){
   const ang=(j+.4)*.45;
   f.loft(hair,[[-.22+j*.02,.012,.010,s*.36*Math.cos(ang),-.12-.30*Math.sin(ang)],[.06,.065,.048,s*.30*Math.cos(ang),-.10-.25*Math.sin(ang)]],8);
  }
 }
 // Tall flat-top student cap crown
 f.loft(cap,[
  [.14,.385,.365,0,.01],
  [.22,.405,.385,0,.015],
  [.36,.425,.405,0,.02],
  [.44,.395,.375,0,.02],
  [.46,.22,.20,0,.02]
 ],32);
 // Angled visor brim shading Jotaro's brow
 f.loft(brim,[
  [.145,.26,.02,0,.36],
  [.125,.34,.11,0,.44],
  [.155,.35,.13,0,.38],
  [.185,.33,.06,0,.33]
 ],22);
 // Gold cap band + twin rectangular & circular Joestar/hand emblems on front!
 f.loft(gold,[[.165,.392,.372,0,.015],[.195,.395,.375,0,.015]],28);
 f.box(gold,-.075,.255,.398,.062,.072,.024);
 f.oval(gold,.068,.255,.398,.042,.042,.018,0,14);
 f.oval(cap,.068,.255,.410,.024,.024,.012,0,10);
}

function kusanagiForm(){
 // Straight Chokuto Sword of Kusanagi (sleek black hilt/guard + straight silver blade)
 const f=new Form();
 f.rod(0x161824,[0,0,-.24],[0,0,.13],.021,.021,10)
  .cyl(0x282c42,0,0,.13,.046,.046,.022,12,pi/2)
  .box(steel,0,.008,.68,.014,.038,1.06)
  .gem(0xffffff,0,.012,1.26,.009,.022,.14);
 return f;
}

function jacket(r,v,id,mat,mount,tf){
 const wy=r.baseWaist, dy=-wy, dHip=r.dHip, kTorso=r.kTorso;
 const low=new Form(), b=new Form();

 if(id==='naruto'){
  const kcmMat=animePaint({side:T.DoubleSide});
  tf.swapColor.push({ mat: kcmMat, col: kcmGold });
  b.cyl(v.s,0,1.187+dy,0,.104,.091,.183,16);

  low.loft(orange,[[.562,.24,.179,0,0,navy],[.627,.24,.179],[.658,.247,.184],[.755,.21,.166]],26);
  low.oval(cream,-.186,.675,-.126,.107,.093,.081,0,12);
  low.scale(.92,1,.92).translate(0,dHip,0);
  mount(low,r.unit,kcmMat,'Cintura');

  b.loft(orange,[[.73+dy,.208,.166],[.971+dy,.239,.181],
   [1.032+dy,.251,.182,0,0,blue],[1.13+dy,.24,.171,0,0,navy],[1.17+dy,.196,.155]],26);
  b.loft(cream,[[1.125+dy,.222,.196],[1.156+dy,.283,.225],[1.241+dy,.281,.229],[1.268+dy,.25,.21]],28);
  for(let i=0;i<32;i++){
   const t=pi*i/16;
   b.rod(0xdfd2bf,[.282*Math.sin(t),1.163+dy,.224*Math.cos(t)],[.281*Math.sin(t),1.242+dy,.23*Math.cos(t)],.006);
  }
  for(const s of sides){
   b.beam(blue,[s*.246,1.139+dy,.058],[s*.036,.942+dy,.173],.083,.048);
   b.beam(orange,[s*.025,.73+dy,.174],[s*.025,1.218+dy,.216],.048,.033);
  }
  b.rod(navy,[0,.73+dy,.2],[0,1.219+dy,.237],.008);
  b.box(silver,0,1.176+dy,.25,.021,.067,.015);
  b.oval(cream,0,.894+dy,-.168,.136,.144,.029,0,20);
  b.oval(red,0,.894+dy,-.179,.112,.119,.029,0,20);
  for(let i=0;i<25;i++){
   const point=k=>[Math.cos(k*.4)*k*.0036,.895+dy+Math.sin(k*.4)*k*.0036,-.211];
   b.rod(wine,point(i),point(i+1),.008);
  }
  b.scale(.92,kTorso,.92);
  mount(b,r.chest,kcmMat,'Jaqueta');

  // Hidden 3D KCM2 Six-Paths Magatama Necklace + Black Chakra Seal Trim + Flared Flame Cloak!
  const mf=new Form(), kcmInk=0x160a02;
  // 6 iconic curved Magatamas snug along the neckline
  for(const idx of [-2.5,-1.5,-.5,.5,1.5,2.5]){
   const a=idx*.36;
   const mx=Math.sin(a)*.176, my=(1.115+dy-Math.cos(a)*.052)*kTorso, mz=Math.cos(a)*.148+.038;
   mf.oval(kcmInk,mx,my,mz,.024,.030,.016,-a*.6,10)
     .gem(kcmInk,mx+Math.sin(a)*.012,my-.026,mz+.006,.014,.022,.010,-a*1.1);
  }
  // Black chakra seal stripes down open KCM2 lapels + belly Eight-Trigrams swirl seal
  for(const s of sides){
   mf.rod(kcmInk,[s*.13,(1.15+dy)*kTorso,.135],[s*.095,(0.78+dy)*kTorso,.162],.014,.012,8);
   mf.rod(kcmInk,[s*.165,(1.16+dy)*kTorso,.05],[s*.16,(1.14+dy)*kTorso,-.12],.016,.014,8);
  }
  mf.ring(kcmInk,0,(.90+dy)*kTorso,.172,.056,.010,0,0,18)
    .oval(kcmInk,0,(.90+dy)*kTorso,.174,.018,.018,.010,0,10);
  const magatama=smoothMount(mf,r.chest,animePaint({side:T.DoubleSide}),'Magatamas Kurama',0.45,0.004);
  magatama.visible=false;
  tf.showParts.push(magatama);

  // Flared KCM2 Golden Chakra Cloak (open Hokage-style flame haori with jagged glowing tips!)
  r.cape=joint(r.chest,'Manto Kurama',0,(1.14+dy)*kTorso,-.135);
  const cf=new Form();
  // Dark chakra upper collar mantle across shoulders
  cf.loft(kcmInk,[[-.12,.25,.055,0,-.06,kcmInk],[.04,.22,.052,0,-.02,kcmCore]],16);
  // 5 flared golden flame panels sweeping down with jagged flame tips
  for(let p=-2;p<=2;p++){
   const px=p*.115, spread=p*.175, tipY=-.96-(2-Math.abs(p))*.075;
   const curveZ=-.04-Math.abs(p)*.015;
   cf.loft(kcmCore,[
    [tipY,.006,.004,spread*1.28,-.26+Math.abs(p)*.03,0xfff6b0],
    [tipY*.76,.078,.016,spread*1.12,-.22+Math.abs(p)*.025,kcmBright],
    [tipY*.42,.108,.020,spread*.88,-.15+Math.abs(p)*.02,kcmGold],
    [-.06,.098,.022,px,-.07+curveZ,kcmCore],
    [.03,.072,.024,px*.82,-.02,kcmInk]
   ],10);
  }
  const kcmCloak=smoothMount(cf,r.cape,animePaint({side:T.DoubleSide}),'Cauda Kurama',0.42,0.007);
  kcmCloak.visible=false;
  tf.showParts.push(kcmCloak);

 }else if(id==='luffy'){
  // SEPARATE SKIN vs CLOTHES vs SASH so Gear 5 turns ONLY shirt & shorts crisp white & sash lilac!
  const coatMat=animePaint({side:T.DoubleSide});
  const sashMat=animePaint({side:T.DoubleSide});
  tf.swapColor.push({ mat: coatMat, col: g5White }, { mat: sashMat, col: 0xc58eff });
  r._luffyCoatMat=coatMat;

  // Exposed skin torso + X-scar (stays skin tone!)
  const skinLow=new Form(), skinChest=new Form();
  skinLow.loft(v.s,[[.612,.162,.118],[.75,.16,.122]],24).scale(.92,1,.92).translate(0,dHip,0);
  mount(skinLow,r.unit,mat,'Pele cintura');

  skinChest.cyl(v.s,0,1.187+dy,0,.104,.091,.183,16);
  skinChest.loft(v.s,[[.73+dy,.16,.122],[.827+dy,.158,.123],[1.042+dy,.218,.152],[1.135+dy,.241,.141],[1.186+dy,.123,.105]],24);
  for(const s of sides){
   skinChest.rod(0xbd7363,[s*.094,1.099+dy,.144],[-s*.092,.914+dy,.144],.014);
   skinChest.rod(0xf3b692,[s*.096,1.1+dy,.149],[-s*.091,.916+dy,.155],.011);
   for(let i=0;i<4;i++){
    const t=i*.044;
    skinChest.rod(0xa56553,[s*(.082-t),1.095-t+dy,.159],[s*(.062-t),1.108-t+dy,.156],.004);
   }
   for(let j=0;j<2;j++)skinChest.rod(0xb87757,[s*.014,.829+j*.052+dy,.134],[s*.067,.844+j*.049+dy,.132],.004);
  }
  skinChest.scale(.92,kTorso,.92);
  mount(skinChest,r.chest,mat,'Torso e cicatriz');

  // Red cardigan lower + upper (turns CRISP WHITE in Gear 5!)
  low.loft(red,[[.575,.248,.067,0,-.127],[.75,.19,.072,0,-.102]],18);
  for(const s of sides)low.loft(red,[[.575,.095,.121,s*.177,-.034],[.74,.068,.124,s*.152,.012]],18);
  low.scale(.92,1,.92).translate(0,dHip,0);
  mount(low,r.unit,coatMat,'Bainha camisa');

  b.loft(red,[[.73+dy,.19,.072,0,-.102],[.805+dy,.177,.075,0,-.097],[1.084+dy,.247,.075,0,-.11],[1.159+dy,.18,.047,0,-.093]],18);
  for(const s of sides){
   b.loft(red,[[.73+dy,.068,.124,s*.152,.012],[.926+dy,.062,.138,s*.147,.013],
    [1.061+dy,.081,.146,s*.187,.011],[1.139+dy,.089,.142,s*.166,.005],[1.187+dy,.052,.099,s*.131,0]],18);
   b.beam(wine,[s*.088,1.147+dy,.123],[s*.167,1.207+dy,-.027],.065,.055);
  }
  for(let j=0;j<4;j++)b.oval(0xffcf53,-.127,.794+j*.078+dy,.158,.016,.019,.013);
  b.scale(.92,kTorso,.92);
  mount(b,r.chest,coatMat,'Camisa');

  // Waist sash + front sash tails (turns LILAC in Gear 5!)
  const sf=new Form();
  sf.loft(lemon,[[.594,.222,.154],[.634,.227,.165],[.704,.201,.161],[.735,.185,.149]],24);
  sf.loft(0xeaa41a,[[.64,.227,.166],[.652,.227,.166]],24);
  sf.oval(lemon,.158,.671,.112,.076,.086,.076,0,14);
  sf.scale(.92,1,.92).translate(0,dHip,0);
  mount(sf,r.unit,sashMat,'Faixa cintura');

  r.frontSash=true;
  r.cape=joint(r.unit,'Faixa',.155,.658+dHip,.128);
  const sash=new Form();
  for(const s of sides)sash.loft(s>0?lemon:0xffb81b,[[-.44+s*.05,.046,.018,.04+s*.03,.015],[-.24,.038,.018,.035+s*.025,.018],[0,.032,.022]],12);
  mount(sash,r.cape,sashMat,'Pontas do cinto');

  // Sculpted 3D Gear 5 Hagoromo White Cloud Scarf arcing high behind head & around shoulders (clear of back straw hat!)
  const sc=new Form();
  const puffs=18;
  for(let i=0;i<=puffs;i++){
   const u=i/puffs, s=u*2-1, ab=Math.abs(s), a=s*pi*.72;
   const cx=Math.sin(a)*(.45+.05*Math.sin(ab*pi));
   const cy=.66+Math.cos(a)*.40+.016*Math.sin(i*2.6);
   const cz=-.35+Math.pow(ab,1.45)*.53+.012*Math.cos(i*2.1);
   const rad=.040+.046*Math.sin(u*pi);
   sc.oval(i%2?g5White:g5Cloud,cx,cy,cz,rad,rad*.90,rad*.86,0,12);
  }
  const scarfMesh=smoothMount(sc,r.chest,animePaint({side:T.DoubleSide}),'Nuvem Gear 5',0.42,0.006);
  scarfMesh.visible=false;
  tf.showParts.push(scarfMesh);

 }else if(id==='goku'){
  b.cyl(v.s,0,1.187+dy,0,.104,.091,.183,16);
  low.loft(orange,[[.55,.24,.175],[.63,.235,.17],[.74,.20,.155]],24);
  low.loft(blue,[[.63,.238,.172],[.72,.222,.162],[.755,.208,.154]],24);
  low.oval(blue,.14,.68,.138,.065,.065,.055,0,12);
  low.scale(.92,1,.92).translate(0,dHip,0);
  mount(low,r.unit,mat,'Faixa Gi');

  r.frontSash=true;
  r.cape=joint(r.unit,'Faixa Obi',.14,.66+dHip,.14);
  const obi=new Form();
  for(const s of sides)obi.loft(blue,[[-.38+s*.05,.042,.016,.03+s*.03,.014],[-.20,.038,.016,.025+s*.02,.016],[0,.030,.020]],10);
  mount(obi,r.cape,mat,'Pontas Obi');

  b.loft(orange,[[.73+dy,.195,.152],[.96+dy,.238,.175],[1.10+dy,.26,.182],[1.17+dy,.21,.15]],24);
  b.loft(blue,[[.96+dy,.135,.142,0,.04],[1.12+dy,.165,.15,0,.035],[1.19+dy,.13,.12]],20);
  b.oval(cream,-.115,1.02+dy,.166,.058,.058,.016,0,16).oval(black,-.115,1.02+dy,.178,.026,.034,.012,0,12);
  b.oval(cream,0,.96+dy,-.176,.115,.115,.018,0,18).oval(black,0,.96+dy,-.188,.055,.068,.012,0,12);
  b.rod(red,[-.28,.62+dy,-.21],[.28,1.32+dy,-.21],.032,.032,12);
  b.cyl(gold,-.28,.62+dy,-.21,.036,.036,.04,12);
  b.cyl(gold,.28,1.32+dy,-.21,.036,.036,.04,12);
  b.scale(.92,kTorso,.92);
  mount(b,r.chest,mat,'Gi Tartaruga');

 }else if(id==='zoro'){
  b.cyl(v.s,0,1.187+dy,0,.104,.091,.183,16);
  low.loft(coatGreen,[[.34,.31,.235,0,-.02,coatDark],[.42,.295,.225,0,-.015,coatGreen],[.62,.235,.175],[.75,.19,.145]],24);
  low.loft(sashRed,[[.61,.232,.178],[.70,.220,.170],[.76,.205,.162]],24);
  for(const [k,scol,trim] of [[-1,cream,gold],[0,sashRed,gold],[1,enmaPurple,gold]]){
   low.rod(scol,[-.24,.64+k*.05,-.28],[-.21,.70+k*.05,.46],.024,.022,10);
   low.cyl(trim,-.21,.70+k*.05,.44,.032,.032,.035,10);
  }
  low.scale(.92,1,.92).translate(0,dHip,0);
  mount(low,r.unit,mat,'Sobretudo e bainhas');

  b.loft(v.s,[[.73+dy,.172,.13],[.92+dy,.195,.146],[1.10+dy,.242,.162],[1.18+dy,.13,.11]],22);
  b.loft(coatGreen,[[.73+dy,.20,.085,0,-.095],[.98+dy,.255,.095,0,-.10],[1.15+dy,.23,.075,0,-.09]],18);
  for(const s of sides){
   b.loft(coatGreen,[[.73+dy,.082,.135,s*.148,.015],[.96+dy,.092,.148,s*.162,.014],[1.14+dy,.105,.152,s*.172,.01],[1.19+dy,.06,.11,s*.135,0]],16);
   b.beam(coatDark,[s*.09,1.15+dy,.13],[s*.17,1.22+dy,-.03],.065,.055);
  }
  b.rod(0xa85858,[-.11,1.10+dy,.158],[.10,.80+dy,.146],.012);
  b.scale(.92,kTorso,.92);
  mount(b,r.chest,mat,'Sobretudo');

 }else if(id==='sasuke'){
  // Uchiha Shippuden white/ice-gray open-chest shirt + dark navy waist apron + thick purple rope belt!
  const shirt=0xf0f3fa, shirtShade=0xd5dce8, apron=0x1e2547, rope=0x7a38e8, ropeHi=0x9d65ff;
  b.cyl(v.s,0,1.187+dy,0,.104,.091,.183,16);
  low.loft(apron,[[.42,.265,.195,0,-.01],[.58,.245,.180],[.75,.200,.150]],24);
  // Thick twisted purple rope belt + front knot
  low.loft(rope,[[.63,.246,.182,0,0,ropeHi],[.70,.242,.178,0,0,rope],[.75,.226,.168,0,0,ropeHi]],24);
  low.oval(ropeHi,0,.69,.182,.072,.062,.058,0,14);
  low.oval(rope,-.055,.68,.175,.046,.042,.042,0,12).oval(rope,.055,.68,.175,.046,.042,.042,0,12);
  // Kusanagi black scabbard tucked across back hip
  low.rod(0x161824,[-.28,.66,-.22],[.26,.78,-.24],.024,.022,10);
  low.cyl(red,-.12,.70,-.226,.028,.028,.030,10);
  low.scale(.92,1,.92).translate(0,dHip,0);
  mount(low,r.unit,mat,'Cinto Uchiha');

  r.frontSash=true;
  r.cape=joint(r.unit,'Corda Roxa',0,.66+dHip,.165);
  const tailRope=new Form();
  for(const s of sides)tailRope.loft(s>0?rope:ropeHi,[[-.34,.024,.022,s*.045,.012],[-.18,.026,.024,s*.032,.015],[0,.028,.026,s*.018,.010]],10);
  mount(tailRope,r.cape,mat,'Pontas corda');

  // Open V-neck Uchiha shirt + high collar + red/white Uchiha fan crest on back
  b.loft(v.s,[[.88+dy,.165,.125],[1.08+dy,.215,.148],[1.17+dy,.125,.105]],20);
  b.loft(shirt,[[.73+dy,.205,.156,0,0,shirtShade],[.95+dy,.242,.174],[1.10+dy,.256,.178],[1.16+dy,.195,.142]],24);
  for(const s of sides){
   b.beam(shirtShade,[s*.095,1.14+dy,.132],[s*.018,.90+dy,.164],.052,.034);
  }
  b.loft(shirt,[[1.12+dy,.205,.175,0,-.02],[1.22+dy,.235,.195,0,-.025,shirtShade],[1.25+dy,.215,.180,0,-.025]],24);
  // Uchiha Crest on upper back
  b.oval(red,0,1.02+dy,-.176,.072,.072,.014,0,16);
  b.oval(cream,0,.97+dy,-.178,.066,.042,.014,0,14);
  b.rod(cream,[0,.92+dy,-.180],[0,.97+dy,-.180],.014,.014,8);
  b.scale(.92,kTorso,.92);
  mount(b,r.chest,mat,'Camisa Uchiha');

 }else if(id==='jotaro'){
  // Iconic Jotaro Kujo long black Gakuran trench coat + burgundy inner tee + double colorful belts + gold collar chain!
  const coat=0x151722, coatHi=0x25293b, tee=0x8e1e48;
  b.cyl(v.s,0,1.187+dy,0,.104,.091,.183,16);
  // Long flaring trench coat tails reaching mid-calf
  low.loft(coat,[[.24,.325,.245,0,-.02,coatHi],[.44,.285,.215,0,-.015,coat],[.64,.230,.172],[.75,.195,.150]],24);
  // Layered green & pink Jotaro double belts + gold buckle
  low.loft(0x3ad67e,[[.63,.236,.178],[.68,.232,.174]],22);
  low.loft(0xf45d86,[[.69,.232,.174],[.74,.222,.166]],22);
  low.box(gold,0,.685,.178,.065,.058,.024);
  low.scale(.92,1,.92).translate(0,dHip,0);
  mount(low,r.unit,mat,'Sobretudo Jotaro');

  // Burgundy inner tee + open black trench coat + tall stiff Gakuran collar + heavy gold chain
  b.loft(tee,[[.73+dy,.185,.142],[.98+dy,.225,.162],[1.14+dy,.220,.145],[1.18+dy,.125,.108]],22);
  b.loft(coat,[[.73+dy,.208,.090,0,-.092,coatHi],[.98+dy,.262,.100,0,-.098,coat],[1.16+dy,.238,.080,0,-.088]],20);
  for(const s of sides){
   b.loft(coat,[[.73+dy,.086,.138,s*.150,.015],[.98+dy,.098,.152,s*.166,.014],[1.15+dy,.110,.156,s*.176,.01],[1.20+dy,.065,.115,s*.138,0]],16);
   b.cyl(gold,s*.12,1.04+dy,.156,.015,.015,.012,10);
   b.cyl(gold,s*.12,.92+dy,.154,.015,.015,.012,10);
  }
  b.loft(coat,[[1.13+dy,.215,.185,0,-.015],[1.25+dy,.238,.202,0,-.02,coatHi],[1.27+dy,.220,.188,0,-.02]],24);
  // Heavy gold collar chain looping across left collarbone
  for(let c=0;c<7;c++){
   const u=c/6, cx=-.11+u*.16, cy=1.18+dy-Math.sin(u*pi)*.055, cz=.165+Math.sin(u*pi)*.035;
   b.oval(gold,cx,cy,cz,.018,.014,.014,u*.6,10);
  }
  b.scale(.92,kTorso,.92);
  mount(b,r.chest,mat,'Casaco Jotaro');
 }
}

function kunaiForm(){
 const f=new Form();
 f.rod(cream,[0,0,-.15],[0,0,.05],.017,.015,10)
  .ring(0x3b4861,0,0,-.18,.034,.008,pi/2,0,14)
  .gem(0x3b4861,0,0,.22,.042,.016,.19);
 return f;
}

function limbs(r,v,id,mat,mount,tf){
 const dy=-r.baseWaist, kLeg=r.kLeg, kTorso=r.kTorso, kArm=r.kArm, kneeOff=.325, elbowOff=.24;
 const luffyClothMat=r._luffyCoatMat||mat;
 const narutoKcmMat=id==='naruto'?animePaint({side:T.DoubleSide}):mat;
 if(id==='naruto')tf.swapColor.push({ mat: narutoKcmMat, col: kcmGold });
 const zoroHakiMat=id==='zoro'?animePaint({side:T.DoubleSide}):mat;
 if(id==='zoro')tf.swapColor.push({ mat: zoroHakiMat, col: 0x3bf28a });
 const sasukeChidoriMat=id==='sasuke'?animePaint({side:T.DoubleSide}):mat;
 if(id==='sasuke')tf.swapColor.push({ mat: sasukeChidoriMat, col: 0xa855f7 });

 const gear=[new Form(),new Form()];
 if(id==='zoro'){
  gear[0]=katanaForm(enmaPurple,gold);
  gear[1]=katanaForm(sashRed,gold);
 }else if(id==='naruto'){
  gear[0]=kunaiForm();
 }else if(id==='sasuke'){
  gear[0]=kusanagiForm();
 }

 for(const s of sides){
  const leg=joint(r.unit,s<0?'Perna D':'Perna E',s*.108,r.hip,0);
  r.legs.push(leg);
  const thigh=new Form();
  const pantCol=id==='naruto'||id==='goku'?orange:id==='zoro'?0x1d232a:id==='sasuke'?0x1c2342:id==='jotaro'?0x151722:blue;
  thigh.loft(pantCol,[[-kneeOff,.106,.115],[-.14,.12,.129],[.012,.125,.142],[.06,.108,.127]],18);
  if(id==='naruto'&&s<0){
   thigh.cyl(cream,0,-.19,0,.13,.129,.126,20);
   thigh.cyl(navy,0,-.186,0,.134,.134,.052,20);
   thigh.box(black,-.119,-.211,0,.072,.191,.138);
  }
  thigh.scale(.88,kLeg,.88);
  // Luffy's blue shorts use luffyClothMat so they turn CRISP WHITE in Gear 5!
  mount(thigh,leg,id==='luffy'?luffyClothMat:id==='naruto'?narutoKcmMat:mat,'Coxa');

  const knee=joint(leg,s<0?'Joelho D':'Joelho E',0,-kneeOff*kLeg,0);
  r.knees.push(knee);
  const shin=new Form(), boot=id==='naruto'?navy:id==='goku'?blue:id==='zoro'||id==='sasuke'||id==='jotaro'?0x151722:0x673518;
  if(id==='goku'||id==='zoro'||id==='sasuke'||id==='jotaro'){
   shin.loft(pantCol,[[-.09,.098,.102],[.015,.108,.115]],16);
   const cuffCol=id==='goku'?lemon:id==='zoro'?coatDark:id==='sasuke'?0x2c355c:0x26293a;
   shin.loft(boot,[[-.315,.096,.158,0,.048],[-.27,.098,.162,0,.050],[-.18,.086,.098],[-.04,.096,.10,0,0,cuffCol],[-.01,.098,.102]],16);
   if(id==='goku')shin.box(red,0,-.14,.095,.038,.16,.024);
  }else{
   shin.cyl(v.s,0,-.165,0,.076,.059,.30,16);
   if(id==='naruto'){
    shin.loft(orange,[[-.073,.096,.095],[-.024,.11,.108],[.015,.108,.118]],18);
    shin.cyl(orange,0,-.072,0,.111,.099,.064,18);
    shin.cyl(navy,0,-.205,0,.079,.089,.135,16);
   }else{
    shin.loft(cream,[[-.09,.11,.112],[-.067,.128,.116],[-.012,.121,.134],[.005,.105,.12]],18);
    for(let i=0;i<10;i++)shin.oval(cream,.091*Math.cos(.628*i),-.045,.098*Math.sin(.628*i),.038,.043,.036,0,8);
   }
   shin.oval(boot,0,-.315,.056,.098,.03,.164,0,18);
   shin.oval(v.s,0,-.28,.061,.084,.042,.139,0,14);
   shin.oval(boot,0,-.273,id==='naruto'?.029:.097,.093,id==='naruto'?.064:.046,id==='naruto'?.097:.036,0,16);
  }
  shin.scale(.88,kLeg,.88);
  mount(shin,knee,id==='naruto'?narutoKcmMat:mat,id==='naruto'?'Calça e sandálias':id==='goku'||id==='zoro'||id==='sasuke'||id==='jotaro'?'Botas':'Bermuda e sandálias');

  const arm=joint(r.chest,s<0?'Braço D':'Braço E',s*.246,(1.087+dy)*kTorso,0);
  if(s<0)r.armR=arm;else r.armL=arm;
  const upper=new Form();
  if(id==='naruto'){
   upper.loft(orange,[[-elbowOff,.096,.098],[-.156,.091,.088],[-.049,.112,.114,0,0,blue],[.052,.113,.117,0,0,navy],[.087,.064,.073]],18);
   if(s===1)upper.cyl(cream,0,-.139,0,.111,.11,.076,18);
  }else if(id==='goku'){
   upper.loft(v.s,[[-elbowOff,.074,.078],[-.08,.082,.086],[.03,.086,.088]],16);
   upper.loft(orange,[[-.07,.104,.106],[.03,.112,.114],[.078,.066,.072]],16);
  }else if(id==='zoro'){
   upper.loft(coatGreen,[[-elbowOff,.088,.092],[-.06,.106,.11],[.05,.102,.106],[.08,.058,.066]],16);
  }else if(id==='sasuke'){
   // Short white Uchiha sleeve + bare upper arm + dark arm warmer
   upper.loft(v.s,[[-elbowOff,.070,.074],[-.08,.078,.082],[.03,.082,.084]],16);
   upper.loft(0xf0f3fa,[[-.08,.102,.104],[.03,.110,.112],[.078,.066,.072]],16);
  }else if(id==='jotaro'){
   upper.loft(0x151722,[[-elbowOff,.094,.098],[-.06,.112,.116],[.05,.108,.112],[.084,.062,.070]],16);
  }else{
   upper.loft(red,[[-elbowOff,.082,.088],[-.118,.077,.085],[-.031,.106,.111],[.041,.097,.093],[.072,.054,.067]],18);
  }
  upper.scale(.86,kArm,.86);
  mount(upper,arm,id==='luffy'?luffyClothMat:id==='naruto'?narutoKcmMat:mat,'Manga');

  // Zoro's bicep bandana (moves to his forehead in Rei do Inferno!)
  if(id==='zoro'&&s>0){
   const bbf=new Form().cyl(coatDark,0,-.15*kArm,0,.090,.090,.072*kArm,16);
   const bicepBandana=mount(bbf,arm,mat,'Bandana braço');
   tf.hideParts.push(bicepBandana);
  }

  const elbow=joint(arm,s<0?'Cotovelo D':'Cotovelo E',0,-elbowOff*kArm,0);
  if(s<0)r.elbowR=elbow;else r.elbowL=elbow;
  const fore=new Form();
  fore.cyl(v.s,0,-.12,0,.062,.052,.24,14);
  fore.oval(v.s,0,-.257,0,.075,.096,.081,0,14);
  fore.oval(v.s,-s*.053,-.234,.045,.035,.056,.038,0,10);
  if(id==='naruto'){
   fore.loft(orange,[[-.193,.075,.075,0,0,0xcf440f],[-.152,.073,.073],[-.13,.114,.103],[-.04,.105,.109],[.01,.095,.096]],18);
  }else if(id==='goku'){
   fore.cyl(blue,0,-.165,0,.068,.064,.105,16);
  }else if(id==='zoro'){
   fore.loft(coatGreen,[[-.16,.078,.080,0,0,coatDark],[-.04,.086,.088],[.015,.084,.086]],16);
  }else if(id==='sasuke'){
   // Dark shinobi forearm guards
   fore.loft(0x181c30,[[-.18,.068,.068,0,0,0x2a3152],[-.02,.074,.074]],16);
  }else if(id==='jotaro'){
   fore.loft(0x151722,[[-.17,.084,.086,0,0,0x25293b],[-.04,.092,.094],[.015,.090,.092]],16);
   fore.cyl(gold,s*.075,-.145,0,.013,.013,.010,8);
  }
  fore.scale(.86,kArm,.86);
  mount(fore,elbow,id==='naruto'?narutoKcmMat:mat,'Antebraço');

  // Separate Luffy sleeve cuffs so cuffs turn CRISP WHITE in Gear 5 while skin forearm stays skin-colored!
  if(id==='luffy'){
   const cuff=new Form();
   cuff.loft(red,[[-.09,.136,.136,0,0,wine],[-.074,.135,.134],[.015,.078,.085]],18);
   for(let j=0;j<6;j++){
    const a=j*pi/3;
    cuff.loft(red,[[-.127,.01,.008,.125*Math.sin(a),.12*Math.cos(a)],[-.083,.058,.056,.092*Math.sin(a),.092*Math.cos(a)],[-.017,.034,.036,.067*Math.sin(a),.065*Math.cos(a)]],8);
   }
   cuff.scale(.86,kArm,.86);
   mount(cuff,elbow,luffyClothMat,'Punho camisa');
  }

  const item=gear[s<0?0:1];
  if(item.xyz.length||s<0){
   const grip=joint(elbow,'Insígnia',s*(s>0?.068:.052),-(s>0?.19:.25)*kArm,.048);
   if(s<0){r.weapon=grip;grip.rotation.y=r.aim?-.966:-.28}
   else {grip.rotation.set(id==='zoro'?0:-.18,id==='zoro'?.26:1.02,id==='zoro'?0:.12)}
   if(item.xyz.length){
    const wMat=id==='zoro'?zoroHakiMat:id==='naruto'?narutoKcmMat:id==='sasuke'?sasukeChidoriMat:mat;
    const wName=id==='zoro'?(s<0?'Enma':'Sandai Kitetsu'):id==='naruto'?'Kunai':id==='sasuke'?'Kusanagi':'Classe';
    smoothMount(item,grip,wMat,wName,0.58,0.008);
   }
  }
 }
}

const AURA_VERT = /* glsl */ `
 precision highp float;
 uniform float uTime;
 uniform float uPhase;
 uniform float uSpeed;
 uniform float uAmp;
 varying vec2 vUv;
 varying vec3 vNormalV;
 varying vec3 vViewDir;
 void main() {
  vUv = uv;
  vec3 pos = position;
  float ang = atan(pos.z, pos.x);
  // Dynamic upward-flowing anime Ki / flame / steam ripple on silhouette
  float w1 = sin(ang * 7.0 + uPhase - uTime * (7.2 * uSpeed) + uv.y * 5.2);
  float w2 = cos(ang * 11.0 - uPhase * 1.4 - uTime * (10.2 * uSpeed) + uv.y * 7.8);
  float flare = smoothstep(0.05, 0.85, uv.y);
  float disp = (w1 * 0.068 + w2 * 0.036) * flare * uAmp;
  vec2 rad = length(pos.xz) > 0.001 ? normalize(pos.xz) : vec2(1.0, 0.0);
  pos.xz += rad * disp;
  vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
  vNormalV = normalize(normalMatrix * normal);
  vViewDir = normalize(-mvPos.xyz);
  gl_Position = projectionMatrix * mvPos;
 }
`;

const AURA_FRAG = /* glsl */ `
 precision highp float;
 uniform float uTime;
 uniform float uPhase;
 uniform float uIntensity;
 uniform float uSpeed;
 uniform float uFresPow;
 uniform float uSoft;
 uniform vec3 uOuter;
 uniform vec3 uMid;
 uniform vec3 uHot;
 varying vec2 vUv;
 varying vec3 vNormalV;
 varying vec3 vViewDir;

 float hash21(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.5);
  return fract(p.x * p.y);
 }
 float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
   mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
   mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
   f.y
  );
 }
 float flameNoise(vec2 p, float soft) {
  float n = 0.0, a = 0.55;
  for (int i = 0; i < 3; i++) {
   float v = vnoise(p);
   float ridged = 1.0 - abs(v * 2.0 - 1.0);
   n += a * mix(ridged, v, soft);
   p = p * 2.12 + vec2(3.7, -5.3);
   a *= 0.48;
  }
  return n;
 }

 void main() {
  // Silhouette Fresnel keeps hero body & face 100% crisp in the center while edges blaze!
  float ndv = abs(dot(normalize(vNormalV), normalize(vViewDir)));
  float fres = pow(1.0 - ndv, uFresPow);

  vec2 uv1 = vec2(vUv.x * 7.0 + uPhase, vUv.y * 2.6 - uTime * (2.5 * uSpeed));
  vec2 uv2 = vec2(vUv.x * 13.0 - uPhase * 0.7, vUv.y * 4.2 - uTime * (3.8 * uSpeed));
  float n1 = flameNoise(uv1, uSoft);
  float n2 = flameNoise(uv2, uSoft);
  float tongues = n1 * 0.65 + n2 * 0.35;

  // Jagged spiky flame crown (or billowing steam top for Gear 5) + soft boot fade
  float flameHeight = 0.48 + tongues * 0.56;
  float topCut = smoothstep(flameHeight, flameHeight - (0.24 + uSoft * 0.12), vUv.y);
  float botFade = smoothstep(0.0, 0.12, vUv.y);
  float bodyMask = topCut * botFade;

  float edgeEnergy = smoothstep(0.18, 0.78, fres + tongues * (0.44 - uSoft * 0.12)) * bodyMask;
  float coreEdge = smoothstep(0.58, 0.94, fres + n2 * 0.36) * bodyMask;

  vec3 col = mix(uOuter, uMid, smoothstep(0.20, 0.65, tongues + fres * 0.35));
  col = mix(col, uHot, coreEdge * 0.76);

  float streak = smoothstep(0.74, 0.96, n2) * fres * bodyMask * (0.55 - uSoft * 0.25);
  col += uHot * streak;

  float alpha = clamp((edgeEnergy * 0.78 + coreEdge * 0.30) * uIntensity, 0.0, 0.90);
  if (alpha < 0.02) discard;
  gl_FragColor = vec4(col, alpha);
 }
`;

const AURA_RING_FRAG = /* glsl */ `
 precision highp float;
 uniform float uTime;
 uniform float uSpeed;
 uniform vec3 uRingOuter;
 uniform vec3 uRingInner;
 varying vec2 vUv;
 void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  float ang = atan(p.y, p.x);
  float waves = 0.5 + 0.5 * sin(ang * 14.0 - uTime * (5.8 * uSpeed));
  float ring = smoothstep(0.36, 0.62, r) * smoothstep(1.0, 0.66, r);
  float pulse = smoothstep(0.54, 0.74, r) * smoothstep(0.92, 0.74, r);
  float a = ring * (0.44 + 0.38 * waves) + pulse * 0.44;
  vec3 col = mix(uRingOuter, uRingInner, pulse);
  if (a < 0.02) discard;
  gl_FragColor = vec4(col, clamp(a * 0.80, 0.0, 0.86));
 }
`;

const AURA_PRESETS = {
 ssj: {
  name: 'Aura SSJ',
  outer: 0xff8a0a, mid: 0xffdb2e, hot: 0xfffcd1,
  ringOuter: 0xffb814, ringInner: 0xfffabf,
  speed: 1.05, amp: 1.0, fresPow: 1.48, soft: 0.0,
  outerInt: 0.88, innerInt: 0.68,
  boltA: 0x7cf5ff, boltB: 0xffffff, boltCount: 5,
 },
 kcm: {
  name: 'Aura Kurama',
  outer: 0xff4405, mid: 0xffad14, hot: 0xfff39e,
  ringOuter: 0xff6b0a, ringInner: 0xffe978,
  speed: 1.22, amp: 1.12, fresPow: 1.45, soft: 0.0,
  outerInt: 0.86, innerInt: 0.64,
  boltA: 0xff8c14, boltB: 0xfff08a, boltCount: 0,
 },
 gear5: {
  name: 'Aura Gear 5',
  outer: 0xb8d4ff, mid: 0xf4f8ff, hot: 0xe6c8ff,
  ringOuter: 0xff2b4e, ringInner: 0xf4f8ff,
  speed: 0.82, amp: 0.85, fresPow: 1.95, soft: 0.88,
  outerInt: 0.56, innerInt: 0.36,
  boltA: 0xff1f44, boltB: 0xff9eb0, boltCount: 5,
 },
 asura: {
  name: 'Aura Rei do Inferno',
  outer: 0x0bc954, mid: 0x45ff8e, hot: 0xd07cff,
  ringOuter: 0x1fd96a, ringInner: 0xc66eff,
  speed: 1.15, amp: 1.08, fresPow: 1.50, soft: 0.0,
  outerInt: 0.86, innerInt: 0.64,
  boltA: 0xc866ff, boltB: 0x5eff96, boltCount: 5,
 },
};

function buildAnimeAura(r, tf, kind) {
 const aura = new T.Group();
 aura.visible = false;
 const uTime = { value: 1.4 };
 const updaters = [];

 const addMat = (opacity = 0.85, additive = true) => {
  const m = new T.MeshBasicMaterial({
   vertexColors: true,
   transparent: true,
   opacity,
   depthWrite: false,
   side: T.DoubleSide,
   blending: additive ? T.AdditiveBlending : T.NormalBlending,
  });
  m.userData.g = true;
  return m;
 };

 // ==================== 1. GOKU SSJ: CLASSIC DBZ GOLDEN KI FLAME SHELL + SSJ2 BOLTS + LEVITATING ROCKS ====================
 if (kind === 'ssj') {
  aura.name = 'Aura SSJ';
  const cfg = AURA_PRESETS.ssj;
  const cOuter = new T.Color(cfg.outer), cMid = new T.Color(cfg.mid), cHot = new T.Color(cfg.hot);

  const makeShell = (rTop, rBot, h, y, phase, intensity) => {
   const geo = new T.CylinderGeometry(rTop, rBot, h, 36, 18, true);
   const mat = new T.ShaderMaterial({
    vertexShader: AURA_VERT,
    fragmentShader: AURA_FRAG,
    uniforms: {
     uTime, uPhase: { value: phase }, uIntensity: { value: intensity },
     uSpeed: { value: cfg.speed }, uAmp: { value: cfg.amp },
     uFresPow: { value: cfg.fresPow }, uSoft: { value: 0.0 },
     uOuter: { value: cOuter }, uMid: { value: cMid }, uHot: { value: cHot },
    },
    transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
   });
   mat.userData.g = true;
   const mesh = new T.Mesh(geo, mat);
   mesh.position.y = y;
   mesh.renderOrder = 4;
   mesh.name = phase > 0 ? 'Chama Interna SSJ' : 'Chama Externa SSJ';
   aura.add(mesh);
  };
  makeShell(0.96, 0.54, 2.52, 1.24, 0.0, cfg.outerInt);
  makeShell(0.66, 0.40, 2.24, 1.12, 2.8, cfg.innerInt);

  const ringGeo = new T.PlaneGeometry(2.35, 2.35);
  ringGeo.rotateX(-pi / 2);
  const ringMat = new T.ShaderMaterial({
   vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
   fragmentShader: AURA_RING_FRAG,
   uniforms: {
    uTime, uSpeed: { value: cfg.speed },
    uRingOuter: { value: new T.Color(cfg.ringOuter) },
    uRingInner: { value: new T.Color(cfg.ringInner) },
   },
   transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
  });
  ringMat.userData.g = true;
  const ringMesh = new T.Mesh(ringGeo, ringMat);
  ringMesh.position.y = 0.045;
  ringMesh.renderOrder = 3;
  ringMesh.name = 'Onda Ki SSJ';
  aura.add(ringMesh);

  // SSJ2 Cyan/White Lightning Bolts
  const boltsGroup = new T.Group();
  const boltMat = addMat(0.92, true);
  const boltMeshes = [];
  for (let b = 0; b < 5; b++) {
   const bf = new Form(), baseA = (b / 5) * pi * 2 + 0.35, pts = [];
   for (let k = 0; k <= 5; k++) {
    const u = k / 5, a = baseA + u * 0.95 + Math.sin(k * 3.1 + b * 2.2) * 0.28;
    const rad = 0.62 + 0.18 * Math.sin(u * pi) + Math.cos(k * 4.3 + b) * 0.08;
    pts.push([Math.sin(a) * rad, 0.28 + u * 1.70 + Math.sin(k * 2.5 + b) * 0.08, Math.cos(a) * rad]);
   }
   for (let k = 0; k < pts.length - 1; k++) bf.rod(k % 2 ? 0xffffff : 0x7cf5ff, pts[k], pts[k + 1], 0.015, 0.012, 6);
   const bm = bf.mount(boltsGroup, boltMat, 'RaioSSJ_' + b);
   bm.renderOrder = 5;
   boltMeshes.push(bm);
  }
  aura.add(boltsGroup);

  // Levitating DBZ Pebbles
  const rocksGroup = new T.Group();
  const rocks = [];
  const rockMat = animePaint(); rockMat.userData.g = true;
  for (let i = 0; i < 7; i++) {
   const rf = new Form(), sz = 0.045 + (i % 3) * 0.018;
   rf.rock(i % 2 ? 0x6f675d : 0x4b4642, 0, 0, 0, sz, sz * 0.78, sz * 0.92, i * 0.7, 0);
   const rm = rf.mount(rocksGroup, rockMat, 'PedraSSJ_' + i);
   const ang = (i / 7) * pi * 2 + 0.25, rad = 0.74 + (i % 3) * 0.14;
   rm.position.set(Math.sin(ang) * rad, 0.22 + (i % 4) * 0.19, Math.cos(ang) * rad);
   rocks.push({ mesh: rm, ang, rad, phase: i * 0.91 });
  }
  aura.add(rocksGroup);
  updaters.push((t) => {
   boltsGroup.rotation.y = t * 2.8;
   for (let i = 0; i < boltMeshes.length; i++) boltMeshes[i].visible = ((Math.floor(t * 14) + i * 2) % 5) !== 0;
   for (let i = 0; i < rocks.length; i++) {
    const rk = rocks[i], ph = (t * 0.42 + rk.phase) % 1, a = rk.ang + t * 0.55;
    rk.mesh.position.set(Math.sin(a) * rk.rad, 0.14 + ph * 1.15, Math.cos(a) * rk.rad);
    rk.mesh.rotation.set(t * 2.2 + i, t * 1.7 + i, 0);
    rk.mesh.scale.setScalar(Math.sin(ph * pi) * 0.85 + 0.25);
   }
  });
 }

 // ==================== 2. NARUTO KURAMA (KCM2): SPECTRAL KURAMA FOX SPIRIT + 7 CHAKRA TAILS + SIX-PATHS HALO ====================
 else if (kind === 'kcm') {
  aura.name = 'Aura Kurama';
  const flameMat = addMat(0.68, true);
  const brightMat = addMat(0.90, true);

  // Spectral Translucent Kurama Spirit Fox Head looming behind Naruto's shoulders!
  const fox = new T.Group();
  fox.name = 'Espirito Kurama';
  fox.position.set(0, 1.88, -0.58);
  const ff = new Form();
  // Broad stylized fox skull + cheek fur flares
  ff.loft(kcmCore, [
   [-0.36, 0.28, 0.24, 0, -0.06, kcmCore],
   [-0.08, 0.46, 0.34, 0, 0.0, kcmGold],
   [0.24,  0.42, 0.30, 0, -0.04, kcmGold],
   [0.44,  0.24, 0.20, 0, -0.08, kcmBright],
  ], 10);
  // Fox snout protruding slightly forward
  ff.loft(kcmGold, [
   [-0.12, 0.18, 0.24, 0, 0.24, kcmGold],
   [0.08,  0.14, 0.18, 0, 0.38, kcmBright],
   [0.14,  0.04, 0.05, 0, 0.46, 0xffffff],
  ], 8);
  // Iconic tall swept-back Kurama fox ears + cheek mane spikes
  for (const s of sides) {
   ff.loft(kcmCore, [
    [0.26, 0.14, 0.11, s * 0.24, -0.06, kcmCore],
    [0.64, 0.10, 0.08, s * 0.42, -0.18, kcmGold],
    [1.04, 0.006, 0.006, s * 0.62, -0.32, kcmBright],
   ], 8);
   // Cheek fur spikes
   ff.loft(kcmGold, [
    [-0.12, 0.10, 0.08, s * 0.36, 0.02, kcmCore],
    [-0.18, 0.006, 0.006, s * 0.72, -0.12, kcmBright],
   ], 6);
   ff.loft(kcmGold, [
    [0.06, 0.10, 0.08, s * 0.38, 0.0, kcmCore],
    [0.04, 0.006, 0.006, s * 0.76, -0.14, kcmBright],
   ], 6);
  }
  const foxMesh = ff.mount(fox, flameMat, 'Cabeca Kurama');
  foxMesh.renderOrder = 3;

  // Fierce Glowing Crimson Kurama Eyes (slanted)
  const ef = new Form();
  for (const s of sides) {
   ef.gem(0xff1e00, s * 0.19, 0.12, 0.31, 0.11, 0.048, 0.022, -s * 0.36);
   ef.gem(0xffffff, s * 0.19, 0.12, 0.33, 0.032, 0.032, 0.015, 0);
  }
  const eyesMesh = ef.mount(fox, brightMat, 'Olhos Kurama');
  eyesMesh.renderOrder = 5;
  aura.add(fox);

  // 7 Dramatic Sweeping Chakra Tails fanning wide behind Naruto!
  const tailsGroup = new T.Group();
  tailsGroup.name = 'Caudas Chakra KCM';
  tailsGroup.position.set(0, 0.92, -0.22);
  const tails = [];
  for (let i = 0; i < 7; i++) {
   const fan = (i - 3) * 0.34;
   const piv = new T.Group();
   piv.rotation.y = fan;
   piv.rotation.x = 0.24 + Math.abs(i - 3) * 0.07;
   const tfm = new Form();
   tfm.loft(kcmCore, [
    [0.0,  0.065, 0.052, 0, 0, kcmCore],
    [0.42, 0.095, 0.072, 0, -0.40, kcmGold],
    [0.92, 0.070, 0.055, 0, -0.82, kcmBright],
    [1.42, 0.006, 0.006, 0, -1.18, 0xffffff],
   ], 8);
   const tm = tfm.mount(piv, flameMat, 'CaudaChakra_' + i);
   tm.renderOrder = 4;
   tailsGroup.add(piv);
   tails.push({ piv, baseY: fan, baseX: piv.rotation.x, idx: i });
  }
  aura.add(tailsGroup);

  // Floating Six-Paths Chakra Seal Halo behind back (vertical ring with 6 glowing orbs!)
  const halo = new T.Group();
  halo.position.set(0, 1.32, -0.34);
  const hf = new Form();
  hf.ring(kcmGold, 0, 0, 0, 0.78, 0.022, 0, 0, 32);
  for (let i = 0; i < 6; i++) {
   const a = (i / 6) * pi * 2;
   hf.oval(0xfff5a8, Math.cos(a) * 0.78, Math.sin(a) * 0.78, 0, 0.062, 0.062, 0.04, 0, 10);
  }
  const hm = hf.mount(halo, brightMat, 'Halo Rikudou');
  hm.renderOrder = 4;
  aura.add(halo);

  // Rising golden chakra sparks
  const embersGroup = new T.Group();
  const embers = [];
  for (let i = 0; i < 10; i++) {
   const spf = new Form();
   spf.gem(i % 2 ? kcmBright : kcmCore, 0, 0, 0, 0.038, 0.11, 0.038);
   const em = spf.mount(embersGroup, brightMat, 'FagulhaKCM_' + i);
   em.renderOrder = 5;
   embers.push({ mesh: em, ang: (i / 10) * pi * 2, rad: 0.68 + (i % 3) * 0.18, phase: i * 0.11 });
  }
  aura.add(embersGroup);

  updaters.push((t) => {
   fox.position.y = 1.88 + Math.sin(t * 2.8) * 0.09;
   fox.scale.setScalar(1.0 + Math.sin(t * 4.5) * 0.04);
   halo.rotation.z = t * 1.1;
   for (const tl of tails) {
    tl.piv.rotation.y = tl.baseY + Math.sin(t * 4.8 + tl.idx * 1.1) * 0.18;
    tl.piv.rotation.x = tl.baseX + Math.cos(t * 3.8 + tl.idx * 0.85) * 0.14;
   }
   for (const eb of embers) {
    const ph = (t * 0.72 + eb.phase) % 1, a = eb.ang + t * 1.5;
    eb.mesh.position.set(Math.sin(a) * eb.rad, 0.16 + ph * 2.0, Math.cos(a) * eb.rad);
    eb.mesh.scale.setScalar(Math.sin(ph * pi) * 0.95 + 0.15);
   }
  });
 }

 // ==================== 3. LUFFY GEAR 5 (NIKA): BILLOWING CARTOON CLOUDS + BLACK-CRIMSON CONQUEROR'S HAKI + DRUMS OF LIBERATION ====================
 else if (kind === 'gear5') {
  aura.name = 'Aura Gear 5';

  // 1. Fluffy Cartoon White Cloud Base Ring swirling around Luffy's sandals (soft normal blend, ZERO cone glare!)
  const cloudRing = new T.Group();
  cloudRing.name = 'Nuvens Nika';
  const cloudMat = addMat(0.84, false);
  const clouds = [];
  for (let i = 0; i < 12; i++) {
   const a = (i / 12) * pi * 2;
   const rad = 0.78 + (i % 2) * 0.16;
   const cf = new Form();
   const sz = 0.12 + (i % 3) * 0.038;
   cf.oval(i % 2 ? g5White : g5Cloud, 0, 0, 0, sz * 1.15, sz * 0.86, sz, 0, 12);
   cf.oval(0xffffff, sz * 0.45, sz * 0.18, 0, sz * 0.75, sz * 0.65, sz * 0.75, 0, 10);
   const cm = cf.mount(cloudRing, cloudMat, 'NuvemBase_' + i);
   cm.position.set(Math.sin(a) * rad, 0.14 + (i % 3) * 0.08, Math.cos(a) * rad);
   cm.renderOrder = 3;
   clouds.push({ mesh: cm, baseA: a, rad, baseY: cm.position.y, idx: i });
  }
  aura.add(cloudRing);

  // 2. Orbiting Rising Mini-Clouds & Star/Toon Sparkles (Sun God Nika vibe!)
  const floatGroup = new T.Group();
  const sparkMat = addMat(0.92, true);
  const floaters = [];
  for (let i = 0; i < 8; i++) {
   const ff = new Form();
   if (i % 2 === 0) {
    ff.oval(g5White, 0, 0, 0, 0.085, 0.068, 0.085, 0, 10);
   } else {
    ff.gem(0xffe978, 0, 0, 0, 0.075, 0.075, 0.02, 0, 4);
   }
   const fm = ff.mount(floatGroup, i % 2 === 0 ? cloudMat : sparkMat, 'NikaSpark_' + i);
   fm.renderOrder = 4;
   floaters.push({ mesh: fm, ang: (i / 8) * pi * 2, rad: 0.84 + (i % 2) * 0.20, phase: i * 0.13 });
  }
  aura.add(floatGroup);

  // 3. Thick Jagged BLACK + CRIMSON Conqueror's Haki Lightning crackling outward like a Yonko!
  const hakiGroup = new T.Group();
  hakiGroup.name = 'Haki do Rei Gear 5';
  const darkBoltMat = addMat(0.94, false);
  const redBoltMat = addMat(0.92, true);
  const hakiBolts = [];
  for (let b = 0; b < 6; b++) {
   const baseA = (b / 6) * pi * 2 + 0.25;
   const piv = new T.Group();
   const pts = [];
   for (let k = 0; k <= 5; k++) {
    const u = k / 5;
    const rad = 0.56 + u * 0.78 + Math.sin(k * 3.4 + b * 2.1) * 0.14;
    const a = baseA + Math.sin(k * 2.7 + b) * 0.26;
    const y = 0.35 + u * 1.45 + Math.cos(k * 3.9 + b) * 0.18;
    pts.push([Math.sin(a) * rad, y, Math.cos(a) * rad]);
   }
   const df = new Form(), rf = new Form();
   for (let k = 0; k < pts.length - 1; k++) {
    df.rod(0x16040a, pts[k], pts[k + 1], 0.022, 0.014, 6);
    rf.rod(0xff1e46, pts[k], pts[k + 1], 0.036, 0.022, 6);
   }
   const dm = df.mount(piv, darkBoltMat, 'HakiCore_' + b); dm.renderOrder = 6;
   const rm = rf.mount(piv, redBoltMat, 'HakiGlow_' + b); rm.renderOrder = 5;
   hakiGroup.add(piv);
   hakiBolts.push(piv);
  }
  aura.add(hakiGroup);

  // 4. Thin Pulsing "Drums of Liberation" Concentric Ground Ripples (crisp rings, not a solid disc!)
  const drumsGroup = new T.Group();
  const drumMat = addMat(0.75, true);
  const drums = [];
  for (let d = 0; d < 2; d++) {
   const df = new Form();
   df.ring(d === 0 ? 0xffffff : 0xff3b58, 0, 0.04, 0, 0.92, 0.026, pi / 2, 0, 36);
   const dm = df.mount(drumsGroup, drumMat, 'TamborNika_' + d);
   dm.renderOrder = 3;
   drums.push(dm);
  }
  aura.add(drumsGroup);

  updaters.push((t) => {
   for (const cl of clouds) {
    const a = cl.baseA + t * 0.65;
    cl.mesh.position.set(Math.sin(a) * cl.rad, cl.baseY + Math.sin(t * 3.6 + cl.idx) * 0.07, Math.cos(a) * cl.rad);
    cl.mesh.scale.setScalar(0.92 + Math.sin(t * 4.2 + cl.idx * 1.3) * 0.14);
   }
   for (const fl of floaters) {
    const ph = (t * 0.45 + fl.phase) % 1, a = fl.ang - t * 1.1;
    fl.mesh.position.set(Math.sin(a) * fl.rad, 0.35 + ph * 1.75, Math.cos(a) * fl.rad);
    fl.mesh.rotation.y = t * 3.0;
    fl.mesh.scale.setScalar(Math.sin(ph * pi) * 0.95 + 0.15);
   }
   hakiGroup.rotation.y = -t * 1.6;
   for (let i = 0; i < hakiBolts.length; i++) hakiBolts[i].visible = ((Math.floor(t * 12) + i * 2) % 4) !== 0;
   // Heartbeat "Doom-Dut-Da-Da!" pulse on ground ripples
   for (let d = 0; d < drums.length; d++) {
    const ph = (t * 1.35 + d * 0.5) % 1;
    drums[d].scale.setScalar(0.55 + ph * 0.85);
   }
  });
 }

 // ==================== 4. ZORO REI DO INFERNO: 4 PHANTOM ASURA KATANAS + COILING ENMA SMOKE HELICES + SLASH RINGS ====================
 else if (kind === 'asura') {
  aura.name = 'Aura Rei do Inferno';
  const ghostBladeMat = addMat(0.84, true);
  const darkSmokeMat = addMat(0.74, false);
  const brightHakiMat = addMat(0.92, true);

  // 1. 4 Spectral Floating Phantom Katanas fanned behind Zoro's shoulders (iconic Asura / King of Hell!)
  const fanGroup = new T.Group();
  fanGroup.name = 'Espadas Asura';
  fanGroup.position.set(0, 1.38, -0.34);
  const fanBlades = [];
  for (const [ang, col] of [[-1.08, 0x3bf28a], [-0.46, 0xc866ff], [0.46, 0xc866ff], [1.08, 0x3bf28a]]) {
   const piv = new T.Group();
   piv.rotation.z = ang;
   const kf = new Form();
   kf.rod(0x160a22, [0, 0.18, 0], [0, 0.44, 0], 0.022, 0.020, 8)
     .cyl(0xffcb52, 0, 0.44, 0, 0.056, 0.056, 0.020, 12)
     .box(col, 0, 0.96, 0, 0.040, 1.02, 0.014)
     .gem(0xffffff, 0, 1.54, 0, 0.028, 0.14, 0.010);
   const km = kf.mount(piv, ghostBladeMat, 'EspadaAsura');
   km.renderOrder = 4;
   fanGroup.add(piv);
   fanBlades.push({ piv, baseZ: ang });
  }
  aura.add(fanGroup);

  // 2. Twin Coiling Dark-Emerald & Violet Enma Demon Smoke Helices spiraling upward around Zoro!
  const helixGroup = new T.Group();
  helixGroup.name = 'Fumaca Enma';
  for (let h = 0; h < 2; h++) {
   const sf = new Form();
   const colA = h === 0 ? 0x0b2416 : 0x260c38;
   const colB = h === 0 ? 0x38f285 : 0xc866ff;
   const segs = 26;
   let prev = null;
   for (let k = 0; k <= segs; k++) {
    const u = k / segs;
    const a = h * pi + u * pi * 3.4;
    const rad = 0.64 + 0.18 * Math.sin(u * pi);
    const y = 0.10 + u * 2.05;
    const pt = [Math.sin(a) * rad, y, Math.cos(a) * rad];
    if (prev) {
     const w = 0.058 * Math.sin(u * pi) + 0.012;
     sf.rod(k % 2 ? colA : colB, prev, pt, w, w * 0.92, 7);
    }
    prev = pt;
   }
   const sm = sf.mount(helixGroup, h === 0 ? darkSmokeMat : brightHakiMat, 'EspiralEnma_' + h);
   sm.renderOrder = 4;
  }
  aura.add(helixGroup);

  // 3. Sharp Tilted Sword-Pressure Slash Arcs cutting the air around Zoro!
  const slashGroup = new T.Group();
  slashGroup.name = 'Cortes Asura';
  const arcs = [];
  for (let s = 0; s < 3; s++) {
   const piv = new T.Group();
   piv.position.y = 0.56 + s * 0.44;
   piv.rotation.set((s - 1) * 0.38, s * 2.1, (s % 2 ? 0.28 : -0.28));
   const af = new Form();
   const col = s % 2 ? 0xc866ff : 0x45ff8e;
   const rad = 0.78 + (s % 2) * 0.14;
   const segs = 14;
   for (let k = 0; k < segs; k++) {
    const u0 = k / segs, u1 = (k + 1) / segs;
    const a0 = u0 * pi * 1.15, a1 = u1 * pi * 1.15;
    const h0 = 0.10 * Math.sin(u0 * pi), h1 = 0.10 * Math.sin(u1 * pi);
    af.quad(
     col,
     [Math.sin(a0) * rad, -h0, Math.cos(a0) * rad],
     [Math.sin(a1) * rad, -h1, Math.cos(a1) * rad],
     [Math.sin(a1) * rad,  h1, Math.cos(a1) * rad],
     [Math.sin(a0) * rad,  h0, Math.cos(a0) * rad]
    );
   }
   const am = af.mount(piv, brightHakiMat, 'CorteAsura_' + s);
   am.renderOrder = 5;
   slashGroup.add(piv);
   arcs.push({ piv, speed: (s % 2 ? -3.6 : 4.2) });
  }
  aura.add(slashGroup);

  // 4. Jagged Dark-Purple / Emerald Conqueror's Haki Bolts
  const boltsGroup = new T.Group();
  const bolts = [];
  for (let b = 0; b < 4; b++) {
   const bf = new Form(), baseA = (b / 4) * pi * 2 + 0.5, pts = [];
   for (let k = 0; k <= 4; k++) {
    const u = k / 4, a = baseA + u * 0.8 + Math.sin(k * 3.2 + b) * 0.25;
    const rad = 0.72 + Math.sin(u * pi) * 0.20;
    pts.push([Math.sin(a) * rad, 0.25 + u * 1.65, Math.cos(a) * rad]);
   }
   for (let k = 0; k < pts.length - 1; k++) bf.rod(k % 2 ? 0x5eff96 : 0xc866ff, pts[k], pts[k + 1], 0.018, 0.012, 6);
   const bm = bf.mount(boltsGroup, brightHakiMat, 'RaioAsura_' + b);
   bm.renderOrder = 5;
   bolts.push(bm);
  }
  aura.add(boltsGroup);

  updaters.push((t) => {
   helixGroup.rotation.y = -t * 2.4;
   boltsGroup.rotation.y = t * 2.2;
   for (let i = 0; i < fanBlades.length; i++) {
    fanBlades[i].piv.rotation.z = fanBlades[i].baseZ + Math.sin(t * 3.2 + i) * 0.06;
   }
   for (const ar of arcs) ar.piv.rotation.y += 0.045 * ar.speed;
   for (let i = 0; i < bolts.length; i++) bolts[i].visible = ((Math.floor(t * 13) + i * 2) % 4) !== 0;
  });
 }

 // ==================== 5. SASUKE SUSANOO: FULL 3D ARMORED SUSANOO SPIRIT + TRUE CURVED RIBCAGE + DUAL ARMS + BOW + AMATERASU ====================
 else if (kind === 'susanoo') {
  aura.name = 'Aura Susanoo';
  const armorMat = animePaint({ side: T.DoubleSide, transparent: true, opacity: 0.78 });
  armorMat.userData.g = true;
  const glowMat = addMat(0.84, true);
  const brightMat = addMat(0.95, true);
  const blackFlameMat = addMat(0.92, false);

  const sDeep = 0x3b0764, sCol = 0x7c3aed, sBright = 0xc084fc, sEdge = 0xf5d0fe;

  // 1. TRUE 3D CURVED SUSANOO RIBCAGE (built with rod() along 3D arcs so every rib has real cylindrical bone thickness!)
  const ribGroup = new T.Group();
  ribGroup.name = 'Costelas Susanoo';
  const rf = new Form();
  // Heavy dorsal spine column + vertebrae spikes
  rf.rod(sDeep, [0, 0.42, -0.52], [0, 1.78, -0.48], 0.085, 0.068, 10);
  for (let v = 0; v < 5; v++) {
   rf.gem(sEdge, 0, 0.56 + v * 0.27, -0.58, 0.058, 0.095, 0.085);
  }
  // 4 sweeping pairs of thick curved skeletal ribs wrapping around Sasuke with open front
  for (let row = 0; row < 4; row++) {
   const y0 = 0.58 + row * 0.27;
   const radX = 0.62 + Math.sin((row / 3) * pi) * 0.16;
   const radZ = 0.52 + Math.sin((row / 3) * pi) * 0.14;
   for (const s of sides) {
    let prev = null;
    const segs = 9;
    for (let k = 0; k <= segs; k++) {
     const u = k / segs;
     const a = pi - u * pi * 0.80;
     const pt = [
      Math.sin(a) * radX * s,
      y0 - Math.sin(u * pi) * 0.09 + u * 0.07,
      Math.cos(a) * radZ - 0.04,
     ];
     if (prev) {
      const r0 = 0.048 * (1 - (k - 1) / segs * 0.42);
      const r1 = 0.048 * (1 - u * 0.42);
      rf.rod(k > 6 ? sEdge : k > 3 ? sBright : sCol, prev, pt, r0, r1, 8);
     }
     prev = pt;
    }
   }
  }
  const ribMesh = smoothMount(rf, ribGroup, armorMat, 'Esqueleto Susanoo', 0.45, 0.008);
  ribMesh.renderOrder = 4;
  aura.add(ribGroup);

  // 2. TOWERING ARMORED SUSANOO SAMURAI / TENGU SPIRIT HEAD & SHOULDERS looming behind Sasuke!
  const spirit = new T.Group();
  spirit.name = 'Espirito Susanoo';
  spirit.position.set(0, 2.02, -0.62);
  const sf = new Form();
  // Broad armored spectral shoulders & collar plates
  sf.loft(sDeep, [
   [-0.52, 0.42, 0.24, 0, -0.05, sDeep],
   [-0.22, 0.72, 0.30, 0, 0.0, sCol],
   [-0.04, 0.52, 0.26, 0, 0.0, sBright],
  ], 12);
  // Horned Tengu Samurai Helmet + Long Nose Mask + Fierce Jaw
  sf.oval(sCol, 0, 0.28, 0.02, 0.34, 0.38, 0.32, 0, 16);
  sf.loft(sDeep, [
   [0.02, 0.28, 0.26, 0, 0.08, sDeep],
   [0.24, 0.34, 0.30, 0, 0.06, sCol],
   [0.48, 0.36, 0.30, 0, 0.02, sBright],
   [0.64, 0.20, 0.18, 0, -0.02, sEdge],
  ], 14);
  // Iconic Tengu long armored nose ridge + side cheek armor flaps
  sf.rod(sBright, [0, 0.26, 0.30], [0, 0.18, 0.54], 0.065, 0.032, 8);
  for (const s of sides) {
   // Sweeping samurai helmet horns (crescent crest!)
   sf.rod(sBright, [s * 0.14, 0.56, 0.18], [s * 0.48, 0.88, 0.10], 0.062, 0.038, 8);
   sf.rod(sEdge,   [s * 0.48, 0.88, 0.10], [s * 0.66, 1.18, -0.04], 0.038, 0.006, 8);
   // Armored shoulder pauldrons & cheek guards
   sf.oval(sCol, s * 0.68, -0.18, 0.04, 0.26, 0.18, 0.22, -s * 0.25, 12);
   sf.box(sDeep, s * 0.36, 0.16, 0.14, 0.10, 0.28, 0.22);
  }
  // Crown central crest gem
  sf.gem(0xfef08a, 0, 0.62, 0.24, 0.08, 0.16, 0.05);
  const spiritMesh = smoothMount(sf, spirit, armorMat, 'Cabeca Susanoo', 0.44, 0.008);
  spiritMesh.renderOrder = 3;

  // Blazing Golden-White Susanoo Demon Eyes
  const sef = new Form();
  for (const s of sides) {
   sef.gem(0xfef08a, s * 0.15, 0.30, 0.33, 0.10, 0.042, 0.022, -s * 0.28);
   sef.gem(0xffffff, s * 0.15, 0.30, 0.35, 0.045, 0.022, 0.015, -s * 0.28);
  }
  const eyesM = sef.mount(spirit, brightMat, 'Olhos Susanoo');
  eyesM.renderOrder = 5;
  aura.add(spirit);

  // 3. DUAL MASSIVE SUSANOO ARMS: Right Arm Claws + Left Arm Holding Glowing Susanoo Chakra Bow & Indra Arrow!
  const armsGroup = new T.Group();
  armsGroup.name = 'Bracos Susanoo';
  const af = new Form();
  // Right skeletal/armored claw arm reaching forward on right side
  af.rod(sCol, [-0.66, 1.56, -0.42], [-1.02, 1.32, -0.08], 0.11, 0.095, 10)
    .rod(sBright, [-1.02, 1.32, -0.08], [-0.94, 1.48, 0.44], 0.095, 0.085, 10)
    .oval(sEdge, -0.94, 1.52, 0.52, 0.13, 0.12, 0.11, 0, 10);
  for (let c = -1.5; c <= 1.5; c++) {
   af.rod(sEdge, [-0.94 + c * 0.055, 1.54, 0.56], [-0.94 + c * 0.075, 1.72, 0.80], 0.022, 0.004, 6);
  }
  // Left armored arm holding the iconic glowing purple Susanoo Bow!
  af.rod(sCol, [0.66, 1.56, -0.42], [1.02, 1.38, -0.04], 0.11, 0.095, 10)
    .rod(sBright, [1.02, 1.38, -0.04], [0.96, 1.44, 0.36], 0.095, 0.082, 10);
  // Curved glowing Susanoo Bow + nocked Indra Lightning Arrow!
  let bPrev = null;
  for (let k = 0; k <= 10; k++) {
   const u = (k / 10) * 2 - 1; // -1..1
   const pt = [1.02 + (1 - u * u) * 0.18, 1.44 + u * 0.82, 0.42 - u * u * 0.28];
   if (bPrev) af.rod(Math.abs(u) > 0.65 ? sEdge : sBright, bPrev, pt, 0.036, 0.030, 8);
   bPrev = pt;
  }
  af.rod(0x7dd3fc, [1.02, 0.62, 0.14], [1.02, 2.26, 0.14], 0.010, 0.010, 6); // Bowstring
  af.rod(0xe0f2fe, [1.02, 1.44, 0.14], [1.14, 1.44, 1.12], 0.022, 0.012, 6); // Indra Arrow shaft
  af.gem(0x7dd3fc, 1.15, 1.44, 1.18, 0.055, 0.055, 0.16);                   // Arrowhead
  const armsMesh = smoothMount(af, armsGroup, armorMat, 'Garra e Arco Susanoo', 0.45, 0.007);
  armsMesh.renderOrder = 4;
  aura.add(armsGroup);

  // 4. Rising Amaterasu Black Flames + Chidori Cyan-Violet Lightning + Uchiha Ground Seal!
  const amaGroup = new T.Group();
  const flames = [];
  for (let i = 0; i < 10; i++) {
   const piv = new T.Group();
   const ff = new Form();
   ff.loft(0x06020b, [
    [0.0,  0.068, 0.068, 0, 0, 0x06020b],
    [0.18, 0.054, 0.054, 0.02, 0, 0x1e0630],
    [0.42, 0.005, 0.005, -0.02, 0, 0xe879f9],
   ], 8);
   const fm = ff.mount(piv, blackFlameMat, 'Amaterasu_' + i);
   fm.renderOrder = 5;
   amaGroup.add(piv);
   flames.push({ piv, ang: (i / 10) * pi * 2, rad: 0.78 + (i % 2) * 0.18, phase: i * 0.10 });
  }
  aura.add(amaGroup);

  // Crackling Chidori lightning arcs around Sasuke & Susanoo
  const chidoriGroup = new T.Group();
  const cBolts = [];
  for (let b = 0; b < 4; b++) {
   const bf = new Form(), baseA = (b / 4) * pi * 2 + 0.4, pts = [];
   for (let k = 0; k <= 4; k++) {
    const u = k / 4, a = baseA + u * 0.9 + Math.sin(k * 3.1 + b) * 0.25, rad = 0.80 + Math.sin(u * pi) * 0.24;
    pts.push([Math.sin(a) * rad, 0.26 + u * 1.80, Math.cos(a) * rad]);
   }
   for (let k = 0; k < pts.length - 1; k++) bf.rod(k % 2 ? 0x7dd3fc : 0xc084fc, pts[k], pts[k + 1], 0.018, 0.012, 6);
   const bm = bf.mount(chidoriGroup, brightMat, 'RaioChidori_' + b);
   bm.renderOrder = 5;
   cBolts.push(bm);
  }
  aura.add(chidoriGroup);

  const ringForm = new Form();
  ringForm.ring(0xa855f7, 0, 0.04, 0, 1.02, 0.032, pi / 2, 0, 40)
          .ring(0x7dd3fc, 0, 0.046, 0, 0.80, 0.018, pi / 2, 0, 36);
  const ringM = ringForm.mount(aura, glowMat, 'Selo Susanoo');
  ringM.renderOrder = 3;

  updaters.push((t) => {
   ribGroup.position.y = Math.sin(t * 2.6) * 0.04;
   spirit.position.y = 2.02 + Math.sin(t * 2.4 + 0.5) * 0.07;
   armsGroup.position.y = Math.sin(t * 3.0) * 0.06;
   chidoriGroup.rotation.y = t * 2.6;
   for (let i = 0; i < cBolts.length; i++) cBolts[i].visible = ((Math.floor(t * 14) + i * 2) % 4) !== 0;
   for (const fl of flames) {
    const ph = (t * 0.58 + fl.phase) % 1, a = fl.ang + t * 1.4;
    fl.piv.position.set(Math.sin(a) * fl.rad, 0.10 + ph * 1.70, Math.cos(a) * fl.rad);
    fl.piv.scale.setScalar(Math.sin(ph * pi) * 0.95 + 0.25);
   }
  });
 }

 // ==================== 6. JOTARO STAR PLATINUM: CEL-SHADED 3D ANIME STAND + ORA ORA PHANTOM FISTS + ZA WARUDO CLOCK + MENACING ====================
 else if (kind === 'starplatinum') {
  aura.name = 'Aura Star Platinum';
  // Semi-translucent CEL-SHADED Stand material (looks crisp, muscular and unmistakably like Star Platinum — NOT a washed-out ghost!)
  const standMat = animePaint({ side: T.DoubleSide, transparent: true, opacity: 0.90 });
  standMat.userData.g = true;
  const standGlowMat = addMat(0.86, true);
  const brightMat = addMat(0.95, true);
  const darkGlyphMat = animePaint({ side: T.DoubleSide });
  darkGlyphMat.userData.g = true;

  const spSkin = 0x7e4be6, spShade = 0x4c28a8, spHair = 0x161229, spScarf = 0x2a1c4d, spCyan = 0x38bdf8, spGold = 0xffcf40;

  // 1. TOWERING 3D CEL-SHADED STAND "STAR PLATINUM" hovering prominently right beside Jotaro's right shoulder!
  const stand = new T.Group();
  stand.name = 'Star Platinum 3D';
  stand.position.set(-0.78, 1.12, -0.26);
  stand.rotation.y = 0.24;
  stand.scale.setScalar(1.16);
  const spf = new Form();
  // Broad muscular Stand chest, defined pecs & tapered V-waist + gold belt + dark loincloth
  spf.loft(spShade, [
   [-0.18, 0.16, 0.12, 0, 0, spHair],
   [-0.04, 0.19, 0.13, 0, 0, spGold],
   [0.06,  0.17, 0.12, 0, 0, spShade],
   [0.34,  0.27, 0.17, 0, 0.02, spSkin],
   [0.54,  0.34, 0.19, 0, 0.02, spSkin],
   [0.64,  0.14, 0.12, 0, 0.01, spShade],
  ], 16);
  // Flowing dark-violet scarf + armored gold collar & chest straps
  spf.loft(spScarf, [[0.50, 0.25, 0.21, 0, 0.01], [0.59, 0.27, 0.22, 0, 0.01]], 18);
  spf.loft(spHair, [[-0.64, 0.16, 0.024, 0, -0.05, spGold], [-0.14, 0.15, 0.032, 0, 0.02, spHair]], 10);
  // Sculpted JoJo Stand Head + Iconic Golden Forehead Headband + Wild Sweeping Dark-Violet Spiky Hair!
  spf.oval(spSkin, 0, 0.78, 0.03, 0.19, 0.21, 0.19, 0, 18);
  spf.loft(spGold, [[0.82, 0.20, 0.20, 0, 0.03], [0.87, 0.205, 0.205, 0, 0.03]], 20);
  spf.oval(spCyan, 0, 0.845, 0.23, 0.036, 0.036, 0.018, 0, 10); // Forehead gem
  // Wild towering Star Platinum hair spikes
  for (const [bx, by, bz, tx, ty, tz, w] of [
   [0,    0.88, -0.02,  0.00, 1.38, -0.22, 0.11],
   [-0.10,0.86, -0.02, -0.28, 1.32, -0.24, 0.10],
   [0.10, 0.86, -0.02,  0.28, 1.32, -0.24, 0.10],
   [-0.18,0.80, -0.04, -0.44, 1.12, -0.26, 0.09],
   [0.18, 0.80, -0.04,  0.44, 1.12, -0.26, 0.09],
   [0,    0.78, -0.14,  0.00, 1.10, -0.46, 0.11],
  ]) {
   spf.loft(spHair, [[by, w, w * 0.8, bx, bz, spHair], [ty, 0.005, 0.005, tx, tz, spSkin]], 8);
  }
  // Twin Armored Golden Shoulder Pauldrons + Massive Muscular Arms + Studded Gold ORA Gauntlets!
  for (const s of sides) {
   // Iconic Star Platinum armored pauldron with cyan swirl accent
   spf.oval(spGold, s * 0.38, 0.52, 0.03, 0.15, 0.12, 0.14, -s * 0.24, 14);
   spf.oval(spScarf, s * 0.39, 0.53, 0.12, 0.07, 0.06, 0.04, 0, 10);
   // Upper arm -> forearm -> coiled giant punching fist!
   const punchZ = s < 0 ? 0.66 : 0.44;
   const punchY = s < 0 ? 0.42 : 0.28;
   spf.rod(spSkin, [s * 0.38, 0.46, 0.04], [s * 0.46, 0.24, 0.20], 0.095, 0.082, 10);
   spf.rod(spHair, [s * 0.46, 0.24, 0.20], [s * 0.34, punchY, punchZ], 0.084, 0.076, 10);
   spf.cyl(spGold, s * 0.36, punchY, punchZ - 0.08, 0.088, 0.088, 0.06, 12, pi / 2);
   spf.oval(spSkin, s * 0.33, punchY, punchZ + 0.06, 0.105, 0.100, 0.115, 0, 14);
   spf.box(spGold, s * 0.33, punchY, punchZ + 0.15, 0.11, 0.06, 0.03); // Brass knuckles
  }
  const standMesh = smoothMount(spf, stand, standMat, 'Corpo Star Platinum', 0.44, 0.008);
  standMesh.renderOrder = 4;

  // Blazing Cyan Star Platinum Eyes + Fierce Brow
  const sef = new Form();
  for (const s of sides) {
   sef.gem(0x38bdf8, s * 0.072, 0.77, 0.215, 0.046, 0.022, 0.015, -s * 0.18);
   sef.gem(0xffffff, s * 0.072, 0.77, 0.228, 0.020, 0.014, 0.010, 0);
  }
  const standEyes = sef.mount(stand, brightMat, 'Olhos Star Platinum');
  standEyes.renderOrder = 5;

  // 2. RAPID-FIRE SPECTRAL "ORA ORA" AFTERIMAGE FISTS & SPEED STREAKS punching out in front of Star Platinum!
  const oraGroup = new T.Group();
  oraGroup.name = 'Punhos Ora Ora';
  const oraFists = [];
  for (let p = 0; p < 5; p++) {
   const piv = new T.Group();
   const of = new Form();
   const col = p % 2 ? 0x38bdf8 : 0xa855f7;
   of.oval(col, 0, 0, 0.12, 0.105, 0.095, 0.125, 0, 10)
     .rod(0xffffff, [0, 0, -0.35], [0, 0, 0.08], 0.022, 0.055, 6);
   const om = of.mount(piv, standGlowMat, 'PunhoOra_' + p);
   om.renderOrder = 5;
   oraGroup.add(piv);
   oraFists.push({
    piv,
    bx: -0.58 + (p - 2) * 0.18,
    by: 1.15 + ((p % 3) - 1) * 0.24,
    phase: p * 0.21,
   });
  }
  aura.add(oraGroup);
  aura.add(stand);

  // 3. ICONIC GOLDEN "ZA WARUDO" CLOCK-FACE HALO with Roman Ticks & Moving Clock Hands behind Jotaro!
  const clockHalo = new T.Group();
  clockHalo.name = 'Relogio Za Warudo';
  clockHalo.position.set(0.08, 1.38, -0.62);
  const gf = new Form();
  gf.ring(spGold, 0, 0, 0, 1.08, 0.032, 0, 0, 40)
    .ring(spCyan, 0, 0, 0.02, 0.86, 0.018, 0, 0, 36)
    .ring(0x6366f1, 0, 0, -0.02, 0.62, 0.014, 0, 0, 32);
  for (let i = 0; i < 12; i++) {
   const a = (i / 12) * pi * 2;
   const big = i % 3 === 0;
   gf.box(spGold, Math.cos(a) * 1.12, Math.sin(a) * 1.12, 0, big ? 0.085 : 0.055, big ? 0.085 : 0.055, 0.024);
   gf.rod(big ? 0xffffff : spCyan, [Math.cos(a) * (big ? 0.68 : 0.78), Math.sin(a) * (big ? 0.68 : 0.78), 0.02], [Math.cos(a) * 0.96, Math.sin(a) * 0.96, 0.02], big ? 0.020 : 0.012, big ? 0.016 : 0.010, 6);
  }
  // Golden clock hands (hour hand at 9, minute hand at 12!)
  gf.rod(spGold, [0, 0, 0.04], [0, 0.78, 0.04], 0.024, 0.008, 6)
    .rod(0xffffff, [0, 0, 0.04], [-0.52, 0.14, 0.04], 0.028, 0.010, 6)
    .oval(spGold, 0, 0, 0.05, 0.06, 0.06, 0.03, 0, 12);
  const gearMesh = gf.mount(clockHalo, standGlowMat, 'Engrenagem Za Warudo');
  gearMesh.renderOrder = 3;
  aura.add(clockHalo);

  // 4. BOLD MANGA-STYLE 3D "MENACING" (ゴゴゴ) KATAKANA GLYPHS floating around Jotaro!
  const glyphsGroup = new T.Group();
  const glyphs = [];
  for (let gIdx = 0; gIdx < 4; gIdx++) {
   const mf = new Form();
   const col = gIdx % 2 ? 0xa855f7 : 0xec4899;
   // Crisp bold 'ゴ' with dakuten (two quotation strokes on top right!)
   mf.box(col, -0.01, 0.08, 0, 0.16, 0.038, 0.028)
     .box(col,  0.06, 0.00, 0, 0.038, 0.18, 0.028)
     .box(col, -0.01,-0.08, 0, 0.16, 0.038, 0.028)
     .box(0xfef08a, 0.11, 0.10, 0, 0.026, 0.052, 0.028)
     .box(0xfef08a, 0.15, 0.10, 0, 0.026, 0.052, 0.028);
   const gm = smoothMount(mf, glyphsGroup, darkGlyphMat, 'Gogogo_' + gIdx, 0.45, 0.008);
   gm.renderOrder = 5;
   const side = gIdx % 2 ? 1 : -1;
   glyphs.push({
    mesh: gm,
    baseX: side * (0.78 + (gIdx >> 1) * 0.24),
    baseY: 0.72 + gIdx * 0.36,
    phase: gIdx * 1.4,
   });
  }
  aura.add(glyphsGroup);

  // Stand-User Golden & Indigo Ground Time-Stop Ripple Ring
  const spRing = new Form();
  spRing.ring(spGold, 0, 0.04, 0, 1.02, 0.030, pi / 2, 0, 40)
        .ring(0x6366f1, 0, 0.045, 0, 0.80, 0.022, pi / 2, 0, 36)
        .ring(spCyan, 0, 0.050, 0, 0.58, 0.014, pi / 2, 0, 32);
  const spRingM = spRing.mount(aura, standGlowMat, 'Anel Star Platinum');
  spRingM.renderOrder = 3;

  updaters.push((t) => {
   stand.position.y = 1.12 + Math.sin(t * 2.8) * 0.07;
   stand.position.z = -0.26 + Math.cos(t * 2.2) * 0.04;
   clockHalo.rotation.z = -t * 0.55;
   for (const f of oraFists) {
    const ph = (t * 4.5 + f.phase) % 1;
    f.piv.position.set(f.bx, f.by, 0.25 + ph * 0.75);
    f.piv.scale.setScalar(Math.sin(ph * pi) * 0.95 + 0.15);
   }
   for (const gl of glyphs) {
    gl.mesh.position.set(
     gl.baseX + Math.sin(t * 3.4 + gl.phase) * 0.06,
     gl.baseY + Math.cos(t * 2.8 + gl.phase) * 0.08,
     0.14
    );
   }
  });
 }

 aura.userData.update = (t) => {
  uTime.value = 1.4 + t;
  for (let i = 0; i < updaters.length; i++) updaters[i](t);
 };

 r.unit.add(aura);
 r.tfAura = aura;
 if (kind === 'ssj') r.ssjAura = aura;
 tf.showParts.push(aura);
}

export function buildDuo(r,v,mat,headMesh,mount){
 const id=v.id, f=new Form();
 const tfId=id==='naruto'?'kcm':id==='luffy'?'gear5':id==='goku'?'ssj':id==='zoro'?'asura':id==='sasuke'?'susanoo':'starplatinum';
 const resting=expression(v,false,null), active=expression(v,true,null), transformed=expression(v,true,tfId);
 const face=headMesh(r.head,v,resting);
 r.expression={face,resting,active,baseResting:resting,baseActive:active,transformed};

 const tf={ id: tfId, hideParts: [], showParts: [], swapColor: [] };
 r.tf=tf;

 for(const s of sides){
  f.oval(v.s,s*.325,-.077,.017,.063,.09,.056,0,16);
  f.oval(0xd78c67,s*.347,-.066,.062,.022,.048,.012,0,10);
 }
 if(id==='naruto'){
  const headMat=animePaint({side:T.DoubleSide});
  tf.swapColor.push({ mat: headMat, col: kcmBright });
  ninjaHead(f,r,headMat,tf);
  mount(f,r.head,headMat,'Bandana e cabelo');
  buildAnimeAura(r,tf,'kcm');
 }else if(id==='luffy'){
  mount(f,r.head,mat,'Orelhas');
  pirateHead(r.head,r,tf);
  buildAnimeAura(r,tf,'gear5');
 }else if(id==='goku'){
  mount(f,r.head,mat,'Orelhas');
  gokuHead(r,tf);
  buildAnimeAura(r,tf,'ssj');
 }else if(id==='zoro'){
  zoroHead(f,r,tf);
  mount(f,r.head,mat,'Cabelo Marimo');
  buildAnimeAura(r,tf,'asura');
 }else if(id==='sasuke'){
  sasukeHead(f);
  mount(f,r.head,mat,'Cabelo Uchiha');
  buildAnimeAura(r,tf,'susanoo');
 }else if(id==='jotaro'){
  jotaroHead(f);
  mount(f,r.head,mat,'Quepe e cabelo');
  buildAnimeAura(r,tf,'starplatinum');
 }
 jacket(r,v,id,mat,mount,tf);
 limbs(r,v,id,mat,mount,tf);
}
