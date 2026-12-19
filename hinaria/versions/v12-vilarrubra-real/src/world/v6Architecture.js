/** Vilarrubra • buildings use the footprints in world.js. One colour mesh per structure. */
import * as T from 'three';
import {Form, pi, tint, sides, joint, staticPaint} from '../assets/sculpt.js';
const timber=0x603440, trim=0x9c5438, beam=0x422635, cream=0xffe8b4, amber=0xffac3d,
      glow=0xffdf7a, slate=0x545673, stone=0x938497, iron=0x30324c, red=0xc83943, jade=0x288078;
const styles={
 'western cottages':['Casa das Rosas',0xd24a39,0xffd58c],
 'western farm':['Moinho do Oeste',0x259a8d,0xf4dca2],
 'artisan quarter':['Casa dos Tecelões',0x974482,0xffdbb2],
 'eastern workshop':['Oficina da Roda',0x33758f,0xd9bc95],
 'south tavern':['Taverna do Sol',0xac3034,0xffda9b],
 'chapel':['Capela da Estrela',0x4568a2,0xffe5bd],
 'smith quarter':['Fundição',0x575271,0xc08b72],
 'wild':['Cabana da Floresta',0x387267,0xb6855d]
};
function assemble(name,f,x=0,y=0,z=0){
  const root=new T.Group();root.name=name;root.position.set(x,y,z);
  f.mount(root,staticPaint,name);return root;
}
function arch(f,x,y,z,r,c,depth=.16){
  for(let i=0;i<11;i++){
    const theta=(i+.5)*pi/11;
    f.box(i%2?c:tint(c,.89),x+Math.cos(theta)*r,y+Math.sin(theta)*r,z,.155,.285*r,depth,0,0,theta);
  }
}
function windowBay(f,x,y,z,color,flowers=false){
  f.box(beam,x,y,z,.599,.817,.112).box(glow,x,y,z+.061,.474,.692,.062)
    .box(amber,x,y+.272,z+.107,.469,.114,.019)
    .box(timber,x,y,z+.137,.047,.712,.067).box(timber,x,y+.066,z+.137,.492,.05,.068)
    .box(trim,x,y-.436,z+.067,.745,.094,.236).box(timber,x,y+.419,z+.053,.698,.116,.195);
  for(const s of sides)f.box(color,x+s*.381,y,z+.052,.141,.714,.098);
  if(flowers){
    f.box(trim,x,y-.411,z+.157,.76,.18,.224);
    for(let i=-2;i<=2;i++){
      f.rock(0x479547,x+.143*i,y-.266,z+.184,.146,.118,.142);
      f.rock(i%2?0xf94473:0xffbc38,x+i*.138,y-.177,z+.25,.069,.078,.069);
    }
  }
}
function roundel(f,x,y,z,r,iris=glow){
  f.cyl(beam,x,y,z,r,r,.1,12,pi/2).cyl(iris,x,y,z+.06,r*.79,r*.79,.07,12,pi/2)
    .ring(amber,x,y,z+.102,r*.81,.034,0,0,12)
    .box(timber,x,y,z+.12,r*1.6,.048,.045).box(timber,x,y,z+.12,.048,r*1.6,.045);
}
function roof(f,x,y,z,width,depth,h,c,rows=6){
  const w=width/2, len=depth/2, slope=Math.atan2(h,w), run=Math.hypot(w,h);
  const cols=Math.max(5,Math.floor(depth/.39));
  for(const s of sides){
    f.box(beam,x+s*w/2,y+h/2,z,run+.085,.151,depth,0,0,-s*slope);
    for(let i=0;i<rows;i++){
      const t=(i+.5)/rows;
      for(let j=0;j<cols;j++){
        const color=tint(c,.76+.085*((i*7+j*3+i*j)%6));
        const lift=.102+.027*(1-t);
        f.box(color,x+s*(t*w+Math.sin(slope)*lift),y+h*(1-t)+Math.cos(slope)*lift,
          z+(j-(cols-1)/2)*depth/cols,run/rows+.041,.082,depth/cols-.009,0,0,-s*(slope+.055));
      }
    }
    f.box(timber,x+s*w,y-.043,z,.157,.225,depth+.13);
    for(const k of sides){
      f.beam(trim,[x,y+h+.082,z+k*len],[x+s*(w+.11),y-.015,z+k*len],.147,.163)
       .beam(cream,[x,y+h+.087,z+k*(len+.087)],[x+s*(w+.103),y-.017,z+k*(len+.087)],.035,.032);
    }
  }
  f.rod(tint(c,1.28),[x,y+h+.108,z-len-.15],[x,y+h+.108,z+len+.15],.136,.136,8);
  for(const s of sides)f.rock(amber,x,y+h+.144,z+s*(len+.12),.111,.149,.111);
}
function spire(f,x,y,z,r,c,h){
  f.cyl(beam,x,y,z,r,r*.91,.14,8).cyl(c,x,y+h*.44,z,.082,r*1.09,h*.86,8);
  for(let i=1;i<4;i++)f.cyl(tint(c,1.26),x,y+h*.21*i,z,r*(1-.22*i),r*(1.21-.22*i),.13,8);
  f.rod(amber,[x,y+h*.78,z],[x,y+h+.34,z],.042);
  f.rock(glow,x,y+h+.221,z,.114,.174,.114);
}
function awning(f,x,y,z,w,c,count=9){
  for(let i=0;i<count;i++){
    const color=i%2?cream:c, a=x+w*((i+.5)/count-.5);
    f.box(color,a,y,z,w/count+.001,.083,.697,.35)
      .box(color,a,y-.181,z+.312,w/count,.185,.07)
      .cyl(color,a,y-.255,z+.312,w/count*.496,w/count*.496,.073,10,pi/2);
  }
}
function wheel(f,x,y,z,r){
  f.ring(timber,x,y,z,r,.096,0,0,14).ring(amber,x,y,z+.076,r,.022,0,0,14);
  f.cyl(iron,x,y,z,.148,.148,.32,10,pi/2);
  for(let i=0;i<10;i++){
    const t=i*pi/5;
    f.rod(trim,[x,y,z],[x+Math.cos(t)*r,y+Math.sin(t)*r,z],.042);
    f.box(trim,x+Math.cos(t)*r,y+Math.sin(t)*r,z,.126,.156,.31,0,0,t);
  }
}
function chimney(f,x,y,z){
  f.box(slate,x,y,z,.411,1.218,.456);
  for(let i=0;i<5;i++) f.box(i%2?stone:0x986958,x,y+.504-i*.216,z,.447,.198,.484);
  f.box(beam,x,y+.684,z,.544,.15,.553).box(iron,x,y+.769,z,.353,.039,.379);
}
export function buildVillageHouseV6(h,height=0) {
  const {w,d}=h, district=h.district||'wild', [name,original,wall]=styles[district];
  const c=(h.church||district==='western farm'||district==='smith quarter')?original:
    [original,original,0x32678d,0xb93b43,0x278579][h.variant]||original;
  const tav=district==='south tavern',mill=district==='western farm',smith=district==='smith quarter';
  const artisan=district==='artisan quarter',shop=district==='eastern workshop';
  const rotor=new Form(), f=new Form(), H=tav?3.32:h.church?2.69:mill?2.52:2.238, Z=d*.5;
  const rise=h.church?1.721:smith?.917:shop?1.05:1.287;
  f.box(slate,0,.166,0,w+.072,.35,d+.091)
   .box(wall,0,H*.5+.116,0,w-.056,H-.227,d-.045)
   .box(timber,0,.45,0,w+.119,.134,d+.116)
   .box(beam,0,H-.06,0,w+.17,.184,d+.148);
  for(const s of sides){
    for(let i=0;i<7;i++)f.box(i%2?stone:0xb0a093,(i-3)*w/7,.211,s*Z,w/7-.018,.326,.134);
    for(const k of sides){
      f.box(timber,s*w/2,H*.5,k*Z,.163,H,.168);
      f.beam(timber,[s*w/2,H-.661,k*Z],[s*(w/2-.55),H-.062,k*Z],.106,.13);
      f.box(trim,s*(w/2+.054),H*.52,k*.694,.131,H*.9,.127);
      f.beam(timber,[s*(w/2+.012),.448,k*.721],[s*(w/2+.012),H-.107,k*(Z-.023)],.11,.113);
    }
    f.box(timber,s*w/2,1.475,0,.136,.106,d);
    f.box(beam,s*(w/2+.021),1.147,0,.128,.853,.799)
      .box(glow,s*(w/2+.032),1.147,0,.137,.681,.631)
      .box(timber,s*(w/2+.056),1.147,0,.15,.076,.642)
      .box(timber,s*(w/2+.053),1.147,0,.156,.711,.071);
    f.box(trim,s*(w/2+.061),.72,0,.248,.116,.946);
    // Close the front and back gables and frame both façades.
    const p=[-w/2,H-.103,s*Z],q=[w/2,H-.103,s*Z],peak=[0,H+rise+.036,s*Z];
    f.tri(wall,s>0?p:q,s>0?q:p,peak);
    f.box(timber,0,H+rise*.467,s*Z,.117,rise,.152);
    for(const k of sides) {
      f.beam(timber,[k*(w/2-.06),H-.03,s*Z],[0,H+rise-.061,s*Z],.133,.14);
      f.box(timber,k*.57,H+rise*.24,s*Z,.095,rise*.56,.135);
      if(s<0){
        const x=k*w*.278;
        f.box(timber,x,1.17,-Z,.73,.839,.134).box(glow,x,1.17,-Z-.075,.545,.641,.058)
         .box(timber,x,1.17,-Z-.103,.058,.691,.071).box(timber,x,1.17,-Z-.113,.61,.071,.059)
         .box(trim,x,.737,-Z-.056,.808,.117,.211);
      }
    }
    windowBay(f,s*(w/2-.52),1.181,Z+.052,c,!shop&&!smith);
    f.box(timber,s*.53,1.03,Z+.015,.088,1.88,.143);
    if(tav)windowBay(f,s*1.171,2.529,Z+.061,c,true);
  }
  roof(f,0,H,0,w+.63,d+.715,rise,c);
  // Oak door, dressed stone arch, handle and threshold.
  f.box(beam,0,.733,Z+.086,.834,1.208,.156)
   .cyl(beam,0,1.298,Z+.096,.425,.425,.15,16,pi/2);
  for(let j=-2;j<=2;j++){
    const high=1.174+Math.sqrt(.145-(j*.144)**2);
    f.box(j%2?trim:0x824034,j*.146,.14+high/2,Z+.17,.136,high,.073);
  }
  arch(f,0,1.313,Z+.172,.476,h.church?stone:timber);
  for(const s of sides)f.box(h.church?stone:timber,s*.472,.708,Z+.168,.133,1.282,.179);
  f.box(stone,0,.083,Z+.254,1.126,.171,.537)
   .ring(amber,.207,.783,Z+.261,.073,.014)
   .gem(amber,0,1.282,Z+.228,.147,.174,.03).gem(iron,0,1.282,Z+.256,.088,.114,.011);
  if(!h.church&&!mill)roundel(f,0,H+.436,Z+.061,.315,artisan?0x72f6ed:glow);
  if(h.church){
    roundel(f,0,2.493,Z+.114,.492,0x66d5f5);
    f.gem(glow,0,2.493,Z+.268,.217,.342,.027);
    for(const s of sides){
      const x=s*1.633;
      f.box(wall,x,1.784,Z-.463,.786,3.568,.856)
       .box(slate,x,3.366,Z-.463,.92,.18,1)
       .box(iron,x,3.014,Z-.02,.407,.558,.061)
       .box(amber,x,3.065,Z+.023,.09,.468,.058)
       .box(amber,x,3.124,Z+.023,.323,.079,.058);
      spire(f,x,3.572,Z-.463,.633,c,1.526);
    }
    f.cyl(cream,0,3.893,-.272,.596,.619,1.754,8);
    for(let j=0;j<8;j++)f.box(iron,.551*Math.sin(j*pi/4),4.407,-.272+.551*Math.cos(j*pi/4),.259,.467,.108,0,j*pi/4);
    spire(f,0,4.765,-.272,.84,c,1.469);
  } else if(mill){
    const y=0,z=0;
    for(let i=0;i<4;i++){
      const a=pi*i/2+.489;
      rotor.rod(beam,[0,y,z],[1.369*Math.cos(a),y+1.369*Math.sin(a),z],.048);
      for(let k=0;k<5;k++){
        const r=.453+.194*k;
        rotor.box(k===4?red:cream,r*Math.cos(a)-.136*Math.sin(a),y+r*Math.sin(a)+.136*Math.cos(a),z,.182,.258,.051,0,0,a);
      }
    }
    rotor.cyl(amber,0,y,z-.19,.173,.173,.59,10,pi/2);
  } else if(tav) {
    f.box(timber,0,1.949,0,w+.249,.195,d+.219);
    windowBay(f,0,2.558,Z+.038,c);
    awning(f,0,1.988,Z+.446,2.456,red);
    f.box(beam,0,2.242,Z+.213,3.81,.114,.446).box(trim,0,2.669,Z+.432,3.8,.082,.073);
    for(let i=-8;i<=8;i++)f.box(timber,i*.219,2.464,Z+.432,.055,.41,.063);
    chimney(f,-1.33,H+.748,-.586);
    f.box(beam,1.831,2.148,Z+.476,.109,.117,1.013)
      .cyl(trim,1.83,1.789,Z+.916,.341,.341,.126,10,pi/2)
      .ring(amber,1.83,1.789,Z+.99,.296,.021)
      .box(glow,1.799,1.753,Z+1,.196,.262,.039)
      .ring(cream,1.92,1.764,Z+.99,.078,.026);
  } else if(artisan) {
    awning(f,0,2.018,Z+.449,w-.066,c);
    f.cyl(cream,.86,H+.31,-.497,.516,.532,1.54,8);
    spire(f,.86,H+1.047,-.497,.668,jade,1.127);
  } else if(shop) {
    wheel(f,.814,.861,Z+.29,.716);
    chimney(f,-.811,H+.765,-.486);
  } else if(smith){
    for(const s of sides)chimney(f,s*.73,H+1.047,-.52);
    f.box(slate,0,1.965,Z+.167,1.437,.168,.583);
  }else {
    chimney(f,.89,H+.804,-.497);
    for(const s of sides)f.beam(timber,[s*.484,1.59,Z+.163],[s*.484,1.924,Z+.595],.077);
    f.box(c,0,1.984,Z+.353,1.337,.152,.777,.26);
  }
  const root=assemble(name,f,h.x,height,h.z);
  if(mill)rotor.mount(joint(root,'Velas',0,H+.195,Z+.621),staticPaint,'Pás');
  return root;
}
export function buildForgeV6(height=0) {
  const f=new Form();
  f.box(slate,0,.115,0,3.26,.263,2.805);
  for(const s of sides)for(const k of sides) {
    f.box(timber,1.469*s,1.31,1.167*k,.232,2.488,.237)
      .box(stone,1.469*s,.413,1.167*k,.36,.45,.35)
      .beam(trim,[1.469*s,1.584,1.167*k],[.861*s,2.227,1.167*k],.137);
  }
  roof(f,0,2.37,0,3.813,3.194,1.116,0x364760);
  f.box(beam,0,1.31,-1.12,2.916,2.52,.159).box(stone,0,.913,-.52,1.614,1.57,1.174)
   .box(iron,0,.737,.101,1.162,1.002,.177).cyl(iron,0,1.07,.092,.572,.572,.17,14,pi/2);
  arch(f,0,1.07,.154,.653,slate,.248);
  f.box(slate,0,2.547,-.62,.968,2.161,.946);
  chimney(f,0,3.567,-.62);
  f.box(amber,0,.296,.288,1.07,.079,.728);
  for(let i=-4;i<=4;i++)f.rock(i%2?0xfe4d12:glow,.109*i,.429,.362,.134,.256+Math.cos(i)*.139,.126);
  f.cyl(trim,1.236,.368,2.813,.31,.383,.734)
   .box(iron,1.237,.772,2.813,.641,.133,.412)
   .box(slate,1.237,.919,2.813,.483,.269,.32)
   .box(iron,1.237,1.078,2.813,.779,.127,.432)
   .rod(slate,[.861,1.06,2.813],[.523,1.11,2.813],.142,.011);
  f.rod(amber,[0,2.447,1.59],[0,3.043,1.59],.064)
    .box(amber,0,3.043,1.59,.517,.212,.142);
  return assemble('Ferraria de Bram',f,17,height,6);
}

export function gateway(){
  const f=new Form();
  for(const s of sides){
    const x=2.052*s;
    f.box(slate,x,1.417,0,.615,2.88,.826);
    for(let i=0;i<8;i++)f.box(i%2?stone:0xaa9588,x,.171+i*.338,0,.733,.319,.959);
    f.box(beam,x,2.838,0,.953,.273,1.081);
    spire(f,x,2.98,0,.883,red,.863);
    f.beam(timber,[x,1.663,0],[.922*s,2.71,0],.213,.352);
    for(const k of sides)f.box(red,x,1.839,k*.506,.447,1.433,.069).gem(amber,x,1.859,k*.544,.166,.349,.032);
  }
  f.box(timber,0,2.714,0,4.347,.312,.727)
    .box(amber,0,2.59,0,4.188,.055,.778);
  for(const s of sides){
    f.box(red,0,2.993,s*.267,4.171,.121,.744,s*.46);
    f.gem(amber,0,2.68,s*.455,.442,.46,.098).gem(jade,0,2.68,s*.544,.287,.323,.078);
  }
  return assemble('Portão da vila',f);
}
export function bridge(length=5,width=3) {
  const f=new Form(), count=Math.round(length/.34);
  for(let i=0;i<count;i++) f.box([0xa56741,0x915336,0xc18654][i%3],length*((i+.5)/count-.5),.064,0,length/count-.017,.157,width+.094);
  for(const s of sides){
    const z=s*width/2;
    f.box(timber,0,.073,z,length,.278,.215);
    for(let i=0;i<=4;i++){
      const x=length*(i/4-.5);
      f.box(trim,x,.355,z,.169,.97,.167).box(amber,x,.793,z,.208,.087,.208).rock(iron,x,.897,z,.133,.165,.133);
      if(i<4)f.rod(timber,[x,.691,z],[x+length/8,.545,z],.045)
        .rod(timber,[x+length/8,.545,z],[x+length/4,.691,z],.045)
        .beam(trim,[x,.225,z],[x+length/4,.633,z],.066);
    }
  }
  return assemble('Ponte',f);
}
export function cave(){
  const f=new Form();
  for(const s of sides){
    f.rock(slate,s*1.48,1.027,0,.628,1.746,.829,-s*.193,1);
    f.rock(stone,s*1.138,2.47,0,.659,.918,.621,s*.639);
    for(let j=0;j<3;j++)f.rock([0x40bebf,0x3e779e,0x785fd1][j],s*(1.23+.261*j),.532,-.65,.188,.73-j*.17,.24,-s*j*.26);
    f.rod(stone,[s*.682,2.897,0],[s*.664,2.048,.037],.197,.002);
  }
  f.rock(0x555574,0,2.919,0,1.448,.652,.847,.056,1);
  f.gem(0x61dcd4,0,2.872,-.834,.181,.327,.118);
  return assemble('Caverna Sombria',f);
}
export function chest(){
  const f=new Form(), lid=new Form();
  f.box(0x5a2e28,0,.245,0,.825,.421,.533);
  for(let j=0;j<3;j++)f.box(trim,0,.113+j*.124,0,.839,.112,.557);
  for(const s of sides){
    f.box(iron,.296*s,.244,0,.096,.469,.59);
    for(const k of sides) f.rock(amber,s*.295,.234,k*.309,.037);
    lid.cyl(iron,.299*s,0,.274,.304,.304,.093,10,0,0,pi/2);
  }
  lid.cyl(trim,0,0,.274,.273,.273,.814,10,0,0,pi/2);
  f.box(amber,0,.389,.293,.154,.172,.052).gem(iron,0,.39,.334,.033,.056,.013);
  f.box(glow,0,.46,0,.644,.046,.451);
  const g=assemble('Tesouro',f), hinge=joint(g,'Tampa',0,.451,-.274);
  lid.mount(hinge);
  return g;
}

export function mirror(){
  const f=new Form();
  f.cyl(slate,0,.116,0,.393,.47,.232)
   .cyl(jade,0,.271,0,.292,.336,.108)
   .ring(amber,0,.878,0,.536,.067,0,0,12)
   .ring(iron,0,.878,0,.465,.039,0,0,12);
  for(const s of sides)f.gem(amber,.538*s,.878,0,.086,.226,.104)
    .rod(iron,[s*.274,.203,0],[s*.551,.878,0],.065,.036);
  f.gem(glow,0,1.45,0,.138,.177,.054);
  const g=assemble('Espelho de Yoki',f);
  const glass=new T.Mesh(new T.CylinderGeometry(.446,.446,.036,16),new T.MeshLambertMaterial({color:0x13434c,emissive:0x24be99}));
  glass.rotation.x=pi/2;glass.position.y=.878;glass.name='mirrorScreen';g.add(glass);
  return g;
}
