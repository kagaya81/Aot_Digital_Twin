// ---- across the TPE: condos, HDB blocks and houses in Pasir Ris, from OpenStreetMap footprints and floor counts ----
{const D=F.far,NAMES={E:'Elias Green',R:'Ris Grandeur',N:'NV Residences',L:'Livia',W:'Watercolours',P:'The Palette',D:"D'Nest",C:'Coco Palms'},r=rnd(404),
 // each condo gets its own shade; the real paint schemes are not known
 TINT={E:[1,.95,.87],R:[.97,.96,.93],N:[.95,.97,1],L:[1,.98,.94],W:[.96,1,1],P:[1,.96,.93],D:[.97,.97,.97],C:[1,1,.95],h:[1,.985,.96]},wt=new Walls(4),wh=new Walls(4),cap=[],at={};
 D.b.forEach(([k,n,p],i)=>{const flat=k==='h',h=n*(k==='h'?2.8:3)+(k==='h'?3:2),t=TINT[k].map(v=>v*(.97+r()*.05)),floors=Math.round(h/3);
  (flat?wh:wt).prism(p,0,floors,h/floors,{type:(a,b,L)=>L<2.6?[3,L/60,.02]:flat?[1,Math.max(1,Math.round(L/3.4)),(i+Math.round(L))%COLS]:[1,Math.max(1,Math.round(L/4)),(i*2+Math.round(L))%COLS],colour:()=>t,roof:[.84,.83,.8],row:i%ROWS});
  p.forEach((a,j)=>{const b=p[(j+1)%p.length];if(Math.hypot(b[0]-a[0],b[1]-a[1])>2)edgeBox(cap,a,b,h+.5,1.1,.3)});
  if(k!=='h'){const o=at[k]||(at[k]=[0,0,0,0]);for(const q of p){o[0]+=q[0];o[1]+=q[1];o[2]++}o[3]=Math.max(o[3],h)}});
 const hm=facadeSet('hdb','real',91),cm=facadeSet('condo','real',57);for(const e of NIGHT.slice(-2))e[1]=.6;for(const [w,m] of [[wt,[roofMat,cm,cm,cm]],[wh,[roofMat,hm,hm,hm]]]){const q=new THREE.Mesh(w.geo(),m);q.receiveShadow=true;scene.add(q)}
 const mk=(g,m,L)=>{const im=new THREE.InstancedMesh(g,m,L.length);L.forEach((M,i)=>im.setMatrixAt(i,M));im.receiveShadow=true;scene.add(im);return im};mk(unitBox,whiteMat,cap);
 // terrace and semi-detached houses: a two and a half storey box under a hipped roof
 {const wall=[],roof=[],Q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0),c=new THREE.Color();for(const [x,z,w,d,g] of D.h){Q.setFromAxisAngle(Y,g);wall.push(new THREE.Matrix4().compose(new THREE.Vector3(x,3.9,z),Q,new THREE.Vector3(w,7.8,d)));roof.push(new THREE.Matrix4().compose(new THREE.Vector3(x,9.1,z),Q,new THREE.Vector3(w+.8,2.6,d+.8)))}
  const a=mk(unitBox,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.85}),wall),b=mk(new THREE.ConeGeometry(Math.SQRT1_2,1,4,1).rotateY(Math.PI/4),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.9,flatShading:true}),roof);
  wall.forEach((_,i)=>{a.setColorAt(i,c.setHex([0xf1eee6,0xe9e3d6,0xf5f3ee,0xe4ded2][Math.floor(r()*4)]));b.setColorAt(i,c.setHex([0x9a5b43,0x8a4f3b,0x7d5a4a,0xa4674c][Math.floor(r()*4)]))})}
 // roads and pools
 const strip=(p,w)=>{const s=[],e=[];p.forEach((q,i)=>{const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l*w/2,nz=(b[0]-a[0])/l*w/2;s.push([q[0]+nx,q[1]+nz]);e.unshift([q[0]-nx,q[1]-nz])});return s.concat(e)},flat=(list,m,y)=>{const q=new THREE.Mesh(mergeGeometries(list.map(p=>{const g=new THREE.ShapeGeometry(worldShape(p));g.rotateX(-Math.PI/2);return g})),m);q.position.y=y;q.receiveShadow=true;scene.add(q)};
 flat(D.r.map(([k,p])=>strip(p,k==='p'?17:k==='s'?13:8)),new THREE.MeshStandardMaterial({color:0x62615e,roughness:.95,side:THREE.DoubleSide}),.12);
 flat(D.d,new THREE.MeshStandardMaterial({color:0xb5ac9c,roughness:.9,side:THREE.DoubleSide}),.08);
 flat(D.p,new THREE.MeshStandardMaterial({color:0x2f9fb4,roughness:.12,metalness:.1,side:THREE.DoubleSide}),.16);
 for(const k in at){const o=at[k],sp=tag(NAMES[k],'near');sp.position.set(o[0]/o[2],o[3]+12,o[1]/o[2]);sp.userData.fixed=true;scene.add(sp);labels.push(sp)}}
