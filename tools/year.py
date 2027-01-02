"""A year of real fires on one map: every wildfire CAL FIRE logged in these 73 km in 2026, in order. How many cameras would have had its smoke in sight within ten minutes, and how soon two of them agree."""
from region import *
import datetime,re
from zoneinfo import ZoneInfo
TEN=10
@nb.njit(parallel=True,fastmath=True)
def watchers(O,Z,C,A,Q,P,so,TG,dxs,dy,cap,R,sat,M):
    """for each place: when the first official camera has the smoke, when two of everybody's do, and how many cameras see it within M minutes (counting only the busiest road in sight)"""
    n=len(TG);out=np.zeros((n,3));B_=int(cap)+1;oy,ox=A.shape
    for q_ in nb.prange(n):
        ti,tj=TG[q_,0],TG[q_,1];z=Z[tj,ti];dx=dxs[tj];first=cap;cnt=0.
        for c in range(len(C)):
            d=math.sqrt(((ti-C[c,0])*dx)**2+((tj-C[c,1])*dy)**2)
            if (d*.01+10)/RISE>=max(first,M): continue
            h,D=need(O,z,C[c,0],C[c,1],C[c,2],ti,tj,dx,dy,90.);t=(h+D*.01+10)/RISE;first=min(first,t);cnt+=t<=M
        rx,ry=int(R/(dx*so))+1,int(R/(dy*so))+1;car=np.zeros(B_+1);ph=np.zeros(B_+1);oj,oi=tj//so,ti//so
        for v in range(max(0,oj-ry),min(oy,oj+ry+1)):
            for u in range(max(0,oi-rx),min(ox,oi+rx+1)):
                a,p=A[v,u],P[v,u]
                if a<=0 and p<=0: continue
                ci,cj=(Q[v,u,0],Q[v,u,1]) if a>0 else (u*so+so//2,v*so+so//2);d=math.sqrt(((ti-ci)*dx)**2+((tj-cj)*dy)**2)
                if d>R: continue
                h,D=need(O,z,ci,cj,Z[cj,ci]+1.6,ti,tj,dx,dy,60.);b=int((h+D*.01+10)/RISE)
                if b>=B_: continue
                if a>car[b]: car[b]=a
                ph[b]+=p
        H=0.;c=0.;q=0.;two=first;done=False
        for b in range(B_):
            if car[b]>c:c=car[b]
            q+=ph[b];lam=c*CAR+q*PHOTO+(sat if b>=1 else 0.)
            if b<M: cnt+=lam
            if not done and H+lam>=2: two=min(two,b+(2-H)/lam);done=True
            H+=lam
        out[q_,0]=first;out[q_,1]=two;out[q_,2]=cnt
    return out
def name(s):
    s=re.split(r'\s{2,}|\s+/S',s.strip())[0];m=re.match(r'^(?:W |E |N |S )?(I|HWY) (\d+)',s)
    if m: return ('I-' if m[1]=='I' else 'Highway ')+m[2]
    s=re.sub(r' RD$','',s).title() if not re.search(r'\d',s) else s;return re.sub(r'\bMc([a-z])',lambda m:'Mc'+m[1].upper(),s)
if __name__=='__main__':
    q=ground();z=np.where(q['z']<-50,-9999,q['z']).astype(np.float32);O,z,C,A,Q,P,dxs,dy=setup(B,z,q['tr'],q['aadt'],q['pop'],3);ny,nx=z.shape
    F=sorted([f for f in fires() if FW<f[0]<FE and FS<f[1]<FN],key=lambda f:f[2]['FireDiscoveryDateTime'])
    # where a fire is said to begin is approximate: the middle answer of the 300 m around it
    TG=np.array([(min(nx-1,max(0,int((f[0]-B[0])/(B[1]-B[0])*nx)+a)),min(ny-1,max(0,int((B[3]-f[1])/(B[3]-B[2])*ny)+b))) for f in F for b in range(-2,3) for a in range(-2,3)])
    r=np.median(watchers(O,z,C,A,Q,P,3,TG,dxs,dy,30.,10000.,SAT,TEN).reshape(-1,25,3),1);L=[]
    for f,(t0,t2,c) in zip(F,r):
        d=datetime.datetime.fromtimestamp(f[2]['FireDiscoveryDateTime']/1000,ZoneInfo('America/Los_Angeles'));L.append([round(f[0],4),round(f[1],4),name(f[2]['IncidentName']),f[2]['IncidentSize'],d.timetuple().tm_yday-1,round(float(c)),round(float(t2),1),round(float(t0),1)])
    n=np.array([x[5] for x in L]);print(len(L),'fires, all logged by CAL FIRE:',all(f[2]['POOProtectingAgency']=='CAL FIRE' for f in F),'| cameras in ten minutes',n.sum(),'typical',np.median(n),'from',n.min(),'to',n.max(),'| alarm',np.percentile(r[:,1],[50,90,100]).round(1),'official camera',np.percentile(r[:,0],[50,90]).round(1))
    for x in sorted(L,key=lambda x:-(x[3] or 0))[:8]: print(x)
    json.dump(dict(fires=L,total=int(n.sum()),mid=int(np.median(n)),least=int(n.min()),most=int(n.max())),open(w('world/year.json'),'w'),ensure_ascii=False)
