/** Hinária V12 • Sculpted solids, smooth anime normals, cel-shading & inverted-hull outlines. */
import * as T from 'three';

const cache = new Map();
function shape(key, make) {
  if (!cache.has(key)) {
    const g = make();
    cache.set(key, g.index ? g.toNonIndexed() : g);
  }
  return cache.get(key);
}
const up = new T.Vector3(0,1,0);
const v = new T.Vector3(), shade = new T.Color(), mat = new T.Matrix4();
const q = new T.Quaternion(), a = new T.Vector3(), b = new T.Vector3();
export const paint = () => new T.MeshLambertMaterial({vertexColors:true});
export const staticPaint = paint();
export const pi = Math.PI;
export const sides = [-1,1];
export function tint(c, s) {return new T.Color(c).multiplyScalar(s).getHex()}
export function joint(parent,name,x=0,y=0,z=0) {
  const g = new T.Group(); g.name=name; g.position.set(x,y,z); parent.add(g); return g;
}

/**
 * Crisp Anime Cel-Shading Shader (Genshin / Guilty Gear inspired).
 * Preserves .emissive, .color, .map, vertexColors, Three.js lights and fog natively.
 */
export function animePaint({ map = null, color = 0xffffff, vertexColors = !map, side = T.FrontSide, face = false, emissive = 0x000000 } = {}) {
  const m = new T.MeshLambertMaterial({
    map,
    color,
    vertexColors,
    side,
    emissive,
  });
  const cacheKey = face ? 'hinaria-anime-cel-face-v2' : 'hinaria-anime-cel-body-v2';
  m.customProgramCacheKey = () => cacheKey;
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      'vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;',
      `
      vec3 viewDir = normalize( vViewPosition );
      float ndv = clamp( dot( normal, viewDir ), 0.0, 1.0 );
      vec3 safeAlb = max( diffuseColor.rgb, vec3( 0.025 ) );
      float directLum = dot( reflectedLight.directDiffuse / safeAlb, vec3( 0.299, 0.587, 0.114 ) );
      float indLum = dot( reflectedLight.indirectDiffuse / safeAlb, vec3( 0.299, 0.587, 0.114 ) );
      float totalLum = directLum + indLum * 0.22;

      // High-contrast 2-step anime cel ramp with vivid cool-violet shadows & warm sunlit highlights
      float band1 = smoothstep( ${face ? '0.14, 0.24' : '0.28, 0.34'}, totalLum );
      float band2 = smoothstep( ${face ? '0.82, 0.94' : '0.68, 0.78'}, totalLum );

      vec3 shadowTint = ${face ? 'vec3( 0.87, 0.79, 0.88 )' : 'vec3( 0.50, 0.43, 0.68 )'};
      vec3 midTint    = ${face ? 'vec3( 1.05, 1.02, 1.01 )' : 'vec3( 1.02, 0.99, 1.04 )'};
      vec3 brightTint = ${face ? 'vec3( 1.12, 1.09, 1.06 )' : 'vec3( 1.24, 1.18, 1.10 )'};

      vec3 celCol = mix( diffuseColor.rgb * shadowTint, diffuseColor.rgb * midTint, band1 );
      celCol = mix( celCol, diffuseColor.rgb * brightTint, band2 * ${face ? '0.40' : '0.85'} );

      // Sharp anime specular halo (hair ring & armor metallic pop)
      vec3 halfDir = normalize( normalize( vec3( 0.42, 0.80, 0.42 ) ) + viewDir );
      float spec = smoothstep( 0.88, 0.93, max( dot( normal, halfDir ), 0.0 ) );
      celCol += mix( diffuseColor.rgb, vec3( 1.0, 0.97, 0.90 ), 0.5 ) * spec * ${face ? '0.03' : '0.34'};

      // Bright anime rim light along silhouettes
      float rim = pow( 1.0 - ndv, 2.7 ) * smoothstep( 0.08, 0.48, totalLum + 0.14 );
      vec3 rimHue = mix( vec3( 0.55, 0.88, 1.0 ), vec3( 1.0, 0.92, 0.74 ), band1 );
      celCol += rimHue * rim * ${face ? '0.16' : '0.46'};

      vec3 outgoingLight = celCol + totalEmissiveRadiance;
      `
    );
  };
  return m;
}

// Shared inverted-hull anime ink outline material (1 dark cel-ink pass for true anime lineart!)
const outlineMatCache = new Map();
function getOutlineMaterial(color = 0x170e24) {
  if (!outlineMatCache.has(color)) {
    const m = new T.MeshBasicMaterial({ color, side: T.BackSide });
    m.userData.g = true; // Exclude from damage emissive tinting
    outlineMatCache.set(color, m);
  }
  return outlineMatCache.get(color);
}

/**
 * Create a clean smooth-normal extruded inverted-hull anime ink outline as a child mesh.
 * Guarantees unit normals and finite vertices on all tests.
 */
export function addOutline(mesh, thickness = 0.013, color = 0x170e24) {
  if (!mesh?.geometry || thickness <= 0) return null;
  const src = mesh.geometry;
  const srcPos = src.attributes.position;
  const srcNorm = src.attributes.normal;
  if (!srcPos || !srcNorm) return null;

  // Average normals at shared vertices so extruded hull has ZERO cracks at seams
  const buckets = new Map();
  const refs = new Array(srcPos.count);
  const tmp = new T.Vector3();
  for (let i = 0; i < srcPos.count; i++) {
    const key = `${Math.round(srcPos.getX(i) * 5000)}/${Math.round(srcPos.getY(i) * 5000)}/${Math.round(srcPos.getZ(i) * 5000)}`;
    let acc = buckets.get(key);
    if (!acc) { acc = new T.Vector3(); buckets.set(key, acc); }
    acc.add(tmp.fromBufferAttribute(srcNorm, i));
    refs[i] = acc;
  }

  const outPos = new Float32Array(srcPos.count * 3);
  const outNorm = new Float32Array(srcPos.count * 3);
  const avg = new T.Vector3();
  for (let i = 0; i < srcPos.count; i++) {
    avg.copy(refs[i]);
    if (avg.lengthSq() > 1e-8) avg.normalize();
    else {
      avg.fromBufferAttribute(srcNorm, i);
      if (avg.lengthSq() > 1e-8) avg.normalize();
      else avg.set(0, 1, 0);
    }
    outPos[i * 3]     = srcPos.getX(i) + avg.x * thickness;
    outPos[i * 3 + 1] = srcPos.getY(i) + avg.y * thickness;
    outPos[i * 3 + 2] = srcPos.getZ(i) + avg.z * thickness;
    outNorm[i * 3]     = avg.x;
    outNorm[i * 3 + 1] = avg.y;
    outNorm[i * 3 + 2] = avg.z;
  }

  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(outPos, 3));
  geo.setAttribute('normal', new T.BufferAttribute(outNorm, 3));
  if (src.index) geo.setIndex(src.index.clone());
  geo.computeBoundingSphere();

  const hull = new T.Mesh(geo, getOutlineMaterial(color));
  hull.name = 'Contorno';
  hull.userData.sharedMat = true;
  mesh.add(hull);
  return hull;
}

/**
 * Smooth vertex normals across shared vertices while preserving sharp trim creases.
 */
export function smoothGeometry(geo, cosLimit = 0.42) {
  const p = geo.attributes.position;
  const n = geo.attributes.normal;
  if (!p || !n) return geo;
  const buckets = new Map();
  const refs = new Array(p.count);
  const k = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    const key = `${Math.round(p.getX(i) * 10000)}/${Math.round(p.getY(i) * 10000)}/${Math.round(p.getZ(i) * 10000)}`;
    let acc = buckets.get(key);
    if (!acc) { acc = new T.Vector3(); buckets.set(key, acc); }
    acc.add(k.fromBufferAttribute(n, i));
    refs[i] = acc;
  }
  const avg = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    avg.copy(refs[i]);
    const lenSq = avg.lengthSq();
    k.fromBufferAttribute(n, i);
    if (k.lengthSq() < 1e-8) k.set(0, 1, 0);
    else k.normalize();
    if (lenSq > 1e-8) {
      avg.multiplyScalar(1 / Math.sqrt(lenSq));
      if (k.dot(avg) > cosLimit) {
        k.lerp(avg, 0.94);
        if (k.lengthSq() > 1e-8) k.normalize();
        else k.copy(avg);
      }
    }
    n.setXYZ(i, k.x, k.y, k.z);
  }
  n.needsUpdate = true;
  return geo;
}

export function smoothMount(form, parent, mat = staticPaint, name = 'Detalhes', cosLimit = 0.42, outline = 0.012) {
  const mesh = form.mount(parent, mat, name);
  smoothGeometry(mesh.geometry, cosLimit);
  if (outline > 0) addOutline(mesh, outline);
  return mesh;
}

export class Form {
  constructor(){this.xyz=[];this.rgb=[]}
  add(g,c,x,y,z,w,h,d,rx=0,ry=0,rz=0) {
    if(rx?.isQuaternion) q.copy(rx);
    else q.setFromEuler(new T.Euler(rx,ry,rz));
    mat.compose(a.set(x,y,z),q,b.set(w,h,d));
    const p=g.attributes.position;
    shade.set(c);
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i).applyMatrix4(mat);
      this.xyz.push(v.x,v.y,v.z);
      const f=.93+.15*Math.min(.6,Math.max(-.8,p.getY(i)));
      this.rgb.push(shade.r*f,shade.g*f,shade.b*f);
    }
    return this;
  }
  box(c,x,y,z,w,h,d,...rot){
    return this.add(shape('block',()=>new T.BoxGeometry()),c,x,y,z,w,h,d,...rot);
  }
  oval(c,x,y,z,w,h=w,d=w,rz=0,n=10,rx=0,ry=0){
    return this.add(shape('ball'+n,()=>new T.SphereGeometry(1,n,Math.max(4,n>>1))),c,x,y,z,w,h,d,rx,ry,rz);
  }
  rock(c,x,y,z,w,h=w,d=w,rz=0,detail=0){
    return this.add(shape('facet'+detail,()=>new T.IcosahedronGeometry(1,detail)),c,x,y,z,w,h,d,0,0,rz);
  }
  cyl(c,x,y,z,top,base,height,n=10,...rot) {
    const r=top/base;
    return this.add(shape('c'+n+':'+r.toFixed(4),()=>new T.CylinderGeometry(r,1,1,n)),c,x,y,z,base,height,base,...rot);
  }
  rod(c,start,end,r1,r2=r1,n=7){
    const [x,y,z]=start, [u,v,w]=end;
    const dir=a.set(u-x,v-y,w-z), len=dir.length();
    if(len<.00001)return this;
    q.setFromUnitVectors(up,dir.normalize());
    return this.cyl(c,(x+u)/2,(y+v)/2,(z+w)/2,r2,r1,len,n,q);
  }
  beam(c,start,end,w,d=w){
    const [x,y,z]=start,[u,v,p]=end;
    const dir=a.set(u-x,v-y,p-z), len=dir.length();
    q.setFromUnitVectors(up,dir.normalize());
    return this.box(c,(x+u)/2,(y+v)/2,(z+p)/2,w,len,d,q);
  }
  ring(c,x,y,z,r,t,rx=0,ry=0,n=16) {
    return this.add(shape('ring'+n+':'+(t/r).toFixed(3),()=>new T.TorusGeometry(1,t/r,5,n)),c,x,y,z,r,r,r,rx,ry);
  }
  // Each section = [height, half-width, half-depth, offset X, offset Z, optional colour].
  loft(c,sections,n=12) {
    const rows=sections.map(([y,w,d=w,x=0,z=0])=>Array.from({length:n},(_,i)=>{
      const t=(i+.5)*2*pi/n;return [x+Math.sin(t)*w,y,z+Math.cos(t)*d];
    }));
    for(let j=0;j<rows.length-1;j++){
      const lo=rows[j],hi=rows[j+1];
      for(let i=0;i<n;i++){
        const k=(i+1)%n;
        this.quad(sections[j][5]??c,lo[i],lo[k],hi[k],hi[i]);
      }
    }
    for(const l of [0,rows.length-1]){
      const row=rows[l];
      for(let i=1;i<n-1;i++) this.tri(c,row[0],row[l?i:i+1],row[l?i+1:i]);
    }
    return this;
  }
  tri(c,p1,p2,p3){
    shade.set(c);this.xyz.push(...p1,...p2,...p3);
    for(let i=0;i<3;i++)this.rgb.push(shade.r,shade.g,shade.b);
    return this;
  }
  quad(c,p1,p2,p3,p4){return this.tri(c,p1,p2,p3).tri(c,p1,p3,p4)}
  // Convex silhouette in the local XY plane, with a raised central fold.
  gem(c,x,y,z,w,h,d,angle=0,n=4){
    const pts=Array.from({length:n},(_,i)=>{
      const t=i*2*pi/n, dx=Math.cos(t)*w, dy=Math.sin(t)*h;
      return [x+dx*Math.cos(angle)-dy*Math.sin(angle),y+dx*Math.sin(angle)+dy*Math.cos(angle),z];
    });
    for(let i=0;i<n;i++){
      const l=pts[i],r=pts[(i+1)%n];
      this.tri(c,l,r,[x,y,z+d]).tri(c,r,l,[x,y,z-d]);
    }
    return this;
  }
  geometry(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3));
    g.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3));
    g.computeVertexNormals();g.computeBoundingSphere();
    return g;
  }
  scale(sx,sy=sx,sz=sx){
    for(let i=0;i<this.xyz.length;i+=3){
      this.xyz[i]*=sx;this.xyz[i+1]*=sy;this.xyz[i+2]*=sz;
    }
    return this;
  }
  translate(dx,dy,dz){
    for(let i=0;i<this.xyz.length;i+=3){
      this.xyz[i]+=dx;this.xyz[i+1]+=dy;this.xyz[i+2]+=dz;
    }
    return this;
  }
  mount(parent,material=staticPaint,name='Detalhes'){
    const mesh=new T.Mesh(this.geometry(),material);
    mesh.name=name;parent.add(mesh);return mesh;
  }
}
// One soft contact footprint per existing actor. No shadow pass or texture fetch.
const shadeGeo = new T.PlaneGeometry(3.15,3.15).rotateX(-pi/2);
const shadeMat = new T.MeshBasicMaterial({color:0x23182e,transparent:true,opacity:.49,depthWrite:false});
shadeMat.defines={USE_UV:''};
shadeMat.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`
    vec2 offset = vUv * 2.0 - 1.0;
    float penumbra = max(0.0, 1.0-dot(offset,offset));
    diffuseColor.a *= penumbra * penumbra;
  `);
};
export function shadow(root,w,d=w) {
  const m=new T.Mesh(shadeGeo,shadeMat);m.name='Sombra';m.scale.set(w,1,d);m.position.y=.017;root.add(m);
}
