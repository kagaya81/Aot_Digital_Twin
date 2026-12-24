import sys;sys.path.insert(0,'.')
from place import *
P=json.load(open('place.json'));out={}
for k in sorted(P):
    t=T[k].lower();b,bal,_=unit(t);x0,y0,x1,y1=bal.bounds;bx0,_,bx1,_=b.bounds
    # front wall of the living room behind the balcony
    face=max(c[1] for c in b.intersection(box(x0+.6,-20,x1-.6,-7)).exterior.coords if c[1]<-7.5) if 0 else min(c[1] for c in b.intersection(box((x0+x1)/2-.4,-20,(x0+x1)/2+.4,0)).exterior.coords)
    right=abs(bx1-x1)<abs(x0-bx0) or t in('d3f','c2p','c3s','d1')
    s,o=(x1,x0) if right else (x0,x1)          # s: the solid side wall, o: the side open to the bedrooms
    Q=[(s,y0),(o,y0),(o,face),(s,face)]
    sh,_,_,mir,c=shape(k);p=P[k];co,si=math.cos(p['a']),math.sin(p['a'])
    def w(q): x,y=q;x=(-x if mir else x)-c[0];y=y-c[1];return [round((x*co-y*si)/S+p['c'][0],2),round((x*si+y*co)/S+p['c'][1],2)]
    g=b.simplify(.04);ring=list(g.exterior.coords)[:-1]
    # open part of that side, up to the bedroom wall
    near=[q for q in b.exterior.coords if abs(q[0]-o)<.6 and y0-.1<q[1]<face-.05];ret=min([q[1] for q in near],default=face)-y0
    out[k]=dict(poly=[w(q) for q in ring],balc=[w(q) for q in Q],block=F['stacks'][k]['block'],type=T[k],mir=mir,sideWall=1,ret=round(max(0,ret),2))
old=F['stacks']
for k in ('01','15','20','30','51'): 
    q=out[k]['balc'];d=lambda a,b:math.hypot(a[0]-b[0],a[1]-b[1])*S
    v=np.array(q[0])-np.array(q[3]);w0=np.array(old[k]['balc'][0])-np.array(old[k]['balc'][3]);print(k,out[k]['type'],'balc %.2f x %.2f ret %.2f'%(d(q[0],q[1]),d(q[1],q[2]),out[k]['ret']),'outdir change %.1f'%math.degrees(math.acos(np.dot(v,w0)/np.linalg.norm(v)/np.linalg.norm(w0))),'shift m',round(np.linalg.norm(np.mean(q,0)-np.mean(old[k]['balc'],0))*S,2),len(out[k]['poly']))
bad=[k for k in out if np.dot(np.array(out[k]['balc'][0])-out[k]['balc'][3],np.array(old[k]['balc'][0])-old[k]['balc'][3])<0];print('facing changed',bad)
print('max shift',max((round(np.linalg.norm(np.mean(out[k]['balc'],0)-np.mean(old[k]['balc'],0))*S,2),k) for k in out))
json.dump(out,open('../stacks2.json','w'),separators=(',',':'))
