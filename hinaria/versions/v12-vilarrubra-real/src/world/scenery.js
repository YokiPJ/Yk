import * as T from 'three';
import {Form,pi,sides,tint} from '../assets/sculpt.js';
import {realms,gates} from './realms.js';
const {sin,cos}=Math;
const gilt=0xe1ad55,brass=0x915135,dusk=0x302941,ivory=0xffe5b6;
// Indexed by id - 7 for all 8 Mega-Islands (7..14):
// 7:Nácar, 8:Âmbar, 9:Geada, 10:Ilyr, 11:Caldeira, 12:Ardu, 13:Recife Ecos, 14:Fortaleza Cinzas
const cliffs=[0x797781,0x754441,0x465b80,0xad643f,0x372b45, 0x3b4d6e,0x4f3673,0x33242b];
const leaves=[0x42b383,0xff6429,0xc7efff,0x469887,0xff572c, 0x58b8ff,0xc87eff,0xff7b36];
const roadRGB=['212,174,128','213,144,96','182,182,199','247,187,97','105,78,95','128,162,208','168,128,214','132,88,78'];

function tree(f,id){
 const palm=id===7||id===10, fol=leaves[id-7]||0x42b383;
 if(palm){
  f.rod(0x80452f,[0,-.18,0],[.24,1.34,0],.17,.108)
   .rod(0xa46236,[.24,1.32,0],[.19,2.28,0],.12,.08);
  for(let i=1;i<9;i++)f.cyl(0xbc8850,.025*i,.23*i,0,.114,.143,.044,7);
  for(let i=0;i<11;i++){
   const a=i*2.4,u=cos(a),v=sin(a),r=i%2?.98:1.31,h=i%2?2.95:2.55;
   const p=[.19,2.24,0],m=[.19+r*.58*u,h,.58*r*v],q=[.19+r*u,h-.57,r*v];
   for(const s of sides){
    const l=[m[0]+s*.24*v,h-.14,m[2]-s*.24*u];
    f.tri(tint(fol,s===1?.68:1.05),p,m,l).tri(fol,l,m,q);
    f.tri(fol,l,m,p).tri(tint(fol,.8),q,m,l);
   }
  }
  for(const s of sides)f.rock(0xee882f,.18+s*.11,2.14,.085,.115);
 }else if(id===9){
  f.cyl(0x5d4757,0,.62,0,.113,.19,1.48,7);
  for(let j=0;j<4;j++){
   const y=1.15+j*.53,w=.92-.16*j;
   f.cyl(0x195565,0,y,0,.062,w,1.26,8).cyl(fol,0,y+.17,0,.016,w*.995,1.22,8);
  }
 }else if(id===12||id===13){
  // Crystalline Dream-Shard / Echo-Coral Spire Tree!
  const trunk=id===12?0x2e3f61:0x3f2459;
  f.cyl(trunk,0,.78,0,.13,.22,1.65,6);
  for(let j=0;j<6;j++){
   const a=j*1.05, r=.42+(j%2)*.26, h=1.25+j*.28;
   f.rod(trunk,[0,.8,0],[r*cos(a),h,r*sin(a)],.09,.04,5);
   f.gem(j%2?fol:0xe0f4ff,r*cos(a),h+.22,r*sin(a),.13,.34,.13,j*.3);
  }
  f.gem(fol,0,2.25,0,.22,.56,.22);
 }else{
  const ash=id===11||id===14, c=ash?0x392339:0x56343a;
  f.rod(c,[0,-.21,0],[-.13,1.18,0],.24,.135).rod(c,[-.13,1.1,0],[.14,2.58,0],.16,.043);
  for(let j=0;j<7;j++){
   const a=j*2.4,r=.93-j*.096,x=r*cos(a),z=r*sin(a),y=1.52+j*.181;
   f.rod(c,[-.081,y-.76,0],[x,y,z],.103,.047).rod(c,[x,y,z],[x*.9,y+.36,z],.06,.015);
   if(ash)f.gem(fol,x*.9,y+.39,z,.054,.161,.05);
   else f.rock(tint(fol,.53+j*.111),x,y+.26,z,.813,.54,.78,j*.1)
    .rock(j>4?0xffba39:0xff8739,x*1.14,y+.481,z*1.14,.584,.298,.64);
  }
 }
}

function needle(f,x,z,h,c){
 f.cyl(dusk,x,.17,z,.389,.53,.51,6).cyl(gilt,x,.454,z,.365,.413,.082,6);
 f.cyl(tint(c,.32),x,h*.48,z,.148,.302,h*.82,6)
  .cyl(gilt,x,h*.877,z,.269,.197,.122,6).gem(c,x,h*1.07,z,.232,.404,.232);
}

export function addScenery(table){
 for(const {id,color} of realms){
  const c=Number(color.replace('#','0x')), b=cliffs[id-7]||0x465b80;
  let f=new Form();
  for(let j=0;j<3;j++){
   const x=j===0?0:j===1?.47:-.4,y=[1.64,.92,.66][j],r=j===0?.85:.49,z=j*.18;
   f.loft(b,[[-.55,r,r,x,z],[y*.53,r*.83,r*.85,x-.06,z,tint(b,1.23)],[y*.83,r*.59,r*.66,x-.1,z,id===9?0xd7f2ff:tint(b,1.61)],[y,r*.35,r*.36,x-.14,z]],6);
   if(id===11||id===12||id===13||id===14)f.gem(c,x,y*.54,z+r*.73,.072,y*.34,.11,.21);
  }
  table['spire'+id]=f.geometry();
  f=new Form();tree(f,id);table['grove'+id]=f.geometry();
  f=new Form();
  for(let i=-2;i<=2;i++){
   const a=i*2.4;
   if([9,11,12,13,14].includes(id))f.gem(i%2?c:tint(c,.52),i*.112,.115,sin(a)*.17,.085,.18+.08*cos(a),.087,-i*.24);
   else f.rock(i%2?leaves[id-7]:id===8?0xfab63e:0xd9c98d,i*.098,.07,.12*sin(a),.093,.116+.081*cos(a),.061,-i*.46);
  }
  table['tuft'+id]=f.geometry();f=new Form();needle(f,0,0,1.56,c);table['obelisk'+id]=f.geometry();
 }
 const f=new Form();
 // Sturdy weathered timber ocean bridge deck with cross-beams and submerged pilings.
 for(const s of sides)f.box(0x5a3a28,.38*s,-.16,0,.11,.12,1.08);
 for(let i=-2;i<=2;i++){
  f.box(i%2?0x8d6347:0xa0704f,0,-.065,.205*i,1.08,.115,.186);
  for(const s of sides)f.cyl(brass,.42*s,.004,.205*i,.018,.024,.022,5);
 }
 for(const sx of sides)for(const sz of sides){
  f.cyl(0x4b2f21,.44*sx,-.34,.42*sz,.068,.082,.64,6);
 }
 table.crossing=f.geometry();
}

function monument(r){
 const f=new Form(), c=new T.Color(r.color).getHex(), base=cliffs[r.id-7]||0x465b80;
 for(let i=0;i<3;i++)f.box(tint(base,1.16+i*.22),0,i*.137-.077,0,5.22-i*.41,.23,3.38-i*.21);
 if(r.id===7){
  f.cyl(ivory,0,2,0,.68,1,3.6,12);
  for(let i=0;i<3;i++){
   const w=1-i*.105;
   f.cyl(0xb53938,0,.76+i*1.13,0,w-.052,w,.53,12);
   if(i>0)f.box(0x335869,0,1.24+i*1.12,w-.059,.238,.36,.096);
  }
  f.cyl(dusk,0,3.82,0,1.07,.72,.32,12).cyl(gilt,0,4,0,1.08,1.08,.091,12)
   .cyl(0xffdf73,0,4.48,0,.57,.57,.926,10).cyl(0x237c7c,0,5.38,0,.066,.94,1,12)
   .rock(gilt,0,5.93,0,.154).ring(brass,0,4.36,0,1,.036,pi/2);
  for(let j=0;j<12;j++)f.cyl(dusk,sin(j*pi/6),4.18,cos(j*pi/6),.02,.024,.38,5);
  for(const s of sides){
   f.box(0xb77a4c,s*1.68,.68,.51,.93,.93,1.34).box(0x185568,s*1.68,.731,1.202,.46,.76,.061);
   for(const k of sides)f.box(0x29767e,s*1.68+k*.321,1.33,.51,.86,.13,1.58,0,0,-k*.53);
   f.cyl(gilt,s*.53,4.48,.23,.05,.06,1,7);
  }
 }else if(r.id===8){
  const canopy=new Form();tree(canopy,8);
  f.add(canopy.geometry(),0x693138,0,.25,-.13,1.65,1.7,1.48);
  for(let j=0;j<16;j++){
   const a=j*2.4,x=2.13*cos(a),z=1.18*sin(a);
   f.rod(0x593338,[0,.82,0],[x,.262,z],.245,.076);
   f.rock(j%3===1?0xff5c1e:j%3===2?0xffa128:0xe93425,x,3.86+.56*cos(j*3.7),z,1.39,.77,1.22,a*.19,1);
   if(j%3===0)f.rod(gilt,[x,4,z],[x,1.91,z],.017).gem(0xffd780,x,1.85,z,.143,.298,.143);
  }
  f.rock(0xffab44,0,4.91,0,1.98,.89,1.88,0,1);
  for(const s of sides)f.box(0xc63727,s*1.5,1.44,1.32,.246,2.5,.246).box(gilt,s*1.5,.48,1.32,.374,.55,.374);
  for(const y of [2.22,2.67])f.box(0xea4730,0,y,1.32,4.1,.18,.21);
  f.box(dusk,0,2.84,1.32,4.47,.195,.376).gem(gilt,0,2.464,1.51,.29,.365,.11);
 }else if(r.id===9){
  for(const s of [0,-1,1,-2,2]){
   const x=s*1.026,h=4.32-.77*Math.abs(s),w=s===0?.91:.549,z=s===0?-.44:.312;
   f.cyl(0x7083a7,x,h*.5,z,w*.83,w,h,8)
    .cyl(0xcbe7ff,x,h-.15,z,w*1.1,w*.867,.33,8).cyl(0x195282,x,h+.84,z,.036,w*1.2,1.72,8)
    .cyl(0xc8f5ff,x,h+1.427,z,.014,w*.534,.824,8).gem(c,x,h+1.96,z,.097,.234,.092);
   for(let j=0;j<3;j++)f.gem(0x91faff,x,h-.67-j*.77,z+w*.843,w*.194,.36,.142);
  }
  f.box(dusk,0,1.14,.944,1.24,1.77,.45).gem(c,0,1.42,1.178,.392,.641,.083);
 }else if(r.id===10){
  for(let i=0;i<9;i++)f.box(i%2?0xd49551:0xeab466,0,.44+i*.296,-.25,4.37-i*.41,.305,2.36-i*.194);
  for(const s of sides){
   const x=s*1.69;
   f.cyl(0xf3b45e,x,1.782,1.12,.176,.43,3.15,4,0,pi/4)
    .cyl(gilt,x,3.64,1.12,.008,.245,.65,4,0,pi/4);
   for(let j=0;j<5;j++)f.gem(0x22727e,x,2.71-j*.41,1.28+.024*j,.071,.114,.043);
  }
  f.box(0x273344,0,1.08,.94,1.12,1.64,.29).box(gilt,0,1.97,1.02,1.77,.251,.52);
  f.ring(gilt,0,3.77,0,.998,.105).rock(c,0,3.77,0,.634,.634,.634,0,1);
  for(let j=0;j<16;j++){const a=j*pi/8;f.gem(gilt,-sin(a)*1.14,3.77+cos(a)*1.14,0,.113,.32,.122,a)}
 }else if(r.id===12){
  // ILHA DE ARDU: Shattered Dream-Shard Obelisk & Runic Archway!
  for(const s of sides){
   f.cyl(0x3a4d70,s*1.65,1.8,0,.42,.58,3.6,6).cyl(gilt,s*1.65,3.55,0,.48,.48,.16,6);
   f.gem(0x58b8ff,s*1.65,4.15,0,.28,.62,.28);
  }
  f.box(0x2b3a59,0,3.65,0,3.7,.42,.72).gem(0x9be4ff,0,3.65,.38,.55,.28,.16);
  f.gem(0x58b8ff,0,1.95,0,.68,1.45,.42).ring(gilt,0,2.05,0,1.25,.08,0,0,20);
 }else if(r.id===13){
  // RECIFE DOS ECOS: Giant Dimensional Crystal Mirror Portal!
  f.ring(gilt,0,2.55,0,1.78,.16).ring(0xc47bff,0,2.55,0,1.52,.10);
  f.cyl(0x281845,0,2.55,-.06,1.46,1.46,.14,20,pi/2);
  f.gem(0xe8c4ff,0,2.55,.12,.68,1.12,.14);
  for(const s of sides){
   f.rod(0x4b2f75,[s*2.1,.15,0],[s*1.75,3.8,0],.34,.12,6);
   f.gem(0xc47bff,s*1.75,4.2,0,.22,.48,.22);
  }
 }else if(r.id===14){
  // FORTALEZA DE CINZAS: Obsidian Demon-Forge Gate & Flaming Anvil Tower!
  for(const s of sides){
   f.box(0x281b24,s*1.68,2.0,0,1.05,4.0,1.15);
   f.gem(0xff6b2b,s*1.68,2.2,.62,.24,.95,.14);
   f.gem(0xffc84a,s*1.68,4.35,0,.32,.62,.32);
  }
  f.box(0x3a242c,0,3.85,0,4.5,.62,1.25).box(0xff6a24,0,3.85,.66,2.8,.22,.12);
  // Giant Forge Anvil in center
  f.box(0x1f1821,0,.75,.3,1.5,.65,.85).box(0x4a3846,0,1.22,.3,2.1,.38,.92).gem(0xff9b38,0,1.62,.3,.42,.38,.42);
 }else{
  for(const s of sides){
   for(let j=0;j<3;j++){
    const x=s*(2.2-j*.52),h=2.64+j*.891;
    f.rod(0x33233d,[x,.1,0],[s*2.45,h,0],.551,.028,5);
    f.rod(0xf45026,[x,.31,.57],[s*2.42,h-.43,.1],.048,.017);
   }
   needle(f,s*1.58,1.18,1.95,c);
  }
  f.ring(0x8c3129,0,3.18,0,1.58,.232).ring(0xff7e38,0,3.18,.071,1.344,.075)
   .rock(0x191125,0,3.18,0,1.188,1.188,.68,0,2).gem(0xff472a,0,3.18,.68,.84,.341,.245).gem(0xffdd63,0,3.18,.932,.125,.58,.075);
  for(let j=0;j<12;j++){const a=j*pi/6;f.gem(0xe85626,-sin(a)*1.75,3.18+cos(a)*1.75,0,.139,.42,.114,a)}
 }
 // Flanking silhouette pillars for each island portal
 for(const s of sides){
  const x=s*3.5,z=2;
  f.cyl(base,x,.093,z,.762,.846,.37,8).cyl(gilt,x,.293,z,.711,.784,.074,8);
  if(r.id===7){
   f.cyl(brass,x,1.53,z,.047,.128,3.39,7);
   for(const y of [1,2.88])f.box(ivory,x,y,z,1.64,.06,.07);
   for(let j=0;j<5;j++){
    const w=1.58-.064*j;
    f.box(j%2?0xffe4a9:0x1a998f,x,1.2+j*.37,z+.118+.19*sin(pi*j/4),w,.381,.09);
   }
   f.rock(gilt,x,3.31,z,.131);
   for(const m of sides)f.rod(0xd5a65e,[x,3.13,z],[x+m*.82,.93,z],.02);
   f.box(0x604032,x,.59,z,.93,.53,.78);
  }else if(r.id===8){
   f.cyl(0xba3623,x,1.39,z,.141,.216,2.11,6).cyl(dusk,x,2.468,z,.33,.632,.163,6);
   f.cyl(0xffbd46,x,1.743,z,.381,.357,1.19,6);
   for(let j=0;j<6;j++)f.cyl(0x88372a,x,1.2+.204*j,z,.395,.395,.029,6);
   f.cyl(0x54243b,x,2.77,z,.061,.61,.492,6).gem(gilt,x,3.08,z,.113,.229,.113);
  }else if(r.id===9){
   for(const k of [-1,0,1]){
    const h=k?1.48:2.784;
    f.rod(k?0x4ca4d6:0x7fe9ff,[x,.25,z],[x+k*.62,h,z+.14],.396,.19,5)
     .rod(0xe5fbff,[x+k*.62,h,z+.14],[x+k*.79,h+.6,z+.16],.19,.001,5);
   }
   f.ring(gilt,x,1.58,z,.77,.041,.97,s*.38);
  }else if(r.id===10){
   f.cyl(0xdfab69,x,1.624,z,.318,.488,2.637,12);
   for(const h of [.522,.8,2.47,2.81])f.cyl(h<2?0x256169:gilt,x,h,z,.516,.527,.16,12);
   f.cyl(0xca8542,x,3.155,z,.645,.478,.399,8).rock(c,x,3.531,z,.312);
  }else if(r.id===12||r.id===13){
   needle(f,x,z,2.8,c);
   f.ring(gilt,x,2.1,z,.62,.04,.8,s*.45);
  }else{
   f.cyl(0x35223c,x,1.21,z,.296,.492,2.014,8).cyl(0x9d4032,x,2.262,z,.685,.294,.44,8);
   for(let j=-2;j<=2;j++)f.gem(j%2?0xff5226:0xffab38,x+.181*j,2.651,z,.189,.794-.162*Math.abs(j),.146,-.222*j);
  }
 }
 const model=new T.Group();f.mount(model);return model;
}

export function landmarks(g,building,place){
 for(const r of realms)building(monument(r),r.x,r.z-4);
 g.portals=[];
 for(const {x,z,color} of gates){
  const f=new Form(),c=new T.Color(color).getHex();
  f.ring(gilt,0,.065,0,.904,.053,pi/2).ring(c,0,.068,0,.69,.044,pi/2);
  for(const s of sides){
   f.cyl(dusk,.852*s,.258,0,.083,.171,.574,6).gem(c,.854*s,.733,0,.111,.238,.111);
  }
  f.mount(place(new T.Group(),x,z));
  const jewel=new Form().gem(c,0,0,0,.179,.339,.179).ring(gilt,0,0,0,.28,.028,pi/3);
  const gem=place(new T.Group(),x,z);jewel.mount(gem,new T.MeshBasicMaterial({vertexColors:true}));
  g.portals.push({gem,y:g.getHeightAt(x,z)+1.35});
 }
}

export function paintRoads(ctx,gs,g){
 ctx.save();ctx.scale(gs,gs);ctx.translate(.5,.5);
 let seed=766;const rnd=()=> (seed=seed*16807%2147483647)/2147483647;
 for(let x=0;x<g.W;x++)for(let z=0;z<g.W;z++){
  const t=g.G[x][z],id=g.ZN[x][z];if(id<7)continue;
  if(t===4){
   const ew=(g.G[x-1]?.[z]===4||g.G[x-1]?.[z]===1)+(g.G[x+1]?.[z]===4||g.G[x+1]?.[z]===1);
   const ns=(g.G[x]?.[z-1]===4||g.G[x]?.[z-1]===1)+(g.G[x]?.[z+1]===4||g.G[x]?.[z+1]===1);
   g.OB.push({x,z,t:'crossing',r:ew>ns?pi/2:0,s:ew>0&&ns>0?1.08:1.02});
   continue;
  }
  if(t===3)continue;
  if(t===15){
   ctx.fillStyle='#ef4319';ctx.fillRect(x-.51,z-.51,1.02,1.02);
   for(let i=0;i<9;i++){
    ctx.fillStyle=i%2?'#ffb52f':'#ff791c';ctx.beginPath();ctx.ellipse(x+rnd()-.5,z+rnd()-.5,.22,.037,rnd(),0,2*pi);ctx.fill();
   }
  }else if(t===1){
   const edge=[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>g.G[x+a]?.[z+b]!==1);
   const col=roadRGB[id-7]||roadRGB[0];
   for(let j=0;j<3;j++)for(let i=0;i<2;i++){
    if(edge&&rnd()<.24)continue;
    ctx.fillStyle='rgba('+col+','+(.62+rnd()*.33)+')';
    ctx.beginPath();ctx.roundRect(x-.494+i*.5+(j%2?.154:0),z-.489+j/3,.437+rnd()*.04,.285+rnd()*.02,.068);ctx.fill();
   }
  }else{
   for(let j=0;j<6;j++){
    ctx.fillStyle=j%2?'#fff1cb26':'#32163222';ctx.fillRect(x+rnd()-.5,z+rnd()-.5,.057+rnd()*.12,.038+rnd()*.04);
   }
  }
 }
 function circle(x,z,r,width,c){
  ctx.lineWidth=width;ctx.strokeStyle=c;ctx.beginPath();ctx.arc(x,z,r,0,pi*2);ctx.stroke();
 }
 for(const {x,z,bx,bz,color} of realms){
  for(const s of sides){
   ctx.fillStyle='#19142577';ctx.beginPath();ctx.ellipse(x+s*3.5-.15,z-2.12,1.07,.9,0,0,pi*2);ctx.fill();
  }
  ctx.fillStyle='#23163177';ctx.beginPath();ctx.ellipse(x-.21,z-4,3.23,2.094,0,0,pi*2);ctx.fill();
  for(const [u,v,r] of [[x,z,2.36],[bx,bz,4.65]]){
   ctx.fillStyle='#33293eaa';ctx.beginPath();ctx.arc(u,v,r,0,pi*2);ctx.fill();
   circle(u,v,r,.14,'#e1ad55');circle(u,v,r*.85,.057,color);circle(u,v,r*.34,.067,color);circle(u,v,r*.71,.058,'#caa573');
   ctx.save();ctx.translate(u,v);
   for(let i=0;i<16;i++){
    ctx.rotate(pi/8);ctx.fillStyle=i%2?color:'#efbf72';ctx.beginPath();
    ctx.moveTo(0,r*.95);ctx.lineTo(-.15,.78*r);ctx.lineTo(0,r*(i%2?.658:.39));ctx.lineTo(.15,.78*r);ctx.fill();
   }
   ctx.restore();
  }
 }
 ctx.restore();
}
