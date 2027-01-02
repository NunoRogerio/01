"""Every rural fire of mainland Portugal, from the country's own open register (ICNF): when the alert came, when the first crew started to fight it, how much burned,
and the weather at that hour. It is the one public list that holds all of that for every fire, so it is where the weight of a minute can be measured and not assumed.
pt/<year>.npz: one row per fire. No names, no addresses."""
import concurrent.futures as cf,datetime,html,numpy as np,os,re,sys,time,urllib.parse,urllib.request
WORLD=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','work','world')
N=['AREATOTAL','AREAPOV','AREAMATO','AREAAGRIC','TEMPERATURA','HUMIDADERELATIVA','VENTOINTENSIDADE','FWI','ISI','FFMC','DECLIVEMEDIO','LAT','LON','FALSOALARME','QUEIMADA','REACENDIMENTOS']
def when(d,h):
    try: return datetime.datetime.strptime(d+' '+h[:5],'%d/%m/%Y %H:%M').timestamp()
    except Exception: return float('nan')
def num(x):
    try: return float(x.replace(',','.'))
    except Exception: return float('nan')
def get(y):
    p=os.path.join(WORLD,'pt',f'{y}.npz')
    if os.path.exists(p): return 0
    for k in range(4):
        try: s=urllib.request.urlopen('https://fogos.icnf.pt/localizador/webserviceocorrencias.asp?'+urllib.parse.urlencode(dict(ANO=y)),timeout=300).read().decode('utf-8','replace')
        except Exception as e: time.sleep(4);continue
        R=s.split('<CODIGO ')[1:]
        if R or k>1: break
    rows=[];src=[]
    for r in R:
        g=dict(re.findall(r'<([A-Z0-9_]+)>([^<]*)</',r));a=when(g.get('DATAALERTA',''),g.get('HORAALERTA',''));rows.append([a,when(g.get('DATA1INTERVENCAO',''),g.get('HORA1INTERVENCAO','')),when(g.get('DATAEXTINCAO',''),g.get('HORAEXTINCAO',''))]+[num(g.get(n,'')) for n in N]);src.append((g.get('FONTEALERTA','')+'|'+g.get('TIPO','')+'|'+g.get('TIPOCAUSA',''))[:60])
    np.savez_compressed(p,r=np.array(rows,float).reshape(-1,3+len(N)),s=np.array(src));return len(rows)
if __name__=='__main__':
    os.makedirs(os.path.join(WORLD,'pt'),exist_ok=True);J=list(range(2026,2013,-1));n=0
    with cf.ThreadPoolExecutor(2) as ex:
        for y,k in zip(J,ex.map(get,J)): n+=k;print(y,k,n,flush=True)
    print('all',n)
