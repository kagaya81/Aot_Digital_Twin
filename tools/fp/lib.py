import json,math,re,subprocess,numpy as np,cv2
from shapely.geometry import Polygon,MultiPolygon,box
from shapely.ops import unary_union
from shapely import affinity
js=subprocess.run(['node','--input-type=module','-e',"import {UNITS as U} from '/tmp/units.mjs';const o={};for(const k in U)o[k]={s:U[k].s||42,oy:U[k].oy,plan:U[k].plan};console.log(JSON.stringify(o))"],capture_output=True,text=True);U=json.loads(js.stdout)
def path(d):
    pts=[];x=y=0
    for c,a in re.findall(r'([MHVLZ])([^MHVLZ]*)',d):
        n=[float(v) for v in re.findall(r'-?[\d.]+',a)]
        if c in'ML': x,y=n;pts.append((x,y))
        elif c=='H': x=n[0];pts.append((x,y))
        elif c=='V': y=n[0];pts.append((x,y))
    return Polygon(pts)
def unit(t):
    u=U[t];f=lambda p:affinity.affine_transform(p,[1/u['s'],0,0,1/u['s'],-320/u['s'],-u['oy']/u['s']])
    R={k:f(path(d)).buffer(0) for k,d in u['plan'].items()}   # metres; y down on the plan: negative y is out of the balcony
    b=R.pop('balcony');body=unary_union(list(R.values())).buffer(.13,join_style=2).buffer(.35,join_style=2).buffer(-.35,join_style=2)
    if body.geom_type!='Polygon': body=max(body.geoms,key=lambda g:g.area)
    return Polygon(body.exterior),b,R
