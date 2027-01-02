"""The planet: where fires really burned in 2026 (NASA VIIRS, one day in six), and whether anybody lives close enough to see them."""
from wide import *
import mapbox_vector_tile as mvt,gzip,datetime as dt,urllib.error,sys
import numba as nb
G='https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/VIIRS_%s_Thermal_Anomalies_375m_All/default/%s/500m/0/0/%d.mvt'      # NOAA-20 on the days Suomi NPP has none
def day(d):
    """every detection of one day: longitude, latitude, power, night"""
    p=w(f'world/v_{d}.npy')
    if not os.path.exists(p):
        o=[]
        for s_,x in(('SNPP',0),('SNPP',1),('NOAA20',0),('NOAA20',1)):
            if s_=='NOAA20' and o and not(x and nasa): continue
            try: r=urllib.request.urlopen(urllib.request.Request(G%(s_,d,x),headers={'User-Agent':'lookout-build'}),timeout=120).read();nasa=s_=='NOAA20'
            except urllib.error.HTTPError as e:
                if e.code==404: continue
                raise
            r=gzip.decompress(r) if r[:2]==b'\x1f\x8b' else r
            for l in mvt.decode(r).values():
                for f in l['features']:
                    q=f['properties']
                    if q.get('CONFIDENCE') in('low','l'): continue
                    o.append((q['LONGITUDE'],q['LATITUDE'],q.get('FRP',0),q.get('DAYNIGHT')=='N'))
        np.save(p,np.array(o,np.float32).reshape(-1,4))
    return np.load(p)
@nb.njit
def groups(x,y,order,cell,r):
    """detections of one day less than r km apart are one fire"""
    n=len(x);lab=np.full(n,-1);q=np.empty(n,np.int64);k=0
    for s in range(n):
        if lab[s]>=0: continue
        lab[s]=k;q[0]=s;a,b=0,1
        while a<b:
            i=q[a];a+=1;c=math.cos(y[i]*math.pi/180)*111.32
            j=i-1
            while j>=0 and y[i]-y[j]<r/111.:
                if lab[j]<0 and ((x[i]-x[j])*c)**2+((y[i]-y[j])*111.)**2<r*r: lab[j]=k;q[b]=j;b+=1
                j-=1
            j=i+1
            while j<n and y[j]-y[i]<r/111.:
                if lab[j]<0 and ((x[i]-x[j])*c)**2+((y[i]-y[j])*111.)**2<r*r: lab[j]=k;q[b]=j;b+=1
                j+=1
        k+=1
    return lab,k
@nb.njit(parallel=True)
def nearest(lon,lat,P,x0,y0,s,least,far):
    """km to the closest square kilometre where at least `least` people live (in quarter people)"""
    n=len(lon);o=np.full(n,far,np.float32);H,Wd=P.shape
    for k in nb.prange(n):
        c=max(.05,math.cos(lat[k]*math.pi/180))*111.32*s;r=110.57*s;i=int((lon[k]-x0)/s);j=int((y0-lat[k])/s);rj=int(far/r)+1;ri=int(far/c)+1;b=far
        for v in range(max(0,j-rj),min(H,j+rj+1)):
            dy=(v-j)*r
            if abs(dy)>=b: continue
            for u in range(i-ri,i+ri+1):
                if P[v,u%Wd]>=least:
                    d=math.sqrt(dy*dy+((u-i)*c)**2)
                    if d<b: b=d
        o[k]=b
    return o
@nb.njit(parallel=True)
def around(lon,lat,P,x0,y0,s,R):
    """how many people live within R km of each fire (the grid keeps quarter people)"""
    n=len(lon);o=np.zeros(n,np.float32);H,Wd=P.shape
    for k in nb.prange(n):
        q=max(.05,math.cos(lat[k]*math.pi/180))*111.32;i=int((lon[k]-x0)/s);j=int((y0-lat[k])/s);rj=int(R/(110.57*s))+1;ri=int(R/(q*s))+1;t=0.
        for v in range(max(0,j-rj),min(H,j+rj+1)):
            dy=(y0-(v+.5)*s-lat[k])*110.57
            for u in range(i-ri,i+ri+1):
                dx=(x0+(u+.5)*s-lon[k])*q
                if dx*dx+dy*dy<=R*R: t+=P[v,u%Wd]
        o[k]=t/4
    return o
if __name__=='__main__':
    D=[dt.date(2026,1,1)+dt.timedelta(days=6*k) for k in range(61)];A=[]
    with ThreadPoolExecutor(4) as ex:
        for d,a in zip(D,ex.map(day,[str(d) for d in D])): A.append((d,a));print(d,len(a),end=' | ',flush=True)
    A=[a for a in A if len(a[1])>2000];print('\ndays with data',len(A))
    # gas flares, volcanoes and furnaces burn in the same square on day after day
    import collections;cnt=collections.Counter()
    for _,a in A: cnt.update(set(zip((a[:,0]/.02).astype(int).tolist(),(a[:,1]/.02).astype(int).tolist())))
    still={k for k,v in cnt.items() if v>=max(5,len(A)*.12)};print('places that never stop',len(still));F=[]
    for d,a in A:
        ok=np.array([(i,j) not in still for i,j in zip((a[:,0]/.02).astype(int).tolist(),(a[:,1]/.02).astype(int).tolist())]);a=a[ok];a=a[np.argsort(a[:,1])];l,k=groups(a[:,0].astype(float),a[:,1].astype(float),None,0.,2.)
        n=np.bincount(l,minlength=k);pw=np.bincount(l,a[:,2],minlength=k);o=np.argsort(-a[:,2],kind='stable');first=np.full(k,-1)
        first[l[o[::-1]]]=o[::-1];F.append(np.c_[a[first,0],a[first,1],n,pw,np.full(k,(d-dt.date(2026,1,1)).days)])
    F=np.concatenate(F);P,x0,y0,s=world_people();P=np.asarray(P);km=nearest(F[:,0].astype(float),F[:,1].astype(float),P,x0,y0,s,40,60.);np.save(w('world/fires.npy'),np.c_[F,km]);print('fires',len(F));n5=around(F[:,0],F[:,1],P,x0,y0,s,5.);np.save(w('world/people5.npy'),n5);print('people within 5 km of a fire, middle one',int(np.median(n5)))
    for r in(1,2,5,9,20): print('within',r,'km of people:',round(float((km<=r).mean()*100),1),'% of fires,',round(float(F[km<=r,3].sum()/F[:,3].sum()*100),1),'% of the power')
