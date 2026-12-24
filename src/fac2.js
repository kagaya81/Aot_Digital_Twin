 // ---- slatted timber-look screens: rings or ribbons of thin bars on curved ribs ----
 const slat=[],rib=[],cream=[],cush=[];const V3=(x,y,z)=>new THREE.Vector3(x,y,z),q3=PHONE?.42:.26;
 // path: [x,z,nx,nz] points with outward normal; out(y01,t): how far the screen stands out; keep(y,t): leave openings
 function screen(path,y0,y1,out,{keep=()=>true,ribs=5,gap=q3,closed=false}={}){const n=path.length,m=closed?n:n-1,P=(i,y)=>{const p=path[i%n],o=out((y-y0)/(y1-y0),i/n);return V3(p[0]+p[2]*o,y,p[1]+p[3]*o)};
  for(let y=y0;y<=y1+.01;y+=gap)for(let i=0;i<m;i++)if(keep(y,(i+.5)/m))bar(slat,P(i,y),P(i+1,y),.07,.1);
  for(let i=0;i<n;i+=ribs)for(let k=0;k<8;k++)bar(rib,P(i,y0+(y1-y0)*k/8),P(i,y0+(y1-y0)*(k+1)/8),.16,.26)}
 const ringPath=(c,rx,rz=rx,n=28,yaw=0)=>Array.from({length:n},(_,i)=>{const a=i/n*Math.PI*2,x=Math.cos(a),z=Math.sin(a),cy=Math.cos(yaw),sy=Math.sin(yaw);return[c.x+x*rx*cy-z*rz*sy,c.z+x*rx*sy+z*rz*cy,x*cy-z*sy,x*sy+z*cy]});
 const mWhite=M(0xf3f1ec,{roughness:.6}),mGrey=M(0x7d7f80,{roughness:.6}),mPlanter=M(0x5b5148,{roughness:.8}),mWall=M(0x3f4346,{roughness:.8});

 // Clubhouse: glass hall raised on columns, green roof, bronze slats wrapping both ends and a screened tree court by the pool
 {const curve=(a,n)=>new THREE.CatmullRomCurve3(a.map(p=>V3(p[0],0,p[1])),false,'centripetal').getPoints(n).map(v=>[v.x,v.z]);
  const pts=[[705,335],...curve([[785,370],[750,415],[725,450],[710,500],[675,535],[610,550],[560,550]],26),...curve([[555,490],[618,496],[650,484],[668,450],[682,390],[705,335]],20).slice(0,-1)],sh=shapeOf(pts),F0=4.3,F1=8.6;
  add(new THREE.Mesh(extrude(sh,.45,F0-.45),[mWhite,mWhite]));add(new THREE.Mesh(extrude(sh,.5,F1),[mRoofG,mWhite]));
  const PW=pts.map(toW);let run=0;const cx=PW.reduce((s,p)=>s+p[0],0)/PW.length;
  const wl=new Walls(2);wl.prism(PW,F0,1,F1-F0,{type:(a,b,L)=>{const c=run;run+=L/3.4;return[1,L/3.4,c]},shade:1});add(new THREE.Mesh(wl.geo(),[mWhite,matSet('real')[2]]));
  // solid ground-floor rooms under the hall, set back from its edge
  add(new THREE.Mesh(extrude(shapeOf([[712,352],[762,374],[738,408],[704,392]]),F0-.45),[mWall,mWall]));add(new THREE.Mesh(extrude(shapeOf([[572,502],[606,504],[606,538],[572,540]]),F0-.45),[mWall,mWall]));
  for(const p of [[694,402],[722,430],[683,440],[708,472],[672,478],[694,508],[648,496],[660,526],[628,506],[630,536]]){const [x,z]=toW(p);const c=add(new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,F0-.4,12),mGrey));c.position.set(x,(F0-.4)/2,z)}
  for(const p of [[704,420],[694,470],[660,506],[622,520]]){const [x,z]=toW(p);const l=new THREE.Mesh(new THREE.CylinderGeometry(.3,.3,.05,12),lampMat);l.position.set(x,F0-.48,z);g.add(l)}
  const wrap=(a,n)=>{const c=curve(a,n).map(toW),o=toW([668,440]);return c.map((p,i)=>{const A=c[Math.max(0,i-1)],B=c[Math.min(c.length-1,i+1)],L=Math.hypot(B[0]-A[0],B[1]-A[1]);return[p[0],p[1],-(B[1]-A[1])/L,(B[0]-A[0])/L]})};
  const bulge=k=>1.1*Math.sin(Math.PI*Math.min(1,Math.max(0,k*.86+.1)))-.25;
  screen(wrap([[672,540],[640,551],[600,557],[566,556],[549,540],[546,515],[551,496],[566,486],[600,489],[630,489]].reverse(),PHONE?20:34).map(p=>p),3.1,10.3,bulge,{ribs:3});
  screen(wrap([[672,420],[678,392],[688,360],[699,334],[712,328],[745,340],[782,358],[794,372],[786,388]],PHONE?20:34).map(p=>[p[0],p[1],-p[2],-p[3]]),3.1,10.3,bulge,{ribs:3});
  // tree court
  {const c=W2([777,433]);const ped=add(new THREE.Mesh(new THREE.CylinderGeometry(4.5,4.3,1.1,32),mPlanter));ped.position.set(c.x,.15,c.z);
   screen(ringPath(c,3.7,3.7,PHONE?20:32),.7,11,k=>.15+1.25*Math.sin(Math.PI*Math.min(1,k*.75+.12)),{ribs:4,closed:true,keep:(y,t)=>y<3.9||y>7.9||(t>.55&&t<.8)});
   COURT.push([c.x,c.z,2.7,10.4])}
  label('Clubhouse · Gym & Function Rooms',[668,445],14)}

 // Lazy pods and the treehouse pod: tapering slatted baskets with a wide opening, one flaring the other way
 function basket(p,r,h,y0,face,flare){const c=W2(p);const dk=add(new THREE.Mesh(new THREE.CylinderGeometry(r+.1,r+.1,.3,32),mTimber));dk.position.set(c.x,y0+.15,c.z);
  const out=flare?k=>-1+1.25*Math.pow(k,.8):k=>-.12-1.55*Math.pow(k,1.7);
  screen(ringPath(c,r,r,PHONE?18:28),y0+.3,y0+h,out,{ribs:PHONE?2:3,closed:true,gap:PHONE?.5:.32,keep:(y,t)=>{let d=Math.abs(t*Math.PI*2-face);d=Math.min(d,Math.PI*2-d);return d>.5||y>y0+h*.62}});
  const rt=r+out(1),cap=add(new THREE.Mesh(new THREE.TorusGeometry(rt,.16,6,36),slatMat));cap.rotation.x=Math.PI/2;cap.position.set(c.x,y0+h,c.z);
  const seat=add(new THREE.Mesh(new THREE.CylinderGeometry(r*.42,r*.42,.45,24),mWhite));seat.position.set(c.x,y0+.52,c.z);const lp=new THREE.Mesh(new THREE.SphereGeometry(.2,10,6),lampMat);lp.position.set(c.x,y0+h-.7,c.z);g.add(lp)}
 basket([915,361],4,5.4,.35,2.4,true);basket([924,463],4,5.4,.35,3.6,false);label('Lazy Pods',[920,412],9);
 {const c=W2([1031,450]);const w=add(new THREE.Mesh(new THREE.CylinderGeometry(5.6,5.6,2.3,40),M(0x55713c,{map:grassTex2,roughness:1})));w.position.set(c.x,1.15,c.z)}
 basket([1031,450],4.2,5.2,2.3,3.3,false);label('Treehouse Pod',[1031,450],11);

 // Cocoon cabanas: woven teardrops with a round doorway
 {const wv=canvasTex(x=>{x.fillStyle='#6f4c2c';x.fillRect(0,0,256,256);for(let j=0;j<16;j++)for(let i=0;i<16;i++){const o=(i+j)%2;x.fillStyle=['#b98d58','#a67a48','#c79d68'][(i*7+j*3)%3];x.fillRect(i*16+(o?0:2),j*16+3,o?17:12,10)}},256,256);wv.repeat.set(3,3);const wm=new THREE.MeshStandardMaterial({map:wv,roughness:.75,side:THREE.DoubleSide}),v2=(r,y)=>new THREE.Vector2(r,y);
  const up=[v2(1.5,1.75),v2(1.25,2.3),v2(.85,3),v2(.5,3.7),v2(.26,4.3)],mid=[v2(1.62,.7),v2(1.66,1.1),v2(1.5,1.75)],lo=[v2(.95,.12),v2(1.45,.4),v2(1.62,.7)];
  for(const [p,f] of [[[1056,567],.6],[[1103,596],2.4],[[1108,639],3.6]]){const c=W2(p),o=new THREE.Group();o.position.copy(c);o.rotation.y=f;for(const [l,a,b] of [[up,0,6.2832],[mid,.62,5.04],[lo,0,6.2832]])o.add(add(new THREE.Mesh(new THREE.LatheGeometry(l,28,a,b),wm)));
   const s=add(new THREE.Mesh(new THREE.CylinderGeometry(1.42,1.2,.4,24),mWhite));s.position.y=.62;o.add(s);const lp=new THREE.Mesh(new THREE.SphereGeometry(.14,8,6),lampMat);lp.position.y=2.1;o.add(lp);g.add(o)}
  label('Cocoon Cabanas',[1090,600],7)}

 // flat green roofs on slim columns with timber batten screens: outlines from the site plan
 function canopy(pl,H,{posts=[],batten=[]}={}){const s=shapeOf(pl);add(new THREE.Mesh(extrude(s,.32,H),[mRoofG,mWall]));const u=new THREE.Mesh(extrude(s,.04,H-.05),mWhite);u.castShadow=false;g.add(u);
  for(const p of posts){const [x,z]=toW(p);const c=add(new THREE.Mesh(new THREE.BoxGeometry(.18,H,.18),mGrey));c.position.set(x,H/2,z)}
  for(const [a,b] of batten){const A=toW(a),B=toW(b),L=Math.hypot(B[0]-A[0],B[1]-A[1]),n=Math.round(L/.28);for(let i=0;i<=n;i++){const x=A[0]+(B[0]-A[0])*i/n,z=A[1]+(B[1]-A[1])*i/n;bar(rib,V3(x,.1,z),V3(x,H,z),.09,.14)}}
  const c=pl.reduce((a,p)=>[a[0]+p[0]/pl.length,a[1]+p[1]/pl.length],[0,0]),[x,z]=toW(c);const l=new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,.05,16),lampMat);l.position.set(x,H-.08,z);g.add(l);
  const t=add(new THREE.Mesh(new THREE.CylinderGeometry(.75,.75,.08,20),mTimber));t.position.set(x,.75,z);const tl=add(new THREE.Mesh(new THREE.CylinderGeometry(.08,.08,.75,8),mDark));tl.position.set(x,.37,z)}
 canopy([[1223,672],[1238,676],[1254,682],[1249,712],[1249,746],[1233,746],[1218,745],[1217,722],[1219,696]],3.3,{posts:[[1226,678],[1249,687],[1246,742],[1221,741],[1246,714]],batten:[[[1224,676],[1250,684]],[[1220,742],[1247,743]]]});label('Family BBQ Pavilion',[1236,700],8);
 canopy([[1240,764],[1262,777],[1285,794],[1274,808],[1263,821],[1245,804],[1226,790]],3.3,{posts:[[1241,768],[1281,795],[1263,817],[1230,790]],batten:[[[1240,768],[1229,788]],[[1281,797],[1265,816]]]});label('Alfresco Pavilion',[1262,782],8);
 canopy([[1305,883],[1320,892],[1334,903],[1326,934],[1312,960],[1297,949],[1283,936],[1297,912]],3.3,{posts:[[1306,888],[1330,904],[1311,955],[1287,936],[1324,932]],batten:[[[1306,887],[1331,903]],[[1286,937],[1311,956]]]});label('Waterfront Dining Pavilion',[1318,918],8);
 canopy([[703,243],[748,289],[728,308],[683,262]],3.4,{posts:[[704,250],[742,289],[728,302],[690,262],[716,284]],batten:[[[704,249],[690,262]]]});label('Party Pavilions',[705,275],8);

 // Water stream pavilions: long roofs on paired bronze columns either side of the courtyard
 function longPav(p,w,d,h,deg){const c=W2(p),o=new THREE.Group();o.position.copy(c);o.rotation.y=yawOf(deg);const bx=(x,y,z,a,b,e,m)=>{const q=add(new THREE.Mesh(new THREE.BoxGeometry(a,b,e),m));q.position.set(x,y,z);o.add(q);return q};
  bx(0,.13,0,w,.26,d,mTimber);bx(0,h+.17,0,w+1,.34,d+1,mWall);bx(0,h+.36,0,w+.5,.06,d+.5,mRoofG);bx(0,h-.03,0,w+.6,.06,d+.6,mWhite).castShadow=false;
  for(let z=-d/2+.5;z<=d/2-.4;z+=2.75)for(const s of[-1,1])for(const k of[-.22,.22])bx(s*(w/2-.35),h/2,z+k,.34,h,.2,timberMat);
  for(let z=-d/2+2;z<d/2;z+=3.6){const l=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,.05,12),lampMat);l.position.set(0,h-.08,z);o.add(l);for(const s of[-1,1]){bx(s*1,.6,z,.75,.5,.75,mWhite)}bx(0,.55,z,.5,.5,.5,mDark)}g.add(o)}
 longPav([535,941],5.6,11.6,3.3,-18);longPav([650,900],5.6,11.6,3.3,-18);label('Water Stream Pavilions',[592,920],8);label('Water Courtyard',[594,919],4);
 {const c=W2([594,919]);for(const [w,y] of [[14.4,.2],[13,.3],[11.6,.4]]){const e=add(new THREE.Mesh(new THREE.BoxGeometry(w,.1,w),y===.4?mRoofG:M(0x4c5357,{roughness:.25,metalness:.3})));e.position.set(c.x,y,c.z);e.rotation.y=yawOf(-18)}
  for(const [x,z,h] of [[-3.6,-3.2,12],[3.7,-3.3,12.8],[0,.2,13.4],[-3.5,3.6,12.4],[3.8,3.4,13]])COURT.push([c.x+x,c.z+z,2.9,h])}

 // Forest dining villas: oval roofs, curved ribs and part-slatted sides
 function villa(p,rx,rz,yaw,face){const c=W2(p),H=3.7,n=PHONE?20:32,path=ringPath(c,rx,rz,n,yaw),disc=(e,h,y,m)=>{const s=new THREE.Shape(ringPath(c,rx+e,rz+e,44,yaw).map(a=>new THREE.Vector2(a[0],-a[1])));const q=add(new THREE.Mesh(extrude(s,h,y),m));return q};
  disc(-.2,.4,0,[mTimber,mPlanter]);disc(-.35,.06,H-.06,mWhite).castShadow=false;disc(-.1,.34,H,[mRoofG,timberMat]);
  screen(path,.45,H+.1,k=>.1+.55*Math.sin(Math.PI*k),{ribs:4,closed:true,gap:PHONE?.4:.26,keep:(y,t)=>{let d=Math.abs(t*Math.PI*2-face);d=Math.min(d,Math.PI*2-d);return d>1.35}});
  const t=add(new THREE.Mesh(new THREE.BoxGeometry(2.4,.08,1.1),mTimber));t.position.set(c.x,1.15,c.z);for(const s of[-.8,0,.8])for(const e of[-1,1]){const q=add(new THREE.Mesh(new THREE.BoxGeometry(.55,.75,.55),mWhite));q.position.set(c.x+s,.78,c.z+e)}
  const l=new THREE.Mesh(new THREE.CylinderGeometry(.35,.35,.05,16),lampMat);l.position.set(c.x,H-.09,c.z);g.add(l)}
 villa([258,481],5,4.1,.25,1.6);label('Forest Villa Dining',[258,481],9);villa([355,474],4.7,4,-.25,1.6);label('Forest Gourmet Dining',[357,474],9);

 // one continuous paved floor under the raised lobby blocks
 {const t=roofTex.clone();t.repeat.set(1/5,1/5);t.needsUpdate=true;const q=new THREE.Mesh(extrude(shapeOf(PAVED),.03,.04),M(0xb9b5ad,{map:t,roughness:.55}));q.receiveShadow=true;g.add(q)}
 // planters for the trees standing in the Grand Alley water channels
 for(const [x,y,r] of F.trees)if(F.pools.some(p=>p.o.length===4&&inPoly([x,y],p.o))){const c=W2([x,y]),q=Math.min(.95,r*S),b=add(new THREE.Mesh(new THREE.CylinderGeometry(q,q,.8,20),mPlanter));b.position.set(c.x,.02,c.z);const t=add(new THREE.Mesh(new THREE.CylinderGeometry(q*.86,q*.86,.06,20),mRoofG));t.position.set(c.x,.44,c.z)}
 // sun loungers and woven hammock shells
 {const lg=(p,deg,wet=0)=>{const c=W2(p);c.y=-wet;const q=new THREE.Quaternion().setFromAxisAngle(_Yf,yawOf(deg)),m=new THREE.Matrix4(),pu=(x,y,l,h,rz)=>{const r=new THREE.Quaternion().setFromAxisAngle(V3(0,0,1),rz),v=V3(x,y,0).applyQuaternion(q);m.compose(v.add(c),q.clone().multiply(r),V3(l,h,.68));cream.push(m.clone())};pu(-.25,.42,1.35,.14,0);pu(.72,.66,.75,.12,.7);pu(-.2,.17,1.05,.36,0)};
  for(let i=0;i<5;i++)lg([486+i*3.4,936+i*12],-18);for(const p of [[472,1000],[480,996]])lg(p,72);
  for(let i=0;i<4;i++)lg([787+i*9,550-i*5],58,.2);for(let i=0;i<4;i++)lg([697+i*9.5,627-i*7],-125);for(let i=0;i<4;i++)lg([926+i*2,1072+i*8.5],-18);
  const sg=new THREE.SphereGeometry(1.25,20,12,0,6.2832,0,1.75),sm=new THREE.MeshStandardMaterial({color:0xd8b98c,roughness:.8,side:THREE.DoubleSide});
  for(const [p,ry] of [[[974,731],.5],[[985,724],1.4],[[762,840],.4],[[775,835],1.3],[[854,788],.9]]){const c=W2(p),o=add(new THREE.Mesh(sg,sm));o.position.set(c.x,1.15,c.z);o.rotation.set(0,ry,1.15);const s=add(new THREE.Mesh(new THREE.CylinderGeometry(.95,.8,.35,18),mWhite));s.position.set(c.x,.5,c.z)}}

 // rock climbing wall (23)
/*ROCK*/
 // adventure playground (64): timber towers, bridges, green slide
 {const v=W2([168,464]),post=(x,z,h)=>{const c=add(new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,h,8),timberMat));c.position.set(v.x+x,h/2,v.z+z)},bx=(x,y,z,a,b,e,m,ry=0)=>{const q=add(new THREE.Mesh(new THREE.BoxGeometry(a,b,e),m));q.position.set(v.x+x,y,v.z+z);q.rotation.y=ry;return q},pan=M(0xcdb083,{roughness:.8});
  const blob=(x,z,rx,rz,y,c,a=0)=>{const q=new THREE.Mesh(new THREE.CircleGeometry(1,40),M(c,{roughness:.95}));q.rotation.set(-Math.PI/2,0,a);q.scale.set(rx,rz,1);q.position.set(v.x+x,y,v.z+z);q.receiveShadow=true;g.add(q)};
  blob(0,.6,7,5.6,.1,0xa9aba6,.5);blob(-3.8,4.2,2.6,2,.13,0xd8cfb6);blob(3,-1.8,2.9,2.3,.13,0x9fb294,.4);blob(-1,1,2.4,1.7,.14,0x7f9a84,.7);blob(2.6,2.8,1.7,1,.13,0xcfd6bd,.8);
  for(const [x,z,h] of [[-2.6,.8,3.4],[.2,-.6,4.2],[3,-2.2,3.6]]){for(const a of[-.95,.95])for(const b of[-.95,.95])post(x+a,z+b,h);bx(x,1.55,z,2,.14,2,mTimber);for(const [a,b,w,d] of [[0,.95,1.8,.08],[0,-.95,1.8,.08],[.95,0,.08,1.8]])bx(x+a,2.15,z+b,w,.85,d,pan);bx(x,h,z,2.3,.12,2.3,timberMat)}
  bx(-1.2,1.55,.1,1.4,.1,1,mTimber);bx(1.6,1.55,-1.4,1.4,.1,1,mTimber);
  const sm=new THREE.MeshStandardMaterial({color:0x1f7a46,roughness:.35}),cv=new THREE.CatmullRomCurve3([V3(v.x-2.9,1.7,v.z+1.8),V3(v.x-3.1,1.4,v.z+2.6),V3(v.x-3.6,.7,v.z+4),V3(v.x-3.9,.28,v.z+5.1)]),ps=cv.getPoints(10);const sl=[];for(let i=1;i<ps.length;i++)bar(sl,ps[i-1],ps[i],.1,1);SLIDE.push([sl,sm]);
  label('Adventure Playground',[168,464],9)}
/*GROUND*/
 // plant room by the carpark ramp
 {const c=W2([1345,852]),b=add(new THREE.Mesh(new THREE.BoxGeometry(6.6,2.6,3.6),[crownMat,crownMat,mRoofG,mWall,crownMat,crownMat]));b.position.set(c.x,1.3,c.z);b.rotation.y=yawOf(42)}
 {const many=(L,mat)=>{if(!L.length)return;const im=new THREE.InstancedMesh(unitBox,mat,L.length);L.forEach((m,i)=>im.setMatrixAt(i,m));im.castShadow=im.receiveShadow=true;scene.add(im)};many(slat,slatMat);many(rib,timberRib);many(cream,mWhite);for(const [l,m] of SLIDE)many(l,m)}
