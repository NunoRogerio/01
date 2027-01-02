"""Highway 130 across the hills, as one line: Mount Hamilton Road and San Antonio Valley Road."""
from geo import *
import pickle,heapq
from scipy.spatial import cKDTree
from net import tiles,ll,dist
k=lambda p:(round(p[0],5),round(p[1],5))
def main():
    z=14;segs=[];bld=[]
    for (x,y),t in tiles((W,E,S,N),z):
        for f in t.get('transportation',{'features':[]})['features']:
            g=f['geometry'];c=g['coordinates']
            if f['properties'].get('class')=='secondary' and g['type'] in('LineString','MultiLineString'):
                for q in ([c] if g['type']=='LineString' else c): segs.append([ll(x,y,z,p,t['transportation']['extent']) for p in q])
        for f in t.get('building',{'features':[]})['features']:
            g=f['geometry'];c=g['coordinates']
            for q in ([c] if g['type']=='Polygon' else c if g['type']=='MultiPolygon' else []):
                r=q[0];bld.append(ll(x,y,z,(sum(a[0] for a in r)/len(r),sum(a[1] for a in r)/len(r)),t['building']['extent']))
    G={}
    for s in segs:
        for a,b in zip(s,s[1:]): a,b=k(a),k(b);d=dist(a,b);G.setdefault(a,{})[b]=d;G.setdefault(b,{})[a]=d
    V=list(G);M=np.array(V)*[LON,LAT];T=cKDTree(M)
    for a,b in T.query_pairs(45): d=float(np.hypot(*(M[a]-M[b])))*1.3;G[V[a]].setdefault(V[b],d);G[V[b]].setdefault(V[a],d)
    near=lambda lo,la:V[T.query([lo*LON,la*LAT])[1]]
    a,b=near(-121.7395,37.3606),near(-121.5555,37.36);D={a:0};P={};h=[(0,a)]
    while h:
        d,u=heapq.heappop(h)
        if u==b:break
        if d>D[u]:continue
        for v,w_ in G[u].items():
            if d+w_<D.get(v,1e18):D[v]=d+w_;P[v]=u;heapq.heappush(h,(d+w_,v))
    r=[b]
    while r[-1]!=a:r.append(P[r[-1]])
    p=r[::-1];L=np.cumsum([0]+[dist(a,b) for a,b in zip(p,p[1:])])
    u={}
    for q in bld: u[(round(q[0],4),round(q[1],4))]=(round(q[0],5),round(q[1],5))   # one building can sit on two tiles
    pickle.dump((p,L),open(w('road.pkl'),'wb'));pickle.dump(sorted(u.values()),open(w('bld.pkl'),'wb'));print(len(p),'points',round(L[-1]/1000,1),'km',len(u),'buildings')
if __name__=='__main__': main()
