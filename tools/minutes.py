"""What a minute is worth. Three lists of real fires, one question: does getting there sooner decide how big a fire gets?
1. Portugal's register (ICNF): alert and first crew, both written down, with the weather of that hour. 2. The western United States (NIFC): how big the fire was when the first crew arrived.
3. California 2016 to 2026 (NIFC, gridMET): how far the nearest fire station is, on mild days and on the worst ones.
minutes.json: the tables the page shows, and the powers months.py uses: chance of outgrowing 4, 40 and 400 ha ~ (minutes since it began) ** power."""
import glob,json,numpy as np,os
WORLD=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','work','world');w=lambda f:os.path.join(WORLD,f)
def logit(X,y,l2=1e-3):
    b=np.zeros(X.shape[1]);P=np.eye(X.shape[1])*l2;P[0,0]=0
    for _ in range(80):
        p=1/(1+np.exp(-X@b));v=p*(1-p)+1e-9;H=(X*v[:,None]).T@X+P;d=np.linalg.solve(H,X.T@(y-p)-P@b);b+=d
        if abs(d).max()<1e-8: break
    return b,np.sqrt(np.diag(np.linalg.inv(H)))
def portugal():
    A=[(int(os.path.basename(p)[:4]),np.load(p)['r']) for p in sorted(glob.glob(w('pt/*.npz')))];r=np.concatenate([a for _,a in A]);y=np.concatenate([np.full(len(a),k) for k,a in A]);T=(r[:,1]-r[:,0])/60;ar=r[:,3];fw=r[:,10];dur=(r[:,2]-r[:,0])/3600
    ok=(T>0)&(T<=180)&(ar>0)&(r[:,16]!=1)&(r[:,17]!=1)&np.isfinite(fw);B=[(0,10),(10,20),(20,30),(30,60),(60,180)];cl=dict(mild=(0,21.3),high=(21.3,38),extreme=(38,999));o=dict(n=int(ok.sum()),years=[int(y.min()),int(y.max())],median=float(np.median(T[ok])),bins=B)
    for k,(a,b) in cl.items():
        q=[ok&(fw>=a)&(fw<b)&(T>u)&(T<=v) for u,v in B];o[k]=dict(n=[int(x.sum()) for x in q],ha1=[float((ar[x]>1).mean()*100) for x in q],ha10=[float((ar[x]>10).mean()*100) for x in q],ha100=[float((ar[x]>100).mean()*100) for x in q],h6=[float((dur[x&(dur>0)&(dur<1440)]>6).mean()*100) for x in q])
    q=ok&(T<=120);hr=(r[q,0]%86400)/3600;mo=((r[q,0]/86400/30.44)%12).astype(int);f=fw[q];z=np.nan_to_num;X=[np.ones(q.sum()),np.log(T[q]+7),f/20,(f/20)**2,z(r[q,8])/50,z(r[q,9])/20,z(r[q,7])/20,z(r[q,13])/20,(r[q,14]>40)*1.,(r[q,15]>-7.9)*1.]+[((hr>=a)&(hr<b))*1. for a,b in((0,7),(7,11),(11,17),(20,24))]+[(mo==m)*1. for m in range(1,12)]+[(y[q]==k)*1. for k in sorted(set(y))[1:]];X=np.array(X).T
    o['power']={str(t):[round(float(v[1]),2) for v in logit(X,(ar[q]>t)*1.)] for t in(4,40,400)};return o
def west():
    W={'US-CA','US-OR','US-WA','US-NV','US-AZ','US-NM','US-UT','US-CO','US-ID','US-MT','US-WY'};R=[(r['InitialResponseAcres'],r['FinalAcres'] or r['IncidentSize']) for r in json.load(open(w('attack.json'))) if r['POOState'] in W and r['InitialResponseAcres'] and 0<=r['InitialResponseDateTime']-r['FireDiscoveryDateTime']<864e5 and (r['FinalAcres'] or r['IncidentSize'])]
    a=np.array(R);B=[(0,.11),(.11,1),(1,2),(2,5),(5,10)];q=[(a[:,0]>=u)&(a[:,0]<v) for u,v in B];return dict(bins=B,n=[int(x.sum()) for x in q],ac10=[float((a[x,1]>=10).mean()*100) for x in q],ac100=[float((a[x,1]>=100).mean()*100) for x in q])
def california():
    Z=dict(np.load(w('iv.npz')));bi=np.load(w('wx.npz'))['bi'];D,s=Z['D'],Z['sz'];B=[(0,2),(2,5),(5,10),(10,99)];o=dict(bins=B,total=int(len(s)))
    for k,(a,b) in dict(mild=(-1,40),middle=(40,60),extreme=(60,999)).items():
        q=[(bi>=a)&(bi<b)&(D>=u)&(D<v) for u,v in B];o[k]=dict(n=[int(x.sum()) for x in q],ac10=[float((s[x]>=10).mean()*100) for x in q],ac1000=[float((s[x]>=1000).mean()*100) for x in q],ha=[float(s[x].mean()*.40469) for x in q])
    return o
def found():                                          # how big a fire already was when somebody found it, in California. CAL FIRE's own dispatch system writes the same default for every fire, so its rows are left out
    R=[r for r in json.load(open(w('ca_all.json'))) if r['CreatedBySystem']!='cfcad' and r['DiscoveryAcres']];d=np.array([r['DiscoveryAcres'] for r in R],float);s=np.array([r['FinalAcres'] or r['IncidentSize'] for r in R],float);k=d<=s*1.01;d,s=d[k],s[k];B=[(0,.101),(.101,1),(1,5),(5,10)];q=[(d>=a)&(d<b) for a,b in B]
    return dict(bins=B,total=int(len(d)),n=[int(x.sum()) for x in q],ac10=[float((s[x]>=10).mean()*100) for x in q],acre=float((d>=1).mean()*100),lost=float((d>=10).mean()*100),small=float((s[d<1]>=10).mean()*100),big=float((s[(d>=1)&(d<10)]>=10).mean()*100))
if __name__=='__main__':
    p=portugal();o=dict(portugal=p,found=found(),west=west(),california=california(),powers=dict(mid=[p['power'][k][0] for k in('4','40','400')],low=[.54,.31,.34],high=[1.,1.28,1.48]));json.dump(o,open(w('minutes.json'),'w'));print(json.dumps(o,indent=None)[:3600])
