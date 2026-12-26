 // ---- the waterside corner: deck, covered walkway, three green-roofed pavilions, climbing wall and mat, slatted genset, ventilation shafts ----
 {const P=PAV,q0=new THREE.Quaternion(),mt=new THREE.Matrix4(),co=new THREE.Color(),bx=[],DK=0x34383b,CAP=0x6b625c,TB=[0x9a6a3c,0x84582f,0xa97845],TOPC=0xd9d2c4,CH=0x4a3a2d;
  // boxes along a line on the plan: x along a->b, z to its right (away from the middle when o is given), from the line's own middle
  const frame=(a,b,o)=>{const A=toW(a),B=toW(b),L=Math.hypot(B[0]-A[0],B[1]-A[1]),ux=(B[0]-A[0])/L,uz=(B[1]-A[1])/L,cx=(A[0]+B[0])/2,cz=(A[1]+B[1])/2;let s=1;if(o){const C=toW(o);s=((C[0]-cx)*-uz+(C[1]-cz)*ux)>0?-1:1}
   const q=new THREE.Quaternion().setFromAxisAngle(_Yf,-Math.atan2(uz,ux)),at=(x,z)=>[cx+ux*x-uz*z*s,cz+uz*x+ux*z*s];return{L,at,put:(x,y,z,w,h,d,c)=>{const [X,Z]=at(x,z);bx.push([mt.compose(V3(X,y+h/2,Z),q,V3(w,h,d)).clone(),c])},stop:(x,z,w,d)=>GROB.push([[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{const [X,Z]=at(x+i*w/2,z+j*d/2);return[X/S+W/2,Z/S+H/2]})),lamp:(x,y,z,w,d)=>{const [X,Z]=at(x,z),l=new THREE.Mesh(new THREE.BoxGeometry(w,.03,d),lampMat);l.quaternion.copy(q);l.position.set(X,y,Z);g.add(l)}}};
  const mid=p=>p.reduce((s,a)=>[s[0]+a[0]/p.length,s[1]+a[1]/p.length],[0,0]),inset=(p,m)=>{const c=mid(p);return p.map(a=>{const d=Math.hypot(a[0]-c[0],a[1]-c[1]),k=1-m/S/d;return[c[0]+(a[0]-c[0])*k,c[1]+(a[1]-c[1])*k]})};
  // pale boards underfoot, a stone path under the walkway roof
  const board=canvasTex(x=>{for(let i=0;i<16;i++){const v=rr()*20|0;x.fillStyle=`rgb(${212+v},${180+v},${144+v})`;x.fillRect(0,i*16,256,16);for(let k=0;k<14;k++){x.fillStyle='#7a5a3c18';x.fillRect(rr()*256,i*16+rr()*14,60+rr()*90,1)}x.fillStyle='#86694d';x.fillRect(0,i*16,256,1.6);x.fillRect((i*97)%256,i*16,1.4,16)}},256,256);board.repeat.set(1/2.3,1/2.3);board.rotation=.62;
  const flat=(p,h,y,m)=>{const q=new THREE.Mesh(extrude(shapeOf(p),h,y),m);q.receiveShadow=true;g.add(q);return q};
  flat(P.deck,.05,.03,[M(0xffffff,{map:board,roughness:.75}),M(0x7a6048)]);
  {const t=roofTex.clone();t.repeat.set(1/4,1/4);t.needsUpdate=true;flat(P.band,.05,.045,M(0xa39a92,{map:t,roughness:.6}))}
  // the soft floor below the climbing wall
  {const N=PHONE?256:640,v=(s=>{const r=rnd(s),a=Array.from({length:144},()=>r());return(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=t=>t*t*(3-2*t),u=f(x-i),w=f(y-j),q=(a,b)=>v0[(b%12+12)%12*12+(a%12+12)%12];const v0=a;return(q(i,j)*(1-u)+q(i+1,j)*u)*(1-w)+(q(i,j+1)*(1-u)+q(i+1,j+1)*u)*w}}),n1=v(4),n2=v(9),n3=v(15);
   const cam=canvasTex(x=>{const d=x.createImageData(N,N),C=[[236,222,198],[112,128,104],[160,168,116],[84,98,86]];for(let j=0;j<N;j++)for(let i=0;i<N;i++){const X=i/N*12,Y=j/N*12,c=n1(X,Y)>.6?1:n2(X+3,Y)>.62?2:n3(X,Y+5)>.7?3:0,o=(j*N+i)*4;for(let k=0;k<3;k++)d.data[o+k]=C[c][k];d.data[o+3]=255}x.putImageData(d,0,0)},N,N);cam.repeat.set(1/16,1/16);
   flat(P.mat,.05,.06,M(0xffffff,{map:cam,roughness:.95}))}
  // charcoal walls with a bronze-grey cap
  const mChar=M(0x2f3940,{roughness:.8}),mCap=M(CAP,{roughness:.75}),WH=2.4,walls=(p,h)=>{const q=add(new THREE.Mesh(extrude(shapeOf(p),h,0),[mCap,mChar]));q.castShadow=q.receiveShadow=true};
  walls(P.wall,WH);walls(P.straight,WH+.02);P.shaft.forEach((p,i)=>{walls(p,i?1:1.3);GROB.push(p)});GROB.push(P.straight);for(let i=0;i<P.arc.length-1;i++){const [a,b]=[P.arc[i],P.arc[i+1]],f=frame(a,b);f.stop(0,0,f.L+.1,.4)}
  {const f=frame(P.straight[0],P.straight[1],P.straight[2]),r=rnd(6),n=PHONE?50:95,h=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),M(0xffffff,{roughness:.6}),n),HC=[0xd9663f,0xe3b04b,0x6fa287,0xe9e2d2,0x5f86a3];
   // the climbing face: pale panels with coloured holds
   const k=Math.round(f.L/1.55);for(let i=0;i<k;i++)f.put(-f.L/2+f.L*(i+.5)/k,.12,.03,f.L/k-.04,WH-.3,.06,i%3===1?0x8d9a86:0xb9b3a2);
   const was=[];for(let i=0;i<n;i++){let x,y,t=0;do{x=(r()-.5)*(f.L-.6);y=.4+r()*(WH-.75)}while(t++<30&&was.some(q=>Math.hypot(q[0]-x,q[1]-y)<.24));was.push([x,y]);const [X,Z]=f.at(x,.075),s=.035+r()*.04;h.setMatrixAt(i,mt.compose(V3(X,y,Z),q0.setFromAxisAngle(_Yf,r()*6),V3(s*1.5,s,s)));h.setColorAt(i,co.setHex(HC[r()*5|0]))}h.castShadow=true;g.add(h)}
  label('Rock Climbing Wall',[1290,748],6);
  // walkway roof: a thin dark ribbon on slim posts along the water
  const RH=3.02;add(new THREE.Mesh(extrude(shapeOf(P.band),.26,RH),[mCap,mWall]));{const u=flat(P.band,.03,RH-.03,mWhite);u.castShadow=false}
  {const o=P.out;let run=0,nx=.4;for(let i=0;i<o.length-1;i++){const a=toW(o[i]),b=toW(o[i+1]),L=Math.hypot(b[0]-a[0],b[1]-a[1]);while(nx<=run+L){const f=frame(o[i],o[i+1]),x=nx-run-L/2;f.put(x,.09,-.28,.1,RH-.09,.1,DK);if(Math.round(nx/3.1)%2===0)f.lamp(x+.4,RH-.045,-.95,.3,.3);nx+=3.1}run+=L}}
  // pavilions: green roof in a dark frame; at each short end two timber screens, with a counter between where the photo shows one
  function pavilion(p,ends,H,tables){add(new THREE.Mesh(extrude(shapeOf(p),.36,H),[mWall,mWall]));flat(inset(p,.16),.05,H+.35,mRoofG);{const u=flat(inset(p,.12),.03,H-.03,mWhite);u.castShadow=false}
   const c=mid(p);for(const [a,b,kind] of ends){const f=frame(a,b,c),z=-.42,e=f.L/2-.3,w=Math.min(1.75,f.L*.29);
    for(const s of[-1,1]){f.put(s*e,.08,z,.17,H-.08,.3,DK);f.put(s*(e-w),.08,z,.08,H-.08,.24,DK);f.stop(s*(e-w/2),z,w+.1,.3);const n=Math.round(w/.15);for(let i=1;i<n;i++)f.put(s*(e-w*i/n),.08,z+(i%2?.05:-.05),.07,H-.08,.09,TB[(i*7+(s>0?2:0))%3])}
    const cl=2*(e-w)-.12;if(kind&&cl>.7){f.put(0,.08,z-.1,cl,.84,.62,DK);f.put(0,.92,z-.1,cl+.04,.06,.68,TOPC);f.stop(0,z-.1,cl,.7);if(kind==='sink'){f.put(-cl*.2,.985,z-.1,.5,.012,.36,0x1d2022);f.put(-cl*.2,.98,z-.34,.04,.26,.04,0x9aa0a3)}else for(const s of[-1,1]){f.put(s*cl*.24,.98,z-.1,.78,.1,.5,0x1d2022);f.put(s*cl*.24,1.08,z-.1,.7,.02,.42,0x767b7e)}}
    f.lamp(0,H-.045,-1,f.L*.55,.09)}
   for(const [t,dir] of tables){const f=frame([t[0]-Math.cos(dir),t[1]-Math.sin(dir)],[t[0]+Math.cos(dir),t[1]+Math.sin(dir)]);f.put(0,.78,0,1.7,.05,.85,CH);for(const x of[-.7,.7])f.put(x,.08,0,.07,.7,.6,DK);
    for(const x of[-.45,.45])for(const z of[-1,1]){f.put(x,.5,z*.72,.46,.05,.44,TB[1]);f.put(x,.55,z*.93,.46,.42,.05,TB[1]);for(const i of[-.19,.19])for(const j of[-.18,.18])f.put(x+i,.08,z*.72+j,.04,.42,.04,DK)}f.stop(0,0,1.8,2);f.lamp(0,H-.045,0,.5,.5)}}
  {const b=P.bbq,l=b.find(p=>Math.abs(p[1]-746)<.1),s=[1216.6,747.8];pavilion(b,[[b[0],b[1],'grill'],[s,l,'']],3.32,[[[1236,707],1.62],[[1234,727],1.55]])}
  {const a=P.alf;pavilion(a,[[[1225.3,781.3],a[0],''],[a.find(p=>Math.abs(p[0]-1288)<.1),[1273,820.6],'sink']],3.32,[[[1256,790],.62]])}
  {const d=P.din;pavilion(d,[[d[0],d[1],'sink'],[[1286.4,933.6],d.find(p=>Math.abs(p[1]-947)<.1),'']],3.32,[[[1314,908],-1.05],[[1305,926],-1.05]])}
  label('Family BBQ Pavilion',[1236,712],6);label('Alfresco Pavilion',[1257,790],6);label('Waterfront Dining Pavilion',[1311,914],6);
  // genset: an open cage of dark slats around the machine
  {const [a,b,c,d]=P.gen,f=frame(a,b,mid(P.gen)),D=Math.hypot(...[0,1].map(i=>(c[i]-b[i])*S)),L=f.L,H=2.5,B=0x3d4144,r=rnd(12);f.put(0,.02,-D/2,L,.1,D,0x5c5652);
   for(const y of[.1,H-.12])for(const z of[0,-D])f.put(0,y,z,L,.12,.12,B);for(const y of[.1,H-.12])for(const x of[-1,1])f.put(x*L/2,y,-D/2,.12,.12,D,B);for(const x of[-1,1])for(const z of[0,-D])f.put(x*L/2,.05,z,.16,H-.05,.16,B);
   const n=Math.round(L/.21);for(let i=1;i<n;i++){const x=-L/2+L*i/n;for(const z of[0,-D])f.put(x+(r()-.5)*.05,.2,z,.05,H-.3,.1,B);if(i%2||r()<.55)f.put(x,H-.1,-D/2,.05,.1,D,B)}
   const k=Math.round(D/.21);for(let i=1;i<k;i++)for(const x of[-1,1])f.put(x*L/2,.2,-D*i/k,.1,H-.3,.05,B);
   f.put(-.5,.12,-D/2,4.2,1.45,1.25,0x59605c);f.put(-.5,1.57,-D/2,3.6,.12,1,0x474c4a);f.put(2.4,.12,-D/2,.9,1.2,.8,0x7a807d);f.stop(0,-D/2,L+.2,D+.2);label('Genset',mid(P.gen),5)}
  label('Ventilation Shaft',mid(P.shaft[0]),4);
  const im=new THREE.InstancedMesh(unitBox,M(0xffffff,{roughness:.7}),bx.length);bx.forEach(([m,c],i)=>{im.setMatrixAt(i,m);im.setColorAt(i,co.setHex(c))});im.castShadow=im.receiveShadow=true;g.add(im)}
