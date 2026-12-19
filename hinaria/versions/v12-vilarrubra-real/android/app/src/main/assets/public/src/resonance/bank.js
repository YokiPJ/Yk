// Deterministic mono sources. The same patch is used by Web Audio and the WAV exporter.
export const RATE=32000;
const tau=2*Math.PI;
export const bank={};
function group(bus,patches){
 for(const [key,[label,patch]] of Object.entries(patches))bank[key]={bus,label,patch};
}
class Synth {
 constructor(seed){
  this.data=new Float32Array(RATE*3);
  this.n=0;this.seed=seed;
 }
 random(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296}
 // An exponential pitch sweep, optional phase modulation and a click-free release.
 tone(time,len,amp,f,end=f,mod=0,ratio=2.01,attack=.004){
  const a=Math.floor(time*RATE),n=Math.floor(len*RATE);
  let ph=0;
  for(let i=0;i<n;i++){
   const v=i/n,env=Math.min(1,i/(RATE*attack))*(1-v)**2;
   ph+=tau/RATE*f*(end/f)**(1-(1-v)**3);
   this.data[a+i]+=amp*env*Math.sin(ph+mod*(1-v)**3*Math.sin(ph*ratio));
  }
  this.n=Math.max(this.n,a+n);
 }
 // Moving band-pass noise, used for cloth, air, grit, sparks and impacts.
 air(time,len,amp,from,to,attack=.011,q=.85){
  const a=Math.floor(time*RATE),n=Math.floor(len*RATE);
  let y=0,z=0;
  for(let i=0;i<n;i++){
   const v=i/n,omega=tau/RATE*(from+(to-from)*v),alpha=Math.sin(omega)/(2*q);
   const b=alpha/(1+alpha),x=(this.random()*2-1),sample=b*x+y;
   y=2*Math.cos(omega)/(1+alpha)*sample+z;
   z=-b*x-(1-alpha)/(1+alpha)*sample;
   this.data[a+i]+=amp*Math.min(1,i/(RATE*attack))*(1-v)**1.7*sample;
  }
  this.n=Math.max(this.n,a+n);
 }
 bell(t,f,a=.32,d=.75){
  for(const [r,g,h] of [[1,1,1],[2.009,.32,.72],[3.94,.14,.45],[5.49,.08,.24]]){
   if(f*r>12000)continue;
   this.tone(t,d*h,a*g,f*r*1.003,f*r,.13,2.4,.005);
  }
 }
 run(notes,delay=.064,d=.64,a=.31,start=0){
  notes.forEach((hz,i)=>this.bell(start+i*delay,hz,a*(1-.045*i),d));
 }
 hit(t=0,f=162,a=.86){
  this.tone(t,.245,a,f,f*.29,1.32,1.6,.0018);
  this.air(t,.16,a*1.2,2400,162,.002);
  this.air(t+.012,.24,a,475,110,.003);
 }
 steel(t=0,f=720,a=.25){
  this.air(t,.124,.9,5900,1850,.002);
  [1,1.483,2.61,4.35].forEach((r,i)=>this.tone(t,.48-i*.059,a/(i+1),f*r,f*r*.975,.57,1.41,.001));
 }
 grit(t,n,len,f=5000){
  for(let i=0;i<n;i++){
   const v=this.random(),hz=f*(.44+.53*this.random());
   this.air(t+v*len,.021+.056*this.random(),(.37+.32*this.random())*(1-.6*v),hz,hz*.55,.001,2.5);
  }
 }
 blaze(t=0){
  this.air(t,.73,1.54,390,1170,.078);
  this.air(t+.06,.84,.77,1300,140,.081);
  this.tone(t,.64,.37,148,46,2.32,1.39,.064);
  this.grit(t+.03,28,.65);
 }
 ice(t=0){
  this.air(t,.32,.65,5800,1010,.008);
  this.grit(t,12,.24,7900);
  this.run([1175,1760,2349,1568],.031,.72,.17,t);
 }
 wind(t=0){
  this.air(t,.32,1.65,390,1930,.1,1.61);
  this.air(t+.068,.36,1.3,1480,207,.056);
 }
}
group('combat',{
 kn0:['Golpe brutal',s=>{s.wind();s.hit(.105,215);s.steel(.109,570);s.tone(.111,.45,.54,98,44)}],
 kn1:['Grito de guerra',s=>{s.hit();for(const h of [138,206,275,409])s.tone(.015,.89,.28,h*.79,h,1.48,2,.08);s.air(.04,.94,1,710,340,.12)}],
 kn2:['Escudo de ferro',s=>{s.steel(0,882);s.steel(.115,662);s.run([294,440,587],.054,1,.29,.09);s.air(.04,.6,.45,740,2810,.17)}],
 pa0:['Tiro certeiro',s=>{s.tone(0,.3,.65,413,124,1.6,3.13);s.air(.01,.195,1.8,900,5270,.03);s.hit(.126,281);s.bell(.16,1479,.18,.54)}],
 pa1:['Chuva de flechas',s=>{s.air(0,.61,.7,3600,740,.1);for(let i=0;i<9;i++){const t=i*.054;s.air(t,.124,.84,3850,700,.044,2.3);s.hit(t+.106,208+71*s.random(),.34)}}],
 pa2:['Passo veloz',s=>{s.wind();s.wind(.155);s.run([440,659,880,1318],.048,.55,.18);s.grit(.17,7,.28)}],
 so0:['Bola de fogo',s=>{s.tone(0,.26,.76,350,62,1.74,1.67);s.blaze();s.hit(.118,117)}],
 so1:['Explosão',s=>{s.air(0,.134,1.4,990,290,.054);s.hit(.056,182);s.blaze(.041);s.air(.11,1.12,2,232,110);s.tone(.072,1,.61,98,34);s.grit(.28,11,.58,2680)}],
 so2:['Fúria arcana',s=>{s.air(0,.7,.74,470,2412,.12);for(const hz of [147,220,349,587])s.tone(0,1.08,.26,hz*.49,hz,2.3,2.008,.097);s.run([1175,1046,880],.077,.62,.12,.18)}],
 dr0:['Raio de gelo',s=>{s.tone(0,.27,.31,1940,418,.84,1.99);s.air(0,.21,1,780,6320,.04);s.ice(.096);s.hit(.1,229,.63)}],
 dr1:['Cura',s=>{s.run([392,494,587,784,988],.088,1.15,.31);s.tone(0,1.26,.21,196,196,.33,2,.102);s.air(.012,.82,.2,1470,2600,.18)}],
 dr2:['Nova gélida',s=>{s.hit(0,138);s.air(0,.74,1.65,4770,350,.075);s.ice(.04);s.ice(.208);s.grit(.187,24,.54,8300)}],
 slash:['Corte',s=>{s.air(0,.21,1.5,540,3410,.045);s.steel(.074,1135,.11)}],
 bow:['Disparo',s=>{s.air(0,.212,1.27,3000,1510,.012);s.tone(0,.198,.38,386,124,2,3.13)}],
 ember:['Brasa',s=>{s.air(0,.29,1.41,370,1530,.043);s.tone(0,.32,.49,213,87,1.8,1.41);s.grit(.022,6,.21)}],
 frost:['Geada',s=>{s.air(0,.32,.82,3900,1223,.014);s.run([1397,1046],.037,.29,.18)}],
 impact:['Impacto',s=>s.hit()],
 finisher:['Eco',s=>{s.hit(0,201);s.steel(.02,789,.24);s.run([659,988,1318],.05,.56,.18,.079)}],
 critical:['Crítico',s=>{s.steel(0,1365,.19);s.hit(.016,243,.72);s.bell(.077,1568,.16,.39)}],
 dodge:['Esquiva',s=>{s.wind();s.grit(.03,6,.24,1920)}],
 perfect:['Esquiva perfeita',s=>{s.wind();s.run([988,1480,1976],.061,.63,.31)}],
 hurt:['Dano recebido',s=>{s.hit(0,204);s.air(.013,.39,1.34,1130,210);s.tone(.012,.32,.34,133,71,2,1.3)}],
 block:['Bloqueio',s=>{s.hit();s.steel(.008,965)}],
 replay:['Replay',s=>{s.air(0,.69,1.35,287,2400,.24);s.run([987,740,659,494,370],.068,.82,.24);s.bell(.396,988,.34,1.08)}],
 revive:['Retorno à praça',s=>{s.tone(0,.84,.42,196,49,1.8,2,.012);s.run([330,392,494,659],.123,1,.27,.28)}],
 defeat:['Inimigo derrotado',s=>{s.hit(0,135,.65);s.grit(.054,13,.33,2440);s.air(.063,.47,.77,756,100)}],
 warning:['Perigo',s=>{s.tone(0,.132,.48,387,442,.44);s.tone(.094,.25,.54,560,575,.44);s.air(.014,.32,.35,1250,740)}],
 rat:['Bote',s=>{s.air(0,.24,1.1,3070,750,.025);s.tone(0,.136,.2,1110,1870,1.41);s.tone(.088,.132,.19,1450,750,1.1)}],
 bandit:['Investida',s=>{s.wind();s.hit(.074,226,.5);s.steel(.082,554,.19)}],
 skeleton:['Corte sombrio',s=>{s.air(0,.31,1.2,3710,554,.03);for(let i=0;i<5;i++)s.tone(i*.04,.073,.37,552+410*s.random(),288,2.1,3.2)}],
 troll:['Abalo',s=>{s.hit(0,125);s.hit(.111,102);s.air(0,.75,2.46,290,89);s.grit(.076,17,.49,990)}],
 orc:['Ruptura',s=>{s.tone(0,.48,.65,123,57,4.32,1.43,.026);s.wind();s.hit(.09,153);s.steel(.108,395,.18)}]
});
group('ui',{
 click:['Selecionar',s=>{s.tone(0,.072,.23,650,410);s.air(0,.042,.45,3600,920,.002)}],
 open:['Abrir painel',s=>s.run([440,659],.059,.32,.27)],
 close:['Fechar painel',s=>s.run([588,392],.041,.238,.25)],
 start:['Iniciar jornada',s=>s.run([294,440,587,740,880],.076,1,.26)],
 target:['Fixar alvo',s=>{s.tone(0,.11,.3,466,294,.65);s.tone(.049,.085,.18,698,588)}],
 deny:['Ação indisponível',s=>s.tone(0,.159,.33,191,128,.62)],
 save:['Salvar',s=>s.run([740,988],.076,.34,.25)],
 quest:['Missão aceita',s=>s.run([392,587,784],.082,.68,.28)],
 reward:['Missão entregue',s=>s.run([523,659,784,1046],.094,1,.3)],
 discovery:['Descoberta',s=>{s.run([294,440,659,880],.107,.92,.28);s.air(0,.5,.39,480,2690,.12)}],
 chest:['Tesouro',s=>{s.hit(0,410,.4);s.run([1318,1760,2217,1760],.061,.47,.22,.094);s.grit(.14,13,.29)}],
 level:['Nível alcançado',s=>{s.run([294,370,440,587,740,880,1175],.071,1.12,.25);s.tone(.21,1.12,.26,147,147,.68,2,.12)}]
});
group('world',{
 grass:['Passo na relva',s=>{s.air(0,.135,1.1,591,321,.006);s.grit(0,7,.081,3800)}],
 stone:['Passo na pedra',s=>{s.hit(0,302,.56);s.air(0,.072,.49,2900,970,.004)}],
 wood:['Passo sobre madeira',s=>{s.tone(0,.118,.42,238,150,1.52);s.tone(.022,.103,.27,376,309);s.air(0,.093,.73,1100,552,.005)}],
 sand:['Passo na areia',s=>{s.air(0,.21,1.6,1470,366,.014);s.grit(0,11,.14,3800)}],
 forge:['Ferraria',s=>{s.steel(0,778,.33);s.hit(0,312,.65);s.bell(.011,1580,.09,.52)}],
 bird:['Pássaro dos campos',s=>{s.tone(0,.162,.16,1640,2490,.35,1.83,.041);s.tone(.14,.194,.11,2270,1590,.19,1.8,.034)}],
 drop:['Gota na caverna',s=>{s.tone(0,.173,.34,650,1673,.34);s.bell(.042,1170,.094,.38)}],
 leaves:['Folhagem',s=>{s.air(0,1.35,.41,1850,485,.32);s.grit(.07,33,.85,5990)}],
 stream:['Correnteza',s=>{s.air(0,1.85,1.1,836,1720,.46);s.air(.12,1.6,.94,2660,530,.43);s.grit(.17,27,1.04)}],
 cinder:['Fogo da forja',s=>{s.air(0,1.45,1.3,370,159,.35);s.grit(.04,17,.89,3380)}]
});
export function renderSound(key){
 const sound=bank[key];if(!sound)throw Error('Som desconhecido '+key);
 const s=new Synth([...key].reduce((v,c)=>((v*31+c.charCodeAt(0))>>>0),132));
 sound.patch(s);
 if(s.n>s.data.length)throw Error('Som excede o buffer');
 const pcm=s.data.slice(0,s.n);
 let peak=0;
 for(let i=0;i<pcm.length;i++){
  pcm[i]=Math.tanh(pcm[i]*1.25);
  peak=Math.max(peak,Math.abs(pcm[i]));
 }
 const scale=.82/Math.max(.38,peak);
 for(let i=0;i<pcm.length;i++)pcm[i]*=scale;
 return pcm;
}
