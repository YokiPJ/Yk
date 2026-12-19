import {Brush} from './brush.js';
import {prefs,cue} from './audio.js';
import {gameState as g} from '../core/gameState.js';
const {sin,cos,PI,max,min,sqrt}=Math;
const TAU=2*PI;
const gold=0xffbd4e,white=0xfff7d9,red=0xff6639,sky=0x58deff,lilac=0xb188ff,mint=0x76ffbc,cyan=0x9ef7ff;
export const hues={kn0:gold,kn1:0xff9b52,kn2:0x75c2ff,pa0:0xffe874,pa1:0xffaf54,pa2:mint,
 so0:0xff7626,so1:0xff4821,so2:0xd277ff,dr0:sky,dr1:mint,dr2:0x75baff,
 slash:white,bow:gold,ember:red,frost:sky,dodge:mint,perfect:mint,finisher:gold,hurt:red,block:sky,impact:white,
 critical:gold,level:gold,replay:0x79a6ff,revive:lilac,defeat:0xffcc85,chest:gold,quest:gold,reward:gold,discovery:mint,
 rat:0xeb874b,skeleton:0x9ed8ea,bandit:0xf7956c,orc:0xff763c,troll:0xdb9b65,dust:0xefcd99,forge:0xff8133,click:0xfff3ca};
const span={slash:.31,dodge:.41,perfect:.76,impact:.34,hurt:.44,block:.44,finisher:.62,critical:.46,defeat:.72,
 bow:.34,frost:.38,ember:.36,kn0:.58,kn1:.82,kn2:1.05,pa0:.52,pa1:.88,pa2:.76,
 so0:.72,so1:1.02,so2:1.15,dr0:.60,dr1:1.35,dr2:1.08,level:1.62,revive:1.45,replay:.92,chest:1.18,reward:1.08,
 dust:.32,click:.44,forge:.36,troll:.78};
const rand=i=>{const n=sin(i*78.233+12.71)*43758.5453;return n-Math.floor(n)};
const ease=x=>1-(1-min(1,max(0,x)))**3;
export const primary={kn:'slash',pa:'bow',so:'ember',dr:'frost'};
function focus(e){
 const h=e.mesh?.userData.r?.height||1.95;
 return {x:e.x,z:e.z,h:min(1.06,h*.52)};
}
export class Effects {
 constructor(scene,height){
  this.b=new Brush(scene,height);this.events=[];this.time=0;this.seed=0;
 }
 emit(name,source,target=source,radius=1,opts={}){
  const a=focus(source),b=focus(target);
  const angle=Math.hypot(a.x-b.x,a.z-b.z)>.01?Math.atan2(b.x-a.x,b.z-a.z):source.mesh?.rotation.y||0;
  if(this.events.length>=48)this.events.shift();
  this.events.push({name,a,b,angle,radius,col:hues[name]??white,duration:span[name]||.65,t:0,seed:++this.seed,...opts});
 }
 clear(){this.events.length=0;this.b.base.mesh.visible=this.b.lit.mesh.visible=false}
 dispose(){this.clear();this.b.dispose()}
 render(dt,camera,extra){
  this.time+=dt;
  this.n=g.reduce?0:prefs.density==='low'?.53:prefs.density==='high'?1.48:1;
  this.b.begin(camera);
  for(let i=this.events.length-1;i>=0;i--){
   const f=this.events[i];
   if(f.t>=f.duration){this.events.splice(i,1);continue}
   if(f.follow)f.b=focus(f.follow);
   this.paint(f);f.t+=dt;
  }
  extra?.(this.b,this.time,this.n);
  this.b.end();
 }
 paint(f){
  const {name:k,a,b,radius:r,angle:ang,col,seed}=f;
  const p=this.b, u=min(1,max(0,f.t/f.duration)),fade=1-u,out=ease(u),bell=sin(PI*sqrt(u)),n=this.n;
  const {x,z}=b,y=p.height(x,z),h=y+b.h,ax=a.x,az=a.z,ay=p.height(ax,az)+a.h;
  const dx=sin(ang),dz=cos(ang),flat=y+.1;
  if(!n){
   if(k==='dust'||k==='forge')return;
   p.arc(x,z,.081,max(.23,r*.62),.033,col,min(.77,2*fade),0,TAU,0,24);
   p.glow(x,h,z,.47,col,.42*fade);
   return;
  }
  function burst(count,size,speed,height=1,grit=false){
   for(let j=0;j<count*n;j++){
    const t=j+seed*67,theta=2.4*t,dist=speed*out*(.25+rand(t)*.8);
    const X=x+dist*sin(theta),Z=z+dist*cos(theta);
    const Y=max(y+.05,h*.78+y*.22+height*(1+rand(t+33))*u-1.82*u*u);
    const radius=size*fade*(.65+rand(t+79));
    const light=fade*min(1,.28+u*16);
    if(grit){
     p.spike(X,Y,Z,radius,radius*2.1,.08*sin(theta),.08*cos(theta),col,white,fade);
     if(j%2===0)p.diamond(X,Y+radius,Z,radius*.8,radius*1.6,cyan,light*.85,theta,true);
    }else{
     p.line(X,Y,Z,X+sin(theta)*radius*3.5,Y+radius*(2.2-5.2*u),Z+cos(theta)*radius*3.5,radius*.27,j%3?col:white,light,0,true);
     if(j%2===0)p.diamond(X,Y,Z,radius*1.2,radius*1.2,j%4?col:white,light*.9,theta,true);
     else p.glow(X,Y,Z,radius*(2.1+.4*bell),col,light*.45);
    }
   }
  }
  function seal(rad,spokes=8,spin=.34){
   const alpha=min(1,fade*3.2,.32+u*11);
   if(n<1)spokes=Math.ceil(spokes*.55);
   p.arc(x,z,.067,rad,.024,col,alpha,0,TAU,0,36,false,true);
   p.arc(x,z,.079,rad*.86,.012,white,.82*alpha,0,TAU,0,32,false,true);
   for(let i=0;i<spokes;i++){
    const theta=TAU*i/spokes+u*spin,X=x+sin(theta)*rad,Z=z+cos(theta)*rad,Y=p.height(X,Z)+.086;
    p.arc(x,z,.079,rad*.94,.029,col,.9*alpha,theta+.085,TAU/spokes-.17,0,7,true,true);
    p.line(X,Y,Z,X+.155*sin(theta),Y,Z+.155*cos(theta),.046,white,alpha,0,true);
    if(i%2===0)p.star(X,Y,Z,.11+.05*bell,col,alpha);
    if(n>1&&i%2){
     const v=theta+PI/spokes;
     p.arc(x,z,.084,rad*.72,.019,col,alpha*.82,v+u*.62,PI/spokes,0,6,true,true);
    }
   }
  }
  function spiral(rad,tall,num){
   for(let i=0;i<num;i++){
    const a=i*TAU/num+u*5.4;
    p.arc(x,z,.12,rad,.054,col,fade,a,4.7,tall,28,true,true);
    p.arc(x,z,.15,rad*.97,.018,white,fade,a+.03,4.7,tall,28,true,true);
    p.star(x+rad*sin(a+4.4),y+.12+tall*.94,z+rad*cos(a+4.4),.21,col,fade);
   }
  }
  function animeSlash(X,Z,w,c,side=1,tilt=.38,yOff=.92){
   const angle=ang+side*(out-.58)*1.55;
   const alpha=min(1,fade*2.6,.4+u*14);
   p.slash(X,Z,yOff,w,(.24+.14*fade),c,white,alpha,angle-side*1.52,side*3.04,side*.55,side*tilt,26);
   if(u<.48){
    const tipA=angle+side*1.38;
    p.star(X+w*1.04*sin(tipA),p.height(X,Z)+yOff+side*.26,Z+w*1.04*cos(tipA),.36*(1-u*1.8),c,alpha);
   }
  }
  function strike(){
   const travel=min(1,u*3.9),start=min(1,max(0,u*1.67-.32));
   for(let j=0;j<(n<1?1:3);j++){
    const v=.069*j,off=(j-1)*.09,C=j?col:white;
    let prev;
    for(let i=0;i<=12;i++){
     const s=start+(travel-start)*i/12;
     const dev=sin(s*PI)*(off+(k==='dr0'?(rand(i+j*37)-.5)*.31:0));
     const X=ax+(x-ax)*s+dz*dev,Y=ay+(h-ay)*s+v*sin(s*PI),Z=az+(z-az)*s-dx*dev;
     if(prev)p.line(...prev,X,Y,Z,(.009+.031*i/12)*fade,C,fade*(.28+.72*i/12),1,true);
     prev=[X,Y,Z];
    }
   }
   const X=ax+(x-ax)*travel,Y=ay+(h-ay)*travel,Z=az+(z-az)*travel;
   p.star(X,Y,Z,.62*fade,col,fade);
  }
  if(k==='click'){
   p.arc(x,z,.065,.13+.32*out,.032,col,fade,0,TAU,0,24,false,true);
   p.star(x,flat,z,.24,col,fade);return;
  }
  if(k==='dust'){
   for(let i=0;i<4*n;i++){
    const t=seed+i*2.36;
    p.glow(x+.18*out*sin(t),y+.072+u*.23,z+.18*out*cos(t),.092+.13*u,col,.17*fade);
   }
   return;
  }
  // ==================== ANIME SLASHES & HEAVY CLEAVES ====================
  if(k==='kn0'||k==='slash'||k==='bandit'||k==='orc'||k==='skeleton'||k==='rat'){
   const big=k==='kn0'||k==='orc';
   if(k==='rat'){
    for(let i=-1;i<=1;i++){
     const ox=dz*i*.16, oz=-dx*i*.16;
     p.line(x+ox-dx*.52,h+.62,z+oz-dz*.52,x+ox+dx*.46,flat+.06,z+oz+dz*.46,.058,col,fade,0,true);
     p.line(x+ox-dx*.48,h+.58,z+oz-dz*.48,x+ox+dx*.42,flat+.08,z+oz+dz*.42,.022,white,fade,0,true);
    }
    p.star(x,h,z,.38*fade,col,fade);
   }else{
    const dir=f.flip?-1:1;
    animeSlash(ax,az,big?1.95:1.45,col,dir,big?.44:.30,big?.96:.88);
    if(big){
     // Anime double X-cleave + shockwave ring + impact speed lines
     animeSlash(ax,az,1.62,k==='kn0'?0xffe796:0xff9854,-dir,.48,.82);
     p.ring(x,h,z,.35+1.35*out,.12*fade,col,fade*.9,.45*dir,.35,24,true);
     if(u<.55)p.speedLines(x,h,z,.32+out*.35,1.25+out*.85,10,col,fade*1.35,seed);
     burst(20,.08,1.75,1.35);
     p.star(x,h,z,.88*fade,col,fade);
    }else{
     if(k==='skeleton'){
      animeSlash(ax,az,1.35,lilac,-dir,.22,.72);
      p.bolt(ax,ay,az,x,h,z,.024,lilac,fade*.9,6,.22,seed);
     }
     if(u<.45)p.speedLines(x,h,z,.18+out*.2,.78+out*.42,6,col,fade*1.1,seed);
     p.star(x,h,z,.46*fade,col,fade);
    }
   }
   return;
  }
  // ==================== WARCRY & SEISMIC SLAM ====================
  if(k==='kn1'||k==='troll'){
   if(k==='kn1'){
    p.pillar(x,z,.68*(.55+.45*fade),3.8*bell,col,white,fade*.72,u*3.2);
    seal(r*(.32+.68*out),12,.45);
    p.ring(x,h+.15,z,.3+r*.95*out,.13*fade,white,fade*.85,.25,0,28,true);
   }else{
    p.ring(x,y+.18,z,.25+r*out,.16*fade,0xffa85c,fade*.9,0,0,28,true);
   }
   for(let i=0;i<3;i++){
    const t=(u-i*.105)*1.3;if(t<0||t>=1)continue;
    p.arc(x,z,.093+i*.045,r*ease(t),.098*(1-t)+.014,i===0?white:col,1-t,0,TAU,0,36,false,true);
   }
   if(u<.55)p.speedLines(x,h,z,.4+out*.3,r*.85+out*.5,12,col,fade*1.2,seed);
   for(let j=0;j<19*n;j++){
    const a=j*2.4,d=(.41+.59*rand(j))*out*r;
    const X=x+d*sin(a),Z=z+d*cos(a),Y=p.height(X,Z)+.11;
    p.spike(X,Y,Z,.11*fade,(.2+rand(j+8)*.75)*bell,.24*sin(a),.24*cos(a),k==='troll'?0x78534a:col,white,fade);
   }
   return;
  }
  // ==================== IRON AEGIS BARRIER ====================
  if(k==='kn2'){
   seal(1.06,8,.42);
   p.ring(x,y+.72+.28*out,z,.95,.055*fade,sky,fade*.92,.35*sin(u*4),.35*cos(u*4),28,true);
   p.ring(x,y+.55+.42*out,z,1.08,.032*fade,white,fade*.78,-.4*cos(u*3),.28*sin(u*3),28,true);
   p.pillar(x,z,.55,2.4*bell,sky,white,fade*.35,-u*2);
   for(let j=0;j<9;j++){
    const theta=TAU*j/9+out*.52,d=.74+.18*out;
    const X=x+d*sin(theta),Z=z+d*cos(theta),H=y+.54+.51*out;
    const U=cos(theta)*.245,V=-sin(theta)*.245;
    const t=[X,H+.49,Z],l=[X-U,H+.32,Z-V],q=[X+U,H+.32,Z+V],bt=[X,H-.38,Z];
    p.base.quad(t,l,bt,q,col,fade*.45);
    for(const [start,end] of [[t,l],[l,bt],[bt,q],[q,t]])p.line(...start,...end,.02,cyan,fade,1,true);
    p.star(X,H+.16,Z,.16,white,fade);
   }
   return;
  }
  // ==================== TARGETED SKILLS: SNIPE / ICE BEAM / FIREBALL ====================
  if(k==='pa0'||k==='dr0'||k==='so0'){
   strike();
   if(k==='pa0'){
    // Windbreak rings along flight path + anime bullseye flash
    for(let i=0;i<3;i++){
     const s=.25+i*.3;
     p.ring(ax+(x-ax)*s,ay+(h-ay)*s,az+(z-az)*s,.22+.32*out,.035*fade,i===1?white:col,fade*.85,PI*.5,ang,18,true);
    }
    for(let i=0;i<4;i++)p.arc(x,z,.14,.62*(1-out)+.26,.042,col,fade,i*PI/2+.1+out,1.22,0,10,true,true);
    if(u<.55)p.speedLines(x,h,z,.22,1.1+out*.6,10,col,fade*1.3,seed);
    burst(16,.058,1.38);
   }else if(k==='dr0'){
    // Piercing anime frost lightning + crystal burst
    p.bolt(ax,ay,az,x,h,z,.034,cyan,fade,8,.28,seed);
    p.bolt(ax,ay,az,x,h,z,.022,sky,fade*.8,7,.36,seed+9);
    p.ring(x,h,z,.25+.85*out,.08*fade,cyan,fade*.88,.4,-.3,22,true);
    burst(18,.1,1.35,1.65,true);
    p.star(x,h,z,.75*fade,cyan,fade);
   }else{
    // Blazing anime fireball detonation
    p.ring(x,h,z,.3+1.1*out,.13*fade,0xffaa38,fade*.92,.35,.25,24,true);
    p.pillar(x,z,.48*fade,2.2*bell,red,gold,fade*.55,u*4);
    for(let i=0;i<12*n;i++)p.glow(x+sin(i*2.4)*.44*out,h+u*1.25*rand(i),z+cos(i*2.4)*.44*out,.22+.55*fade,i%2?red:gold,.52*fade);
    if(u<.55)p.speedLines(x,h,z,.25,1.25+out*.5,10,gold,fade*1.2,seed);
    burst(18,.066,1.18,1.55);
   }
   return;
  }
  // ==================== ARROW RAIN ====================
  if(k==='pa1'){
   seal(r,10,-.32);
   for(let i=0;i<22*n;i++){
    const t=(u-.5*rand(i))*2.3;if(t<0||t>1)continue;
    const d=r*sqrt(rand(i+88))*.95,X=x+d*sin(i*2.4),Z=z+d*cos(i*2.4),Y=p.height(X,Z)+.104;
    const a=1-min(1,t*1.63),hh=a*3.6;
    p.line(X+hh*.3,Y+hh,Z+hh*.09,X+hh*.3+.34,Y+hh+1.15,Z+hh*.09+.09,.038,col,1-t*t,.12,true);
    p.line(X+hh*.3,Y+hh,Z+hh*.09,X+hh*.3+.16,Y+hh+.52,Z+hh*.09+.04,.020,white,1-t*t,.25,true);
    if(!a){
     p.star(X,Y,Z,.32,col,1-t*t);
     p.arc(X,Z,.08,.28*t,.024,col,(1-t)*.8,0,TAU,0,12,false,true);
    }
   }
   return;
  }
  // ==================== SWIFT STEP, DODGE & ANIME PERFECT DODGE ====================
  if(k==='pa2'||k==='dodge'||k==='perfect'){
   const rad=k==='pa2'?.88:.58;
   if(k!=='dodge')spiral(rad,1.45,3);
   if(k==='perfect'){
    // Time-warp anime flash: starburst + dual dimensional rings + radial speed lines
    seal(1.32,10,.65);
    p.ring(x,h,z,.22+1.65*out,.11*fade,white,fade,.52,-.28,28,true);
    p.ring(x,h,z,.15+1.25*out,.07*fade,mint,fade*.95,-.42,.45,28,true);
    if(u<.62)p.speedLines(x,h,z,.35+out*.3,1.55+out*.75,14,mint,fade*1.35,seed);
    p.star(x,h,z,1.15*fade,mint,fade);
   }else if(k==='pa2'){
    p.ring(x,h,z,.3+1.05*out,.07*fade,mint,fade*.85,.35,0,22,true);
    if(u<.5)p.speedLines(x,h,z,.25,1.15,8,mint,fade,seed);
   }else{
    p.ring(ax,ay,az,.25+.55*out,.045*fade,mint,fade*.75,PI*.5,ang,18,true);
   }
   const len=k==='dodge'?min(2.65,Math.hypot(x-ax,z-az)):1.18;
   for(let i=-2;i<=2;i++){
    const o=i*.14,L=len*(1-.52*u),X=x+dz*o,Z=z-dx*o;
    p.line(X,y+.58+o,Z,X-L*dx,y+.17+o,Z-L*dz,.052,i===0?white:col,fade,.04,true);
   }
   return;
  }
  // ==================== ANIME EXPLOSION (MEGUMIN / GENSHIN STYLE) ====================
  if(k==='so1'){
   if(u<.16){
    // Vacuum implosion pull before detonation
    const inv=1-u/.16;
    p.ring(x,h,z,.35+1.65*inv,.07,gold,.95,.2,.2,24,true);
    p.speedLines(x,h,z,.2+inv*.6,1.6*inv+.3,12,white,.95,seed);
    p.star(x,h,z,.95*(1-inv*.5),white,1);
   }else{
    const eu=(u-.16)/.84, ef=1-eu, eo=ease(eu), eb=sin(PI*sqrt(eu));
    seal(.65+(r-.55)*eo,10,.55);
    // Blazing anime fire pillar into the sky
    p.pillar(x,z,r*.52*(.45+.55*ef),5.2*eb,red,gold,ef*.82,eu*5.0);
    // Triple shockwave rings (ground + tilted 3D blast waves)
    p.ring(x,y+.25,z,.3+r*1.18*eo,.18*ef,gold,ef,0,0,32,true);
    p.ring(x,h+.2,z,.25+r*1.05*eo,.12*ef,red,ef*.9,.55,-.35,28,true);
    p.ring(x,h+.4,z,.2+r*.88*eo,.09*ef,white,ef*.85,-.45,.5,24,true);
    if(eu<.55)p.speedLines(x,h+.2,z,.35+eo*.5,r*1.15+eo*.8,16,gold,ef*1.4,seed);
    p.star(x,h+.25,z,1.45*ef,gold,ef);
    for(let i=0;i<15*n;i++){
     const a=i*2.4,d=r*(.31+.56*rand(i))*eo,X=x+sin(a)*d,Z=z+cos(a)*d;
     const H=p.height(X,Z),rise=(.65+1.55*rand(i+53))*eb;
     p.glow(X,H+.33*rise,Z,.9*ef+.31,red,ef*.52,1.31);
     p.spike(X,H+.16,Z,.24*ef,rise,.39*sin(a),.39*cos(a),red,gold,ef);
     p.line(x,H+.1,z,X,H+.1,Z,.048,gold,ef,0,true);
    }
    burst(28,.11,2.45,2.7);
   }
   return;
  }
  // ==================== ARCANE FURY (LIGHTNING CRYSTALS) ====================
  if(k==='so2'){
   seal(1.22,6,1.15);spiral(.9,2.4,2);
   p.pillar(x,z,.62*(.6+.4*bell),3.2*bell,lilac,white,fade*.58,u*4);
   p.ring(x,h+.25,z,.95+.35*out,.06*fade,col,fade*.88,.35*sin(u*5),.35*cos(u*5),26,true);
   const pts=[];
   for(let i=0;i<6;i++){
    const a=i*PI/3+u*4.2,X=x+1.18*sin(a),Z=z+1.18*cos(a),Y=y+.62+out*.92+.25*cos(a*3);
    pts.push([X,Y,Z]);
    p.spike(X,Y,Z,.12,.29,0,0,lilac,white,fade);p.star(X,Y,Z,.32,col,fade);
   }
   for(let i=0;i<6;i++){
    const P1=pts[i], P2=pts[(i+1)%6];
    p.bolt(P1[0],P1[1],P1[2],P2[0],P2[1],P2[2],.018,col,fade*.9,4,.14,seed+i*13);
   }
   return;
  }
  // ==================== HEALING SANCTUARY ====================
  if(k==='dr1'){
   seal(1.02,8,.42);spiral(.72,1.95,2);
   p.pillar(x,z,.75*(.65+.35*bell),3.8*bell,mint,white,fade*.52,u*1.8);
   p.ring(x,y+.2+out*1.85,z,.88,.045*fade,mint,fade*.85,0,0,26,true);
   for(let i=0;i<14*n;i++){
    const t=(u*1.35+i*.38)%1,a=i*2.4;
    const X=x+sin(a)*.88,Y=y+.22+t*2.25,Z=z+cos(a)*.88,hh=.115;
    p.line(X-hh,Y,Z,X+hh,Y,Z,.032,mint,bell,1,true);
    p.line(X,Y-.148,Z,X,Y+.148,Z,.034,white,bell,1,true);
    p.diamond(X,Y,Z,.12*bell,.18*bell,white,bell*.8,0,true);
   }
   return;
  }
  // ==================== FROST NOVA (ABSOLUTE ZERO) ====================
  if(k==='dr2'){
   seal(r*(.44+.56*out),12,.25);
   p.ring(x,y+.22,z,.28+r*1.08*out,.12*fade,cyan,fade*.95,0,0,32,true);
   p.ring(x,h,z,.2+r*.85*out,.075*fade,sky,fade*.85,.42,-.32,26,true);
   if(u<.55)p.speedLines(x,h,z,.3,r*.95+out*.5,12,cyan,fade*1.2,seed);
   for(let i=0;i<12;i++){
    const a=i*TAU/12,t=max(0,u-(i%3)*.048),d=r*(.69+.19*(i%2))*ease(t);
    const X=x+d*sin(a),Z=z+d*cos(a),H=p.height(X,Z);
    const v=sin(PI*sqrt(t));
    if(i%2===0)p.bolt(x,flat+.1,z,X,H+.25,Z,.02,cyan,fade*.8,5,.16,seed+i*7);
    else p.line(x,flat,z,X,H+.09,Z,.031,sky,fade,1,true);
    p.spike(X,H+.1,Z,.22*v,(.88+.78*(i%2))*v,.34*sin(a),.34*cos(a),0x4995ef,0xd6ffff,min(1,fade*2));
    p.star(X,H+.14,Z,.42,cyan,v);
   }
   burst(18,.078,r*.8,1.62,true);return;
  }
  // ==================== LEVEL UP / REVIVE / QUEST / CHEST / REPLAY ====================
  if(['level','revive','reward','quest','discovery','chest','replay'].includes(k)){
   const R=k==='level'?1.6:k==='chest'?.78:1.15;
   seal(R*(.52+.48*out),8,k==='replay'?-1.56:.75);
   spiral(R*.68,2.15,2);
   if(k==='level'||k==='revive'||k==='reward'){
    p.pillar(x,z,R*.52*(.5+.5*fade),5.5*bell,col,white,fade*.76,u*2.6);
    p.ring(x,y+.15+out*2.8,z,R*.92,.065*fade,col,fade*.9,0,0,28,true);
    p.ring(x,y+.45+out*1.9,z,R*.62,.042*fade,white,fade*.85,.25,-.2,24,true);
   }else if(k==='chest'||k==='quest'||k==='discovery'){
    p.pillar(x,z,R*.42,3.4*bell,col,white,fade*.58,u*2);
   }
   if(k==='replay'){
    p.ring(x,h,z,.45+1.1*fade,.07*fade,cyan,fade*.9,.5,.3,28,true);
    for(let i=0;i<12;i++){
     const a=i*PI/6;
     p.line(x+.85*sin(a),flat,z+.85*cos(a),x+sin(a),flat,z+cos(a),.024,white,fade,1,true);
    }
    p.line(x,flat,z,x+.79*sin(-TAU*u),flat,z+.79*cos(-TAU*u),.042,white,fade,1,true);
    let prevPos=null;
    for(const pos of f.path||[]){
     const py=p.height(pos.x,pos.z)+.51;
     p.glow(pos.x,py,pos.z,.57,sky,.39*fade);
     if(prevPos)p.bolt(prevPos[0],prevPos[1],prevPos[2],pos.x,py,pos.z,.016,cyan,fade*.6,3,.1,seed);
     prevPos=[pos.x,py,pos.z];
    }
   }
   for(let i=0;i<16*n;i++){
    const a=i*2.4,D=R*rand(i+seed);
    const X=x+D*sin(a),Z=z+D*cos(a),Y=y+.16+u*(1.85+rand(i)*2.0);
    p.star(X,Y,Z,.24*bell,col,fade);
    if(k==='level'||k==='chest')p.line(X,Y,Z,X,y+.1,Z,.031,col,.57*fade,.08,true);
   }
   return;
  }
  // ==================== ANIME CRITICAL & FINISHER ====================
  if(k==='finisher'||k==='critical'){
   const big=k==='finisher';
   p.star(x,h,z,(big?1.45:1.25)*fade,col,.98*fade);
   p.ring(x,h,z,.25+(big?1.5:1.15)*out,.11*fade,col,fade,.45,-.35,26,true);
   p.ring(x,h,z,.18+(big?1.15:.85)*out,.06*fade,white,fade*.9,-.4,.45,22,true);
   if(u<.62)p.speedLines(x,h,z,.25+out*.25,(big?1.65:1.25)+out*.6,big?14:10,col,fade*1.4,seed);
   // Crisp X-flash flare across target
   p.diamond(x,h,z,1.35*fade,.09*fade,white,fade,PI*.25,true);
   p.diamond(x,h,z,1.35*fade,.09*fade,col,fade,-PI*.25,true);
   seal(.42+.65*out,6,.8);
   burst(24,.092,1.72,1.38);
   return;
  }
  // ==================== ANIME DEFEAT DISSOLVE ====================
  if(k==='defeat'){
   p.ring(x,y+.2+u*.6,z,.28+1.15*out,.07*fade,col,fade*.85,0,0,24,true);
   p.star(x,h,z,.75*fade,col,fade);
   for(let i=0;i<14*n;i++){
    const a=i*2.4,d=(.2+rand(i+seed)*.85)*out;
    const X=x+d*sin(a),Z=z+d*cos(a),Y=y+.2+u*(1.4+rand(i+3)*1.4);
    p.diamond(X,Y,Z,.12*fade,.22*fade,i%2?col:white,fade,a,true);
   }
   burst(10,.068,1.05,.9,true);
   return;
  }
  // ==================== PARRY / BLOCK, IMPACT, HURT & BASIC PROJECTILE HITS ====================
  if(k==='block'){
   p.ring(x,h,z,.28+.78*out,.085*fade,sky,fade,.55,ang,22,true);
   p.star(x,h,z,.72*fade,cyan,fade);
   if(u<.5)p.speedLines(x,h,z,.2,.95,8,cyan,fade*1.2,seed);
   burst(10,.065,1.0,1.25);
   return;
  }
  if(k==='hurt'){
   p.ring(x,h,z,.22+.85*out,.08*fade,red,fade,.35,.25,20,true);
   if(u<.5)p.speedLines(x,h,z,.18,.95,8,red,fade*1.2,seed);
   p.diamond(x,h,z,.9*fade,.08*fade,red,fade,PI*.2,true);
   p.star(x,h,z,.6*fade,red,fade);
   burst(10,.068,.95,1.3);
   return;
  }
  if(k==='impact'||k==='ember'||k==='frost'||k==='bow'){
   p.ring(x,h,z,.18+.72*out,.065*fade,col,fade*.9,.4,-.25,20,true);
   if(u<.45)p.speedLines(x,h,z,.15,.78+out*.3,7,col,fade*1.15,seed);
   burst(k==='ember'||k==='frost'?12:9,.065,1.02,1.32,k==='frost');
   p.star(x,h,z,.62*fade,col,fade);
   return;
  }
  burst(k==='forge'?6:10,.069,.88,1.38);
  p.star(x,h,z,.481*fade,col,fade);
 }
}
let active;
export function worldFX(){
 if(!active)active=new Effects(g.scene,(x,z)=>g.getHeightAt(x,z));
 return active;
}
export function effect(name,from,to=from,r=1,opts){
 if(!g.scene)return;
 worldFX().emit(name,from,to,r,opts);
}
export function play(name,from,to=from,r=1,opts){
 effect(name,from,to,r,opts);
 cue(name,from);
}
