"""Packs the pictures of objects.py into ../things.js: cut to their edges, with the place of the lens in each."""
import base64,io,json,os
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__));O=os.path.join(HERE,'..','work','obj');P=json.load(open(os.path.join(O,'objects.json')));d={};W=dict(car=1000,moto=720,phone=760,hiker=640,drone=820,plane=900,sat=1000,jet=1000)
for k,(x,y) in P.items():
    a=Image.open(os.path.join(O,k+'.png')).convert('RGBA');b=a.getchannel('A').point(lambda v:255 if v>(40 if k in('car','moto') else 6) else 0).getbbox();m=6;b=(max(0,b[0]-m),max(0,b[1]-m),min(a.width,b[2]+m),min(a.height,b[3]+m) if k not in('phone','hiker') else a.height);c=a.crop(b);z=min(1,W[k]/c.width);c=c.resize((round(c.width*z),round(c.height*z)),Image.LANCZOS);f=io.BytesIO();c.save(f,'WEBP',quality=86,method=6,alpha_quality=90)
    d[k]=dict(src='data:image/webp;base64,'+base64.b64encode(f.getvalue()).decode(),h=round(c.height/c.width,4),lens=[round((x*a.width-b[0])/(b[2]-b[0]),4),round((y*a.height-b[1])/(b[3]-b[1]),4)]);print(k,c.size,len(f.getvalue())//1024,'KB',d[k]['lens'])
t='// Made by tools/objects.py and tools/things.py: what carries the cameras, modelled for this story. No brand on any of them.\nObject.assign(D,'+json.dumps(dict(things=d),separators=(',',':'))+');\n';open(os.path.join(HERE,'..','things.js'),'w').write(t);print('things.js',len(t)//1024,'KB')
