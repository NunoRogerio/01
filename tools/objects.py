"""The things that carry a camera, modelled here and drawn once: a car, a cyclist, a drone, somebody with a phone, a light plane, a hiker with glasses, a satellite.
No brand on any of them: pale clay, like the figures of an architect's model. The only colour is the camera. Needs Blender as a module (pip install bpy), nothing else.
objects.py [name ...] [--draft]: work/obj/<name>.png and where the camera sits in each picture (objects.json); export.py turns them into the page's own pictures."""
import bpy,json,math,os,sys
from mathutils import Vector as V
from bpy_extras.object_utils import world_to_camera_view
HERE=os.path.dirname(os.path.abspath(__file__));OUT=os.path.join(HERE,'..','work','obj');DRAFT='--draft' in sys.argv
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    global M;M={}
    def m(k,c,r,**o):
        a=bpy.data.materials.new(k);a.use_nodes=True;b=a.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=r
        for x,y in o.items(): b.inputs[x.replace('_',' ')].default_value=y
        M[k]=a
    m('clay',(.80,.77,.72),.50,Coat_Weight=.25,Coat_Roughness=.25);m('soft',(.62,.60,.57),.75);m('deep',(.25,.26,.28),.6);m('dark',(.045,.05,.06),.16,Coat_Weight=.6);m('tyre',(.05,.05,.055),.8);m('metal',(.55,.56,.58),.3,Metallic=.8)
    m('cam',(.02,.22,.62),.25,Emission_Color=(.05,.42,1.,1),Emission_Strength=1.6);m('lens',(.01,.012,.016),.05,Coat_Weight=1.)
def put(o,mat,smooth=True):
    o.data.materials.clear();o.data.materials.append(M[mat])
    if smooth and o.type=='MESH':
        for p in o.data.polygons: p.use_smooth=True
    return o
def mod(o,t,**k):
    m=o.modifiers.new(t,t)
    for a,b in k.items(): setattr(m,a,b)
    return m
def mesh(v,f,mat,sub=0,smooth=True,e=()):
    d=bpy.data.meshes.new('m');d.from_pydata([tuple(a) for a in v],list(e),list(f));d.update();o=bpy.data.objects.new('m',d);bpy.context.collection.objects.link(o);put(o,mat,smooth)
    if sub: mod(o,'SUBSURF',levels=sub,render_levels=sub)
    return o
def box(c,s,mat,r=.01,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1,location=c,rotation=rot);o=bpy.context.object;o.scale=s;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);put(o,mat)
    if r: mod(o,'BEVEL',width=r,segments=4,limit_method='NONE')
    return o
def ball(c,s,mat,rot=(0,0,0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=28,location=c,rotation=rot);o=bpy.context.object;o.scale=s if hasattr(s,'__len__') else (s,s,s);return put(o,mat)
def rod(a,b,r,mat,r2=None,n=24):
    a,b=V(a),V(b);d=b-a;bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r,radius2=r if r2 is None else r2,depth=d.length,location=(a+b)/2);o=bpy.context.object;o.rotation_mode='QUATERNION';o.rotation_quaternion=d.to_track_quat('Z','Y');return put(o,mat)
def tube(P,r,mat,cyclic=False,smooth=True):
    c=bpy.data.curves.new('c','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=5;c.use_fill_caps=True;s=c.splines.new('NURBS' if smooth else 'POLY');s.points.add(len(P)-1)
    for p,q in zip(s.points,P): p.co=(*q,1)
    s.use_cyclic_u=cyclic
    if smooth: s.order_u=3;s.use_endpoint_u=not cyclic;s.resolution_u=8
    o=bpy.data.objects.new('c',c);bpy.context.collection.objects.link(o);c.materials.append(M[mat]);return o
def ring(c,R,r,ax,mat):
    bpy.ops.mesh.primitive_torus_add(location=c,major_radius=R,minor_radius=r,major_segments=72,minor_segments=16);o=bpy.context.object;o.rotation_mode='QUATERNION';o.rotation_quaternion=V(ax).to_track_quat('Z','Y');return put(o,mat)
def body(N,E,mat,sub=2):                         # a figure: joints with a thickness, joined like limbs
    k=list(N);o=mesh([N[a][0] for a in k],[],mat,0,True,[(k.index(a),k.index(b)) for a,b in E]);mod(o,'SKIN',use_smooth_shade=True,branch_smoothing=.6)
    for a,v in zip(k,o.data.skin_vertices[0].data): r=N[a][1];v.radius=(r,r) if not hasattr(r,'__len__') else r
    o.data.skin_vertices[0].data[0].use_root=True;mod(o,'SUBSURF',levels=sub,render_levels=sub);return o
def loft(R,mat,sub=2,cap=True):                  # rings of points, one after another
    n=len(R[0]);v=[p for r in R for p in r];f=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(len(R)-1) for j in range(n)]
    if cap: f+=[tuple(range(n))[::-1],tuple((len(R)-1)*n+j for j in range(n))]
    return mesh(v,f,mat,sub)
def cut(o,cs):
    for c in cs: mod(o,'BOOLEAN',operation='DIFFERENCE',object=c,solver='EXACT');c.hide_render=True;c.hide_viewport=True
def eye(c,ax,s=1.,big=True):                     # the camera itself: a lens in a blue ring
    c=V(c);a=V(ax).normalized()
    if big: rod(c-a*.006*s,c+a*.008*s,.017*s,'cam');rod(c+a*.008*s,c+a*.0095*s,.010*s,'lens')
    else: rod(c-a*.004*s,c+a*.005*s,.010*s,'cam')
    return c

def car():
    # lower body: half sections from the keel to the middle of the bonnet, mirrored
    X=[(-2.20,.44,.66,.94,.66),(-2.12,.34,.84,1.00,.74),(-1.75,.25,.90,1.03,.80),(-1.30,.21,.92,1.03,.82),(-.60,.20,.925,1.01,.83),(.20,.20,.925,1.00,.83),(.90,.20,.92,.985,.82),(1.35,.22,.91,.945,.79),(1.80,.27,.88,.87,.72),(2.10,.33,.78,.77,.62),(2.20,.42,.58,.66,.46)];R=[]
    for x,zb,w,zt,wt in X:
        h=[(x,w*.55,zb),(x,w*.90,zb+.02),(x,w*.99,zb+.16),(x,w,(zb+zt)/2+.03),(x,w*.965,zt-.13),(x,wt,zt-.01),(x,wt*.5,zt+.012)];R.append(h+[(a,-b,c) for a,b,c in h[::-1]])
    b=loft(R,'clay');wheels=[(s*1.36-.02,t*.80,.345) for s in(-1,1) for t in(-1,1)];C=[]
    for x,y,z in wheels: C.append(rod((x,y-.24 if y<0 else y-.16,z+.01),(x,y+.16 if y<0 else y+.24,z+.01),.405,'tyre',n=64))
    cut(b,C)
    for x,y,z in wheels:
        s=1 if y>0 else -1;rod((x,y-.10*s,z),(x,y+.09*s,z),.335,'tyre',n=64);ring((x,y+.09*s,z),.30,.035,(0,1,0),'tyre');rod((x,y+.06*s,z),(x,y+.105*s,z),.235,'metal',n=48)
        for k in range(10):
            a=k*math.pi/5;rod((x+.05*math.cos(a),y+.118*s,z+.05*math.sin(a)),(x+.215*math.cos(a),y+.108*s,z+.215*math.sin(a)),.014,'clay')
        rod((x,y+.10*s,z),(x,y+.125*s,z),.05,'clay')
    # the cabin: glass from the shoulder to the roof, then the roof and the posts
    def lay(x0,x1,w,z,k=5):
        P=[(x1,0,z),(x1-.015,w*.5,z),(x1-.09,w*.90,z),(x1-.35,w,z),((x0+x1)/2,w*1.01,z),(x0+.35,w*.995,z),(x0+.035,w*.955,z),(x0,w*.60,z),(x0-.005,0,z)];return P+[(a,-b,c) for a,b,c in P[1:-1][::-1]]
    loft([lay(-2.06,1.30,.80,.90),lay(-2.02,1.24,.80,.97),lay(-1.97,1.14,.79,1.04),lay(-1.79,.80,.735,1.26),lay(-1.62,.49,.675,1.46),lay(-1.57,.41,.655,1.52),lay(-1.53,.36,.63,1.55)],'dark',1)
    loft([lay(-1.69,.47,.675,1.480),lay(-1.69,.47,.680,1.505),lay(-1.64,.42,.66,1.545),lay(-1.50,.28,.58,1.580),lay(-1.25,.0,.40,1.598),lay(-1.0,-.35,.18,1.604)],'clay')
    for s in(-1,1):
        tube([(1.16,.715*s,.97),(.76,.672*s,1.25),(.38,.610*s,1.51)],.036,'clay');tube([(-.52,.805*s,.97),(-.50,.737*s,1.26),(-.47,.672*s,1.50)],.030,'clay');tube([(-1.89,.668*s,.97),(-1.73,.632*s,1.25),(-1.58,.580*s,1.50)],.066,'clay')
        tube([(1.18,.77*s,.985),(.2,.826*s,1.005),(-.9,.828*s,1.02),(-1.9,.74*s,1.02)],.016,'clay')
        for p in([(.98,.917*s,.30),(.98,.925*s,.60),(.92,.895*s,.97)],[(-.50,.928*s,.28),(-.50,.934*s,.62),(-.52,.90*s,.98)],[(-1.02,.926*s,.62),(-1.22,.915*s,.80),(-1.30,.888*s,.99)]): tube(p,.0045,'deep')
        for x in(.36,-.98): box((x-.35,.918*s,.875),(.17,.018,.022),'soft',.008)
        # mirror, with the camera that looks sideways
        box((.86,.99*s,1.06),(.10,.20,.125),'clay',.045,(0,0,.18*s));box((.92,.90*s,1.005),(.06,.14,.035),'clay',.014)
        box((2.085,.60*s,.70),(.13,.26,.055),'dark',.022,(0,.12,-.55*s));box((-2.135,.64*s,.90),(.07,.26,.07),'deep',.022,(0,0,.45*s))
    box((2.17,0,.44),(.06,.92,.10),'deep',.02);box((-2.17,0,.42),(.06,.80,.07),'deep',.02);box((-2.195,0,.74),(.03,.40,.10),'soft',.01)
    e=eye((.85,1.095,1.055),(.05,1,-.05),2.0);eye((-.50,.845,1.03),(0,1,.1),1.6,False);eye((-2.20,0,.86),(-1,0,0),2.0,False);eye((-2.13,.50,.60),(-1,.35,0),1.6,False)
    eye((.28,0,1.555),(1,0,.4),1.6,False);eye((.85,-1.095,1.055),(0,-1,0),2.,False);eye((2.215,0,.60),(1,0,0),1.6,False)
    return dict(e=e,cam=(-5.9,5.6,1.90),at=(-.10,.0,.70),lens=54,ground=True,sun=(.35,.55,.95),ratio=.62)

def rider(x=0.):
    r=.335;A,F,B=(-.42,0,r),(.58,0,r),(-.005,0,.275);S,HT,HB=(-.17,0,.80),(.43,0,.845),(.475,0,.70)
    for c in(A,F):
        ring(c,r-.012,.0135,(0,1,0),'tyre');ring(c,r-.036,.010,(0,1,0),'soft');rod((c[0],-.045,c[2]),(c[0],.045,c[2]),.017,'metal')
        for k in range(20): a=k*math.pi/10;rod((c[0]+.014*math.cos(a+.3),.022*(-1)**k,c[2]+.014*math.sin(a+.3)),(c[0]+(r-.036)*math.cos(a),0,c[2]+(r-.036)*math.sin(a)),.0013,'metal',n=6)
    for a,b,q in((B,S,.0155),(S,HT,.0145),(B,HB,.019),(HT,HB,.019)): rod(a,b,q,'clay')
    for s in(-1,1): rod((B[0],.03*s,B[2]),(A[0],.05*s,A[2]),.009,'clay');rod((S[0],.02*s,S[2]-.02),(A[0],.05*s,A[2]),.0075,'clay');tube([(HB[0],.0,HB[2]),(HB[0]+.02,.045*s,HB[2]-.02),(F[0]-.045,.05*s,.50),(F[0],.05*s,F[2])],.010,'clay')
    rod(S,(-.205,0,.935),.0135,'metal');mesh([(-.36,.07,.955),(-.36,-.07,.955),(-.20,-.052,.965),(-.03,-.018,.955),(-.03,.018,.955),(-.20,.052,.965)],[(0,1,2,3,4,5)],'deep',0);mod(bpy.context.collection.objects[-1],'SOLIDIFY',thickness=.03);mod(bpy.context.collection.objects[-1],'BEVEL',width=.012,segments=3)
    rod(HT,(.475,0,.905),.014,'metal');rod((.475,0,.905),(.56,0,.92),.014,'metal');tube([(.58,-.215,.92),(.56,-.12,.92),(.56,.12,.92),(.58,.215,.92)],.0125,'deep')
    for s in(-1,1): tube([(.57,.212*s,.92),(.64,.216*s,.925),(.69,.216*s,.89),(.67,.216*s,.81),(.58,.216*s,.785)],.0125,'deep');box((.685,.216*s,.945),(.035,.026,.075),'deep',.012,(0,.35,0))
    rod((B[0],-.05,B[2]),(B[0],-.062,B[2]),.092,'metal',n=48);a=.55;P=[(B[0]+.17*math.cos(a+k*math.pi),(-.085,.085)[k],B[2]+.17*math.sin(a+k*math.pi)) for k in(0,1)]
    for k,p in enumerate(P): rod((B[0],p[1]*.8,B[2]),(p[0],p[1]*.8,p[2]),.011,'metal');box((p[0],p[1]*1.35,p[2]),(.085,.075,.018),'deep',.006)
    # the rider, leaning on the bars
    f0,f1=P;N=dict(h=((-.20,0,1.02),(.125,.135)),w=((-.07,0,1.19),(.108,.128)),c=((.10,0,1.335),(.112,.155)),n=((.235,0,1.425),.062),n2=((.285,0,1.475),.052))
    E=[('h','w'),('w','c'),('c','n'),('n','n2')]
    for s,f in((-1,f0),(1,f1)):
        k='LR'[s>0];up=f[2]>B[2];kn=(.25,.105*s,.93) if up else (.155,.105*s,.66)
        N.update({k+'t':((-.16,.095*s,1.00),.092),k+'k':(kn,.060),k+'c':(((kn[0]+f[0]-.09)/2-.015,.11*s,(kn[2]+f[2]+.10)/2+.03),.055),k+'a':((f[0]-.085,.115*s,f[2]+.095),.034),k+'s':((.165,.165*s,1.385),.066),k+'e':((.375,.235*s,1.155),.040),k+'w':((.585,.212*s,1.000),.028)})
        E+=[('h',k+'t'),(k+'t',k+'k'),(k+'k',k+'c'),(k+'c',k+'a'),('c',k+'s'),(k+'s',k+'e'),(k+'e',k+'w')]
        box((f[0]-.005,.117*s,f[2]+.045),(.265,.085,.075),'soft',.034,(0,-.10,0));ball((.64,.214*s,.965),(.048,.034,.040),'soft')
    body(N,E,'clay');ball((.345,0,1.560),(.098,.078,.112),'clay',(0,.25,0));ball((.385,0,1.505),(.062,.056,.062),'clay')
    # helmet, glasses, and the camera that sees all around on top of it
    o=ball((.335,0,1.605),(.142,.108,.100),'clay',(0,.16,0))
    for s in(-.050,0,.050): tube([(.225,s,1.668),(.31,s*1.05,1.706-abs(s)*.25),(.40,s*1.0,1.693-abs(s)*.25),(.455,s*.9,1.648)],.0085,'deep')
    tube([(.30,-.098,1.56),(.345,-.07,1.455),(.36,0,1.435),(.345,.07,1.455),(.30,.098,1.56)],.005,'deep');tube([(.33,-.083,1.565),(.425,-.055,1.560),(.447,0,1.558),(.425,.055,1.560),(.33,.083,1.565)],.016,'dark')
    rod((.33,0,1.69),(.33,0,1.745),.010,'deep');box((.33,0,1.812),(.026,.050,.130),'deep',.011);c=V((.33,0,1.838))
    for s in(-1,1): eye(c+V((.014*s,0,0)),(s,0,0),1.25);
    return dict(e=c,cam=(-3.35,3.1,1.95),at=(.07,.05,.955),lens=58,ground=True,sun=(.35,.55,.95),ratio=1.)

def stand(N2={},mat='clay'):
    N=dict(h=((0,0,.97),(.150,.105)),w=((0,.005,1.13),(.128,.092)),c=((0,0,1.33),(.160,.108)),n=((0,-.005,1.475),.060),n2=((0,.020,1.600),.056));E=[('h','w'),('w','c'),('c','n'),('n','n2')]
    for s in(-1,1):
        k='LR'[s>0];N.update({k+'t':((.085*s,0,.90),.090),k+'k':((.105*s,.018,.50),.060),k+'c':((.110*s,-.012,.32),.056),k+'a':((.115*s,-.01,.095),.037),k+'s':((.172*s,-.005,1.425),.062),k+'e':((.235*s,-.02,1.14),.041),k+'w':((.245*s,.05,.90),.029)})
        E+=[('h',k+'t'),(k+'t',k+'k'),(k+'k',k+'c'),(k+'c',k+'a'),('c',k+'s'),(k+'s',k+'e'),(k+'e',k+'w')];box((.118*s,.045,.045),(.098,.275,.085),'soft',.038)
    N.update(N2);return body(N,E,mat)
def head(c,k=1.):
    x,y,z=c;ball((x,y-.008,z+.02),(.078*k,.098*k,.098*k),'clay');ball((x,y+.028,z-.045),(.058*k,.066*k,.066*k),'clay');ball((x,y+.097*k,z-.018),(.013,.020,.022),'clay')
    for s in(-1,1): ball((x+.079*k*s,y-.002,z-.008),(.010,.024,.033),'clay',(0,0,.35*s))
def phone():
    p=V((.13,.50,1.575));stand({'Ls':((-.165,.03,1.43),.062),'Le':((-.215,.24,1.235),.041),'Lw':((.02,.455,1.50),.029),'Rs':((.170,.03,1.43),.062),'Re':((.290,.25,1.245),.041),'Rw':((.245,.455,1.50),.029)})
    head((-.01,.045,1.655));ball((-.01,.022,1.700),(.088,.108,.078),'soft');ball((.045,.480,1.545),(.030,.036,.042),'clay');ball((.222,.480,1.545),(.030,.036,.042),'clay')
    box((0,-.165,1.235),(.290,.150,.430),'deep',.065);box((0,-.250,1.13),(.215,.05,.190),'deep',.03)
    for s in(-1,1): tube([(.105*s,-.12,1.42),(.115*s,-.01,1.505),(.115*s,.095,1.42),(.120*s,.095,1.22),(.125*s,-.04,1.08)],.017,'deep')
    box(p,(.158,.0085,.077),'dark',.0038,(-.10,0,0));s=mesh([p+V((x,-.0052+z*.10,z)) for x,z in((-.073,-.0335),(.073,-.0335),(.073,.0335),(-.073,.0335))],[(0,1,2,3)],'clay',0,False)
    pic=os.path.join(OUT,'phone_screen.png')
    a=bpy.data.materials.new('screen');a.use_nodes=True;t=a.node_tree;b=t.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(0,0,0,1);b.inputs['Roughness'].default_value=.3;b.inputs['Emission Strength'].default_value=1.0
    if os.path.exists(pic):
        u=s.data.uv_layers.new();[setattr(u.data[i],'uv',q) for i,q in enumerate(((0,0),(1,0),(1,1),(0,1)))];i=t.nodes.new('ShaderNodeTexImage');i.image=bpy.data.images.load(pic);t.links.new(i.outputs['Color'],b.inputs['Emission Color'])
    else: b.inputs['Emission Color'].default_value=(.45,.62,.8,1)
    s.data.materials.clear();s.data.materials.append(a);e=eye(p+V((.060,-.0065,.030)),(0,-1,0),.0001,False);rod(p+V((.062,.006,.025)),p+V((.062,.012,.025)),.011,'cam')
    return dict(e=p+V((.062,0,.030)),cam=(1.30,-2.05,1.86),at=(.135,.16,1.47),lens=72,ground=False,sun=(-.45,-.35,.95))
def hiker():
    stand();c=(0,.045,1.655);head(c);ball((0,.030,1.712),(.090,.110,.068),'soft');o=ball((0,.125,1.694),(.074,.072,.010),'soft',(-.16,0,0));ball((0,-.022,1.668),(.080,.084,.060),'soft')
    box((0,-.190,1.235),(.300,.190,.500),'deep',.075);box((0,-.300,1.16),(.235,.06,.250),'deep',.03);rod((-.17,-.19,1.515),(.17,-.19,1.515),.058,'soft')
    for s in(-1,1): tube([(.105*s,-.12,1.43),(.115*s,-.01,1.512),(.115*s,.105,1.42),(.120*s,.105,1.22),(.125*s,-.04,1.08)],.018,'deep')
    for s in(-1,1): tube([(.084*s,-.005,1.668),(.085*s,.07,1.672),(.079*s,.128,1.668)],.0052,'dark',smooth=False);box((.0405*s,.1385,1.660),(.062,.008,.042),'dark',.0035,(0,0,-.16*s))
    tube([(-.016,.145,1.668),(0,.149,1.671),(.016,.145,1.668)],.0032,'dark');e=eye((.0845,.108,1.674),(.9,.45,0),.42);eye((.078,.139,1.672),(.25,1,0),.34)
    return dict(e=V((.083,.125,1.673)),cam=(1.18,-.98,1.80),at=(.0,.0,1.545),lens=74,ground=False,sun=(.75,-.15,.85))
def drone():
    k=1.;b=loft([[(x,w*.55,z0),(x,w,z0+.35*(z1-z0)),(x,w*.95,z0+.75*(z1-z0)),(x,w*.5,z1),(x,-w*.5,z1),(x,-w*.95,z0+.75*(z1-z0)),(x,-w,z0+.35*(z1-z0)),(x,-w*.55,z0)] for x,w,z0,z1 in((-.105,.020,.012,.040),(-.098,.034,.002,.052),(-.04,.043,-.006,.060),(.03,.043,-.006,.060),(.085,.036,.000,.050),(.100,.022,.012,.040))],'clay')
    for sx,sy,z in((1,1,.022),(1,-1,.022),(-1,1,.034),(-1,-1,.034)):
        m=(.118*sx+.012,.142*sy,z);rod((.055*sx,.030*sy,.022),(m[0],m[1],m[2]-.004),.0105,'clay',.0078);rod((m[0],m[1],z-.016),(m[0],m[1],z+.014),.0155,'deep');rod((m[0],m[1],z+.014),(m[0],m[1],z+.022),.0075,'metal')
        for q in(0,1):
            a=.5*sx*sy+q*math.pi;d=V((math.cos(a),math.sin(a),0));n=V((-d.y,d.x,0));P=[m2 for m2 in(V(m)+V((0,0,.020))+d*.006-n*.004,V(m)+V((0,0,.021))+d*.045-n*.0105,V(m)+V((0,0,.021))+d*.112-n*.0055,V(m)+V((0,0,.019))+d*.114+n*.0035,V(m)+V((0,0,.018))+d*.045+n*.0080,V(m)+V((0,0,.019))+d*.006+n*.004)];o=mesh(P,[(0,1,2,3,4,5)],'deep');mod(o,'SOLIDIFY',thickness=.0014)
        rod((m[0],m[1],z-.016),(m[0]+.006*sx,m[1],z-.052),.0042,'deep',.003)
    box((.098,0,-.004),(.030,.046,.012),'deep',.005);tube([(.098,.020,-.006),(.104,.026,-.020),(.108,.024,-.030)],.0042,'deep');box((.110,0,-.030),(.034,.040,.032),'deep',.010);e=eye((.128,0,-.030),(1,0,-.05),.72)
    for s in(-1,1): ball((.101,.014*s,.028),(.004,.007,.005),'dark')
    return dict(e=e,cam=(.50,-.62,.055),at=(.005,0,.006),lens=46,ground=False,sun=(.3,-.55,.95),ratio=.5)
def plane():
    f=[(-3.9,.10,.62,.88),(-3.0,.20,.45,.95),(-1.8,.36,.20,1.05),(-.6,.50,.02,1.20),(.3,.55,-.05,1.50),(1.0,.55,-.06,1.47),(1.5,.53,-.04,1.02),(2.2,.47,.02,.92),(2.75,.36,.10,.82),(2.95,.20,.24,.68)]
    loft([[(x,w*.5,z0),(x,w*.95,z0+.18*(z1-z0)),(x,w,z0+.5*(z1-z0)),(x,w*.9,z0+.82*(z1-z0)),(x,w*.45,z1),(x,-w*.45,z1),(x,-w*.9,z0+.82*(z1-z0)),(x,-w,z0+.5*(z1-z0)),(x,-w*.95,z0+.18*(z1-z0)),(x,-w*.5,z0)] for x,w,z0,z1 in f],'clay')
    for s in(-1,1):
        tube([(1.42,.47*s,1.06),(.95,.54*s,1.40)],.03,'clay');g=mesh([(1.36,.548*s,1.00),(.92,.560*s,1.34),(.28,.560*s,1.38),(.28,.566*s,.92)],[(0,1,2,3)],'dark',0,False);g=mesh([(.18,.562*s,.92),(.18,.556*s,1.36),(-.45,.512*s,1.16),(-.62,.500*s,.90)],[(0,1,2,3)],'dark',0,False)
    mesh([(1.53,.43,1.05),(1.53,-.43,1.05),(1.02,-.45,1.475),(1.02,.45,1.475)],[(0,1,2,3)],'dark',0,False)
    def foil(y,x0,c,z,t): return [(x0,y,z),(x0-.06*c,y,z+.50*t),(x0-.30*c,y,z+t),(x0-.70*c,y,z+.55*t),(x0-c,y,z+.03),(x0-.70*c,y,z-.16*t),(x0-.30*c,y,z-.30*t),(x0-.06*c,y,z-.25*t)]
    loft([foil(y,x,c,z,t) for y,x,c,z,t in((-5.45,.82,.70,1.66,.06),(-5.35,.93,1.05,1.655,.12),(-2.6,1.05,1.55,1.60,.18),(0,1.05,1.58,1.50,.20),(2.6,1.05,1.55,1.60,.18),(5.35,.93,1.05,1.655,.12),(5.45,.82,.70,1.66,.06))],'clay')
    loft([foil(y,x,c,.93,.07) for y,x,c in((-1.70,-3.25,.50),(-1.62,-3.10,.72),(0,-2.85,.98),(1.62,-3.10,.72),(1.70,-3.25,.50))],'clay')
    loft([[(x-.0*c,0,z),(x-.12*c,.05*c+.01,z),(x-.6*c,.04*c+.008,z),(x-c,0,z),(x-.6*c,-.04*c-.008,z),(x-.12*c,-.05*c-.01,z)] for z,x,c in((.85,-2.55,1.35),(1.2,-2.98,1.02),(2.05,-3.52,.66),(2.16,-3.66,.46))],'clay')
    for s in(-1,1):
        rod((.55,.50*s,.10),(.40,2.55*s,1.57),.045,'clay');tube([(.25,.40*s,.05),(.20,.95*s,-.38),(.18,1.22*s,-.62)],.045,'clay');ring((.18,1.27*s,-.66),.155,.072,(0,1,0),'tyre');ball((.18,1.27*s,-.62),(.34,.10,.15),'clay')
    rod((2.35,0,.05),(2.50,0,-.50),.04,'clay');ring((2.50,0,-.62),.125,.06,(0,1,0),'tyre');ball((3.05,0,.46),(.27,.17,.17),'clay');o=rod((3.02,0,.46),(3.035,0,.46),.98,'soft',n=80)
    g=bpy.data.materials.new('blur');g.use_nodes=True;n=g.node_tree.nodes['Principled BSDF'];n.inputs['Alpha'].default_value=.10;n.inputs['Base Color'].default_value=(.3,.3,.3,1);o.data.materials.clear();o.data.materials.append(g);rod((3.03,-.03,.46),(3.03,-.06,1.42),.045,'deep',.02);rod((3.03,.03,.46),(3.03,.06,-.50),.045,'deep',.02)
    rod((.55,0,-.05),(.55,0,-.16),.10,'deep');ball((.55,0,-.24),.15,'deep');e=eye((.60,-.115,-.29),(.4,-.8,-.45),4.6)
    return dict(e=e,cam=(10.5,-13.5,-3.1),at=(-.1,0,.62),lens=70,ground=False,sun=(.3,-.45,.95))
def jet():                                       # an airliner of no maker in particular, one unit to four metres
    n=20;F=[(-5.30,.05,.37),(-5.05,.11,.34),(-4.2,.27,.21),(-3.2,.42,.08),(-2.1,.50,0),(3.0,.50,0),(3.65,.49,-.005),(4.25,.41,-.03),(4.68,.29,-.075),(4.92,.155,-.11),(5.02,.04,-.125)];C=lambda x,r,z,y=0:[(x,y+r*math.sin(2*math.pi*k/n),z+r*math.cos(2*math.pi*k/n)) for k in range(n)]
    def skin(x,t,o=.002):
        for (x0,r0,z0),(x1,r1,z1) in zip(F,F[1:]):
            if x0<=x<=x1: u=(x-x0)/(x1-x0);r=r0+(r1-r0)*u+o;z=z0+(z1-z0)*u;return (x,r*math.sin(t),z+r*math.cos(t))
    loft([C(*a) for a in F],'clay')
    def foil(y,x0,c,z,t): return [(x0,y,z),(x0-.06*c,y,z+.50*t),(x0-.30*c,y,z+t),(x0-.70*c,y,z+.55*t),(x0-c,y,z+.01),(x0-.70*c,y,z-.25*t),(x0-.30*c,y,z-.45*t),(x0-.06*c,y,z-.35*t)]
    W=((.0,1.30,2.15,-.30,.13),(.52,1.02,1.86,-.28,.12),(1.75,.28,1.14,-.19,.07),(4.45,-1.28,.50,.06,.035),(4.66,-1.48,.38,.16,.02),(4.80,-1.80,.26,.56,.012))
    loft([foil(-y,*a) for y,*a in W[:0:-1]]+[foil(y,*a) for y,*a in W],'clay')
    T=((.0,-3.95,1.02,.40,.05),(.18,-4.05,.94,.41,.05),(1.62,-4.86,.38,.53,.02));loft([foil(-y,*a) for y,*a in T[:0:-1]]+[foil(y,*a) for y,*a in T],'clay')
    loft([[(x,0,z),(x-.12*c,.05*c,z),(x-.6*c,.04*c,z),(x-c,0,z),(x-.6*c,-.04*c,z),(x-.12*c,-.05*c,z)] for z,x,c in((.30,-3.05,1.95),(.58,-3.45,1.55),(1.95,-4.62,.66),(2.02,-4.72,.54))],'clay')
    for s in(-1,1):
        y=1.50*s;loft([C(x,r,z,y) for x,r,z in((-.42,.14,-.60),(-.25,.20,-.60),(.15,.275,-.60),(.65,.315,-.605),(1.0,.315,-.61),(1.17,.285,-.61),(1.20,.262,-.61),(1.10,.245,-.61),(.9,.24,-.61))],'clay',2,False);rod((.90,y,-.61),(.91,y,-.61),.245,'deep',n=48);rod((.9,y,-.61),(1.10,y,-.61),.075,'soft',.01);rod((-.40,y,-.60),(-.70,y,-.60),.095,'deep',.02)
        mesh([(.80,y-.035,-.34),(-.45,y-.03,-.22),(-.30,y-.03,-.48),(.55,y-.035,-.32),(.80,y+.035,-.34),(-.45,y+.03,-.22),(-.30,y+.03,-.48),(.55,y+.035,-.32)],[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],'clay',0)
        for k in range(38): x=-2.85+k*.165;t=s*math.radians(76);rod(skin(x,t,-.05),skin(x,t,.0015),.036,'dark',n=14)
        for a,b,x0,x1 in((3,30,4.40,4.74),(33,58,4.33,4.66),(61,82,4.20,4.50)): g=[[skin(x0+(x1-x0)*i/3-(.10*(j/3) if a>50 else 0),s*math.radians(a+(b-a)*j/3),.004) for j in range(4)] for i in range(4)];mesh([p for r in g for p in r],[(i*4+j,i*4+j+1,i*4+j+5,i*4+j+4) for i in range(3) for j in range(3)],'dark',0)
    ball((1.95,0,-.49),(.26,.13,.10),'soft');e=eye((1.98,-.045,-.60),(.25,-.55,-.80),4.6)
    return dict(e=e,cam=(13.2,-15.5,-5.6),at=(-.15,0,.12),lens=72,ground=False,sun=(.25,-.5,.95),ratio=.62)
def satellite():
    TL=.95
    box((0,0,0),(1.05,1.05,1.35),'clay',.05);rod((0,0,-.62),(0,0,-1.12),.36,'soft',n=64);rod((0,0,-1.10),(0,0,-1.16),.40,'clay',n=64);rod((0,0,-1.155),(0,0,-1.162),.33,'lens',n=64);ring((0,0,-1.16),.345,.030,(0,0,1),'cam')
    for s in(-1,1):
        rod((.50*s,0,.1),(.95*s,0,.1),.045,'metal')
        for k in range(3):
            x=(1.55+k*1.22)*s;box((x,0,.1),(1.16,1.45,.035),'clay',.012,(TL,0,0))
            for i in range(4):
                for j in range(5): y=(j-2)*.27;q=V((x+(i-1.5)*.27,y,.0205));c,n=math.cos(TL),math.sin(TL);box((q.x,y*c-q.z*n,.1+y*n+q.z*c),(.25,.25,.006),'dark',.004,(TL,0,0))
    rod((.25,.52,.45),(.25,.80,.55),.02,'metal');bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=24,radius=.30,location=(.25,.95,.60));o=bpy.context.object;put(o,'soft');c=box((.25,1.16,.66),(1,.42,1),'soft',0);c.rotation_euler=(.35,0,0);cut(o,[c])
    for x,y in((-.35,.35),(.35,-.35)): box((x,y,.72),(.22,.22,.10),'deep',.02)
    return dict(e=V((0,0,-1.16)),cam=(-5.2,-9.2,-.9),at=(0,0,-.08),lens=37,ground=False,sun=(-.35,-.6,.8),ratio=.5)

ALL=dict(car=car,moto=rider,drone=drone,phone=phone,plane=plane,hiker=hiker,sat=satellite,jet=jet)
def shoot(k):
    clear();q=ALL[k]();s=bpy.context.scene;c=bpy.data.cameras.new('c');o=bpy.data.objects.new('c',c);s.collection.objects.link(o);s.camera=o;c.lens=q['lens'];c.clip_start=.01;o.location=q['cam'];o.rotation_mode='QUATERNION';o.rotation_quaternion=(V(q['at'])-V(q['cam'])).to_track_quat('-Z','Y')
    l=bpy.data.lights.new('s','SUN');l.energy=3.6;l.angle=.03;l.color=(1,.93,.82);a=bpy.data.objects.new('s',l);s.collection.objects.link(a);a.rotation_mode='QUATERNION';a.rotation_quaternion=V(q['sun']).to_track_quat('Z','Y')
    w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs['Color'].default_value=(.52,.66,.86,1);w.node_tree.nodes['Background'].inputs['Strength'].default_value=.62
    if q['ground']: bpy.ops.mesh.primitive_plane_add(size=60);g=bpy.context.object;g.is_shadow_catcher=True
    s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=24 if DRAFT else 160;s.cycles.use_denoising=True;s.cycles.max_bounces=6;s.render.film_transparent=True;n=480 if DRAFT else 1080;s.render.resolution_x=n;s.render.resolution_y=int(n*q.get('ratio',.78));s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast' if 'AgX - Medium High Contrast' in [x.identifier for x in type(s.view_settings).bl_rna.properties['look'].enum_items] else 'None';s.view_settings.exposure=.25
    s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.filepath=os.path.join(OUT,k+'.png');bpy.context.view_layer.update();p=world_to_camera_view(s,o,V(q['e']));bpy.ops.render.render(write_still=True);return [round(p.x,4),round(1-p.y,4)]
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True);P=os.path.join(OUT,'objects.json');d=json.load(open(P)) if os.path.exists(P) else {}
    for k in [a for a in sys.argv[1:] if a in ALL] or ALL: d[k]=shoot(k);json.dump(d,open(P,'w'));print(k,d[k],flush=True)
