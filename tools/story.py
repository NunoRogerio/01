"""Every number the story says out loud. Nothing here is typed into the app by hand."""
from los import *
import fire as F,json,pickle,heapq
from skimage.measure import find_contours
IG=F.IG;T=np.load(w('T.npy'));T0=np.load(w('T0.npy'));cs=F.cs;cov=np.load(w('cov10.npy'))
p,L=pickle.load(open(w('road.pkl'),'rb'));L=np.array(L)/1000;B=pickle.load(open(w('bld.pkl'),'rb'))
dd=lambda a,b:math.hypot((a[0]-b[0])*LON,(a[1]-b[1])*LAT)
fv=lambda q,pt:float(nd.map_coordinates(q,[[x] for x in F.ij(*pt)],order=1,mode='nearest')[0])
ac=lambda q,m:float((q<m).sum()*cs*cs/4046.86)
inn=lambda a:NW<a[0]<NE and NS<a[1]<NN
# ---- who sees it, and when
def best(k0,k1,up):
    r=[]
    for q in range(len(p)):
        if k0<L[q]<k1: h,D=one(p[q],val(g,*p[q])+up,IG);r.append((h+D*.002,q))
    return p[min(r)[1]]
LICK=(-121.64277,37.34139)
EYES=[('car',best(22.85,23.1,1.5),1.5,None,2.),('moto',best(26.25,26.6,1.6),1.6,None,3.),('drone',(-121.625,37.37),90,None,2.),('phone',(-121.62998,37.34678),2,None,5.),('plane',(-121.70,37.31),0,2600,1.),('hiker',(-121.62055,37.32646),2,None,5.)]
out=[];info=np.zeros((2,2))
for k,o,up,alt,err in EYES:
    zz=alt if alt else val(g,*o)+up;h,D=one(o,zz,IG);m=first(h,D)
    v=np.array([(IG[0]-o[0])*LON,-(IG[1]-o[1])*LAT]);u=np.array([-v[1],v[0]])/np.hypot(*v);sg=D*math.tan(math.radians(err));info+=np.outer(u,u)/sg**2
    ev=np.linalg.eigvalsh(info);ax=[2/math.sqrt(x) if x>1e-9 else None for x in ev]
    brg=(math.degrees(math.atan2((IG[0]-o[0])*LON,(IG[1]-o[1])*LAT))+360)%360
    out.append(dict(k=k,lon=round(o[0],5),lat=round(o[1],5),z=round(zz),need=round(h),D=round(D),m=round(m,2),err=err,brg=round(brg),within=round(ax[0]) if ax[0] and ax[0]<5000 else None));print(out[-1])
hl,Dl=one(LICK,val(g,*LICK)+18,IG);ml=first(hl,Dl);print('the camera on Mount Hamilton needs',round(hl),'m, sees at',round(ml,1))
OFF=json.load(open(w('cams_ig.json')));o1=OFF[0];print('first official camera',o1[3],'from',o1[2],'km at',round(o1[0],1))     # every public camera within 70 km, from cams.py
# ---- the alarm, and who goes
DEC=6.;OUT=1.
kc=float(L[p.index(EYES[0][1])]);ks=float(L[np.argmin([dd(q,(-121.66915,37.32257)) for q in p])]);drive=(kc-ks)/40*60
arr=DEC+OUT+drive;lateA=o1[0]+.6;late=lateA+OUT+drive     # today: the first official camera, then the same road
print('road km',round(kc-ks,1),'drive',round(drive,1),'arrives',round(arr,1),'acres',round(ac(T,arr),1),'| official cameras',round(late,1),round(ac(T,late),1))
ST=pickle.load(open(w('stations.pkl'),'rb'));base=next(s for s in ST if 'Smith Creek' in s[3]);fix=drive-base[0]   # same road, measured finer
want=[('Cal Fire Smith Creek Fire Station 12','Smith Creek'),('Sweetwater - Station 25','Sweetwater'),('San Jose Fire Station 31','San José 31'),('San Jose Fire Station 21','San José 21'),('San Jose Fire Station 24','San José 24')]
def simp(P,tol):
    r=[P[0]]
    for a in P[1:-1]:
        if dd(a,r[-1])>tol:r.append(a)
    return r+[P[-1]]
sts=[]
for nm,k in want:
    s=next(s for s in ST if s[3]==nm);t=DEC+OUT+max(s[0]+fix*min(1,s[1]/base[1]) if 'Sweet' not in nm else s[0],0)
    sts.append(dict(k=k,lon=s[5],lat=s[6],km=round(s[1],1),m=round(t,1),r=[[round(a,5),round(b,5)] for a,b in simp(s[7],160)]));print(k,round(t,1),round(s[1],1),len(sts[-1]['r']))
sts[0]['m']=round(arr,1);sts[0]['km']=round(kc-ks,1)
ALMA=(-121.9913,37.18332);fly=dd(ALMA,IG)/1000/257.5*60;heli=DEC+5+fly;print('helicopter',round(dd(ALMA,IG)/1000,1),'km',round(fly,1),'min, there at',round(heli,1))
# ---- what the fire does
edge=lambda q,m:sum(np.hypot(*np.diff(k,axis=0).T).sum() for k in find_contours(q,m))*cs
for m in(DEC,heli,arr,36,late,60,66,90):print('m',round(m,1),'forecast',round(ac(T0,m),1),'turn',round(ac(T,m),1),'edge',round(edge(T0,m)),round(edge(T,m)))
mask=(T0<DEC+60);u,c=np.unique(cov[mask],return_counts=True);print('burns in the first hour',{int(a):round(float(b/mask.sum()*100)) for a,b in zip(u,c)})
gz=np.gradient(F.z,cs);sl=np.hypot(*gz);print('slope in first hour %',round(float(np.median(sl[mask])*100)))
# ---- the road and the houses, once the wind turns
rd=[(float(L[q]),fv(T,p[q]),p[q]) for q in range(len(p)) if inn(p[q])]
cut=min(rd,key=lambda a:a[1]);print('road first cut',cut)
west=min(a[1] for a in rd if a[0]<kc);east=min(a[1] for a in rd if a[0]>=kc);print('from the engine: west closes',round(west,1),'east closes',round(east,1))
H=[(b,fv(T,b),fv(T0,b)) for b in B if inn(b)]
road=[h for h in H if h[0][0]>-121.618 and h[0][0]<-121.60 and h[0][1]<37.3535];obs=[h for h in H if h[0][0]<-121.6275 and h[0][1]<37.35]
can=[h for h in H if h not in road and h not in obs]
print('road homes',len(road),sorted(round(h[1]) for h in road));print('observatory',len(obs),round(min(h[1] for h in obs)));print('others',[(h[0],round(h[1])) for h in can])
# ---- the walk nobody takes: least effort from the road down to the edge of the fire
Z=F.z;n,nj=Z.shape
def tob(s): return 6*math.exp(-3.5*abs(s+.05))*.6*1000/60
def walk(src,stop,back=False):
    si,sj=(int(round(x)) for x in F.ij(*src));D={(si,sj):0.};P={};h=[(0.,(si,sj))]
    while h:
        t,(i,j)=heapq.heappop(h)
        if stop(i,j):
            r=[(i,j)]
            while r[-1]!=(si,sj):r.append(P[r[-1]])
            return t,r[::-1]
        if t>D[(i,j)]:continue
        for a,b in F.nb:
            u,v=i+a,j+b
            if not(0<=u<n and 0<=v<nj):continue
            d=math.hypot(a,b)*cs;s=(Z[u,v]-Z[i,j])/d;q=t+d/tob(s)
            if q<D.get((u,v),1e9):D[(u,v)]=q;P[(u,v)]=(i,j);heapq.heappush(h,(q,(u,v)))
down,path=walk(EYES[0][1],lambda i,j:T[i,j]<arr+1)
up=sum(math.hypot(a[0]-b[0],a[1]-b[1])*cs/tob((Z[b]-Z[a])/(math.hypot(a[0]-b[0],a[1]-b[1])*cs)) for a,b in zip(path[::-1],path[::-1][1:]))
tt=arr+1;meet=None
for a,b in zip(path,path[1:]):
    d=math.hypot(a[0]-b[0],a[1]-b[1])*cs;tt+=d/tob((Z[b]-Z[a])/d)
    if T[b]<=tt and meet is None: meet=(tt,b)
ll=lambda q:[round(NW+q[1]/(nj-1)*(NE-NW),6),round(NN-q[0]/(n-1)*(NN-NS),6)]
print('walk down',round(down,1),'climb back',round(up,1),'steps',len(path),'drop m',round(Z[path[0]]-Z[path[-1]]),'meets fire at',meet and round(meet[0],1))
# where they are when the wind turns, and if they start back up then
tt=arr+1;pos=None
for q,(a,b) in enumerate(zip(path,path[1:])):
    d=math.hypot(a[0]-b[0],a[1]-b[1])*cs;tt+=d/tob((Z[b]-Z[a])/d)
    if tt>=F.SHIFT and pos is None:pos=q+1
t2=F.SHIFT;caught=None;back=path[:pos+1][::-1]
for a,b in zip(back,back[1:]):
    d=math.hypot(a[0]-b[0],a[1]-b[1])*cs;t2+=d/tob((Z[b]-Z[a])/d)
    if T[b]<=t2 and caught is None:caught=(t2,b)
print('at the turn they are',pos,'of',len(path),'| turning back then reach the road at',round(t2,1),'caught',caught and round(caught[0],1))
SENS=(-121.570,37.392);ds=dd(SENS,IG);sens=F.SHIFT-ds/10/60;print('sensor',round(ds),'m, feels it at',round(sens,1))

# ---- how many engines: the edge an hour in, against what one crew of three closes (NWCG initial action rates)
CH=20.1168;gr=float((cov[mask]==30).mean());rate=(24*gr+15*(1-gr))*CH;e60=edge(T0,DEC+60);eng=math.ceil(e60/rate);print('grass',round(gr,2),'rate m/h',round(rate),'edge 15:08',round(e60),'engines',round(e60/rate,2),eng)
# ---- ground covered in the first minutes: the mountain camera alone, then everyone
def km(k): return p[int(np.argmin(abs(L-k)))]
many=[(km(k),1.5,None) for k in np.arange(.8,29,2)]+[(o,u,a) for _,o,u,a,_ in EYES]+[((-121.7172,37.3320),2,None),((-121.7056,37.38),2,None),((-121.645,37.397),2,None),(SENS,2,None),((-121.57,37.31),0,2600)]
json.dump([[float(o[0]),float(o[1]),float(q if q else val(g,*o)+u)] for o,u,q in many],open(w('eyes.json'),'w'))
if not os.path.exists(w('need_all.npy')) or '--all' in os.sys.argv:
    m_=None
    for o,u,a in many: h,D=need(*o,up=u,alt=a,K=380);h=h+D*.01+10;m_=h if m_ is None else np.minimum(m_,h)
    np.save(w('need_all.npy'),m_)
h,D=need(*LICK,up=18);lick=h+D*.01+10
import reach,region as rg
q=rg.ground();z_=np.where(q['z']<-50,-9999,q['z']).astype(np.float32);ny,nx=z_.shape;la_=rg.centres(rg.B,z_.shape)[1];C_=np.array([(i,j,max(s[3] or 0,z_[int(j+.5),int(i+.5)]+10)) for s in reach.sites() if not s[0].startswith('Mt. Hamilton') for i,j in [((s[1]-rg.B[0])/(rg.B[1]-rg.B[0])*nx-.5,(rg.B[3]-s[2])/(rg.B[3]-rg.B[2])*ny-.5)] if 1<i<nx-2 and 1<j<ny-2])
T_=reach.today((z_+1+12*q['tr']).astype(np.float32),z_,C_,1,(rg.B[1]-rg.B[0])/nx*111320*np.cos(np.radians(la_)),(rg.B[3]-rg.B[2])/ny*LAT,60.);lo_,la2=np.meshgrid(np.linspace(W,E,g.shape[1]),np.linspace(N,S,g.shape[0]));rest=nd.map_coordinates(T_,[(rg.B[3]-la2)/(rg.B[3]-rg.B[2])*ny-.5,(lo_-rg.B[0])/(rg.B[1]-rg.B[0])*nx-.5],order=1,mode='nearest')*RISE
lick=np.minimum(lick,rest);allm=np.minimum(np.load(w('need_all.npy')),lick);np.save(w('need_lick.npy'),lick)      # every official camera, not only the one on the mountain
cv=[[round(float((a<RISE*m).mean()*100),1) for m in range(31)] for a in(lick,allm)];print('within 3 min',cv[0][3],cv[1][3],'of',len(many)+1,'eyes')
# ---- where the front is, seen from where it began: smoke and flames follow it
TH=48;MM=np.arange(0,126,3);front=np.zeros((len(MM),TH),int);i0,j0=F.ij(*IG);rr=np.arange(0,420)
for a in range(TH):
    th=a/TH*2*math.pi;q=nd.map_coordinates(T,[i0-np.cos(th)*rr,j0+np.sin(th)*rr],order=1,mode='constant',cval=999)
    for k,m in enumerate(MM): ok=np.where(q<m)[0];front[k,a]=int((ok.max() if len(ok) else 0)*cs)
# where to hang the hour on each outline: its furthest point in one direction (east, north)
def tip(q,m,e,nn): k=max(find_contours(q,m),key=len);a=k[int(np.argmax(k[:,1]*e-k[:,0]*nn))];return ll(a)
tips=dict(alarm=[tip(T0,arr,-.3,1),tip(T0,DEC+60,1,-.3)],wind=[tip(T0,60,0,1),tip(T0,120,1,-.2)],turn=[tip(T,60,1,-.5),tip(T,120,-1,-.45)],cmp=[tip(T,arr,.2,1),tip(T,late,-.6,-.8)])
ints=lambda a:[round(float(x),1) for x in a]
json.dump(dict(tips=tips,ig=IG,eyes=out,first=dict(n=o1[3],m=round(o1[0],1),D=o1[2],lon=o1[6],lat=o1[7],need=o1[1],a=round(lateA,1)),lick=dict(lon=LICK[0],lat=LICK[1],z=round(val(g,*LICK)+18),need=round(hl),D=round(Dl),m=round(ml,1)),
 dec=DEC,arr=round(arr,1),late=round(late,1),shift=F.SHIFT,km=round(kc-ks,1),heli=round(heli,1),alma=ALMA,st=sts,
 ac=ints(ac(T,m) for m in range(0,126)),ac0=ints(ac(T0,m) for m in range(0,126)),edge=ints(edge(T0,m) for m in range(0,126)),rate=round(rate),engines=eng,grass=round(gr*100),slope=round(float(np.median(sl[mask])*100)),
 west=round(west,1),east=round(east,1),homes=[[b[0],b[1],round(a,1)] for b,a,_ in road],obs=[[b[0],b[1],round(a,1)] for b,a,_ in obs],
 bld=[[a,b] for a,b in B],walk=dict(path=[ll(q) for q in path],down=round(down),up=round(up),meet=round(meet[0],1),at=ll(meet[1])),sens=[*SENS],sensD=round(ds),sensM=round(sens,1),cov=cv,front=front.tolist(),
 road=[[round(a,5),round(b,5)] for a,b in simp(p,9)],eng=[[round(a,5),round(b,5)] for a,b in simp(p[int(np.argmin(abs(L-ks))):int(np.argmin(abs(L-kc)))+1],9)]),open(w('story.json'),'w'),default=float)
print(os.path.getsize(w('story.json')))
