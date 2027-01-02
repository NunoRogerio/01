"""The day before: California's own table for wind, heat and dry air (Cal OES, Pre-Incident Mobilization guideline, 2025) laid over the weather of one real day of 2026 (gridMET).
Each of the three counts 1, 2 or 3; the mean gives the level, as in the guideline: 1.6 moderate, 1.9 severe, 2.2 extreme. alert.json"""
import base64,datetime,io,json,numpy as np,os
from PIL import Image
WORLD=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','work','world');w=lambda f:os.path.join(WORLD,f)
WIND,HEAT,DRY=(24,42,58),(24,30,35.5),(-29.99,-19.99,-9.99);GUST=1.6            # km/h, C, % of humidity. gridMET gives the day's mean wind; a sustained afternoon wind is taken as 1.6 times that
def level(y=2026):
    m={v:np.load(w(f'met_{v}_{y}.npz')) for v in('rmin','vs','tmmx')};n=min(a['a'].shape[0] for a in m.values());g={}
    for v,a in m.items(): x=a['a'][:n].astype(np.float32);x[x>=32767]=np.nan;g[v]=x*float(a['s'])+float(a['o'])
    wind,heat,dry=g['vs']*3.6*GUST,g['tmmx']-273.15,g['rmin'];f=lambda x,c:sum((x>=k).astype(np.int8) for k in c);p=f(wind,WIND)+f(heat,HEAT)+f(-dry,DRY);return np.select([p>=7,p>=6,p>=5],[3,2,1],0).astype(np.uint8),np.isfinite(heat[0]),wind,heat,dry,m['rmin']['la'],m['rmin']['lo']
if __name__=='__main__':
    L,land,wind,heat,dry,la,lo=level();d=(datetime.date(2026,8,3)-datetime.date(2026,1,1)).days;a=np.where(land,L[d],0);b=io.BytesIO();Image.fromarray((a*80).astype('u1')).save(b,'WEBP',lossless=True,quality=100,method=6);at=lambda x,y,t:[int(L[t,np.argmin(abs(la-y)),np.argmin(abs(lo-x))]),round(float(wind[t,np.argmin(abs(la-y)),np.argmin(abs(lo-x))])),round(float(heat[t,np.argmin(abs(la-y)),np.argmin(abs(lo-x))])),round(float(dry[t,np.argmin(abs(la-y)),np.argmin(abs(lo-x))]))]
    F=[f for f in json.load(open(w('ca_fires.json'))) if f['y']==2026 and (datetime.datetime.fromtimestamp(f['FireDiscoveryDateTime']/1000,datetime.UTC)-datetime.timedelta(hours=8)).date()==datetime.date(2026,8,3)];g=[f for f in F if f['IncidentName'].strip().upper()=='GANN'][0];s=a[land]
    dx=(lo[-1]-lo[0])/(len(lo)-1)/2;o=dict(png=base64.b64encode(b.getvalue()).decode(),b=[float(lo[0]-dx),float(lo[-1]+dx),float(la[-1]-dx),float(la[0]+dx)],share=[round(float((s==k).mean()*100),1) for k in range(4)],gann=[g['x'],g['la']],was=[at(g['x'],g['la'],d-1),at(g['x'],g['la'],d)],fires=len(F),year=[round(float((L[:,land]==k).mean()*100),1) for k in range(4)])
    json.dump(o,open(w('alert.json'),'w'));print({k:v for k,v in o.items() if k!='png'},'png',len(o['png']))
