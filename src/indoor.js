// ---- the interior itself: loaded into this same scene, standing in its own place in the block ----
const HOMES=Object.fromEntries(Object.entries(F.stacks).map(([id,s])=>[id,s.type.toLowerCase()+(s.mir?'_m':'')]));     // stack: interior, _m for the mirrored layout
const homeKey=at=>HOMES[at.id]+(at.floor===1?'_p':'');     // _p: a level 1 home, with a private enclosed space (PES) where the others have a balcony
const HOME_AT='home/',PLAN0=__HOMES__,PLANS={};
// one entry for each interior: rooms on the plan, places to go, sun-fin bays and the outer skin its own files leave out. The mirrored layouts are worked out from the plain ones
for(const k of new Set(Object.values(HOMES))){const t=k.split('_')[0],p=PLAN0[t],m=k!==t;if(!m){PLANS[k]={...p,t};continue}
 const W=p.W,A=2*p.x0+W*p.s,fx=x=>+(A-x).toFixed(1),f=x=>+(W-x).toFixed(3),box=q=>[f(q[2]),q[1],f(q[0]),q[3],q[4],q[5]];
 PLANS[k]={...p,t,mir:true,name:p.name+' mirrored',solid:-p.solid,mid:[f(p.mid[0]),p.mid[1]],ext:[f(p.ext[2]),p.ext[1],f(p.ext[0]),p.ext[3]],box:[fx(p.box[0]+p.box[2]),p.box[1],p.box[2],p.box[3]],
  spots:Object.fromEntries(Object.entries(p.spots).map(([r,s])=>[r,[s[0],fx(s[1]),s[2],fx(s[3]),s[4],s[5]]])),labels:p.labels.map(l=>[l[0],fx(l[1]),l[2]]),
  plan:Object.fromEntries(Object.entries(p.plan).map(([r,d])=>[r,d.replace(/([MH])([\d.]+)/g,(_,c,x)=>c+fx(+x))])),
  bays:p.bays.map(([a,b,y,n,l,r])=>[f(b),f(a),y,f(n),r,l]).reverse(),skin:p.skin.map(box),shell:p.shell.map(([a,b,c,d,x,y])=>[f(a),b,f(c),d,-x,y])}}
for(const k of Object.keys(PLANS)){const p=PLANS[k];PLANS[k+'_p']={...p,pes:true,name:p.name+', PES',spots:{...p.spots,balcony:['PES',...p.spots.balcony.slice(1)]},names:{...p.names,balcony:'PES'},labels:p.labels.map(l=>l[0]==='Balcony'?['PES',l[1],l[2]]:l)}}
const canEnter=(id,f)=>!!HOMES[id]&&f>=F.stacks[id].from&&f<=floors;
const balcAt=(m,floor)=>{const {id,q,u,v,outDir}=m.userData;return{q:q[0],u:u.clone(),v:v.clone(),out:outDir,y:(floor-1)*STOREY+(floor>1?.25:.15),name:`#${pad(floor)}-${id}`,m,id,floor}};
const uIn=uniform(0),uGain=uniform(1),uCos=uniform(1),uSin=uniform(0),uOrg=uniform(new THREE.Vector3());   // uIn 1: the visitor is indoors, so this home is drawn in front of the block's outer model
// sunlight inside: one fine shadow map fitted round the home being visited, taking in its own walls and furniture, the block and the towers across
const uDay=uniform(new THREE.Color(1,1,1)),uBeam=uniform(new THREE.Color(0,0,0)),uBeamDir=uniform(new THREE.Vector3(0,1,0)),homeSun=new THREE.DirectionalLight();homeSun.castShadow=true;homeSun.shadow.mapSize.setScalar(PHONE?1024:2048);homeSun.shadow.bias=-.00012;homeSun.shadow.normalBias=.015;homeSun.shadow.radius=1.4;homeSun.shadow.autoUpdate=false;
const inBeam=T3.shadow(homeSun),beam=N=>uBeam.mul(clamp(dot(N,uBeamDir),0,1)).mul(inBeam);
let sunUp=1;function lightHome(u=sunUp){sunUp=u;const k=smooth(-.05,.3,u);uDay.value.setRGB(.70,.60,.48).lerp(C3(.86,.86,.86),k);uBeamDir.value.copy(sunAt);if(u>.015)uBeam.value.copy(sun.color).multiplyScalar(4.4*smooth(-.02,.24,u));else uBeam.value.setRGB(0,0,0);
 if(!inside)return;const g=inside.H.group,E=inside.H.P.ext,c=homeSun.target.position.set((E[0]+E[2])/2,1.4,-(E[1]+E[3])/2),R=Math.hypot(E[2]-E[0],E[3]-E[1])/2+.8;g.localToWorld(c);homeSun.position.copy(c).addScaledVector(sunAt,320);homeSun.updateMatrixWorld();homeSun.target.updateMatrixWorld();
 const k2=homeSun.shadow.camera;k2.left=k2.bottom=-R;k2.right=k2.top=R;k2.near=5;k2.far=340;k2.updateProjectionMatrix();homeSun.shadow.needsUpdate=true}
const REV=renderer.reversedDepthBuffer,NEARK=REV?.5:GPU?0:-.5;
// a true mirror: the home drawn again from behind the glass. uMirPl: the glass, as a plane in the world. uMirPass 1: that second drawing is under way. uMirOn 1: its picture is ready to show
const uMirPl=uniform(new THREE.Vector4(0,1,0,0)),uMirPass=uniform(0),uMirOn=uniform(0),uMirVP=uniform(new THREE.Matrix4()),uMirUV=uniform(new THREE.Vector2(1,1)),MIR_K=.3,
 mirS=PHONE?768:1280,homeRT=new THREE.RenderTarget(mirS,mirS,{type:THREE.HalfFloatType,samples:PHONE?0:4});
// in that drawing depth is measured from the glass, so whatever stands behind it is cut away
const nearer=m=>{const p=T3.cameraProjectionMatrix.mul(T3.modelViewMatrix.mul(vec4(positionLocal,1))),far=dot(T3.modelWorldMatrix.mul(vec4(positionLocal,1)).xyz,uMirPl.xyz).add(uMirPl.w).mul(MIR_K);
 m.vertexNode=Fn(()=>{const c=p.toVar(),z=REV?c.w.sub(far):GPU?far:far.mul(2).sub(c.w);return vec4(c.xy,mix(mix(c.z,c.z.mul(.5).add(c.w.mul(NEARK)),uIn),z,uMirPass),c.w)})();
 if(!REV&&renderer.logarithmicDepthBuffer)m.depthNode=T3.viewZToLogarithmicDepth(T3.positionView.z,T3.cameraNear,T3.cameraFar).mul(mix(1,.5,uIn));m.fog=false;return m};
// every flat piece of mirror in a home: which way it faces, its corners and its size
function panesOf(H){const L=[],a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),n=new THREE.Vector3(),e=new THREE.Vector3();H.glass=[];
 H.group.traverse(o=>{if(!o.isMesh||!o.userData.d||!o.userData.d.mirror)return;H.glass.push(o);const p=o.geometry.attributes.position,ix=o.geometry.index,by={};
  for(let i=0;i<ix.count;i+=3){a.fromBufferAttribute(p,ix.getX(i));b.fromBufferAttribute(p,ix.getX(i+1));c.fromBufferAttribute(p,ix.getX(i+2));n.crossVectors(b.sub(a),c.sub(a));const A=n.length()/2;if(A<1e-6)continue;n.normalize();const d=-n.dot(a),k=[n.x,n.y,n.z,d].map(v=>Math.round(v*200)).join(),q=by[k]||(by[k]={n:n.clone(),d,area:0,pts:[]});q.area+=A;for(let j=0;j<3;j++)q.pts.push(new THREE.Vector3().fromBufferAttribute(p,ix.getX(i+j)))}
  for(const q of Object.values(by)){if(q.area<.04)continue;const u=Math.abs(q.n.y)>.9?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0).cross(q.n).normalize(),v=q.n.clone().cross(u);let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const w of q.pts){const s=w.dot(u),t=w.dot(v);u0=Math.min(u0,s);u1=Math.max(u1,s);v0=Math.min(v0,t);v1=Math.max(v1,t)}
   const at=(s,t)=>q.n.clone().multiplyScalar(-q.d).addScaledVector(u,s).addScaledVector(v,t);L.push({n:q.n,d:q.d,area:q.area,c:at((u0+u1)/2,(v0+v1)/2),box:[at(u0,v0),at(u1,v0),at(u1,v1),at(u0,v1)]})}});return L}
const homeCam=new THREE.PerspectiveCamera(),mM=new THREE.Matrix4(),mV=new THREE.Vector4(),mP=new THREE.Vector3(),mN=new THREE.Vector3(),flipX=new THREE.Matrix4().makeScale(-1,1,1),bufS=new THREE.Vector2();homeCam.matrixAutoUpdate=homeCam.matrixWorldAutoUpdate=false;
// before each picture: find the mirror the visitor is looking at and draw what it shows
function homeMirror(){uMirOn.value=0;if(!inside)return;const H=inside.H,g=H.group,L=H.panes||(H.panes=panesOf(H));if(!L.length)return;camera.updateMatrixWorld();g.worldToLocal(mP.copy(camera.position));mM.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
 const sees=(q)=>{if(!H.open||H.cut)return true;const G=H.G;for(const p of [q.c,...q.box]){const x=p.x+(q.c.x-p.x)*.1+q.n.x*.1,z=p.z+(q.c.z-p.z)*.1+q.n.z*.1,m=Math.ceil(Math.hypot(mP.x-x,mP.z-z)/.05);let ok=true;for(let i=0;i<m&&ok;i++){const a=Math.floor((x+(mP.x-x)*i/m)/G.cs),b=Math.floor(-(z+(mP.z-z)*i/m)/G.cs);ok=a<0||b<0||a>=G.w||b>=G.h||H.open[b*G.w+a]===1}if(ok)return true}return false};
 let best=null,bs=1e9;for(const q of L){if(q.n.dot(mP)+q.d<.01)continue;const l=mP.distanceTo(q.c)/Math.sqrt(q.area);if(l>bs||l>14)continue;let x0=9,x1=-9,y0=9,y1=-9,full=false;for(const p of q.box){mV.set(p.x,p.y,p.z,1).applyMatrix4(g.matrixWorld).applyMatrix4(mM);if(mV.w<.05){full=true;continue}const x=mV.x/mV.w,y=mV.y/mV.w;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
  if(full){if(x0===9)continue;x0=y0=-1;x1=y1=1}x0=Math.max(-1,x0-.01);x1=Math.min(1,x1+.01);y0=Math.max(-1,y0-.01);y1=Math.min(1,y1+.01);if(x1-x0<.004||y1-y0<.004||!sees(q))continue;best={q,x0,x1,y0,y1};bs=l}
 if(!best)return;const {q,x0,x1,y0,y1}=best;mN.copy(q.n).transformDirection(g.matrixWorld);const D=-mN.dot(g.localToWorld(mP.copy(q.c)));uMirPl.value.set(mN.x,mN.y,mN.z,D);
 const {x,y,z}=mN,C=homeCam;C.coordinateSystem=camera.coordinateSystem;C._reversedDepth=camera.reversedDepth;C.near=camera.near;C.far=camera.far;C.fov=camera.fov;C.aspect=camera.aspect;
 C.matrixWorld.set(1-2*x*x,-2*x*y,-2*x*z,-2*x*D,-2*x*y,1-2*y*y,-2*y*z,-2*y*D,-2*x*z,-2*y*z,1-2*z*z,-2*z*D,0,0,0,1).multiply(camera.matrixWorld).multiply(flipX);C.matrix.copy(C.matrixWorld);C.matrixWorldInverse.copy(C.matrixWorld).invert();
 // left and right change places, then only the part of the view the mirror fills is drawn
 const e=C.projectionMatrix.copy(camera.projectionMatrix).elements,sx=2/(x1-x0),sy=2/(y1-y0),tx=(x1+x0)/(x1-x0),ty=-(y1+y0)/(y1-y0);e[8]*=-1;for(let j=0;j<16;j+=4){e[j]=sx*e[j]+tx*e[j+3];e[j+1]=sy*e[j+1]+ty*e[j+3]}C.projectionMatrixInverse.copy(C.projectionMatrix).invert();uMirVP.value.multiplyMatrices(C.projectionMatrix,C.matrixWorldInverse);
 renderer.getDrawingBufferSize(bufS);const w=Math.max(16,Math.min(mirS,Math.ceil((x1-x0)/2*bufS.x))),h=Math.max(16,Math.min(mirS,Math.ceil((y1-y0)/2*bufS.y)));homeRT.viewport.set(0,0,w,h);uMirUV.value.set(w/mirS,h/mirS);
 // on a phone the grounds are left out of the second drawing; the sky stays
 const keep=new Set([g,dome]),off=[...H.glass,lawnGrass,...(PHONE?scene.children.filter(o=>!keep.has(o)&&(o.isMesh||o.isSprite)):[])].filter(o=>o.visible);for(const o of off)o.visible=false;
 const was=renderer.getRenderTarget(),wm=mirrorOn;setWater(false);uMirPass.value=1;dome.position.setFromMatrixPosition(C.matrixWorld);renderer.setRenderTarget(homeRT);renderer.render(scene,C);renderer.setRenderTarget(was);uMirPass.value=0;uMirOn.value=1;setWater(wm);dome.position.copy(camera.position);for(const o of off)o.visible=true}
const INDOOR={};      // interiors already loaded
const TEXS={};      // finishes shared by all the homes
// keep only the last few homes in memory
function dropHomes(){const L=Object.keys(INDOOR);while(L.length>(PHONE?0:2)){const k=L.shift(),h=INDOOR[k];if(inside&&inside.H===h)continue;delete INDOOR[k];scene.remove(h.group);h.group.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});h.lm.dispose();for(const r in h.PR)h.PR[r].dispose()}}
async function loadIndoor(k,tell){if(INDOOR[k]){const h=INDOOR[k];delete INDOOR[k];return INDOOR[k]=h}dropHomes();const base=HOME_AT+PLANS[k].t+'/',MIR=!!PLANS[k].mir,W=PLANS[k].W,est=4.2e6;let got=0;
 const get=async u=>{const r=await fetch(u);if(!r.ok)throw new Error(u+' '+r.status);const rd=r.body.getReader(),ch=[];for(;;){const {done,value}=await rd.read();if(done)break;ch.push(value);got+=value.length;tell(Math.min(.85,got/est*.85))}return new Blob(ch)};
 const tex=async(u,srgb)=>{const t=new THREE.Texture(await createImageBitmap(await get(u),{colorSpaceConversion:'none',premultiplyAlpha:'none'}));t.flipY=false;t.wrapS=t.wrapT=THREE.RepeatWrapping;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=PHONE?4:8;t.needsUpdate=true;return t};
 const meta=JSON.parse(await(await get(base+'unit.json')).text()),used=new Set(meta.parts.map(p=>p.m)),T={};
 const [bin,lm]=await Promise.all([get(base+'geometry.json').then(b=>b.text()).then(t=>{const g=JSON.parse(t),s=atob(g.data),o=new Uint8Array(g.bytes);for(let i=0;i<o.length;i++)o[i]=s.charCodeAt(i);return o.buffer}),tex(base+'lm.webp',false),
  ...[...new Set(Object.entries(meta.mats).filter(([k,d])=>used.has(k)&&d.tex).map(([,d])=>d.tex))].map(async n=>{T[n]=await(TEXS[n]||(TEXS[n]=tex(`${HOME_AT}t/${n}.webp`,true).catch(e=>{delete TEXS[n];throw e})))})]);
 if(MIR){for(const q of Object.values(meta.rooms)){const a=q.lo[0];q.lo[0]=W-q.hi[0];q.hi[0]=W-a;q.p[0]=W-q.p[0]}}
 lm.wrapS=lm.wrapT=THREE.ClampToEdgeWrapping;lm.generateMipmaps=false;lm.minFilter=THREE.LinearFilter;
 // shapes: one mesh for each material in each room
 const s=meta.span/65535,[lx,ly,lz]=meta.lo;
 // gone: walls taken out in the design tool. go: pieces that show only once those walls are out; st: only until they are
 const shapes=gone=>{const by={};for(const p of meta.parts){if(PLANS[k].pes&&(p.m==='railg'||p.m==='railk'))continue;if(p.go&&!p.go.every(i=>gone.includes(i))||p.st&&p.st.every(i=>gone.includes(i)))continue;let o=p.o;const P=new Uint16Array(bin,o,p.v*4);o+=p.v*8;const N=new Int8Array(bin,o,p.v*4);o+=p.v*4;const U=new Float32Array(bin,o,p.v*2);o+=p.v*8;const L=new Uint16Array(bin,o,p.v*2);o+=p.v*4;const I=p.w===2?new Uint16Array(bin,o,p.i):new Uint32Array(bin,o,p.i),a=new Float32Array(p.v*3),n=new Float32Array(p.v*3),l=new Float32Array(p.v*2);
  for(let i=0;i<p.v;i++){a[i*3]=P[i*4]*s+lx;a[i*3+1]=P[i*4+2]*s+lz;a[i*3+2]=-(P[i*4+1]*s+ly);/* z runs away from the balcony */n[i*3]=N[i*4]/127;n[i*3+1]=N[i*4+2]/127;n[i*3+2]=-N[i*4+1]/127;l[i*2]=L[i*2]/65535;l[i*2+1]=L[i*2+1]/65535;if(MIR){a[i*3]=W-a[i*3];n[i*3]*=-1}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(a,3));g.setAttribute('normal',new THREE.BufferAttribute(n,3));g.setAttribute('uv',new THREE.BufferAttribute(U.slice(),2));g.setAttribute('uv1',new THREE.BufferAttribute(l,2));let ix=Uint32Array.from(I);if(MIR)for(let i=0;i<ix.length;i+=3){const q=ix[i+1];ix[i+1]=ix[i+2];ix[i+2]=q}
  // the fins and ledges outside the windows are drawn below in their real finishes
  if(p.m==='white'){const out=v=>{const x=a[v*3],y=-a[v*3+2];return PLANS[k].bays.some(b=>x>b[0]-.12&&x<b[1]+.12&&y>b[2]-.04)},t=[];for(let i=0;i<ix.length;i+=3)if(!(out(ix[i])&&out(ix[i+1])&&out(ix[i+2])))t.push(ix[i],ix[i+1],ix[i+2]);if(!t.length)continue;ix=Uint32Array.from(t)}
  g.setIndex(new THREE.BufferAttribute(ix,1));(by[p.m+'|'+p.r]||(by[p.m+'|'+p.r]=[])).push(g)}return by};
 const rooms={};for(const [k,r] of Object.entries(meta.rooms))rooms[k]={min:new THREE.Vector3(r.lo[0],0,-r.hi[1]),max:new THREE.Vector3(r.hi[0],r.hi[2],-r.lo[1]),probe:new THREE.Vector3(r.p[0],r.p[2],-r.p[1])};
 // finishes: ray-traced light from the light map, reflections from a picture taken in the middle of each room
 const {abs,min,color,attribute,pmremTexture,luminance,normalWorld,faceDirection}=T3,PR={},V=normalize(cameraPosition.sub(positionWorld)),EB=pow(texture(lm,attribute('uv1')).rgb,vec3(2.2)).mul(8);
 // with a wall out, the light map no longer fits: a simple daylight takes its place
 const EL=mix(vec3(.42,.40,.38),vec3(.86,.86,.86),normalWorld.y.mul(.5).add(.5)).mul(mix(.8,1.05,smoothstep(0,2.6,positionLocal.y))),PAINT={},FLOOR=uniform(new THREE.Color('#ffffff')),paintOf=r=>PAINT[r]||(PAINT[r]=uniform(new THREE.Color('#f3f1ed')));
 const toL=v=>vec3(v.x.mul(uCos).sub(v.z.mul(uSin)),v.y,v.x.mul(uSin).add(v.z.mul(uCos))),box=(dir,r,at=positionLocal)=>{const {min:a,max:b,probe:c}=rooms[r],d=normalize(dir),sd=mix(d,vec3(1e-4),vec3(abs(d).lessThan(1e-4))),t1=vec3(b.x+.05,b.y+.02,b.z+.05).sub(at).div(sd),t2=vec3(a.x-.05,-.02,a.z-.05).sub(at).div(sd),m=max(t1,t2);return at.add(d.mul(max(min(min(m.x,m.y),m.z),.02))).sub(vec3(c.x,c.y,c.z))};
 const alb=d=>d.tex?texture(T[d.tex],uv()).rgb.mul(color(d.col)):color(d.col);
 const plain=d=>{const m=new THREE.MeshBasicNodeMaterial();if(d.emis)m.colorNode=color(d.col).mul(d.emis);else if(d.lm)m.colorNode=alb(d).mul(EB);else{m.colorNode=color(d.col).mul(d.glass?.1:.5);if(d.glass){m.transparent=true;m.depthWrite=false;m.opacityNode=float(d.glass*.5)}}m.fog=false;return m};
 const real=(d,r,name,live,loose)=>{const E=live?EL:EB,at=loose?toL(positionWorld.sub(uOrg)):positionLocal,m=new THREE.MeshBasicNodeMaterial(),N=normalWorld.mul(faceDirection),R=toL(reflect(V.negate(),N)),nv=clamp(abs(dot(N,V)),0,1),env=q=>pmremTexture(PR[r],box(R,r,at),float(q)).mul(uDay),fr=pow(oneMinus(nv),5);let c;
  if(d.emis){c=color(d.col).mul(d.emis);if(d.emis<2)c=c.mul(mix(.55,.95,smoothstep(.8,2.2,positionLocal.y)))}
  else if(d.lm){c=(name==='wallw'?paintOf(r):name.startsWith('vinyl')?alb(d).mul(FLOOR):alb(d)).mul(E.mul(uDay).add(beam(N)));if(d.rough<.6)c=c.add(env(d.rough).mul(fr.mul(Math.max(1-d.rough,.04)-.04).add(.04)).mul(d.spec??1).mul(smoothstep(0,.5,luminance(E)).mul(.9).add(.1)))}
  else if(d.mirror){const q=uMirVP.mul(vec4(positionWorld,1)),t=vec2(q.x.div(q.w).mul(.5).add(.5),oneMinus(q.y.div(q.w).mul(.5).add(.5))).mul(uMirUV),on=uMirOn.greaterThan(.5).and(abs(dot(positionWorld,uMirPl.xyz).add(uMirPl.w)).lessThan(.004)).and(dot(normalWorld,uMirPl.xyz).greaterThan(.9));
   m.colorNode=T3.select(on,texture(homeRT.texture,t).rgb,env(0).mul(uGain)).mul(color(d.col));return nearer(m)}
  else if(d.glass){m.transparent=true;m.depthWrite=false;m.side=THREE.DoubleSide;const f=fr.mul(.96).add(.045),a=max(f,float(d.glass>.3?d.glass:.05));c=env(.02).mul(f).add(color(d.col).mul(d.glass>.3?.1:.03)).div(a);m.opacityNode=a}
  else if(d.metal>.6)c=env(d.rough).mul(color(d.col)).add(color(d.col).mul(.03));
  else{c=pmremTexture(PR[r],toL(N),float(1)).mul(uDay).add(beam(N).mul(.9)).mul(alb(d));if(d.rough<.8)c=c.add(env(d.rough).mul(fr.mul(Math.max(1-d.rough,.04)-.04).add(.04)));if(d.ao)c=c.mul(texture(T.ao,attribute('uv1')).r);if(d.dbl)m.side=THREE.DoubleSide}
  m.shadowSide=THREE.DoubleSide;
  if(d.lm||loose&&!d.emis&&!d.glass){c=c.toVar();c=c.mul(1.15).div(luminance(c).mul(.38).add(1))}      // hold back the brightest walls
  m.colorNode=c.mul(uGain);return nearer(m)};
 const group=new THREE.Group();let meshes=[];const by=shapes([]);for(const k in by){const [m,r]=k.split('|'),d=meta.mats[m],g=by[k].length>1?mergeGeometries(by[k]):by[k][0],me=new THREE.Mesh(g,plain(d));me.userData={d,r,m};if(d.glass)me.renderOrder=5;meshes.push(me);group.add(me)}
 const cs=new THREE.Scene(),bs=new THREE.Mesh(new THREE.SphereGeometry(10,32,16),skyMat);bs.scale.setScalar(6);cs.add(bs,group);const tm=renderer.toneMapping;let n=0;
 for(const r in rooms){await new Promise(q=>requestAnimationFrame(q));renderer.toneMapping=THREE.NoToneMapping;PR[r]=pmrem.fromScene(cs,0,.05,120,{size:PHONE?128:256,position:rooms[r].probe}).texture;renderer.toneMapping=tm;tell(.85+.14*++n/Object.keys(rooms).length)}
 for(const m of meshes){m.material.dispose();m.material=real(m.userData.d,m.userData.r,m.userData.m);m.castShadow=!m.userData.d.glass}
 const P=PLANS[k],sk=P.skin.map(([a,b,c,d,e,f])=>new THREE.BoxGeometry(c-a,f-e,d-b).translate((a+c)/2,(e+f)/2,-(b+d)/2)),skin=new THREE.Mesh(mergeGeometries(sk),nearer(new THREE.MeshStandardNodeMaterial({color:0xefeeea,roughness:.72})));skin.castShadow=skin.receiveShadow=true;skin.material.shadowSide=THREE.DoubleSide;group.add(skin);
 // the rest of the outline: panels that show from outside and are clear from inside
 if(P.shell.length){const g=mergeGeometries(P.shell.map(([a,b,c,d,x,y])=>{const L=Math.hypot(c-a,d-b);return new THREE.PlaneGeometry(L,3.25).rotateY(Math.atan2(x,-y)).translate((a+c)/2,1.375,-(b+d)/2)})),m=new THREE.Mesh(g,skin.material);m.castShadow=true;group.add(m)}
 {const L={fin:[],g:[],b:[],w:[]},bx=(l,x0,x1,y0,y1,z0,z1)=>l.push(new THREE.BoxGeometry(x1-x0,z1-z0,y1-y0).translate((x0+x1)/2,(z0+z1)/2,-(y0+y1)/2)),wall=(x,y,c,l=y,r=y)=>{const e=y+(c==='b'?.8:c==='g'?.62:.66),h=Math.max(l,r);if(h-y<.1){const q=c==='w'?.125:.1;bx(L[c],x-q,x+q,y,e,-.25,3);return}
   bx(L[c],x-.1,x+.1,h+.02,e,-.25,3);bx(L[c],l<r?x-.1:x-.02,l<r?x+.02:x+.1,y,h+.02,-.25,3)};      // beside a room that stands further forward, keep to the outer side of its wall
  P.bays.forEach(([a,b,y,f,l,r],i)=>{bx(L.fin,f-.05,f+.05,y,y+.5,-.02,2.9);for(const z of[-.22,2.9])bx(L.g,a+.06,b-.06,y,y+.58,z,z+(z<0?.2:.1));if(!i)wall(a+.075,y,l);wall(i===P.bays.length-1?b-.075:b,P.mir&&i<P.bays.length-1?P.bays[i+1][2]:y,r,y,(P.bays[i+1]||[0,0,y])[2])});
  for(const [k2,c,r] of [['fin',0x51555d,.5],['g',0x8d8983,.7],['b',0x5f3f35,.6],['w',0xefeeea,.72]]){const m=new THREE.Mesh(mergeGeometries(L[k2]),nearer(new THREE.MeshStandardNodeMaterial({color:c,roughness:r})));m.castShadow=m.receiveShadow=true;group.add(m)}}
 group.visible=false;scene.add(group);
 // where a person can walk, as a 5 cm grid
 const G=meta.nav,b=atob(G.b),nav=new Uint8Array(G.w*G.h);for(let i=0;i<nav.length;i++)nav[MIR?i-i%G.w+G.w-1-i%G.w:i]=b.charCodeAt(i>>3)>>(7-(i&7))&1;
 const open=G.wall?(b=>nav.map((_,i)=>{const j=MIR?i-i%G.w+G.w-1-i%G.w:i;return b.charCodeAt(j>>3)>>(7-(j&7))&1}))(atob(G.wall)):null,H={k,P,group,rooms,PR,lm,G,nav,open,items:[],gaps:[]};
 // what the visitor chose in the design tool: furniture, paint, floor and walls taken out
 let furn=null,walls='';const shT=canvasTex(g=>{const d=g.createImageData(64,64);for(let y=0;y<64;y++)for(let x=0;x<64;x++){const u=Math.max(0,Math.abs(x-31.5)/32*1.25-.25),v=Math.max(0,Math.abs(y-31.5)/32*1.25-.25),a=Math.max(0,1-Math.hypot(u,v)*1.6);d.data.set([255*a*a,0,0,255],(y*64+x)*4)}g.putImageData(d,0,0)},64,64,false);
 H.apply=async D=>{for(const t of new Set(D.meshes.map(m=>m.d.tex).filter(Boolean)))T[t]||(T[t]=await(TEXS[t]||(TEXS[t]=tex(`${HOME_AT}t/${t}.webp`,true))));if(!T.ao&&D.meshes.some(m=>m.d.ao)){const a=T.ao=await tex(HOME_AT+'cat/ao.webp',false);a.wrapS=a.wrapT=THREE.ClampToEdgeWrapping;a.generateMipmaps=false;a.minFilter=THREE.LinearFilter}
  if(D.walls.join()!==walls){walls=D.walls.join();for(const m of meshes){group.remove(m);m.geometry.dispose();m.material.dispose()}const by=shapes(D.walls);meshes=Object.entries(by).map(([k,L])=>{const [m,r]=k.split('|'),d=meta.mats[m],me=new THREE.Mesh(L.length>1?mergeGeometries(L):L[0],real(d,r,m,D.walls.length>0));me.userData={d,r,m};if(d.glass)me.renderOrder=5;me.castShadow=!d.glass;group.add(me);return me})}
  if(furn){group.remove(furn);furn.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}})}furn=new THREE.Group();
  for(const {d,r,p,n,u,u1,ix} of D.meshes){if(d.metal===1&&d.rough<=.03)d.mirror=1;      // a floor mirror or dressing table
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(n,3));g.setAttribute('uv',new THREE.BufferAttribute(u,2));if(u1)g.setAttribute('uv1',new THREE.BufferAttribute(u1,2));g.setIndex(new THREE.BufferAttribute(ix,1));let m;
   if(d.shadow){m=nearer(new THREE.MeshBasicNodeMaterial({transparent:true,depthWrite:false}));m.colorNode=vec3(0);m.opacityNode=texture(shT).r.mul(.42)}else m=real(d,rooms[r]?r:'living','',false,true);const me=new THREE.Mesh(g,m);me.userData={d};me.renderOrder=d.shadow?1:d.glass?5:0;me.castShadow=!d.shadow&&!d.glass;furn.add(me)}
  group.add(furn);H.panes=null;H.cut=D.walls.length>0;for(const r in PAINT)PAINT[r].value.set(D.paint[r]||'#f3f1ed');FLOOR.value.set(D.floor||'#ffffff');if(D.nav.length===nav.length)H.nav=D.nav;H.items=D.items;H.gaps=D.gaps;
  if(inside&&inside.H===H){lightHome();redraw();drawHomeMap(H);const q=routeIn(H,inside.x,inside.z,inside.x,inside.z);if(q)[inside.x,inside.z]=q[0]}};
 try{const D=await designs('get',k);if(D)await H.apply(D)}catch(e){console.warn(e)}
 return INDOOR[k]=H}
// the last design handed over is kept in this browser, so the furniture is there on the next visit
const designs=(op,k,v)=>new Promise((ok,no)=>{const r=indexedDB.open('aot-homes',1);r.onupgradeneeded=()=>r.result.createObjectStore('d');r.onerror=()=>no(r.error);r.onsuccess=()=>{const s=r.result.transaction('d',op==='get'?'readonly':'readwrite').objectStore('d'),q=op==='get'?s.get(k):s.put(v,k);q.onsuccess=()=>{ok(q.result);r.result.close()};q.onerror=()=>{no(q.error);r.result.close()}}});
// finding the way: shortest path on the grid, then pulled straight
function routeIn(H,x,z,X,Z){const {G,nav}=H,w=G.w,ok=(x,z)=>{const i=Math.floor(x/G.cs),j=Math.floor(-z/G.cs);return i>=0&&j>=0&&i<w&&j<G.h&&nav[j*w+i]===1};
 const near=(x,z,R)=>{const I=Math.floor(x/G.cs),J=Math.floor(-z/G.cs),n=Math.ceil(R/G.cs);let b=-1,bd=1e9;for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){const a=I+i,c=J+j,d=i*i+j*j;if(a>=0&&c>=0&&a<w&&c<G.h&&nav[c*w+a]&&d<bd){bd=d;b=c*w+a}}return b},at=c=>[(c%w+.5)*G.cs,-(Math.floor(c/w)+.5)*G.cs],A=near(x,z,1),B=near(X,Z,1.6);if(A<0||B<0)return null;if(A===B)return[at(B)];
 const g=new Float32Array(w*G.h).fill(1e9),from=new Int32Array(w*G.h).fill(-1),bk=[[A]];g[A]=0;const bx=B%w,by=Math.floor(B/w),h=c=>Math.hypot(c%w-bx,Math.floor(c/w)-by),h0=h(A);
 for(let q=0;q<bk.length;q++){const L=bk[q];if(!L)continue;for(let n=0;n<L.length;n++){const c=L[n];if(c===B){q=1e9;break}if(Math.floor(g[c]+h(c)-h0+1e-3)<q)continue;for(const [dx,dy,s] of [[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]]){const m=c+dx+dy*w;if(!nav[m]||dx&&dy&&(!nav[c+dx]||!nav[c+dy*w]))continue;const t=g[c]+s;if(t<g[m]-1e-4){g[m]=t;from[m]=c;const k=Math.max(q,Math.floor(t+h(m)-h0+1e-3));(bk[k]||(bk[k]=[])).push(m)}}}}
 if(from[B]<0)return null;const P=[];for(let c=B;c>=0;c=from[c])P.unshift(at(c));const see=(p,q)=>{const n=Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/.03);for(let i=0;i<=n;i++)if(!ok(p[0]+(q[0]-p[0])*i/n,p[1]+(q[1]-p[1])*i/n))return false;return true},o=[];let i=0;while(i<P.length-1){let j=Math.min(P.length-1,i+70);while(j>i+1&&!see(P[i],P[j]))j--;o.push(P[j]);i=j}return o}

// ---- stepping in and out ----
const door=wEl('door'),doorTxt=wEl('doorTxt'),doorBar=wEl('doorBar'),goIn=wEl('goIn'),roomsEl=wEl('rooms');
let trip=null,inside=null;      // trip: flying to or from a balcony, or waiting for its interior; inside: the home being walked through
const say=(t,f)=>{doorTxt.textContent=t;doorBar.style.width=(f||0)*100+'%'};
const eyeOf=at=>{const U=at.u.length(),V=at.v.length();return new THREE.Vector3(at.q[0]+at.u.x/2+at.v.x/V*Math.min(.5,V/2),at.y+1.65,at.q[1]+at.u.z/2+at.v.z/V*Math.min(.5,V/2))};
function flight(at,pos,quat,fov,back){const mid=eyeOf(at),far=Math.max(9,Math.min(30,pos.distanceTo(mid)*.35));return{s:performance.now(),d:back?2600:3200,back,at,p0:pos,p1:mid.clone().addScaledVector(at.out,far).setY(mid.y+far*.16),p2:mid,q0:quat,q1:new THREE.Quaternion().setFromEuler(new THREE.Euler(-.05,-Math.atan2(at.out.x,-at.out.z),0,'YXZ')),f0:fov,f1:camera.aspect<1?74:62}}
function enterUnit(m,floor){if(trip||inside)return;const at=balcAt(m,floor);if(CALM||walk.on){if(!walk.on)setWalk(true,at);openHome(at);return}
 const back=[camera.position.clone(),controls.target.clone(),controls.autoRotate];openHome(at);trip.fly=flight(at,back[0].clone(),camera.quaternion.clone(),camera.fov,false);trip.back=back;trip.back.quat=camera.quaternion.clone();trip.back.fov=camera.fov;
 fly=null;controls.enabled=false;controls.autoRotate=false;hl.visible=false;if(pin)pin.visible=false;document.body.classList.add('walking','entering');frame()}
const _q=new THREE.Quaternion(),_m4=new THREE.Matrix4(),_v=new THREE.Vector3(),ease3=k=>k*k*(3-2*k);
function flightStep(now){const f=trip.fly;let k=Math.min(1,(now-f.s)/f.d);const end=k>=1;if(f.back)k=1-k;const e=ease3(k),a=(1-e)*(1-e),b=2*e*(1-e),c=e*e;
 camera.position.set(0,0,0).addScaledVector(f.p0,a).addScaledVector(f.p1,b).addScaledVector(f.p2,c);
 // keep the unit in sight on the way over, then turn to face the way the balcony does
 _m4.lookAt(camera.position,_v.copy(f.p2).addScaledVector(f.at.out,-6),camera.up);_q.setFromRotationMatrix(_m4);camera.quaternion.slerpQuaternions(f.q0,_q,ease3(Math.min(1,k/.35))).slerp(f.q1,ease3(Math.max(0,Math.min(1,(k-.42)/.58))));
 camera.fov=f.f0+(f.f1-f.f0)*e;camera.updateProjectionMatrix();if(!end)return;
 document.body.classList.remove('entering');trip.fly=null;if(f.back){document.body.classList.remove('walking');controls.enabled=true;controls.autoRotate=trip.auto;trip=null;resize();return}
 const bk=trip.back;setWalk(true,f.at);walk.back=bk;walk.seen=[!!sel,true]}
async function openHome(at){const t=trip={at};goIn.hidden=true;door.hidden=false;say('Unlocking '+at.name,0);
 try{const H=await loadIndoor(homeKey(at),f=>{if(trip===t)say(f<.85?'Unlocking '+at.name:'Opening the curtains',f)});if(trip!==t)return;t.H=H;say('Come in',1)}
 catch(e){console.error(e);if(trip!==t)return;say(`${at.name} could not open. ${at.floor>1?'The balcony view still works.':'You can still look around from the PES.'}`,0);t.dead=true;setTimeout(()=>{if(trip===t&&!t.fly)trip=null;if(!trip)door.hidden=true;goIn.hidden=!(walk.balc&&!inside)},5000)}}
let cut=null;       // the piece of the block's outer model that the real home replaces
const homeXY=(at,x,z)=>{const c=[at.q[0]+(at.u.x+at.v.x)/2,at.q[1]+(at.u.z+at.v.z)/2],o=at.out,dx=x-c[0],dz=z-c[1],P=PLANS[homeKey(at)].mid;return[-dx*o.z+dz*o.x+P[0],dx*o.x+dz*o.z-at.v.length()/2+P[1]]};
function trimmed(list){if(!cut)return list;const E=PLANS[homeKey(cut)].ext,y0=cut.y+.05,y1=cut.y+2.8,out=[],p=new THREE.Vector3(),q=new THREE.Quaternion(),s=new THREE.Vector3();
 for(const m of list){m.decompose(p,q,s);const a=p.y-s.y/2,b=p.y+s.y/2;if(b<=y0||a>=y1){out.push(m);continue}const [x,y]=homeXY(cut,p.x,p.z);if(x<E[0]||x>E[2]||y<E[1]||y>E[3]){out.push(m);continue}
  for(const [c,d] of [[a,cut.y-.2],[cut.y+3.1,b]])if(s.y>4&&d-c>.2)out.push(new THREE.Matrix4().compose(new THREE.Vector3(p.x,(c+d)/2,p.z),q,new THREE.Vector3(s.x,d-c,s.z)))}return out}
function stepIn(){const {at,H}=trip,g=H.group,th=Math.atan2(-at.out.x,-at.out.z),B=walk.balc,[x,y]=homeXY(at,camera.position.x,camera.position.z);cut=at;build();hl.visible=false;if(pin)pin.visible=false;
 const c=homeXY(at,0,0);g.rotation.y=th;uCos.value=Math.cos(th);uSin.value=Math.sin(th);
 // put the interior's origin where the fixing points meet
 const r=[-at.out.z,at.out.x];g.position.set(-c[0]*r[0]-c[1]*at.out.x,at.y,-c[0]*r[1]-c[1]*at.out.z);g.updateMatrixWorld(true);uOrg.value.copy(g.position);g.visible=true;uIn.value=1;camera.near=.06;camera.updateProjectionMatrix();
 inside=B.home={H,at,x,z:-y,eye:1.65,path:null,look:null,r,out:at.out,yaw0:Math.atan2(at.out.x,-at.out.z)};trip=null;door.hidden=true;setTier(tier);document.body.classList.add('in-home');wEl('walkExit').textContent='Leave the home';wPlace='';
 roomsEl.innerHTML=Object.entries(H.P.spots).map(([k,s])=>`<button data-r="${k}">${s[0]}</button>`).join('');roomsEl.hidden=wEl('furnish').hidden=false;roomsEl.scrollLeft=0;drawHomeMap(H);lightHome();
 
 // the visitor stays on the balcony until they choose where to go; say how
 wEl('walkHint').hidden=false;clearTimeout(walk.ht);walk.ht=setTimeout(()=>wEl('walkHint').hidden=true,12000)}
function stepOut(){if(!inside)return;inside.H.group.visible=false;uIn.value=0;inside=null;cut=null;document.body.classList.remove('in-home');roomsEl.hidden=wEl('furnish').hidden=true;build();setTier(tier);if(REV)camera.near=.25;camera.updateProjectionMatrix()}
// called when the walk ends: drop anything still opening; from indoors, fly back out to where the visitor was
function closeHome(){const h=inside,bk=walk.back;door.hidden=true;goIn.hidden=true;if(trip&&!trip.fly)trip=null;if(!h)return;stepOut();if(CALM||!bk.quat)return;
 const [p,t,auto]=bk;trip={fly:flight(h.at,p.clone(),bk.quat,bk.fov,true),auto};document.body.classList.add('walking','entering');controls.enabled=false;controls.autoRotate=false}
const plW=(P,x,y)=>[(x-P.x0)/P.s,-(P.oy-y)/P.s];
function goRoom(k){const h=inside;if(!h)return;const s=h.H.P.spots[k],[x,z]=plW(h.H.P,s[1],s[2]),[X,Z]=plW(h.H.P,s[3],s[4]),p=routeIn(h.H,h.x,h.z,x,z);if(!p)return;const e=p[p.length-1];
 h.look=[Math.atan2(X-e[0],-(Z-e[1]))+h.yaw0,s[5]];let L=0,a=[h.x,h.z];for(const q of p){L+=Math.hypot(q[0]-a[0],q[1]-a[1]);a=q}h.sp=Math.max(1.5,Math.min(3.6,L/3.2));h.path=p;h.turn=true}
roomsEl.onclick=e=>{const b=e.target.closest('[data-r]');if(b&&inside){inside.touched=true;goRoom(b.dataset.r);renderer.domElement.focus({preventScroll:true})}};
const turnTo=(a,b)=>((b-a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
function homeTap(o,d){const h=inside,t=(h.at.y-o.y)/d.y;if(!(t>0))return;h.touched=true;const [x,y]=homeXY(h.at,o.x+d.x*Math.min(t,14),o.z+d.z*Math.min(t,14)),p=routeIn(h.H,h.x,h.z,x,-y);if(p){h.path=p;h.turn=p.length>1;h.look=null;h.sp=2.2}}
let hFrame=0;
function homeWalk(dt,vx,vz){const h=inside,{G,nav,P}=h.H,ok=(x,z)=>{const i=Math.floor(x/G.cs),j=Math.floor(-z/G.cs);return i>=0&&j>=0&&i<G.w&&j<G.h&&nav[j*G.w+i]===1};
 const ease=(y,p,k)=>{const d=turnTo(walk.yaw,y);walk.yaw+=Math.sign(d)*Math.min(Math.abs(d)*Math.min(1,dt*k),1.9*dt);walk.pitch+=(p-walk.pitch)*Math.min(1,dt*k*.8);return Math.abs(turnTo(walk.yaw,y))};
 if(vx!==undefined){h.touched=true;h.path=h.look=null;const a=(vx*h.r[0]+vz*h.r[1])*dt*.6,b=-(vx*h.out.x+vz*h.out.z)*dt*.6;if(!ok(h.x,h.z)){const p=routeIn(h.H,h.x,h.z,h.x,h.z);if(p)[h.x,h.z]=p[0]}if(ok(h.x+a,h.z+b)){h.x+=a;h.z+=b}else if(ok(h.x+a,h.z))h.x+=a;else if(ok(h.x,h.z+b))h.z+=b}
 else if(h.path){const p=h.path[0],dx=p[0]-h.x,dz=p[1]-h.z,L=Math.hypot(dx,dz);let go=1;if(h.turn&&L>.15){const off=ease(Math.atan2(dx,-dz)+h.yaw0,-.04,4);go=Math.max(0,1-off/1.1)}const st=h.sp*dt*go;if(L<=st+.01){h.x=p[0];h.z=p[1];h.path.shift();if(!h.path.length)h.path=null}else{h.x+=dx/L*st;h.z+=dz/L*st}}
 else if(h.look&&ease(...h.look,3)<.01)h.look=null;
 h.eye+=(1.55-h.eye)*Math.min(1,dt*2);h.cx=h.cx===undefined?h.x:h.cx+(h.x-h.cx)*Math.min(1,dt*12);h.cz=h.cz===undefined?h.z:h.cz+(h.z-h.cz)*Math.min(1,dt*12);
 const g=h.H.group.position,dx=h.cx,dy=-h.cz;camera.position.set(g.x+h.r[0]*dx+h.out.x*dy,h.at.y+h.eye,g.z+h.r[1]*dx+h.out.z*dy);camera.rotation.order='YXZ';camera.rotation.set(walk.pitch,-walk.yaw,0);
 uGain.value=.74/renderer.toneMappingExposure;
 if(hFrame++%4)return;let r='';h.pp||(h.pp=Object.entries(P.plan).map(([k,d])=>[k,new Path2D(d)]));for(const [k,p] of h.pp)if(wctx.isPointInPath(p,h.x*P.s+P.x0,P.oy+h.z*P.s)){r=k;break}
 const nm=r?`${h.at.name}, ${P.names[r]}`:wPlace||h.at.name;if(nm!==wPlace){wPlace=nm;wEl('wplace').textContent=nm;for(const b of roomsEl.children)b.setAttribute('aria-current',b.dataset.r===r)}
 const k=h.k,c=wctx;c.drawImage(h.map,0,0);c.save();c.translate((h.x*P.s+P.x0-P.box[0])*k,(P.oy+h.z*P.s-P.box[1])*k+h.top);c.rotate(walk.yaw-h.yaw0);c.fillStyle='#c8372d55';c.beginPath();c.moveTo(0,0);c.arc(0,0,wmap.width*.13,-2.1,-1.04);c.fill();c.fillStyle='#c8372d';c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.arc(0,0,8,0,7);c.fill();c.stroke();c.restore()}
function drawHomeMap(H){const h=inside,P=H.P,c=document.createElement('canvas');c.width=wmap.width;c.height=wmap.height;const g=c.getContext('2d');h.k=Math.min(c.width/P.box[2],c.height/P.box[3]);h.top=(c.height-P.box[3]*h.k)/2;h.map=c;g.fillStyle='#fbfcfb';g.fillRect(0,0,c.width,c.height);g.save();g.translate(0,h.top);g.scale(h.k,h.k);g.translate(-P.box[0],-P.box[1]);g.lineWidth=3.5;g.strokeStyle='#17211d';for(const r in P.plan){g.fillStyle=r==='balcony'?'#dfeede':'#eef1ee';const p=new Path2D(P.plan[r]);g.fill(p);g.stroke(p)}
 g.fillStyle='#eef1ee';for(const [a,b,x,y] of H.gaps)g.fillRect(a*P.s+P.x0-2.5,P.oy-y*P.s-2.5,(x-a)*P.s+5,(y-b)*P.s+5);
 for(const [x,z,w,d,rot,col] of H.items){g.save();g.translate(x*P.s+P.x0,P.oy+z*P.s);g.rotate(rot*Math.PI/180);g.fillStyle=col+'cc';g.strokeStyle='#17211d66';g.lineWidth=1.5;g.fillRect(-w/2*P.s,-d/2*P.s,w*P.s,d*P.s);g.strokeRect(-w/2*P.s,-d/2*P.s,w*P.s,d*P.s);g.restore()}
 g.fillStyle='#17211d';g.font='600 21px "Hanken Grotesk",system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';for(const [t,x,y] of P.labels)g.fillText(t,x,y);g.restore()}
function homeMapTap(e){const h=inside,P=h.H.P,r=wmap.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*wmap.width/h.k+P.box[0],y=((e.clientY-r.top)/r.height*wmap.height-h.top)/h.k+P.box[1],p=routeIn(h.H,h.x,h.z,...plW(P,x,y));if(p){h.touched=true;h.path=p;h.turn=true;h.look=null;h.sp=3}}
// each frame while a trip is under way
function tripStep(now){if(trip.fly){flightStep(now);return}if(trip.H&&!trip.dead&&walk.balc&&!inside){if(!trip.w)trip.w=now;if(now-trip.w>350)stepIn()}}
goIn.onclick=()=>{const B=walk.balc;if(B&&!trip&&!inside&&canEnter(B.id,B.floor)){openHome(B)}};
