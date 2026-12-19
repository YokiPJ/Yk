import * as T from 'three';
import {gameState} from '../core/gameState.js';
import {buildImprovedRig} from '../player/characterModels.js';
import {buildVillageHouseV6,buildForgeV6,bridge,cave,gateway,mirror,chest} from '../world/v6Architecture.js';
import {OBJECT_GEOMETRIES} from './procedural.js';
import {staticPaint} from './sculpt.js';

const names={
 knight:'Cavaleiro',ranger:'Paladino',mage:'Feiticeiro',druid:'Druida',
 blacksmith:'Bram, o Ferreiro',sage:'Yoki, o Olho-Parado',
 rat:'Rato',bandit:'Bandido',skeleton:'Esqueleto',troll:'Troll',orc:'Orc'
};
const props={
 well:'Poço',stall:'Banca rubra',stallTeal:'Banca verde',lantern:'Lanterna',flowerbed:'Floreira',sign:'Placas',
 fence:'Cerca',crop:'Plantação',barrel:'Barril',crate:'Caixote',lamp:'Lampião',
 pine:'Pinheiro',oak:'Macieira',dead:'Árvore seca',bush:'Arbusto',tuft:'Capim',flower:'Flores',
 rock:'Rocha',srock:'Pedra',cliff:'Cristais',log:'Tronco',wall:'Muralha',pillar:'Coluna',
 altar:'Altar',tent:'Tenda',torch:'Tocha',fire:'Fogueira'
};
const effects={lamp:'lamph',torch:'torchf',fire:'firef'};
function prop(key){
  const group=new T.Group();
  group.add(new T.Mesh(OBJECT_GEOMETRIES[key],staticPaint));
  if(effects[key])group.add(new T.Mesh(OBJECT_GEOMETRIES[effects[key]],new T.MeshBasicMaterial({color:0xffad37})));
  return group;
}
export function hero(role) {
  const config={
    knight:{skin:0xf0c8a0,hair:0x5a3b22},ranger:{skin:0xc58c5a,hair:0x1d1410},
    druid:{skin:0xf3d2b8,hair:0xb5471f},mage:{skin:0x91513b,hair:0x231937},
    blacksmith:{skin:0xc07850,hair:0x813018,scale:1.08},sage:{hair:null,scale:1.12},
    troll:{scale:1.52},orc:{scale:1.32}
  };
  return buildImprovedRig({role,...config[role]});
}
export function catalogue() {
  const entries=[];
  const add=(category,title,build)=>entries.push({category,title,build});
  for(const [role,title] of Object.entries(names))add(entries.length<6?'Personagens':'Monstros',title,()=>hero(role));
  for(const h of gameState.HO){
    const build=()=>buildVillageHouseV6({...h,x:0,z:0});
    const sample=build();
    add('Construções',sample.name,build);
    sample.traverse(m=>m.geometry?.dispose());
  }
  add('Construções','Ferraria de Bram',()=>{const g=buildForgeV6();g.position.set(0,0,0);return g});
  add('Construções','Portão de Vilarrubra',gateway);
  add('Construções','Ponte',bridge);
  add('Construções','Caverna Sombria',cave);
  add('Cenário','Espelho de Yoki',mirror);
  add('Cenário','Baú de tesouro',chest);
  for(const [key,title] of Object.entries(props))add('Cenário',title,()=>prop(key));
  return entries;
}
