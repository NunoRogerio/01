"""The records behind the months and the first minutes, and where each fire of them sat.
cf2026.json: CAL FIRE's own list of 2026. ca_all.json: every Californian wildfire since 2016 in the national list (NIFC, WFIGS), with its sizes. costs.json: what the biggest ones cost.
iv.npz: how far each was from the nearest station, its slope and the people around it. wx.npz: that day's weather there (weather.py first).
st_us.json, the stations (OpenStreetMap), is data/stations-us.json of the main branch: git show main:data/stations-us.json"""
import json,os,datetime,urllib.parse,urllib.request,numpy as np
from attack import B
import wide
WORLD=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','work','world');w=lambda f:os.path.join(WORLD,f)
def rows(where,fields,at=True):
    out=[];o=0
    while True:
        q=dict(where=where,outFields=fields,outSR=4326,resultOffset=o,resultRecordCount=2000,orderByFields='OBJECTID',f='json',returnGeometry=str(at).lower())
        r=json.load(urllib.request.urlopen(B+urllib.parse.urlencode(q),timeout=90))['features'];out+=[dict(a['attributes'],**({'x':(a.get('geometry')or{}).get('x'),'la':(a.get('geometry')or{}).get('y')} if at else {})) for a in r];o+=2000
        if len(r)<2000: return out
def keep(f,d): json.dump(d,open(w(f),'w'));return d
def fetch():
    CA="IncidentTypeCategory='WF' AND POOState='US-CA'";q=urllib.request.Request('https://incidents.fire.ca.gov/umbraco/api/IncidentApi/GeoJsonList?inactive=true&year=2026',headers={'User-Agent':'Mozilla/5.0'})
    a=keep('cf2026.json',json.load(urllib.request.urlopen(q,timeout=90)));b=keep('ca_all.json',rows(CA+" AND FireDiscoveryDateTime>=DATE '2016-01-01' AND (IncidentSize>0 OR FinalAcres>0)",'FireDiscoveryDateTime,IncidentSize,FinalAcres,DiscoveryAcres,FireCause,PredominantFuelGroup,POOProtectingAgency,InitialResponseDateTime,ContainmentDateTime,CreatedBySystem'))
    M=CA+' AND (EstimatedCostToDate>0 OR EstimatedFinalCost>0)';c=keep('costs.json',dict(y26=rows(M+" AND FireDiscoveryDateTime>=DATE '2026-01-01'",'IncidentName,FireDiscoveryDateTime,IncidentSize,FinalAcres,EstimatedCostToDate,EstimatedFinalCost,POOCounty,POOProtectingAgency',False),all=rows(CA+' AND EstimatedCostToDate>0 AND IncidentSize>0','FireDiscoveryDateTime,IncidentSize,EstimatedCostToDate',False)));print('CAL FIRE',len(a['features']),'since 2016',len(b),'with a cost',len(c['y26']),len(c['all']))
def near():
    from scipy.ndimage import uniform_filter
    S=np.array([(a[2],a[3]) for a in json.load(open(w('st_us.json')))['s'] if 32.3<a[2]<42.3 and -124.6<a[3]<-114]);R=[r for r in json.load(open(w('ca_all.json'))) if r['x'] and 32.4<r['la']<42.1 and -124.6<r['x']<-114];la=np.array([r['la'] for r in R]);lo=np.array([r['x'] for r in R]);D=np.zeros(len(R))
    for i in range(0,len(R),2000): D[i:i+2000]=np.hypot((lo[i:i+2000,None]-S[None,:,1])*np.cos(np.radians(la[i:i+2000,None]))*111.32,(la[i:i+2000,None]-S[None,:,0])*110.95).min(1)
    z=np.load(w('cz.npy'));p=np.load(w('cpop.npy'));n,m=z.shape;iy=np.clip(((wide.CN-la)/(wide.CN-wide.CS)*n).astype(int),3,n-4);ix=np.clip(((lo-wide.CW)/(wide.CE-wide.CW)*m).astype(int),3,m-4);cell=(wide.CN-wide.CS)*110.95/n*1000;gy,gx=np.gradient(z,cell);k=int(round(5000/cell))*2+1
    t=[datetime.datetime.fromtimestamp(r['FireDiscoveryDateTime']/1000-8*3600,datetime.UTC) for r in R];Z=dict(la=la,lo=lo,sz=np.array([r['FinalAcres'] or r['IncidentSize'] for r in R],float),D=D,sl=uniform_filter(np.degrees(np.arctan(np.hypot(gx,gy))),5)[iy,ix],pp=uniform_filter(p.astype(np.float64),k)[iy,ix]*k*k,mo=np.array([d.month for d in t]),hr=np.array([d.hour for d in t]),yr=np.array([d.year for d in t]),day=np.array([d.toordinal() for d in t]),cad=np.array([r['CreatedBySystem']=='cfcad' for r in R]));np.savez(w('iv.npz'),**Z);print(len(R),'fires, half within',round(float(np.median(D)),1),'km of a station');W={}
    for v in('bi','rmin','vs','tmmx'):
        o=np.full(len(R),np.nan)
        for y in range(2016,2027):
            m=np.load(w(f'met_{v}_{y}.npz'));q=Z['yr']==y;t=Z['day'][q]-datetime.date(y,1,1).toordinal();a=m['a'];j=np.clip(np.round((m['la'][0]-la[q])/(m['la'][0]-m['la'][-1])*(len(m['la'])-1)).astype(int),0,len(m['la'])-1);i=np.clip(np.round((lo[q]-m['lo'][0])/(m['lo'][-1]-m['lo'][0])*(len(m['lo'])-1)).astype(int),0,len(m['lo'])-1);ok=(t>=0)&(t<a.shape[0]);x=np.full(q.sum(),np.nan);r=a[t[ok],j[ok],i[ok]].astype(float);r[r>=32767]=np.nan;x[ok]=r*float(m['s'])+float(m['o']);o[q]=x
        W[v]=o
    W['tmmx']-=273.15;np.savez(w('wx.npz'),**W)
if __name__=='__main__': fetch();near()
