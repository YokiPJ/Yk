/** V8 • each prop shares one vertex-coloured geometry across all its placements. */
import {Form,pi,sides} from './sculpt.js';
const dark=0x472734,wood=0x9d5536,oak=0x713c30,light=0xd68849,
      iron=0x393248,steel=0x58617c,gray=0x9993a0,gold=0xffb344,
      cream=0xffecc0,glow=0xffec8f,red=0xd93345,jade=0x19766c;
function foliage(f,x,y,z,size,bloom=false){
  for(let i=0;i<7;i++){
    const t=(i+.31)*pi*2/7,dx=Math.cos(t),dz=Math.sin(t);
    f.rod(i%2?0x71b647:0x388757,[x,y,z],[x+size*dx,y+size*(.6+.17*(i%3)),z+size*dz],size*.22,.001,5);
    if(bloom&&i%2)f.rock(i===1?gold:0xfff7e7,x+dx*size*.66,y+size*1.16,z+dz*size*.66,size*.308);
  }
}
function lantern(f,x,y,z){
  f.cyl(dark,x,y-.209,z,.19,.126,.111,6).cyl(glow,x,y,z,.169,.132,.355,6)
   .cyl(iron,x,y+.239,z,.064,.249,.149,6).rock(gold,x,y+.344,z,.066);
  for(let i=0;i<6;i++){
    const t=i*pi/3;
    f.rod(iron,[x+Math.cos(t)*.142,y-.212,z+Math.sin(t)*.142],[x+Math.cos(t)*.176,y+.198,z+Math.sin(t)*.176],.019,.016,4);
  }
}
function market(f,c){
  f.box(wood,0,.376,0,1.924,.68,.861).box(dark,0,.714,0,2.023,.126,.936);
  for(let i=-5;i<=5;i++)f.box(i%2?light:wood,i*.171,.367,.444,.165,.597,.038);
  for(const s of sides)f.box(oak,.906*s,1.109,-.188,.107,2.219,.124)
    .beam(oak,[s*.914,1.462,-.177],[s*.914,1.975,.564],.073);
  for(let j=0;j<9;j++){
    const col=j%2?cream:c,x=(j-4)*.251;
    f.box(col,x,2.133,.222,.251,.08,1.108,.322)
     .box(col,x,2.113,-.569,.251,.08,.761,-.495)
     .box(col,x,1.89,.743,.25,.203,.061)
     .cyl(col,x,1.792,.743,.124,.124,.063,8,pi/2);
  }
  f.rod(dark,[-1.168,2.289,-.28],[1.168,2.289,-.28],.057);
  for(let i=-1;i<2;i++){
    const x=i*.589;
    f.box(wood,x,.797,.024,.562,.176,.713).box(cream,x,.842,.389,.252,.139,.038);
    for(const s of sides)for(const t of sides)
      f.rock([red,0x8bc844,gold][i+1],x+s*.117,.929,.048+t*.135,.125,.128,.127);
    f.rock([0xfa4761,0x6c9a2a,0xff8431][i+1],x,1.067,.052,.12);
    f.rod(jade,[x,1.162,.053],[x+.07,1.222,.06],.026,.002,4);
  }
  lantern(f,-.893,1.521,-.019);
}
export function buildEnvironment(){
  const out={};
  function model(name,draw){
    const f=new Form();draw(f);out[name]=f.geometry();
  }
  model('pine',f=>{
    f.cyl(oak,0,.668,0,.113,.218,1.354,7);
    for(let i=0;i<4;i++){
      const r=.867-.14*i,y=.768+.499*i;
      f.cyl([0x164e4e,0x206354,0x308360,0x63a84e][i],0,y+.472,0,.007,r,1.167,8,0,.42*i,0);
      for(let j=0;j<4;j++)f.rock([0x28735d,0x4a9355,0x69ae59,0x94c85a][i],r*.52*Math.cos(j*1.571+i),y+.211,r*.52*Math.sin(j*1.571+i),r*.285,.437,r*.283,.11);
    }
  });
  model('oak',f=>{
    f.rod(oak,[0,0,0],[.075,1.624,.011],.257,.112,8);
    for(let i=0;i<5;i++){
      const t=i*2*pi/5,dx=Math.cos(t),dz=Math.sin(t);
      f.rod(oak,[0,.468,0],[dx*.491,.021,dz*.491],.126,.046)
       .rod(wood,[0,.914,0],[.715*dx,1.852,.715*dz],.102,.051)
       .rock(i%2?0x21906a:0x409649,.581*dx,1.879+.132*(i%2),.578*dz,.729,.671,.678,t,1)
       .rock(i%2?0x80b83a:0x67b84a,.52*dx,2.28,.52*dz,.532,.453,.51,t);
      for(let j=0;j<2;j++)f.rock(j?red:0xff7b23,(1.207-.145*j)*dx,1.777+.465*j,(1.207-.145*j)*dz,.088);
    }
    f.rock(0x8dc841,0,2.555,0,.737,.672,.745,.33,1);
  });
  model('dead',f=>{
    f.rod(dark,[0,0,0],[.071,1.271,.024],.243,.124)
      .rod(oak,[.071,1.271,.024],[-.257,2.272,.044],.135,.006);
    for(const s of sides)f.rod(oak,[0,1+s*.238,0],[s*.624,1.52+s*.238,.161],.11,.053)
      .rod(oak,[s*.624,1.52+s*.238,.161],[s*.693,2.049+s*.238,.061],.054,.003);
    for(let i=0;i<3;i++)f.rock(0xb84a33,.185,.398+i*.149,i*.051,.203,.065,.159);
  });
  model('bush',f=>{
    for(let i=-1;i<=1;i++)f.rock(i===0?0x6fa638:0x2e8a52,i*.32,.367-.089*i*i,.12*i,.385,.414,.386,i*.23,1);
    for(let i=0;i<6;i++)f.rock(i%2?red:0xff8242,Math.cos(i)*.411,.534,Math.sin(i)*.324,.057);
  });
  model('tuft',f=>foliage(f,0,0,0,.183));
  model('flower',f=>foliage(f,0,0,0,.235,true));
  model('flowerbed',f=>{
    f.box(oak,0,.072,0,.856,.14,.357);
    for(const s of sides)f.box(light,0,.123,s*.191,.912,.135,.054);
    for(let i=-1;i<=1;i++)foliage(f,.296*i,.117,-.015,.176,true);
  });
  model('crop',f=>{
    f.box(oak,0,.028,0,.984,.052,.792);
    for(const s of sides)for(const k of sides){
      const x=s*.245,z=k*.21;
      f.cyl(0x75a048,x,.282,z,.018,.031,.56,5);
      for(let i=0;i<3;i++)f.rock(i%2?0xf49927:0xffcf43,x+.031*i,.522+i*.097,z,.066,.132,.079,-.39);
      f.rod(0x8ac845,[x,.243,z],[x+s*.163,.413,z+.071],.053,.004,5);
    }
  });
  for(const [key,r] of [['rock',.49],['srock',.206],['cliff',1.019]])model(key,f=>{
    f.rock(steel,0,.48*r,0,r,r*.876,r*.897,.26,1)
     .rock(gray,-.38*r,.706*r,.219*r,r*.743,r*.735,r*.797,-.21)
     .rock(0x706381,.733*r,.351*r,.226*r,r*.52,r*.593,r*.561);
    if(key==='cliff')for(let j=-1;j<=1;j++)f.rock(j?0x457c98:0x4bbfca,j*.27,1.121,.011,.24,.714-.165*j*j,.23,-j*.29);
  });
  model('fence',f=>{
    for(const s of sides){
      f.box(wood,.448*s,.412,0,.135,.834,.139).cyl(light,.448*s,.892,0,.006,.108,.165,4,0,pi/4)
        .box(light,0,.438+s*.155,0,.964,.127,.088).rock(iron,s*.448,.592,.079,.029);
    }
  });
  model('log',f=>{
    f.rod(oak,[-.736,.219,0],[.733,.219,0],.243,.228,9);
    for(const s of sides)f.cyl(light,.739*s,.219,0,.189,.189,.026,9,0,0,pi/2)
      .ring(wood,.754*s,.219,0,.098,.013,0,pi/2,9);
    f.rod(oak,[.266,.228,0],[.112,.594,.096],.113,.067);
  });
  model('barrel',f=>{
    f.loft(wood,[[0,.289],[.297,.359],[.529,.352],[.832,.291]],12);
    for(const s of sides)f.cyl(iron,0,.404+s*.241,0,.35,.35,.079,12);
    f.cyl(light,0,.827,0,.284,.284,.029,12).ring(dark,0,.854,0,.298,.034,pi/2,0,12)
      .cyl(oak,.133,.863,0,.052,.053,.055);
  });
  model('crate',f=>{
    f.box(wood,0,.368,0,.716,.724,.715);
    for(const s of sides){
      f.box(light,0,.368+.314*s,0,.777,.094,.776)
        .beam(light,[-.307,.073,.368*s],[.307,.669,.368*s],.081)
        .beam(light,[-.301,.745,.295*s],[.301,.745,-.295*s],.061);
      for(const k of sides)f.box(light,s*.331,.362,k*.331,.081,.624,.087);
    }
  });
  for(const name of ['lamp','lantern'])model(name,f=>{
    f.cyl(steel,0,.114,0,.166,.231,.229,8)
      .cyl(dark,0,.896,0,.059,.107,1.482,8)
      .cyl(gold,0,1.448,0,.096,.096,.119,8);
    lantern(f,0,1.83,0);
    if(name==='lantern')f.box(red,.148,1.179,0,.171,.415,.033).gem(gold,.141,1.194,.022,.051,.115,.022);
  });
  model('lamph',f=>f.rock(glow,0,1.832,0,.139,.205,.142));
  model('sign',f=>{
    f.box(oak,0,.653,0,.11,1.325,.113);
    for(const s of sides)f.box(wood,.064*s,1.034+.162*s,0,.747,.227,.155)
      .box(cream,.058*s,1.034+.162*s,.091,.46,.038,.041)
      .gem(cream,.267*s,1.034+.162*s,.115,.089,.079,.018);
  });
  model('well',f=>{
    f.cyl(steel,0,.261,0,.656,.742,.522,12).cyl(0x43c5dc,0,.539,0,.537,.537,.055,12);
    for(let i=0;i<12;i++){
      const t=i*pi/6;
      f.box(i%2?gray:0xc3abb0,Math.sin(t)*.647,.563,Math.cos(t)*.647,.327,.168,.224,0,t);
    }
    for(const s of sides)f.box(oak,.616*s,1.106,0,.124,1.433,.146)
      .box(red,s*.412,1.91,0,.982,.111,1.136,0,0,-s*.434)
      .box(wood,s*.833,1.679,0,.092,.152,1.193);
    f.box(light,0,2.127,0,.132,.122,1.219).rod(dark,[-.803,1.391,0],[.812,1.391,0],.066)
      .rod(cream,[0,1.418,0],[0,.821,0],.021)
      .cyl(oak,0,.794,0,.157,.127,.22,8).ring(iron,0,.894,0,.159,.016,pi/2);
  });
  model('stall',f=>market(f,red));
  model('stallTeal',f=>market(f,jade));
  model('wall',f=>{
    for(let i=0;i<4;i++)f.box(i%2?steel:gray,0,.206+i*.389,0,.996,.372,.638);
    f.box(iron,0,1.621,0,1.029,.146,.718).rock(0x7b9948,.086,1.694,0,.415,.135,.382);
  });
  model('pillar',f=>{
    f.box(iron,0,.189,0,.868,.378,.855).cyl(gray,0,1.331,0,.301,.417,1.939,8)
      .cyl(steel,0,2.329,0,.479,.392,.215,8).box(iron,0,2.516,0,.88,.17,.867);
    for(const s of sides)f.gem(0x67ffe5,0,1.366,.364*s,.096,.282,.043);
  });
  model('altar',f=>{
    f.cyl(iron,0,.117,0,.741,.843,.244,8).cyl(steel,0,.466,0,.433,.565,.461,8)
     .cyl(gray,0,.744,0,.705,.714,.184,8).ring(0x63d7d5,0,.853,0,.496,.029,pi/2)
     .gem(0x55cee9,0,1.288,0,.234,.419,.229);
    for(const s of sides)f.rod(gold,[s*.292,.834,0],[s*.376,1.321,0],.076,.002);
  });
  model('tent',f=>{
    for(const s of sides)f.box(cream,s*.536,.768,0,.112,1.928,2.336,0,0,s*.608)
      .beam(oak,[s*1.124,0,1.146],[-s*.119,1.721,1.146],.078);
    f.rod(wood,[0,1.552,-1.224],[0,1.552,1.224],.063);
    f.tri(wood,[-1.044,0,-1.108],[0,1.57,-1.108],[1.044,0,-1.108]);
    f.tri(cream,[-1.067,0,1.112],[-.459,0,1.112],[0,1.55,1.112]);
    f.tri(cream,[.459,0,1.112],[1.067,0,1.112],[0,1.55,1.112]);
  });
  model('torch',f=>f.cyl(wood,0,.625,0,.069,.095,1.244).cyl(iron,0,1.22,0,.172,.096,.235));
  model('fire',f=>{
    for(let i=0;i<9;i++)f.rock(steel,.47*Math.cos(i*.698),.105,.47*Math.sin(i*.698),.192,.146,.188);
    for(const s of sides)f.box(oak,0,.126,0,.876,.166,.191,0,s*.62);
  });
  for(const [name,y,r] of [['torchf',1.367,.138],['firef',.219,.352]])model(name,f=>{
    for(let i=-1;i<=1;i++)f.rock(gold,i*r*.563,y+r*.697,0,r*.685,(1.52-i*i*.504)*r,r*.685,-i*.235);
  });
  return out;
}
