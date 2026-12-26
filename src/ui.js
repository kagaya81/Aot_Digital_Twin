function noiseHTML(nz,id){const f=x=>Math.round(x);const IL=ZIPIL[zip],pk=nz.peak.Leq-IL,at=v=>Math.max(0,Math.min(100,(v-45)/(75-45)*100));
 const cnt={};nz.peak.rays.forEach(r=>cnt[r.why]=(cnt[r.why]||0)+1);const open=cnt.open||0;
 const add=nz.peak.Leq-nz.peak.Ldirect, nb=nz.peak.refl.length,row=(a,b)=>`<div class="nzrow"><span>${a}</span><b>${b}</b></div>`;
 return `<div class="nz"><h3 style="font-size:14px">Traffic noise on this balcony, estimated</h3>
  <div class="nzhead"><strong>~${f(pk)} dBA</strong><span class="mute">at peak hour</span></div>
  <div class="scale" role="img" aria-label="${f(pk)} dBA on a scale where the guideline is 67"><i style="flex:10;background:var(--b1)"></i><i style="flex:5;background:var(--b2)"></i><i style="flex:3;background:var(--b3)"></i><i style="flex:4;background:var(--b4)"></i><i style="flex:8;background:var(--b5)"></i><u style="left:${at(pk)}%"></u><em style="left:${at(67)}%">67 guideline</em></div>
  <div class="trio"><span>Daytime<b>~${f(nz.day.Leq-IL)}</b></span><span>Night<b>~${f(nz.night.Leq-IL)}</b></span><span>To the TPE<b>${f(nz.peak.dEdge)} m</b></span></div>
  <h3 style="font-size:14px;margin:18px 0 8px">Zip blinds <span class="mute" style="font-weight:400">${ZIP.has(id)?'provided for this stack':'not marked for this stack'}</span></h3>${zipCtl()}
  ${IL?`<p class="note" style="margin-top:8px">Blinds down: about ${IL} dB quieter (${f(nz.peak.Leq)} to ${f(pk)} dBA at peak).</p>`:''}
  <button id="paths" class="btn" style="width:100%;margin-top:12px" aria-pressed="${paths.visible}">Show sound paths</button>
  <details${detOpen?' open':''} id="nzMore"><summary>How this adds up</summary>
  ${row('From the TPE',`~${f(nz.peak.by.tpe.Leq-IL)} dBA`)}${row('From Tampines St 62',`~${f(nz.peak.by.st62.Leq-IL)} dBA`)}${row('Direct sound only',`~${f(nz.peak.Ldirect-IL)} dBA`)}${row('Added by reflections',`+${add.toFixed(1)} dB`)}
  ${row('Nearest TPE carriageway edge',`${f(nz.peak.dEdge)} m`)}${row('Tampines St 62',`${f(nz.peak.dSt62)} m`)}
  <p class="note">L<sub>Aeq,1h</sub>, ±3 dB. Direct: ${open?open+' paths open':'every path screened'}${cnt['side wall']?', '+cnt['side wall']+' by the side wall':''}${cnt.blocks?', '+cnt.blocks+' by other blocks':''}. ${nb?nb+' strong reflected paths':'No strong reflected paths'}. Line colours: red open, amber partly screened, grey blocked (stops at the building), purple reflected. Guideline for new homes: 67 dBA at the facade.</p></details>
  <p class="note">Estimate from assumed traffic, not a measurement.</p></div>`}
let detOpen=false;document.addEventListener('toggle',e=>{if(e.target.id==='nzMore')detOpen=e.target.open},true);
/*ZIPS*/
const zipCtl=()=>`<div class="seg" role="group" aria-label="Zip blinds">${Object.keys(ZIPIL).map(k=>`<button data-zip="${k}" aria-pressed="${zip===k}">${ZIPLBL[k]}</button>`).join('')}</div>`;
const NOISE_BANDS=[[55,0x5aa469],[60,0xa8cf6a],[63,0xf2d14b],[67,0xf29a3c],[99,0xd9443a]];
const noiseHex=v=>NOISE_BANDS.find(b=>v<b[0])[1];
// highlight: the chosen storey of the chosen stack, with a pin
const hlMat=new THREE.MeshStandardMaterial({color:0xffd23a,emissive:0xe0a100,emissiveIntensity:.55,transparent:true,opacity:.62,depthWrite:false});
const hl=new THREE.Mesh(new THREE.BufferGeometry(),hlMat);hl.visible=false;scene.add(hl);
const pins={};let pin=null;
let sel=null;
const info=document.getElementById('info');
const pad=n=>String(n).padStart(2,'0');
function feature(id){return ZIP.has(id)?'Door limiters and zip blinds':DOOR.has(id)?'Door limiters':'None marked on the plan'}
const underOf=id=>[...new Set(GND.rooms.filter(r=>r.k===id).map(r=>r.n))].join(', ')||'open lobby';
function showUnit(m,floor,fly=true){
 sel={stack:m,floor};const {id,block,c,q,u,v,outDir,shape}=m.userData;const h=floors*STOREY;
 if(floor&&floor<=floors){hl.geometry.dispose();const g=extrude(shape,STOREY*.9,(floor-1)*STOREY+.16);
  g.translate(-c.x,0,-c.z);g.scale(1.035,1,1.035);g.translate(c.x,0,c.z);hl.geometry=g;hl.visible=true}else hl.visible=false;
 if(pin)pin.visible=false;const pk=floor?`#${pad(floor)}-${id}`:`Stack ${id}`;pin=pins[pk]||(pins[pk]=tag(pk,'pin'));if(!pin.parent)scene.add(pin);pin.visible=true;
 pin.position.set((q[0][0]+q[1][0])/2,floor?Math.min(floor,floors)*STOREY+.6:h+4,(q[0][1]+q[1][1])/2);
 const ti=TYPEINFO[m.userData.data.type];
 info.innerHTML=`<div class="big">${pk}</div><div class="where">Block ${block}${floor?`, storey ${floor} of 14`:''}</div>
 <dl class="facts"><dt>${floor===1?'PES':'Balcony'} faces</dt><dd>${compassOf(m)[0].toUpperCase()+compassOf(m).slice(1)}</dd>${ti?`<dt>Type</dt><dd>${ti}</dd>`:''}<dt>Safety</dt><dd>${feature(id)}</dd>${!floor&&m.userData.data.from>1?`<dt>Levels 1 and 2</dt><dd>${underOf(id)}</dd>`:''}</dl>
 <div class="acts">${floor?`${canEnter(id,floor)?'<button id="enter" class="btn main">Enter this unit</button>':'<button id="fromUnit" class="btn main">Stand on the balcony</button>'}`:''}<button id="zoomTo" class="btn">See the stack</button></div>`;
 document.getElementById('zoomTo').onclick=()=>{flyTo(c.clone().addScaledVector(outDir,50).setY(h+35),c.clone().setY(h*.45));peek()};
 const fu=document.getElementById('fromUnit');
 if(fu)fu.onclick=()=>setWalk(true,balcAt(m,floor));
 const en=document.getElementById('enter');if(en)en.onclick=()=>enterUnit(m,floor);
 if(floor){const nz=noiseFor(id,floor);info.insertAdjacentHTML('beforeend',noiseHTML(nz,id));if(paths.visible)drawPaths(nz);
  const pb=document.getElementById('paths');pb.onclick=()=>{paths.visible=!paths.visible;pb.setAttribute('aria-pressed',paths.visible);if(paths.visible){drawPaths(nz);flyTo(c.clone().addScaledVector(outDir,-60).add(new THREE.Vector3(60,170,40)),c.clone().setY(10));peek()}}}else paths.visible=false;
 drawBlinds();redraw();
 if(fly)flyTo(c.clone().addScaledVector(outDir,55).setY(h+38),c.clone().setY((floor||7)*STOREY));
}
function outward(m){return m.userData.outDir}
/*COMPASS*/

// tabs and the panel
const panel=document.getElementById('panel'),tg=document.getElementById('toggle'),small=()=>mq('(max-width:760px)');
const TABS=['places','unit','colour','light'];
function openTab(t){for(const k of TABS){const on=k===t,b=document.getElementById('t-'+k);b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1;document.getElementById('p-'+k).hidden=!on}document.getElementById('scroll').scrollTop=0;sheet(false)}
document.getElementById('tabs').onclick=e=>{const b=e.target.closest('[role=tab]');if(b)openTab(b.id.slice(2))};
document.getElementById('tabs').onkeydown=e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(!d)return;const i=TABS.findIndex(k=>document.getElementById('t-'+k).tabIndex===0),n=TABS[(i+d+4)%4];openTab(n);document.getElementById('t-'+n).focus()};
function sheet(min){if(panel.classList.contains('min')===min)return;panel.classList.toggle('min',min);tg.textContent=min?'Show':'Hide';tg.setAttribute('aria-expanded',!min);frame()}
const peek=()=>{if(small())sheet(true)};     // on a phone, get out of the way of the view
tg.onclick=()=>sheet(!panel.classList.contains('min'));

// camera fly
let fly=null;
function flyTo(pos,tgt){const far=pos.distanceTo(tgt);if(far>140&&camera.aspect<1){const k=1+(1-camera.aspect)*.75;pos=tgt.clone().add(pos.clone().sub(tgt).multiplyScalar(k))}
 fly={p0:camera.position.clone(),t0:controls.target.clone(),p1:pos,t1:tgt,s:performance.now()};if(CALM)fly.s-=5000}
const vbox=document.getElementById('views'),vp=i=>{const [,c,t]=VIEWS[i];return[P(c[0],c[1]).setY(c[2]),P(t[0],t[1]).setY(t[2])]};
vbox.innerHTML=VIEWS.map((v,i)=>`<button data-v="${i}" aria-pressed="${i===0}"><canvas width="312" height="195" aria-hidden="true"></canvas>${v[0]}</button>`).join('');
const goView=i=>{for(const b of vbox.children)b.setAttribute('aria-pressed',+b.dataset.v===i);flyTo(...vp(i))};
vbox.onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;goView(+b.dataset.v);peek()};
document.getElementById('home').onclick=()=>goView(0);
document.getElementById('compass').onclick=()=>{if(walk.on){walk.yaw=0;return}const t=controls.target,d=camera.position.clone().sub(t),r=Math.hypot(d.x,d.z);flyTo(new THREE.Vector3(t.x,camera.position.y,t.z+Math.max(r,1)),t.clone())};

// picking
const ray=new THREE.Raycaster(),ptr=new THREE.Vector2();const tip=document.getElementById('tip');let down=null;
function pick(e){const r=renderer.domElement.getBoundingClientRect();ptr.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(ptr,camera);const h=ray.intersectObjects(stacks,true)[0];return h&&{g:h.object.userData.stack,f:Math.min(floors,Math.max(F.stacks[h.object.userData.stack.userData.id].from,Math.ceil(h.point.y/STOREY)))}}
renderer.domElement.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY]);
renderer.domElement.addEventListener('pointerup',e=>{if(walk.on||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;const h=pick(e);if(h){openTab('unit');showUnit(h.g,h.f,false)}});
renderer.domElement.addEventListener('pointermove',e=>{if(walk.on||e.pointerType!=='mouse')return;const h=e.buttons?null:pick(e);if(h){tip.style.display='block';tip.textContent=`#${pad(h.f)}-${h.g.userData.id}, Blk ${h.g.userData.block}`;tip.style.left=e.clientX+14+'px';tip.style.top=e.clientY+10+'px';renderer.domElement.style.cursor='pointer'}else{tip.style.display='none';renderer.domElement.style.cursor=''}});
renderer.domElement.addEventListener('pointerleave',()=>tip.style.display='none');

// find
document.getElementById('find').onsubmit=e=>{e.preventDefault();const q=document.getElementById('q').value.trim().replace(/^#/,'');document.getElementById('q').blur();openTab('unit');
 const mm=q.match(/^(\d{1,2})\s*[-–]\s*(\d{1,2})$/)||q.match(/^()(\d{1,2})$/);
 if(!mm){info.textContent='Type a unit as floor-stack (08-45) or a stack number (45).';return}
 const id=pad(+mm[2]),f=mm[1]?+mm[1]:0;const m=stacks.find(s=>s.userData.id===id);
 if(!m){info.textContent=`Stack ${id} is not on the plan. Stacks run from 01 to 56.`;return}
 if(f&&(f<1||f>14)){info.textContent='Floors run from 01 to 14.';return}
 if(f&&f<F.stacks[id].from){info.textContent=`Homes in stack ${id} start from floor ${pad(F.stacks[id].from)}. Levels 1 and 2 are shared space: ${underOf(id)}.`;return}
 if(f>floors){floors=14;fl.value=14;flOut.textContent=14;build()}
 showUnit(m,f)};

// colours
const modeBox=document.getElementById('mode');
modeBox.onclick=e=>{const m=e.target.closest('[data-m]')?.dataset.m;if(!m)return;mode=m;for(const b of modeBox.children)b.setAttribute('aria-pressed',b.dataset.m===m);
 document.getElementById('keySafety').hidden=m!=='safety';document.getElementById('keyNoise').hidden=m!=='noise';build()};
function noiseSummary(){let n=0,o=0;const IL=ZIPIL[zip];for(const k in NTAB)for(let f=Math.max(2,F.stacks[k].from);f<=14;f++){n++;if(NTAB[k][f-1][0]-IL>=67)o++}
 document.getElementById('noiseSum').textContent=`Peak hour, floors 2 to 14${IL?', blinds down':''}: ${o} of ${n} balconies at 67 dBA or above. Floor 1 shows floor 2.`;
 document.getElementById('zipLegend').innerHTML=zipCtl()}
noiseSummary();
// one zip-blind setting shared by the unit card and the noise colours
document.addEventListener('click',e=>{const b=e.target.closest('[data-zip]');if(!b)return;const inCard=info.contains(b);zip=b.dataset.zip;noiseSummary();
 if(mode==='noise')build();else if(sel&&sel.floor)showUnit(sel.stack,sel.floor,false);else{drawBlinds();redraw()}
 (inCard?info:document.getElementById('zipLegend')).querySelector(`[data-zip=${zip}]`)?.focus({preventScroll:true})});

// floors
const fl=document.getElementById('floors'),flOut=document.getElementById('floorsOut');
fl.oninput=()=>{floors=+fl.value;flOut.textContent=floors;build()};

// sun: position for Singapore, sky colours and night lighting
const hour=document.getElementById('hour'),season=document.getElementById('season'),hourOut=document.getElementById('hourOut'),timesBox=document.getElementById('times');
const C3=(r,g,b)=>new THREE.Color(r,g,b),smooth=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
let envT=0,sunBusy=0,sunPlay=0,sunTick=0;
// keep the shadow map tight around what is on screen, so nearby shadows are crisp
const sunAt=new THREE.Vector3(0,1,0),shC=new THREE.Vector3(1e6,0,0);let shR=0;
function fitShadow(force){const c=walk.on?camera.position:controls.target,d=walk.on?0:camera.position.distanceTo(controls.target),R=walk.balc?210:walk.on?75:d<75?85:d<170?140:210,cx=R===210?0:c.x,cz=R===210?0:c.z;
 if(!force&&R===shR&&Math.hypot(cx-shC.x,cz-shC.z)<R*.22)return;shR=R;shC.set(cx,0,cz);sun.target.position.copy(shC);sun.target.updateMatrixWorld();sun.position.copy(shC).addScaledVector(sunAt,420);const k=sun.shadow.camera;k.left=k.bottom=-R;k.right=k.top=R;k.updateProjectionMatrix();redraw()}
function setSun(){const t=+hour.value,d=+season.value*Math.PI/180,lat=1.35*Math.PI/180,Ha=(t-13.08)*15*Math.PI/180;
 const e=-Math.cos(d)*Math.sin(Ha),n=Math.cos(lat)*Math.sin(d)-Math.sin(lat)*Math.cos(d)*Math.cos(Ha),u=Math.sin(lat)*Math.sin(d)+Math.cos(lat)*Math.cos(d)*Math.cos(Ha);
 const day=smooth(-.1,.3,u),dusk=Math.exp(-(((u-.03)/.17)**2)),night=1-smooth(-.12,.13,u);
 skyU.sunDir.value.set(e,u,-n).normalize();skyU.day.value=day;skyU.dusk.value=dusk*.9;
 skyU.zen.value.copy(C3(.022,.036,.085)).lerp(C3(.07,.20,.52),day);skyU.hor.value.copy(C3(.17,.15,.17)).lerp(C3(.50,.66,.82),day);
 skyU.glow.value.copy(C3(1,.42,.17)).lerp(C3(1,.86,.64),smooth(.08,.5,u)).multiplyScalar(.12+.88*smooth(-.16,.1,u));skyU.gnd.value.copy(C3(.05,.05,.05)).lerp(C3(.24,.235,.2),day);
 syncSky();uNight.value=night;scene.fog.color.copy(skyU.hor.value).lerp(skyU.glow.value,skyU.dusk.value*.4);
 if(u>.015){sunAt.set(e,Math.max(u,.05),-n).normalize();sun.color.copy(C3(1,.56,.27)).lerp(C3(1,.92,.79),smooth(.02,.45,u));sun.intensity=4.1*smooth(-.02,.22,u)+1.1*dusk}
 else{sunAt.set(-.45,.8,.35).normalize();sun.color.setRGB(.6,.72,1);sun.intensity=.5}
 hemi.intensity=.1+.12*day;uSun.value.copy(sun.color).multiplyScalar(sun.intensity);renderer.toneMappingExposure=.86+.4*night+.35*dusk;
 for(const [m,k] of NIGHT)m.emissiveIntensity=k*night;for(const o of nightOnly){o.visible=night>.12;if(o.material.opacity!==undefined&&o.userData.op)o.material.opacity=o.userData.op*night}
 const hh=Math.floor(t),mi=Math.round((t-hh)*60);hourOut.textContent=`${((hh+11)%12)+1}:${String(mi).padStart(2,'0')} ${hh<12?'am':'pm'}`;
 for(const b of timesBox.children)b.setAttribute('aria-pressed',+b.dataset.t===t);
 syncSunBar(t,Math.asin(u)*180/Math.PI,Math.atan2(e,n)*180/Math.PI);sunBusy=performance.now();
 if(!envRT)env();else if(!envT)envT=setTimeout(()=>{envT=0;env()},PHONE?320:160);fitShadow(true);lightHome(u)}
// the sky itself lights the scene and shows in glass and water
function env(){skyU.disc.value=0;syncSky();envRT=pmrem.fromScene(envScene,.02,.1,50,envRT?{renderTarget:envRT}:{});skyU.disc.value=1;syncSky();scene.environment=envRT.texture;thumbsStale=true}
let thumbsStale=true;
// the same controls in a small box while walking or inside a home
const hour2=document.getElementById('hour2'),season2=document.getElementById('season2'),sunBox=document.getElementById('sunBox'),sunBtn=document.getElementById('sunBtn'),playBtn=document.getElementById('sunPlay');season2.innerHTML=season.innerHTML;
function syncSunBar(t,alt,az){hour2.value=t;hour2.setAttribute('aria-valuetext',hourOut.textContent);season2.value=season.value;document.getElementById('hourOut2').textContent=document.getElementById('sunBtnT').textContent=hourOut.textContent;
 const D=['north','north-east','east','south-east','south','south-west','west','north-west'];document.getElementById('sunWhere').textContent=alt<.9?(uNight.value>.6?'The sun is down':'The sun is at the horizon'):alt>80?'Sun almost overhead':`Sun in the ${D[((Math.round(az/45)%8)+8)%8]}, ${Math.round(alt)}°\u00a0up`}
const playSun=on=>{sunPlay=on;playBtn.setAttribute('aria-label',on?'Pause':'Play the day');playBtn.classList.toggle('on',!!on);if(on&&+hour.value>19.2){hour.value=7;setSun()}};
// one pass from 7 am to 7.15 pm takes about 20 seconds
function sunStep(now,dt){sunPlay+=dt;if(now-sunTick<(PHONE?110:60))return;sunTick=now;const t=+hour.value+(sunPlay-1)*.61;sunPlay=1;if(t>=19.25){hour.value=19.25;setSun();playSun(0)}else{hour.value=t;setSun()}}
playBtn.onclick=()=>playSun(sunPlay?0:1);hour2.oninput=()=>{playSun(0);hour.value=hour2.value;setSun()};season2.onchange=()=>{season.value=season2.value;setSun()};
const openSun=on=>{sunBox.hidden=!on;sunBtn.hidden=on;if(!on)playSun(0);(on?hour2:sunBtn).focus({preventScroll:true})};sunBtn.onclick=()=>openSun(true);document.getElementById('sunClose').onclick=()=>openSun(false);
hour.oninput=setSun;season.onchange=setSun;timesBox.onclick=e=>{const t=e.target.dataset.t;if(t){hour.value=t;setSun()}};

// facilities picker
{const fsel=document.getElementById('facGo');fsel.innerHTML+=[...new Set(FAC.map(f=>f.z))].map(z=>`<optgroup label="${z}">${FAC.filter((f,i)=>f.z===z&&FAC.findIndex(g=>g.k===f.k)===i).map(f=>{const n=FAC.filter(g=>g.k===f.k).length;return`<option value="${f.k}">${f.k} · ${f.name}${n>1?` × ${n}`:''}</option>`}).join('')}</optgroup>`).join('');
 const fb=document.getElementById('flabels');let all=false;
 const show=()=>facLabels.forEach((l,i)=>{l.first=FAC[i].k===fsel.value;l.visible=all&&!/^[FH]$/.test(FAC[i].k)||l.first});
 fsel.onchange=()=>{const L=FAC.filter(f=>f.k===fsel.value),f=L[0];show();if(!f)return;
  if(f.low&&(L.length<2||f.k!=='47')){const a=toW(f.low[0]),b=toW(f.low[1]);flyTo(new THREE.Vector3(a[0],2.4,a[1]),new THREE.Vector3(b[0],1.7,b[1]));peek();return}
  // several of them: stand back far enough to see them all
  const q=L.map(f=>toW(f.p)),mm=i=>[Math.min(...q.map(p=>p[i])),Math.max(...q.map(p=>p[i]))],[x0,x1]=mm(0),[z0,z1]=mm(1),x=(x0+x1)/2,z=(z0+z1)/2,r=Math.hypot(x1-x0,z1-z0)/2,y=f.k==='H'?48:0;let best=null,bs=1e9;
  // look from the side where no block stands in the way
  const inP=(P,X,Z)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const [a,b]=P[i],[d,e]=P[j];if((b>Z)!==(e>Z)&&X<(d-a)*(Z-b)/(e-b)+a)c=!c}return c},top=floors*STOREY+4,
   CH=[[700,325],[790,368],[756,418],[731,453],[716,503],[680,541],[612,556],[554,556],[549,484],[645,484],[660,448],[670,388]].map(toW),PL=[...[...Object.values(F.stacks).map(s=>s.poly.map(toW)),...cores.map(c=>c.pts)].map(P=>[P,top]),...[...F.nb.tenet,...F.nb.hdb,...F.nb.sub].map(t=>[t.poly.map(toW),(t.h||(t.L||17)*3.1)+5]),...(q.some(p=>inP(CH,...p))?[]:[[CH,13]])],hid=(p,C)=>{for(let t=.02;t<1;t+=.02){const Y=y+2+(C[1]-y-2)*t;const X=p[0]+(C[0]-p[0])*t,Z=p[1]+(C[2]-p[1])*t;if(PL.some(([P,H])=>Y<H&&inP(P,X,Z)))return 1}return 0},near=[[6,0],[-6,0],[0,6],[0,-6]];
  [[53,62],[38,70],[22,78],[6,84]].forEach(([d,h],e)=>{for(let i=-8;i<8;i++){const a=.43+i*Math.PI/8,D=d*(1+r*.021),C=[x+Math.sin(a)*D,h+y+r*1.25,z+Math.cos(a)*D],s=q.reduce((n,p)=>n+hid(p,C)*10+near.reduce((m,o)=>m+hid([p[0]+o[0],p[1]+o[1]],C),0)*1.5,0)+e*2.2+Math.abs(i)*.5;if(s<bs){bs=s;best=C}}});
  flyTo(new THREE.Vector3(...best),new THREE.Vector3(x,y,z));peek()};
 fb.onclick=()=>{all=!all;fb.setAttribute('aria-pressed',all);show()}}
// disclaimer: shown on first visit in this browser, and from the link
{const d=document.getElementById('disc');let seen=false;try{seen=localStorage.getItem('aot-disc')==='1'}catch(e){}
 const ok=document.getElementById('discOk'),link=document.getElementById('discLink');
 d.hidden=seen;const close=()=>{d.hidden=true;try{localStorage.setItem('aot-disc','1')}catch(e){}};
 ok.onclick=close;d.addEventListener('click',e=>{if(e.target===d)close()});
 document.addEventListener('keydown',e=>{if(d.hidden)return;if(e.key==='Escape')close();if(e.key==='Tab'){e.preventDefault();ok.focus()}});
 link.onclick=e=>{e.preventDefault();d.hidden=false;ok.focus({preventScroll:true});d.querySelector('.dbox').scrollTop=0};
 if(!seen)setTimeout(()=>ok.focus({preventScroll:true}),50)}
// toggles
const lb=document.getElementById('labels');lb.onclick=()=>{const on=lb.getAttribute('aria-pressed')!=='true';lb.setAttribute('aria-pressed',on);labels.forEach(l=>l.visible=on)};
const spin=document.getElementById('spin');controls.autoRotateSpeed=.6;spin.onclick=()=>{controls.autoRotate=!controls.autoRotate;spin.setAttribute('aria-pressed',controls.autoRotate)};

/*WALK*/
/*HOME*/
/*STUDIO*/
// size: the model is centred in the part of the screen the panel leaves free
let off=[0,0],offTo=[0,0];
function frame(){const w=view.clientWidth,h=view.clientHeight;offTo=walk.on||trip&&trip.fly?[0,0]:small()?[0,(panel.classList.contains('min')?126:Math.min(.56*h,520))/2]:[-184,0]}
function resize(){const w=view.clientWidth,h=view.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=walk.on?(w<h?74:62):w<h?56:45;frame();off=[...offTo];camera.setViewOffset(w,h,off[0],off[1],w,h);0}
new ResizeObserver(resize).observe(view);resize();
await step('Raising the blocks',.8);
build();setSun();
// ---- final picture: contact shadows in corners, a soft glow around bright things, gentle grading ----
let pipe=null,outAO=null,outPlain=null;
if(TOP){pipe=new THREE.RenderPipeline(renderer);const main=pass(scene,camera,{samples:4}),grade=c=>{const v=smoothstep(.95,.35,screenUV.sub(.5).length());return vec4(saturation(c.add(bloom(c,PHONE?.12:.16,.55,1.15)).rgb,1.05).mul(v.mul(.12).add(.88)),1)};outPlain=grade(main);
 if(TOP===2){const pre=pass(scene,camera,{samples:0});pre.transparent=false;pre.setMRT(mrt({output:normalView}));const gt=ao(pre.getTextureNode('depth'),pre.getTextureNode(),camera);gt.resolutionScale=.5;gt.radius.value=2.6;gt.thickness.value=2.5;gt.scale.value=1.35;gt.samples.value=12;
  const lit=pass(scene,camera,{samples:4});const soft=denoise(gt.getTextureNode(),{depth:pre.getTextureNode('depth'),normal:pre.getTextureNode(),camera});lit.contextNode=builtinAOContext(soft.getTextureNode().sample(screenUV).r);outAO=grade(lit)}}
function setTier(t){tier=Math.min(TOP,t);if(pipe&&tier){pipe.outputNode=tier===2&&!inside?outAO:outPlain;pipe.needsUpdate=true}for(const b of qBox.children)b.setAttribute('aria-pressed',(b.dataset.q==='fast')===(tier===0))}
let mirrorOn=false;
const draw=()=>{if(mirrorOn)drawMirror([lawnGrass,plane,lawn]);homeMirror();if(tier)pipe.render();else renderer.render(scene,camera)};
const qBox=document.getElementById('quality');document.getElementById('engine').textContent=GPU?'Drawn with WebGPU.':'Drawn with WebGL 2, '+(wantGL?'as chosen.':'because WebGPU is not available in this browser.');document.getElementById('qWrap').hidden=!TOP;
if(navigator.gpu){const b=document.getElementById('swap');b.hidden=false;b.textContent=wantGL?'Use WebGPU':'Picture looks wrong? Use WebGL 2';b.onclick=()=>{store('aot-gl',wantGL?'0':'1');if(location.hash)location.hash='';location.reload()}}
qBox.onclick=e=>{const q=e.target.dataset.q;if(!q)return;try{localStorage.setItem('aot-q',q)}catch(_){}forced=true;setTier(q==='fast'?0:TOP)};let forced=false;setTier(tier);
await step('Preparing the light',.92);
{const [a,b]=vp(0);flyTo(a,b);fly.s-=5000}

// little pictures for the viewpoint list, taken from the model itself
const tcam=new THREE.PerspectiveCamera(45,1,.25,4000);let tq=[];
function thumb(i){const [a,b]=vp(i),cv=vbox.children[i].firstChild,w=view.clientWidth,h=view.clientHeight;tcam.aspect=w/h;tcam.fov=w<h?80:46;tcam.position.copy(a);tcam.lookAt(b);tcam.updateProjectionMatrix();dome.position.copy(a);
 const hid=[hl,paths].filter(o=>o.visible);hid.forEach(o=>o.visible=false);renderer.render(scene,tcam);hid.forEach(o=>o.visible=true);
 const D=renderer.domElement,ar=1.6,cw=Math.min(D.width,D.height*ar),ch=cw/ar;cv.getContext('2d').drawImage(D,(D.width-cw)/2,(D.height-ch)/2,cw,ch,0,0,cv.width,cv.height)}
const needle=document.getElementById('needle'),dirV=new THREE.Vector3();
let lastT=performance.now(),frames=0,slow=0,born=lastT;
renderer.setAnimationLoop(now=>{const raw=now-lastT,dt=Math.min(.1,raw/1000);lastT=now;frames++;
 if(studio&&studio.rest)return;if(trip)tripStep(now);if(sunPlay)sunStep(now,dt);
 if(!CALM)tpe.update(dt);
 if(fly){let k=Math.min(1,(now-fly.s)/1500);k=k<.5?4*k*k*k:1-(-2*k+2)**3/2;camera.position.lerpVectors(fly.p0,fly.p1,k);controls.target.lerpVectors(fly.t0,fly.t1,k);if(k>=1)fly=null}
 if(Math.abs(off[1]-offTo[1])+Math.abs(off[0]-offTo[0])>.5){const k=CALM?1:Math.min(1,dt*9);off=off.map((v,i)=>v+(offTo[i]-v)*k);camera.setViewOffset(view.clientWidth,view.clientHeight,off[0],off[1],view.clientWidth,view.clientHeight)}
 if(walk.on)walkStep(dt);else if(!(trip&&trip.fly))controls.update();
 camera.getWorldDirection(dirV);needle.style.transform=`rotate(${Math.atan2(dirV.x,-dirV.z)*-180/Math.PI}deg)`;
 if(!walk.on&&thumbsStale&&!document.getElementById('p-places').hidden&&!fly&&now-born>1200&&!(small()&&panel.classList.contains('min'))){thumbsStale=false;tq=VIEWS.map((_,i)=>i)}
 if(!walk.on&&tq.length&&!fly&&frames%6===0)thumb(tq.shift());
 dome.position.copy(camera.position);if(frames%10===1){fitShadow(false);mirrorOn=tier===2&&camera.position.y<70;setWater(mirrorOn)}if(tier===2&&walk.on&&!walk.balc)grassAt(walk.x,walk.z);else lawnGrass.visible=false;
 if(!renderer.reversedDepthBuffer){const n=inside?.06:walk.on?.2:Math.max(.25,camera.position.distanceTo(controls.target)*.004);if(Math.abs(n-camera.near)>.02){camera.near=n;camera.updateProjectionMatrix()}}
 draw();placeTags();
 if(frames===2){step('Ready',1);loadEl.classList.add('done');setTimeout(()=>loadEl.remove(),700);tpe.update(0)}
 // keep it smooth: lower the drawing resolution if frames are slow
 if(frames>40&&!tq.length&&raw<400&&now-sunBusy>600){slow=slow*.95+raw*.05;if(!forced&&slow>34&&tier>1&&frames%60===0){setTier(tier-1);slow=16}else if(slow>30&&dpr>1&&frames%60===0){dpr=Math.max(1,dpr-.25);renderer.setPixelRatio(dpr);resize()}}});
}
</script>
<script>
// say so if the 3D engine never arrives or can't start
(function(){var t=document.getElementById('loadTxt'),fail=function(){if(document.getElementById('loading')&&t)t.textContent="The 3D view couldn't start. Check your connection, then reload the page."};
addEventListener('unhandledrejection',fail);addEventListener('error',fail);setTimeout(fail,45000)})();
</script>
</body>
</html>
