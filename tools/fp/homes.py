# what the estate page needs to know about every walk-in home: rooms on the plan, places to go, and the outer skin the interior files leave out
import sys,json,re,subprocess;sys.path.insert(0,'.')
import shutil;shutil.copy('/home/claude/home_studio/viewer/units.js','/tmp/units.mjs')
from lib import unit,path,U as UL
from shapely.geometry import Point,Polygon,box
UN=json.loads(subprocess.run(['node','--input-type=module','-e',"import {UNITS as U} from '/tmp/units.mjs';console.log(JSON.stringify(U))"],capture_output=True,text=True).stdout)
B=json.load(open('../bays_local.json'));out={};PUB='/home/claude/home_studio/viewer/pub/'
r3=lambda v:round(v,3)
D3F=json.loads(open('d3f_hand.json').read())
ORDER=['balcony','living','study','dining','dry','kitchen','yard','corridor','master','mbath','jmaster','jbath','bed2','bed3','bed4','bed5','bath2','hs']
FULL={'living':'living room','wc':'WC','hs':'store','study':'study','dry':'dry kitchen','corridor':'corridor','balcony':'balcony','kitchen':'kitchen'}
for t,u in UN.items():
    s=u.get('s',42);oy=u['oy'];X0=320;meta=json.load(open(PUB+t+'/unit.json'));R=meta['rooms'];W=round(meta['nav']['w']*meta['nav']['cs'],3)
    ix=lambda x:(x-X0)/s;iy=lambda y:(oy-y)/s;px=lambda x:round(x*s+X0,1);py=lambda y:round(oy-y*s,1)
    body,bal,_=unit(t);bx0,by0,bx1,by1=bal.bounds;x0,_,x1,_=body.bounds
    ring=[(x,-y) for x,y in body.simplify(.03).exterior.coords[:-1]];yf,yb=-by0,-by1      # railing line, living room side
    right=abs(x1-bx1)<abs(bx0-x0) or t in('d3f','c3s','d1')
    right={'c1':True,'c2p':False}.get(t,right)      # solid wall on the bedroom side, railing round the outer corner
    bays=[[r3(b['a']),r3(b['b']),r3(-b['y']),r3(b['fin']),b['l'],b['r']] for b in B[t]]
    # spots
    sp={}
    for k in ORDER:
        if k not in u['spots']:continue
        q=list(u['spots'][k])
        if k=='balcony':
            m=(bx0+bx1)/2;q=['Balcony',px(m),py(yb+.3),px(m+(-1.6 if right else 1.6)),py(yf-.2),-.12]
        sp[k]=q
    sp=dict(sorted(sp.items(),key=lambda kv:(ORDER.index('bed2'),kv[1][0]) if kv[0].startswith('bed') else (ORDER.index(kv[0]),'')))
    names={}
    for k in u['plan']:
        n=FULL.get(k) or (u['spots'].get(k) or u['labels'].get(k) or [k])[0].lower()
        if k=='study':n=u['spots'][k][0].lower()
        names[k]=n
    ps=[path(d).bounds for d in u['plan'].values()];a,b_,c,d=min(p[0] for p in ps)-16,min(p[1] for p in ps)-14,max(p[2] for p in ps)+16,max(p[3] for p in ps)+14
    w=max(c-a,(d-b_)*600/470);m=(a+c)/2;bx=[round(m-w/2),round(b_),round(w),round(d-b_)]
    # skin: a slab over every room, balcony floor, beam over the sliding door, wall above and below each window, solid side wall
    sk=[[r3(q['lo'][0]-.1),r3(q['lo'][1]-.1),r3(q['hi'][0]+.1),r3(q['hi'][1]+(.1 if k!='balcony' else 0)),2.905 if k=='balcony' else 2.9,3] for k,q in R.items()]
    q=R['balcony'];sk.append([q['lo'][0]-.1,q['lo'][1],q['hi'][0]+.05,q['hi'][1]-.03,-.25,-.02]);sk.append([q['lo'][0],q['lo'][1]+.01,q['hi'][0]+.05,q['lo'][1]+.09,2.42,2.95])
    e=q['hi'][0] if right else q['lo'][0];w0=min(v['lo'][1] for v in R.values());side=[e+.02,q['lo'][1]-.3,e+.14,q['hi'][1]+.01] if right else [e-.14,q['lo'][1]-.3,e-.02,q['hi'][1]+.01];
    if t in('c1','c2p'):side[1]=q['lo'][1]+.02      # a room lies straight behind this wall: stop at its front
    sk.append(side+[-.25,3])
    if t in('c1','c2p'):      # outer side: wall from the living room as far as the railing
        e=q['lo'][0] if right else q['hi'][0];y=iy(80.6 if t=='c1' else 74.3);sk.append(([e-.14,q['lo'][1]-.3,e-.02,y] if right else [e+.02,q['lo'][1]-.3,e+.14,y])+[-.25,3])
    for i,(a,b,y,_,_,_) in enumerate(bays):
        sk+= [[a,y-.06,b,y,2.5,3],[a,y-.06,b,y,-.25,.05]]
        if i<len(bays)-1:
            y2=bays[i+1][2];sk.append([b-.08,min(y,y2)-.09,b+.08,max(y,y2),-.25,3])
    # one-sided panels round the rest of the outline: seen from outside, clear from inside
    P=Polygon(ring);sh=[];n=len(ring)
    for i in range(n):
        (ax,ay),(cx,cy)=ring[i],ring[(i+1)%n];L=((cx-ax)**2+(cy-ay)**2)**.5
        if L<.08:continue
        nx,ny=(cy-ay)/L,-(cx-ax)/L;mx,my=(ax+cx)/2,(ay+cy)/2
        if P.contains(Point(mx+nx*.03,my+ny*.03)):nx,ny=-nx,-ny
        if ny>.7 and my>yb-1.2:continue      # window front and the balcony door
        sh.append([r3(ax),r3(ay),r3(cx),r3(cy),round(nx),round(ny)])
    lab=[[('Store' if v[0]=='HS' else v[0]),v[1],v[2]] for v in u['labels'].values()]
    lo=min(v['lo'][0] for v in R.values());hi=max(v['hi'][0] for v in R.values());y0=min(v['lo'][1] for v in R.values());y1=max(v['hi'][1] for v in R.values())
    fx=[r3((bx0+bx1)/2),r3(yf)]
    out[t]=dict(name=t.upper(),W=W,oy=oy,s=s,x0=X0,box=bx,spots=sp,plan=u['plan'],labels=lab,names=names,mid=fx,ext=[r3(lo-.5 if right else bx0-.08 if abs(bx0-lo)<.7 else lo-.5),r3(y0-.3),r3((bx1-.08 if abs(bx1-hi)<.7 else hi+.5) if right else hi+.5),r3(y1+.25)],solid=1 if right else -1,bays=bays,skin=[[r3(v) for v in q] for q in sk],shell=sh)
    if t=='d3f':out[t].update(D3F,shell=[],box=[300,34,600,470])      # checked by hand earlier
    print(t,'W',W,'balc',[r3(v) for v in(bx0,yb,bx1,yf)],'room',R['balcony']['lo'][:2],R['balcony']['hi'][:2],'solid','R' if right else 'L','shell',len(sh),list(sp),names)
    print('   bays',bays,'front rooms',[(k,q['hi'][1]) for k,q in R.items() if k.startswith(('bed','master'))])
json.dump(out,open('../homes.json','w'),separators=(',',':'))
