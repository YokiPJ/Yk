import * as T from 'three';
import {gameState as g} from '../core/gameState.js';
const plane=(geo,color,opacity)=> {
 const m=new T.Mesh(geo,new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,depthWrite:false,opacity}));
 m.rotation.x=-Math.PI/2; return m;
};
export function removeMesh(root){
 root.removeFromParent();
 root.traverse(m=>{m.geometry?.dispose();m.material?.dispose()});
}
export function signal(mark){
 const group=new T.Group();
 group.position.set(mark.x,g.getHeightAt(mark.x,mark.z)+.092,mark.z);
 group.scale.setScalar(mark.radius);
 group.add(plane(new T.RingGeometry(.0001,1,48,8),0xcb142c,.3),
  plane(new T.RingGeometry(.94,1,48),0xff592e,.99),
  plane(new T.RingGeometry(.91,1,48),0xffebaa,.95));
 // Drape all rings over the walkable surface, including the expanding timer.
 for(const m of group.children){
  m.userData.xy=m.geometry.attributes.position.array.slice();
  contour(m,mark,1);
 }
 contour(group.children[2],mark,.01);
 // Keep the warning above translucent light ribbons, without drawing through actors.
 group.children.forEach((m,i)=>m.renderOrder=8+i);
 g.scene.add(group);mark.group=group;
}
function contour(mesh,w,k){
 const a=mesh.geometry.attributes.position,xy=mesh.userData.xy;
 for(let i=0;i<a.count;i++){
  const x=xy[i*3]*k,y=xy[i*3+1]*k;
  const height=g.getHeightAt(w.x+x*w.radius,w.z-y*w.radius);
  a.setXYZ(i,x,y,height-mesh.parent.position.y+.092);
 }
 a.needsUpdate=true;
 mesh.frustumCulled=false;
}
export function progress(mark){
 contour(mark.group.children[2],mark,Math.min(1,1-mark.left/mark.time));
}
export function interrupt(e){
 if(!e?.wind)return;
 removeMesh(e.wind.group);e.wind=null;
}
