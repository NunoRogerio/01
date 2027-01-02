"""The cameras that already watch California: ALERTCalifornia's public list, one entry per site. And which of them would see this fire first, on the real ground."""
from geo import *
import json,collections,time,scipy.ndimage as nd
from concurrent.futures import ThreadPoolExecutor
IG=(-121.606,37.358);HERE=os.path.dirname(os.path.abspath(__file__));RE=6371000*1.15      # a little refraction bends sight around the Earth
class Ground:
    """heights from the terrain tiles at one zoom, fetched as they are needed"""
    def __init__(s,z): s.z=z;s.t={}
    def tile(s,a):
        if a not in s.t:
            x,y=a;d=np.asarray(Image.open(io.BytesIO(get(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{s.z}/{x}/{y}.png',f't{s.z}_{x}_{y}.png'))).convert('RGB')).astype(np.float32);s.t[a]=d[...,0]*256+d[...,1]+d[...,2]/256-32768
        return s.t[a]
    def __call__(s,lon,lat):
        lon,lat=np.asarray(lon,float),np.asarray(lat,float);X=(lon+180)/360*2**s.z;r=np.radians(lat);Y=(1-np.log(np.tan(r)+1/np.cos(r))/math.pi)/2*2**s.z
        u,v=X*256-.5,Y*256-.5;i,j=np.floor(u).astype(int),np.floor(v).astype(int);a,b=u-i,v-j
        with ThreadPoolExecutor(12) as ex: list(ex.map(s.tile,sorted({(int(p)>>8,int(q)>>8) for di in(0,1) for dj in(0,1) for p,q in zip((i+di).ravel(),(j+dj).ravel())})))
        def g(p,q):
            o=np.empty(p.shape,np.float32);k=(p>>8)*100000+(q>>8)
            for c in np.unique(k): m=k==c;o[m]=s.t[(int(c)//100000,int(c)%100000)][q[m]&255,p[m]&255]
            return o
        return (g(i,j)*(1-a)+g(i+1,j)*a)*(1-b)+(g(i,j+1)*(1-a)+g(i+1,j+1)*a)*b
def sites():
    p=os.path.join(HERE,'cameras.json')
    if not os.path.exists(p):
        d=json.loads(get('https://cameras.alertcalifornia.org/public-camera-data/all_cameras-v3.json','cams.json'));S=collections.OrderedDict()
        for f in d['features']:
            q=f['properties'];lo,la,*al=f['geometry']['coordinates']
            if q.get('state')=='CA': S.setdefault((round(lo,3),round(la,3)),[]).append((q['name'],round(lo,5),round(la,5),al[0] if al else None,q.get('last_frame_ts')))
        o=[[v[0][0],v[0][1],v[0][2],v[0][3],len(v)] for v in S.values()];json.dump(dict(source='ALERTCalifornia, UC San Diego, public camera list',date=time.strftime('%Y-%m-%d'),sites=o),open(p,'w'),separators=(',',':'),ensure_ascii=False)
    return json.load(open(p))['sites']
def sight(a,z0,b,g,n=6001,mast=0):
    """metres smoke must rise at b before a camera at a can see it"""
    D=math.hypot((a[0]-b[0])*LON,(a[1]-b[1])*LAT);t=np.linspace(0,1,n)[1:-1];zi=g(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t);d=D*t;ok=d>90;zb=float(g([b[0]],[b[1]])[0])
    return max(0,z0+(((zi+1+d*(D-d)/(2*RE))[ok]-z0)/d[ok]).max()*D-zb),D
if __name__=='__main__':
    S=sites();print(len(S),'sites',sum(s[4] for s in S),'cameras');g=Ground(13);r=[]
    for s in S:
        D=math.hypot((s[1]-IG[0])*LON,(s[2]-IG[1])*LAT)
        if D>70000:continue
        z0=max(s[3] or 0,float(g([s[1]],[s[2]])[0])+10);h,D=sight((s[1],s[2]),z0,IG,g);r.append(((h+D*.01+10)/20,round(h),round(D/1000,1),s[0],s[4],round(z0),s[1],s[2]))
    r.sort();json.dump(r,open(w('cams_ig.json'),'w'))
    for x in r[:10]:print(round(x[0],1),'min',x[1:])
