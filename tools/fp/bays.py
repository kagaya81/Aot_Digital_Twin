# front bays of every stack: one window each, its sun fin, and the wall on either side, from the unit plans
import sys,glob;sys.path.insert(0,'.')
from place import *
P=json.load(open('place.json'));D=json.load(open('../stacks2.json'));W={}
for f in glob.glob('/home/claude/home_studio/bake/scene_*.py'):
    t=re.search(r'scene_(\w+)\.py',f)[1]
    for r,x0,x1,y,mu,s in re.findall(r"window\('(\w+)',([\d.]+),([\d.]+),([\d.]+),[\d.]+,[\d.]+,\[([^\]]*)\],fin='(\w)'\)",open(f).read()):
        W.setdefault(t,[]).append((float(x0),float(x1),float(y),s))
loc={}
for t,L in W.items():
    u=U[t];L.sort();m=lambda x:(x-320)/u['s'];yy=lambda y:(y-u['oy'])/u['s'];B=[]
    for i,(x0,x1,y,s) in enumerate(L):
        a=(L[i-1][1]+x0)/2 if i else x0-.1*u['s'];b=(x1+L[i+1][0])/2 if i<len(L)-1 else x1+.1*u['s']
        side=lambda j:'w' if j<0 or j>=len(L) else ('b' if abs(L[j][2]-y)>4 else 'g')
        B.append(dict(a=m(a),b=m(b),y=yy(y)-.07,fin=m(x0+(x1-x0)*(1/3 if s=='L' else 2/3)),l=side(i-1),r=side(i+1)))
    loc[t]=B;print(t,[(round(b['a'],2),round(b['b'],2),round(b['y'],2),round(b['fin'],2),b['l'],b['r']) for b in B])
for k in D:
    t=T[k].lower();_,_,_,mir,c=shape(k);p=P[k];co,si=math.cos(p['a']),math.sin(p['a'])
    def w(x,y): x=(-x if mir else x)-c[0];y-=c[1];return [round((x*co-y*si)/S+p['c'][0],2),round((x*si+y*co)/S+p['c'][1],2)]
    D[k]['bays']=[[w(b['a'],b['y']),w(b['b'],b['y']),round((b['fin']-b['a'])/(b['b']-b['a']),3),b['l'],b['r']] for b in loc[t]]
    # let each bay be its own stretch of wall
    ring=D[k]['poly']
    for b in D[k]['bays'][:-1]:
        q=np.array(b[1]);best=None
        for i in range(len(ring)):
            a,e=np.array(ring[i]),np.array(ring[(i+1)%len(ring)]);v=e-a;L2=v@v;tt=(q-a)@v/L2;d=np.linalg.norm(a+v*tt-q)
            if .06<tt<.94 and d*S<.25 and (best is None or d<best[0]): best=(d,i,(a+v*tt).round(2).tolist())
        if best: ring.insert(best[1]+1,best[2])
json.dump(D,open('../stacks2.json','w'),separators=(',',':'));json.dump(loc,open('../bays_local.json','w'))
print(D['15']['bays'],len(D['15']['poly']))
