import {lstatSync, realpathSync, readdirSync} from 'node:fs';
import {join, extname} from 'node:path';
import {fileURLToPath} from 'node:url';

export const root = realpathSync(fileURLToPath(new URL('../',import.meta.url)));
export const mime = {
  '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8',
  '.js':'text/javascript; charset=utf-8', '.jpg':'image/jpeg', '.jpeg':'image/jpeg',
  '.png':'image/png', '.webp':'image/webp', '.avif':'image/avif', '.woff2':'font/woff2',
  '.wav':'audio/wav', '.ogg':'audio/ogg', '.mp3':'audio/mpeg', '.glb':'model/gltf-binary'
};
// Only the game's modules are executable. No generic JSON, source maps or project metadata.
export const required = [
  'index.html','vendor/three.module.js','vendor/LICENSE',
  ...[1,2,3].map(i=>'assets/ui/cover_0'+i+'.jpg'),
  ...Array.from({length:8},(_,i)=>'assets/ui/portrait_0'+(i+1)+'.jpg'),
  'src/assets/catalogue.js',
  'src/assets/procedural.js',
  'src/assets/sculpt.js',
  'src/assets/v6Environment.js',
  'src/combat/animeDuel.js',
  'src/combat/animePowers.js',
  'src/combat/combat.js',
  'src/combat/cues.js',
  'src/combat/dopamine.js',
  'src/combat/encounter.js',
  'src/combat/forgeAndElements.js',
  'src/combat/juice.js',
  'src/combat/progression.js',
  'src/combat/rhythm.js',
  'src/combat/seaProgression.js',
  'src/combat/tower.js',
  'src/combat/towerBalance.js',
  'src/combat/ultimate.js',
  'src/core/config.js',
  'src/core/gameState.js',
  'src/core/journey.js',
  'src/core/loop.js',
  'src/main.js',
  'src/npc/npc.js',
  'src/player/anime.js',
  'src/player/duo.js',
  'src/player/portraits.js',
  'src/player/characterAnimator.js',
  'src/player/characterModels.js',
  'src/player/controls.js',
  'src/player/player.js',
  'src/player/robloxCamera.js',
  'src/player/v6MeshBatching.js',
  'src/player/weaponModels.js',
  'src/quest/chronicles.js',
  'src/quest/questData.js',
  'src/quest/questSystem.js',
  'src/quest/questUI.js',
  'src/quest/quests.js',
  'src/resonance/audio.js',
  'src/resonance/bank.js',
  'src/resonance/brush.js',
  'src/resonance/effects.js',
  'src/resonance/music.js',
  'src/resonance/world.js',
  'src/ui/atlas.css',
  'src/ui/atlas.js',
  'src/ui/audition.js',
  'src/ui/battle.js',
  'src/ui/ecos.css',
  'src/ui/gallery.js',
  'src/ui/hud.js',
  'src/ui/journal.css',
  'src/ui/wardrobe.css',
  'src/ui/journey.css',
  'src/ui/menu.css',
  'src/ui/mobile.css',
  'src/ui/resonance.css',
  'src/ui/town.css',
  'src/ui/town.js',
  'src/world/capital.js',
  'src/world/livingWorld.js',
  'src/world/plaza.js',
  'src/world/realms.js',
  'src/world/residents.js',
  'src/world/royal.js',
  'src/world/scenery.js',
  'src/world/v6Architecture.js',
  'src/world/v6CollisionDebug.js',
  'src/world/water.js',
  'src/world/world.js',
];
const fixed = new Set(required);
const media = /^(?:assets\/(?:[\w-]+\/)*[\w-]+\.(?:png|jpe?g|webp|avif|wav|ogg|mp3|glb|woff2)|Sons_V10\/[\w-]+\/[\w-]+\.wav|Modelos_3D_V9\/[\w-]+\/[\w-]+\.glb)$/;
export function publicFile(key, base=root) {
  if (!fixed.has(key) && !media.test(key)) return null;
  let path = base;
  for (const part of key.split('/')) {
    path = join(path,part);
    const stat = lstatSync(path,{throwIfNoEntry:false});
    if (!stat || stat.isSymbolicLink()) return null;
    if (stat.isFile() && stat.nlink>1) return null;
  }
  return lstatSync(path).isFile() ? path : null;
}
export function* webFiles() {
  for(const key of required){
    const path=publicFile(key);
    if(!path)throw Error('Arquivo local obrigatório ausente ou inseguro '+key);
    yield {key,path};
  }
  function* scan(dir){
    const full=join(root,dir);
    if(!lstatSync(full,{throwIfNoEntry:false})?.isDirectory())return;
    for(const entry of readdirSync(full,{withFileTypes:true})){
      if(entry.isSymbolicLink() || entry.name.startsWith('.'))continue;
      const key=dir+'/'+entry.name;
      if(entry.isDirectory())yield* scan(key);
      else if(!fixed.has(key) && entry.isFile() && mime[extname(key)]){
        const path=publicFile(key);
        if(path)yield {key,path};
      }
    }
  }
  for(const dir of ['assets','Sons_V10','Modelos_3D_V9'])yield* scan(dir);
}
