import json,math
t=json.load(open('../osm2plan.json'));s=t['s'];S=.154;W,H=1500,1458
f=lambda x,y:(round((s*x+t['t'][0])*S-W*S/2,1),round((-s*y+t['t'][1])*S-H*S/2,1))
P=lambda q:[f(*map(float,a.split(','))) for a in q.split()]
b=[];h=[];r=[]
for l in open('b.txt'):
    c,p=l.strip().split(' ',1);b.append([c[0],int(c.split('/')[1]),P(p)])
for q in open('h.txt').read().split():
    x,y,w,d,g=map(float,q.split(','));h.append([*f(x,y),w,d,round(math.radians(g),2)])
for l in open('r.txt'): k,p=l.strip().split(' ',1);r.append([k,P(p)])
p=[P(l) for l in open('p.txt') if l.strip()]
json.dump(dict(b=b,h=h,r=r,p=p),open('../far.json','w'),separators=(',',':'));print(len(b),len(h),f(154.4,-11.9))
