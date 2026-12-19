/** Stylized anime RPG weapons & off-hand gear in hand-local coordinates. */
import { Form, sides, pi } from '../assets/sculpt.js';
const gold=0xffca57, wood=0x6e3738, rim=0x381d30, steel=0x7692b8, light=0xebfbff, darkSteel=0x394b6b;

export function accessories(role, hand, off) {
  if(role==='knight'||role==='bandit'||role==='skeleton'){
    const c=role==='skeleton'?0x68ffe5:role==='knight'?0x68e4ff:0xff7b3d;
    const isKnight=role==='knight', length=role==='bandit'?.64:isKnight?1.16:.96;
    // Wrapped grip, sculpted pommel gem & sleek winged anime crossguard
    hand.rod(wood,[0,0,-.22],[0,0,.17],.028,.026,12)
      .cyl(gold,0,0,-.22,.044,.036,.06,12,pi/2)
      .gem(c,0,0,-.26,.036,.036,.048)
      .box(gold,0,0,.14,.072,isKnight?.30:.25,.052);
    // Sleek double-beveled anime longsword blade with luminous fuller spine
    for(const s of sides){
      const wBase=isKnight?.076:.064, wMid=isKnight?.054:.046;
      const p=[0,s*wBase,.175], e=[0,s*wMid,length], tip=[0,0,length+.26];
      for(const k of sides){
        const a=[k*.032,0,.16], b=[k*.018,0,length];
        const color=k*s>0?light:steel;
        if(k*s>0)hand.quad(color,p,e,b,a).tri(color,e,tip,b);
        else hand.quad(color,a,b,e,p).tri(color,b,tip,e);
      }
      // Winged guard filigree & glowing core gem
      hand.gem(gold,0,s*(isKnight?.17:.135),.15,.032,.068,.040,s*.24)
        .gem(c,0,s*.13,.15,.022,.042,.036)
        .rod(c,[s*.034,0,.22],[s*.020,0,length*.92],.009,.003,8);
    }
    if(isKnight){
      // Compact Heater Shield angled cleanly on the outer forearm
      off.gem(gold,0,0,.045,.26,.34,.075,0,8)
        .gem(0x213654,0,0,.076,.225,.30,.058,0,8)
        .gem(0xc42d49,0,0,.108,.155,.23,.046,0,6)
        .gem(gold,0,0,.148,.115,.155,.030)
        .gem(0x63e4ff,0,0,.174,.058,.095,.022);
      for(const s of sides){
        off.gem(gold,s*.165,.015,.126,.024,.056,.016,s*.18);
        off.gem(0xffeeb0,s*.115,-.135,.122,.018,.042,.014,-s*.25);
      }
    }
  } else if(role==='ranger') {
    // Sleek anime recurve wind-bow with luminous limbs & nocked energy arrow
    for(const s of sides){
      const path=[[0,0,0],[0,.21*s,.055],[.015,.41*s,-.015],[0,.58*s,-.21],[0,.66*s,-.17]];
      for(let i=0;i<4;i++)hand.rod(i%2?gold:wood,path[i],path[i+1],.044-i*.005,.038-i*.005,12);
      hand.rod(0xfff1c7,path[3],[0,0,-.24],.0065,.0065,6);
      hand.gem(0x7cf7c9,.005,s*.27,.065,.055,.135,.028,.45*s);
      hand.gem(gold,0,s*.64,-.175,.026,.058,.024,s*.4);
    }
    // Luminous readied arrow across grip
    hand.rod(0xfff4cf,[.025,0,-.24],[.025,0,.46],.011,.009,8)
      .gem(0x88ffda,.025,0,.49,.028,.038,.095);
  } else if(['mage','druid','sage'].includes(role)){
    const magic=role==='druid'?0x5fffe4:role==='sage'?0x8cff9f:0xff8942;
    const accent=role==='druid'?0x9ef7ff:role==='sage'?0xfff29e:0xffdf75;
    // Ornate anime catalyst staff with orbiting crescent rings & floating crystal
    hand.rod(wood,[0,-.60,0],[0,.70,0],.028,.044,14)
      .cyl(gold,0,.58,0,.066,.058,.16,14)
      .cyl(gold,0,-.56,0,.048,.03,.12,12)
      .gem(magic,0,-.64,0,.045,.085,.045);
    for(const s of sides){
      hand.rod(gold,[0,.64,0],[.17*s,.82,0],.042,.024,10)
        .rod(gold,[s*.17,.82,0],[s*.14,.99,0],.025,.004,10);
      if(role==='druid')hand.gem(0x68d452,s*.12,.66,.032,.058,.135,.04,-s*.9);
    }
    hand.ring(gold,0,.92,0,.19,.018,.35,.4,20)
      .gem(magic,0,.92,0,.105,.195,.10,0,6)
      .gem(accent,-.012,.96,.088,.036,.075,.024);
  } else if(role==='blacksmith'){
    hand.rod(wood,[0,0,-.20],[0,0,.40],.034,.042,12)
      .cyl(gold,0,0,-.20,.048,.042,.06,12,pi/2)
      .box(darkSteel,0,0,.37,.19,.34,.185);
    for(const s of sides)hand.box(steel,0,s*.162,.37,.20,.068,.192);
    hand.gem(gold,.10,0,.37,.04,.068,.062);
  } else if(role==='orc'){
    hand.rod(wood,[0,0,-.26],[0,0,.88],.044,.05,12)
      .cyl(gold,0,0,-.26,.065,.05,.08,12,pi/2)
      .box(0x402f45,0,0,.70,.15,.26,.24);
    for(const s of sides){
      hand.rod(gold,[0,0,.70],[0,s*.30,.70],.088,.12,10)
        .gem(steel,0,s*.32,.695,.086,.145,.30)
        .gem(light,0,s*.41,.695,.055,.056,.34);
    }
  }
}
