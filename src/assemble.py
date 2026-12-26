import re,base64,json
L=open('../index.v1.src.html').read().split('\n')
seg=lambda a,b:'\n'.join(L[a-1:b])
def sub(s,a,b,n=1):
    assert s.count(a)>=1,('missing',a[:90]); return s.replace(a,b) if n==0 else s.replace(a,b,n)
head=open('head.html').read()
disc=seg(1,147);disc=disc[disc.index('<div id="disc"'):disc.index('<div id="view">')].rstrip()
disc=sub(disc,'id="discOk"','id="discOk" class="btn main"')
disc=sub(disc,'are included as simplified blocks (HDB heights estimated from storey counts)','are included as simplified blocks; the condos across the TPE')
disc=sub(disc,'the condos across the TPE; other roads,','the condos across the TPE, other roads,')
i=disc.index('Zip blind reductions');i=disc.rindex('<li',0,i)
disc=disc[:i]+'<li><b>Shared rooms under blocks 49, 51 and 59 are a likeness.</b> Which room is where follows the numbers on the site plan, and the sizes follow the published fact sheet. Their exact outlines, glass, columns and furniture are my guess.</li>\n    <li><b>Neighbouring buildings are a likeness.</b> Outlines come from the map and heights from published floor counts. Their colours, windows and balconies are generic, and Parktown Residence is shown finished although it is still being built.</li>\n    <li><b>The home interior and furniture are indicative.</b> The walk-in homes are the nine unit types traced from their floor plans, mirrored where a stack is, and shown the same for every stack of that type. Level 1 homes use the same layout with a private enclosed space (PES) in place of the balcony; its size and edges are assumed. Measure on site before buying furniture or planning works.</li>\n    '+disc[i:]
note=re.findall(r'<p class="note">(Built on.*?)</p>',seg(130,146),re.S)[0]
head=sub(sub(head,'/*DISC*/',disc),'/*NOTE*/',note)
F=seg(327,327)
m1=sub(sub(open('m1.js').read(),'/*F*/',F),'__SHRUBS__',json.dumps(json.load(open('../shrubs.json'))+json.load(open('../ground.json'))['ferns'],separators=(',',':')))
m1=sub(m1,'__POOLS__',open('../pools_auto.json').read());m1=sub(m1,'__STACKS__',open('../stacks2.json').read());m1=sub(m1,'__FAR__',open('../far.json').read()+';{const q='+open('../near.json').read()+';F.nb.tenet=q.tenet;F.nb.hdb=q.hdb;F.far.r.push(...q.r);F.far.p.push(...q.p);F.far.d=q.d}')
m0=seg(267,299)
m0=sub(m0,"['Aerial',[1900,2350,360],[1050,950,0]]",open('aerial.txt').read().strip())
m0=sub(m0,"['50 m lap pool',[150,1085,2.5],[500,945,4]]","['50 m lap pool',[180,1100,2.4],[560,930,9]]")
m0=sub(m0,"['Water garden'","['Water Oasis'");m0=sub(m0,"['Drop-off'","['Main drop off'")
m0=sub(m0,"['Tennis court',","['Clubhouse',[840,560,9],[715,440,6]],\n ['Lazy pods',[1000,330,15],[880,440,2]],\n ['Water courtyard',[566,985,3],[600,900,6]],\n ['Grand lobby',[583,1101,2.1],[616,1076,2.1]],\n ['Cabana park',[668,838,2],[628,805,1.6]],\n ['Reading room',[484,993,2],[502,1034,2]],\n ['Forest dining',[305,382,21],[306,478,1.5]],\n ['Adventure playground',[140,545,9],[168,464,1.5]],\n ['Waterside pavilions',[1366,806,11],[1284,828,.5]],\n ['Tennis court',")
# --- facilities
fac=seg(440,539)
i=fac.index(' function label(name,p,y)');j=fac.index(' // pavilion:')
fac=fac[:i]+" function label(name,p,y){const sp=tag(name,'place'),v=W2(p);sp.position.set(v.x,y,v.z);sp.visible=false;scene.add(sp);facLabels.push(sp);FAC.push({name,p,y})}\n"+re.sub(r"label\('[^']*',\[[\d.,]+\],[\d.]+\);?","",fac[j:])
fac=sub(fac,"mRoofG=M(0x7fa65a,{roughness:.95})","mRoofG=M(0xffffff,{map:grassTex2,roughness:1}), mSlab=M(0xf3f1ec,{roughness:.6})")
fac=sub(fac,"mTimber=M(0x8a6040)","mTimber=M(0xffffff,{map:plankTex,roughness:.8})")
fac=sub(fac,"mThatch=M(0x6e5a3e,{roughness:1,flatShading:true})","mThatch=M(0xffffff,{map:thatchTex,roughness:1})")
fac=sub(fac,"new THREE.ConeGeometry(r+.9,h*.7,10)","new THREE.ConeGeometry(r+.9,h*.62,28)")
fac=sub(fac,"roof.position.set(v.x,raised+h+h*.35,v.z)}","roof.position.set(v.x,raised+h+h*.31,v.z);const lp=new THREE.Mesh(new THREE.SphereGeometry(.28,12,8),lampMat);lp.position.set(v.x,raised+h-.35,v.z);g.add(lp)}")
fac=sub(fac,"g.add(o);return o}","const lp=new THREE.Mesh(new THREE.BoxGeometry(w*.7,.06,.25),lampMat);lp.position.y=h-.27;o.add(lp);g.add(o);return o}")
fac=sub(fac,"{const pts=[[705,335],[785,370],[750,415],[725,450],[710,500],[675,535],[610,550],[560,550],[555,490],[650,490],[665,450],[675,390]];",
"""{const curve=(a,n)=>new THREE.CatmullRomCurve3(a.map(p=>new THREE.Vector3(p[0],0,p[1])),false,'centripetal').getPoints(n).map(v=>[v.x,v.z]);
  const pts=[[705,335],...curve([[785,370],[750,415],[725,450],[710,500],[675,535],[610,550],[560,550]],26),...curve([[555,490],[618,496],[650,484],[668,450],[682,390],[705,335]],20).slice(0,-1)];""")
a=fac.index("  const glassT=glassTex.clone()");b=fac.index("  const slab=add(")
fac=fac[:a]+"""  const PW=pts.map(toW);let run=0;const wl=new Walls(2);wl.prism(PW,0,3,h/3,{type:(a,b,L)=>{const c=run;run+=L/3.6;return[1,L/3.6,c]},shade:.75});
  const cw=add(new THREE.Mesh(wl.geo(),[new THREE.MeshStandardMaterial({visible:false}),matSet('real')[2]]));
  add(new THREE.Mesh(extrude(sh,.12,h),[mRoofG,mPost]));
"""+fac[b:]
fac=sub(fac,"new THREE.Mesh(extrude(sh,.4,4.6),[mPost,mPost])","new THREE.Mesh(extrude(sh,.4,h/3*2-.2),[mPost,mPost])")
fac=sub(fac,"Math.random()","rr()",0);fac=sub(fac,"const facLabels=[], FAC=[];","""const facLabels=[], FAC=[], rr=rnd(77);
const grassTex2=grassTex.clone();grassTex2.repeat.set(1/18,1/18);grassTex2.needsUpdate=true;
const plankTex=canvasTex(g=>{for(let i=0;i<16;i++){const v=rr()*26|0;g.fillStyle=`rgb(${150+v},${108+v},${74+v})`;g.fillRect(0,i*16,256,15);g.fillStyle='#4a3322';g.fillRect(0,i*16+15,256,1)}},256,256);
const thatchTex=canvasTex(g=>{g.fillStyle='#8d7850';g.fillRect(0,0,512,128);for(let i=0;i<2600;i++){g.fillStyle=rr()<.5?'#5b4a2c40':'#c9b17c40';g.fillRect(rr()*512,rr()*128,1.6,18)}for(let y=0;y<4;y++){g.fillStyle='#00000030';g.fillRect(0,y*32+29,512,3)}},512,128);thatchTex.repeat.set(3,1);""")
fac=sub(fac,"const c=add(new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,H,10),mPost));c.position.set(x,H/2,z)}","const c=add(new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,H,10),mPost));c.position.set(x,H/2,z);const dl=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.06,14),lampMat);dl.position.set(x+.9,H-.38,z+.9);g.add(dl);glowAt.push(x+.9,H-.7,z+.9)}")
fac=sub(fac,"  const [ix,iz]=toW([614,1185])","  glowPoints(glowAt,0xffcf94,6,.55);\n  const [ix,iz]=toW([614,1185])")
fac=sub(fac,"FAC=[], rr=","FAC=[], glowAt=[], rr=")
fac=sub(fac,"'#e8453c','#f2c84b','#3fa9f5','#7bd36b','#f08bd0'","'#8f9a84','#d3cdb8','#77806f','#b9b7a4','#5f6a63'");fac=sub(fac,'3+rr()*3,0,7','9+rr()*14,0,7');fac=sub(fac,'i<60','i<34')
# timber decks around pods etc keep their shapes; the drive from the gate to the street
i=fac.index("  const mid=lerp(lerp(P[0],P[1],.5)");j=fac.index("booth.rotation.y=yaw;")+21;fac=fac[:i]+fac[j:]   # no booth under the entrance canopy
fac=sub(fac," // guardhouse: flat gantry"," {const dr=new THREE.Mesh(extrude(shapeOf([[528,1262],[618,1271],[628,1296],[652,1322],[486,1299],[516,1288]]),.02,.2),M(0x62615e,{roughness:.95}));dr.receiveShadow=true;g.add(dr)}\n // guardhouse: flat gantry")
i=fac.index(' // Clubhouse: curved');j=fac.index(' // main drop-off:')
fac=fac[:i]+open('fac2.js').read()+fac[j:]
fac=sub(fac,'/*PAV*/',open('pav.js').read().rstrip())
fac=sub(fac,'/*GROUND*/',open('ground.js').read().rstrip())
GR=open('../ground.json').read()
fac=sub(fac,"const facLabels=[]","const PAV="+open("../pav.json").read()+",GND="+GR+",GROB=[];\nconst PAVED=[[713,1060],[718,1074],[690,1086],[633,1106],[608,1114],[566,1118],[554,1108],[544,1048],[534,1021],[556,1002],[616,980],[654,969],[683,972],[705,1032]];\nconst timberRib=new THREE.MeshStandardMaterial({color:0x8a5f33,roughness:.55,metalness:.15}),COURT=[],SLIDE=[],_Yf=new THREE.Vector3(0,1,0);\nconst facLabels=[]")
# names and places of every facility, as numbered on the site plan
fac+='\n'+open('facs.js').read().replace('__FACS__',open('../facs.json').read())
# tall trees in the courtyard and clubhouse screen
fac+='''
{const r=rnd(33),n=COURT.length,L=LOBES[1].concat([[.1,.62,.05,.42]]),lv=new THREE.InstancedMesh(cards(L,PHONE?9:14,88),TREE.leaf,n),tk=new THREE.InstancedMesh(new THREE.CylinderGeometry(.55,1,1,8).translate(0,.5,0),TREE.bark,n),M=new THREE.Matrix4(),q=new THREE.Quaternion(),c=new THREE.Color();
 COURT.forEach(([x,z,R,h],i)=>{q.setFromAxisAngle(_Yf,r()*6);M.compose(new THREE.Vector3(x,h-R*1.25,z),q,new THREE.Vector3(R,R*1.2,R));lv.setMatrixAt(i,M);lv.setColorAt(i,c.setHex(0x648f45).multiplyScalar(1.7));M.compose(new THREE.Vector3(x,0,z),q,new THREE.Vector3(.2,h-R*.6,.2));tk.setMatrixAt(i,M)});
 lv.castShadow=lv.receiveShadow=tk.castShadow=true;scene.add(lv,tk)}
'''
# --- TPE and roads
rd=seg(541,593)
rd=sub(rd,"color:0x6b6f73","color:0x62615e")
rd=sub(rd,"color:0x8fb36a,roughness:1","color:0x86a062,roughness:1")
rd=sub(rd,"const poleG=new THREE.CylinderGeometry(.09,.12,11,6);poleG.translate(0,5.5,0);const lights=[];","""const poleG=mergeGeometries([new THREE.CylinderGeometry(.09,.14,11,6).translate(0,5.5,0),new THREE.BoxGeometry(.1,.1,2.6).translate(0,11,-1.2)]),headG=new THREE.BoxGeometry(.35,.12,.9).translate(0,10.95,-2.4);const lights=[],headP=[];""")
rd=sub(rd,"lights.push([q.x-Math.sin(q.ang)*(CW/2+1),q.z+Math.cos(q.ang)*(CW/2+1)])}","if(Math.hypot(q.x,q.z)>1500)continue;lights.push([q.x-Math.sin(q.ang)*(CW/2+1),q.z+Math.cos(q.ang)*(CW/2+1),q.ang]);headP.push(q.x-Math.sin(q.ang)*(CW/2-1.4),RZ+10.8,q.z+Math.cos(q.ang)*(CW/2-1.4))}")
rd=sub(rd,"const M=new THREE.Matrix4();lights.forEach((l,i)=>{M.makeTranslation(l[0],RZ,l[1]);poles.setMatrixAt(i,M)});scene.add(poles);",
"const heads=new THREE.InstancedMesh(headG,lampMat,lights.length);const M=new THREE.Matrix4();lights.forEach((l,i)=>{M.makeRotationY(-l[2]);M.setPosition(l[0],RZ,l[1]);poles.setMatrixAt(i,M);heads.setMatrixAt(i,M)});scene.add(poles,heads);glowPoints(headP,0xffd9a0,17,.75);")
a=rd.index("carG=new THREE.BoxGeometry(4.4");b=rd.index(" const cols=[0xf4f4f2")
rd=rd[:a]+"""{carG,lorryG,carL,lorryL}=vehicles();
"""+rd[b:]
rd=sub(rd,"const per=45,r=rnd(5),{carG","const per=45,r=rnd(5),{carG")
rd=sub(rd,"new THREE.MeshStandardMaterial({color:0xffffff,roughness:.35,metalness:.4}),n)","new THREE.MeshStandardMaterial({color:0xffffff,roughness:.28,metalness:.35,vertexColors:true}),n)")
rd=sub(rd,"new THREE.MeshStandardMaterial({color:0xffffff,roughness:.6}),n)","new THREE.MeshStandardMaterial({color:0xffffff,roughness:.55,vertexColors:true}),n)")
rd=sub(rd,"cars.castShadow=lorries.castShadow=true;scene.add(cars,lorries);","""cars.frustumCulled=lorries.frustumCulled=false;scene.add(cars,lorries);
 for(const [m,g] of [[cars,carL],[lorries,lorryL]]){const l=new THREE.InstancedMesh(g,new THREE.MeshBasicMaterial({vertexColors:true}),n);l.instanceMatrix=m.instanceMatrix;l.frustumCulled=false;l.visible=false;nightOnly.push(l);scene.add(l)}""")
rd="""// ---- vehicles: a low body with a glazed cabin, a dark patch of shade underneath, lamps for the night ----
function vehicles(){const wedge=(x0,x1,w0,X0,X1,w1,y0,y1,c)=>{const g=new THREE.BoxGeometry(1,1,1).toNonIndexed(),p=g.attributes.position;for(let i=0;i<p.count;i++){const top=p.getY(i)>0,f=p.getX(i)>0;p.setXYZ(i,top?(f?X1:X0):(f?x1:x0),top?y1:y0,(p.getZ(i)>0?.5:-.5)*(top?w1:w0))}g.computeVertexNormals();return paint(g,c)};
 const paint=(g,c)=>{g=g.index?g.toNonIndexed():g;const k=new THREE.Color(c),a=[];for(let i=0;i<g.attributes.position.count;i++)a.push(k.r,k.g,k.b);g.setAttribute('color',new THREE.Float32BufferAttribute(a,3));g.deleteAttribute('uv');return g};
 const wheels=(xs,z,r)=>xs.flatMap(x=>[-z,z].map(s=>paint(new THREE.CylinderGeometry(r,r,.24,10).rotateX(Math.PI/2).translate(x,r,s),0x101214)));
 const shade=(l,w)=>paint(new THREE.BoxGeometry(l,.02,w).translate(0,.03,0),0x0c0d0e),bx=(x,y,z,l,h,w,c)=>paint(new THREE.BoxGeometry(l,h,w).translate(x,y,z),c);
 const carG=mergeGeometries([shade(4.6,2),wedge(-2.15,2.2,1.76,-2.2,2.15,1.8,.28,.62,0xffffff),wedge(-2.2,2.15,1.8,-2.1,1.95,1.68,.62,.92,0xffffff),wedge(-1.75,1.05,1.6,-1.25,.35,1.3,.92,1.4,0x141a1f),wedge(-1.27,.37,1.32,-1.2,.3,1.24,1.4,1.45,0xffffff),...wheels([-1.35,1.35],.8,.32)]);
 const lorryG=mergeGeometries([shade(11.2,2.7),bx(-1.3,2.45,0,8.2,2.7,2.45,0xffffff),bx(-1.3,.95,0,8.2,.25,2.2,0x26292c),wedge(3,5.4,2.35,3,5,2.25,.55,2.7,0xe8e8e6),wedge(5.05,5.32,2.1,4.95,5.12,2,1.6,2.45,0x11161a),...wheels([-4.4,-3.2,4.1],1.05,.48)]);
 const lamps=(x,b,y,z)=>mergeGeometries([bx(x,y,-z,.1,.16,.34,0xfff6e0),bx(x,y,z,.1,.16,.34,0xfff6e0),bx(b,y,-z,.1,.14,.34,0xd01408),bx(b,y,z,.1,.14,.34,0xd01408)]);
 return{carG,lorryG,carL:lamps(2.2,-2.2,.68,.62),lorryL:lamps(5.42,-5.42,.9,.9)}}
"""+rd
# --- neighbours
nb=seg(595,616)
i=nb.index("{const nbLabel=");j=nb.index(" const tg=glassTex.clone()")
nb=nb[:i]+"""{const nbLabel=(text,p,y)=>{const sp=tag(text,'near'),[px,pz]=toW(p);sp.position.set(px,y,pz);sp.userData.fixed=true;scene.add(sp);labels.push(sp)};
 const cap=[];   // white roof edges
 // walls follow the mapped outlines, so short returns between the wings stay plain and only the long faces carry windows
 const W4={T:new Walls(4),H:new Walls(4),P:new Walls(4)},tower=(poly,h,sh,k,i,tint)=>{const pts=poly.map(toW),n=Math.max(1,Math.round(h/sh)),wide=k==='H'?3.3:k==='T'?3.2:3.6;
  W4[k].prism(pts,0,n,h/n,{type:(a,b,L,j)=>L<(k==='H'?3.2:2.7)?[3,k==='T'?.5:L/60,k==='T'?.1:.02]:[k==='T'&&L>5&&Math.abs(Math.atan2(b[1]-a[1],b[0]-a[0])*2/Math.PI)%1>.2&&j%3===0?2:1,Math.max(1,Math.round(L/wide)),(i+j)%COLS],colour:()=>tint,roof:[.86,.85,.82],row:i%ROWS});
  pts.forEach((p,i)=>{const q=pts[(i+1)%pts.length];if(Math.hypot(q[0]-p[0],q[1]-p[1])>.6)edgeBox(cap,p,q,h+.4,1,.3)});
  // lift and tank rooms on the roof
  const c=pts.reduce((a,p)=>[a[0]+p[0]/pts.length,a[1]+p[1]/pts.length],[0,0]),L=[0,0];pts.forEach((p,j)=>{const q=pts[(j+1)%pts.length],l=Math.hypot(q[0]-p[0],q[1]-p[1]);if(l>Math.hypot(...L)){L[0]=q[0]-p[0];L[1]=q[1]-p[1]}});
  const inside=(x,z)=>{let o=false;for(let a=0,b=pts.length-1;a<pts.length;b=a++){const p=pts[a],q=pts[b];if((p[1]>z)!==(q[1]>z)&&x<(q[0]-p[0])*(z-p[1])/(q[1]-p[1])+p[0])o=!o}return o},l=Math.hypot(...L),u=[L[0]/l,L[1]/l],fits=(x,z)=>[[4,2.6],[4,-2.6],[-4,2.6],[-4,-2.6]].every(([f,g])=>inside(x+u[0]*f-u[1]*g,z+u[1]*f+u[0]*g));
  let best=null;for(let dx=-40;dx<=40;dx+=2)for(let dz=-40;dz<=40;dz+=2)if(fits(c[0]+dx,c[1]+dz)){const d=dx*dx+dz*dz;if(!best||d<best[2])best=[c[0]+dx,c[1]+dz,d]}
  if(best)edgeBox(cap,[best[0]-u[0]*3.6,best[1]-u[1]*3.6],[best[0]+u[0]*3.6,best[1]+u[1]*3.6],h+1.8,3.6,4.6)};
 const hdbMat=facadeSet('hdb','real',63);
"""+nb[j:]
a=nb.index(" const tg=glassTex.clone()");b=nb.index(" const ctr=F.nb.tenet")
nb=nb[:a]+" F.nb.tenet.forEach((t,i)=>tower(t.poly,TEN_H,3.15,'T',i,[1,1,1]));\n"+nb[b:]
nb=sub(nb,"color:0xb9b6ae","color:0x9b978c")
nb=sub(nb,"[roofMat,sMat]","[roofPlain,sMat]")
a=nb.index(" {const ht=canvasTex");b=nb.index("  const near=F.nb.hdb.filter")
nb=nb[:a]+""" {F.nb.hdb.forEach((b,i)=>{if(b.k==='C'){const m=new THREE.Mesh(extrude(shapeOf(b.poly),b.h),[roofPlain,sMat]);m.castShadow=m.receiveShadow=true;scene.add(m)}else tower(b.poly,b.h,b.k==='P'?3.1:2.8,b.k,i,b.k==='P'?[.97,.95,.92]:[1,1,1])});
  {const pm=facadeSet('condo','real',77);NIGHT[NIGHT.length-1][1]=0;for(const [k,m] of [['T',matSet('tenet')],['H',[roofMat,hdbMat,hdbMat,hdbMat]],['P',[roofMat,pm,pm,pm]]]){const q=new THREE.Mesh(W4[k].geo(),m);q.castShadow=q.receiveShadow=true;scene.add(q)}
   const ps=F.nb.hdb.filter(b=>b.k==='P').flatMap(b=>b.poly);nbLabel('Parktown Residence (being built)',ps.reduce((a,b)=>[a[0]+b[0]/ps.length,a[1]+b[1]/ps.length],[0,0]),54)}
"""+nb[b:]
nb=nb.rstrip();assert nb.endswith('}')
nb=nb[:-1]+"\n const im=new THREE.InstancedMesh(unitBox,whiteMat,cap.length);cap.forEach((m,i)=>im.setMatrixAt(i,m));im.castShadow=im.receiveShadow=true;scene.add(im)}\n"
nb=nb[:-2]+'''
 {const [A,B,C,D]=F.nb.sub[0].poly.map(toW),pv=[],mx=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];for(let i=0;i<9;i++){const t=.12+i*.095,a=mx(A,B,t),b=mx(D,C,t);for(let k=0;k<4;k++)edgeBox(pv,mx(a,b,.06+k*.23),mx(a,b,.26+k*.23),12.25,.1,1.7)}
  const pm=new THREE.InstancedMesh(unitBox,new THREE.MeshStandardMaterial({color:0x1d3350,roughness:.2,metalness:.5}),pv.length);pv.forEach((m,i)=>pm.setMatrixAt(i,m));scene.add(pm)}}
'''
nb+=open('far.js').read()
# --- noise (unchanged) + UI
nz=re.sub(r'const NTAB=.*',lambda m:'const NTAB='+open('../ntab2.json').read()+';',seg(618,643));nz=sub(sub(nz,'poly:t.poly,h:TEN_H','poly:t.n,h:TEN_H'),"poly:b.poly,h:b.h,id:'hdb'","poly:b.n,h:b.h,id:'hdb'");ui=open('ui.js').read().replace('/*WALK*/',open('walk.js').read()).replace('/*HOME*/',open('indoor.js').read().replace('__HOMES__',open('../homes.json').read())).replace('/*STUDIO*/',open('studio.js').read())
ui=sub(ui,'/*ZIPS*/',seg(658,658));ui=sub(ui,'/*COMPASS*/',seg(686,686))
src='\n'.join([head,seg(148,262),'<script type="module">',"import * as THREE from 'three/webgpu';","import {Fn,uniform,texture,uv,vec2,vec3,vec4,float,mix,smoothstep,step as stepN,clamp,max,pow,dot,normalize,reflect,sin,oneMinus,time,positionLocal,positionWorld,cameraPosition,cameraViewMatrix,transformDirection,normalViewGeometry,normalView,vertexColor,materialColor,mx_noise_float,mx_fractal_noise_float,instancedBufferAttribute,pass,mrt,screenUV,saturation,builtinAOContext} from 'three/tsl';","import * as T3 from 'three/tsl';","import {ao} from 'three/addons/tsl/display/GTAONode.js';","import {denoise} from 'three/addons/tsl/display/DenoiseNode.js';","import {bloom} from 'three/addons/tsl/display/BloomNode.js';","import {OrbitControls} from 'three/addons/controls/OrbitControls.js';","import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';",'{',m0,m1,fac,"await step('Opening the roads',.7);",rd,nb,nz,ui])
open('../index.src.html','w').write(src)
b=base64.b64encode(open('../ground2.webp','rb').read()).decode()
open('../index.html','w').write(src.replace('__GROUND__','data:image/webp;base64,'+b))
print(len(src),len(src)+len(b))
