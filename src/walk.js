// ---- walkthrough: eye-level walking inside the estate, stopped by walls, water and the boundary ----
const walk={on:false,x:0,z:0,y:0,yaw:0,pitch:0,keys:new Set(),stick:[0,0],goal:null,back:null};
const SITE=[[655,75],[790,80],[930,235],[1130,420],[1320,640],[1488,850],[1492,912],[1035,1446],[985,1436],[700,1270],[640,1256],[500,1240],[290,1278],[190,1250],[20,1150],[27,1040],[64,760],[99,480],[122,366],[645,409]];
// walkable ground as a picture of the plan, half scale (one cell is about 0.3 m)
const WM=(()=>{const w=W/2,h=H/2,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.scale(.5,.5);
 const px=a=>[(a[0]+W*S/2)/S,(a[1]+H*S/2)/S],poly=(p,r)=>{g.beginPath();p.forEach((a,i)=>i?g.lineTo(...a):g.moveTo(...a));g.closePath();g.fill();if(r){g.lineWidth=2*r/S;g.lineJoin='round';g.stroke()}},disc=(p,r)=>{g.beginPath();g.arc(p[0],p[1],r/S,0,7);g.fill()};
 g.fillStyle=g.strokeStyle='#000';g.fillRect(0,0,W,H);g.fillStyle='#fff';poly(SITE);g.fillStyle='#000';
 for(const id in F.stacks){if(F.stacks[id].from>1)continue;poly(F.stacks[id].poly,.4);if(F.stacks[id].bump)poly(F.stacks[id].bump,.4)}
 for(const p of GROB)poly(p,.3);for(const p of GND.cols)disc(p,.7);      // rooms, seats and columns under blocks 49, 51 and 59
 for(const c of cores){poly(c.pts.map(px),.35);poly(c.drum.map(px),.35)}
 for(const p of F.pools){g.beginPath();for(const r of [p.o,...(p.h||[])]){r.forEach((a,i)=>i?g.lineTo(...a):g.moveTo(...a));g.closePath()}g.fill('evenodd');g.lineWidth=.7/S;g.lineJoin='round';g.stroke()}
 for(const p of [[[712,352],[762,374],[738,408],[704,392]],[[572,502],[606,504],[606,538],[572,540]]])poly(p,.35);        // rooms under the clubhouse
 {const a=-18*Math.PI/180,q=7.3/S,s=[[-q,-q],[q,-q],[q,q],[-q,q]].map(([x,y])=>[594+x*Math.cos(a)-y*Math.sin(a),919+x*Math.sin(a)+y*Math.cos(a)]);poly(s,.2)}
 disc([777,433],4.9);disc([1031,450],6);for(const p of [[1056,567],[1103,596],[1108,639]])disc(p,1.9);
 g.lineWidth=2/S;g.beginPath();[[1266,705],[1282,728],[1300,752],[1322,785]].forEach((a,i)=>i?g.lineTo(...a):g.moveTo(...a));g.stroke();poly([[1323,838],[1355,866],[1367,851],[1335,823]],.3);
 const d=g.getImageData(0,0,w,h).data;return{w,h,at:(x,z)=>{const i=Math.round((x+W*S/2)/S/2),j=Math.round((z+H*S/2)/S/2);return i>=0&&j>=0&&i<w&&j<h&&d[(j*w+i)*4]>127}}})();
// blades of grass around the walker, only where the plan shows lawn
const LG=(()=>{const c=document.createElement('canvas');c.width=W/2;c.height=H/2;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(planTex.image,0,0,W/2,H/2);const d=g.getImageData(0,0,W/2,H/2).data;return(x,z)=>{const i=Math.round((x+W*S/2)/S/2),j=Math.round((z+H*S/2)/S/2);if(i<0||j<0||i>=W/2||j>=H/2)return null;const o=(j*(W/2)+i)*4,r=d[o],v=d[o+1],b=d[o+2];return d[o+3]>200&&v>r+7&&v>b+26&&v>104?[r,v,b]:null}})();
const lawnGrass=(()=>{const p=[],n=[],c=[],r=rnd(97);for(let i=0;i<9;i++){const a=r()*6.283,x=(r()-.5)*.2,z=(r()-.5)*.2,h=.07+r()*.11,l=(r()-.5)*.09,w=.007,ca=Math.cos(a),sa=Math.sin(a);p.push(x-ca*w,0,z-sa*w,x+ca*w,0,z+sa*w,x+sa*l,h,z-ca*l);for(let k=0;k<3;k++){n.push(sa*.25,1,-ca*.25);const s=k===2?1.15:.5;c.push(s,s,s*.85)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
 const m=new THREE.MeshStandardNodeMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.8});m.normalNode=normalize(normalViewGeometry);const w=positionLocal;m.positionNode=w.add(vec3(sin(wT.mul(2).add(w.x.mul(1.7)).add(w.z)).mul(.10).mul(w.y),0,0));
 const im=new THREE.InstancedMesh(g,m,TOP===2?16000:1);im.count=0;im.frustumCulled=false;im.receiveShadow=true;im.visible=false;im.setColorAt(0,new THREE.Color(1,1,1));im.userData.at=[1e6,0];scene.add(im);return im})();
function grassAt(x,z){lawnGrass.visible=true;const a=lawnGrass.userData.at;if(Math.hypot(x-a[0],z-a[1])<3)return;a[0]=x;a[1]=z;const st=.17,R=13,M=new THREE.Matrix4(),q=new THREE.Quaternion(),c=new THREE.Color();let n=0;
 for(let i=Math.floor((x-R)/st);i<(x+R)/st&&n<16000;i++)for(let j=Math.floor((z-R)/st);j<(z+R)/st&&n<16000;j++){const h=Math.abs(Math.sin(i*127.1+j*311.7)*43758.5453)%1,h2=(h*97.3)%1,X=(i+h)*st,Z=(j+h2)*st,d=Math.hypot(X-x,Z-z);if(d>R||h2<(d/R)**2*.85)continue;const k=LG(X,Z);if(!k||!WM.at(X,Z)||inPoly([(X+W*S/2)/S,(Z+H*S/2)/S],PAVED)||GND.pave.some(p=>inPoly([(X+W*S/2)/S,(Z+H*S/2)/S],p)))continue;
  q.setFromAxisAngle(_Yf,h*6.283);const s=.75+h2*.7;M.compose(new THREE.Vector3(X,0,Z),q,new THREE.Vector3(s,s*(1-d/R*.5),s));lawnGrass.setMatrixAt(n,M);c.setRGB(k[0]/255*.92,k[1]/255,k[2]/255*.6,THREE.SRGBColorSpace);lawnGrass.setColorAt(n++,c)}
 lawnGrass.count=n;lawnGrass.instanceMatrix.needsUpdate=true;lawnGrass.instanceColor.needsUpdate=true}
const nearFree=(x,z)=>{for(let r=0;r<40;r+=.4)for(let a=0;a<6.28;a+=r?Math.max(.12,.4/r):7){const X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r;if(WM.at(X,Z))return[X,Z]}return null};
const DECKS=[[535,941,2.8,5.8,.26],[650,900,2.8,5.8,.26],[258,481,4.6,4.1,.4],[355,474,4.4,4,.4],[915,361,3.7,3.7,.65],[924,463,3.7,3.7,.65]].map(([x,y,a,b,h])=>[...toW([x,y]),a,b,h]);
const floorY=(x,z)=>{for(const [cx,cz,a,b,h] of DECKS){const dx=x-cx,dz=z-cz,c=Math.cos(.314),s=Math.sin(.314),u=dx*c-dz*s,v=dx*s+dz*c;if(a===b?Math.hypot(dx,dz)<a:Math.abs(u)<a&&Math.abs(v)<b)return h}return 0};
const wEl=id=>document.getElementById(id),wmap=wEl('wmap'),wctx=wmap.getContext('2d'),stickEl=wEl('stick'),knob=wEl('knob');
function walkTo(x,z,yaw){const p=nearFree(x,z);if(!p)return;walk.x=p[0];walk.z=p[1];walk.y=floorY(...p);walk.goal=null;if(yaw!=null){walk.yaw=yaw;walk.pitch=0}}
// at: null to walk the grounds, or a balcony {q,u,v,out,y,name} to stand on it and look around
function setWalk(on,at=null){if(on===walk.on)return;const at0=walk.balc;walk.on=on;walk.balc=on?at:null;document.body.classList.toggle('on-balcony',!!walk.balc);wEl('walkExit').textContent=at?at.floor===1?'Leave the PES':'Leave the balcony':'Stop walking';document.body.classList.toggle('walking',on);wEl('walkUi').hidden=!on;goIn.hidden=!(at&&!trip&&canEnter(at.id,at.floor));wEl('walkBtn').setAttribute('aria-pressed',on);controls.enabled=!on;fly=null;walk.keys.clear();walk.stick=[0,0];walk.goal=null;tip.style.display='none';renderer.domElement.style.cursor='';
 if(on){walk.back=[camera.position.clone(),controls.target.clone(),controls.autoRotate];controls.autoRotate=false;if(at){const U=at.u.length(),V=at.v.length();at.U=at.u.clone().divideScalar(U);at.V=at.v.clone().divideScalar(V);at.U_=U;at.V_=V;at.lim=[Math.min(.45,U/2),Math.max(U-.45,U/2),Math.min(.5,V/2),Math.max(V-.5,V/2)];at.a=U/2;at.b=at.lim[2];walk.yaw=Math.atan2(at.out.x,-at.out.z);walk.pitch=-.05;walk.seen=[hl.visible,pin&&pin.visible];hl.visible=false;if(pin)pin.visible=false;wPlace='';wEl('wplace').textContent=at.name;wEl('wplace').hidden=false}
  else{wPlace='';wEl('wplace').hidden=true;const a=toW([650,1172]),b=toW([626,1050]);walkTo(...a,Math.atan2(b[0]-a[0],-(b[1]-a[1])))}wEl('walkHint').hidden=false;clearTimeout(walk.ht);walk.ht=setTimeout(()=>wEl('walkHint').hidden=true,25000);walk.trip=0;paths.visible=false;renderer.domElement.focus({preventScroll:true})}
 else{const [p,t,r]=walk.back;camera.position.copy(p);controls.target.copy(t);controls.autoRotate=r;camera.rotation.set(0,0,0);if(walk.seen){hl.visible=walk.seen[0];if(pin)pin.visible=walk.seen[1];walk.seen=null}const pb=wEl('paths');if(pb)pb.setAttribute('aria-pressed',false);(at0&&(wEl('enter')||wEl('fromUnit'))||wEl('walkBtn')).focus({preventScroll:true})}
 resize();if(!on){playSun(0);closeHome()}}
wEl('walkBtn').onclick=()=>setWalk(!walk.on);wEl('walkGo').onclick=()=>setWalk(true);wEl('walkExit').onclick=()=>setWalk(false);
const WK={KeyW:[0,1],ArrowUp:[0,1],KeyS:[0,-1],ArrowDown:[0,-1],KeyA:[-1,0],KeyD:[1,0],ArrowLeft:'l',ArrowRight:'r'};
addEventListener('keydown',e=>{if(!walk.on||studio||!document.getElementById('disc').hidden)return;if(e.key==='Escape'){setWalk(false);return}if(e.target.matches?.('select')||e.target.matches?.('input')&&e.key.startsWith('Arrow'))return;if(WK[e.code]&&!e.ctrlKey&&!e.metaKey&&!e.altKey){walk.keys.add(e.code);walk.goal=null;e.preventDefault()}if(e.key==='Shift')walk.fast=true});
addEventListener('keyup',e=>{walk.keys.delete(e.code);if(e.key==='Shift')walk.fast=false});addEventListener('blur',()=>{walk.keys.clear();walk.fast=false});
// drag to look, tap the ground to walk there
{const el=renderer.domElement;el.tabIndex=-1;el.style.outline='none';let look=null;
 el.addEventListener('pointerdown',e=>{if(!walk.on||look)return;if(inside){inside.touched=true;inside.look=null;inside.turn=false}look={id:e.pointerId,x:e.clientX,y:e.clientY,m:0};el.setPointerCapture(e.pointerId)});
 el.addEventListener('pointermove',e=>{if(!walk.on||!look||e.pointerId!==look.id)return;const dx=e.clientX-look.x,dy=e.clientY-look.y;look.x=e.clientX;look.y=e.clientY;look.m+=Math.abs(dx)+Math.abs(dy);if(look.m<6)return;const k=(PHONE?.0055:.0038);walk.yaw-=dx*k;walk.pitch=Math.max(-1.4,Math.min(1.35,walk.pitch+dy*k))});
 const up=e=>{if(!look||e.pointerId!==look.id)return;const tap=look.m<6&&e.type==='pointerup';look=null;if(!walk.on||!tap||walk.balc&&!inside)return;
  const r=el.getBoundingClientRect();ptr.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(ptr,camera);const d=ray.ray.direction,o=ray.ray.origin;if(inside){if(d.y<-.02)homeTap(o,d);return}if(d.y<-.02){const t=-o.y/d.y;walk.goal=[o.x+d.x*Math.min(t,60),o.z+d.z*Math.min(t,60)]}};
 el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
 let sid=null;const mv=e=>{const r=stickEl.getBoundingClientRect(),R=r.width/2;let x=(e.clientX-r.left-R)/R,y=(e.clientY-r.top-R)/R;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}walk.stick=[x,-y];walk.goal=null;knob.style.transform=`translate(${x*R*.6}px,${y*R*.6}px)`},end=e=>{if(e.pointerId!==sid)return;sid=null;walk.stick=[0,0];knob.style.transform=''};
 stickEl.addEventListener('pointerdown',e=>{sid=e.pointerId;stickEl.setPointerCapture(sid);mv(e);e.preventDefault()});stickEl.addEventListener('pointermove',e=>{if(e.pointerId===sid)mv(e)});stickEl.addEventListener('pointerup',end);stickEl.addEventListener('pointercancel',end)}
// map: north is up, tap to jump
const MB=[0,60,1500,1400],mk=()=>wmap.width/MB[2];
const mapBase=(()=>{const c=document.createElement('canvas');c.width=wmap.width;c.height=wmap.height;const g=c.getContext('2d'),k=c.width/MB[2];g.fillStyle='#9db87f';g.fillRect(0,0,c.width,c.height);g.drawImage(planTex.image,0,-MB[1]*k,W*k,H*k);
 g.fillStyle='#fbfcfb';g.strokeStyle='#17211d';g.lineWidth=1;for(const s of Object.values(F.stacks)){g.beginPath();s.poly.forEach((p,i)=>i?g.lineTo(p[0]*k,(p[1]-MB[1])*k):g.moveTo(p[0]*k,(p[1]-MB[1])*k));g.closePath();g.fill()}
 g.fillStyle='#17211d';g.font=`600 ${Math.round(c.width*.036)}px "Hanken Grotesk",system-ui,sans-serif`;g.textAlign='center';g.textBaseline='middle';for(const [b,p] of BLOCKS)g.fillText(b,p[0]*k,(p[1]-MB[1])*k);return c})();
wmap.onclick=e=>{if(inside){homeMapTap(e);return}const r=wmap.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*MB[2],y=(e.clientY-r.top)/r.height*wmap.height/mk()+MB[1];walkTo(...toW([x,y]));renderer.domElement.focus({preventScroll:true})};
let wFrame=0,wPlace='';
function walkStep(dt){let mx=walk.stick[0],mz=walk.stick[1];for(const k of walk.keys){const v=WK[k];if(v==='l')walk.yaw-=1.7*dt;else if(v==='r')walk.yaw+=1.7*dt;else if(v){mx+=v[0];mz+=v[1]}}
 let vx,vz;const l=Math.hypot(mx,mz);if(l>.08){const q=Math.max(1,l),s=(walk.fast?6.5:3)/q;const c=Math.cos(walk.yaw),n=Math.sin(walk.yaw);vx=(mx*c+mz*n)*s;vz=(mx*n-mz*c)*s}
 else if(walk.goal){const dx=walk.goal[0]-walk.x,dz=walk.goal[1]-walk.z,L=Math.hypot(dx,dz);if(L<.3)walk.goal=null;else{const s=Math.min(4.2,L*2.5+.6);vx=dx/L*s;vz=dz/L*s}}
 const B=walk.balc;if(B&&B.home){homeWalk(dt,vx,vz);return}if(B){if(vx!==undefined){B.a=Math.max(B.lim[0],Math.min(B.lim[1],B.a+(vx*B.U.x+vz*B.U.z)*dt*.5));B.b=Math.max(B.lim[2],Math.min(B.lim[3],B.b+(vx*B.V.x+vz*B.V.z)*dt*.5))}
  camera.position.set(B.q[0]+B.U.x*B.a+B.V.x*B.b,B.y+1.65,B.q[1]+B.U.z*B.a+B.V.z*B.b);camera.rotation.order='YXZ';camera.rotation.set(walk.pitch,-walk.yaw,0);
  const nm=`${B.name}, looking ${['north','north-east','east','south-east','south','south-west','west','north-west'][((Math.round(walk.yaw/(Math.PI/4))%8)+8)%8]}`;if(nm!==wPlace){wPlace=nm;wEl('wplace').textContent=nm}return}
 if(vx!==undefined){const nx=walk.x+vx*dt,nz=walk.z+vz*dt;if(WM.at(nx,nz)){walk.x=nx;walk.z=nz;if((walk.trip+=Math.hypot(vx,vz)*dt)>6)wEl('walkHint').hidden=true}else if(WM.at(nx,walk.z)&&Math.abs(vx)>.05)walk.x=nx;else if(WM.at(walk.x,nz)&&Math.abs(vz)>.05)walk.z=nz;else walk.goal=null}
 walk.y+=(floorY(walk.x,walk.z)-walk.y)*Math.min(1,dt*8);camera.position.set(walk.x,walk.y+1.65,walk.z);camera.rotation.order='YXZ';camera.rotation.set(walk.pitch,-walk.yaw,0);
 if(wFrame++%3)return;const k=mk(),x=(walk.x+W*S/2)/S*k,y=((walk.z+H*S/2)/S-MB[1])*k;wctx.drawImage(mapBase,0,0);wctx.save();wctx.translate(x,y);wctx.rotate(walk.yaw);wctx.fillStyle='#c8372d55';wctx.beginPath();wctx.moveTo(0,0);wctx.arc(0,0,wmap.width*.13,-2.1,-1.04);wctx.fill();wctx.fillStyle='#c8372d';wctx.strokeStyle='#fff';wctx.lineWidth=3;wctx.beginPath();wctx.arc(0,0,8,0,7);wctx.fill();wctx.stroke();wctx.restore();
 let best=null,bd=17;for(const f of FAC){const [a,b]=toW(f.p),d=Math.hypot(a-walk.x,b-walk.z);if(d<bd){bd=d;best=f.name}}
 if(!best){let q=22;for(const c of cores){const d=Math.hypot(c.mx-walk.x,c.mz-walk.z);if(d<q){q=d;best='Block '+c.b}}}
 best=best||'';if(best!==wPlace){wPlace=best;wEl('wplace').textContent=best;wEl('wplace').hidden=!best}}

