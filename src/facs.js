// every numbered facility on the site plan, at its marker. t: name on the label, name: name in the list, k: number, z: zone, low: camera for rooms under a block
{const Y={23:4.5,27:9,28:11,40:11.5,41:11.5,42:11.5,43:11.5,64:6,65:9,66:9,37:5.5,38:5.5,13:5.5,14:5.5,20:5.5,21:5.5,22:5.5,1:4,D:4.2,H:49};
 for(const [k,name,z,P] of __FACS__)for(const p of P){const t=name.replace(/ \((Clubhouse Level 2|B1|Roof)\)$/,'');let y=Y[k]||3,low=null,R=null,bd=22;
  for(const r of GND.rooms){const d=Math.hypot(r.p[0]-p[0],r.p[1]-p[1]);if(d<bd){bd=d;R=r}}
  if(R&&'3 4 5 6 7 8 9 10 47 50 51 52 E'.split(' ').includes(k)){const a=R.a*Math.PI/180,q=(R.d/2+7)/S;y=4.4;low=[[R.p[0]-Math.sin(a)*R.s*q,R.p[1]+Math.cos(a)*R.s*q],R.p]}
  const sp=tag(t,'place'),[X,Z]=toW(p);sp.position.set(X,y,Z);sp.visible=false;scene.add(sp);facLabels.push(sp);
  FAC.push({t,name,k,z,p,y,low,quiet:/^[ABFGH]$/.test(k)||/Level 2/.test(name)})}}
