/** Vilarrubra Real. All coordinates refer to tile centres, north is -Z. */
export const OFFSET=40;
export const districts=[
 ['Praça do Sol',34,35,'Chafariz real e Paço do Relógio'],
 ['Cidadela',34,15,'Palácio das Sete Torres e alameda dos ciprestes'],
 ['Jardim de Yoki',14,15,'Observatório, espelho e jardim das cerejeiras'],
 ['Alameda das Artes',56,15,'Capela dos Vitrais e casas de tecelões'],
 ['Mercado das Cores',14,35,'Bancas, pátio do poço e galeria dos mercadores'],
 ['Ferraria de Bram',40,29,'Armaduras e serviços do ferreiro'],
 ['Cais das Lanternas',52,34,'Canal, barcos e pontes de madeira'],
 ['Pomares do Oeste',14,55,'Moinhos, campos de trigo e pomares'],
 ['Bairro das Rosas',34,55,'Estalagens e jardins do sul'],
 ['Portão dos Campos',63,55,'Saída leste para os campos e as ruínas'],
 ['Portão da Floresta',57,63,'Saída sul para a floresta e a costa']
];
export const cityBridges=[14,21,34,45,55];
const {PI}=Math;
export function layCapital(g){
 const {W}=g;
 // Keep the V11 continent intact outside its former village, offset to make room.
 const grid=v=>Array.from({length:W},()=>new Uint8Array(W).fill(v));
 const ground=grid(3),block=grid(1),zone=grid(3);
 const span=W-OFFSET;
 for(let x=0;x<span;x++)for(let z=0;z<span;z++){
  if(x<26&&z<26)continue;
  const u=x+OFFSET,v=z+OFFSET;
  ground[u][v]=g.G[x][z];block[u][v]=g.B[x][z];zone[u][v]=g.ZN[x][z];
 }
 const shift=o=>({...o,x:o.x+OFFSET,z:o.z+OFFSET});
 g.OB=g.OB.filter(o=>Math.round(o.x)>=26||Math.round(o.z)>=26).map(shift);
 g.BRG=g.BRG.map(({x0,x1,z0,z1})=>({x0:x0+OFFSET,x1:x1+OFFSET,z0:z0+OFFSET,z1:z1+OFFSET}));
 g.CH=g.CH.map(shift);
 g.LM=g.LM.map((l,i)=>i<3?{...l,x:[34,40,14][i],z:[35,29,15][i]}:shift(l));
 for(const [n,x,z] of districts.slice(1))if(!g.LM.some(l=>l.x===x&&l.z===z))g.LM.push({n,x,z,r:3.3,f:0});
 const homes=g.HO.filter(h=>!h.district).map(shift);
 const town=g.town={homes:[],buildings:[],walls:[],towers:[],gates:[],walks:[],lights:[],beds:[]};
 g.B=block;g.G=ground;g.ZN=zone;
 function area(x1,z1,x2,z2,f){for(let x=x1;x<=x2;x++)for(let z=z1;z<=z2;z++)f(x,z)}
 function pavement(a,b,c,d){area(a,b,c,d,(x,z)=>ground[x][z]=2)}
 function occupy(a,b,c,d){
  area(a,b,c,d,(x,z)=>{if(block[x][z])throw Error('Sobreposição em '+x+' / '+z);block[x][z]=1});
 }
 function prop(t,x,z,s=1,r=0,solid=false){
  if(solid)occupy(Math.round(x),Math.round(z),Math.round(x),Math.round(z));
  g.OB.push({t,x,z,r,s,nb:1});
 }
 area(4,4,65,65,(x,z)=>{zone[x][z]=0;block[x][z]=0;ground[x][z]=0});
 // Travertine boulevards, connecting alleys and the four civic squares.
 for(const [x,w] of [[6,0],[14,1],[24,1],[34,2],[44,1],[46,0],[52,0],[56,1],[63,0]])pavement(x-w,5,x+w,64);
 for(const [z,w] of [[6,0],[14,1],[21,1],[34,2],[45,1],[55,1],[63,0]])pavement(5,z-w,64,z+w);
 for(const x of [14,34,56])for(const z of [14,34,55])pavement(x-3,z-3,x+3,z+3);
 pavement(27,27,42,40);pavement(8,26,21,41);pavement(28,10,40,18);
 pavement(55,54,58,65);pavement(56,54,65,56);
 for(const z of [45,55])pavement(62,z-1,65,z+1);
 for(const x of [45,57])pavement(x-1,62,x+1,65);
 // A canal with continuous towpaths. The bridge mesh and passable deck use the same span.
 area(48,5,50,64,(x,z)=>{
  const deck=cityBridges.some(v=>Math.abs(v-z)<=1);
  ground[x][z]=deck?4:3;block[x][z]=+!deck;
 });
 for(const x of [47,51])pavement(x,5,x,64);
 // The countryside still has its original monster spawns and quest targets.
 for(const [x,z,vertical] of [[65,45,1],[65,55,1],[45,65,0],[57,65,0]]){
  town.gates.push({x,z,vertical});
  for(let i=1;i<=4;i++)for(let j=-1;j<=1;j++){
   const u=x+(vertical?i:j),v=z+(vertical?j:i);
   if(ground[u][v]===3)continue;
   ground[u][v]=1;block[u][v]=0;zone[u][v]=1;
   g.OB=g.OB.filter(o=>Math.round(o.x)!==u||Math.round(o.z)!==v);
  }
 }
 for(const vertical of [0,1])for(const edge of [4,65]){
  for(let j=4;j<=65;j++){
   const x=vertical?edge:j,z=vertical?j:edge;
   if(edge===65&&(Math.abs(j-45)<=2||Math.abs(j-(vertical?55:57))<=2)){
    if(j===43||j===47||Math.abs(j-(vertical?55:57))===2)block[x][z]=1;
    continue;
   }
   block[x][z]=1;
   if(!vertical||j!==4&&j!==65){
    if([4,14,24,34,54,65].includes(j)&&!(edge===65&&j===54))
      town.towers.push({x,z,corner:j===4||j===65});
    else town.walls.push({x,z,vertical});
   }
  }
 }
 const house=(x,z,district='western cottages',r=0,variant=0)=>{
  const w=district==='south tavern'||district==='chapel'?5:3,d=3;
  const a=(r%2?d:w)>>1,b=(r%2?w:d)>>1;
  occupy(x-a,z-b,x+a,z+b);
  const dx=[0,1,0,-1][r],dz=[1,0,-1,0][r];
  const h={x,z,w,d,district,church:district==='chapel',r:r*PI/2,variant,door:[x+dx*2,z+dz*2]};
  town.homes.push(h);
  for(let i=2;i<=3;i++)ground[x+dx*i][z+dz*i]=2;
 };
 function civic(type,x,z,a,b){
  occupy(x-a,z-b,x+a,z+b);town.buildings.push({type,x,z,a,b});
 }
 civic('palace',34,9,6,3);
 civic('hall',34,25,3,2);
 civic('forge',40,26,1,1);
 civic('fountain',34,31,1,1);
 civic('observatory',14,9,3,2);
 civic('belfry',56,9,3,2);
 civic('garden',34,52,2,1);
 civic('fountain',56,31,1,1);
 for(const o of town.walls)prop('rampart',o.x,o.z,1,o.vertical?PI/2:0);
 // The academy, cathedral close and royal lawns.
 for(const [x,z,key,r] of [[8,9,3],[20,9,2],[8,18,0,2],[20,18,3,2],[27,17,5,1],[41,17,5,3],
 [54,18,2,2],[61,18,0,2],[61,9,3],[44,9,3],[25,9,5],
 [28,26,4],[27,39,0,1],[41,39,3,3],[29,43,1,2],[39,43,2,2],
 [9,25,0],[15,25,1],[21,25,3],[9,42,4,2],[15,42,2,2],[20,42,0,2],
 [55,25,2],[61,25,3],[61,31,0],[55,40,1,2],[61,40,3,2],
 [9,49,5],[19,49,5],[9,60,0,2],[19,60,0,2],
 [27,49,2],[41,49,1],[27,60,0,2],[34,60,1,2],[41,60,3,2],
 [54,49,3],[61,49,4],[53,60,2,2],[61,60,0,2]]){
  const style=['western cottages','south tavern','artisan quarter','eastern workshop','smith quarter','western farm'][key];
  house(x,z,style,r,(x+z)%5);
 }
 house(26,32,'chapel',1);
 // Keep one representative of each historic design in the collection.
 g.HO=[...new Map(town.homes.map(h=>[h.district,h])).values(),...homes];
 for(const z of [29,38])for(const x of [9,12,17,20]){
  occupy(x,z,x+1,z);prop((x+z)%2?'stall':'stallTeal',x+.5,z,1,z===29?0:PI);
  for(const k of [0,1])prop(k?'crate':'barrel',x+k,z+(z===29?-1:1),.81,0,true);
 }
 prop('well',14,32,1.15,0,true);
 for(const z of [27,41,50,62])for(const x of [46,52]){
  prop('barrel',x,z,.86,0,true);prop('crate',x,z+1,.77,.12,true);
 }
 for(const x of [8,10,12,16,18,20])for(const z of [52,57]){
  for(let i=0;i<3;i++)prop('crop',x-1+i,z,.91);
 }
 for(const [x,z] of [[8,54],[11,54],[17,54],[20,54],[8,56],[11,56],[17,56],[20,56]])prop('oak',x,z,.82,0,true);
 for(const [x,z] of [[10,13],[18,13],[10,17],[18,17],[29,15],[39,15],[29,19],[39,19],[30,29],[38,29],
 [29,38],[39,38],[30,48],[38,48],[30,54],[38,54],[30,57],[38,57],[59,13],[53,13],[59,37],[53,37]]){
  prop(x===10||x===18||z>=48?'blossom':'cypress',x,z,1,0,true);
  town.beds.push([x,z]);
  for(const d of [-1,1])prop('flowerbed',x+d*.72,z+.42,.66,d*.4);
 }
 for(const x of [11,17,31,37,53,59])for(const z of [11,19,30,37,47,58]){
  if(!block[x][z]&&!town.homes.some(h=>h.door[0]===x&&h.door[1]===z)){
   prop('lantern',x,z);town.lights.push([x,z]);
  }
 }
 for(const z of cityBridges)for(const x of [47,51])for(const d of [-2,2])prop('lantern',x,z+d,.9);
 for(const x of [28,40])for(const z of [31,37])prop('pennant',x,z,1,0,true);
 for(const x of [30,38])for(const z of [13,17,23,33,36,52]){
  if(!block[x][z])prop('flowerbed',x,z,.97);
 }
 for(const z of [7,12,17,25,30,39,43,49,52,58,62])for(const x of [5,64]){
  if(!block[x][z])prop('cypress',x,z,.9,0,true);
 }
 for(const [x,z,r] of [[28,33,1],[40,33,-1],[28,35,1],[40,35,-1],[31,15,1],[37,15,-1],[31,52,1],[37,52,-1]])prop('bench',x,z,1,r*PI/2,true);
 for(const [x,z] of [[11,20],[22,32],[22,36],[16,45],[54,20],[52,37],[26,53],[59,55],[55,62],[43,31]])prop('sign',x,z);
 // Keep the promenades shaded and the gate lanes open.
 for(const [x,z] of [[8,31],[21,31],[8,37],[21,37],[26,12],[42,12],[29,23],[39,23],
 [7,47],[22,47],[7,61],[22,61],[18,23],[9,22],[59,23],[53,27],[53,43],[59,43],
 [30,39],[38,39],[16,8],[42,20],[61,14],[25,57],[43,57],[53,52],[61,52],
 [46,12],[46,17],[46,24],[46,31],[46,37],[46,47],[46,54],[46,59]]){
  if(block[x][z]||town.homes.some(h=>h.door[0]===x&&h.door[1]===z))continue;
  prop(x===46?'cypress':z===39||x===21||x===8?'blossom':'oak',x,z,.82,0,true);town.beds.push([x,z]);
 }
 for(const x of [29,39])for(const z of [32,36])prop('flowerbed',x,z,1.37);
 for(const x of [30,38])for(const z of [30,31,37])if(!block[x][z])prop('bush',x,z,.83);
 for(const [x,z] of [[31,23],[37,23],[31,42],[37,42],[26,50],[42,50],[14,10],[11,31],[17,31],[11,37],[17,37],[53,30],[59,30]]){
  if(!block[x][z])prop('flowerbed',x,z,1);
 }
 // Plant soft verges only in unoccupied soil.
 let seed=18;const rnd=()=> (seed=seed*16807%2147483647)/2147483647;
 for(let x=6;x<=63;x++)for(let z=6;z<=63;z++)if(!block[x][z]&&!ground[x][z]&&rnd()<.27)
   prop(rnd()<.45?'flower':'tuft',x+rnd()-.5,z+rnd()-.5,.81+rnd()*.24);
}
