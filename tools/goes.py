"""What the weather satellite already sees: GOES-18's own fire product, every five minutes, against real California fires on twelve summer days of 2026."""
import json,math,re,io,sys,datetime as dt,urllib.request,collections
import numpy as np,h5py
from concurrent.futures import ThreadPoolExecutor
UA={'User-Agent':'lookout-build'};B='https://noaa-goes18.s3.amazonaws.com/'
F=[f for f in json.load(open('ca_fires.json')) if f['y']==2026]
days=[dt.date(2026,7,1)+dt.timedelta(days=5*k) for k in range(12)]
def ls(pre):
    t='';o=[]
    while 1:
        x=urllib.request.urlopen(urllib.request.Request(B+'?list-type=2&prefix='+pre+(('&continuation-token='+urllib.parse.quote(t)) if t else ''),headers=UA),timeout=60).read().decode();o+=re.findall('<Key>([^<]*)</Key>',x);m=re.search('<NextContinuationToken>([^<]*)<',x);t=m.group(1) if m else ''
        if not t:return o
import urllib.parse
H=35786023.;RQ=6378137.;RP=6356752.31414;L0=math.radians(-137.0);E2=1-(RP/RQ)**2
def fwd(lon,lat):
    la,lo=math.radians(lat),math.radians(lon);pc=math.atan((RP/RQ)**2*math.tan(la));rc=RP/math.sqrt(1-E2*math.cos(pc)**2);h=H+RQ;sx=h-rc*math.cos(pc)*math.cos(lo-L0);sy=-rc*math.cos(pc)*math.sin(lo-L0);sz=rc*math.sin(pc);return math.asin(-sy/math.sqrt(sx*sx+sy*sy+sz*sz)),math.atan(sz/sx)
res=[];N=0
for d in days:
    # the day in California runs 07:00 to 07:00 UTC
    t0=dt.datetime(d.year,d.month,d.day,7);fs=[f for f in F if 0<=(dt.datetime(1970,1,1)+dt.timedelta(milliseconds=f['FireDiscoveryDateTime'])-t0).total_seconds()<86400-7200]
    K=[]
    for h in range(-1,24):
        t=t0+dt.timedelta(hours=h);K+=ls(f'ABI-L2-FDCC/{t.year}/{t.timetuple().tm_yday:03d}/{t.hour:02d}/')
    P=[(f,fwd(f['x'],f['la']),dt.datetime(1970,1,1)+dt.timedelta(milliseconds=f['FireDiscoveryDateTime'])) for f in fs];hit=collections.defaultdict(list)
    def one(k):
        try: return k,urllib.request.urlopen(urllib.request.Request(B+k,headers=UA),timeout=60).read()
        except Exception: return k,None
    ix=None
    with ThreadPoolExecutor(12) as ex:
        for k,b in ex.map(one,K):
            if not b:continue
            N+=1;s=re.search(r'_s(\d{4})(\d{3})(\d{2})(\d{2})(\d{2})',k);t=dt.datetime(int(s[1]),1,1)+dt.timedelta(days=int(s[2])-1,hours=int(s[3]),minutes=int(s[4])+2)
            q=h5py.File(io.BytesIO(b));m=q['Mask'][:]
            if ix is None:
                x=q['x'][:]*q['x'].attrs['scale_factor'][0]+q['x'].attrs['add_offset'][0];y=q['y'][:]*q['y'].attrs['scale_factor'][0]+q['y'].attrs['add_offset'][0];ix=[(int(abs(y-a[1]).argmin()),int(abs(x-a[0]).argmin())) for _,a,_ in P]
            for n,(i,j) in enumerate(ix):
                w=m[max(0,i-1):i+2,max(0,j-1):j+2];c=set(int(v) for v in np.unique(w))&{10,11,12,13,14,30,31,32,33,34}
                if c:hit[n].append((t-P[n][2]).total_seconds()/60)
    for n,(f,_,_) in enumerate(P):
        a=sorted(hit[n]);pre=[z for z in a if z<-60];first=next((z for z in a if -60<=z<=240),None);res.append(dict(n=f['IncidentName'],d=str(d),ac=f['IncidentSize'] if f['IncidentSize'] is not None else f['DiscoveryAcres'],first=first,pre=len(pre)))
    json.dump(dict(files=N,res=res),open('goes.json','w'));print(d,len(P),'fires',sum(r['first'] is not None for r in res if r['d']==str(d)),'seen',flush=True)
