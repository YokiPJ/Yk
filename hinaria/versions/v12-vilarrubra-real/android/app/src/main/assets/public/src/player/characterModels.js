/** V12 Anime Action-RPG Overhaul • Sleek 5-head Genshin/JRPG hero proportions, real inverted-hull outlines & 12-joint rigs. */
import * as T from 'three';
import { Form, animePaint, addOutline, smoothMount, joint, shadow, sides, tint, pi } from '../assets/sculpt.js';
import { accessories } from './weaponModels.js';
import { gameState } from '../core/gameState.js';

const ink=0x1b1228, cream=0xfff2d6, ivory=0xfbf4e8, gold=0xffc854, amber=0xc26e32,
      silver=0xd2e4f4, navy=0x263859, steel=0x88a4c8, boot=0x3c2432, bone=0xf5e2b0;

const palette={
  knight:[0xc92448,0x223352,0x58e8ff], ranger:[0x167860,0x14333b,0x7cffbe],
  mage:[0x6c3ec7,0x251748,0xff824a],   druid:[0x188f82,0x163847,0x6cfaff],
  blacksmith:[0xa1442a,0x3f3145,0xffcf59], sage:[0x3d3770,0x251f3d,0x76ff9e],
  bandit:[0x872f48,0x312342,0xff9e3d], skeleton:[0x425d6e,0x202237,0x4effdf],
  troll:[0x39665b,0x34314a,0xaaf25c],  orc:[0x9c2947,0x33283d,0xffa03b]
};

const heroLook={
  knight: { hair:0xeef3fc, shine:0xffffff, iris:'#1e9eff', hi:'#a8f6ff', fierce:true,  coat:0xf7f1e6, trim:0xc92448, accent:0x5ce8ff },
  ranger: { hair:0xc87434, shine:0xffd896, iris:'#22d989', hi:'#baffdf', fierce:true,  coat:0x1b6656, trim:0xffe094, accent:0x7effc4 },
  mage:   { hair:0x2b1d4a, shine:0xc28fff, iris:'#ff9b3d', hi:'#fff2a6', fierce:false, coat:0x321e5c, trim:0xffc854, accent:0xc47cff },
  druid:  { hair:0xdf7652, shine:0xffd4a8, iris:'#24e5d8', hi:'#d4fff8', fierce:false, coat:0xf2f7f4, trim:0x1c9484, accent:0x7cf5ff },
};

const eyeTheme={
  knight:{iris:'#1e9eff', hi:'#a8f6ff', fierce:true},
  ranger:{iris:'#22d989', hi:'#baffdf', fierce:true},
  mage:{iris:'#ff9b3d', hi:'#fff2a6', fierce:false},
  druid:{iris:'#24e5d8', hi:'#d4fff8', fierce:false},
  blacksmith:{iris:'#d97b29', hi:'#ffe099', fierce:true},
  bandit:{iris:'#e83a48', hi:'#ffbf78', fierce:true},
};

const hex=c=>'#'+(c>>>0).toString(16).padStart(6,'0');

function leaf(f,c,x,y,z,s,angle){
  f.gem(c,x,y,z,.062*s,.16*s,.042*s,angle);
  f.rod(tint(c,1.55),[x,y,z+.04*s],[x-Math.sin(angle)*.135*s,y+Math.cos(angle)*.135*s,z],.007*s,.002,6);
}

// Sculpted curved anime hair lock with glossy cel-highlight band
function animeLock(f,col,shine,x,y,z,u,h,w,side=0,bendZ=.055){
  const at=(t,r,c)=>[y+(h-y)*t,w*r,w*r*.62,x+(u-x)*t+side*Math.sin(pi*t),z+bendZ*Math.sin(pi*t),c];
  f.loft(col,[at(0,.012,col),at(.24,.68,col),at(.54,1,col),at(.66,.98,shine),at(.76,.94,col),at(1,.50,col)],12);
}

// High-resolution 512x512 painted anime face (resting + fierce battle expression)
const classFaceCache=new Map();
function paintClassFace(role,skin,hair,battle){
  if(typeof document==='undefined')return null;
  const key=`v2_${role}_${skin}_${hair??0}_${battle?1:0}`;
  if(classFaceCache.has(key))return classFaceCache.get(key);
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const ctx=canvas.getContext('2d');
  const th=eyeTheme[role]||eyeTheme.knight;
  const fierce=battle||th.fierce;
  const browCol=hair!=null?hex(tint(hair,.68)):'#26162c';
  const line='#1b1024';
  const path=(col,d,w=0)=>{
    const p=new Path2D(d);
    if(w){ctx.strokeStyle=col;ctx.lineWidth=w;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke(p)}
    else{ctx.fillStyle=col;ctx.fill(p)}
  };
  const oval=(col,x,y,rx,ry,ang=0)=>{
    ctx.fillStyle=col;ctx.beginPath();ctx.ellipse(x,y,rx,ry,ang,0,pi*2);ctx.fill();
  };

  // Warm luminous anime skin with delicate chin blush
  const skinGrad=ctx.createLinearGradient(0,110,0,490);
  skinGrad.addColorStop(0,hex(skin));
  skinGrad.addColorStop(.80,hex(skin));
  skinGrad.addColorStop(1,hex(tint(skin,.92)));
  ctx.fillStyle=skinGrad;
  ctx.fillRect(0,0,512,512);

  for(const side of sides){
    ctx.save();ctx.translate(256,0);ctx.scale(side,1);
    if(role!=='bandit'){
      const blush=ctx.createRadialGradient(128,354,2,128,354,60);
      blush.addColorStop(0,'rgba(252,96,118,0.36)');
      blush.addColorStop(1,'rgba(252,96,118,0)');
      oval(blush,128,354,64,48);
    }
    // Sharp expressive anime eyebrows
    path(browCol,fierce
      ?'M34 228Q96 190 162 210Q114 184 42 212Z'
      :'M38 214Q98 182 160 216Q102 196 46 226Z');

    // Large vivid Genshin-style anime eye socket
    const socket=fierce
      ?'M34 282Q92 238 166 250Q160 350 64 328Z'
      :'M36 284Q70 214 166 256Q166 354 62 332Z';
    path('#ffffff',socket);
    ctx.save();ctx.clip(new Path2D(socket));
    ctx.fillStyle='rgba(46,32,78,0.20)';
    ctx.fillRect(28,215,150,58);
    oval(line,99,286,46,62);
    const iris=ctx.createLinearGradient(0,244,0,344);
    iris.addColorStop(0,'#17102c');
    iris.addColorStop(.48,th.iris);
    iris.addColorStop(.86,th.hi);
    iris.addColorStop(1,'#ffffff');
    oval(iris,99,286,41,57);
    oval('#19112b',99,282,20,33);
    // Double sparkle anime catchlights
    oval('#ffffff',81,262,14,16,-.2);
    oval('#fffef2',118,312,8,8);
    oval('rgba(255,255,255,0.9)',70,310,4,6);
    ctx.restore();

    // Thick winged anime eyeliner
    path(line,fierce
      ?'M30 288Q88 244 160 258L188 228Q156 239 122 238Q54 244 30 288Z'
      :'M32 292Q68 224 156 266L164 289L188 240L166 248L175 228L150 241Q58 206 32 292Z');
    path(line,'M112 334Q144 326 154 310',4);
    ctx.restore();
  }

  // Crisp tiny anime nose & mouth
  path('rgba(148,72,64,0.62)','M254 342L249 354L257 357',4);
  if(battle){
    path(line,'M214 396Q256 378 298 396Q278 418 256 418Q234 418 214 396Z');
    path('#fffaf7','M225 395Q256 385 287 395Q256 406 225 395Z');
  }else if(role==='bandit'){
    path('#5c1f30','M224 398Q256 392 288 386',5);
  }else{
    path('#6b2236',th.fierce?'M226 395Q256 404 286 388':'M228 392Q256 414 284 392',5);
  }

  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  classFaceCache.set(key,map);
  return map;
}

/**
 * Sleek 5-Head-Tall Anime Action-RPG Hero Builder (Knight, Ranger, Mage, Druid)
 * Dramatic flowing silhouettes, visible styled anime hair & eyes, inverted-hull ink outlines, 12 articulated joints.
 */
function buildAnimeHero({role='knight',skin=0xf6d0b4,hair,armor=0,face:portrait,scale=1}){
  const lk=heroLook[role]||heroLook.knight;
  const [c,d,gem]=palette[role];
  const root=new T.Group(), unit=joint(root,'Tronco');
  root.name=role;

  // Use vibrant anime signature hair unless player explicitly picked a dark/custom skin hair
  const hairCol=(hair==null||hair===0x5a3b22||hair===0x1d1410||hair===0xb5471f||hair===0x231937||hair===0x733611)?lk.hair:hair;
  const hairShine=tint(hairCol,1.35);

  const hipY=0.96, waistY=1.10;
  const r=root.userData.r={
    unit, legs:[], knees:[], locks:[], role, hip:hipY, waistY,
    amp:0.92, aim:role==='ranger', sw:1.72, sleek:true,
  };
  const mat=animePaint();
  const coatMat=animePaint({side:T.DoubleSide});
  const plates=[steel,0xa45e3d,0x7c9ab8,0xd6ecfa][armor]??steel;
  const trim=armor>=3?0xfff1b0:armor===2?silver:gold;
  const dy=-waistY;

  // ==================== 1. PELVIS, BELT & LAYERED ANIME COAT SKIRT (on r.unit) ====================
  const pelvis=new Form();
  pelvis.loft(d,[[.86,.182,.145],[.98,.172,.138],[1.10,.152,.122]],20);
  // Stylized sash/belt with glowing class buckle
  pelvis.loft(boot,[[1.02,.178,.142,0,0,trim],[1.06,.176,.140],[1.11,.162,.130,0,0,trim]],20)
    .gem(trim,0,1.06,.152,.075,.082,.028)
    .gem(lk.accent,0,1.06,.178,.042,.052,.018);

  // Front waist tassets / split coat panels (sleek asymmetric anime look!)
  for(const s of sides){
    if(role==='druid'||role==='mage'){
      // Layered ceremonial robe front panels with gold trim
      pelvis.loft(lk.coat,[
        [.52,.115,.038,s*.13,.11,trim],
        [.56,.118,.042,s*.128,.105,lk.coat],
        [.86,.105,.046,s*.115,.085],
        [1.04,.095,.052,s*.095,.065]
      ],12);
    }else{
      // Tailored combat hip tassets
      pelvis.loft(armor>0?plates:lk.coat,[
        [.66,.085,.036,s*.155,.04,trim],
        [.71,.092,.040,s*.152,.038,lk.coat],
        [.98,.082,.048,s*.14,.025],
        [1.05,.075,.046,s*.12,.02]
      ],12);
    }
  }
  smoothMount(pelvis,unit,mat,'Cintura',0.42,0.011);

  // ==================== 2. ARTICULATED UPPER CHEST & HIGH COLLAR (on r.chest) ====================
  r.chest=joint(unit,'Peito',0,waistY,0);
  const chest=new Form();
  const torsoCol=armor>0&&role==='knight'?plates:lk.coat;
  // Sleek V-tapered anime athletic torso
  chest.loft(torsoCol,[
    [1.09+dy,.146,.116],
    [1.24+dy,.162,.126],
    [1.42+dy,.218,.148],
    [1.56+dy,.202,.134],
    [1.62+dy,.095,.092]
  ],24);
  // Graceful anime neck
  chest.cyl(skin,0,1.66+dy,0,.066,.060,.14,16);

  // Layered open anime jacket lapels & glowing chest core
  for(const s of sides){
    chest.loft(lk.trim,[
      [1.12+dy,.052,.046,s*.085,.098],
      [1.36+dy,.066,.052,s*.108,.105],
      [1.56+dy,.074,.052,s*.112,.085],
      [1.62+dy,.048,.042,s*.085,.062]
    ],12);
    chest.rod(trim,[s*.145,1.55+dy,.122],[0,1.34+dy,.152],.014,.010,8);
  }
  // Dramatic high anime collar (leaves chin & face crisp and open)
  chest.loft(d,[
    [1.56+dy,.172,.152,0,-.012,trim],
    [1.64+dy,.192,.166,0,-.022,c],
    [1.71+dy,.178,.154,0,-.026,trim]
  ],20);
  chest.gem(trim,0,1.46+dy,.156,.068,.088,.026)
       .gem(lk.accent,0,1.46+dy,.182,.038,.055,.018);

  if(role==='knight'){
    // Sculpted metallic chest cuirass plates
    chest.loft(plates,[[1.28+dy,.178,.146],[1.46+dy,.226,.162],[1.55+dy,.198,.142]],20);
    chest.gem(gold,0,1.45+dy,.172,.082,.108,.032).gem(lk.accent,0,1.45+dy,.202,.044,.068,.022);
  }else if(role==='ranger'){
    // Crossed hunter bandolier + quiver on back
    chest.rod(boot,[-.18,1.56+dy,.115],[.15,1.14+dy,.142],.034,.032,10);
    const qx=.18;
    chest.rod(boot,[-.12,1.16+dy,-.21],[qx+.08,1.62+dy,-.18],.075,.088,12);
    for(let i=-1;i<=1;i++){
      chest.rod(amber,[qx-.04+i*.042,1.52+dy,-.19],[qx+.11+i*.042,1.82+dy,-.17],.012,.012,8)
        .gem(i?cream:0x7effc4,qx+.10+i*.042,1.80+dy,-.17,.024,.082,.024,-.55);
    }
  }else if(role==='mage'){
    // Floating golden Eclipse Halo behind the Archmage's shoulders!
    chest.ring(gold,0,1.62+dy,-.28,.34,.020,0,0,28)
      .ring(lk.accent,0,1.62+dy,-.28,.26,.011,0,0,24);
    for(let i=0;i<6;i++){
      const a=i*pi/3;
      chest.gem(i%2?lk.accent:gold,Math.cos(a)*.34,1.62+dy+Math.sin(a)*.34,-.28,.032,.072,.022,a-pi/2);
    }
  }else if(role==='druid'){
    // Spirit-shrine shoulder mantle with luminous turquoise gem
    for(const s of sides)leaf(chest,0x76ffbe,s*.14,1.56+dy,.12,.82,-s*.65);
  }
  smoothMount(chest,r.chest,mat,'Traje',0.44,0.011);

  // ==================== 3. FLOWING SPLIT ANIME CAPE / COATTAILS / SCARF (on r.chest) ====================
  r.cape=joint(r.chest,'Manto',0,1.54+dy,-.135);
  const cape=new Form();
  if(role==='ranger'){
    // Twin dramatic flowing anime wind-scarf tails!
    for(const s of sides){
      const len=s<0?-1.12:-0.88;
      cape.loft(s<0?c:lk.accent,[
        [len,.095,.018,s*.24,-.28,trim],
        [len*.68,.115,.022,s*.17,-.20,s<0?c:0x22997c],
        [len*.32,.088,.024,s*.11,-.12],
        [0,.065,.028,s*.06,-.03]
      ],10);
    }
  }else{
    // Split twin long royal anime coattails / cape (leaves legs visible & looks badass in sprints!)
    for(const s of sides){
      for(let i=0;i<4;i++){
        const u0=i/4, u1=(i+1)/4;
        const pt=(u,v)=>[
          s*(.04 + u*(.18+.16*v) + v*.09),
          -v*(1.12-.08*u),
          -.03 - v*.26 + .022*Math.sin(u*pi)
        ];
        const col=i%2?c:tint(c,.82);
        cape.quad(col,pt(u0,0),pt(u1,0),pt(u1,.9),pt(u0,.9))
            .quad(trim,pt(u0,.9),pt(u1,.9),pt(u1,1),pt(u0,1));
      }
    }
    cape.gem(trim,0,-.18,-.11,.085,.12,.024).gem(lk.accent,0,-.18,-.13,.046,.072,.018);
  }
  smoothMount(cape,r.cape,coatMat,'Capa',0.35,0.008);

  // ==================== 4. SLEEK ANIME HEAD, PAINTED EYES & FLOWING HAIR (on r.chest) ====================
  r.head=joint(r.chest,'Cabeça',0,1.93+dy,.01);
  // Smooth sharp-chin anime head (0.255 wide x 0.275 tall — true 5-head proportion!)
  const hGeo=new T.SphereGeometry(1,36,28);
  const hp=hGeo.attributes.position, huv=hGeo.attributes.uv;
  for(let i=0;i<hp.count;i++){
    const y=hp.getY(i), jaw=1-.42*Math.pow(Math.max(0,-y),1.95);
    const x=hp.getX(i)*jaw, z=hp.getZ(i);
    hp.setXYZ(i,x*.252,y*.272,z*.242+.036*Math.max(0,-y));
    huv.setXY(i,z>=0?.5+x*.5:0,.5+y*.5);
  }
  hGeo.computeVertexNormals();
  const hNorm=hGeo.attributes.normal;
  for(let i=0;i<hNorm.count;i++){
    if(Math.hypot(hNorm.getX(i),hNorm.getY(i),hNorm.getZ(i))<.5)hNorm.setXYZ(i,0,hp.getY(i)>=0?1:-1,0);
  }
  const resting=paintClassFace(role,skin,hairCol,false);
  const active=paintClassFace(role,skin,hairCol,true);
  const faceMat=animePaint({map:resting,color:resting?0xffffff:skin,vertexColors:false,face:true});
  const faceMesh=new T.Mesh(hGeo,faceMat);
  faceMesh.name='Expressão';
  addOutline(faceMesh,0.009,0x1d1128);
  r.head.add(faceMesh);
  r.expression={face:faceMesh,resting,active};

  // Sculpted Anime Hair + Open Signature Headgear (NO ugly helmets hiding the face!)
  const hf=new Form();
  // Ears
  for(const s of sides){
    if(role==='druid'){
      hf.rod(skin,[.21*s,-.03,.01],[.36*s,.09,.01],.065,.004,10)
        .ring(gold,.27*s,-.05,.04,.032,.008,0,0,14);
    }else{
      hf.oval(skin,.238*s,-.045,-.005,.042,.064,.04,0,12);
    }
  }
  // Lush anime hair crown dome
  hf.oval(hairCol,0,.072,-.05,.295,.278,.262,0,28);
  hf.loft(hairCol,[[.11,.265,.258],[.185,.272,.25],[.27,.215,.198],[.335,.115,.102],[.36,.035,.032]],24);

  // Expressive spiky anime bangs framing the eyes (NEVER blocking them!)
  const bangs=role==='knight'
    ?[[-.21,-.04,-.12],[-.11,.04,-.05],[.01,-.03,-.01],[.11,.05,.06],[.21,-.03,.13]]
    :role==='ranger'
    ?[[-.22,-.06,-.11],[-.12,.03,-.04],[.02,-.05,.05],[.13,.04,.09],[.22,.02,.15]]
    :[[-.22,-.05,-.13],[-.11,.02,-.05],[0,-.04,-.02],[.11,.03,.05],[.22,-.05,.13]];
  for(const [x,y,u] of bangs){
    const z=.248-.88*x*x;
    animeLock(hf,hairCol,hairShine,x,y,z-.01,u,.25-Math.abs(u)*.32,.072,(x-u)*-.16,.04);
  }
  // Side temple framing locks + sweeping back anime spikes
  const longBack=role==='mage'||role==='druid';
  for(const s of sides){
    animeLock(hf,hairCol,hairShine,s*.245,longBack?-.32:-.18,.13,s*.19,.24,.068,s*.045,.04);
    animeLock(hf,hairCol,hairShine,s*.285,longBack?-.24:-.12,.04,s*.16,.27,.078,s*.055,.04);
    for(let j=0;j<4;j++){
      const ang=(j+.45)*.40;
      const tipY=longBack?-.42-.06*(j%2):-.24-.06*(j%2);
      animeLock(hf,hairCol,hairShine,s*.29*Math.cos(ang),tipY,-.06-.26*Math.sin(ang),s*.21*Math.cos(ang),.22,.082,s*.05,.05);
    }
  }
  // Spiky anime ahoge / protagonist crown tufts on top
  if(role==='knight'||role==='ranger'){
    for(let j=-2;j<=2;j++){
      const x=j*.078;
      hf.loft(hairCol,[
        [.18,.085,.11,x,-.01],
        [.32-.012*j*j,.072,.088,x*1.12,.045,hairShine],
        [.45-Math.abs(j)*.045,.003,.003,x*1.45+.05,.065]
      ],10);
    }
  }

  // Class-defining sleek anime headgear (leaves hair & face shining!)
  if(role==='knight'){
    // Royal Solar Half-Crown / Winged Circlet
    hf.ring(gold,0,.155,.01,.268,.018,pi/2,0,28)
      .gem(gold,0,.20,.265,.065,.11,.025)
      .gem(lk.accent,0,.20,.29,.034,.062,.02);
    for(const s of sides){
      for(let i=0;i<2;i++)leaf(hf,i===0?ivory:gold,s*(.275+i*.028),.20-.05*i,.04,.82-i*.16,-s*(.36+i*.25));
    }
  }else if(role==='ranger'){
    // Wind-strider headband with emerald gem & swept feather
    hf.loft(c,[[.10,.272,.256],[.155,.276,.26]],24)
      .gem(gold,0,.135,.268,.045,.072,.02)
      .gem(lk.accent,0,.135,.286,.024,.044,.016);
    leaf(hf,0xff823c,.26,.24,.09,1.15,-.55);
    leaf(hf,ivory,.28,.19,.11,.78,-.88);
  }else if(role==='mage'){
    // Tilted stylish anime mini-witch hat + starry crescent crest (face 100% visible!)
    hf.loft(d,[[.21,.34,.31,-.06,-.04,gold],[.24,.36,.33,-.06,-.04,d],[.29,.22,.21,-.08,-.05]],22);
    hf.loft(c,[[.28,.22,.21,-.08,-.05],[.45,.15,.14,-.14,-.07],[.58,.08,.08,-.23,-.09],[.62,.008,.008,-.32,-.11]],18);
    hf.gem(gold,-.04,.27,.21,.052,.075,.02).gem(lk.accent,-.04,.27,.23,.028,.045,.015);
  }else if(role==='druid'){
    // Luminous crystalline stag-antler crown + golden floral circlet
    hf.ring(gold,0,.145,.01,.265,.014,pi/2,0,28)
      .gem(gold,0,.165,.268,.052,.085,.022).gem(lk.accent,0,.168,.288,.028,.052,.016);
    for(const s of sides){
      const p=[s*.27,.30,0];
      hf.rod(ivory,[s*.15,.15,0],p,.042,.028,10)
        .rod(lk.accent,p,[s*.25,.52,-.01],.028,.004,10)
        .rod(ivory,p,[s*.39,.42,.01],.024,.004,10);
      for(let i=0;i<3;i++)leaf(hf,[0x88f5a8,0x2ca872,0x7cf5ff][i],s*(.08+.06*i),.21-.02*i,.19-.03*i,.68,-s*(.28+i*.25));
    }
  }
  smoothMount(hf,r.head,mat,'Rosto',0.45,0.010);

  // Dynamic Animated Hair Tails / Ribbons (`r.locks`) for physics secondary motion!
  if(role==='druid'||role==='mage'){
    for(const s of sides){
      const lkJ=joint(r.head,'Mecha',s*.22,.04,-.12);
      const lf=new Form();
      animeLock(lf,hairCol,hairShine,s*.16,-.96,-.16,0,.04,.095,s*.06,.05);
      lf.ring(gold,s*.11,-.42,-.14,.082,.012,pi/2,0,16);
      smoothMount(lf,lkJ,mat,'Mecha cabelo',0.45,0.009);
      r.locks.push(lkJ);
    }
  }else if(role==='ranger'){
    for(const s of sides){
      const rbJ=joint(r.head,'Fita',s*.08,.11,-.24);
      const rf=new Form();
      rf.loft(lk.accent,[[-.68+s*.08,.038,.012,s*.16,-.14],[-.32,.042,.015,s*.10,-.09],[0,.028,.012]],10);
      smoothMount(rf,rbJ,coatMat,'Fita vento',0.40,0.007);
      r.locks.push(rbJ);
    }
  }

  // Optional portrait badge
  if(portrait!=null && gameState.FT[portrait]){
    const badge=new T.Mesh(new T.CircleGeometry(.09,20),new T.MeshBasicMaterial({map:gameState.FT[portrait],transparent:true}));
    badge.position.set(0,1.38+dy,.19);badge.name='Retrato';r.chest.add(badge);
  }

  // ==================== 5. LONG ATHLETIC ANIME LEGS (Hip -> Thigh -> Knee -> Shin/Boot at y=0) ====================
  const thighLen=0.47, shinLen=hipY-thighLen;
  for(const s of sides){
    const leg=joint(unit,s<0?'Perna D':'Perna E',s*.098,hipY,0);
    r.legs.push(leg);
    const tf=new Form();
    const legCol=role==='druid'?0x254454:d;
    tf.loft(legCol,[[-thighLen,.068,.072],[-thighLen*.48,.086,.090],[.02,.094,.098]],18);
    if(armor>0||role==='knight')tf.oval(plates,0,-thighLen*.85,.072,.062,.082,.032,0,12);
    smoothMount(tf,leg,mat,'Coxa',0.42,0.010);

    const knee=joint(leg,s<0?'Joelho D':'Joelho E',0,-thighLen,0);
    r.knees.push(knee);
    const sf=new Form();
    const bootCol=role==='knight'?navy:role==='druid'?0x295966:boot;
    // Sleek tall knee-high anime boots with flared cuff, metallic greave & tapered toe
    sf.loft(bootCol,[
      [-shinLen,.072,.138,0,.044],
      [-shinLen+.058,.082,.146,0,.048],
      [-shinLen*.65,.064,.074],
      [-shinLen*.22,.078,.082],
      [.01,.086,.090,0,0,trim],
      [.045,.088,.092]
    ],18);
    sf.gem(trim,0,.01,.088,.044,.068,.016);
    if(armor>0||role==='knight')sf.oval(plates,0,-shinLen*.42,.072,.062,.118,.032,0,12);
    smoothMount(sf,knee,mat,'Bota',0.42,0.010);
  }

  // ==================== 6. SLEEK ARTICULATED ARMS (Shoulder -> Upper -> Elbow -> Forearm + Weapon) ====================
  const right=new Form(), left=new Form();
  accessories(role,right,left);
  const upperArm=0.30, foreArm=0.31;
  for(const s of sides){
    const arm=joint(r.chest,s<0?'Braço D':'Braço E',s*.242,1.52+dy,0);
    arm.rotation.z=s*.15; arm.rotation.x=-.18;
    if(s<0)r.armR=arm;else r.armL=arm;

    const uf=new Form();
    uf.loft(lk.coat,[[-upperArm,.056,.060],[-upperArm*.5,.068,.072],[.03,.078,.082]],16);
    // Asymmetric sculpted anime pauldron (bigger ornate wing-pauldron on left/shield shoulder!)
    const bigPauldron=(role==='knight'&&s>0)||armor>=2;
    const ps=bigPauldron?1.18:.92;
    uf.loft(armor>0||role==='knight'?plates:c,[
      [-.08*ps,.115*ps,.125*ps,s*.015,0,trim],
      [-.02*ps,.128*ps,.136*ps,s*.015],
      [.07*ps,.102*ps,.112*ps,s*.01],
      [.11*ps,.048*ps,.052*ps]
    ],16);
    uf.gem(lk.accent,s*.02,0,.115*ps,.032,.052,.018);
    smoothMount(uf,arm,mat,'Ombro',0.44,0.010);

    const elbow=joint(arm,s<0?'Cotovelo D':'Cotovelo E',0,-upperArm,0);
    if(s<0)r.elbowR=elbow;else r.elbowL=elbow;

    const ff=new Form();
    const sleeveWide=role==='mage'||role==='druid';
    ff.loft(sleeveWide?c:boot,[
      [-foreArm+.04,sleeveWide?.095:.058,sleeveWide?.095:.062,0,0,trim],
      [-foreArm*.45,sleeveWide?.078:.066,sleeveWide?.080:.070],
      [.01,.058,.062]
    ],16);
    ff.cyl(trim,0,-foreArm*.78,0,.072,.068,.032,16);
    ff.oval(skin,0,-foreArm,0,.056,.074,.068,0,14);
    smoothMount(ff,elbow,mat,'Antebraço',0.44,0.009);

    const item=s<0?right:left;
    if(item.xyz.length){
      const grip=joint(elbow,s<0?'Insígnia D':'Insígnia E',s*(s>0?.062:.035),-(s>0?foreArm*.74:foreArm),.048);
      if(role==='mage'||role==='druid'||r.aim){grip.rotation.x=.34;grip.rotation.z=.15}
      if(s>0)grip.rotation.set(-.18,1.02,.12);
      else if(r.aim)grip.rotation.y=-.966;
      else if(role==='knight')grip.rotation.y=-.28;
      if(s<0)r.weapon=grip;
      const wMesh=smoothMount(item,grip,mat,'Arma',0.58,0.010);
      wMesh.scale.setScalar(role==='knight'?1.08:1.06);
    }
  }

  shadow(root,.40,.32);
  root.scale.setScalar(scale);
  r.height=(role==='mage'?2.46:2.34)*scale;
  return root;
}

// ==================== MONSTERS & NPCS (Cel-Shaded + Outlined + 12 Joints) ====================
function monsterFace(f,role,skin,c,d,gem){
  const skull=role==='skeleton', brute=role==='troll'||role==='orc', w=brute?.35:.288;
  f.loft(skin,[[-.243,w*.46,.142,0,.035],[-.167,w*.87,.231,0,.027],[-.03,w,.259,0,.012],[.11,w,.237],[.223,w*.74,.196],[.272,.095,.09]],20);
  if(skull){
    f.oval(bone,0,.095,-.025,.326,.284,.281,0,18);
    f.box(ink,0,-.167,.224,.284,.083,.056);
    for(let j=-2;j<=2;j++) f.box(bone,j*.052,-.154,.251,.04,.078,.051);
    f.gem(ink,0,-.077,.272,.034,.048,.013);
    for(const s of sides){
      f.oval(ink,.129*s,.005,.232,.101,.106,.055,s*.16,14);
      f.gem(gem,.129*s,.005,.289,.036,.068,.024);
      f.rod(bone,[.04*s,.07,.27],[.251*s,.135,.159],.034,.025,10);
    }
    return;
  }
  for(const s of sides){
    f.rod(skin,[w*.74*s,-.057,.012],[(w+.24)*s,.126,.014],.115,.004,10)
     .gem(tint(skin,.63),(w+.058)*s,.028,.075,.043,.137,.022,-s*1.01)
     .ring(gold,(w+.066)*s,-.061,.065,.049,.012,0,0,16);
    const x=s*(brute?.155:.117), z=brute?.247:.249;
    f.oval(ink,x,-.015,z,.054,.074,.028,s*-.28,14)
      .oval(gem,x,-.036,z+.024,.038,.038,.014,0,12)
      .oval(0xffffff,x-.012,.01,z+.029,.017,.019,.009,0,10)
      .rod(ink,[x-s*.062,.042,z+.014],[x+s*.062,.088,z-.025],.022,.012,8);
  }
  f.oval(tint(skin,.84),0,-.163,.195,w*.78,.135,.147,0,16)
   .oval(tint(skin,.86),0,-.081,.272,.093,.058,.071,0,14)
   .box(ink,0,-.159,.339,.232,.014,.013);
  for(const s of sides){
    f.rod(cream,[s*.155,-.204,.303],[s*.205,-.019,.341],.045,.003,10);
    f.oval(ink,.038*s,-.099,.336,.013,.008,.008,0,8);
  }
  if(role==='orc'){
    f.ring(gold,0,-.128,.353,.039,.011,0,0,16);
    for(let j=0;j<6;j++)f.rod(j%2?c:0xd83430,[0,.195,.156-j*.07],[0,.463+.07*Math.cos(j*.8),.078-j*.099],.091,.006,10);
  }else if(role==='troll'){
    for(const s of sides){
      f.rod(0x545677,[.26*s,.117,0],[.526*s,.225,-.02],.126,.074,10);
      f.rod(cream,[.526*s,.225,-.02],[.55*s,.413,-.078],.075,.005,10);
    }
    for(let j=-2;j<=2;j++)f.rock(j%2?0x589555:0x82ae46,.122*j,.223-.024*j*j,-.052,.15,.155,.197,0,1);
  }else if(role==='sage'){
    const beard=0xece2ca;
    for(let i=-2;i<=2;i++){
      const x=.085*i, z=.295-i*i*.009;
      f.rod(i%2?beard:tint(beard,.76),[x,-.166,z],[x*.75,-.43+.053*Math.abs(i),z+.06],.078,.01,10);
    }
    for(const s of sides){
      f.oval(tint(beard,1.35),s*.09,-.144,.343,.116,.045,.054,-s*.3,12);
      for(let i=0;i<4;i++)leaf(f,[0x9ccc47,0x298653,0x4eb66e,0xc2db57][i],s*(.078+.072*i),.285-.034*i,.22-.04*i,.88,-s*(.28+i*.26));
      f.rod(gold,[0,.14,.315],[s*.27,.202,.17],.018,.015,10);
    }
    f.ring(gold,.139,0,.285,.088,.014,0,0,18);
    f.gem(gold,0,.175,.315,.068,.116,.03).gem(gem,0,.18,.346,.04,.072,.022);
  }
}

function npcOrBanditHead(r,role,skin,hair,c,d,gem,mat){
  const geo=new T.SphereGeometry(1,32,24);
  const {position:p,uv}=geo.attributes;
  for(let i=0;i<p.count;i++){
    const y=p.getY(i), jaw=1-.36*Math.pow(Math.max(0,-y),2);
    const x=p.getX(i)*jaw, z=p.getZ(i);
    p.setXYZ(i,x*.305,y*.325,z*.29+.038*Math.max(0,-y));
    uv.setXY(i,z>=0?.5+x*.5:0,.5+y*.5);
  }
  geo.computeVertexNormals();
  const norm=geo.attributes.normal;
  for(let i=0;i<norm.count;i++){
    if(Math.hypot(norm.getX(i),norm.getY(i),norm.getZ(i))<.5)norm.setXYZ(i,0,p.getY(i)>=0?1:-1,0);
  }
  const resting=paintClassFace(role,skin,hair,false);
  const active=paintClassFace(role,skin,hair,true);
  const faceMesh=new T.Mesh(geo,animePaint({map:resting,color:resting?0xffffff:skin,vertexColors:false,face:true}));
  faceMesh.name='Expressão';
  addOutline(faceMesh,0.010,0x1d1128);
  r.head.add(faceMesh);
  r.expression={face:faceMesh,resting,active};

  const f=new Form();
  if(role==='blacksmith'){
    const beard=0x843a27;
    if(hair!=null)f.oval(hair,0,.09,-.06,.34,.31,.29,0,22);
    for(let i=-2;i<=2;i++){
      const x=.078*i, z=.215-i*i*.009;
      f.rod(i%2?beard:tint(beard,.78),[x,-.16,z],[x*.72,-.41+.05*Math.abs(i),z+.06],.072,.01,10);
    }
    for(const s of sides){
      f.oval(tint(beard,1.3),s*.085,-.14,.255,.105,.04,.048,-s*.28,12);
      f.oval(boot,s*.115,.19,.235,.11,.108,.068,0,16)
       .ring(gold,s*.115,.19,.292,.082,.017,0,0,18)
       .oval(0x4a7685,s*.115,.19,.298,.068,.068,.02,0,14)
       .gem(0xc8feff,s*.115-.02,.22,.32,.016,.038,.008,-.53);
    }
  }else{
    // Bandit hood + crimson bandana mask
    f.oval(d,0,.06,-.12,.37,.355,.29,0,20);
    f.loft(d,[[.13,.355,.32],[.23,.335,.305],[.35,.245,.23,0,-.07],[.42,.11,.11,0,-.18],[.44,.018,.02,0,-.30]],18);
    f.loft(c,[[-.245,.225,.195,0,.06],[-.078,.298,.272,0,.038]],18);
    f.gem(amber,0,.205,.32,.046,.088,.02);
  }
  smoothMount(f,r.head,mat,'Rosto',0.44,0.011);
}

function rat(){
  const root=new T.Group(), unit=joint(root,'Corpo'), paintRat=animePaint();
  const r=root.userData.r={unit,legs:[],knees:[],amp:1.25,role:'rat'};
  const fur=0x765368, ear=0xf5958a;
  smoothMount(new Form().oval(fur,0,.265,-.062,.243,.236,.388,0,18)
    .oval(0xcfa98e,0,.173,.068,.195,.145,.272,0,16)
    .oval(0x462f4b,0,.417,-.064,.118,.114,.257,0,14),unit,paintRat,'Pelagem',0.42,0.011);
  r.head=joint(unit,'Focinho',0,.309,.217);
  const h=new Form().oval(fur,0,0,0,.219,.199,.224,0,18)
    .rod(0xe0b79c,[0,-.035,.075],[0,-.071,.324],.157,.042,14)
    .oval(0xed747c,0,-.055,.321,.057,.039,.042,0,12);
  for(const s of sides){
    h.oval(fur,.164*s,.151,-.06,.123,.151,.056,-s*.39,14)
      .oval(ear,.168*s,.157,-.018,.094,.109,.034,-s*.39,12)
      .oval(ink,.132*s,.022,.166,.056,.062,.059,0,12)
      .oval(0xf23d4e,.136*s,.019,.205,.036,.04,.026,0,10)
      .oval(cream,.138*s,.041,.223,.014,.014,.01,0,8)
      .box(cream,s*.021,-.127,.277,.036,.065,.025);
    for(const i of [-1,0,1])h.rod(cream,[s*.067,-.071,.221],[s*.34,-.068+.06*i,.221+.034*i],.006,.001,6);
    for(const front of sides){
      const paw=joint(unit,'Pata',.149*s,.154,.211*front-.045);
      paw.userData.p=front*s>0?pi:0;r.legs.push(paw);
      smoothMount(new Form().oval(fur,0,.012,0,.081,.109,.091,0,12)
        .oval(ear,0,-.107,.028,.067,.044,.112,0,12),paw,paintRat,'Pata',0.42,0.008);
    }
  }
  smoothMount(h,r.head,paintRat,'Focinho',0.42,0.010);
  r.tail=joint(unit,'Cauda',0,.243,-.346);
  const tail=new Form();
  let start=[0,0,0];
  for(let i=1;i<=9;i++){
    const end=[.178*Math.sin(i*.59),-.178*Math.sin(i*.355),-i*.087];
    tail.rod(i%2?ear:0xc4697c,start,end,.047-.004*i,.043-.004*i,10);start=end;
  }
  smoothMount(tail,r.tail,paintRat,'Cauda',0.42,0.007);
  shadow(root,.31,.49);root.name='Rato';r.height=.67;
  return root;
}

export function buildImprovedRig({role='knight',skin=0xf0b887,hair=0x733611,armor=0,face:portrait,scale=1}={}) {
  if(role==='rat')return rat();
  if(!palette[role])role='knight';
  // Use the brand-new sleek 5-head Anime Action-RPG rigs for all 4 playable hero classes!
  if(['knight','ranger','mage','druid'].includes(role)){
    return buildAnimeHero({role,skin,hair,armor,face:portrait,scale});
  }

  // NPCs (Bram, Yoki) & Monsters (Bandit, Skeleton, Troll, Orc)
  const [c,d,gem]=palette[role], root=new T.Group(), unit=joint(root,'Tronco');
  root.name=role;
  const orc=role==='orc', troll=role==='troll', skull=role==='skeleton',
        smith=role==='blacksmith', heavy=orc||smith||troll, wide=troll?1.48:heavy?1.24:.98;
  const hipY=troll?.592:.66, waistY=troll?.70:.76, dy=-waistY;
  const r=root.userData.r={unit,legs:[],knees:[],role,hip:hipY,amp:.84,aim:false,sw:smith?1.6:1.72};
  const material=animePaint();
  const plates=d, equip=orc;
  if(orc)skin=0x76a749;
  if(troll)skin=0x599890;
  if(skull)skin=bone;
  if(role==='sage')skin=0x8fa66c;

  const pelvis=new Form();
  if(skull){
    pelvis.oval(bone,0,.66,0,.21,.102,.135,0,16);
  }else{
    pelvis.loft(d,[[.55,.26*wide,.205],[.64,.24*wide,.188],[.77,.215*wide,.172]],20);
    if(role==='sage'){
      pelvis.loft(c,[[.26,.318,.258,0,-.026],[.57,.258,.196],[.76,.202,.17]],22);
      pelvis.loft(gold,[[.27,.324,.26,0,-.027],[.31,.316,.256,0,-.022]],22);
    }
    pelvis.loft(boot,[[.70,.236*wide,.192],[.78,.226*wide,.184]],20)
      .box(gold,0,.74,.208,.134,.102,.038).box(ink,0,.74,.23,.078,.056,.016);
  }
  smoothMount(pelvis,unit,material,'Cintura',0.42,0.012);

  r.chest=joint(unit,'Peito',0,waistY,0);
  const body=new Form();
  if(skull){
    body.cyl(bone,0,.97+dy,0,.056,.042,.56,14);
    for(let i=0;i<4;i++)body.ring(bone,0,.85+i*.084+dy,0,.168+i*.023,.024,pi/2,0,18);
    body.gem(gem,0,1.03+dy,.223,.05,.096,.04);
  }else{
    body.loft(troll?skin:c,[
      [.75+dy,.192*wide,.152],[.89+dy,.208*wide,.166],
      [1.09+dy,.282*wide,.194],[1.20+dy,.226*wide,.154],[1.25+dy,.112,.108]
    ],22);
    if(smith){
      body.box(boot,0,.95+dy,.194,.42,.46,.06);
      for(const s of sides)body.box(0xb4582c,s*.17,1.14+dy,.156,.074,.235,.052,0,0,s*-.27);
      body.box(0xa95231,0,.81+dy,.235,.25,.15,.05).box(amber,0,.87+dy,.256,.275,.04,.044);
    }else if(!troll){
      body.rod(boot,[-.218*wide,1.17+dy,.116],[.18*wide,.79+dy,.156],.05,.048,10)
        .gem(gold,0,1.03+dy,.21,.092,.12,.042)
        .gem(gem,0,1.035+dy,.248,.042,.07,.018);
    }else{
      body.oval(0x9cbd8b,0,.94+dy,.12,.29,.24,.128,0,18);
      for(let i=-2;i<=2;i++)body.rod(bone,[i*.09,1.16+dy,.196],[i*.085,1.04+.017*i*i+dy,.252],.038,.004,8);
    }
  }
  smoothMount(body,r.chest,material,'Traje',0.42,0.012);

  r.head=joint(r.chest,'Cabeça',0,(troll?1.32:1.50)+dy,troll?.21:heavy?.045:0);
  if(smith||role==='bandit'){
    npcOrBanditHead(r,role,skin,hair,c,d,gem,material);
  }else{
    const head=new Form();
    monsterFace(head,role,skin,c,d,gem);
    smoothMount(head,r.head,material,'Rosto',0.42,0.012);
  }

  const thighLen=hipY*.48, shinLen=hipY-thighLen;
  for(const s of sides){
    const leg=joint(unit,s<0?'Perna D':'Perna E',s*.118*wide,hipY,0);
    r.legs.push(leg);
    const upperLeg=new Form();
    if(skull)upperLeg.cyl(bone,0,-thighLen*.5,0,.04,.035,thighLen,12).oval(bone,0,-thighLen,.015,.058,.058,.058,0,12);
    else upperLeg.loft(troll?skin:d,[[-thighLen,.082*wide,.086],[-thighLen*.45,.098*wide,.10],[.02,.106*wide,.108]],16);
    smoothMount(upperLeg,leg,material,'Coxa',0.42,0.011);

    const knee=joint(leg,s<0?'Joelho D':'Joelho E',0,-thighLen,0);
    r.knees.push(knee);
    const lowerLeg=new Form();
    if(skull){
      lowerLeg.cyl(bone,0,-shinLen*.48,0,.034,.03,shinLen*.92,12).oval(bone,0,-shinLen+.045,.044,.082,.062,.14,0,14);
    }else{
      lowerLeg.loft(troll?skin:boot,[
        [-shinLen,.096*wide,.154,0,.048],[-shinLen+.06,.108*wide,.165,0,.052],[-shinLen*.52,.088*wide,.098],[0,.095*wide,.102]
      ],18).cyl(troll?d:amber,0,-.02,0,.104*wide,.10*wide,.058,16);
      if(troll||orc)for(const i of [-1,0,1])lowerLeg.rock(cream,i*.056,-shinLen+.045,.19,.03,.044,.076);
    }
    smoothMount(lowerLeg,knee,material,'Bota',0.42,0.011);
  }

  const right=new Form(), left=new Form();
  accessories(role,right,left);
  const reach=troll?.78:heavy?.56:.50, upperArm=reach*.49, foreArm=reach-upperArm;
  for(const s of sides){
    const arm=joint(r.chest,s<0?'Braço D':'Braço E',s*.305*wide,1.12+dy,0);
    arm.rotation.z=s*.134; arm.rotation.x=-.22;
    if(s<0)r.armR=arm;else r.armL=arm;

    const uForm=new Form();
    if(skull)uForm.cyl(bone,0,-upperArm*.5,0,.036,.028,upperArm,12).oval(bone,0,-upperArm,0,.048,.048,.048,0,10);
    else uForm.loft(heavy?skin:c,[[-upperArm,.074*wide,.078],[-upperArm*.45,.092*wide,.096],[.03,.105*wide,.108]],16);
    if(troll){
      uForm.rock(0x435068,0,.042,0,.23,.219,.237,.32,1);
      for(let i=0;i<3;i++)uForm.rock(0x8ac94b,s*.106*i,.202-.021*i,.022,.095,.141,.122,-s*.31*i);
    }else{
      uForm.loft(equip?plates:skull?steel:d,[[-.11,.148*wide,.158],[-.04,.162*wide,.168],[.072,.128*wide,.14],[.12,.062,.062]],16);
      uForm.cyl(equip?gold:amber,0,-.098,0,.166*wide,.162*wide,.04,16);
      if(orc)uForm.rod(bone,[s*.053,.034,0],[s*.251,.284,0],.09,.005,10);
    }
    smoothMount(uForm,arm,material,'Ombro',0.42,0.011);

    const elbow=joint(arm,s<0?'Cotovelo D':'Cotovelo E',0,-upperArm,0);
    if(s<0)r.elbowR=elbow;else r.elbowL=elbow;

    const fForm=new Form();
    if(skull)fForm.cyl(bone,0,-foreArm*.48,0,.03,.024,foreArm,12);
    else fForm.loft(troll?skin:boot,[[-foreArm,.068*wide,.072],[-foreArm*.45,.082*wide,.086],[.01,.078*wide,.082]],16)
      .cyl(troll?d:gold,0,-foreArm*.74,0,.086*wide,.084*wide,.042,16);
    fForm.oval(skull?bone:heavy?skin:boot,0,-foreArm,0,.086*wide,.105*wide,.104*wide,0,14);
    smoothMount(fForm,elbow,material,'Antebraço',0.42,0.010);

    const item=s<0?right:left;
    if(item.xyz.length){
      const grip=joint(elbow,s<0?'Insígnia D':'Insígnia E',s*.04,-foreArm,.055);
      if(role==='sage'){grip.rotation.x=.34;grip.rotation.z=.15}
      if(s>0)grip.rotation.y=.406;
      else if(role!=='sage')grip.rotation.y=-.327;
      if(s<0)r.weapon=grip;
      smoothMount(item,grip,material,'Arma',0.58,0.011);
    }
  }

  if(role==='sage')r.sit=true;
  shadow(root,.39*wide,.313*wide);
  root.scale.setScalar(scale);
  r.height=(troll?1.72:2.02)*scale;
  return root;
}

export function disposeActor(root){
  const materials=new Set();
  root.traverse(m=>{
    if(!m.isMesh||m.name==='Sombra')return;
    m.geometry.dispose();
    if(!m.userData?.sharedMat)materials.add(m.material);
  });
  for(const m of materials)m.dispose();
}
