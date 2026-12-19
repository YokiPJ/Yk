// V12.5 Anime Action-RPG Animator • Distinct Fighting Styles (Brawler, Swordsman, Shinobi),
// Unique 4-Hit Combos, Charged Stance, Dash-Strike, Signature Skill Poses & Airborne Juggle Physics!
export const AnimationState=Object.freeze({IDLE:'idle',WALK:'walk',RUN:'run',ATTACK:'attack',DAMAGE:'damage',DEATH:'death',DODGE:'dodge',WIND:'wind',STUN:'stun'});
const {sin,cos,PI,exp,max,min}=Math;
const TAU=PI*2;
const clamp=t=>max(0,min(1,t));
const ease=t=>(t=clamp(t),t*t*(3-2*t));
const easeOut=t=>(t=clamp(t),1-(1-t)**3);
const blend=(a,b,k)=>a+(b-a)*k;
const clockScale={troll:.72,orc:.82,bandit:1.06,rat:1.48,blacksmith:.80,sage:.68,skeleton:.92};
export const gaitRate=role=>({rat:6.8,troll:2.19,orc:2.41,bandit:3.02,skeleton:3.14})[role]||2.72;

function getAnimeStyle(e){
 const nm=(e?.mesh?.name||'').toLowerCase();
 if(nm==='goku'||nm==='luffy'||nm==='jotaro')return {style:'brawler',hero:nm};
 if(nm==='zoro'||nm==='sasuke')return {style:'swordsman',hero:nm};
 if(nm==='naruto')return {style:'shinobi',hero:nm};
 return null;
}

export class CharacterAnimator {
 constructor(rig){this.bindRig(rig)}
 bindRig(r,e){
  this.rig=r;this.state=this.prevState='idle';this.phase=this.stateTime=this.measuredSpeed=0;
  this.lastX=e?.x;this.lastZ=e?.z;this.lastYaw=e?.mesh?.rotation?.y||0;
  this.clock=0;this.spinAccum=0;
  this.capeVal=0;this.capeVel=0;this.capeYaw=0;this.capeYawVel=0;
  this.lockVal=0;this.lockVel=0;
 }
 measureSpeed(e,dt){
  let v=Number.isFinite(this.lastX)?Math.hypot(e.x-this.lastX,e.z-this.lastZ)/dt:0;
  this.lastX=e.x;this.lastZ=e.z;
  v=max(v||0,e.kind==='p'?e.spd||0:0);
  if(e.dash)v=0;
  this.measuredSpeed=blend(this.measuredSpeed,min(v,10),1-exp(-dt*22));
  return this.measuredSpeed;
 }
 determineState(e,v=this.measuredSpeed){
  return e.hp<=0?'death':e.dash?'dodge':e.st?.stun?'stun':e.wind?'wind':
   e.at>0?'attack':e.fl>.021?'damage':v>3.2?'run':v>.12?'walk':'idle';
 }
 update(e,dt){
  const r=e.mesh.userData.r;
  if(r!==this.rig)this.bindRig(r,e);
  if(!r?.unit||!(dt>0))return;
  dt=min(.05,dt);
  const speed=this.measureSpeed(e,dt),state=this.determineState(e,speed);
  if(state!==this.state){this.prevState=this.state;this.state=state;this.stateTime=0}
  else this.stateTime+=dt;

  const curYaw=e.mesh.rotation.y||0;
  let dYaw=curYaw-this.lastYaw;
  dYaw=Math.atan2(sin(dYaw),cos(dYaw));
  this.lastYaw=curYaw;
  const turnVel=clamp((dYaw/dt)*.14,-1.2,1.2);

  if(r.expression){
   const {face,resting,active}=r.expression;
   if(face?.material)face.material.map=state==='idle'?resting:active;
  }

  const role=r.role, rat=role==='rat', heavy=role==='troll'||role==='orc';
  const anime=getAnimeStyle(e);
  const style=anime?.style||null, hero=anime?.hero||null;
  const knight=!style&&role==='knight';
  const caster=!style&&['mage','sage','druid'].includes(role);
  const archer=!style&&r.aim;
  const damp=e.reduced?.22:1;
  this.clock+=dt*(clockScale[role]||1);
  const t=this.clock+(e.kind==='m'?(e.seedPose??0):0);
  const breath=sin(t*2.4)*damp, sway=sin(t*1.15)*damp;
  const run=speed>3.2, sitting=r.sit&&state==='idle';
  const move=state==='walk'||state==='run'||state==='attack';
  const stride=move?min(1,speed/(run?4.3:3.0)):0;
  if(move&&speed>.12)this.phase+=speed*dt*gaitRate(role);
  const a=this.phase, s=sin(a), c=cos(a);

  // ==================== HEROIC STYLE-SPECIFIC IDLE STANCE ====================
  let x=.016*sway, y=breath*(rat?.009:.022), z=0;
  let hipLean=0, hipTurn=.05*sway, hipRoll=.018*sway;
  let chestLean=breath*.03, chestTurn=0, chestRoll=0;
  let headX=-breath*.05, headY=.09*sway, headZ=0;

  let arX=-.24, arY=0, arZ=-.18, elRX=-.45, elRY=0;
  let alX=-.28, alY=0, alZ=.18,  elLX=-.48, elLY=0;
  let legRX=0, legLX=0, kneeR=.10, kneeL=.10;
  let capeTarget=.09+breath*.07+absSin(t*.85)*.05;
  let wepX=0, wepY=archer?-.966:caster?0:-.327, wepZ=archer||caster?.15:0;

  if(hero==='jotaro'){
   // Iconic JoJo Stardust Crusaders Idle: leaned back coolly, left hand near pocket, right arm pointing forward!
   hipTurn=-.26; hipLean=-.06; chestLean=-.10+breath*.03; chestTurn=.34+sway*.04; headY=-.18; headX=.08;
   arX=-.78+breath*.04; arY=.16; arZ=-.22; elRX=-.42;
   alX=.18; alY=-.18; alZ=.24; elLX=-.92;
   legRX=.18; legLX=-.14; kneeR=.22; kneeL=.14;
  }else if(style==='brawler'){
   // Goku / Luffy Martial Arts Boxing Guard: low agile stance, both fists raised and bouncing!
   const bounce=absSin(t*3.2)*damp;
   y=-.04+bounce*.03;
   hipTurn=-.22; chestTurn=.38+sway*.06; chestLean=.08+breath*.03; headY=-.18;
   arX=-.88-bounce*.06; arY=.26; arZ=-.26; elRX=-1.28;
   alX=-1.12+bounce*.06; alY=-.22; alZ=.28; elLX=-1.05;
   legRX=.22; legLX=-.22; kneeR=.32; kneeL=.28;
  }else if(style==='swordsman'){
   // Zoro / Sasuke Low Samurai / Shinobi Blade Poise (no fake shield pose!)
   y=-.03+breath*.018;
   hipTurn=-.20; chestTurn=.34+sway*.05; chestLean=.09; headY=-.16;
   if(hero==='zoro'){
    arX=-.32+breath*.04; arY=-.18; arZ=-.38; elRX=-.68;
    alX=-.46-breath*.04; alY=.22; alZ=.42; elLX=-.72;
   }else{
    // Sasuke: Kusanagi held low & ready behind right hip, left hand relaxed forward
    arX=.42+breath*.04; arY=-.24; arZ=-.30; elRX=-.32;
    alX=-.48; alY=.15; alZ=.22; elLX=-.68;
   }
   legRX=.20; legLX=-.18; kneeR=.28; kneeL=.24;
  }else if(style==='shinobi'){
   // Naruto Agile Shinobi Stance: knees bent, kunai ready
   y=-.04+absSin(t*2.8)*.024*damp;
   hipTurn=-.18; chestTurn=.30+sway*.05; chestLean=.12; headY=-.15;
   arX=-.72+breath*.05; arY=.14; arZ=-.28; elRX=-1.05;
   alX=-.62-breath*.05; alY=-.16; alZ=.30; elLX=-.95;
   legRX=.20; legLX=-.20; kneeR=.34; kneeL=.30;
  }else if(knight){
   hipTurn=-.12; chestTurn=.28+sway*.05; headY=-.16-sway*.04;
   arX=.12+breath*.05; arY=-.18; arZ=-.34; elRX=-.48-breath*.06;
   alX=-.52-breath*.04; alY=.28; alZ=.18;  elLX=-.82;
   legRX=.14; legLX=-.14; kneeR=.18; kneeL=.15;
  }else if(archer){
   hipTurn=-.18; chestTurn=.34+sway*.04; headY=-.20;
   arX=-.66+breath*.03; arZ=-.18; elRX=-.36;
   alX=-.78; alY=.30; alZ=.24; elLX=-.86;
   legRX=.16; legLX=-.16; kneeR=.20; kneeL=.16;
  }else if(caster){
   y+=.035*breath; chestLean=-.04+breath*.035; chestTurn=-.14+sway*.05; headY=.14;
   arX=-.46+breath*.05; arZ=-.24; elRX=-.72;
   alX=-.58-breath*.10; alZ=.34+breath*.05; elLX=-.95+breath*.14;
   legRX=.08; legLX=-.10; kneeR=.14; kneeL=.18;
   capeTarget=.16+breath*.09;
  }else if(heavy){
   chestLean=.14+breath*.04; hipRoll=.035*sway;
   arX=-.22; arZ=-.30-breath*.04; elRX=-.55;
   alX=-.22; alZ=.30+breath*.04; elLX=-.55;
   kneeR=.24; kneeL=.24; y-=.03;
  }

  // ==================== CHARGING STANCE (HOLDING #atk FOR GUARD-BREAK) ====================
  if(e.charging&&state!=='attack'&&state!=='dodge'&&state!=='death'){
   const chg=clamp((e.chargeT||0)/.30);
   const vib=sin(t*42)*(.025*chg);
   y-=.14*chg;
   hipLean=.18*chg; chestLean=.14*chg;
   chestTurn=-.58*chg; headY=.50*chg; headX=-.18*chg;
   x+=vib;
   if(style==='brawler'){
    // Coiled Kamehameha / Bazooka power charge at right hip!
    arX=-.65*chg; arY=.55*chg; arZ=-.35*chg; elRX=-1.35*chg;
    alX=-.75*chg; alY=-.65*chg; alZ=.25*chg; elLX=-1.30*chg;
   }else if(style==='swordsman'){
    // Low Iaido draw crouch!
    y-=.06*chg;
    arX=.55*chg; arY=.42*chg; arZ=-.28*chg; elRX=-1.18*chg;
    alX=-.45*chg; alY=-.35*chg; alZ=.25*chg; elLX=-1.10*chg;
   }else{
    arX=-1.05*chg; arZ=-.36*chg; elRX=-1.22*chg;
    alX=-.85*chg; alZ=.36*chg; elLX=-1.15*chg;
   }
   kneeR=.58*chg; kneeL=.52*chg; legRX=-.24*chg; legLX=.24*chg;
   capeTarget+=.55*chg;
  }

  // ==================== ATHLETIC ANIME WALK & SPRINT ====================
  if(stride>.035&&!e.charging){
   const sp=stride;
   const bob=(run?.125:.058)*s*s*sp;
   const drop=run?-.075*sp:-.022*sp;
   x=.052*c*sp;
   y=bob+drop;
   hipRoll=.08*c*sp;
   hipTurn=-.22*s*sp;
   chestTurn=.34*s*sp;
   hipLean=(run?.22:.08)*sp;
   chestLean=(run?.28:.10)*sp;
   chestRoll=-.06*c*sp;
   headX=-(hipLean+chestLean)*.76;
   headY=-chestTurn*.62;

   const amp=(r.amp||.92)*sp*(run?1.18:.78);
   legRX=amp*s;
   legLX=-amp*s;
   const liftR=max(0,c), liftL=max(0,-c);
   const pushR=max(0,-s), pushL=max(0,s);
   kneeR=sp*((run?1.42:.88)*liftR + (run?.52:.26)*pushR + .10);
   kneeL=sp*((run?1.42:.88)*liftL + (run?.52:.26)*pushL + .10);

   if(run&&(style==='shinobi'||hero==='sasuke')){
    // Classic Anime Ninja Run: leaning low forward with BOTH arms swept straight back!
    hipLean=.34*sp; chestLean=.42*sp; headX=-.58*sp;
    arX=1.32+.12*sin(2*a)*sp; arZ=-.28; elRX=-.16; arY=-.15;
    alX=1.32-.12*sin(2*a)*sp; alZ=.28;  elLX=-.16; alY=.15;
   }else if(run&&hero==='zoro'){
    // Zoro Dual-Blade Sprint: both blades swept wide back
    hipLean=.28*sp; chestLean=.34*sp; headX=-.48*sp;
    arX=1.18+.14*s*sp; arZ=-.46; elRX=-.24;
    alX=1.12-.14*s*sp; alZ=.46;  elLX=-.24;
   }else if(run&&knight){
    arX=1.02+.20*s*sp; arZ=-.40; elRX=-.35; arY=-.32;
    alX=-.72-.32*s*sp; alZ=.20; elLX=-1.05; alY=.26;
   }else if(run&&caster){
    arX=.78+.18*s*sp; arZ=-.34; elRX=-.38;
    alX=-.55+.68*s*sp; alZ=.26; elLX=-1.12;
   }else if(archer){
    arX=-.52-.30*s*sp; elRX=-.48;
    alX=-.68+.46*s*sp; elLX=-1.02;
   }else{
    const swing=(run?1.08:.66)*sp;
    arX=-.18-swing*s; elRX=-.62-(run?.76:.38)*max(0,-s)*sp-.24*sp;
    alX=-.18+swing*s; elLX=-.62-(run?.76:.38)*max(0,s)*sp-.24*sp;
   }
   capeTarget=.18+sp*((run?1.18:.52)+.18*sin(2*a-.65));
   if(rat){y*=.58;hipLean=.09*c;hipTurn=.09*s}
  }else if(sitting){
   y-=.28;hipLean=.08;chestLean=.06;
   arX=-.72;elRX=-.58;alX=-.70;elLX=-.58;
   legRX=-1.18;legLX=-1.18;kneeR=1.15;kneeL=1.15;
  }

  // ==================== TROLL SHIELD GUARD POSTURE ====================
  if(e.kind==='m'&&e.st?.shield>0&&state!=='attack'&&state!=='wind'&&state!=='death'){
   y-=.06; chestLean=.18;
   arX=-1.08; arY=.48; arZ=-.16; elRX=-1.28;
   alX=-1.08; alY=-.48; alZ=.16; elLX=-1.28;
   kneeR=.38; kneeL=.38;
  }

  // ==================== WIND-UP TELEGRAPH ====================
  if(state==='wind'){
   const load=ease(1-e.wind.left/e.wind.time);
   y-=load*(rat?.06:.16); z-=load*.22;
   hipLean+=load*.16; chestLean-=load*.30;
   chestTurn-=load*.72; headY=load*.62; headX+=load*.14;
   arX-=load*2.35; elRX-=load*.72; arZ-=load*.32;
   alX-=load*(heavy?2.35:.72); elLX-=load*.58; alZ+=load*.32;
   kneeR+=load*.58; kneeL+=load*.52; legRX-=load*.25; legLX+=load*.22;
   capeTarget+=load*.46;
  }

  // ==================== HIGH-IMPACT ANIME COMBOS & SIGNATURE SKILLS ====================
  let fullSpin=0;
  if(state==='attack'){
   const u=clamp(1-e.at);
   const mob=e.kind==='m';
   const act=e.action||'basic';
   const step=e.comboStep||(e.chain===2?2:act==='echo'?4:1);

   const windEnd=mob?.19:.18;
   const hitEnd=mob?.40:.40;
   const prep=mob?1-ease(u/windEnd):ease(u/windEnd)*(1-ease((u-windEnd)/.12));
   const snap=easeOut((u-(mob?0:.14))/(hitEnd-(mob?0:.14)));
   const recov=ease((u-.70)/.30);
   const follow=snap*(1-recov);

   if(rat){
    y+=.18*sin(u*PI); z+=.28*follow; hipLean=.42*follow;
   }else if(!mob&&act==='kame'){
    // GOKU KAMEHAMEHA: Charge hands at right hip -> Blast BOTH palms straight forward!
    const ch=ease(u/.30)*(1-ease((u-.32)/.10));
    const bl=easeOut((u-.30)/.16)*(1-ease((u-.82)/.18));
    y-=.14*ch+.04*bl; z+=.22*bl-.12*ch;
    hipTurn=-.38*ch+.10*bl; chestTurn=-.68*ch+.06*bl; chestLean=.18*ch+.16*bl; headY=.55*ch;
    arX=-.55*ch-1.56*bl; arY=.52*ch+.18*bl; arZ=-.25*ch-.08*bl; elRX=-1.32*ch-.06*bl;
    alX=-.65*ch-1.56*bl; alY=-.62*ch-.18*bl; alZ=.25*ch+.08*bl; elLX=-1.28*ch-.06*bl;
    kneeR=.58*ch+.32*bl; kneeL=.52*ch+.24*bl; legRX=-.24*ch+.18*bl; legLX=.24*ch-.18*bl;
    capeTarget+=1.2*bl;
   }else if(!mob&&act==='ora'){
    // JOTARO ORA ORA / LUFFY GATLING: Blistering high-speed alternating dual-fist flurry!
    const flurry=sin(u*PI*9.0);
    const active=sin(clamp(u)*PI);
    y-=.06*active; z+=.18*active;
    chestLean=.18*active; chestTurn=.28*flurry*active; headY=-chestTurn*.6;
    if(hero==='jotaro'){
     // Jotaro cool JoJo point forward while Star Platinum unleashes Ora Ora!
     arX=-1.52*active; arY=.10; arZ=-.14; elRX=-.08;
     alX=.18; alY=-.18; alZ=.24; elLX=-.85;
     chestTurn=.42*active; headY=-.32*active;
    }else{
     arX=(-1.48+.52*flurry)*active; arZ=-.22; elRX=(-.12-.85*max(0,flurry))*active;
     alX=(-1.48-.52*flurry)*active; alZ=.22;  elLX=(-.12-.85*max(0,-flurry))*active;
    }
    legRX=.22*active; legLX=-.22*active; kneeR=.36*active; kneeL=.32*active;
    capeTarget+=.95*active;
   }else if(!mob&&act==='charged'){
    // GUARD-BREAK CHARGED HEAVY FINISHER (distinct per style!)
    const hop=sin(clamp((u-.08)/.55)*PI);
    y+=.22*hop-.14*prep; z+=.42*follow-.14*prep;
    if(style==='brawler'){
     // Double-Palm Shockwave / Dragon Bazooka!
     hipLean=.18*follow; chestLean=-.24*prep+.38*follow; chestTurn=-.55*prep+.15*follow;
     arX=-.65*prep-1.68*follow; arZ=-.45*prep-.18*follow; elRX=-1.35*prep-.06*follow;
     alX=-.65*prep-1.68*follow; alZ=.45*prep+.18*follow; elLX=-1.35*prep-.06*follow;
    }else if(style==='swordsman'){
     // Explosive 220° Iaido Horizon Slash!
     hipTurn=-.35*prep+.42*follow; chestTurn=-1.15*prep+1.35*follow; headY=-chestTurn*.72;
     chestLean=.22*prep+.28*follow;
     arX=-.85*prep-1.45*follow; arY=.95*prep-1.15*follow; arZ=-.35*prep-.95*follow; elRX=-1.15*prep-.08*follow;
     alX=-.45*prep-1.20*follow; alY=-.55*prep+.85*follow; alZ=.35*prep+.82*follow; elLX=-.95*prep-.12*follow;
     wepX=.55*follow;
    }else{
     // Rasengan / Heavy Overhead Slam!
     chestLean=-.28*prep+.46*follow; chestTurn=-.62*prep+.78*follow; headY=-chestTurn*.7;
     arX=-2.45*prep-1.45*follow; arZ=-.35*prep-.18*follow; elRX=-.95*prep-.08*follow;
     alX=-.55*prep+.65*follow; alZ=.42*follow; elLX=-.85*prep-.35*follow;
    }
    legRX=.38*follow; legLX=-.32*follow; kneeR=.52*prep+.34*follow; kneeL=.42*prep+.38*follow;
    capeTarget+=1.25*follow+.45*hop;
   }else if(!mob&&act==='dashStrike'){
    // HIGH-SPEED DASH-STRIKE: Flying Knee / Piercing Lunge!
    const hop=sin(clamp(u/.78)*PI);
    y+=.30*hop; z+=.48*follow;
    hipLean=.34*follow; chestLean=.38*follow; headX=-.42*follow;
    if(style==='brawler'){
     // Flying Knee + Straight Punch!
     chestTurn=-.45*prep+.68*follow; headY=-chestTurn*.65;
     legRX=-1.32*follow; kneeR=1.45*follow; legLX=.58*follow; kneeL=.42*follow;
     arX=-1.68*follow; arZ=-.22; elRX=-.10;
     alX=.72*follow; alZ=.42; elLX=-.85;
    }else{
     // Low Piercing Blade / Kunai Dash!
     chestTurn=-.65*prep+.92*follow; headY=-chestTurn*.72;
     arX=-1.52*follow; arY=-.25*follow; arZ=-.32*follow; elRX=-.08;
     alX=.85*follow; alZ=.52*follow; elLX=-.45;
     legRX=.42*follow; legLX=-.58*follow; kneeR=.45*follow; kneeL=.65*follow;
     wepX=.62*follow;
    }
    capeTarget+=1.45*follow;
   }else if(!mob&&style==='brawler'){
    // ==================== BRAWLER 4-HIT MARTIAL ARTS COMBO (GOKU / LUFFY / JOTARO) ====================
    if(step===1){
     // HIT 1: Snappy Right Straight Jab!
     y-=.06*prep; z+=.28*follow-.06*prep;
     hipTurn=-.26*prep+.32*follow; chestTurn=-.58*prep+.82*follow; headY=-chestTurn*.72;
     chestLean=.14*follow;
     arX=-.85*prep-1.62*follow; arY=.32*prep-.18*follow; arZ=-.22; elRX=-1.35*prep-.06*follow;
     alX=-.95; alZ=.30; elLX=-1.22;
     legRX=.28*follow; legLX=-.28*follow; kneeR=.38*follow; kneeL=.32*follow;
    }else if(step===2){
     // HIT 2: Heavy Left Rising Cross Hook!
     y-=.05*prep+.06*follow; z+=.30*follow-.06*prep;
     hipTurn=.30*prep-.34*follow; chestTurn=.74*prep-.96*follow; headY=-chestTurn*.72;
     chestLean=.18*prep-.14*follow;
     alX=-.55*prep-1.88*follow; alY=-.48*prep+.58*follow; alZ=.32*prep+.44*follow; elLX=-1.25*prep-.22*follow;
     arX=.32*follow; arZ=-.35; elRX=-1.05;
     legRX=-.24*follow; legLX=.32*follow; kneeR=.34*follow; kneeL=.38*follow;
    }else if(step===3){
     // HIT 3: High Anime Roundhouse Spinning Kick!
     const kick=sin(clamp((u-.10)/.68)*PI);
     fullSpin=TAU*easeOut(clamp((u-.10)/.62))*.5;
     y+=.22*kick; z+=.32*follow;
     hipRoll=-.42*kick; chestRoll=.28*kick; chestLean=-.26*kick;
     legRX=-1.65*kick; kneeR=.18*kick;
     legLX=.18*kick; kneeL=.24*kick;
     arX=-.45*kick; arZ=-.78*kick; elRX=-.75*kick;
     alX=-.65*kick; alZ=.78*kick; elLX=-.85*kick;
     capeTarget+=1.15*kick;
    }else{
     // HIT 4 (ECO): Rising Dragon Uppercut + Full 360° Aerial Spin!
     const leap=sin(clamp((u-.05)/.76)*PI);
     fullSpin=TAU*easeOut(clamp((u-.10)/.60));
     y+=.52*leap-.10*prep; z+=.34*follow-.10*prep;
     chestLean=-.28*prep+.24*follow; chestTurn=-.68*prep+.62*follow;
     arX=-.35*prep-2.85*follow; arZ=-.25*leap; elRX=-1.15*prep-.12*follow;
     alX=.62*follow; alZ=.58*leap; elLX=-.85;
     legRX=-.85*leap; kneeR=1.18*leap; legLX=.45*leap; kneeL=.42*leap;
     capeTarget+=1.48*leap;
    }
   }else if(!mob&&style==='swordsman'){
    // ==================== SWORDSMAN 4-HIT COMBO (ZORO / SASUKE) ====================
    if(step===1){
     // HIT 1: Wide Downward Diagonal Katana Slash!
     y-=.08*prep; z+=.28*follow-.10*prep;
     hipTurn=-.24*prep+.28*follow; chestTurn=-.88*prep+1.08*follow; headY=-chestTurn*.72;
     chestLean=-.18*prep+.34*follow;
     arX=-2.62*prep-.38*follow; arY=.52*prep-.72*follow; arZ=-.62*prep-.32*follow; elRX=-.92*prep-.10*follow;
     alX=-.42*prep+.48*follow; alZ=.42*follow; elLX=-.75;
     legRX=.34*follow; legLX=-.30*follow; kneeR=.42*prep+.32*follow; kneeL=.32*follow;
     wepX=.48*follow; capeTarget+=.78*follow;
    }else if(step===2){
     // HIT 2: Whip-Fast Reverse Rising Slash!
     y-=.08*prep+.04*follow; z+=.26*follow-.08*prep;
     hipTurn=.26*prep-.30*follow; chestTurn=.92*prep-1.12*follow; headY=-chestTurn*.74;
     chestLean=.22*prep-.20*follow;
     arX=-.28*prep-2.42*follow; arY=-.74*prep+.85*follow; arZ=-.14*prep-.76*follow; elRX=-.96*prep-.10*follow;
     alX=-1.45*follow; alZ=.55*follow; elLX=-.68;
     legRX=-.26*follow; legLX=.32*follow; kneeR=.36*follow; kneeL=.40*follow;
     wepX=-.40*follow; capeTarget+=.82*follow;
    }else if(step===3){
     // HIT 3: Explosive Twin-Arm X-Cross Cleave!
     y-=.12*prep+.10*follow; z+=.36*follow-.12*prep;
     chestLean=.14*prep+.32*follow; chestTurn=0;
     arX=-1.45*prep-1.35*follow; arY=.95*prep-1.15*follow; arZ=.45*prep-1.08*follow; elRX=-1.08*prep-.10*follow;
     alX=-1.45*prep-1.35*follow; alY=-.95*prep+1.15*follow; alZ=-.45*prep+1.08*follow; elLX=-1.08*prep-.10*follow;
     legRX=.36*follow; legLX=-.36*follow; kneeR=.52*prep+.38*follow; kneeL=.48*prep+.34*follow;
     wepX=.54*follow; capeTarget+=1.05*follow;
    }else{
     // HIT 4 (ECO): Full 360° Mid-Air Twin-Blade Cyclone!
     const leap=sin(clamp((u-.05)/.76)*PI);
     fullSpin=TAU*easeOut(clamp((u-.10)/.58));
     y+=.48*leap-.10*prep; z+=.34*follow-.12*prep;
     chestLean=.28*leap;
     arX=-1.42*leap; arZ=-1.28*leap; elRX=-.15;
     alX=-1.42*leap; alZ=1.28*leap; elLX=-.15;
     legRX=-.52*leap; legLX=.52*leap; kneeR=.92*leap; kneeL=.72*leap;
     wepX=.58*leap; capeTarget+=1.45*leap;
    }
   }else if(!mob&&style==='shinobi'){
    // ==================== SHINOBI 4-HIT COMBO (NARUTO) ====================
    if(step===1){
     // HIT 1: Quick Kunai Slash!
     y-=.06*prep; z+=.28*follow;
     chestTurn=-.72*prep+.92*follow; headY=-chestTurn*.7; chestLean=.22*follow;
     arX=-1.85*prep-.52*follow; arY=.42*prep-.62*follow; arZ=-.48*prep-.26*follow; elRX=-1.05*prep-.12*follow;
     alX=.35*follow; alZ=.38; elLX=-.82;
     legRX=.32*follow; legLX=-.28*follow; kneeR=.42*follow; kneeL=.36*follow;
    }else if(step===2){
     // HIT 2: Spinning Palm / Elbow Strike!
     y-=.05*prep; z+=.30*follow;
     chestTurn=.82*prep-1.02*follow; headY=-chestTurn*.72; chestLean=.20*follow;
     alX=-.48*prep-1.78*follow; alY=-.48*prep+.62*follow; alZ=.36*follow; elLX=-1.18*prep-.15*follow;
     arX=.55*follow; arZ=-.42; elRX=-.65;
     legRX=-.26*follow; legLX=.34*follow; kneeR=.38*follow; kneeL=.42*follow;
    }else if(step===3){
     // HIT 3: Acrobatic Shinobi High Kick!
     const kick=sin(clamp((u-.08)/.68)*PI);
     y+=.28*kick; z+=.34*follow;
     hipRoll=-.38*kick; chestLean=-.22*kick;
     legRX=-1.58*kick; kneeR=.22*kick; legLX=.24*kick; kneeL=.32*kick;
     arX=.78*kick; arZ=-.55*kick; alX=-.85*kick; alZ=.55*kick;
     capeTarget+=1.12*kick;
    }else{
     // HIT 4 (ECO): 360° Uzumaki Aerial Spin Finisher!
     const leap=sin(clamp((u-.05)/.76)*PI);
     fullSpin=TAU*easeOut(clamp((u-.10)/.58));
     y+=.50*leap-.10*prep; z+=.36*follow;
     chestLean=.34*follow;
     arX=-1.58*follow; arZ=-.35*leap; elRX=-.12;
     alX=.82*leap; alZ=.55*leap; elLX=-.65;
     legRX=-.68*leap; legLX=.54*leap; kneeR=1.08*leap; kneeL=.75*leap;
     capeTarget+=1.48*leap;
    }
   }else if(archer){
    const draw=ease(u/.34)*(1-ease((u-.42)/.15));
    const rel=easeOut((u-.42)/.20)*(1-ease((u-.72)/.28));
    hipTurn=-.22*draw; chestTurn=.88*draw+.36*rel; headY=-chestTurn*.88;
    chestLean=-.10*draw+.08*rel;
    arX=-1.52*draw-1.26*rel-.25*(1-draw-rel); arY=.20*draw; arZ=-.16; elRX=-.10;
    alX=-1.45*draw-.48*rel; alY=.58*draw; alZ=.46*draw+.64*rel; elLX=-1.52*draw-.42*rel;
    legRX=-.28*draw; legLX=.28*draw; kneeR=.38*draw; kneeL=.32*draw;
    capeTarget+=.52*rel;
   }else if(caster){
    const hop=sin(clamp((u-.12)/.68)*PI);
    y+=.24*hop; z+=.18*follow-.10*prep;
    chestLean=-.24*prep+.32*follow;
    chestTurn=-.46*prep+.58*follow; headY=-chestTurn*.72;
    arX=-2.42*prep-1.42*follow; arZ=-.46*prep-.26*follow; elRX=-.88*prep-.12*follow;
    alX=-.48*prep-1.65*follow; alZ=.28+.55*follow; elLX=-1.12*prep-.14*follow;
    kneeR=.36*prep+.24*hop; kneeL=.26*prep+.38*hop;
    capeTarget+=.82*follow+.42*hop;
   }else if(act==='echo'&&!mob){
    const leap=sin(clamp((u-.06)/.76)*PI);
    const spinU=easeOut(clamp((u-.12)/.58));
    fullSpin=TAU*spinU;
    y+=.46*leap-.10*prep; z+=.34*follow-.14*prep;
    hipLean=.22*follow; chestLean=-.26*prep+.42*follow; chestTurn=-.75*prep+.65*follow;
    headY=-.35*follow; headX=-.18*follow;
    arX=-1.48-1.15*prep+.62*follow; arY=.55*prep-.78*follow; arZ=-.92*leap-.38*follow; elRX=-.85*prep-.10*follow;
    alX=-.45*prep-1.15*follow; alZ=.55+.45*leap; elLX=-.85*prep-.35*follow;
    legRX=-.48*leap+.34*follow; legLX=.52*leap-.32*follow;
    kneeR=.95*leap+.32*follow; kneeL=.68*leap+.42*follow;
    wepX=.55*follow; capeTarget+=1.35*leap+.65*follow;
   }else if(act==='skill'&&!mob){
    const jump=sin(clamp((u-.10)/.56)*PI);
    y+=.30*jump-.12*prep; z+=.28*follow-.12*prep;
    chestLean=-.32*prep+.44*follow; chestTurn=-.52*prep+.64*follow; headY=-chestTurn*.7;
    arX=-2.98*prep-.35*follow; arZ=-.34*prep-.20*follow; elRX=-.85*prep-.10*follow;
    alX=-1.68*prep-.82*follow; alZ=.52*prep+.28*follow; elLX=-.72*prep-.52*follow;
    kneeR=.54*prep+.42*follow; kneeL=.42*prep+.32*follow;
    wepX=.58*follow; capeTarget+=1.05*follow+.35*jump;
   }else if(step===2&&!mob){
    y-=.09*prep; z+=.24*follow-.08*prep;
    hipTurn=.24*prep-.26*follow; chestLean=.20*prep-.22*follow;
    chestTurn=.88*prep-1.02*follow; headY=-chestTurn*.75;
    arX=-.35*prep-2.32*follow; arY=-.68*prep+.78*follow; arZ=-.14*prep-.72*follow; elRX=-.92*prep-.12*follow;
    alX=-.72*prep+.28*follow; alZ=.24+.42*follow; elLX=-.85;
    legRX=.30*follow; legLX=-.30*follow; kneeR=.42*prep+.26*follow; kneeL=.32*prep+.22*follow;
    wepX=-.36*follow; capeTarget+=.74*follow;
   }else{
    const pwr=heavy?1.22:1;
    y-=.08*prep; z+=.26*follow-.11*prep;
    hipTurn=-.22*prep+.26*follow; chestLean=-.20*prep+.32*follow;
    chestTurn=(-.82*prep+1.02*follow)*(role==='blacksmith'||heavy?.45:1)*pwr;
    headY=-chestTurn*.72;
    arX=-2.58*prep-.46*follow; arY=.46*prep-.68*follow; arZ=-.58*prep-.28*follow; elRX=-.92*prep-.12*follow;
    alX=heavy?arX:-.42*prep-.82*follow; alZ=heavy?-arZ:.24+.36*follow; elLX=heavy?elRX:-.82;
    legRX=-.32*prep+.36*follow; legLX=.28*prep-.28*follow;
    kneeR=.42*prep+.30*follow; kneeL=.32*prep+.32*follow;
    wepX=.44*follow; capeTarget+=.72*follow;
   }
  }

  // ==================== FLASH-STEP ANIME DODGE ====================
  else if(state==='dodge'){
   const u=clamp(e.dash.t/.28), hop=sin(u*PI);
   y=.08*hop-.20*(1-hop*.35); z=-.24*hop;
   hipLean=.44*hop; chestLean=.52*hop; hipRoll=.24*hop; headX=-.68*hop;
   arX=1.18*hop; arZ=-.42*hop; elRX=-.42*hop;
   alX=-1.28*hop; alZ=.34*hop; elLX=-1.05*hop;
   legRX=-.95*hop; legLX=.88*hop; kneeR=1.52*hop; kneeL=1.24*hop;
   capeTarget=1.55*hop;
  }

  // ==================== STUNNED ====================
  else if(state==='stun'){
   y=-.12; hipLean=.14; chestLean=.24;
   chestRoll=.18*sin(t*6.4); headX=.35; headY=.38*cos(t*5.2);
   arX=.16; arZ=-.24; elRX=-.38; alX=.16; alZ=.24; elLX=-.38;
   kneeR=.42; kneeL=.42;
  }

  // ==================== WEIGHTED ANIME DEATH COLLAPSE ====================
  else if(state==='death'){
   const u=clamp(this.stateTime/.66), fall=ease(u*1.38);
   const buckle=sin(clamp(u*2.4)*PI);
   const bounce=.115*sin(PI*clamp((u-.68)/.32));
   hipLean=(rat?0:1.54)*fall-bounce;
   hipRoll=(rat?1.52:.24)*fall;
   chestLean=.20*fall;
   z-=.26*fall; y+=fall*(rat?.124:.32)-.14*buckle*(1-fall)+bounce*.46;
   arX=.68*fall; arZ=-.60*fall; elRX=-.72*fall;
   alX=-.88*fall; alZ=.62*fall; elLX=-.78*fall;
   legRX=.42*fall; legLX=.24*fall;
   kneeR=.62*fall+.72*buckle*(1-fall); kneeL=.46*fall+.62*buckle*(1-fall);
   headX=.35*fall; capeTarget=-.20*fall;
  }

  // ==================== AIRBORNE JUGGLE TUMBLE (LAUNCHED ENEMIES!) ====================
  if(e._air&&e._air.y>0.06&&state!=='death'){
   const airF=min(1,e._air.y/1.2);
   hipLean=-.72*airF;
   chestLean=-.35*airF;
   hipRoll=.24*sin(t*9)*airF;
   headX=-.32*airF;
   arX=-1.45*airF; arZ=-.82*airF; elRX=-.45*airF;
   alX=-1.45*airF; alZ=.82*airF; elLX=-.45*airF;
   legRX=-.48*airF+.32*sin(t*14)*airF;
   legLX=-.48*airF-.32*sin(t*14)*airF;
   kneeR=.78*airF; kneeL=.78*airF;
  }

  // ==================== ARCANE MOUNT HOVER-SURFING POSE ====================
  if(e.mounted&&state!=='death'){
   const gl=min(1,speed/5.5);
   x=.02*sway; y=.02*breath; z=0;
   hipTurn=.52; hipLean=.12+gl*.16; hipRoll=-.05*sway;
   chestTurn=-.26; chestLean=.10+gl*.14; chestRoll=0;
   headX=-.14-gl*.14; headY=-.24; headZ=0;
   legRX=-.24; legLX=.26; kneeR=.44+gl*.18; kneeL=.40+gl*.18;
   arX=.32+gl*.45; arZ=-.56-gl*.14; elRX=-.42; arY=0;
   alX=-.46-gl*.22; alZ=.52+gl*.14; elLX=-.58; alY=0;
   capeTarget=.28+gl*1.12+.14*sin(t*5.5);
  }

  // ==================== HIT RECOIL WHIP-BACK ====================
  if(e.fl>0&&state!=='death'&&state!=='dodge'){
   const recoil=clamp(e.fl/.18);
   chestLean-=.42*recoil; chestRoll+=.22*recoil;
   headX-=.30*recoil; z-=.14*recoil;
   arZ-=.32*recoil; alZ+=.32*recoil; elRX-=.28*recoil; elLX-=.28*recoil;
   kneeR+=.28*recoil; kneeL+=.28*recoil;
   capeTarget+=.38*recoil;
  }

  // ==================== SPRING PHYSICS FOR CAPE & HAIR LOCKS ====================
  const stf=e.reduced?22:85, dmp=e.reduced?9:11.5;
  this.capeVel+=((capeTarget-this.capeVal)*stf - this.capeVel*dmp)*dt;
  this.capeVal=max(-.35,min(1.85,this.capeVal+this.capeVel*dt));

  const targetCapeYaw=-(hipTurn+chestTurn)*.45 - turnVel*.55;
  this.capeYawVel+=((targetCapeYaw-this.capeYaw)*65 - this.capeYawVel*10)*dt;
  this.capeYaw=max(-1.1,min(1.1,this.capeYaw+this.capeYawVel*dt));

  const lockTarget=.14+stride*.68+max(0,this.capeVal*.28);
  this.lockVel+=((lockTarget-this.lockVal)*75 - this.lockVel*10.5)*dt;
  this.lockVal=max(0,min(1.45,this.lockVal+this.lockVel*dt));

  // ==================== SMOOTH JOINT INTERPOLATION ====================
  const rate=['dodge','attack','damage'].includes(state)?42:20;
  const k=1-exp(-dt*rate);
  function pose(j,rx,ry,rz){
   if(!j)return;
   const rot=j.rotation;
   rot.set(blend(rot.x,rx,k),blend(rot.y,ry,k),blend(rot.z,rz,k));
  }

  const pos=r.unit.position;
  pos.set(blend(pos.x,x,k),blend(pos.y,y,k),blend(pos.z,z,k));

  if(r.chest){
   if(fullSpin>0){
    r.unit.rotation.set(blend(r.unit.rotation.x,hipLean,k),hipTurn+fullSpin,blend(r.unit.rotation.z,hipRoll,k));
   }else{
    if(Math.abs(r.unit.rotation.y)>PI)r.unit.rotation.y=((r.unit.rotation.y+PI)%TAU+TAU)%TAU-PI;
    pose(r.unit,hipLean,hipTurn,hipRoll);
   }
   pose(r.chest,chestLean,chestTurn,chestRoll);
  }else{
   pose(r.unit,hipLean+chestLean,hipTurn+chestTurn+fullSpin,hipRoll+chestRoll);
  }

  pose(r.head,headX,headY,headZ-(hipRoll+chestRoll)*.55);
  pose(r.armR,arX,arY,arZ);
  pose(r.armL,alX,alY,alZ);
  if(r.elbowR)pose(r.elbowR,elRX,elRY,0);
  if(r.elbowL)pose(r.elbowL,elLX,elLY,0);
  if(r.cape){
   if(r.frontSash){
    r.cape.rotation.set(-min(.26,max(-.08,this.capeVal*.16)),this.capeYaw*.5,(hipRoll+chestRoll)*.55+turnVel*.28);
   }else{
    r.cape.rotation.set(this.capeVal,this.capeYaw,(hipRoll+chestRoll)*.65+turnVel*.35);
   }
  }

  if(r.weapon){
   if(caster||archer){
    const totalArmR=arX+(r.elbowR?elRX:0);
    pose(r.weapon,-.62*totalArmR+.08,archer?-.966:0,(r.hip&&caster?.24:.15)-.12*arY);
   }else{
    pose(r.weapon,wepX,wepY,wepZ);
   }
  }

  if(r.locks)r.locks.forEach((j,i)=>{
   const side=i?1:-1;
   pose(j,this.lockVal+.09*damp*sin(t*3.0+i),this.capeYaw*.85,
     side*(.04+.05*breath)+damp*stride*.14*sin(a-.75)+turnVel*.28);
  });
  if(r.tail)pose(r.tail,.062+.075*sin(t*2.4),.35*stride*sin(a-.58)+.095*sin(t*2.4),0);
  if(r.tfAura?.visible)r.tfAura.userData.update?.(t);

  r.legs.forEach((j,i)=>{
   const isRight=i===0;
   const sign=rat?(j.userData.p?1:-1):(isRight?1:-1);
   const targetLeg=rat?(sign*(r.amp||1.25)*stride*s):(isRight?legRX:legLX);
   pose(j,targetLeg,0,-hipRoll*.72);
   const base=rat?.154:(r.hip??.62);
   const lift=max(0,-sign*c)*stride*(rat?.048:.085);
   j.position.y=blend(j.position.y,base+lift,k);
   if(r.knees&&r.knees[i])pose(r.knees[i],isRight?kneeR:kneeL,0,0);
  });
 }
}
function absSin(x){return Math.abs(sin(x))}
export const createAnimator=e=>e?.mesh?.userData?.r?new CharacterAnimator(e.mesh.userData.r):null;
export function updateEntityAnimation(e,dt){
 if(!e?.mesh?.userData?.r)return;
 e.animator??=createAnimator(e);
 e.animator.update(e,dt);
}
