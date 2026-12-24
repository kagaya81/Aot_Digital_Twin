import sys;sys.path.insert(0,'.')
from reg import *
from shapely.geometry import Point
CEN=json.load(open('centroid.json'))   # where each plan was fitted on the site; fixed, so a later change to a balcony doesn't shift the building
R2=json.load(open('reg2.json'));E0=.36
def solidmask(k):
    m=mask(k);s=F['stacks'][k];P=np.zeros(I.shape[:2],np.uint8)
    for q in (s['poly'],s['balc'],s.get('bump')):
        if q: cv2.fillPoly(P,[np.int32(np.round(q))],255)
    core=cv2.erode(P,np.ones((9,9),np.uint8));px=Lab[core>0];h=np.median(px,0);h=np.median(px[np.abs(px-h).sum(1)<30],0)
    c=((np.abs(Lab-h).sum(2)<16)&(cv2.dilate(P,np.ones((17,17),np.uint8))>0)).astype(np.uint8)
    # badges and the dashed private-garden line split the colour: bridge them inside the earlier trace, then keep the biggest piece
    c|=(cv2.erode(P,np.ones((7,7),np.uint8))>0).astype(np.uint8);c=cv2.morphologyEx(c,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
    n,l,st,_=cv2.connectedComponentsWithStats(c,connectivity=4);c=(l==1+np.argmax(st[1:,4])).astype(np.uint8)
    cs,_=cv2.findContours(c,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);o=np.zeros_like(c);cv2.drawContours(o,cs,-1,1,-1);return cv2.morphologyEx(o,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
def shape(k):
    t=T[k].lower();b,bal,_=unit(t);mir=R2[k]['mir'] if 0 else int(k in MIR);g=unary_union([b,bal]).buffer(.02)
    if g.geom_type!='Polygon': g=max(g.geoms,key=lambda q:q.area)
    f=(lambda p:affinity.scale(p,-1,1,origin=(0,0))) if mir else (lambda p:p);c=Point(*CEN[t]);c=f(c);mv=lambda p:affinity.translate(f(p),-c.x,-c.y);return mv(g),mv(b),mv(bal),mir,(c.x,c.y)
MIR=set('09 13 35 37 41 45 18 24 26 28 38 52 56 39 04 08 10 22 50 20 03 07 49 27'.split())
def block(B):
    ks=sorted(k for k in F['stacks'] if str(F['stacks'][k]['block'])==B);M={k:solidmask(k) for k in ks};SH={k:shape(k) for k in ks}
    # the block's own direction, from the straight edges of its coloured areas
    H=np.zeros(1800)
    for k in ks:
        g=cv2.GaussianBlur(M[k].astype(np.float32),(0,0),1.2);gx,gy=cv2.Sobel(g,5,1,0),cv2.Sobel(g,5,0,1);w=np.hypot(gx,gy);a=np.degrees(np.arctan2(gy,gx))%90;np.add.at(H,(a*20).astype(int)%1800,w)
    H=cv2.GaussianBlur(np.r_[H,H,H][None].astype(np.float32),(0,0),25)[0][1800:3600];th=np.argmax(H)/20
    A={k:math.radians(th+90*round((math.degrees(R2[k]['v'][2])-th)/90)) for k in ks};out={}
    pre={k:np.array(SH[k][0].buffer(-E0,join_style=2).exterior.coords) for k in ks}
    ctr={};bestth=None
    def run(dth):
        tot=0;res={}
        for k in ks:
            ys,xs=np.nonzero(M[k]);cx=np.array([xs.mean(),ys.mean()]);x0,y0=xs.min()-14,ys.min()-14;W,Hh=int(np.ptp(xs))+30,int(np.ptp(ys))+30;m=cv2.resize(M[k][y0:y0+Hh,x0:x0+W],None,fx=Z,fy=Z,interpolation=cv2.INTER_NEAREST)>0
            c,s=math.cos(A[k]+dth),math.sin(A[k]+dth);P=pre[k]/S;Q=np.c_[P[:,0]*c-P[:,1]*s,P[:,0]*s+P[:,1]*c]
            def cost(v):
                r=np.zeros(m.shape,np.uint8);cv2.fillPoly(r,[np.int32(np.round((Q+cx+v-[x0,y0])*Z*16))],1,cv2.LINE_8,4);r=r>0;return -(r&m).sum()/(r|m).sum()
            b=min((minimize(cost,s0,method='Nelder-Mead',options=dict(initial_simplex=[s0,np.add(s0,[3,0]),np.add(s0,[0,3])],xatol=.02,fatol=1e-5)) for s0 in ([0,0],[3,3],[-3,-3])),key=lambda r:r.fun)
            res[k]=(cx+b.x,-b.fun);tot+=-b.fun
        return tot,res
    d=max(np.radians([-3,-2,-1,0,1,2,3]),key=lambda d:run(d)[0]);d=max(d+np.radians([-.5,0,.5]),key=lambda d:run(d)[0]);_,res=run(d)
    return B,{k:dict(c=res[k][0].tolist(),a=A[k]+d,iou=res[k][1],mir=SH[k][3],type=T[k]) for k in ks}
def world(k,p):
    sh,b,bal,mir,_=shape(k);c,s=math.cos(p['a']),math.sin(p['a']);f=lambda g:affinity.affine_transform(g,[c/S,-s/S,s/S,c/S,p['c'][0],p['c'][1]]);return f(sh),f(b),f(bal)
if __name__=='__main__':
    with ProcessPoolExecutor(2) as ex: O=dict(ex.map(block,sorted({str(s['block']) for s in F['stacks'].values()})))
    for B,o in O.items(): print(B,round(math.degrees(next(iter(o.values()))['a'])%90,1),{k:round(v['iou'],2) for k,v in o.items()})
    json.dump({k:v for o in O.values() for k,v in o.items()},open('place.json','w'))
    P={k:v for o in O.values() for k,v in o.items()};G={k:world(k,P[k]) for k in P};ks=sorted(P)
    for i,a in enumerate(ks):
        for b in ks[i+1:]:
            x=G[a][0].intersection(G[b][0]).area*S*S
            if x>.4: print('overlap',a,b,round(x,1))
    img=cv2.resize(I,None,fx=2,fy=2)
    for k in P: 
        for g,c in ((G[k][1],(0,0,255)),(G[k][2],(255,0,0))): cv2.polylines(img,[np.int32(np.array(g.exterior.coords)*2)],1,c,2,cv2.LINE_AA)
    cv2.imwrite('/tmp/reg.png',img);cv2.imwrite('/tmp/r1.png',img[1000:2200,100:1500]);cv2.imwrite('/tmp/r2.png',img[900:2700,1400:2500])
