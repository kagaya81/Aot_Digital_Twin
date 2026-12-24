const fs=require('fs');const L=fs.readFileSync('index.v1.src.html','utf8').split('\n');const seg=(a,b)=>L.slice(a-1,b).join('\n');
const useNew=process.argv[2]==='new';
let src=seg(149,260).replace(/^<script>/,'');src=src.slice(0,src.indexOf('if(typeof module'));
const body=src+'\nconst STOREY=3.25;'+seg(327,327)+(useNew?`\nF.stacks=${fs.readFileSync('stacks2.json','utf8')};{const q=${fs.readFileSync('near.json','utf8')};F.nb.tenet=q.tenet.map(t=>({...t,poly:t.n}));F.nb.hdb=q.hdb.map(t=>({...t,poly:t.n}))}`:'')+'\n'+L.filter(l=>/setRoads\(/.test(l)&&!/function setRoads/.test(l)).join('\n')+'\n'+L.filter(l=>/TEN_H\s*=/.test(l)).slice(0,1).join('\n')+'\n'+(()=>{const t=seg(618,643);return t.slice(0,t.indexOf('const NOBS=noiseObstacles();')+28)})()+`
const old=${seg(618,643).split('\n').find(l=>l.startsWith('const NTAB=')).replace('const NTAB=','').replace(/;$/,'')};return{NOISE,F,NOBS,TRAFFIC,STOREY,old}`;
module.exports=new Function(body)();
if(require.main===module){const {NOISE,F,NOBS,TRAFFIC,STOREY,old}=module.exports,out={},r=v=>Math.round(v*10)/10;let mx=0;
 for(const id in F.stacks){const s=F.stacks[id],q=s.balc,R=[(q[0][0]+q[2][0])/2,(q[0][1]+q[2][1])/2];out[id]=[];for(let f=1;f<=14;f++){const sl=(f-1)*STOREY,k=NOISE.at(R,sl+1.5,[q[0],q[1]],s.sideWall?[q[0],q[3]]:null,sl,NOBS,TRAFFIC.peak,{self:id});out[id].push([r(k.Leq),r(k.Ldirect),r(k.by.st62.Leq)]);mx=Math.max(mx,Math.abs(out[id][f-1][0]-old[id][f-1][0]))}}
 console.log(useNew?'new':'old','max change from the stored table',mx,'#11-15',out['15'][10],'was',old['15'][10],'over 67:',Object.values(out).flatMap(a=>a.slice(1)).filter(a=>a[0]>=67).length,'was',Object.values(old).flatMap(a=>a.slice(1)).filter(a=>a[0]>=67).length);if(useNew)fs.writeFileSync('ntab2.json',JSON.stringify(out))}
