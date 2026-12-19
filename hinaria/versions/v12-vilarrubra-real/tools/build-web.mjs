import {copyFileSync,existsSync,mkdirSync,mkdtempSync,readFileSync,renameSync,rmSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {webFiles,root} from './web-assets.mjs';

const out=join(root,'www'), files=[...webFiles()];
const stage=mkdtempSync(join(root,'.web-'));
const old=stage+'-old';
try {
  for(const {key,path} of files){
    if(key==='index.html' || key.endsWith('.css')){
      const text=readFileSync(path,'utf8');
      if(/https?:\/\/|(?:src|href)\s*=\s*["']?\/\/|url\(\s*["']?\/\//i.test(text))throw Error('Dependência externa em '+key);
    }
    const dest=join(stage,key);
    mkdirSync(dirname(dest),{recursive:true});
    copyFileSync(path,dest);
  }
  if(existsSync(out))renameSync(out,old);
  try{renameSync(stage,out)}
  catch(error){
    if(existsSync(old))renameSync(old,out);
    throw error;
  }
  if(existsSync(old))rmSync(old,{recursive:true});
}finally{
  if(existsSync(stage))rmSync(stage,{recursive:true});
}
console.log('WebView offline pronta em '+out+' ('+files.length+' arquivos)');
