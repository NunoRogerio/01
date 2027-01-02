"""California's fires of 2026, month by month: what burned, how long the first engine took, what it cost, and what all of it would have been had every brand of camera carried Lookout.
How the 'with' is reached: each fire is rerun with the alarm it would have had. Its chance of outgrowing each size falls as the first engine comes sooner, by as much as it does in the
148,000 fires of Portugal's register where both times were written down (minutes.py), and nothing else changes: same weather, same roads, same crews.
months.json"""
import collections,datetime,json,numpy as np,os,re,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from wide import CW,CE,CS,CN
WORLD=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','work','world');w=lambda f:os.path.join(WORLD,f);J=lambda f:json.load(open(w(f)))
AC=.40469;CALL=7.;ROLL=3.                            # a caller dials about 7 minutes after smoke is in sight: with that, cameras come first in half of the fires they see, as CAL FIRE says they do; then 3 minutes to get moving
DRIVE=lambda km:np.where(km<8,km*1.35/45*60,8*1.35/45*60+(km-8)*1.35/60*60)
NOTCA={'BUG':12817/93733,'BORDER 6':1516/2525}       # the part of these two that burned in California, not in Nevada or Mexico
def power(ac,c): return np.where(ac>=1000,c[2],np.where(ac>=100,c[1],c[0]))
def load():
    S=np.array([(a[2],a[3]) for a in J('st_us.json')['s'] if 32.3<a[2]<42.3 and -124.6<a[3]<-114]);F=[]
    nm=lambda s:re.sub(r'[^A-Z0-9 ]','',s.upper()).replace(' FIRE','').strip()
    for f in J('ca_fires.json'):
        if f['y']==2026: F.append(dict(n=nm(f['IncidentName'] or ''),t=f['FireDiscoveryDateTime']/1000,x=f['x'],la=f['la'],ac=f['FinalAcres'] or f['IncidentSize'] or 0.))
    by=collections.defaultdict(list)
    for f in F: by[int(f['t']//86400)].append(f)
    add=0
    for g in J('cf2026.json')['features']:             # CAL FIRE's own list: the bigger of the two sizes, and the fires only it has
        p=g['properties'];a=p['AcresBurned'] or 0;t=datetime.datetime.fromisoformat(p['Started'].replace('Z','+00:00')).timestamp();k=int(t//86400);b=None;n=nm(p['Name'])
        for d in(0,-1,1,-2,2,-3,3):
            for f in by[k+d]:
                km=np.hypot((f['x']-p['Longitude'])*89,(f['la']-p['Latitude'])*111)
                if km<40 and f['n'].split()[-1:]==n.split()[-1:] or km<3 and abs(d)<=1: b=f;break
            if b: break
        if b: b['ac']=max(b['ac'],a);b['cf']=1
        else: add+=1;F.append(dict(n=n,t=t,x=p['Longitude'],la=p['Latitude'],ac=a,cf=1))
    for f in F: f['ac']*=NOTCA.get(f['n'],1)
    return F,S,add
def times(F,S):
    T=dict(np.load(w('cT.npz')));P=np.load(w('reach1.npy'));la=np.array([f['la'] for f in F]);x=np.array([f['x'] for f in F]);H,W=T['T0'].shape;j=np.clip(((CN-la)/(CN-CS)*H).astype(int),0,H-1);i=np.clip(((x-CW)/(CE-CW)*W).astype(int),0,W-1)
    a0=np.minimum(T['T0'][j,i],P[j,i]+CALL);al=np.minimum(T['T1'][j,i],a0);K=np.zeros((len(F),8))
    for q in range(0,len(F),2000): K[q:q+2000]=np.sort(np.hypot((x[q:q+2000,None]-S[None,:,1])*np.cos(np.radians(la[q:q+2000,None]))*111.32,(la[q:q+2000,None]-S[None,:,0])*110.95),1)[:,:8]
    return a0,al,K
if __name__=='__main__':
    F,S,add=load();a0,al,K=times(F,S);t0=a0+ROLL+DRIVE(K[:,0]);t1=al+ROLL+DRIVE(K[:,0]);ac=np.array([f['ac'] for f in F]);mo=np.array([(datetime.datetime.fromtimestamp(f['t'],datetime.UTC)-datetime.timedelta(hours=8)).month for f in F]);M=J('minutes.json')
    cost=J('costs.json');C={(re.sub(r'[^A-Z0-9 ]','',a['IncidentName'].upper()).strip(),int(a['FireDiscoveryDateTime']//864e5)):a['EstimatedCostToDate'] or a['EstimatedFinalCost'] for a in cost['y26']};L=np.array([(a['IncidentSize'],a['EstimatedCostToDate']) for a in cost['all'] if a['IncidentSize']>=10 and a['EstimatedCostToDate']>1e4]);b=np.polyfit(np.log(L[:,0]),np.log(L[:,1]),1)
    usd=np.array([C.get((f['n'],int(f['t']//86400))) or (float(np.exp(b[1])*f['ac']**b[0]) if f['ac']>=10 else 0.) for f in F]);known=sum(1 for f in F if (f['n'],int(f['t']//86400)) in C)
    B=[0,0,0,2,11,17,38,70,19,11,6,3];DEAD={8:1,9:2};HOUSE=.55*415e3        # buildings: CAL FIRE's own running count read on six dates of the year (8, 25, 41, 68, 157, 177), and the 48 of the Gann fire on its day
    import alert                                       # and with crews already halfway on the days and in the places where the state's own table gives any level (alert.py)
    L,_,_,_,_,la,lo=alert.level();d=np.array([(datetime.datetime.fromtimestamp(f['t'],datetime.UTC)-datetime.timedelta(hours=8)).timetuple().tm_yday-1 for f in F]);risk=L[np.minimum(d,L.shape[0]-1),[int(np.argmin(abs(la-f['la']))) for f in F],[int(np.argmin(abs(lo-f['x']))) for f in F]]>=1;t2=al+ROLL+DRIVE(K[:,0])*np.where(risk,.5,1)
    def worlds(c,t): return np.where(ac>=10,np.minimum(1,(t/t0)**power(ac,c)),1.)
    out=dict(add=add,known=known,n=len(F),base=[round(float(v),3) for v in b]);res={}
    for k,c,t in [(k,c,t1) for k,c in M['powers'].items()]+[('near_'+k if k!='mid' else 'near',c,t2) for k,c in M['powers'].items()]:
        r=worlds(c,t);A=[float(ac[mo==m].sum()*AC/100) for m in range(1,13)];A1=[float((ac*r)[mo==m].sum()*AC/100) for m in range(1,13)];U=[float(usd[mo==m].sum()) for m in range(1,13)];U1=[float((usd*r)[mo==m].sum()) for m in range(1,13)];big=ac>=10
        R=[float((ac*r)[(mo==m)&big].sum()/max(1e-9,ac[(mo==m)&big].sum())) if ((mo==m)&big).any() else 1. for m in range(1,13)];i=[n for n,f in enumerate(F) if f['n']=='GANN'][0];H1=[B[m]*R[m] for m in range(12)];q=(mo==8)&big;q[i]=False;H1[7]=48*r[i]+22*float(r[q].mean())
        res[k]=dict(esc=[float(r[(mo==m)&big].sum()) for m in range(1,13)],km=A1,usd=[a+h*HOUSE for a,h in zip(U1,H1)],b=H1);print(k,c,'area',round(sum(A)),'->',round(sum(A1)),'km2 cost',round((sum(U)+sum(B)*HOUSE)/1e6),'->',round(sum(res[k]['usd'])/1e6),'buildings',sum(B),'->',round(sum(H1)),'gann',round(float(r[i]),2),'over 10 ac',int(big.sum()),'->',round(float(r[big].sum())))
    out.update(esc=[int(((mo==m)&(ac>=10)).sum()) for m in range(1,13)],km=A,usd=[a+h*HOUSE for a,h in zip(U,B)],b=B,dead=[DEAD.get(m,0) for m in range(1,13)],fires=[int((mo==m).sum()) for m in range(1,13)],t0=[float(np.median(t0[mo==m])) for m in range(1,13)],t1=[float(np.median(t1[mo==m])) for m in range(1,13)],t2=[float(np.median(t2[mo==m])) for m in range(1,13)],T=[float(np.median(t0)),float(np.median(t1)),float(np.median(t2))],risk=float(risk.mean()*100),small=[float((ac<10).mean()*100)]+[100-float(worlds(M['powers']['mid'],t)[ac>=10].sum()/len(ac)*100) for t in(t1,t2)],w=res)
    dr=DRIVE(K[:,0]);mid=np.abs(t0-np.median(t0))<1.5;out['phase']=dict(n=int(mid.sum()),alert=[round(float(a[mid].mean()),1) for a in(a0,al)],roll=ROLL,drive=round(float(dr[mid].mean()),1))      # where the minutes of a typical fire go, before anybody knows and after
    big=ac>=1000;five=lambda a:a+ROLL+DRIVE(K[:,4]);out['hour']=dict(first20=[float((t<=20).mean()*100) for t in(t0,t1,t2)],big20=[int((t[big]<=20).sum()) for t in(t0,t1,t2)],big=int(big.sum()),five60=[float((five(a)<=60).mean()*100) for a in(a0,al)],first60=[float((t<=60).mean()*100) for t in(t0,t1)],five30=[float((five(a)<=30).mean()*100) for a in(a0,al)])
    json.dump(out,open(w('months.json'),'w'));
    # the page's own file: the months, the minutes, the warning, and for each fire on the map the day it began and how big it got
    import base64;N=[(f['x'],f['la'],f) for f in J('ca_fires.json') if f['y']==2026];N=[q for q in N if CW<q[0]<CE and CS<q[1]<CN];day=np.array([(datetime.datetime.fromtimestamp(q[2]['FireDiscoveryDateTime']/1000,datetime.UTC)-datetime.timedelta(hours=8)).timetuple().tm_yday-1 for q in N]);z=np.array([ac[i] for i,q in enumerate(x for x in F[:len([1 for f in J('ca_fires.json') if f['y']==2026])] if CW<x['x']<CE and CS<x['la']<CN)])
    e=lambda v:base64.b64encode(np.asarray(v).astype('u1').tobytes()).decode();r3=lambda o:{k:r3(v) for k,v in o.items()} if isinstance(o,dict) else [r3(v) for v in o] if isinstance(o,(list,tuple)) else round(o,3) if isinstance(o,float) and abs(o)<1000 else round(o) if isinstance(o,float) else o
    Y=dict(m=r3({k:v for k,v in out.items() if k not in('w','add','known','base')}|dict(w=res)),k=r3({k:v for k,v in M.items() if k!='powers'}),a=J('alert.json'),day=e(np.minimum(255,day*255/365)),size=e(np.clip(np.log10(np.maximum(z,.01)*.40469)*40+80,0,255)),n=len(N))
    t='// Made by tools/months.py: California in 2026 month by month, what a minute is worth in real fires, and the day before one of them.\nObject.assign(D,'+json.dumps(dict(yr=Y),separators=(',',':'))+');\n';open(os.path.join(WORLD,'..','..','year.js'),'w').write(t);print('year.js',len(t)//1024,'KB')
    print(json.dumps({k:v for k,v in out.items() if k!='w'})[:1500])
