import json
from shapely.geometry import Polygon
from shapely.validation import make_valid
t=json.load(open('../osm2plan.json'));s=t['s'];S=.154;W,H=1500,1458
px=lambda c:[round(s*c[0]+t['t'][0],1),round(-s*c[1]+t['t'][1],1)]
wo=lambda c:(lambda p:(round(p[0]*S-W*S/2,1),round(p[1]*S-H*S/2,1)))(px(c))
P=lambda q:[tuple(map(float,a.split(','))) for a in q.split()]
def clean(p):
    g=Polygon(p)
    if not g.is_valid:
        g=make_valid(g)
        g=max([q for q in getattr(g,'geoms',[g]) if q.geom_type=='Polygon'] or [q for m in g.geoms for q in getattr(m,'geoms',[]) if q.geom_type=='Polygon'],key=lambda q:q.area)
    return g
def low(g):   # same size and position, fewer corners, for the noise estimate
    best=g.simplify(1)
    for buf in (2.5,3.5,2,1.5):
        for tol in (3,2.5,2,1.5,1):
            q=g.buffer(buf,join_style=2).buffer(-buf,join_style=2).simplify(tol)
            if q.geom_type=='Polygon' and q.is_valid and abs(q.area/g.area-1)<.16 and len(q.exterior.coords)<len(best.exterior.coords):best=q
    q=best
    return [px(c) for c in list(q.exterior.coords)[:-1]]
ten=[];hdb=[]
for l in open('t.txt'):
    k,q=l.strip().split(' ',1);g=clean(P(q));ten.append(dict(blk=int(k.split('/')[0]),poly=[px(c) for c in list(g.exterior.coords)[:-1]],n=low(g)))
for l in open('h.txt'):
    k,q=l.strip().split(' ',1);b,L,A=k.split('/');L=int(L);g=clean(P(q));e=g.area/float(A)-1
    if abs(e)>.05:print('check',b,round(e,3))
    pk=b in [str(i) for i in range(1,24,2)]
    h=L*3.1+2 if pk else L*2.8+3 if L!=2 and b!='647' else L*2.9
    hdb.append(dict(blk=b,L=L,h=round(h,1),k='P' if pk else 'C' if b in('641','647') else 'H',poly=[px(c) for c in list(g.exterior.coords)[:-1]],n=low(g)))
r=[];p=[]
for l in open('pr.txt'):
    k,q=l.strip().split(' ',1);v=[wo(c) for c in P(q)];p.append(v) if k=='p' else r.append([k,v])
from shapely.ops import unary_union
# paved deck around Tenet's pools, kept off the blocks
B=unary_union([clean(P(l.strip().split(' ',1)[1])) for l in open('t.txt')])
D=unary_union([Polygon(P(l.split(' ',1)[1])).buffer(5) for l in open('pr.txt') if l[0]=='p']).difference(B.buffer(.4)).simplify(.4)
D=[[wo(c) for c in list(g.exterior.coords)[:-1]] for g in getattr(D,'geoms',[D]) if g.area>40]
json.dump(dict(tenet=ten,hdb=hdb,r=r,p=p,d=D),open('../near.json','w'),separators=(',',':'))
ar=lambda l:abs(sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(l,l[1:]+l[:1])))/2*S*S
import re
F=json.loads(re.search(r'"tenet":(\[.*?\]\}\])',open('../index.v1.src.html').read().split('\n')[326]).group(1))
o={b['blk']:ar(b['poly']) for b in F}
for b in ten:print(b['blk'],'old',round(o[b['blk']]),'new',round(ar(b['poly'])),'noise',round(ar(b['n'])),len(b['n']))
hj=re.search(r'"hdb":(\[.*?\]\}\])',open('../index.v1.src.html').read().split('\n')[326]);O={b['blk']:(ar(b['poly']),b['L']) for b in json.loads(hj.group(1))}
for b in hdb:print(b['blk'],'L',b['L'],'old',[round(v) for v in O.get(b['blk'],[0,0])],'new',round(ar(b['poly'])),'noise',round(ar(b['n'])),len(b['n']),end=' | ')
