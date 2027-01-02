from los import *
import heapq
IG=(-121.606,37.358);cs=8.0;n=360 # 2.88km window
i0,j0=ij(*IG);half=n*cs/2
oi=i0-half*0.55/30; oj=j0-half*1.0/30  # window origin; more room south
ii,jj=np.meshgrid(oi+np.arange(n)*cs/30,oj+np.arange(n)*cs/30,indexing='ij')
z=nd.map_coordinates(g,[ii,jj],order=1,mode='nearest');z=nd.gaussian_filter(z,3)
SHIFT=36.0
rng=np.random.default_rng(4)
fuel=nd.gaussian_filter(rng.standard_normal((n,n)),6);fuel=np.exp(0.55*fuel/fuel.std()*.5)
asp=np.gradient(z,cs)  # dz/di (south+), dz/dj
fuel*=np.where(asp[0]<-0.0,1.0,1.0)
def wind(t):
    # direction the wind pushes TOWARD (di,dj) and factor
    if t<SHIFT: return (0.25,0.97),1.9
    return (0.97,0.22),8.0
def ros(t,i,j,di,dj,L):
    (wi,wj),f=wind(t);c=(di*wi+dj*wj)
    e=math.sqrt(1-1/(1+f*0.5)**2)
    w=(1+f)*(1-e)/(1-e*c)
    sl=(z[i+di_(di,L),j+di_(dj,L)]-z[i,j])/(L*cs)
    sf=math.exp(max(-.7,min(1.4,2.4*sl)))
    return 4.3*w*sf*fuel[i,j]
def di_(d,L): return int(round(d*L))
nb=[(a,b) for a in range(-3,4) for b in range(-3,4) if (a or b) and math.gcd(abs(a),abs(b))==1]
T=np.full((n,n),1e9);si,sj=int((i0-oi)*30/cs),int((j0-oj)*30/cs);T[si,sj]=0;h=[(0,si,sj)];TM=125
while h:
    t,i,j=heapq.heappop(h)
    if t>T[i,j] or t>TM:continue
    for a,b in nb:
        u,v=i+a,j+b
        if not(3<u<n-4 and 3<v<n-4):continue
        L=math.hypot(a,b);rem=L*cs;tt=t
        r=ros(tt,i,j,a/L,b/L,L)
        if tt<SHIFT and tt+rem/r>SHIFT:
            rem-=r*(SHIFT-tt);tt=SHIFT;r=ros(tt,i,j,a/L,b/L,L)
        tt+=rem/r
        if tt<T[u,v]:T[u,v]=tt;heapq.heappush(h,(tt,u,v))
T=nd.gaussian_filter(np.minimum(T,TM),0.8)
acres=lambda m:(T<m).sum()*cs*cs/4046.86
if __name__=='__main__':
    for m in(3,5,8,10,15,20,24,27,30,36,40,44,48,55,60,75,90):print(m,round(acres(m),1))
    np.save('T.npy',T);pickle.dump(dict(oi=oi,oj=oj,cs=cs,n=n,si=si,sj=sj),open('win.pkl','wb'))
    p,L=pickle.load(open('sr130.pkl','rb'))
    last=-1
    for q in range(len(p)):
        a,b=ij(*p[q]);u=(a-oi)*30/cs;v=(b-oj)*30/cs
        if 0<=u<n and 0<=v<n and L[q]-last>150:
            last=L[q];print('km',round(L[q]/1000,2),'alt',int(z[int(u),int(v)]),'burn',round(float(T[int(u),int(v)]),0),(int(u),int(v)))
    sh=np.clip(150+(np.gradient(z)[1]-np.gradient(z)[0])*12,0,255);rgb=np.stack([sh]*3,-1)
    for m,c in[(60,(255,230,120)),(48,(255,170,60)),(36,(255,90,30)),(27,(150,30,10)),(10,(40,0,0))]: rgb[T<m]=rgb[T<m]*.4+np.array(c)*.6
    for q in range(len(p)):
        a,b=ij(*p[q]);u=int((a-oi)*30/cs);v=int((b-oj)*30/cs)
        if 1<=u<n-1 and 1<=v<n-1:rgb[u-1:u+1,v-1:v+1]=(0,80,255)
    roads,bld,_,_=pickle.load(open('osm.pkl','rb'))
    for a_ in bld:
        a,b=ij(*a_);u=int((a-oi)*30/cs);v=int((b-oj)*30/cs)
        if 2<=u<n-2 and 2<=v<n-2:rgb[u-2:u+3,v-2:v+3]=(0,220,90);print('bld',u,v,round(T[u,v]))
    for r in roads:
        if r[0]=='transportation' and r[1] in('track','minor','service','tertiary'):
            for a_ in r[4]:
                a,b=ij(*a_);u=int((a-oi)*30/cs);v=int((b-oj)*30/cs)
                if 0<=u<n and 0<=v<n:rgb[u,v]=(255,255,255)
    Image.fromarray(rgb.astype('uint8')).resize((n*3,n*3)).save('fire.png')
