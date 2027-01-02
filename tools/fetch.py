"""Public data that comes as whole files: borders, people, traffic, real fires, and what the weather satellite marked."""
from geo import *
import json,pickle,time,urllib.parse,subprocess,sys
from concurrent.futures import ThreadPoolExecutor
D=os.path.join(WORK,'world');os.makedirs(D,exist_ok=True);p_=lambda f:os.path.join(D,f)
def save(u,f):
    if not os.path.exists(p_(f)): print('fetching',f);urllib.request.urlretrieve(u,p_(f))
def ask(base,**k): return json.loads(urllib.request.urlopen(urllib.request.Request(base+urllib.parse.urlencode(dict(f='json',outSR=4326,**k)),headers={'User-Agent':'lookout-build'}),timeout=120).read())
NE='https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/'
save(NE+'ne_10m_admin_1_states_provinces.geojson','ne_states.geojson');save(NE+'ne_50m_admin_0_countries.geojson','ne_countries.geojson')
save('https://data.worldpop.org/GIS/Population/Global_2015_2030/R2025A/2026/0_Mosaicked/v1/1km_ua/constrained/global_pop_2026_CN_1km_R2025A_UA_v1.tif','pop.tif')
save('https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&LAYERS=BlueMarble_ShadedRelief&STYLES=&FORMAT=image/jpeg&SRS=EPSG:4326&BBOX=-180,-90,180,90&WIDTH=4096&HEIGHT=2048','bm.jpg')
if not os.path.exists(p_('ca_fires.json')):       # every wildfire reported in California (NIFC, WFIGS incident locations)
    B='https://services3.arcgis.com/T4QMspbfLg3qTGWY/arcgis/rest/services/WFIGS_Incident_Locations/FeatureServer/0/query?';out=[]
    for y in(2025,2026):
        n=0
        while 1:
            r=ask(B,where=f"POOState='US-CA' AND IncidentTypeCategory='WF' AND FireDiscoveryDateTime>=DATE '{y}-01-01' AND FireDiscoveryDateTime<DATE '{y+1}-01-01'",outFields='IncidentName,FireDiscoveryDateTime,IncidentSize,DiscoveryAcres,POOCounty',returnGeometry='true',resultOffset=n,resultRecordCount=2000,orderByFields='OBJECTID');f=r.get('features',[]);n+=len(f);out+=[dict(y=y,x=a['geometry']['x'],la=a['geometry']['y'],**a['attributes']) for a in f if a.get('geometry')]
            if not f or not r.get('exceededTransferLimit'): break
    json.dump(out,open(p_('ca_fires.json'),'w'));print('fires',len(out))
if not os.path.exists(p_('hpms.pkl')):            # vehicles a day on every counted road (FHWA, HPMS 2025)
    B='https://geo.dot.gov/server/rest/services/Hosted/HPMS_FULL_CA_2025/FeatureServer/0/query?'
    def one(o):
        for k in range(5):
            try: return [(f['attributes']['aadt'],f['attributes']['f_system'],q) for f in ask(B,where='aadt>0',outFields='aadt,f_system',returnGeometry='true',geometryPrecision=4,maxAllowableOffset=.0015,resultOffset=o,resultRecordCount=2000,orderByFields='objectid')['features'] for q in f.get('geometry',{}).get('paths',[])]
            except Exception: time.sleep(2+k*3)
        raise SystemExit('traffic: page %d lost'%o)
    n=ask(B,where='aadt>0',returnCountOnly='true')['count']
    with ThreadPoolExecutor(8) as ex: pickle.dump([x for r in ex.map(one,range(0,n,2000)) for x in r],open(p_('hpms.pkl'),'wb'))
if not os.path.exists(p_('goes.json')): subprocess.run([sys.executable,os.path.join(os.path.dirname(os.path.abspath(__file__)),'goes.py')],cwd=D,check=True)
