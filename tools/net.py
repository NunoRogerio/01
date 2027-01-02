"""Roads out to San José, and how long each real station takes to reach the fire by road."""
from geo import *
import mapbox_vector_tile as mvt,pickle,heapq
from concurrent.futures import ThreadPoolExecutor
from scipy.spatial import cKDTree
OMT="https://tiles.openfreemap.org/planet/20261227_080001_pt/{z}/{x}/{y}.pbf"
# km/h for an engine, by road class. Highway 130 is a mountain road: 40.
V=dict(motorway=95,trunk=75,primary=55,secondary=50,tertiary=45,minor=35,motorway_link=60,service=20,track=15)
def tiles(b,z):
    J=[(x,y) for x in range(int(tx(b[0],z)),int(tx(b[1],z))+1) for y in range(int(ty(b[3],z)),int(ty(b[2],z))+1)]
    def one(a):
        x,y=a;raw=get(OMT.format(z=z,x=x,y=y),f'o{z}_{x}_{y}.pbf');raw=gzip.decompress(raw) if raw[:2]==b'\x1f\x8b' else raw
        return a,mvt.decode(raw,default_options={'y_coord_down':True})
    with ThreadPoolExecutor(6) as ex: yield from ex.map(one,J)
def ll(x,y,z,p,e): X=(x+p[0]/e)/2**z;Y=(y+p[1]/e)/2**z;return (X*360-180,math.degrees(math.atan(math.sinh(math.pi*(1-2*Y)))))
def dist(a,b): return math.hypot((a[0]-b[0])*LON,(a[1]-b[1])*LAT)
if __name__=='__main__':
    import json
    z=12;S_=[]
    for (x,y),t in tiles((FW,FE,FS,FN),z):
        l=t.get('transportation')
        if not l:continue
        for f in l['features']:
            g=f['geometry'];c=g['coordinates'];k=f['properties'].get('class');k2=k if k in V else None
            if not k2 or g['type'] not in('LineString','MultiLineString'):continue
            if f['properties'].get('access')=='no':continue
            for q in ([c] if g['type']=='LineString' else c): S_.append((k,[ll(x,y,z,p,l['extent']) for p in q],f['properties'].get('network')))
    import collections;print(len(S_),collections.Counter(s[0] for s in S_))
    G={};R=lambda p:(round(p[0],5),round(p[1],5))
    def sp(k,a): 
        # Mount Hamilton Road and San Antonio Valley Road: slow bends
        return 40 if k in('secondary','tertiary') and a[0]>-121.795 and a[1]>37.27 and a[1]<37.50 else V[k]
    def add(a,b,v): G.setdefault(a,{});o=G[a].get(b,1e9);G[a][b]=min(o,v)
    for k,s,_ in S_:
        for a,b in zip(s,s[1:]):
            a,b=R(a),R(b);t=dist(a,b)/1000/sp(k,a)*60;add(a,b,t);add(b,a,t)
    K=list(G);M=np.array(K)*[LON,LAT];T=cKDTree(M)
    for a,b in T.query_pairs(40): d=float(np.hypot(*(M[a]-M[b])))/1000/35*60;add(K[a],K[b],d);add(K[b],K[a],d)
    near=lambda p:(lambda r:(K[r[1]],r[0]))(T.query([p[0]*LON,p[1]*LAT]))
    at=(-121.6056,37.3526)   # where the car stops, above the fire (see wit.py)
    s0,d0=near(at);print('arrival snaps',d0)
    D={s0:0};P={};h=[(0,s0)]
    while h:
        d,u=heapq.heappop(h)
        if d>D[u]:continue
        for v,w_ in G[u].items():
            if d+w_<D.get(v,1e18):D[v]=d+w_;P[v]=u;heapq.heappush(h,(d+w_,v))
    st=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'stations.json')))['stations'];out=[]
    for s in st:
        n,dd=near((s[1],s[0]))
        if n not in D or dd>600:continue
        r=[n]
        while r[-1]!=s0:r.append(P[r[-1]])
        km=sum(dist(a,b) for a,b in zip(r,r[1:]))/1000
        out.append((D[n],km,dd,s[2],'',s[1],s[0],r))
    out.sort(key=lambda a:a[0])
    for o in out[:8]:print(round(o[0],1),'min',round(o[1],1),'km',o[3])
    pickle.dump(out,open(w('stations.pkl'),'wb'))
