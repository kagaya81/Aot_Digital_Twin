// ---- renderer, camera ----
const mq=q=>matchMedia(q).matches;
const PHONE=mq('(max-width:760px)')||mq('(pointer:coarse)'), CALM=mq('(prefers-reduced-motion: reduce)');
const loadEl=document.getElementById('loading'),loadBar=document.getElementById('loadBar'),loadTxt=document.getElementById('loadTxt');
const step=(t,k)=>{loadTxt.textContent=t;loadBar.style.transform=`scaleX(${k})`;return new Promise(r=>setTimeout(r,20))};
const view=document.getElementById('view');
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
const wantGL=/webgl/.test(location.hash)||store('aot-gl')==='1';
const renderer=new THREE.WebGPURenderer({antialias:true,reversedDepthBuffer:true,logarithmicDepthBuffer:true,powerPreference:'high-performance',forceWebGL:wantGL});
// if the graphics device fails, start again on WebGL 2
const toGL=()=>{if(!wantGL&&store('aot-gl')!=='1'){store('aot-gl','1');if(store('aot-gl')==='1')location.reload()}};
renderer.onDeviceLost=toGL;addEventListener('unhandledrejection',e=>{if(/popErrorScope|device (was |is )?lost|Instance (reference|dropped)/i.test(String(e.reason&&e.reason.message||e.reason)))toGL()});
await renderer.init();
const GPU=!!renderer.backend.isWebGPUBackend;
// tier 2: ambient occlusion, mirror reflections, grass underfoot. tier 1: glow and colour grading. tier 0: plain WebGL 2 drawing
const TOP=GPU?(PHONE?1:2):0;let tier=TOP;try{if(localStorage.getItem('aot-q')==='fast')tier=0}catch(e){}
let dpr=Math.min(devicePixelRatio,PHONE?1.75:2);renderer.setPixelRatio(dpr);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;renderer.outputColorSpace=THREE.SRGBColorSpace;
view.appendChild(renderer.domElement);
const scene=new THREE.Scene();scene.fog=new THREE.Fog(0xcfe3ee,450,1550);
const camera=new THREE.PerspectiveCamera(45,1,0.25,4000);
const controls=new OrbitControls(camera,renderer.domElement);
controls.enableDamping=true;controls.maxPolarAngle=Math.PI*0.495;controls.minDistance=3;controls.maxDistance=900;
await step('Laying out the site plan',.15);

// ---- helpers ----
const toW=(p)=>[p[0]*S-W*S/2,p[1]*S-H*S/2];   // plan px -> world x,z
function rnd(seed){let s=seed;return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function canvasTex(draw,w,h,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=PHONE?4:8;return t}
function shapeOf(pts,holes=[]){const sh=new THREE.Shape(pts.map(p=>{const [x,z]=toW(p);return new THREE.Vector2(x,-z)}));
 for(const h of holes)sh.holes.push(new THREE.Path(h.map(p=>{const [x,z]=toW(p);return new THREE.Vector2(x,-z)})));return sh}
function extrude(sh,depth,y0=0){const g=new THREE.ExtrudeGeometry(sh,{depth,bevelEnabled:false});g.rotateX(-Math.PI/2);g.translate(0,y0,0);return g}
const worldShape=p=>new THREE.Shape(p.map(a=>new THREE.Vector2(a[0],-a[1])));
// a square bar from A to B (vectors), w tall and d deep
function bar(list,A,B,w,d){const x=B.clone().sub(A),L=x.length();x.normalize();const up=Math.abs(x.y)>.95?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0),z=x.clone().cross(up).normalize(),y=z.clone().cross(x);
 list.push(new THREE.Matrix4().makeBasis(x.multiplyScalar(L),y.multiplyScalar(w),z.multiplyScalar(d)).setPosition(A.clone().add(B).multiplyScalar(.5)))}
const inPoly=(p,a)=>{let c=false;for(let i=0,j=a.length-1;i<a.length;j=i++)if((a[i][1]>p[1])!==(a[j][1]>p[1])&&p[0]<(a[j][0]-a[i][0])*(p[1]-a[i][1])/(a[j][1]-a[i][1])+a[i][0])c=!c;return c};

// ---- geometry traced from the site plan ----
/*F*/
// pools retraced from the plan with its printed numbers taken out
F.pools=__POOLS__;
// every stack redrawn from its real floor plan (type and mirroring from the developer's chart), at true size, fitted to the coloured outlines on the site plan
F.stacks=__STACKS__;
F.far=__FAR__;
const IN_BLOCK=(()=>{const L=Object.values(F.stacks).map(s=>{const c=s.poly.reduce((a,p)=>[a[0]+p[0]/s.poly.length,a[1]+p[1]/s.poly.length],[0,0]);return s.poly.map(p=>{const l=Math.hypot(p[0]-c[0],p[1]-c[1]),k=1+4/l;return[c[0]+(p[0]-c[0])*k,c[1]+(p[1]-c[1])*k]})});return(x,y)=>L.some(p=>inPoly([x,y],p))})();
// planted beds on the plan that are not under a tree crown [x, y, radius] in plan pixels
const SHRUBS=__SHRUBS__;

// ---- sky, sun and reflections ----
const skyU={sunDir:{value:new THREE.Vector3(0,1,0)},zen:{value:new THREE.Color()},hor:{value:new THREE.Color()},glow:{value:new THREE.Color()},dusk:{value:0},day:{value:1},disc:{value:1},gnd:{value:new THREE.Color()}};
const U={};for(const k in skyU)U[k]=uniform(skyU[k].value);const syncSky=()=>{U.dusk.value=skyU.dusk.value;U.day.value=skyU.day.value;U.disc.value=skyU.disc.value};
const uNight=uniform(0),uSun=uniform(new THREE.Color()),uWind=uniform(CALM?0:1);
const skyMat=new THREE.MeshBasicNodeMaterial({side:THREE.BackSide,depthTest:false,depthWrite:false,fog:false});
skyMat.colorNode=Fn(()=>{const d=normalize(positionLocal).toVar(),y=max(d.y,0).toVar(),sd=U.sunDir,s=max(dot(d,sd),0).toVar(),lit=max(U.day,U.dusk);
 const side=pow(max(dot(normalize(d.xz.add(1e-5)),normalize(sd.xz.add(1e-5))),0),2);
 const h=mix(U.hor,U.glow,U.dusk.mul(side.mul(.75).add(.25))).toVar(),c=mix(h,U.zen,pow(y,.5)).toVar();
 c.addAssign(U.glow.mul(pow(s,8).mul(.18).add(pow(s,70).mul(.45))).mul(lit));
 // clouds: thickness from layered noise, brighter where the side facing the sun is thinner
 const q=d.xz.div(d.y.max(.0).add(.14)).toVar(),oct=PHONE?4:6,den=p=>mx_fractal_noise_float(vec3(p.mul(1.05),3.7),oct,2.05,.52,1).mul(.62).add(.5);
 const n=den(q).toVar(),n2=den(q.add(normalize(sd.xz.add(1e-4)).mul(.16))),a=smoothstep(.5,.8,n).mul(smoothstep(.015,.2,d.y)).mul(.92).toVar();
 const sh=clamp(n.sub(n2).mul(1.7).add(.86).sub(n.sub(.6).mul(.4)),.62,1.1);
 const cl=mix(vec3(.05,.055,.08),mix(vec3(1.12,1.1,1.06),h.mul(1.5),U.dusk.mul(.75)),max(U.day,U.dusk.mul(.75))).mul(sh).add(U.glow.mul(pow(s,14)).mul(.5).mul(oneMinus(a.mul(.7))));
 c.assign(mix(c,cl,a));c.addAssign(vec3(30,26,20).mul(U.disc).mul(U.day).mul(smoothstep(.99965,.99985,s)).mul(oneMinus(a.mul(.85))));
 return mix(c,mix(h,U.gnd,smoothstep(0,.12,d.y.negate())),stepN(d.y,0))})();
const dome=new THREE.Mesh(new THREE.SphereGeometry(1000,48,24),skyMat);dome.renderOrder=-100;dome.frustumCulled=false;scene.add(dome);
const envScene=new THREE.Scene();envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10,32,16),skyMat));
const pmrem=new THREE.PMREMGenerator(renderer);let envRT=null;
const hemi=new THREE.HemisphereLight(0xfff4e4,0x8a8a72,.35);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff3df,3);sun.castShadow=true;
{const m=PHONE?2048:4096;sun.shadow.mapSize.set(m,m)}Object.assign(sun.shadow.camera,{left:-210,right:210,top:210,bottom:-210,near:10,far:1200});
sun.shadow.bias=GPU?.0004:-0.0003;sun.shadow.normalBias=.12;sun.shadow.radius=1.6;sun.shadow.autoUpdate=false;scene.add(sun,sun.target);
const NIGHT=[];                                   // materials whose glow follows the time of day: [material, strength]
const nightOnly=[];                               // objects shown only after dusk
const CROWN=2.3;                                  // charcoal louvre band and white cap above the top storey
const redraw=()=>{sun.shadow.needsUpdate=true};

// ---- ground: the plan itself, blended into a wider lawn ----
const grain=canvasTex(g=>{const r=rnd(3),d=g.createImageData(256,256);for(let i=0;i<65536;i++){const v=150+r()*105;d.data.set([v,v,v,255],i*4)}g.putImageData(d,0,0);
 g.globalAlpha=.5;g.filter='blur(1px)';g.drawImage(g.canvas,0,0)},256,256,false);
const grassTex=canvasTex(g=>{const r=rnd(5);g.fillStyle='#86a062';g.fillRect(0,0,512,512);
 for(let i=0;i<260;i++){const x=r()*512,y=r()*512,R=20+r()*70,k=r()<.5;for(const dx of[-512,0,512])for(const dy of[-512,0,512]){if(x+dx<-R||x+dx>512+R||y+dy<-R||y+dy>512+R)continue;
  const gr=g.createRadialGradient(x+dx,y+dy,0,x+dx,y+dy,R);gr.addColorStop(0,k?'#6f955022':'#b2c98420');gr.addColorStop(1,'#0000');g.fillStyle=gr;g.fillRect(x+dx-R,y+dy-R,2*R,2*R)}}
 for(let i=0;i<30000;i++){g.fillStyle=r()<.5?'#5d824018':'#d3e2a01a';g.fillRect(r()*512,r()*512,1.5,1.5)}},512,512);
grassTex.repeat.set(75,75);
// close-up detail: blades for planted areas, stone with joints for paths, chosen by the colour of the plan
const bladeTex=canvasTex(g=>{const r=rnd(15);g.fillStyle='#a9a9a9';g.fillRect(0,0,512,512);g.lineCap='round';for(let i=0;i<9000;i++){const v=90+r()*165|0,x=r()*512,y=r()*512,l=8+r()*16,a=r()*6.283;g.strokeStyle=`rgba(${v},${v},${v*.92|0},.75)`;g.lineWidth=1+r()*1.4;for(const dx of[0,-512])for(const dy of[0,-512]){g.beginPath();g.moveTo(x+dx,y+dy);g.lineTo(x+dx+Math.cos(a)*l,y+dy+Math.sin(a)*l);g.stroke()}}},512,512,false);
const stoneTex=canvasTex(g=>{const r=rnd(16);for(let j=0;j<4;j++)for(let i=0;i<2;i++){const v=196+r()*26|0;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect((i*256+(j%2)*128)%512,j*128,256,128);if(j%2&&i)g.fillRect(0,j*128,128,128)}
 for(let i=0;i<26000;i++){g.fillStyle=r()<.5?'#00000016':'#ffffff1c';g.fillRect(r()*512,r()*512,1+r()*2,1+r()*2)}g.fillStyle='#7d7d7d';for(let j=0;j<4;j++){g.fillRect(0,j*128,512,3);for(let i=0;i<2;i++)g.fillRect((i*256+(j%2)*128)%512,j*128,3,128)}},512,512,false);
const macro=p=>mx_noise_float(vec3(p.mul(.045),1.3)).mul(.10).add(mx_noise_float(vec3(p.mul(.31),7.1)).mul(.07)).add(1);
const groundMat=()=>{const m=new THREE.MeshStandardNodeMaterial({roughness:1,transparent:true,depthWrite:false,envMapIntensity:.9});return m};
// the ground has real openings where the pools are, so water lies below the paving
const poolHoles=()=>F.pools.map(p=>new THREE.Path(p.o.map(q=>{const [x,z]=toW(q);return new THREE.Vector2(x,-z)})));
const planGeo=(()=>{const w=W*S/2,h=H*S/2,s=new THREE.Shape([[-w,-h],[w,-h],[w,h],[-w,h]].map(a=>new THREE.Vector2(...a)));s.holes=poolHoles();const g=new THREE.ShapeGeometry(s),p=g.attributes.position,t=g.attributes.uv;for(let i=0;i<p.count;i++)t.setXY(i,(p.getX(i)+w)/(2*w),(p.getY(i)+h)/(2*h));return g})();
const plane=new THREE.Mesh(planGeo,groundMat());
const planTex=await new Promise((ok,no)=>new THREE.TextureLoader().load(GROUND,ok,undefined,no));
planTex.colorSpace=THREE.SRGBColorSpace;planTex.anisotropy=renderer.getMaxAnisotropy();
{const src=texture(planTex,uv()),p=positionWorld.xz,g=smoothstep(.012,.075,src.g.sub(max(src.r,src.b))).toVar();
 const blades=texture(bladeTex,p.mul(.62)).r.mul(.62).add(texture(bladeTex,p.mul(.17)).r.mul(.62)),stone=texture(stoneTex,p.mul(.42)).r.mul(1.22),dry=mix(src.rgb,vec3(.36,.35,.32),smoothstep(.02,.12,src.b.sub(src.r))),tint=mix(dry,src.rgb.mul(vec3(.66,.72,.5)),g.mul(oneMinus(smoothstep(.02,.12,src.b.sub(src.r)))));
 plane.material.colorNode=vec4(tint.mul(mix(stone,blades.mul(1.08),g)).mul(macro(p)),src.a);plane.material.roughnessNode=mix(float(.72),float(1),g)}
plane.rotation.x=-Math.PI/2;plane.receiveShadow=true;plane.renderOrder=-2;scene.add(plane);
const lawn=new THREE.Mesh((()=>{const s=new THREE.Shape(Array.from({length:72},(_,i)=>new THREE.Vector2(Math.cos(i/72*6.28319)*1600,Math.sin(i/72*6.28319)*1600)));s.holes=poolHoles();return new THREE.ShapeGeometry(s)})(),new THREE.MeshStandardNodeMaterial({roughness:1,envMapIntensity:.9}));
{const p=positionWorld.xz;lawn.material.colorNode=vec4(vec3(.125,.185,.06).mul(texture(bladeTex,p.mul(.62)).r.mul(.55).add(texture(bladeTex,p.mul(.13)).r.mul(.75))).mul(macro(p)).mul(mx_noise_float(vec3(p.mul(.012),4)).mul(.22).add(1)),1)}
lawn.rotation.x=-Math.PI/2;lawn.position.y=-.1;lawn.receiveShadow=true;scene.add(lawn);
await step('Drawing the facades',.3);

// ---- facade textures: COLS bays x ROWS storeys, drawn to scale (one bay about 3.2 m) ----
const COLS=6,ROWS=6,BP=PHONE?128:256;
const LOOK={
 real:{wall:'#f1f1ee',slab:'#a9a7a2',span:'#43474c',frame:'#2b2f34',glass:['#3e4d5d','#334150','#4a5a6a','#2a3643'],curt:['#8f8a84','#a39d95','#7b7873'],metal:.8,cp:.16},
 pale:{wall:'#fbfbf9',slab:'#ffffff',span:'#dcdedd',frame:'#8c9396',glass:['#a9b3b8','#9da8ae','#b4bdc1','#a2adb2'],curt:['#e6e6e3','#dededb','#eeeeec'],metal:.15,cp:.2},
 tenet:{wall:'#ddd7cb',slab:'#8f8b84',span:'#4c4d4e',frame:'#33363a',glass:['#46525d','#3b4650','#525e69','#323c46'],curt:['#a8a299','#b5afa6','#96918a'],metal:.7,cp:.2}};
// faint rain streaks and uneven paint
const weather=m=>{if(PHONE)return m;const n=toNode(m),p=positionWorld;n.colorNode=vec4(materialColor.rgb.mul(mx_noise_float(vec3(p.x.mul(.9),p.y.mul(.05),p.z.mul(.9))).mul(.045).add(mx_noise_float(p.mul(.16)).mul(.045)).add(.985)),materialColor.a);return n};
const toNode=m=>{if(m.isNodeMaterial)return m;const n=new THREE.MeshStandardNodeMaterial();n.copy(m);return n};
function facadeSet(kind,look,seed){const L=LOOK[look],r=rnd(seed),cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
 const N=cv(COLS*BP/2,ROWS*BP/2),nn=N.getContext('2d'),A=cv(COLS*BP,ROWS*BP),R=cv(COLS*BP/2,ROWS*BP/2),E=cv(COLS*BP/2,ROWS*BP/2),a=A.getContext('2d'),m=R.getContext('2d'),e=E.getContext('2d');
 const k=BP/100;nn.fillStyle='rgb(128,128,255)';nn.fillRect(0,0,N.width,N.height);nn.scale(k/2,k/2);a.scale(k,k);m.scale(k/2,k/2);e.scale(k/2,k/2);
 const rough=(x,y,w,h,ro,me)=>{m.fillStyle=`rgb(0,${Math.round(ro*255)},${Math.round(me*255)})`;m.fillRect(x,y,w,h)};
 rough(0,0,COLS*100,ROWS*100,.8,0);e.fillStyle='#000';e.fillRect(0,0,COLS*100,ROWS*100);
 const pick=l=>l[Math.floor(r()*l.length)];
 // a pane of glass, sometimes with a curtain behind it and a light on at night
 function pane(x,y,w,h,lit,cur){{const t=()=>128+Math.round((r()-.5)*9),x0=t(),y0=t(),q=nn.createLinearGradient(x,y,x+w,y+h);q.addColorStop(0,`rgb(${x0},${y0},255)`);q.addColorStop(1,`rgb(${x0+Math.round((r()-.5)*6)},${y0+Math.round((r()-.5)*6)},255)`);nn.fillStyle=q;nn.fillRect(x,y,w,h)}a.fillStyle=cur||pick(L.glass);a.fillRect(x,y,w,h);rough(x,y,w,h,cur?.3:.07,cur?.05:L.metal);
  const g=a.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'#0008');g.addColorStop(.16,'#0002');g.addColorStop(1,'#ffffff14');a.fillStyle=g;a.fillRect(x,y,w,h);
  if(cur){a.fillStyle='#0000000d';for(let i=0;i<w;i+=3.4)a.fillRect(x+i,y,1.4,h)}
  if(lit){const q=e.createLinearGradient(0,y,0,y+h);q.addColorStop(0,lit[0]);q.addColorStop(1,lit[1]);e.fillStyle=q;e.fillRect(x,y,w,h)}}
 const lights=()=>{const t=r();return t<.3?['#ffd9a0','#c98a4a']:t<.42?['#fff0d2','#d9b98c']:t<.5?['#9a6a38','#5a3a1c']:null};
 for(let c=0;c<COLS;c++)for(let f=0;f<ROWS;f++){const X=c*100,Y=f*100,lit=lights();a.save();
  if(kind==='win'){a.fillStyle=L.span;a.fillRect(X,Y,100,100);
   for(let h=0;h<2;h++){const x=X+h*50+5,lt=h&&r()<.4?lights():lit,cur=r()<L.cp?pick(L.curt):null;a.fillStyle=L.frame;a.fillRect(x,Y+9,40,80);
    for(let i=0;i<2;i++){pane(x+1.5+i*19,Y+10.5,17.6,52,lt,cur);pane(x+1.5+i*19,Y+65,17.6,22.5,lt,cur)}}
   a.fillStyle='#0006';a.fillRect(X,Y,100,6);a.fillStyle='#0002';a.fillRect(X,Y+6,100,8)}
  else if(kind==='bay'){a.fillStyle=L.span;a.fillRect(X,Y,100,100);const cur=r()<L.cp?pick(L.curt):null;a.fillStyle=L.frame;a.fillRect(X+3.6,Y+10,92.8,81);
   for(let i=0;i<3;i++){const x=X+4.8+i*30.6,c2=cur&&(i!==1||r()<.6)?cur:null;pane(x,Y+11.5,28.8,50,lit,c2);pane(x,Y+63.5,28.8,26,lit,c2)}
   a.fillStyle='#0007';a.fillRect(X,Y,100,8);a.fillStyle='#0003';a.fillRect(X,Y+8,100,9)}
  else if(kind==='door'){a.fillStyle=L.frame;a.fillRect(X,Y,100,100);const cur=r()<L.cp?pick(L.curt):null,h=r()<.5;
   for(let i=0;i<4;i++)pane(X+1.4+i*24.8,Y+12,22.6,81,lit,cur&&(h||i===0||i===3)?cur:null);
   a.fillStyle='#8b8883';a.fillRect(X,Y,100,14);a.fillRect(X,Y,9,100);a.fillRect(X+91,Y,9,100);a.fillRect(X,Y+95,100,5);const g=a.createLinearGradient(0,Y+10,0,Y+48);g.addColorStop(0,'#000a');g.addColorStop(1,'#0000');a.fillStyle=g;a.fillRect(X,Y+10,100,38)}
  else if(kind==='wall'){a.fillStyle=L.wall;a.fillRect(X,Y,100,100);a.fillStyle='#00000005';for(let i=0;i<16;i++)a.fillRect(X+r()*100,Y+r()*80,.8,14+r()*20);
   a.fillStyle='#0000001c';a.fillRect(X,Y+98.6,100,1);
   if(c){const w=c%2?30:22,x=X+(c%3===0?14:c%3===1?52:36);a.fillStyle='#0000002e';a.fillRect(x-1.5,Y+17,w+5,44);a.fillStyle=L.frame;a.fillRect(x-1,Y+16,w+2,42);
    pane(x,Y+17,w/2-.8,40,lit,null);pane(x+w/2+.4,Y+17,w/2-.8,40,lit,null);a.fillStyle='#fff8';a.fillRect(x-2,Y+58,w+4,2.2);
    if(c===3||c===5){a.fillStyle='#c5c7c5';a.fillRect(X+64,Y+20,24,50);rough(X+64,Y+20,24,50,.5,.3);a.fillStyle='#6f7678';for(let i=0;i<12;i++)a.fillRect(X+65,Y+22+i*4,22,1.7)}}}
  else if(kind==='core'){a.fillStyle='#efefec';a.fillRect(X,Y,100,100);a.fillStyle='#0000001c';a.fillRect(X,Y+98.6,100,1);
   a.fillStyle='#d9d8d4';a.fillRect(X+16,Y+18,68,46);a.fillStyle='#23272b';a.fillRect(X+22,Y+22,62,42);a.fillStyle='#3a4046';a.fillRect(X+22,Y+48,62,16);
   rough(X+22,Y+22,62,42,.6,.1);if(r()<.6){e.fillStyle='#8a6a44';e.fillRect(X+24,Y+24,58,8)}}
  else if(kind==='condo'){a.fillStyle='#efece4';a.fillRect(X,Y,100,100);a.fillStyle='#0000001a';a.fillRect(X,Y+97,100,3);const cur=r()<.35?pick(['#cfc9bd','#ddd8cd','#b9b3a7']):null;
   if(c%3===0){a.fillStyle='#2b3035';a.fillRect(X+8,Y+10,84,86);for(let i=0;i<3;i++)pane(X+11+i*26.4,Y+14,24.8,56,lit,cur&&i!==1?cur:null);a.fillStyle='#8fa3a8';a.fillRect(X+6,Y+62,88,30);rough(X+6,Y+62,88,30,.2,.3);a.fillStyle='#e6e3da';a.fillRect(X+4,Y+92,92,8);a.fillStyle='#4a5054';a.fillRect(X+6,Y+60,88,2)}
   else{a.fillStyle='#3a4046';a.fillRect(X+15,Y+22,70,56);for(let i=0;i<3;i++)pane(X+17+i*22.4,Y+24,21,52,lit,cur);a.fillStyle='#dad6cb';a.fillRect(X+11,Y+79,78,4)}}
  else if(kind==='hdb'){a.fillStyle='#eeebe3';a.fillRect(X,Y,100,100);a.fillStyle='#cfcabf';a.fillRect(X,Y+90,100,10);a.fillStyle='#0002';a.fillRect(X,Y+88,100,2);
   for(const x of[8,56]){a.fillStyle='#5b646a';a.fillRect(X+x,Y+24,36,42);const l=r()<.5?lights():null;for(let i=0;i<3;i++)pane(X+x+1+i*11.7,Y+25,10.6,40,l,r()<.3?'#d5d0c6':null)}}
  a.restore()}
 const mk=(c,s)=>{const t=new THREE.CanvasTexture(c);if(s)t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=PHONE?4:12;return t};
 const mr=mk(R,false),mat=new THREE.MeshStandardMaterial({map:mk(A,true),roughnessMap:mr,metalnessMap:mr,roughness:1,metalness:1,normalMap:mk(N,false),envMapIntensity:1.15,emissive:0xffffff,emissiveMap:mk(E,true),emissiveIntensity:0,vertexColors:true});
 const out=weather(mat);NIGHT.push([out,look==='pale'?0:1.5]);return out}

// ---- walls whose windows line up with the bays: every wall holds a whole number of them ----
class Walls{constructor(n){this.p=[];this.n=[];this.t=[];this.c=[];this.ix=Array.from({length:n},()=>[])}
 vert(x,y,z,nx,ny,nz,u,v,c,k){this.p.push(x,y,z);this.n.push(nx,ny,nz);this.t.push(u,v);this.c.push(c[0]*k,c[1]*k,c[2]*k)}
 // pts: world [x,z] outline; storeys: how many; colour(f): rgb for a storey; type(a,b,L): material group, bays, first column
 prism(pts,y0,storeys,sh,{type,colour=()=>[1,1,1],roof=[1,1,1],top=0,row=0,shade=.62,skip=0,gap=-1}){
  let A=0;pts.forEach((a,i)=>{const b=pts[(i+1)%pts.length];A+=a[0]*b[1]-b[0]*a[1]});const s=Math.sign(A);
  pts.forEach((a,i)=>{let b=pts[(i+1)%pts.length];const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.05)return;
   const nx=(b[1]-a[1])/L*s,nz=-(b[0]-a[0])/L*s;let l=a,r=b;if((b[0]-a[0])*nz-(b[1]-a[1])*nx<0){l=b;r=a}
   const [g,bays,c0]=type(a,b,L,i),u0=c0/COLS,u1=(c0+bays)/COLS;
   for(let f=skip;f<storeys;f++){if(f===gap)continue;const last=f===storeys-1,ya=y0+f*sh,yb=ya+sh+(last?top:0),c=colour(f+1),k=this.p.length/3,sA=f?1:shade,sB=1,va=(f+row)/ROWS,vb=va+(yb-ya)/sh/ROWS;
    this.vert(l[0],ya,l[1],nx,0,nz,u0,va,c,sA);this.vert(r[0],ya,r[1],nx,0,nz,u1,va,c,sA);this.vert(r[0],yb,r[1],nx,0,nz,u1,vb,c,sB);this.vert(l[0],yb,l[1],nx,0,nz,u0,vb,c,sB);
    this.ix[g].push(k,k+1,k+2,k,k+2,k+3)}});
  const v2=pts.map(p=>new THREE.Vector2(p[0],p[1])),tri=THREE.ShapeUtils.triangulateShape(v2,[]),k=this.p.length/3,yt=y0+storeys*sh+top;
  for(const p of pts)this.vert(p[0],yt,p[1],0,1,0,p[0]/6,p[1]/6,roof,1);
  for(const [a,b,c] of tri){const o=(v2[b].x-v2[a].x)*(v2[c].y-v2[a].y)-(v2[c].x-v2[a].x)*(v2[b].y-v2[a].y);this.ix[0].push(k+a,k+(o>0?c:b),k+(o>0?b:c))}}
 geo(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.t,2));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));
  const all=[];this.ix.forEach((x,i)=>{g.addGroup(all.length,x.length,i);for(const v of x)all.push(v)});g.setIndex(all);return g}}
const lin=hex=>{const c=new THREE.Color(hex);return[c.r,c.g,c.b]};
const roofTex=canvasTex(g=>{const r=rnd(9);g.fillStyle='#c9c6be';g.fillRect(0,0,256,256);for(let i=0;i<4;i++)for(let j=0;j<4;j++){g.fillStyle=r()<.5?'#00000008':'#ffffff10';g.fillRect(i*64,j*64,64,64)}
 g.fillStyle='#00000018';for(let i=0;i<4;i++){g.fillRect(i*64,0,1.5,256);g.fillRect(0,i*64,256,1.5)}for(let i=0;i<5000;i++){g.fillStyle=r()<.5?'#0000000d':'#ffffff14';g.fillRect(r()*256,r()*256,2,2)}},256,256);
const TYPEINFO=Object.fromEntries([['C1','3-bedroom',78,840,5],['C2P','3-bedroom premium',81,872,5],['C3S','3-bedroom with study',86,926,6],['C4S','3-bedroom with study',88,947,6],['D1','4-bedroom',95,1023,6],['D2F','4-bedroom flexi',112,1206,11],['D3F','4-bedroom flexi',111,1195,11],['D4P','4-bedroom premium',112,1206,11],['E1','5-bedroom',126,1356,11]].map(([t,n,m,f,b])=>[t,`${t}, ${n}, ${m} sqm (${f.toLocaleString('en')} sqft) with ${b===11?'an':'a'} ${b} sqm balcony`]));
const roofMat=new THREE.MeshStandardMaterial({map:roofTex,roughness:.95,vertexColors:true});
const roofPlain=new THREE.MeshStandardMaterial({color:0xbdbab2,roughness:.95});
const whiteMat=weather(new THREE.MeshStandardMaterial({color:0xefeeea,roughness:.72}));
const bladeMat=new THREE.MeshStandardMaterial({color:0x51555d,roughness:.5,metalness:.2}),ledgeMat=new THREE.MeshStandardMaterial({color:0x8d8983,roughness:.7});
const bronzeMat=new THREE.MeshStandardMaterial({color:0x5f3f35,roughness:.6,metalness:.1}),paleMat=new THREE.MeshStandardMaterial({color:0xd5d7d6,roughness:.7});
const drumMat=new THREE.MeshStandardMaterial({color:0x66676a,roughness:.65}),voidMat=new THREE.MeshStandardMaterial({color:0x1c1f22,roughness:.8});
const slatMat=new THREE.MeshStandardMaterial({color:0xa5793f,roughness:.5,metalness:.25}),timberMat=new THREE.MeshStandardMaterial({color:0x6b4732,roughness:.7});
const louvreTex=canvasTex(g=>{g.fillStyle='#4e5155';g.fillRect(0,0,512,64);for(let i=0;i<64;i++){g.fillStyle='#34373b';g.fillRect(i*8,0,3,64);g.fillStyle='#64686c';g.fillRect(i*8+3,0,1.4,64)}},512,64);
const crownMat=new THREE.MeshStandardMaterial({map:louvreTex,roughness:.55,metalness:.2});
const barTex=canvasTex(g=>{g.fillStyle='#000';g.fillRect(0,0,256,96);g.fillStyle='#fff';g.fillRect(0,0,256,8);g.fillRect(0,88,256,8);for(let i=0;i<17;i++)g.fillRect(i*15.6,0,5,96)},256,96,false);
const barMat=new THREE.MeshStandardMaterial({color:0x2a2d30,alphaMap:barTex,alphaTest:.45,side:THREE.DoubleSide,roughness:.6});
const railMat=new THREE.MeshStandardMaterial({color:0x3f4549,roughness:.35,metalness:.7});
const balcGlass=new THREE.MeshStandardMaterial({color:0x3d4d52,roughness:.04,metalness:.5,transparent:true,opacity:.62,depthWrite:false});
const lampMat=new THREE.MeshStandardMaterial({color:0xfff2dc,emissive:0xffc98a,emissiveIntensity:0});NIGHT.push([lampMat,6]);
const SETS={};
const matSet=(look)=>SETS[look]||(SETS[look]=[roofMat,facadeSet(look==='tenet'?'win':'bay',look,7),facadeSet('door',look,21),facadeSet('wall',look,33)]);
const coreMat=facadeSet('core','real',5);

// ---- pools: rippling water with a pale tiled floor and white coping ----
function rippleMaps(){const n=PHONE?128:256,r=rnd(17),wv=Array.from({length:16},(_,i)=>{const k=2+i*.75,a=r()*6.283;return[Math.round(Math.cos(a)*k),Math.round(Math.sin(a)*k),r()*6.283,1/(1+k*.35)]});
 const h=new Float32Array(n*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){let s=0;for(const w of wv)s+=w[3]*Math.sin(6.28319*(w[0]*x+w[1]*y)/n+w[2]);h[y*n+x]=s}
 const nd=new Uint8Array(n*n*4),cd=new Uint8Array(n*n*4),at=(x,y)=>h[((y+n)%n)*n+(x+n)%n];
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*4,dx=(at(x-1,y)-at(x+1,y))*n/256*1.6,dy=(at(x,y-1)-at(x,y+1))*n/256*1.6,l=Math.hypot(dx,dy,1);
  nd.set([(dx/l*.5+.5)*255,(dy/l*.5+.5)*255,(1/l*.5+.5)*255,255],i);const c=Math.pow(1-Math.min(1,Math.abs(at(x,y))*.55),5);cd.set([44+c*34,158+c*34,164+c*28,255],i)}
 const mk=(d,s)=>{const t=new THREE.DataTexture(d,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;if(s)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t};
 return[mk(nd,false),mk(cd,true)]}
const [ripN,ripC]=rippleMaps();ripN.repeat.set(1/11,1/11);ripC.repeat.set(1/5,1/5);
const WY=-.13,wp=positionWorld.xz,wT=time.mul(uWind);
const wn=(()=>{const a=texture(ripN,wp.mul(.085).add(vec2(wT.mul(.011),wT.mul(.007)))).xy,b=texture(ripN,wp.mul(.23).sub(vec2(wT.mul(.013),wT.mul(-.017)))).xy;return a.add(b.mul(.7)).sub(.85).mul(2)})();
const poolTile=canvasTex(g=>{const r=rnd(19);for(let j=0;j<32;j++)for(let i=0;i<32;i++){const v=r();g.fillStyle=`rgb(${60+v*50|0},${150+v*48|0},${158+v*46|0})`;g.fillRect(i*16,j*16,16,16)}g.strokeStyle='#d8efee70';g.lineWidth=1.2;for(let i=0;i<=32;i++){g.beginPath();g.moveTo(i*16,0);g.lineTo(i*16,512);g.moveTo(0,i*16);g.lineTo(512,i*16);g.stroke()}},512,512);
function waterMaterial(mirror,dark){const m=new THREE.MeshStandardNodeMaterial({roughness:mirror?1:.06,metalness:0,envMapIntensity:1}),wave=wn.mul(dark?.06:.16);
 const nW=normalize(vec3(wave.x,1,wave.y)),V=normalize(cameraPosition.sub(positionWorld)),F=pow(oneMinus(max(dot(normalize(vec3(wave.x.mul(.35),1,wave.y.mul(.35))),V),0)),3.2).mul(.92).add(.06).toVar();
 // the floor seen through moving water, with sunlight focused on it
 const p=wp.add(wn.mul(.22)),floor=texture(poolTile,p.mul(.36)).rgb,ca=texture(ripC,p.mul(.21)).g.mul(texture(ripC,p.mul(.13).add(wT.mul(.012))).g),deep=mix(vec3(.03,.235,.27),vec3(.014,.145,.195),mx_noise_float(vec3(wp.mul(.07),2)).mul(.5).add(.5));
 const body=dark?mix(vec3(.016,.034,.038),floor.mul(vec3(.3,.24,.2)),.16).mul(ca.mul(.7).add(.75)):mix(floor.mul(vec3(.42,.86,.9)),deep,.52).mul(ca.mul(1.5).add(.72));      // dark: a garden pond on dark stone
 m.normalNode=transformDirection(nW,cameraViewMatrix);m.colorNode=vec4(mirror?body.mul(oneMinus(F)):body,1);
 const R=reflect(V.negate(),nW),glint=pow(max(dot(R,U.sunDir),0),420).mul(uSun).mul(1.4).add(vec3(...(dark?[.02,.07,.09]:[.03,.42,.5])).mul(uNight).mul(ca.mul(1.4).add(.5)).mul(oneMinus(F)));
 if(mirror){m.emissiveNode=mirror.rgb.mul(F).add(glint)}else m.emissiveNode=glint;return m}
const waterPlain=waterMaterial(null),pondPlain=waterMaterial(null,true);let waterMirror=null,pondMirror=null;
// all pools share one water level, so one mirrored view of the scene serves them all
const mirRT=TOP===2?new THREE.RenderTarget(2,2,{type:THREE.HalfFloatType}):null,mirCam=new THREE.PerspectiveCamera(),mirSize=new THREE.Vector2(),flipW=new THREE.Matrix4().makeScale(1,-1,1).setPosition(0,2*WY,0),flipL=new THREE.Matrix4().makeScale(1,-1,1);
mirCam.matrixAutoUpdate=mirCam.matrixWorldAutoUpdate=false;
if(mirRT)[waterMirror,pondMirror]=[0,1].map(d=>waterMaterial(texture(mirRT.texture,vec2(screenUV.x,oneMinus(screenUV.y)).add(wn.mul(vec2(.012,.03)))),!!d));
function drawMirror(hide){renderer.getDrawingBufferSize(mirSize).multiplyScalar(.5).floor();mirRT.setSize(Math.max(2,mirSize.x),Math.max(2,mirSize.y));camera.updateMatrixWorld();
 mirCam.coordinateSystem=camera.coordinateSystem;mirCam._reversedDepth=camera.reversedDepth;mirCam.near=camera.near;mirCam.far=camera.far;mirCam.fov=camera.fov;mirCam.aspect=camera.aspect;
 mirCam.matrixWorld.copy(flipW).multiply(camera.matrixWorld).multiply(flipL);mirCam.matrixWorldInverse.copy(mirCam.matrixWorld).invert();mirCam.matrix.copy(mirCam.matrixWorld);mirCam.projectionMatrix.copy(camera.projectionMatrix);mirCam.projectionMatrix.elements[9]*=-1;mirCam.projectionMatrixInverse.copy(mirCam.projectionMatrix).invert();
 const was=[...waters,...hide].filter(o=>o.visible);for(const o of was)o.visible=false;dome.position.setFromMatrixPosition(mirCam.matrixWorld);const rt=renderer.getRenderTarget();renderer.setRenderTarget(mirRT);renderer.render(scene,mirCam);renderer.setRenderTarget(rt);for(const o of was)o.visible=true;dome.position.copy(camera.position)}
const waters=[];const setWater=on=>{for(const w of waters){const m=w.userData.dk?on&&pondMirror||pondPlain:on&&waterMirror||waterPlain;if(w.material!==m)w.material=m}};
const copingMat=new THREE.MeshStandardMaterial({color:0xefece4,roughness:.7});
for(const p of F.pools){const g=new THREE.ShapeGeometry(shapeOf(p.o));g.rotateX(-Math.PI/2);g.translate(0,WY,0);const m=new THREE.Mesh(g,p.dk?pondPlain:waterPlain);m.userData.dk=p.dk;m.receiveShadow=true;scene.add(m);waters.push(m)}
// stone edge: a 30 cm border from just above the paving down to the water; pale for the swimming pools, darker for the garden water
{const top=.015,hh=top-WY,cy=(top+WY)/2,E=[],J=[],M=new THREE.Matrix4(),Q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0),pale=new THREE.Color(0xc9c5bb),dark=new THREE.Color(0x7b7873);
 for(const p of F.pools){const w=p.o.map(toW),A=Math.abs(w.reduce((s,a,i)=>{const b=w[(i+1)%w.length];return s+a[0]*b[1]-b[0]*a[1]},0))/2,c=A>350?pale:dark;
  w.forEach((a,i)=>{const b=w[(i+1)%w.length],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<.01)return;Q.setFromAxisAngle(Y,-Math.atan2(dz,dx));E.push([M.compose(new THREE.Vector3((a[0]+b[0])/2,cy,(a[1]+b[1])/2),Q,new THREE.Vector3(L,hh,.3)).clone(),c]);J.push([M.compose(new THREE.Vector3(a[0],cy,a[1]),Q,new THREE.Vector3(.15,hh,.15)).clone(),c])})}
 const mat=weather(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.8}));
 for(const [L,g] of [[E,new THREE.BoxGeometry(1,1,1)],[J,new THREE.CylinderGeometry(1,1,1,14)]]){const im=new THREE.InstancedMesh(g,mat,L.length);L.forEach(([m,c],i)=>{im.setMatrixAt(i,m);im.setColorAt(i,c)});im.receiveShadow=true;scene.add(im)}}
await step('Planting the gardens',.5);

// ---- trees, palms and shrubs ----
const TREE={};
const merged=(A,B)=>{const w=A.width,h=A.height,a=A.getContext('2d').getImageData(0,0,w,h),b=B.getContext('2d').getImageData(0,0,w,h).data,d=new Uint8Array(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,o=((h-1-y)*w+x)*4;d[o]=a.data[i];d[o+1]=a.data[i+1];d[o+2]=a.data[i+2];d[o+3]=b[i]}
 const t=new THREE.DataTexture(d,w,h);t.colorSpace=THREE.SRGBColorSpace;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t};
// a spray of twigs carrying pointed, veined leaves
const leafPair=(()=>{const n=PHONE?256:512,k=n/512,r=rnd(41),A=document.createElement('canvas'),B=document.createElement('canvas');A.width=A.height=B.width=B.height=n;const a=A.getContext('2d',{willReadFrequently:true}),b=B.getContext('2d',{willReadFrequently:true});a.fillStyle='#76855c';a.fillRect(0,0,n,n);b.fillStyle='#000';b.fillRect(0,0,n,n);a.scale(k,k);b.scale(k,k);
 const leaf=(x,y,t,l,v)=>{for(const g of[a,b]){g.save();g.translate(x,y);g.rotate(t);g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(l*.45,-l*.34,l,0);g.quadraticCurveTo(l*.45,l*.34,0,0);if(g===a){const q=g.createLinearGradient(0,-l*.25,0,l*.25);q.addColorStop(0,`rgb(${v*.98|0},${Math.min(255,v*1.06)|0},${v*.62|0})`);q.addColorStop(1,`rgb(${v*.72|0},${v*.84|0},${v*.46|0})`);g.fillStyle=q}else g.fillStyle='#fff';g.fill();if(g===a){g.strokeStyle='#e4edc066';g.lineWidth=1;g.beginPath();g.moveTo(0,0);g.lineTo(l*.92,0);g.stroke()}g.restore()}};
 for(let i=0;i<(PHONE?70:96);i++){const an=r()*6.283,R=Math.sqrt(r())*150,x=256+Math.cos(an)*R,y=256+Math.sin(an)*R,t=an+(r()-.5)*1.5,len=46+r()*44,v=112+r()*125;for(const g of[a,b]){g.strokeStyle=g===a?'#6d5f42':'#fff';g.lineWidth=1.6;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(t)*len,y+Math.sin(t)*len);g.stroke()}
  for(let j=0;j<9;j++){const q=j/8*len;leaf(x+Math.cos(t)*q,y+Math.sin(t)*q,t+(j===8?0:(j%2?1:-1)*(.65+r()*.35)),21+r()*13,Math.min(250,v+(r()-.5)*34))}}
 return merged(A,B)})();
const frondPair=(()=>{const w=256,h=96,A=document.createElement('canvas'),B=document.createElement('canvas');A.width=B.width=w;A.height=B.height=h;const a=A.getContext('2d',{willReadFrequently:true}),b=B.getContext('2d',{willReadFrequently:true}),r=rnd(43);
 a.fillStyle='#8b9a6e';a.fillRect(0,0,w,h);b.fillStyle='#000';b.fillRect(0,0,w,h);
 for(const g of[a,b]){g.lineCap='round';g.strokeStyle=g===a?'#b5b98a':'#fff';g.lineWidth=5;g.beginPath();g.moveTo(0,h/2);g.lineTo(w-6,h/2);g.stroke()}
 for(let i=0;i<46;i++)for(const s of[-1,1]){const x=6+i*5.2,l=(1-Math.pow(Math.abs(i/46-.38)/.66,2))*44,v=Math.round(140+r()*90);
  for(const [g,c] of [[a,`rgb(${v},${v+6},${Math.round(v*.72)})`],[b,'#fff']]){g.strokeStyle=c;g.lineWidth=3.4;g.beginPath();g.moveTo(x,h/2);g.lineTo(Math.min(w-2,x+13),h/2+s*l);g.stroke()}}
 return merged(A,B)})();
// leaves are lit by the shape of the whole crown, not by each flat card
// sunlight also shines through them, and they stir in the wind
const leafy=(tex,o={})=>{const m=new THREE.MeshStandardNodeMaterial(Object.assign({map:tex,alphaTest:.34,side:THREE.DoubleSide,roughness:.68,vertexColors:true,envMapIntensity:.8,alphaToCoverage:TOP>0},o));m.normalNode=normalize(normalViewGeometry);m.alphaTestNode=mix(float(m.alphaTest),float(.07),smoothstep(PHONE?12:30,PHONE?110:230,cameraPosition.sub(positionWorld).length()));   // keep crowns full as the leaf picture shrinks
 const V=normalize(cameraPosition.sub(positionWorld)),back=pow(clamp(dot(V.negate(),U.sunDir),0,1),3).mul(.75).add(.10);m.emissiveNode=texture(tex,uv()).rgb.mul(vertexColor().rgb).mul(vec3(.36,.5,.07)).mul(uSun).mul(back).mul(.34);
 const w=positionLocal,sway=sin(wT.mul(1.3).add(w.x.mul(.35)).add(w.z.mul(.27))).mul(.035).add(sin(wT.mul(3.7).add(w.x.mul(2.1)).add(w.y.mul(1.7))).mul(.012));m.positionNode=w.add(vec3(sway,sway.mul(.35),sway.mul(.7)).mul(smoothstep(.4,5,w.y)));return m};
function cards(lobes,per,seed,hemiOnly=false){const r=rnd(seed),p=[],n=[],t=[],c=[],ix=[],Z=new THREE.Vector3(0,0,1),q=new THREE.Quaternion(),q2=new THREE.Quaternion(),d=new THREE.Vector3(),v=new THREE.Vector3();
 for(const [lx,ly,lz,lr] of lobes)for(let i=0;i<per;i++){const y=hemiOnly?r():1-2*(i+.5)/per,a=i*2.39996+r()*.7,s=Math.sqrt(1-y*y);d.set(Math.cos(a)*s,y,Math.sin(a)*s);
  q.setFromUnitVectors(Z,d);q2.setFromAxisAngle(d,r()*6.283);q.premultiply(q2);const k=p.length/3,sz=lr*(hemiOnly?.72:.6)*(.85+r()*.4);
  for(const [x,yy] of [[-1,-1],[1,-1],[1,1],[-1,1]]){v.set(x*sz,yy*sz,(x*yy)*sz*.16).applyQuaternion(q).addScaledVector(d,lr*(.52+(i%3)*.12));v.x+=lx;v.y+=ly;v.z+=lz;p.push(v.x,v.y,v.z);
   const nn=v.clone();nn.y+=.35;nn.normalize().lerp(d,.35).normalize();n.push(nn.x,nn.y,nn.z);t.push((x+1)/2,(yy+1)/2);const sh=Math.max(.42,Math.min(1,.68+v.y*.42));c.push(sh,sh,sh)}
  ix.push(k,k+1,k+2,k,k+2,k+3)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(t,2));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);return g}
const RAIN=[[0,.16,0,.5],[.62,.02,.1,.42],[-.6,.04,.12,.42],[.12,.05,.62,.42],[-.08,.03,-.62,.42],[.42,-.03,-.42,.36],[-.42,-.02,.46,.36],[.45,-.02,.5,.34],[-.46,-.03,-.4,.36]];
const LOBES=[[[.05,.42,0,.46],[.5,.02,.14,.42],[-.38,.1,.4,.44],[-.1,-.02,-.52,.42],[-.52,-.12,-.16,.36],[.3,-.2,.48,.34],[.34,.18,-.36,.38]],[[0,.72,.04,.36],[.24,.3,-.2,.44],[-.3,.24,.16,.42],[.06,-.12,.4,.42],[.36,-.2,.02,.38],[-.28,-.24,-.32,.42]]];
{const per=PHONE?5:10,r=rnd(11),greens=[0x5f8a3f,0x6f9a48,0x4f7a38,0x82a552,0x5a8544,0x74954a];
 const leafMat=leafy(leafPair),coreG=LOBES.map(L=>mergeGeometries(L.map(([x,y,z,q],i)=>{const g=new THREE.IcosahedronGeometry(q*.24,PHONE?0:1);g.translate(x,y,z);return g})));
 const inner=new THREE.MeshStandardMaterial({color:0x92a274,roughness:1,envMapIntensity:.6});
 const trunkG=new THREE.CylinderGeometry(.6,1,1,7);trunkG.translate(0,.5,0);const barkMat=new THREE.MeshStandardMaterial({color:0x7a6650,roughness:1});
 TREE.leaf=leafMat;TREE.bark=barkMat;
 const court=[[594,919,44],[777,433,30],[915,361,24],[924,463,24],[1031,450,30],[258,481,34],[355,474,32],[168,464,44],[150,500,22],[1056,567,15],[1103,596,15],[1108,639,15],[1080,612,16],[1236,700,24],[1262,782,24],[1310,918,26],[535,941,34],[650,900,34],[715,275,30],[140,545,26],[305,392,34],[1170,860,24],[840,560,20],[1000,330,24]];
 const clear=(x,y,k=1)=>court.some(c=>Math.hypot(x-c[0],y-c[1])<c[2]*k);
 const poolPts=F.pools.flatMap(p=>p.o);
 const list=[[],[]],palms=[];
 F.trees.forEach(([x,y,rp])=>{if(court.some(c=>Math.hypot(x-c[0],y-c[1])<c[2])||IN_BLOCK(x,y))return;const [wx,wz]=toW([x,y]),R=Math.max(1.2,rp*S*1.05),near=poolPts.some(p=>Math.hypot(p[0]-x,p[1]-y)<rp+13);
  if(near&&r()<.34)palms.push([wx,wz,5.5+r()*3.5]);else list[r()<.6?0:1].push([wx,wz,R*1.12,1.5+R*.75+r()*1.1])});
 // greenery beyond the estate (decorative): scattered clear of roads, buildings and the strip between the estate and the TPE
 {const pxOf=p=>p.map(([x,z])=>[(x+W*S/2)/S,(z+H*S/2)/S]);const keep=[...F.far.b.map(t=>pxOf(t[2])),...F.far.h.map(([x,z,w,d])=>{const q=Math.max(w,d)/2;return pxOf([[x-q,z-q],[x+q,z-q],[x+q,z+q],[x-q,z+q]])}),...F.far.p.map(pxOf),...F.far.d.map(pxOf),...F.nb.tenet.map(t=>t.poly),...F.nb.hdb.map(t=>t.poly),...F.nb.sub.map(t=>t.poly),F.nb.subSite],rd=[];for(const [k,p] of F.far.r)for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let s=0;s<L;s+=5)rd.push([a[0]+(b[0]-a[0])*s/L,a[1]+(b[1]-a[1])*s/L,k==='r'?7:11])}
  for(const q of F.nb.roads)for(let i=1;i<q.pts.length;i++){const a=toW(q.pts[i-1]),b=toW(q.pts[i]),L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(Math.hypot(...a)>2500&&Math.hypot(...b)>2500&&L<2000)continue;for(let s=0;s<L;s+=5){const x=a[0]+(b[0]-a[0])*s/L,z=a[1]+(b[1]-a[1])*s/L;if(Math.hypot(x,z)<850)rd.push([x,z,q.kind==='st62'?8:21])}}
  const want=PHONE?380:1100;let n=0;for(let k=0;k<9000&&n<want;k++){const a=r()*6.283,D=150+Math.sqrt(r())*560,cx=Math.cos(a)*D,cz=Math.sin(a)*D,m=4+Math.floor(r()*12);
   for(let j=0;j<m;j++){const x=cx+(r()+r()-1)*30,z=cz+(r()+r()-1)*30,px=[(x+W*S/2)/S,(z+H*S/2)/S];
    if(px[0]>-40&&px[0]<1900&&px[1]>-250&&px[1]<1330&&!(px[0]<60&&px[1]>440))continue;
    if(keep.some(q=>{const c=q.reduce((s,p)=>[s[0]+p[0]/q.length,s[1]+p[1]/q.length],[0,0]);return inPoly(px,q.map(p=>[c[0]+(p[0]-c[0])*1.25,c[1]+(p[1]-c[1])*1.25]))}))continue;
    if(rd.some(q=>Math.hypot(q[0]-x,q[1]-z)<q[2]))continue;const R=2.6+r()*2.8;list[r()<.7?0:1].push([x,z,R,1.6+R*.7+r()]);n++}}
  // trees in the grounds of the Pasir Ris condos
  const grow=q=>{const c=q.reduce((s,p)=>[s[0]+p[0]/q.length,s[1]+p[1]/q.length],[0,0]);return q.map(p=>[c[0]+(p[0]-c[0])*1.12,c[1]+(p[1]-c[1])*1.12])},K=keep.map(grow);for(const [k,,p] of [...F.far.b,...[...F.nb.hdb,...F.nb.tenet].map(b=>[0,0,b.n.map(toW)])]){if(k==='h')continue;for(let j=0;j<(PHONE?3:9);j++){const q=p[Math.floor(r()*p.length)],a=r()*6.283,d=7+r()*13,x=q[0]+Math.cos(a)*d,z=q[1]+Math.sin(a)*d,px=[(x+W*S/2)/S,(z+H*S/2)/S];if(K.some(o=>inPoly(px,o))||rd.some(o=>Math.hypot(o[0]-x,o[1]-z)<o[2]-2))continue;const R=2+r()*2.2;list[r()<.6?0:1].push([x,z,R,1.5+R*.7+r()])}}}
 const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0),col=new THREE.Color(),V=new THREE.Vector3(),SC=new THREE.Vector3();
 const all=list[0].length+list[1].length,trunks=new THREE.InstancedMesh(trunkG,barkMat,all+palms.length);let ti=0;
 list.forEach((L,k)=>{const lv=new THREE.InstancedMesh(cards(LOBES[k],per,51+k),leafMat,L.length),co=new THREE.InstancedMesh(coreG[k],inner,L.length);
  L.forEach(([x,z,R,th],i)=>{const cy=th+R*.62,sy=.8+r()*.42;Q.setFromAxisAngle(Y,r()*6.283);M.compose(V.set(x,cy,z),Q,SC.set(R,R*sy,R));lv.setMatrixAt(i,M);co.setMatrixAt(i,M);
   col.setHex(greens[Math.floor(r()*greens.length)]).offsetHSL((r()-.5)*.025,(r()-.5)*.08,(r()-.5)*.05).multiplyScalar(1.75);lv.setColorAt(i,col);co.setColorAt(i,col.multiplyScalar(.62));
   const w=.07+R*.036;M.compose(V.set(x,0,z),Q.identity(),SC.set(w,cy,w));trunks.setMatrixAt(ti++,M)});
  lv.castShadow=true;lv.receiveShadow=co.receiveShadow=true;co.castShadow=true;scene.add(lv,co)});
 // rain trees: broad flat crowns on forking limbs, along the expressway side and Tampines St 62 (from the site photos)
 {const spots=[];for(const q of F.nb.roads){if(q.kind==='tpe'){const s=[];for(let i=1;i<q.pts.length;i++){const a=toW(q.pts[i-1]),b=toW(q.pts[i]),L=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let t=0;t<L;t+=15+r()*8)s.push([a[0]+(b[0]-a[0])*t/L,a[1]+(b[1]-a[1])*t/L,(b[0]-a[0])/L,(b[1]-a[1])/L])}
    for(const [x,z,dx,dz] of s)for(const e of[-1,1]){const X=x-dz*19*e,Z=z+dx*19*e;if(Math.hypot(X-10,Z)<330)spots.push([X+(r()-.5)*4,Z+(r()-.5)*4,5+r()*2.6])}}
   else for(let i=1;i<q.pts.length;i++){const a=toW(q.pts[i-1]),b=toW(q.pts[i]),L=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let t=4;t<L;t+=14+r()*8)for(const e of[-1,1]){const X=a[0]+(b[0]-a[0])*t/L-(b[1]-a[1])/L*6.6*e,Z=a[1]+(b[1]-a[1])*t/L+(b[0]-a[0])/L*6.6*e;if(Math.hypot(X,Z)<260)spots.push([X,Z,4+r()*2])}}}
  const gate=toW([575,1300]),bad=[...F.nb.tenet,...F.nb.hdb,...F.nb.sub].map(t=>t.poly.map(toW)),lines=F.nb.roads.flatMap(q=>q.pts.slice(1).map((p,i)=>[toW(q.pts[i]),toW(p),q.kind==='tpe'?14:4.6])),seg=(p,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz)));return Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dz*t)};
  const gx=p=>[(p[0]+W*S/2)/S,(p[1]+H*S/2)/S],ok=spots.filter(p=>!(gx(p)[0]>395&&gx(p)[0]<835&&gx(p)[1]>1280&&gx(p)[1]<1640)&&Math.hypot(p[0]-gate[0],p[1]-gate[1])>16&&!bad.some(b=>inPoly(p,b))&&!lines.some(l=>seg(p,l[0],l[1])<l[2]));
  const limb=[];for(let i=0;i<5;i++){const a=i*1.257;limb.push(new THREE.CylinderGeometry(.03,.06,.75,5).translate(0,.37,0).rotateZ(-.85).rotateY(a).translate(0,.62,0))}
  const tg=mergeGeometries([new THREE.CylinderGeometry(.06,.1,.66,7).translate(0,.33,0),...limb]),tm=new THREE.InstancedMesh(tg,barkMat,ok.length),lv=new THREE.InstancedMesh(cards(RAIN,PHONE?5:8,57),leafMat,ok.length);
  ok.forEach(([x,z,R],i)=>{const hh=R*1.05+1.5;Q.setFromAxisAngle(Y,r()*6.283);M.compose(V.set(x,0,z),Q,SC.set(R*.8,hh,R*.8));tm.setMatrixAt(i,M);M.compose(V.set(x,hh+R*.12,z),Q,SC.set(R,R*.62,R));lv.setMatrixAt(i,M);lv.setColorAt(i,col.setHex(greens[Math.floor(r()*greens.length)]).offsetHSL((r()-.5)*.03,.04,(r()-.3)*.06).multiplyScalar(1.8))});
  tm.castShadow=lv.castShadow=lv.receiveShadow=true;scene.add(tm,lv)}
 // palms: arching fronds
 {const p=[],n=[],t=[],c=[],ix=[],q=rnd(61);for(let i=0;i<13;i++){const a=i/13*6.283+q()*.3,up=.55-(i%3)*.38,ca=Math.cos(a),sa=Math.sin(a);let k0=p.length/3;for(let s=0;s<=4;s++){const u=s/4,rr=u*(2.5+q()*.1),y=up*u*2.2-u*u*1.9,w=.42;for(const e of[-1,1]){p.push(ca*rr-sa*w*e,y-.07,sa*rr+ca*w*e);const nn=new THREE.Vector3(ca*.35,1,sa*.35).normalize();n.push(nn.x,nn.y,nn.z);t.push(u,(e+1)/2);const sh=.7+u*.3;c.push(sh,sh,sh)}
    if(s){const k=k0+s*2;ix.push(k-2,k,k-1,k-1,k,k+1)}}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(t,2));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);
  const pm=new THREE.InstancedMesh(g,leafy(frondPair,{alphaTest:.35}),palms.length);palms.forEach(([x,z,h],i)=>{const s=.85+r()*.35;Q.setFromAxisAngle(Y,r()*6.283);M.compose(V.set(x,h,z),Q,SC.set(s,s,s));pm.setMatrixAt(i,M);pm.setColorAt(i,col.setHex(0x6f9a48).offsetHSL((r()-.5)*.03,0,(r()-.5)*.05).multiplyScalar(1.6));
   M.compose(V.set(x,0,z),Q.identity(),SC.set(.17,h,.17));trunks.setMatrixAt(ti++,M)});pm.castShadow=pm.receiveShadow=true;scene.add(pm)}
 trunks.castShadow=true;trunks.receiveShadow=true;scene.add(trunks);
 // shrub beds
 const keep=SHRUBS.filter(p=>!IN_BLOCK(p[0],p[1])&&!clear(p[0],p[1],.86)&&!F.pools.some(q=>inPoly(p,q.o))),sh=PHONE?keep.filter((_,i)=>i%2===0):keep,sm=new THREE.InstancedMesh(cards([[0,0,0,1]],PHONE?7:9,71,true),leafMat,sh.length),sg=[0x5a8a3e,0x7fa84c,0x48753a,0x93ad55,0x6b9a56];
 sh.forEach(([x,y,q],i)=>{const [wx,wz]=toW([x,y]),R=q*S*(PHONE?1.15:.95);Q.setFromAxisAngle(Y,r()*6.283);M.compose(V.set(wx,.05,wz),Q,SC.set(R,R*(.55+r()*.4),R));sm.setMatrixAt(i,M);sm.setColorAt(i,col.setHex(sg[Math.floor(r()*sg.length)]).offsetHSL((r()-.5)*.03,0,(r()-.5)*.07).multiplyScalar(1.6))});
 sm.receiveShadow=true;sm.castShadow=!PHONE;scene.add(sm);
 // small garden lights after dark
 const gl=SHRUBS.filter((_,i)=>i%13===0).flatMap(([x,y])=>{const [a,b]=toW([x,y]);return[a,1.1,b]});glowPoints(gl,0xffc27a,7,.5);
 // hazy tree line on the horizon
 const tl=canvasTex(g=>{const q=rnd(81);g.fillStyle='#fff';for(let i=0;i<420;i++){const x=q()*1024,R=8+q()*20;for(const dx of[-1024,0,1024]){g.beginPath();g.arc(x+dx,64-R*.7-q()*8,R,0,7);g.fill()}}g.fillRect(0,46,1024,18)},1024,64);tl.repeat.set(14,1);
 const ring=new THREE.Mesh(new THREE.CylinderGeometry(1380,1380,34,72,1,true),new THREE.MeshStandardMaterial({color:0x5f7d4c,alphaMap:null,map:tl,alphaTest:.5,side:THREE.BackSide,roughness:1}));ring.position.y=14;scene.add(ring)}
function glowPoints(pos,color,size,op){const t=canvasTex(g=>{const q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'#fff');q.addColorStop(.18,'#ffffff90');q.addColorStop(1,'#fff0');g.fillStyle=q;g.fillRect(0,0,64,64)},64,64);
 const mt=new THREE.SpriteNodeMaterial({map:t,color,transparent:true,opacity:op,depthWrite:false,blending:THREE.AdditiveBlending,fog:false});mt.positionNode=instancedBufferAttribute(new THREE.InstancedBufferAttribute(new Float32Array(pos),3));mt.scaleNode=float(size*.45);const m=new THREE.Sprite(mt);m.count=pos.length/3;m.frustumCulled=false;m.visible=false;m.userData.op=op;nightOnly.push(m);scene.add(m);return m}

// ---- name tags: constant size on screen ----
const tags=[],tagBox=document.getElementById('tags');
function tag(text,style){const sp=new THREE.Object3D(),el=document.createElement('span');el.textContent=text;el.className='tag '+style;el.hidden=true;tagBox.appendChild(el);const o={sp,el,style,hid:false,w:0};tags.push(o);return sp}
const tagV=new THREE.Vector3(),tagRay=new THREE.Raycaster();let tagN=0;
function placeTags(){const w=view.clientWidth,h=view.clientHeight,live=[];
 for(const o of tags){let on=o.sp.visible&&!!o.sp.parent;if(on){tagV.copy(o.sp.position);const d=tagV.distanceTo(camera.position);tagV.project(camera);on=tagV.z>=-1&&tagV.z<=1&&Math.abs(tagV.x)<1.1&&Math.abs(tagV.y)<1.1&&d<2200&&tagV.w!==0;if(on){tagV.copy(o.sp.position).applyMatrix4(camera.matrixWorldInverse);on=tagV.z<0}if(on){tagV.copy(o.sp.position).project(camera);o.x=(tagV.x*.5+.5)*w;o.y=(.5-tagV.y*.5)*h;o.d=d;live.push(o)}}if(!on&&!o.el.hidden)o.el.hidden=true}
 // is a building in the way? one check per frame
 const solid=live.filter(o=>o.style==='block'||o.style==='near');if(solid.length){const o=solid[tagN++%solid.length];tagRay.ray.origin.copy(camera.position);tagRay.ray.direction.copy(o.sp.position).sub(camera.position).normalize();tagRay.far=o.d-1;o.hid=tagRay.intersectObjects(stacks,true).length>0}
 const rank={pin:0,place:1,block:2,near:3},put=[];live.sort((a,b)=>rank[a.style]-rank[b.style]||!!b.sp.first-!!a.sp.first||a.d-b.d);
 for(const o of live){if(!o.w)o.w=o.el.textContent.length*7.6+18;const clash=o.style!=='pin'&&(o.style!=='place'&&o.hid||put.some(p=>Math.abs(p.x-o.x)<(p.w+o.w)/2-4&&Math.abs(p.y-o.y)<22));o.el.hidden=clash;if(!clash){put.push(o);o.el.style.transform=`translate(${o.x.toFixed(1)}px,${o.y.toFixed(1)}px) translate(-50%,-100%)`}}}

// ---- stacks ----
const stacks=[], labels=[];
const group=new THREE.Group();scene.add(group);
for(const id of Object.keys(F.stacks).sort()){
 const d=F.stacks[id];const g=new THREE.Group();
 const pts=d.poly.map(toW);let cx=0,cz=0;pts.forEach(p=>{cx+=p[0];cz+=p[1]});cx/=pts.length;cz/=pts.length;
 const q=d.balc.map(toW);  // q0 corner, q0-q1 along the outer face, q0-q3 along the side face
 const u=new THREE.Vector3(q[1][0]-q[0][0],0,q[1][1]-q[0][1]),v=new THREE.Vector3(q[3][0]-q[0][0],0,q[3][1]-q[0][1]);
 const outDir=v.clone().negate().normalize();
 // walls that open onto the balcony are sliding doors; long walls are windows; short ones are plain white
 const seed=+id*7,near=(m,a,b)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L,t=(m[0]-a[0])*dx+(m[1]-a[1])*dz;return t>-.3&&t<L+.3&&Math.abs((m[0]-a[0])*dz-(m[1]-a[1])*dx)<.5};
 let area=0;pts.forEach((a,i)=>{const b=pts[(i+1)%pts.length];area+=a[0]*b[1]-b[0]*a[1]});const sg=Math.sign(area);
 const others=Object.entries(F.stacks).filter(([k,o])=>o.block===d.block&&k!==id).map(([,o])=>o.poly.map(toW)).concat([F.cores[d.block].map(toW)]);
 const bays=d.bays.map(([a,b,t,l,r])=>({a:toW(a),b:toW(b),t,l,r}));
 const kind=(a,b,L)=>{const m=[(a[0]+b[0])/2,(a[1]+b[1])/2],par=(p,r2)=>Math.abs(((b[0]-a[0])*(r2[1]-p[1])-(b[1]-a[1])*(r2[0]-p[0]))/L/Math.hypot(r2[0]-p[0],r2[1]-p[1]))<.15;
  if((near(m,q[2],q[3])&&par(q[2],q[3]))||(near(m,q[1],q[2])&&par(q[1],q[2])))return 'door';
  if(L>1.2&&bays.some(w=>near(m,w.a,w.b)&&par(w.a,w.b)))return 'glazed';
  let an=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI;an=((an+90)%180+180)%180-90;if(an<-50||an>4)return 'gable';
  const n=[(b[1]-a[1])/L*sg,-(b[0]-a[0])/L*sg];for(let t=.6;t<13;t+=.7)if(others.some(o=>inPoly([m[0]+n[0]*t,m[1]+n[1]*t],o)))return 'service';
  return 'service'};
 const type=(a,b,L,i)=>{const k=kind(a,b,L);
  if(k==='door')return L>1.4?[2,Math.max(1,Math.round(L/3.2)),(seed+i)%COLS]:[3,.5,.1];
  if(k==='glazed'&&L>1.2)return[1,1,(seed+i*2)%COLS];
  if(k==='service'&&L>2)return[3,Math.max(1,Math.round(L/3.6)),1+(seed+i)%2];return[3,Math.min(.8,L/12),.1]};
 g.userData={id,block:d.block,c:new THREE.Vector3(cx,0,cz),q,u,v,outDir,shape:shapeOf(d.poly),pts,type,kind,sg,low:(d.from||1)-1,   // storeys without homes at the foot of the block
  data:d,bays,bump:d.bump?d.bump.map(toW):null};
 group.add(g);stacks.push(g);
}
const cores=Object.entries(F.cores).map(([b,c])=>{const p=c.map(toW),xs=p.map(a=>a[0]),zs=p.map(a=>a[1]),mx=(Math.min(...xs)+Math.max(...xs))/2,mz=(Math.min(...zs)+Math.max(...zs))/2;
 // stair tower: a round-cornered shaft at the wide end of the core
 const st=stacks.find(g=>String(g.userData.block)===b).userData,A=st.u.clone().normalize();if(A.x<0)A.negate();const ax=[A.x,A.z],nx=[-A.z,A.x],loc=p.map(a=>[(a[0]-mx)*ax[0]+(a[1]-mz)*ax[1],(a[0]-mx)*nx[0]+(a[1]-mz)*nx[1]]);
 const end=s=>{const e=Math.max(...loc.map(l=>l[1]*s)),w=loc.filter(l=>l[1]*s>e-.6).map(l=>l[0]);return{e:e*s,a:Math.min(...w),b:Math.max(...w)}},E=[end(1),end(-1)].sort((x,y)=>(y.b-y.a)-(x.b-x.a)),w=E[0],o=E[1],s=Math.sign(w.e);
 const right=Math.abs(w.b-(o.a+o.b)/2)>Math.abs(w.a-(o.a+o.b)/2),W2=2.7,c0=right?w.b-W2/2:w.a+W2/2,ring=[];
 for(let i=0;i<=14;i++){const t=Math.PI*(i/14),cs=Math.cos(t),sn=Math.sin(t);ring.push([c0+Math.sign(cs)*Math.pow(Math.abs(cs),.55)*W2/2,w.e+s*(.2+Math.pow(sn,.55)*1.35)])}ring.push([c0-W2/2,w.e-s*2.4],[c0+W2/2,w.e-s*2.4]);
 const back=l=>[mx+l[0]*ax[0]+l[1]*nx[0],mz+l[0]*ax[1]+l[1]*nx[1]];
 return{b,mx,mz,pts:p.map(a=>[mx+(a[0]-mx)*.97,mz+(a[1]-mz)*.97]),drum:ring.map(back),slot:[back([c0-W2*.06,w.e+s*1.52]),back([c0+W2*.42,w.e+s*1.52])],yaw:-Math.atan2(ax[1],ax[0])}});
for(const [b,cxy] of BLOCKS){const sp=tag('Blk '+b,'block');sp.position.copy(P(...cxy));scene.add(sp);labels.push(sp)}
let mode='facade', floors=14, inst=[], bodies=null;
const _M=new THREE.Matrix4(),_Q=new THREE.Quaternion(),_Y=new THREE.Vector3(0,1,0);
// a box from point a to point b (world x,z), at height y, with height h and thickness t
function edgeBox(list,a,b,y,h,t){const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);_Q.setFromAxisAngle(_Y,-Math.atan2(dz,dx));
 _M.compose(new THREE.Vector3((a[0]+b[0])/2,y,(a[1]+b[1])/2),_Q,new THREE.Vector3(L,h,t));list.push(_M.clone())}
const unitBox=new THREE.BoxGeometry(1,1,1),flatPanel=new THREE.PlaneGeometry(1,1);   // railings are one layer, so their bars can't interfere with a second set behind
const barMatS=barMat.clone();barMatS.alphaMap=barTex.clone();barMatS.alphaMap.repeat.set(.47,1);barMatS.alphaMap.needsUpdate=true;
const blindMat={mesh:new THREE.MeshStandardMaterial({color:0x55595a,roughness:.9,transparent:true,opacity:.55,side:THREE.DoubleSide,depthWrite:false}),solid:new THREE.MeshStandardMaterial({color:0xd9d5cb,roughness:.85})};
let blinds=null;
function drawBlinds(){if(blinds){scene.remove(blinds);blinds.dispose();blinds=null}
 if(zip==='up')return;const L=[];const one=(g,f)=>{if(f<2||f>floors||cut&&cut.m===g&&cut.floor===f)return;const {q,data}=g.userData,y=(f-1)*STOREY+1.72;edgeBox(L,q[0],q[1],y,2.9,.05);if(!data.sideWall)edgeBox(L,q[0],q[3],y,2.9,.05)};
 if(mode==='noise')for(const g of stacks)for(let f=2;f<=floors;f++)one(g,f);else if(sel&&sel.floor)one(sel.stack,sel.floor);
 if(!L.length)return;blinds=new THREE.InstancedMesh(unitBox,blindMat[zip],L.length);L.forEach((m,i)=>blinds.setMatrixAt(i,m));scene.add(blinds)}
function build(){
 const h=floors*STOREY,WL=new Walls(4),WC=new Walls(2);
 for(const g of stacks){for(const c of g.children)c.geometry.dispose();g.clear()}
 for(const i of inst){scene.remove(i);i.dispose()}inst=[];
 const white=[],glass=[],rail=[],lamp=[],lr=rnd(91),fin=[],ledge=[],bronze=[],crown=[],bars=[],barsS=[],grey=[],hole=[],H1=h+CROWN,full=mode==='facade';
 for(const g of stacks){
  const {id,q,u,v,outDir,shape,pts,type,kind,sg,low}=g.userData,yL=low*STOREY,dd=g.userData.data;
  const flat=mode==='plan'?lin(planColour(id)):mode==='safety'?lin(ZIP.has(id)?0xf2a20c:DOOR.has(id)?0xf07fb4:0xe6e6e0):[1,1,1];
  const colour=mode==='noise'?f=>lin(noiseHex(NTAB[id][Math.max(f,2)-1][0]-ZIPIL[zip])):()=>flat;
  WL.prism(pts,0,floors,STOREY,{type,colour,roof:mode==='facade'?[.82,.81,.79]:colour(floors),row:(+id)%ROWS,skip:low,gap:cut&&cut.id===id?cut.floor-1:-1});
  if(low){const y1=yL,sh=worldShape(pts);const band=new THREE.Mesh(extrude(sh,.55,y1-.55),full?drumMat:paleMat);band.castShadow=true;band.receiveShadow=true;g.add(band);}
  if(g.userData.bump)WL.prism(g.userData.bump,0,floors,STOREY,{skip:low,type:(a,b,L,i)=>L<1.9?[3,L/3.4,.1]:[3,1,1+(+id+i)%5],colour:mode==='noise'?()=>[.82,.8,.77]:colour,roof:[.92,.91,.89],gap:cut&&cut.id===id?cut.floor-1:-1});
  const pk=new THREE.Mesh(extrude(shape,h));pk.visible=false;pk.userData.stack=g;g.add(pk);     // unseen, only for clicking
  if(dd.ledges)for(const [a,b] of dd.ledges){const A=toW(a),B=toW(b);for(let f=2;f<=floors;f++)edgeBox(white,A,B,(f-1)*STOREY+.08,.16,.5)}
  // facade relief, wall by wall
  pts.forEach((p,i)=>{const n=pts[(i+1)%pts.length],L=Math.hypot(n[0]-p[0],n[1]-p[1]);if(L<.4)return;const k=kind(p,n,L),dx=(n[0]-p[0])/L,dz=(n[1]-p[1])/L,ox=dz*sg,oz=-dx*sg,at=(t,o)=>[p[0]+dx*t+ox*o,p[1]+dz*t+oz*o],y0=yL,Q=new THREE.Quaternion().setFromAxisAngle(_Y,-Math.atan2(dz,dx));
   const post=(list,t,o,w,d,a,b)=>{const c=at(t,o);_M.compose(new THREE.Vector3(c[0],(a+b)/2,c[1]),Q,new THREE.Vector3(w,b-a,d));list.push(_M.clone())};
   if(k==='glazed'&&L>1.2){
    const pv=pts[(i+pts.length-1)%pts.length],nx=pts[(i+2)%pts.length],end=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);return l>=.4&&kind(a,b,l)!=='glazed'?.13:l<.4?.05:.03};      // the dark band stops inside the white one round each corner
    edgeBox(crown,at(end(pv,p),-.08),at(L-end(n,nx),-.08),h+CROWN/2-.05,CROWN,.22);edgeBox(white,at(0,.02),at(L,.02),H1+.05,.12,.8)}
   else{edgeBox(white,at(-.05,-.13),at(L+.05,-.13),h+CROWN/2,CROWN,.26);
    if(k==='service'&&L>3&&full){const cc=cores.find(c=>c.b===String(g.userData.block)),far=Math.hypot(p[0]-cc.mx,p[1]-cc.mz)>Math.hypot(n[0]-cc.mx,n[1]-cc.mz),w=Math.min(2.3,L*.5),t0=far?.15:L-.15-w,t1=t0+w;
     for(let f=Math.max(2,low+1);f<=floors;f++){const y=(f-1)*STOREY,c=at((t0+t1)/2,.5);edgeBox(white,at(t0,.5),at(t1,.5),y+.05,.14,1.05);edgeBox(bars,at(t0,1),at(t1,1),y+.65,1,.03);const e=far?t0:t1;edgeBox(barsS,at(e,.02),at(e,1),y+.65,1,.03);
      _M.compose(new THREE.Vector3(c[0],y+.5,c[1]),Q,new THREE.Vector3(1.5,.75,.38));grey.push(_M.clone())}}}});
  // bedroom bays as on the floor plan and the site photos: a ledge at every floor, one slim fin a third of the way across,
  // a brown wall between the master bedroom and its neighbour, grey between the others, white at the ends
  {const o=outDir,Q=new THREE.Quaternion().setFromAxisAngle(_Y,-Math.atan2(u.z,u.x)),y0=yL,post=(list,p,w,dp,a,b)=>{_M.compose(new THREE.Vector3(p[0]+o.x*(dp-.14)/2,(a+b)/2,p[1]+o.z*(dp-.14)/2),Q,new THREE.Vector3(w,b-a,dp+.14));list.push(_M.clone())};
   g.userData.bays.forEach((w,i)=>{const e1=/^(06|24|29|38|41|50)$/.test(id)?.29:.25,e0=.2-e1/2,L=Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1]),at=t=>[w.a[0]+(w.b[0]-w.a[0])*t,w.a[1]+(w.b[1]-w.a[1])*t],mid=at(.5),wall=(t,c)=>c==='b'?post(bronze,at(t),.2,.8,y0,h+CROWN):c==='g'?post(ledge,at(t),.2,.62,y0,h+.1):post(white,at(t),e1,.66,y0,H1);
    post(fin,at(w.t),.1,.5,y0,h+.1);if(!i)wall(e0/L,w.l);wall(i===g.userData.bays.length-1?1-e0/L:1,w.r);
    for(let f=low;f<=floors;f++){_M.compose(new THREE.Vector3(mid[0]+o.x*.29,f*STOREY+(f?.13:.05),mid[1]+o.z*.29),Q,new THREE.Vector3(L-.12,.2,.58));ledge.push(_M.clone())}})}      // ledges stop inside the walls, never flush with their outer faces
  // balcony: slab per floor, glass on the two open sides, rail on top, roof over the top floor
  const c0=q[0],c1=q[1],c3=q[3],cen=[(q[0][0]+q[2][0])/2,(q[0][1]+q[2][1])/2];
  const ang=-Math.atan2(u.z,u.x),bw=u.length(),bd=v.length();
  for(let f=Math.max(2,low+1);f<=floors+1;f++){const y=(f-1)*STOREY;
   _Q.setFromAxisAngle(_Y,ang);_M.compose(new THREE.Vector3(cen[0],y+.1,cen[1]),_Q,new THREE.Vector3(bw+.15,.3,bd+.2));(full?ledge:white).push(_M.clone());
   if(lr()<.5){_M.compose(new THREE.Vector3(cen[0],y-.07,cen[1]),_Q,new THREE.Vector3(.7,.05,.7));lamp.push(_M.clone())}
   if(f<=floors){edgeBox(glass,c0,c1,y+.8,1.1,.04);edgeBox(rail,c0,c1,y+1.37,.05,.07);if(!dd.sideWall){edgeBox(glass,c0,c3,y+.8,1.1,.04);edgeBox(rail,c0,c3,y+1.37,.05,.07)}else if(dd.ret>.9){const rt=dd.ret-.63,e=[c1[0]+(q[2][0]-c1[0])/bd*rt,c1[1]+(q[2][1]-c1[1])/bd*rt];edgeBox(glass,c1,e,y+.8,1.1,.04);edgeBox(rail,c1,e,y+1.37,.05,.07)}}}
  // C1 and C2P: the solid wall is on the bedroom side, set against that window's own wall; the outer corner is railing for a metre, then wall back to the living room
  const vx=(c3[0]-c0[0])/bd,vz=(c3[1]-c0[1])/bd,ux=(c1[0]-c0[0])/bw,uz=(c1[1]-c0[1])/bw,s0=dd.outer?[c0[0]-ux*.1,c0[1]-uz*.1]:c0;
  if(dd.outer){const rt=dd.ret-.63,wa=t=>[c1[0]+vx*t+ux*.02,c1[1]+vz*t+uz*.02];edgeBox(white,wa(rt),wa(bd+.3),(H1+yL)/2,H1-yL,.24)}
  if(dd.sideWall)edgeBox(white,s0,[s0[0]+vx*(bd+.3),s0[1]+vz*(bd+.3)],(H1+yL)/2,H1-yL,.34);      // runs a little past the window line, so no sliver of it shows at the corner
  _Q.setFromAxisAngle(_Y,ang);_M.compose(new THREE.Vector3(s0[0],(h+.5+yL)/2,s0[1]),_Q,new THREE.Vector3(.2,h+.5-yL,.42));white.push(_M.clone());   // balcony corner post
 }
 for(const c of cores){WC.prism(c.pts,0,floors,STOREY,{type:(a,b,L)=>L>1.6?[1,1,0]:[1,.12,0],top:2.6,roof:[.8,.8,.79]});
  const dg=extrude(worldShape(c.drum),h+3.4);const dm=new THREE.Mesh(dg,full?drumMat:paleMat);dm.castShadow=dm.receiveShadow=true;scene.add(dm);inst.push(Object.assign(dm,{dispose(){dg.dispose()}}));
  for(let f=1;f<=floors;f++){edgeBox(hole,c.slot[0],c.slot[1],(f-1)*STOREY+1.9,1.5,.12);}
  _Q.setFromAxisAngle(_Y,c.yaw);_M.compose(new THREE.Vector3(c.mx,h+3.4,c.mz),_Q,new THREE.Vector3(4,1.7,2.6));white.push(_M.clone())}
 if(bodies){for(const m of bodies){scene.remove(m);m.geometry.dispose()}}
 bodies=[new THREE.Mesh(WL.geo(),matSet(mode==='facade'?'real':'pale')),new THREE.Mesh(WC.geo(),[roofMat,coreMat])];
 for(const m of bodies){m.castShadow=m.receiveShadow=true;scene.add(m)}
 const mk=(list,mat,sh=true,shape=unitBox)=>{const im=new THREE.InstancedMesh(shape,mat,list.length);list.forEach((m,i)=>im.setMatrixAt(i,m));im.castShadow=sh;im.receiveShadow=true;scene.add(im);inst.push(im)};
 mk(trimmed(white),whiteMat);mk(trimmed(fin),full?bladeMat:paleMat);mk(trimmed(ledge),full?ledgeMat:paleMat);mk(trimmed(bronze),full?bronzeMat:paleMat);mk(crown,full?crownMat:paleMat);mk(trimmed(hole),voidMat,false);if(full){mk(trimmed(bars),barMat,true,flatPanel);mk(trimmed(barsS),barMatS,true,flatPanel);mk(trimmed(grey),ledgeMat)}mk(trimmed(rail),railMat);mk(trimmed(glass),balcGlass,false);mk(lamp,lampMat,false);
 for(const l of labels)if(!l.userData.fixed)l.position.y=h+6;
 if(sel)showUnit(sel.stack,sel.floor,false);
 drawBlinds();redraw();
}
