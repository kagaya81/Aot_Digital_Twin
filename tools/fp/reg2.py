import sys;sys.path.insert(0,'.')
from lib import *
from scipy.optimize import minimize
from concurrent.futures import ProcessPoolExecutor
F=json.load(open('../feat.min.json'));T=json.load(open('../types.json'));S=.154
I=cv2.imread('../clean_w.png');Lab=cv2.cvtColor(I,cv2.COLOR_BGR2LAB).astype(np.int16);Z=3;E0=.38
def mask(k):
    s=F['stacks'][k];p=np.float32(s['poly']+s['balc']);P=np.zeros(I.shape[:2],np.uint8)
    for q in (s['poly'],s['balc'],s.get('bump')):
        if q: cv2.fillPoly(P,[np.int32(np.round(q))],255)
    core=cv2.erode(P,np.ones((9,9),np.uint8));px=Lab[core>0];h=np.median(px,0);h=np.median(px[np.abs(px-h).sum(1)<30],0)
    near=cv2.dilate(P,np.ones((21,21),np.uint8));m=((np.abs(Lab-h).sum(2)<16)&(near>0)).astype(np.uint8)
    m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((3,3),np.uint8));n,l,st,_=cv2.connectedComponentsWithStats(m,connectivity=4)
    b=1+np.argmax(st[1:,4]);m=(l==b).astype(np.uint8)
    c,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);o=np.zeros_like(m);cv2.drawContours(o,c,-1,1,-1);o=cv2.morphologyEx(o,cv2.MORPH_CLOSE,np.ones((7,7),np.uint8));return o
def fit(k):
    m=mask(k);t=T[k].lower();b,bal,_=unit(t);full=unary_union([b,bal]).buffer(.02).buffer(-E0,join_style=2);full=np.array(max(full.geoms,key=lambda g:g.area).exterior.coords if full.geom_type!='Polygon' else full.exterior.coords)
    q=F['stacks'][k]['balc'];o=np.array(q[0])-np.array(q[3]);a0=math.atan2(o[0],-o[1])   # clockwise turn from "up"
    ys,xs=np.nonzero(m);x0,y0=xs.min()-14,ys.min()-14;W,H=int(np.ptp(xs))+30,int(np.ptp(ys))+30
    M=cv2.resize(m[y0:y0+H,x0:x0+W],None,fx=Z,fy=Z,interpolation=cv2.INTER_CUBIC);M=cv2.GaussianBlur(M.astype(np.float32),(0,0),Z*.6)>.5
    cx=np.array([xs.mean(),ys.mean()]);res=[]
    for mir in (0,1):
        P=full*[-1 if mir else 1,1];P=P-np.array(Polygon(P).centroid.coords[0])
        def pts(v): c,s=math.cos(v[2]),math.sin(v[2]);Q=P*v[3]/S;return np.c_[Q[:,0]*c-Q[:,1]*s+cx[0]+v[0],Q[:,0]*s+Q[:,1]*c+cx[1]+v[1]]
        def cost(v):
            R=np.zeros(M.shape,np.uint8);cv2.fillPoly(R,[np.int32(np.round((pts(v)-[x0,y0])*Z*16))],1,cv2.LINE_8,4);R=R>0;return -(R&M).sum()/(R|M).sum()
        best=None
        for d in (0,.05,-.05):
            r=minimize(cost,[0,0,a0+d,1.0],method='Nelder-Mead',options=dict(initial_simplex=[[0,0,a0+d,1.0],[4,0,a0+d,1.0],[0,4,a0+d,1.0],[0,0,a0+d+.06,1.0],[0,0,a0+d,1.06]],xatol=1e-3,fatol=1e-5,maxiter=400))
            if best is None or r.fun<best.fun: best=r
        res.append((float(-best.fun),best.x.tolist(),pts(best.x).tolist()))
    return k,t,res,a0,m.sum()*S*S
if __name__=='__main__':
    MIR=set('09 13 35 37 41 45 18 24 26 28 38 52 56 39 04 08 10 22 50 20 03 07 49 27'.split())
    with ProcessPoolExecutor(2) as ex: out=list(ex.map(fit,sorted(T)))
    J={};img=cv2.resize(I,None,fx=2,fy=2)
    for k,t,r,a0,A in out:
        w=int(r[1][0]>r[0][0]);b=r[w];J[k]=dict(type=t,mir=w,v=b[1],iou=b[0],a0=a0)
        print(k,t,'fit',w,'listed',int(k in MIR),'OK ' if w==(k in MIR) else '***','iou %.3f vs %.3f'%(b[0],r[1-w][0]),'scale %.3f'%b[1][3],'turn %+.1f'%math.degrees(b[1][2]-a0),'area %.0f'%A)
        cv2.polylines(img,[np.int32(np.array(b[2])*2)],1,(0,0,255),2,cv2.LINE_AA)
    k=np.array([j['v'][3] for j in J.values()]);print('scale median',np.median(k),k.std());json.dump(J,open('reg2.json','w'));cv2.imwrite('/tmp/reg.png',img)
