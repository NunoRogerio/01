"""One imagined fire on the real ground. Fastest-path spread on a 10 m grid: wind, slope and what really grows there.
An illustration, never a forecast. T: the wind turns. T0: what anyone would have expected before it did."""
from geo import *
import scipy.ndimage as nd,heapq
IG=(-121.606,37.358);SHIFT=36.0;TM=200.;cs=10.
z=nd.gaussian_filter(np.load(w('near.npy')),1.6);n,nj=z.shape
ij=lambda lon,lat:((NN-lat)/(NN-NS)*(n-1),(lon-NW)/(NE-NW)*(nj-1))
c=np.load(w('cov_near.npy'));ci=(np.arange(n)/(n-1)*(c.shape[0]-1)).round().astype(int);cj=(np.arange(nj)/(nj-1)*(c.shape[1]-1)).round().astype(int);cov=c[np.ix_(ci,cj)]
FU={10:.52,20:.8,30:1.,40:.6,50:.05,60:.05,80:.01,90:.05}
fuel=np.vectorize(FU.get)(cov).astype(float)
rng=np.random.default_rng(4);ns=nd.gaussian_filter(rng.standard_normal(z.shape),5);fuel*=np.exp(.2*ns/ns.std());fuel=nd.gaussian_filter(fuel,.7)
BASE=6.4   # metres a minute in grass, on the flat, in still air
def wind(t,shift):
    if t<shift: return (0.25,0.97),1.9      # light, from the west
    a=math.radians(220);return (-math.cos(a),math.sin(a)),8.0  # a dry wind from the north-east
nb=[(a,b) for a in range(-3,4) for b in range(-3,4) if (a or b) and math.gcd(abs(a),abs(b))==1]
def run(shift):
    T=np.full((n,nj),1e9);si,sj=(int(round(q)) for q in ij(*IG));T[si,sj]=0;h=[(0.,si,sj)]
    F=fuel.tolist();Z=z.tolist();D={}
    def ros(t,a,b,L):
        k=(t<shift,a,b)
        if k not in D:
            (wi,wj),f=wind(t,shift);q=(a*wi+b*wj)/L;e=math.sqrt(1-1/(1+f*.5)**2);D[k]=(1+f)*(1-e)/(1-e*q)
        return D[k]
    while h:
        t,i,j=heapq.heappop(h)
        if t>T[i,j] or t>TM:continue
        for a,b in nb:
            u,v=i+a,j+b
            if not(2<u<n-3 and 2<v<nj-3):continue
            L=math.hypot(a,b);sf=math.exp(max(-.7,min(1.4,2.4*(Z[u][v]-Z[i][j])/(L*cs))));k=BASE*sf*(F[i][j]+F[u][v])/2;rem=L*cs;tt=t;r=ros(tt,a,b,L)*k
            if tt<shift and tt+rem/r>shift: rem-=r*(shift-tt);tt=shift;r=ros(tt,a,b,L)*k
            tt+=rem/r
            if tt<T[u,v]:T[u,v]=tt;heapq.heappush(h,(tt,u,v))
    return nd.gaussian_filter(np.minimum(T,TM),.7)
if __name__=='__main__':
    T,T0=run(SHIFT),run(1e9);np.save(w('T.npy'),T);np.save(w('T0.npy'),T0);np.save(w('cov10.npy'),cov)
    ac=lambda q,m:(q<m).sum()*cs*cs/4046.86
    for m in(6,15,27,36,48,60,90,120):print(m,'min:',round(ac(T,m),1),'acres, or',round(ac(T0,m),1),'had the wind held')
