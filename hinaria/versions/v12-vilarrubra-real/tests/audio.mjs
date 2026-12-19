import assert from 'node:assert/strict';
import {gameState as g} from '../src/core/gameState.js';
import {enableSound, cue, mix, updateListener} from '../src/resonance/audio.js';

const sources=[];
let context;
const param=()=>({value:0,cancelScheduledValues(){},setTargetAtTime(value,t,fade){
  this.value=value;
  this.fade=fade;
}});
class Node {
  connect(node){this.output=node;return node}
  disconnect(){this.output=null}
}
class Context {
  constructor(){context=this;this.currentTime=1;this.sampleRate=22050}
  createGain(){return Object.assign(new Node(),{gain:param()})}
  createStereoPanner(){return Object.assign(new Node(),{pan:param()})}
  createConvolver(){return new Node()}
  createDynamicsCompressor(){
    return Object.assign(new Node(),{threshold:param(),knee:param(),ratio:param(),attack:param(),release:param()});
  }
  createBuffer(){return {copyToChannel(){},getChannelData:()=>new Float32Array(1)}}
  createBufferSource(){
    return Object.assign(new Node(),{playbackRate:param(),start(){sources.push(this)},stop(t){this.end=t}});
  }
}
globalThis.window={AudioContext:Context,requestIdleCallback(){}};
globalThis.AudioContext=Context;
globalThis.document={hidden:false};
g.P={x:0,z:0};g.yaw=0;g.sound=true;
enableSound();
const source={x:3,z:0};
cue('stream',source);
const gain=sources[0].output.gain,pan=sources[0].output.output.pan;
const initial=gain.value;
assert.ok(pan.value>0);
g.yaw=Math.PI;source.x=10;context.currentTime+=.1;
updateListener();
assert.ok(pan.value<0 && pan.fade>0 && gain.value<initial);
for(let i=0;i<28;i++){context.currentTime+=.05;cue('leaves',null,.5)}
assert.equal(sources.length,20);
cue('impact',g.P);
assert.equal(sources.length,21);
assert.ok(sources.some(s=>s.end>context.currentTime && s.output.gain.value===0 && s.output.gain.fade>0));
for(const name of ['warning','perfect','level','reward'])cue(name,g.P);
assert.equal(sources.length,25);
g.sound=false;
mix();
for(const s of sources){
 assert.ok(s.end>context.currentTime);
 assert.equal(s.output.gain.value,0);
 s.onended();
 assert.equal(s.output,null);
}
console.log('OK • Panorâmica, atenuação, reserva de alertas, liberação suave e silêncio.');
