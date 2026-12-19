import { spawnSync } from 'node:child_process';
import { existsSync, copyFileSync, mkdirSync } from 'node:fs';
import { resolve, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const android=join(root,'android');
const win=process.platform === 'win32';
const gradlew=join(android,win?'gradlew.bat':'gradlew');
if (!existsSync(gradlew)) {
  console.error('Falta android/gradlew. Use npm run android:add na primeira vez.');
  process.exit(1);
}
// Fixed wrapper name relative to cwd also handles a project path containing spaces.
const r=spawnSync(win?'cmd.exe':gradlew,win?['/d','/c','gradlew.bat','assembleDebug']:['assembleDebug'],{
  cwd:android,stdio:'inherit'
});
if (r.error) throw r.error;
if (r.status!==0) process.exit(r.status||1);
const apk=join(android,'app','build','outputs','apk','debug','app-debug.apk');
if (!existsSync(apk)) throw new Error('Gradle terminou sem encontrar app-debug.apk');
const target=join(root,'APK_GERADO','HINARIA_V12_DEBUG.apk');
mkdirSync(dirname(target),{recursive:true});
copyFileSync(apk,target);
console.log('APK criado em: '+target);
