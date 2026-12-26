// ---- furnishing: the showroom's design tool opens over the page, with a picture of this balcony's view outside its windows ----
let studio=null;
// files can only be saved through Claude's own download service, which some visitors do not have: then the design tool offers a code to copy
let saverP;const saver=()=>saverP||(saverP=(async()=>{try{if(window.claude&&claude.use)return await claude.use('downloads');if(/claude/.test(location.hostname)||location.origin==='null')return null;
 return{save:async({filename,data})=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data]));a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4e3)}}}catch{return null}})());
const toStudio=(m,tr)=>studio&&studio.fr.contentWindow&&studio.fr.contentWindow.postMessage({src:'aot-estate',...m},'*',tr||[]);
function openStudio(){const h=inside;if(!h||studio)return;h.touched=true;h.path=null;const fr=document.createElement('iframe'),k=homeKey(h.at);fr.id='homeFrame';fr.title=`Furnish ${h.at.name}, Type ${h.H.P.name}`;fr.allow='fullscreen; clipboard-write';fr.src=`${HOME_AT}index.html?estate=1${wantGL?'&webgl=1':''}${h.H.P.mir||h.H.P.pes?'&v='+(h.H.P.pes?'p':'')+(h.H.P.mir?'m':''):''}#${h.H.P.t}`;studio={fr,at:h.at};document.body.append(fr);door.hidden=false;say('Opening the design tool',0);waitStudio()}
// give up only when nothing has arrived for a minute, so a slow connection still gets there
function waitStudio(){clearTimeout(studio.tm);studio.tm=setTimeout(studioFail,60000)}
function closeStudio(){if(!studio)return;clearTimeout(studio.tm);studio.fr.remove();studio=null;door.hidden=true}
function studioFail(){closeStudio();door.hidden=false;say('The design tool could not open here.',0);setTimeout(()=>{if(!studio&&!trip)door.hidden=true},5000)}
// six square pictures from the middle of the balcony. The near plane of each is pushed out past this unit's own walls, since the interior has its own
const cubeCam=new THREE.PerspectiveCamera(90,1,.05,4000);
async function shootView(at){const N=PHONE?1024:1536,out=[],H=Math.PI/2,yaw=Math.atan2(at.out.x,-at.out.z),c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d',{willReadFrequently:false});
 const eye=new THREE.Vector3(at.q[0]+(at.u.x+at.v.x)/2,at.y+1.65,at.q[1]+(at.u.z+at.v.z)/2),o=at.out,ud=at.m.userData,own=[...ud.pts,...ud.q,...(ud.bump||[])],reach=(x,z)=>Math.max(...own.map(p=>(p[0]-eye.x)*x+(p[1]-eye.z)*z))+.45;
 const near=[reach(o.x,o.z),reach(-o.z,o.x),reach(-o.x,-o.z),reach(o.z,-o.x),4.5,Math.min(4.9,eye.y-1.2)];
 for(let i=0;i<6;i++){await new Promise(r=>requestAnimationFrame(r));if(!studio||!inside)return null;
  const hid=[blinds,hl,paths,pin,lawnGrass,inside.H.group].filter(o=>o&&o.visible);hid.forEach(o=>o.visible=false);const mw=mirrorOn;setWater(false);
  cubeCam.near=near[i];cubeCam.updateProjectionMatrix();cubeCam.position.copy(eye);cubeCam.rotation.set([0,0,0,0,H,-H][i],-yaw+[0,-H,Math.PI,H,0,0][i],0,'YXZ');cubeCam.updateMatrixWorld();dome.position.copy(eye);
  const pr=renderer.getPixelRatio();renderer.setPixelRatio(1);renderer.setSize(N,N,false);renderer.render(scene,cubeCam);g.drawImage(renderer.domElement,0,0,N,N);
  hid.forEach(o=>o.visible=true);setWater(mw);dome.position.copy(camera.position);renderer.setPixelRatio(pr);renderer.setSize(view.clientWidth,view.clientHeight,false);draw();
  if(!i&&!g.getImageData(N>>1,N>>2,1,1).data[3])return[];      // this browser gave back an empty picture: the design tool falls back to its own
  out.push(await createImageBitmap(c))}
 return out}
addEventListener('message',async e=>{const d=e.data,s=studio;if(!s||!d||d.src!=='aot-home'||e.source!==s.fr.contentWindow)return;if(!s.on)waitStudio();
 if(d.t==='hello'&&!s.busy){s.busy=true;try{const f=await shootView(s.at);if(f&&studio===s)toStudio({t:'view',faces:f.length?f:null,night:uNight.value},f)}catch(x){console.error(x);if(studio===s)studioFail()}s.busy=false}
 else if(d.t==='files?')saver().then(f=>toStudio({t:'files',ok:!!f}));
 else if(d.t==='save')saver().then(f=>f?f.save({filename:String(d.name),data:String(d.text)}):Promise.reject({code:'unavailable'})).then(()=>toStudio({t:'saved',ok:true}),x=>toStudio({t:'saved',ok:false,code:x&&x.code}));
 else if(d.t==='design'){s.put=s.at&&inside?inside.H.apply(d.d).then(()=>designs('put',homeKey(s.at),d.d)).catch(console.warn):null}
 else if(d.t==='progress'&&!s.on&&d.f>(s.f||0)){s.f=d.f;say('Opening the design tool',d.f)}
 else if(d.t==='ready'){clearTimeout(s.tm);s.on=true;s.fr.classList.add('on');s.fr.focus();door.hidden=true;setTimeout(()=>{if(studio===s&&!s.out)s.rest=true},1100)}
 else if(d.t==='fail')studioFail();
 else if(d.t==='exit'&&!s.out){s.out=true;await s.put;if(studio!==s)return;s.rest=false;lastT=performance.now();requestAnimationFrame(()=>requestAnimationFrame(()=>{s.fr.classList.remove('on');renderer.domElement.focus({preventScroll:true});setTimeout(closeStudio,900)}))}});
wEl('furnish').onclick=openStudio;
