import {initAudition} from './audition.js';
/**
 * Living Vilarrubra Real 3D Title Screen + Galeria 3D (Shared WebGL Context, 100% Offline)
 * - Renders the live Vilarrubra Real 3D scene (houses, cherry blossoms, water, windmill, Skydome)
 * - Asymmetric framing: hero stands on the right 68% of the screen, unobstructed by the left sidebar
 * - 8 interactive heroes (4 Classes + 4 Sessão Anime) with reactive sky/lighting & live 3D transformations
 * - Seamless zoom-in transition into Vilarrubra when pressing Jogar / Continuar
 */
import * as T from 'three';
import {gameState as g} from '../core/gameState.js';
import {catalogue,hero} from '../assets/catalogue.js';
import {staticPaint,pi} from '../assets/sculpt.js';
import {OBJECT_GEOMETRIES} from '../assets/procedural.js';
import {travelers,travelerRig} from '../player/anime.js';
import {applyTransformToRig} from '../combat/animePowers.js';
import {updateEntityAnimation} from '../player/characterAnimator.js';
import {updateWorld} from '../world/world.js';
import {syncCoverSky} from '../world/livingWorld.js';
import {Brush} from '../resonance/brush.js';
import {cue} from '../resonance/audio.js';

const id=name=>document.getElementById(name);
const shared=new Set(Object.values(OBJECT_GEOMETRIES));
const entity=mesh=>({mesh,kind:'p',hp:10,x:0,z:0,spd:0,at:0,fl:0,action:'basic'});

const COVER_HEROES=[
  {key:'kn',     type:'class', role:'knight', name:'Cavaleiro',  col:0xffd24a, sfx:'kn0', fx:'sparks',
   mood:{dusk:.82, night:.08, clouds:.34, rim:0xffe2a0, tint:0xff9c4a, sunX:-.26, sunY:.14},
   line:'Cavaleiro · Lâmina solar, escudos e contra-ataques brutais'},
  {key:'pa',     type:'class', role:'ranger', name:'Paladino',   col:0x6df5c6, sfx:'pa2', fx:'petals',
   mood:{dusk:.22, night:.02, clouds:.26, rim:0x9effdb, tint:0x76e8c8, sunX:.28,  sunY:.42},
   line:'Paladino · Flechas perfurantes, mobilidade extrema e Chuva Divina'},
  {key:'so',     type:'class', role:'mage',   name:'Feiticeiro', col:0xff7a45, sfx:'so0', fx:'embers',
   mood:{dusk:.88, night:.36, clouds:.52, rim:0xc47cff, tint:0x9b4dff, sunX:-.38, sunY:.08},
   line:'Feiticeiro · Explosões arcanas, meteoros e Fúria do Eclipse'},
  {key:'dr',     type:'class', role:'druid',  name:'Druida',     col:0x6be2ff, sfx:'dr0', fx:'snow',
   mood:{dusk:.25, night:.68, clouds:.30, rim:0x78e8ff, tint:0x3a88e0, sunX:.35,  sunY:-.18},
   line:'Druida · Raios glaciais, cura ancestral e Zero Absoluto'},
  {key:'naruto', type:'anime', id:'naruto', tf:'kcm',   name:'Naruto', col:0xff9b2e, sfx:'pa2', fx:'embers',
   mood:{dusk:.92, night:.10, clouds:.36, rim:0xffb84d, tint:0xff7b24, sunX:-.18, sunY:.12},
   line:'Naruto Uzumaki · Rasengan, Kage Bunshin e Modo Kurama (clique de novo p/ transformar)'},
  {key:'luffy',  type:'anime', id:'luffy',  tf:'gear5', name:'Luffy',  col:0xff4252, sfx:'kn0', fx:'petals',
   mood:{dusk:.18, night:.02, clouds:.28, rim:0xffe4a8, tint:0x5ce0ff, sunX:.22,  sunY:.48},
   line:'Monkey D. Luffy · Red Hawk, Gomu Gatling e Gear 5 (clique de novo p/ transformar)'},
  {key:'goku',   type:'anime', id:'goku',   tf:'ssj',   name:'Goku',   col:0xffe14a, sfx:'dr0', fx:'sparks',
   mood:{dusk:.72, night:.12, clouds:.38, rim:0xffe454, tint:0xffc83d, sunX:-.10, sunY:.22},
   line:'Son Goku · Kamehameha, Teletransporte e Super Saiyajin (clique de novo p/ transformar)'},
  {key:'zoro',   type:'anime', id:'zoro',   tf:'asura', name:'Zoro',   col:0x49e07c, sfx:'kn1', fx:'asura',
   mood:{dusk:.50, night:.62, clouds:.48, rim:0x5eff96, tint:0x2b7a52, sunX:-.42, sunY:-.10},
   line:'Roronoa Zoro · Oni Giri, Tatsumaki e Rei do Inferno (clique de novo p/ transformar)'},
  {key:'sasuke', type:'anime', id:'sasuke', tf:'susanoo', name:'Sasuke', col:0xa855f7, sfx:'dr0', fx:'asura',
   mood:{dusk:.62, night:.58, clouds:.44, rim:0xc084fc, tint:0x4c1d95, sunX:-.34, sunY:-.08},
   line:'Sasuke Uchiha · Chidori, Amaterasu e Susanoo 3D (clique de novo p/ transformar)'},
  {key:'jotaro', type:'anime', id:'jotaro', tf:'starplatinum', name:'Jotaro', col:0x818cf8, sfx:'kn0', fx:'sparks',
   mood:{dusk:.45, night:.70, clouds:.36, rim:0x38bdf8, tint:0x1e1b4b, sunX:.30, sunY:-.16},
   line:'Jotaro Kujo · Star Finger, Ora Ora Rush e Star Platinum: The World (clique de novo)'},
];

function release(group){
  const mats=new Set();
  group.traverse(m=>{
    if(!m.isMesh || m.name==='Sombra')return;
    if(!shared.has(m.geometry))m.geometry.dispose();
    if(m.material!==staticPaint && !m.userData?.sharedMat)mats.add(m.material);
  });
  mats.forEach(m=>m.dispose());
}
function lighting(scene){
  scene.add(new T.HemisphereLight(0xfff5fb,0x7d65a8,1.72));
  const key=new T.DirectionalLight(0xffe1ad,2.28);
  key.position.set(-4,7,5);scene.add(key);
  const edge=new T.DirectionalLight(0x7dd8ff,2.35);
  edge.position.set(3,4.5,-6);scene.add(edge);
  const warm=new T.DirectionalLight(0xff9b5e,1.15);
  warm.position.set(5,2.5,3);scene.add(warm);
}
function podium(radius){
  const stage=new T.Group();
  for(const [y,r,h,c] of [[-.152,1,.095,0x261f39],[-.084,.988,.045,0xc59452],[-.033,.95,.065,0x534667]]){
    const tier=new T.Mesh(new T.CylinderGeometry(radius*r,radius*r,h,48),new T.MeshLambertMaterial({color:c}));
    tier.position.y=y;stage.add(tier);
  }
  return stage;
}

export function initGallery(){
  const renderer=g.renderer, canvas=renderer.domElement, cover=id('cover'), slot=id('cv');
  const menu=id('showroom'), stage=id('modelStage'), choice=id('modelChoice');
  const scene=new T.Scene();
  const titleCam=new T.PerspectiveCamera(42,1,.1,140);
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,50);
  lighting(scene);

  const demo=initAudition(lighting,podium,release);
  scene.add(podium(1.26));
  const pivot=new T.Group();scene.add(pivot);

  // Live Vilarrubra Real Showcase Spot (right on the scenic central avenue facing south, with palace & cherry trees behind!)
  const stageX=34.0, stageZ=35.0;
  const stageY=g.getHeightAt(stageX,stageZ);
  const showcaseRoot=new T.Group();
  showcaseRoot.name='CapaVilarrubra';
  showcaseRoot.position.set(stageX,stageY,stageZ);
  g.scene.add(showcaseRoot);

  // Hide real player mesh while Title Screen owns Vilarrubra's plaza
  if(g.P?.mesh)g.P.mesh.visible=false;

  // Lightweight Brush inside live g.scene for reactive hero aura & floating cherry petals/sparks/snow
  const titleFX=new Brush(g.scene,(x,z)=>g.getHeightAt(x,z));

  const heroCache=new Map();
  let activeEnt=null;
  let focusedHero=0;
  let previewTransformed=false;
  let burstTimer=0;
  let parX=0,parY=0,curParX=0,curParY=0;
  let exiting=false, exitT=0, exitDone=null;

  function buildCoverHero(spec){
    if(heroCache.has(spec.key))return heroCache.get(spec.key);
    let mesh;
    if(spec.type==='anime'){
      const v=travelers.find(t=>t.id===spec.id);
      mesh=travelerRig(v,'knight',0);
    }else{
      mesh=hero(spec.role);
    }
    mesh.rotation.y=.18;
    const ent=entity(mesh);
    ent.x=stageX;ent.z=stageZ;
    heroCache.set(spec.key,ent);
    return ent;
  }

  const spotlightEl=id('heroSpotlight');
  const pillBox=id('rosterPills');
  const pills=pillBox?[...pillBox.querySelectorAll('button[data-hero]')]:[];

  function selectHero(idx,playFx=true){
    const spec=COVER_HEROES[idx]||COVER_HEROES[0];
    const same=idx===focusedHero && activeEnt;
    if(same && spec.type==='anime' && playFx){
      previewTransformed=!previewTransformed;
    }else{
      focusedHero=idx;
      previewTransformed=false;
    }

    const nextEnt=buildCoverHero(spec);
    if(activeEnt && activeEnt!==nextEnt){
      showcaseRoot.remove(activeEnt.mesh);
    }
    if(nextEnt.mesh.parent!==showcaseRoot){
      showcaseRoot.add(nextEnt.mesh);
    }
    activeEnt=nextEnt;

    if(spec.type==='anime'){
      applyTransformToRig(activeEnt.mesh.userData.r, previewTransformed?spec.tf:null);
    }

    pills.forEach((b,i)=>{
      b.setAttribute('aria-pressed',String(i===focusedHero));
      b.classList.toggle('tf-on',i===focusedHero && previewTransformed);
    });
    if(spotlightEl){
      spotlightEl.textContent=previewTransformed
        ? `${spec.name} · TRANSFORMAÇÃO ATIVA! (clique novamente para voltar à base)`
        : spec.line;
    }
    if(playFx){
      activeEnt.at=1;activeEnt.action='echo';
      burstTimer=.85;
      if(spec.sfx)cue(spec.sfx,null,.42);
    }
  }

  pills.forEach((b,i)=>{
    b.onclick=()=>selectHero(i,true);
  });
  selectHero(0,false);

  // Seamless zoom-in transition hook called by journey.js on Play / Continue
  g._enterFromCover=(onDone)=>{
    if(exiting)return;
    exiting=true;
    exitT=0;
    exitDone=onDone;
    cover.classList.add('exiting');
    cue('start',null,.55);
  };

  const onMove=e=>{
    if(!cover.isConnected||menu.open||demo.dialog.open||exiting)return;
    parX=(e.clientX/Math.max(1,innerWidth)-.5)*2;
    parY=(e.clientY/Math.max(1,innerHeight)-.5)*2;
  };
  addEventListener('pointermove',onMove,{passive:true});

  let entry, show, anim, list, angle, pitch, zoom, actor, drag, elapsed=0;
  let previous=0, frameHandle, titleTime=0, cleaned=false;

  function cleanupCover(){
    if(cleaned)return;
    cleaned=true;
    delete g._enterFromCover;
    removeEventListener('pointermove',onMove);
    g.scene.remove(showcaseRoot);
    for(const ent of heroCache.values())release(ent.mesh);
    heroCache.clear();
    titleFX.dispose();
    demo.dispose();
    release(scene);
    if(g.P?.mesh)g.P.mesh.visible=true;
    id('wrap').append(canvas);
    renderer.setSize(innerWidth,innerHeight,false);
  }

  function load(index){
    if(show){pivot.remove(show);release(show)}
    index=(index+list.length)%list.length;
    choice.value=String(index);entry=list[index];
    id('modelCategory').textContent=entry.category+'   ·   '+(index+1)+' / '+list.length;
    show=entry.build();
    actor=show.userData.r?entity(show):null;
    if(actor)actor.mesh.userData.r.sit=false;
    anim=id('modelAnim');anim.hidden=!actor;anim.value='idle';
    const box=new T.Box3().setFromObject(show), size=box.getSize(new T.Vector3());
    const k=2.26/Math.max(size.y,Math.hypot(size.x,size.z)*.87);
    const center=box.getCenter(new T.Vector3());
    show.position.set(-center.x*k,-box.min.y*k,-center.z*k);
    show.scale.multiplyScalar(k);pivot.add(show);
    angle=actor?-.3:-.54;pitch=actor?.147:.312;zoom=1;elapsed=0;
    id('modelZoom').value=1;
  }

  function paintCoverFX(t){
    titleFX.begin(titleCam);
    const spec=COVER_HEROES[focusedHero]||COVER_HEROES[0];
    const col=spec.col;
    // 1. Subtle glowing ground ring beneath hero on Vilarrubra's stones
    titleFX.arc(stageX,stageZ,.06,.78,.026,col,.68,t*1.6,pi*1.6,0,28,true,true);
    if(previewTransformed){
      titleFX.arc(stageX,stageZ,.09,.96,.020,0xffffff,.55,-t*2.4,pi*1.3,0,24,true,true);
    }
    // 2. Hero switch / transform burst
    if(burstTimer>0){
      const u=1-burstTimer/.85, fade=1-u;
      titleFX.ring(stageX,stageY+1.0,stageZ,.35+1.45*u,.08*fade,col,fade,.32,-.24,24,true);
      titleFX.pillar(stageX,stageZ,.40*fade,3.4*Math.sin(u*pi),col,0xffffff,fade*.52,t*4);
      titleFX.star(stageX,stageY+1.15,stageZ,.62*fade,col,fade);
    }
    // 3. Reactive ambient particles floating across Vilarrubra Real
    const mode=spec.fx;
    for(let i=0;i<22;i++){
      const ph=(t*.16+i*.193)%1;
      const ang=i*2.399+t*.12;
      const rad=1.1+(i%6)*.95;
      const px=stageX+Math.cos(ang)*rad;
      const pz=stageZ+Math.sin(ang)*rad-1.2;
      const a=Math.sin(ph*pi)*.78;
      if(mode==='petals'){
        const py=stageY+4.4*(1-ph)+.25;
        titleFX.diamond(px+Math.sin(t*1.8+i)*.42,py,pz,.072,.042,i%3?0xffa8c8:0xffd8e8,a,t*2.2+i,true);
      }else if(mode==='snow'){
        const py=stageY+4.6*(1-ph)+.2;
        titleFX.diamond(px+Math.sin(t*1.4+i)*.35,py,pz,.055,.055,0xd8f8ff,a,t*1.5+i,true);
      }else if(mode==='embers'){
        const py=stageY+.25+ph*4.0;
        titleFX.diamond(px,py,pz,.048,.095,i%2?0xff7a2b:0xffe478,a,0,true);
      }else if(mode==='asura'){
        const py=stageY+.25+ph*3.8;
        titleFX.diamond(px,py,pz,.050,.105,i%2?0x49f084:0xc874ff,a,0,true);
      }else{
        const py=stageY+.25+ph*4.0;
        titleFX.diamond(px,py,pz,.050,.085,i%2?0xffe48a:0x8ef2ff,a,0,true);
      }
    }
    titleFX.end();
  }

  function frame(now){
    if(!cover.isConnected){
      cleanupCover();
      return;
    }
    frameHandle=requestAnimationFrame(frame);
    const open=menu.open, preview=demo.dialog.open;
    if(document.hidden || now-previous<(open||preview||exiting?16:24))return;
    const dt=Math.min(.05,(now-previous)/1000); previous=now;
    const viewport=preview?demo.stage:open?stage:slot, width=viewport.clientWidth, height=viewport.clientHeight;
    if(!width||!height)return;
    if(canvas.parentElement!==viewport)viewport.append(canvas);
    if(canvas.width!==Math.floor(width*renderer.getPixelRatio())||canvas.height!==Math.floor(height*renderer.getPixelRatio()))renderer.setSize(width,height,false);
    if(preview){demo.frame(dt,width,height);return}

    const ratio=width/height;
    if(open){
      const h=Math.max(1.716,1.48/ratio)/zoom;
      camera.top=h;camera.bottom=-h;camera.left=-h*ratio;camera.right=h*ratio;camera.updateProjectionMatrix();
      elapsed+=dt;
      pivot.rotation.y=angle;
      if(actor){
        const u=elapsed%1.65, mode=anim.value;
        actor.hp=mode==='fall'&&u<1.12?0:10;
        actor.spd=mode==='run'?4.4:mode==='walk'?2:0;
        actor.fl=mode==='hit'?Math.max(0,.18-u):0;
        actor.dash=mode==='dash'&&u<.28?{t:u}:null;
        actor.wind=mode==='wind'&&u<.8?{time:.8,left:.8-u}:null;
        actor.st={stun:mode==='stun'};
        actor.action=mode==='echo'?'echo':'basic';
        actor.at=['cast','echo'].includes(mode)?Math.max(0,1-u/(mode==='cast'?.41:.53)):0;
        updateEntityAnimation(actor,dt);
      }
      const blades=show.getObjectByName('Velas');
      if(blades)blades.rotation.z+=dt*.42;
      const lid=show.getObjectByName('Tampa');
      if(lid)lid.rotation.x=-.666*(1-Math.cos(elapsed*1.9));
      const y=1.04;
      camera.position.set(0,y+12*Math.sin(pitch),12*Math.cos(pitch));camera.lookAt(0,y,0);
      renderer.render(scene,camera);
    }else{
      titleTime+=dt;
      g.t+=dt;
      if(burstTimer>0)burstTimer=Math.max(0,burstTimer-dt);

      // Animate the REAL living Vilarrubra Real world (water ripples, windmill, forge smoke, royal banners, residents!)
      updateWorld(dt);

      if(activeEnt){
        activeEnt.at=Math.max(0,activeEnt.at-dt*1.55);
        updateEntityAnimation(activeEnt,dt);
      }

      const reduced=g.reduce;
      curParX+=((reduced?0:parX)-curParX)*Math.min(1,dt*4.2);
      curParY+=((reduced?0:parY)-curParY)*Math.min(1,dt*4.2);

      // Smooth zoom-in curve during exit transition
      let zoomK=0;
      if(exiting){
        exitT+=dt;
        const p=Math.min(1,exitT/.58);
        zoomK=p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2;
        if(p>=1){
          const done=exitDone;
          exitDone=null;
          cleanupCover();
          if(done)done();
          return;
        }
      }

      const wideDesktop=width>860 && ratio>1.1;
      const portrait=ratio<.92;
      // Asymmetric framing on desktop: push camera target slightly left so the hero stands elegantly on the right 65%!
      const sideShift=wideDesktop ? -1.05*(1-zoomK) : 0;
      const baseDist=portrait ? 6.4 : wideDesktop ? 5.6 : 5.9;
      const dist=baseDist - zoomK*2.0;
      const camY=stageY + (portrait ? 2.15 : 1.92) + zoomK*1.15 - curParY*.16;
      const lookY=stageY + (portrait ? 0.92 : 1.24) + zoomK*.18;
      const sway=reduced ? 0 : Math.sin(titleTime*.36)*.55*(1-zoomK);

      titleCam.aspect=ratio;
      titleCam.fov=portrait ? 48 : 42;
      titleCam.updateProjectionMatrix();
      titleCam.position.set(stageX + sideShift + sway + curParX*.45, camY, stageZ + dist);
      titleCam.lookAt(stageX + sideShift*.88, lookY, stageZ - 1.2);

      const spec=COVER_HEROES[focusedHero]||COVER_HEROES[0];
      syncCoverSky(titleCam.position, spec.mood, titleTime, dt);
      paintCoverFX(titleTime);
      renderer.render(g.scene, titleCam);
    }
  }

  id('gallery').onclick=()=>{
    if(!list){
      list=catalogue();
      let group;
      list.forEach((e,i)=>{
        if(group?.label!==e.category){
          group=document.createElement('optgroup');group.label=e.category;choice.append(group);
        }
        group.append(new Option(e.title,i));
      });
    }
    menu.showModal();load(Number(choice.value)||0);
  };
  choice.onchange=()=>load(Number(choice.value));
  id('previousModel').onclick=()=>load(Number(choice.value)-1);
  id('nextModel').onclick=()=>load(Number(choice.value)+1);
  id('modelZoom').oninput=e=>{zoom=Number(e.target.value)};
  id('modelAnim').onchange=()=>{elapsed=0};
  id('closeModels').onclick=()=>menu.close();
  menu.onclose=()=>{drag=null;slot.append(canvas)};
  menu.onkeydown=e=>{
    if(e.target.tagName==='SELECT'||e.target.tagName==='INPUT')return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight')load(Number(choice.value)+(e.key==='ArrowLeft'?-1:1));
  };
  stage.onpointerdown=e=>{stage.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]};
  stage.onpointermove=e=>{
    if(!drag)return;
    angle+=(e.clientX-drag[0])*.012;
    pitch=Math.max(-.08,Math.min(1.3,pitch+(e.clientY-drag[1])*.008));
    drag=[e.clientX,e.clientY];
  };
  stage.onlostpointercapture=stage.onpointerup=stage.onpointercancel=()=>{drag=null};
  stage.onwheel=e=>{e.preventDefault();zoom=Math.min(2.2,Math.max(.62,zoom-e.deltaY*.0015));id('modelZoom').value=zoom};
  id('gallery').disabled=false;
  frameHandle=requestAnimationFrame(frame);

  // Restore the game viewport synchronously if #cover is removed directly.
  const observer=new MutationObserver(()=>{
    if(cover.isConnected)return;
    observer.disconnect();cancelAnimationFrame(frameHandle);cleanupCover();
  });
  observer.observe(document.body,{childList:true});
}
