# the waterside corner: deck, covered walkway, three pavilions, walls, genset, shafts and the water garden, read off the site plan (plan px)
# run once on a fresh pools_auto.json and shrubs.json: planting is added each time
import json,math,os,random
import numpy as np
from shapely.geometry import Polygon,LineString,Point
from shapely.ops import unary_union
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..');S=.154
def cr(P,n=8):      # smooth open curve through the points
    P=[np.array(p,float) for p in P];Q=[2*P[0]-P[1]]+P+[2*P[-1]-P[-2]];o=[]
    for i in range(1,len(Q)-2):
        a,b,c,d=Q[i-1:i+3]
        for k in range(n):
            t=k/n;o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return [tuple(p) for p in o]+[tuple(P[-1])]
r=lambda P:[[round(float(x),2),round(float(y),2)] for x,y in P]
out_=cr([(1224,672),(1216,686),(1210,706),(1207,728),(1207,748),(1212,772),(1220,790),(1232,804),(1250,812),(1266,824),(1280,842),(1288,862),(1290,882),(1287,904),(1277,927)],6)      # walkway, water side
inn=cr([(1233,677),(1226,690),(1220,708),(1217,728),(1216.5,749),(1219,764),(1225,781),(1238,798),(1256,809),(1273,821),(1287,837),(1296,856),(1300,876),(1300.5,884),(1298,902),(1292,920),(1286,934)],6)     # walkway, deck side
band=out_+inn[::-1]
cut=lambda a,b:[p for p in inn if a<=p[1]<=b]
bbq=[(1233,677),(1257,691.6)]+cr([(1257,691.6),(1252,704),(1249.4,720),(1250,746)],5)[1:]+cut(677.5,748)[::-1]
alf=[(1253,764)]+cr([(1253,764),(1266,780),(1288,797.6)],6)[1:]+[(1273,821)]+[p for p in inn if 781<=p[1]<820.5][::-1]
din=[(1301,884),(1336,899)]+cr([(1336,899),(1324,920),(1297,947)],6)[1:]+[p for p in inn if 885<p[1]<=934][::-1]
arc=cr([(1325.5,783),(1320,790),(1316,800),(1313,812),(1314,826),(1317,840),(1324,854),(1334,866),(1346,876),(1357,882),(1369,886)],12)
wall=LineString(arc).buffer(.2/S,cap_style=2)
W0,W1=np.array((1266.4,714.4)),np.array((1327,781.5));u=(W1-W0)/np.linalg.norm(W1-W0);nn=np.array((-u[1],u[0]));w=.5/S      # nn: towards the mat
if nn[0]>0:nn=-nn
straight=[W0+nn*w,W1+nn*w,W1-nn*w,W0-nn*w]
matc=cr([(1262,716),(1265,734),(1274,752),(1288,765),(1304,773),(1321,789)],8);mat=[(1264,711)]+matc+[tuple(W1+nn*w*.5),tuple(W0+nn*w*.5)]
deck=cr([(1193,747),(1194.5,732),(1197,716),(1202,692),(1212,666),(1221,653)],5)+[(1274,681)]+cr([(1274,681),(1265,694),(1261.5,706),(1262,716)],5)[1:]+matc[1:]+[p for p in arc if p[0]<=1357.5][1:]+cr([(1357,884),(1354,899),(1346,914),(1333,931),(1316,948),(1299,960)],5)+[(1289,957),(1277,930)]+[p for p in out_ if 748<=p[1]<=926][::-1]+[(1207,747.5)]
D=Polygon(deck).buffer(0);D=max(D.geoms,key=lambda g:g.area) if D.geom_type!='Polygon' else D
sh=lambda a,b,wd:[list(p) for p in LineString([a,b]).buffer(wd/2/S,cap_style=2).exterior.coords[:-1]]
shaft=[sh((1317,823),(1345,804),1.1),sh((1172.5,707.5),(1191,729),.8),sh((1254,970),(1274,990),.8)]
gen=[(1335,826),(1370,866),(1356,878),(1321,837)]
pav=dict(deck=r(D.exterior.coords[:-1]),band=r(band),out=r(out_),bbq=r(bbq),alf=r(alf),din=r(din),arc=r(arc),wall=r(wall.exterior.coords[:-1]),straight=r(straight),n=r([nn])[0],mat=r(mat),shaft=[r(q) for q in shaft],gen=r(gen))
for k in('bbq','alf','din','band','mat'):assert Polygon(pav[k]).is_valid,k
json.dump(pav,open(R+'/pav.json','w'),separators=(',',':'))
# water garden: the shore follows the walkway, the island keeps its outline with softer corners
shore=[(1205.5,821),(1216,818),(1230,811.5)]+[p for p in out_ if 805<p[1]<=926]
bank=cr([(1277,926),(1266,915),(1254,917),(1243,924),(1238,932),(1229,939.5)],4)[1:]
west=cr([(1229,939.5),(1215,922),(1202,910),(1195,892)],4)[1:]
isl=[(1195,892),(1209,890),(1211.5,900),(1230,912),(1239,902.5),(1249,904.5),(1264,890.5),(1261.5,881),(1267,874.5),(1256,859.5),(1241,853.5),(1243,846),(1237.5,836),(1206,833)]
def soft(P,k=2):
    for _ in range(k):
        q=[P[0]]
        for a,b in zip(P,P[1:]):q+=[(a[0]*.78+b[0]*.22,a[1]*.78+b[1]*.22),(a[0]*.22+b[0]*.78,a[1]*.22+b[1]*.78)]
        P=q+[P[-1]]
    return P
pool=[(1205.5,821)]+cr([(1205.5,821),(1216,818),(1230,811.5),(1240,808.5)],3)[1:-1]+[p for p in out_ if p[1]>809 and p[1]<=927]+bank+west+soft(isl)[1:]
W=Polygon(pool);print('pool valid',W.is_valid,'area m2',round(W.area*S*S),'deck m2',round(D.area*S*S));assert W.is_valid
P=json.load(open(R+'/pools_auto.json'));i=[k for k,p in enumerate(P) if 1200<np.mean([q[0] for q in p['o']])<1290 and 800<np.mean([q[1] for q in p['o']])<930];assert len(i)==1
P[i[0]]=dict(o=r(W.simplify(.12).exterior.coords[:-1]),h=[],dk=1);json.dump(P,open(R+'/pools_auto.json','w'),separators=(',',':'))
# planting: nothing under the new work; low beds behind the climbing wall and round the outer edge of the deck
solid=unary_union([D,Polygon(band),Polygon(mat).buffer(.4/S),wall.buffer(.6/S),Polygon(straight).buffer(.6/S),Polygon(gen).buffer(2.2/S),Polygon(shaft[0]).buffer(1/S),Polygon(shaft[1]).buffer(.4/S),Polygon(shaft[2]).buffer(.4/S)]).buffer(.35/S)
H=json.load(open(R+'/shrubs.json'));keep=[q for q in H if len(q)==3 and not solid.contains(Point(q[0],q[1]))];a=len(keep);rn=random.Random(8)
def bed(line,side,lo,hi,step,sz):
    L=LineString(line);d=0
    while d<L.length:
        p,q=L.interpolate(d),L.interpolate(min(L.length,d+.5));t=np.array((q.x-p.x,q.y-p.y));t/=max(1e-6,np.linalg.norm(t));m=np.array((-t[1],t[0]))*side;o=rn.uniform(lo,hi)/S;x,y=p.x+m[0]*o,p.y+m[1]*o
        if not solid.contains(Point(x,y)) and not W.contains(Point(x,y)):keep.append([round(x),round(y),rn.choice([5,6,6,7])])
        d+=step*rn.uniform(.8,1.2)
back=[tuple(W0-nn*w),tuple(W1-nn*w)];side=1 if np.dot((-u[1],u[0]),-nn)>0 else -1
for lo,hi in((.9,1.5),(2.1,3.2),(3.8,5.2)):bed(back,side,lo,hi,6,0)
edge=[p for p in D.exterior.coords if p[1]>900 and p[0]>1298];edge=sorted(edge,key=lambda p:-p[0]);c=np.array(D.centroid.coords[0]);p,q=np.array(edge[0]),np.array(edge[-1]);t=q-p;sd=1 if np.dot((-t[1],t[0]),c-p)<0 else -1
for lo,hi in((.7,1.2),(1.7,2.8)):bed(edge,sd,lo,hi,6,0)
json.dump(keep,open(R+'/shrubs.json','w'),separators=(',',':'));print('shrubs',len(H),'kept',a,'now',len(keep))
import cv2
im=cv2.imread('/mnt/user-data/uploads/13546d05-Aurelle-of-Tampines-Site-Facilities-Plan-with-Window-Limitor-1500.jpg')
if im is not None:
    z=4;x0,y0=1160,640;c=cv2.resize(im[y0:1000,x0:1400],None,fx=z,fy=z,interpolation=cv2.INTER_CUBIC);f=lambda Q:np.int32([[(p[0]-x0)*z,(p[1]-y0)*z] for p in Q])
    for k,col in(('deck',(0,140,255)),('band',(255,0,255)),('bbq',(255,0,0)),('alf',(255,0,0)),('din',(255,0,0)),('wall',(0,0,255)),('straight',(0,0,255)),('mat',(0,90,0)),('gen',(0,0,0))):cv2.polylines(c,[f(pav[k])],1,col,2)
    for q in pav['shaft']:cv2.polylines(c,[f(q)],1,(0,0,0),2)
    cv2.polylines(c,[f(W.exterior.coords)],1,(255,255,0),2)
    for q in keep:
        if 1160<q[0]<1400 and 640<q[1]<1000:cv2.circle(c,tuple(f([q])[0].tolist()),4,(0,255,0),-1)
    cv2.imwrite('/tmp/pv.jpg',c)
