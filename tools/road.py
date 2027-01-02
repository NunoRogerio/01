from los import *
roads,bld,water,places=pickle.load(open('osm.pkl','rb'))
segs=[a[4] for a in roads if a[0]=='transportation' and a[1]=='secondary']
# graph on rounded points
import heapq
k=lambda p:(round(p[0],5),round(p[1],5))
G={}
def dist(a,b): return math.hypot((a[0]-b[0])*111320*math.cos(math.radians(37.35)),(a[1]-b[1])*110990)
pts=[]
for s in segs:
    for a,b in zip(s,s[1:]):
        a,b=k(a),k(b);d=dist(a,b);G.setdefault(a,{})[b]=d;G.setdefault(b,{})[a]=d
V=list(G)
# stitch tile gaps
arr=np.array(V);mx=arr*[111320*math.cos(math.radians(37.35)),110990]
from scipy.spatial import cKDTree
T=cKDTree(mx)
for a,b in T.query_pairs(45): 
    d=float(np.hypot(*(mx[a]-mx[b])));G[V[a]].setdefault(V[b],d*1.3);G[V[b]].setdefault(V[a],d*1.3)
def near(lon,lat): return V[T.query([lon*111320*math.cos(math.radians(37.35)),lat*110990])[1]]
def path(a,b):
    D={a:0};P={};h=[(0,a)]
    while h:
        d,u=heapq.heappop(h)
        if u==b:break
        if d>D[u]:continue
        for v,w in G[u].items():
            if d+w<D.get(v,1e18):D[v]=d+w;P[v]=u;heapq.heappush(h,(d+w,v))
    r=[b]
    while r[-1]!=a:r.append(P[r[-1]])
    return r[::-1]
if __name__=='__main__':
    p=path(near(-121.7395,37.3606),near(-121.5555,37.36))
    L=np.cumsum([0]+[dist(a,b) for a,b in zip(p,p[1:])])
    print(len(p),L[-1])
    pickle.dump((p,L),open('sr130.pkl','wb'))
    st=near(-121.66915,37.32257);ks=min(range(len(p)),key=lambda q:dist(p[q],(-121.66915,37.32257)));print('station at km',L[ks]/1000,dist(p[ks],(-121.66915,37.32257)))
    nl=np.load('need_lick.npy')
    for q in range(len(p)):
        i,j=ij(*p[q])
        if j>395 and q%12==0: print(q,int(i),int(j),round(L[q]/1000,1),'alt',int(g[int(i),int(j)]),'need',int(nl[min(int(i),499),min(int(j),501)]))
    print('bld near');b=np.load('bld.npy')
    for i,j in np.argwhere(b>0):
        if j>380: print(i,j,int(g[i,j]),int(nl[i,j]),int(b[i,j]))
