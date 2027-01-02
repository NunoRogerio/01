"""The 73 km around the fire: who would see smoke and how soon, today and with Lookout. And one driver's week on real roads: the land those cameras watched, and the real fires of 2026 that began on it."""
from reach import *
from net import tiles,ll,dist,V
import heapq,collections
from scipy.spatial import cKDTree
m_=.35;B=(FW-m_,FE+m_,FS-m_,FN+m_);C_=143.
HOME=(-121.822,37.3675)         # where Mount Hamilton Road begins, in San José
def ground():
    p=w('world/region.npz')
    if not os.path.exists(p):
        z=relief(B,C_,11);(tr,bu),_=cover(B,C_,3,[[10],[50]]);np.savez_compressed(p,z=z,tr=tr.astype(np.float32),bu=bu.astype(np.float32),aadt=traffic(B,C_),pop=people(B,C_))
    return np.load(p)
def window(sh): return int((FW-B[0])/(B[1]-B[0])*sh[1])-1,int((FE-B[0])/(B[1]-B[0])*sh[1])+2,int((B[3]-FN)/(B[3]-B[2])*sh[0])-1,int((B[3]-FS)/(B[3]-B[2])*sh[0])+2
def onfar(T,order=1):
    """the same field on the far grid of the app"""
    g=np.load(w('far.npy'));lon,lat=np.linspace(FW,FE,g.shape[1]),np.linspace(FN,FS,g.shape[0]);return nd.map_coordinates(T,np.meshgrid((B[3]-lat)/(B[3]-B[2])*T.shape[0]-.5,(lon-B[0])/(B[1]-B[0])*T.shape[1]-.5,indexing='ij'),order=order,mode='nearest')
def graph():
    G={};R=lambda p:(round(p[0],5),round(p[1],5))
    for (x,y),t in tiles((FW,FE,FS,FN),12):
        l=t.get('transportation')
        for f in (l['features'] if l else []):
            g=f['geometry'];c=g['coordinates'];k=f['properties'].get('class')
            if k not in V or g['type'] not in('LineString','MultiLineString') or f['properties'].get('access')=='no': continue
            for q in ([c] if g['type']=='LineString' else c):
                q=[R(ll(x,y,12,p,l['extent'])) for p in q]
                for a,b in zip(q,q[1:]):
                    v=40 if k in('secondary','tertiary') and a[0]>-121.795 and 37.27<a[1]<37.50 else V[k];d=dist(a,b)/1000/v*60
                    for i,j in((a,b),(b,a)): G.setdefault(i,{});G[i][j]=min(G[i].get(j,1e9),d)
    K=list(G);M=np.array(K)*[LON,LAT];T=cKDTree(M)
    for a,b in T.query_pairs(40): d=float(np.hypot(*(M[a]-M[b])))/1000/35*60;G[K[a]].setdefault(K[b],d);G[K[b]].setdefault(K[a],d)
    s=K[T.query([HOME[0]*LON,HOME[1]*LAT])[1]];on={s};h=[s]
    while h:
        for v in G[h.pop()]:
            if v not in on: on.add(v);h.append(v)
    K=[k for k in K if k in on];return G,K,cKDTree(np.array(K)*[LON,LAT])
def route(g,a,b):
    G,K,T=g;s,e=(K[T.query([p[0]*LON,p[1]*LAT])[1]] for p in(a,b));D={s:0};P={};h=[(0,s)]
    while h:
        d,u=heapq.heappop(h)
        if u==e: break
        if d>D[u]: continue
        for v,t in G[u].items():
            if d+t<D.get(v,1e18): D[v]=d+t;P[v]=u;heapq.heappush(h,(d+t,v))
    r=[e]
    while r[-1]!=s: r.append(P[r[-1]])
    return r[::-1],D[e]
def every(r,step):
    o=[r[0]];q=0
    for a,b in zip(r,r[1:]):
        d=dist(a,b);n=q
        while n+step<=q+d: n+=step;t=(n-q)/d;o.append((a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t))
        q=q+d-n if n>q else q+d
        q=-(step-(q%step)) if False else q%step
    return o
@nb.njit(parallel=True,fastmath=True)
def watched(O,Z,W_,dxs,dy,win,mins):
    out=np.zeros(Z.shape,np.uint8);lim=mins*RISE
    for j in nb.prange(win[2],win[3]):
        for i in range(win[0],win[1]):
            for c in range(len(W_)):
                d=math.sqrt(((i-W_[c,0])*dxs[j])**2+((j-W_[c,1])*dy)**2)
                if d*.01+10>lim: continue
                h,D=need(O,Z[j,i],W_[c,0],W_[c,1],W_[c,2],i,j,dxs[j],dy,60.)
                if h+D*.01+10<=lim: out[j,i]=1;break
    return out
if __name__=='__main__':
    q=ground();z=q['z'];z=np.where(z<-50,-9999,z).astype(np.float32);win=window(z.shape);p=w('world/rT.npz')
    if not os.path.exists(p): T0,T1,T2,T3,C=run(B,z,q['tr'],q['aadt'],q['pop'],1,3,win=win,R=10000.);np.savez_compressed(p,T0=T0,T1=T1,T3=T3)
    T=np.load(p);T0,T1=T['T0'],T['T1'];a=(slice(win[2],win[3]),slice(win[0],win[1]))
    for m in(3,5,10,15): print(m,'min',round(float((T0[a]<=m).mean()*100)),round(float((T1[a]<=m).mean()*100)),'% of the land')
    g=graph();home=HOME
    R={'morgan':(-121.6545,37.1305),'fremont':(-121.9300,37.5300),'grant':(-121.7150,37.3400),'east':(-121.4300,37.3900)}
    r={k:route(g,home,v) for k,v in R.items()}
    for k,(x,t) in r.items(): print(k,round(t),'min',round(sum(dist(a,b) for a,b in zip(x,x[1:]))/1000,1),'km')
    walk=[(-121.7150,37.3400),(-121.7085,37.3475),(-121.6990,37.3560),(-121.6900,37.3600),(-121.7020,37.3655)]       # Joseph D. Grant County Park, on foot
    ride=[];hop=[home,(-121.7815,37.4192),(-121.8369,37.4428),home]        # up Sierra Road, along the ridge on Felter Road and down again, by bicycle on Wednesday
    for a_,b_ in zip(hop,hop[1:]): ride+=route(g,a_,b_)[0]
    rkm=sum(dist(a_,b_) for a_,b_ in zip(ride,ride[1:]))/1000;print('ride',round(rkm,1),'km')
    days=[('sun',['grant'],walk),('mon',['morgan'],[]),('tue',['morgan'],[]),('wed',['fremont'],[]),('thu',['morgan'],[]),('fri',['fremont'],[]),('sat',['east'],[])]
    ny,nx=z.shape;lat=centres(B,z.shape)[1];dxs=(B[1]-B[0])/nx*111320*np.cos(np.radians(lat));dy=(B[3]-B[2])/ny*LAT;O=(z+1+12*q['tr']).astype(np.float32);cell=C_*C_/1e6
    ix=lambda o,up: (lambda i,j:(i,j,z[int(j+.5),int(i+.5)]+up))((o[0]-B[0])/(B[1]-B[0])*nx-.5,(B[3]-o[1])/(B[3]-B[2])*ny-.5)
    SETS=[[(o,1.5) for n in rs for o in every(r[n][0],250)] for _,rs,_ in days]+[[(o,1.7) for o in walk],[(o,1.7) for o in every(ride,250)]];cache={};M=[]       # the car day by day, then the phone on Sunday and the helmet on Wednesday
    for s_ in SETS:
        key=(len(s_),s_[0],s_[-1])
        if key not in cache: cache[key]=watched(O,z,np.array([ix(o,up) for o,up in s_]),dxs,dy,win,5.)>0
        M.append(cache[key])
    M=np.array(M);free_=T0>5;num=lambda m:[round(float(m.sum()*cell)),round(float((m&free_).sum()*cell))];out=[]
    WHO=dict(c=range(7),p=[7],h=[8]);DAY=[0,1,2,3,4,5,6,0,3];use_={k:[m for u in k for m in WHO[u]] for k in('c','p','h','cp','ch','ph','cph')}
    at2=lambda m,f:m[min(ny-1,int((B[3]-f[1])/(B[3]-B[2])*ny)),min(nx-1,int((f[0]-B[0])/(B[1]-B[0])*nx))]
    F=[f for f in fires() if FW<f[0]<FE and FS<f[1]<FN];you={}
    for u,ks in use_.items():
        d_=[num(np.any([M[k] for k in ks if DAY[k]==q],axis=0)) if any(DAY[k]==q for k in ks) else [0,0] for q in range(7)];al=np.any([M[k] for k in ks],axis=0);you[u]=dict(days=d_,week=num(al),hit=[i for i,f in enumerate(F) if at2(al,f)]);print(u,you[u]['week'],len(you[u]['hit']),d_)
    bits=sum(M[k].astype(np.uint16)<<k for k in range(9));mins=[round(sum(r[n][1]*2 for n in rs)) for _,rs,_ in days];km=[round(sum(sum(dist(a,b) for a,b in zip(r[n][0],r[n][0][1:]))*2 for n in rs)/1000) for _,rs,_ in days];print('minutes driving',sum(mins),'km',sum(km))
    rg=np.random.default_rng(5);lon,lat_=centres(B,z.shape);ea=[]
    for nm,wt,cnt in(('c',np.where(q['aadt']>300,q['aadt'],0)**.5,130),('p',q['pop']**.6,110)):
        w_=np.zeros_like(wt);w_[a]=wt[a];i=rg.choice(w_.size,cnt,replace=False,p=(w_/w_.sum()).ravel());ea+=[[round(float(lon[k%nx]),4),round(float(lat_[k//nx]),4),nm] for k in i]
    hit=[F[i] for i in you['cph']['hit']]
    mo=lambda L:[collections.Counter(dt_(f[2]['FireDiscoveryDateTime']).month for f in L)[k] for k in range(1,13)]
    import datetime;dt_=lambda ms:datetime.datetime(1970,1,1)+datetime.timedelta(milliseconds=ms)-datetime.timedelta(hours=7)
    print('real fires of 2026 in the region',len(F),'on the week\'s land',len(hit),mo(hit));big=sorted(hit,key=lambda f:-(f[2]['IncidentSize'] or 0))[:8]
    for f in big: print(f[2]['IncidentName'],dt_(f[2]['FireDiscoveryDateTime']),f[2]['IncidentSize'],round(f[0],3),round(f[1],3))
    np.savez_compressed(w('world/you.npz'),bits=bits);json.dump(dict(cov5=[round(float((t[a]<=5).mean()*100)) for t in(T0,T1)],you=you,mins=mins,km=km,ride=round(rkm),fires=[len(F),len(hit)],month=mo(F),mine=mo(hit),pts=[[round(f[0],4),round(f[1],4),int(at2(bits,f))] for f in F],eyes=ea),open(w('world/you.json'),'w'))
