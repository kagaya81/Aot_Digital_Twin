# levels 1 and 2 of blocks 49, 51 and 59: no homes there. Rooms from the numbers on the site plan, sizes from the project fact sheet, on columns two storeys high
import json,math,re,cv2,numpy as np
from shapely.geometry import Polygon,Point,box
from shapely import affinity
from shapely.ops import unary_union
S=.154;D=json.load(open('../stacks2.json'));PL=json.load(open('../homes.json')) and None
C=json.loads(re.search(r'"cores":(\{.*?\]\]\})',open('../index.v1.src.html').read())[1])
K=[k for k in D if D[k]['from']==3];P={k:Polygon(D[k]['poly']).buffer(0) for k in K};core={b:Polygon(C[b]).buffer(0) for b in('49','51','59')}
AX={49:-18.6,51:-19.2,59:-20.2}
# name, stack, point on the plan, metres along the block, metres across, kind
R=[('Meeting Room','20',(716,957),5.4,4.6,'meet'),('Changing Rooms','20',(757,941),6.6,4.6,'solid'),('Multi-Purpose Room','17',(766,1037),9.4,4.8,'multi'),
 ('Waiting Lounge','19',(640,998),6,4,'wait'),('Waiting Lounge','24',(588,1016),6,4,'wait'),('Grand Lobby','21',(606,1083),7,4.4,'lobby'),
 ('Game Room 1','23',(509,1063),3.2,2.9,'game'),('Reading Room','23',(495,1031),7.4,4.8,'read'),('Game Room 2','22',(516,1090),3.2,2.9,'game'),('Management Office','22',(521,1119),3.8,4.4,'office'),
 ('Cabana Park','40',(606,762),8.4,4.4,'cabana'),('Cabana Park','37',(636,812),8.4,4.4,'cabana'),('Water Courtyard','38',(517,836),6.6,4.2,'water'),('Lounge','39',(482,790),8.6,4.7,'lounge')]
out=[];used=[]
for n,k,(x,y),w,d,t in R:
    a=AX[D[k]['block']];inn=P[k].buffer(-.2/S,join_style=2).difference(core[str(D[k]['block'])].buffer(.3/S)).difference(unary_union(used).buffer(.3/S) if used else Point(0,0));best=None;w0,d0=w,d
    for w,d,r in sorted([(w1,d1,r+pen) for w1,d1,pen in((w0,d0,0),(d0,w0,8),(w0*1.12,d0/1.12,12),(w0/1.12,d0*1.12,12),(w0*1.25,d0/1.25,18),(w0/1.25,d0*1.25,18)) for r in np.arange(0,45,.8)],key=lambda q:q[2]):
        r-={(w0,d0):0,(d0,w0):8}.get((w,d),12 if max(w/w0,w0/w)<1.2 else 18)
        for q in np.linspace(0,2*math.pi,max(1,int(r*4)),endpoint=False):
            X,Y=x+r*math.cos(q),y+r*math.sin(q);b=affinity.rotate(box(X-w/2/S,Y-d/2/S,X+w/2/S,Y+d/2/S),a,origin=(X,Y))
            if inn.contains(b):best=(X,Y,b);break
        if best:break
    if not best:print('no room for',n,k);continue
    X,Y,b=best;print(f'{n:20} {k} moved {r*S:.1f} m');used.append(b)
    # which long side looks out: away from the lift core
    cc=core[str(D[k]['block'])].centroid;s=-1 if ((X-cc.x)*math.sin(math.radians(a))*-1+(Y-cc.y)*math.cos(math.radians(a)))<0 else 1
    out.append(dict(n=n,k=k,p=[round(X,1),round(Y,1)],w=round(w,2),d=round(d,2),a=a,t=t,s=s))
def strip(k,near,w,d):
    g=P[k];a=AX[D[k]['block']];o=min(((g.exterior.distance(Point(near[0]+dx,near[1]+dy))*0+math.hypot(dx,dy),near[0]+dx,near[1]+dy) for dx in np.arange(-14,14,.5) for dy in np.arange(-16,16,.5) if g.buffer(.1/S).difference(unary_union(used).buffer(.12/S)).contains(affinity.rotate(box(near[0]+dx-w/2/S,near[1]+dy-d/2/S,near[0]+dx+w/2/S,near[1]+dy+d/2/S),a,origin=(near[0]+dx,near[1]+dy)))),default=None)
    X,Y=o[1:];used.append(affinity.rotate(box(X-w/2/S,Y-d/2/S,X+w/2/S,Y+d/2/S),a,origin=(X,Y)));out.append(dict(n='Fern Garden',k=k,p=[round(float(X),1),round(float(Y),1)],w=w,d=d,a=a,t='fern',s=1))
strip('17',(815,1019),1.2,4.6)
cols=[];solid=unary_union(used)
for k in K:
    g=P[k].buffer(-.75/S,join_style=2);g=max(g.geoms,key=lambda q:q.area) if g.geom_type!='Polygon' else g
    ring=g.simplify(1.2/S*.5).exterior;L=ring.length;V=[ring.project(Point(q)) for q in ring.coords[:-1]];V=sorted(V);pts=[]
    for i,v in enumerate(V):
        e=V[(i+1)%len(V)]+(L if i==len(V)-1 else 0);m=max(1,round((e-v)*S/5.4));pts+=[ring.interpolate((v+(e-v)*j/m)%L) for j in range(m)]
    for q in pts:
        if solid.buffer(.42/S).contains(q) or core[str(D[k]['block'])].buffer(.5/S).contains(q) or any(math.hypot(q.x-c[0],q.y-c[1])*S<3.1 for c in cols):continue
        cols.append([round(q.x,1),round(q.y,1)])
js=re.search(r'const PAVED=(\[\[.*?\]\]);',open('../index.src.html').read())[1];old=Polygon(json.loads(js))
pave=[]
for b in('49','51','59'):
    u=unary_union([P[k] for k in K if str(D[k]['block'])==b]+[Polygon(D[k]['balc']).buffer(.3/S,join_style=2) for k in K if str(D[k]['block'])==b]+[core[b]]).buffer(1.8/S,join_style=2).buffer(-1.1/S,join_style=2).difference(old.buffer(-.02/S))
    for g in(u.geoms if u.geom_type!='Polygon' else[u]):
        if g.area*S*S>3:pave.append([[round(x,1),round(y,1)] for x,y in g.simplify(.6).exterior.coords[:-1]])
ferns=[]
for r in out:
    a=math.radians(r['a']);n={'fern':7,'water':2}.get(r['t'],0)
    for i in range(n):
        u,v=(0,(i-(n-1)/2)*.68) if r['t']=='fern' else (1.3+i*.6,-1*r['s']);ferns.append([round(r['p'][0]+(u*math.cos(a)-v*math.sin(a))/S,1),round(r['p'][1]+(u*math.sin(a)+v*math.cos(a))/S,1),4+i%3 if n>2 else 3])
lamps=[]
for k in K:
    g=P[k].buffer(-.8/S).difference(solid.buffer(.25/S));cx=P[k].centroid;a=AX[D[k]['block']]
    for i in range(-3,4):
        for j in range(-3,4):
            q=affinity.rotate(Point(cx.x+i*2.7/S,cx.y+j*2.7/S),a,origin=(cx.x,cx.y))
            if g.contains(q) and not core[str(D[k]['block'])].contains(q) and all(math.hypot(q.x-c[0],q.y-c[1])*S>.7 for c in cols):lamps.append([round(q.x,1),round(q.y,1)])
json.dump(dict(lamps=lamps,ferns=ferns,rooms=out,cols=cols,pave=pave),open('../ground.json','w'),separators=(',',':'));print(len(cols),'columns',len(pave),'paved')
a=cv2.imread('/mnt/user-data/uploads/13546d05-image.jpg');z=3;x0,y0=430,700;c=cv2.resize(a[y0:1170,x0:840],None,fx=z,fy=z,interpolation=cv2.INTER_CUBIC);f=lambda Q:np.int32([[(p[0]-x0)*z,(p[1]-y0)*z] for p in Q])
for k in K:cv2.polylines(c,[f(D[k]['poly'])],1,(255,0,255),2)
for g in pave:cv2.polylines(c,[f(g)],1,(0,200,255),1)
for r,b in zip(out,used):cv2.fillPoly(c,[f(b.exterior.coords)],(255,240,200));cv2.polylines(c,[f(b.exterior.coords)],1,(255,0,0),2);cv2.putText(c,r['n'][:13],tuple(f([[r['p'][0]-14,r['p'][1]]])[0].tolist()),0,.42,(0,0,0),1)
for q in cols:cv2.circle(c,tuple(f([q])[0].tolist()),6,(0,0,255),-1)
cv2.imwrite('/tmp/gnd.jpg',c)
