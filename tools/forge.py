"""Blender 5.1: python tools/forge.py [atlas|spectre|nexus|fortress|ronin|echo].
Coordinates below are X right, Y up, Z towards viewer. Blender is Z up.
Source meshes retain their named subassemblies and packed metal texture.
"""
import bpy, random, sys, math
from pathlib import Path
from mathutils import Vector as V, Matrix, Quaternion
from math import sin,cos,pi,tau
base=Path(__file__).resolve().parents[1]
out=base.parent/'sources'
out.mkdir(exist_ok=True)
names='atlas spectre nexus fortress ronin echo'.split()
n=names.index(sys.argv[-1]) if sys.argv[-1] in names else 0
name=names[n]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
bpy.context.preferences.filepaths.save_version=0
A,S,N,F,R,E=range(6)
skin,lining,carbon,piston,signal,mark,grill,brass=range(8)
palette=['7189a1','ced4d8','52878b','95937b','525c6b','9078a5']
accents=['b95123','8dabb9','448180','da9629','b83120','675085']
glows=['ff7819','69dcff','62ffcb','ffbd58','ff3015','d3a2ff']
atlas=bpy.data.images.load(str(base/'public/fleet/metal.webp'))
atlas.pack()
materials=[]
for i,(label,hexcode) in enumerate(zip(['Hull','Secondary','Engine','Chrome','Optics','Insignia','Vent','Bronze'],[palette[n],'8594a3','545f66','ccd6dd',glows[n],accents[n],'536068','9d8268'])):
    m=bpy.data.materials.new(label)
    m.use_nodes=True
    nt=m.node_tree
    bs=nt.nodes.get("Principled BSDF")
    tint=[(c/255)**2.2 for c in bytes.fromhex(hexcode)]
    bs.inputs['Metallic'].default_value=[.56,.69,.55,.92,.1,.42,.68,.74][i]
    bs.inputs['Roughness'].default_value=[.42,.48,.44,.21,.24,.57,.5,.29][i]
    bs.inputs['Base Color'].default_value=(*tint,1)
    m.diffuse_color=(*tint,1)
    if i==signal:
        bs.inputs['Emission Color'].default_value=(*tint,1)
        bs.inputs['Emission Strength'].default_value=3
    else:
        tex=nt.nodes.new('ShaderNodeTexImage');tex.image=atlas;tex.location=(-840,90)
        mix=nt.nodes.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.location=(-410,170)
        mix.inputs[0].default_value=1
        mix.inputs[2].default_value=tuple(v*2.55 for v in tint)+(1,)
        nt.links.new(tex.outputs['Color'],mix.inputs[1]);nt.links.new(mix.outputs[0],bs.inputs['Base Color'])
        bump=nt.nodes.new('ShaderNodeBump');bump.location=(-350,-220)
        bump.inputs['Strength'].default_value=.35;bump.inputs['Distance'].default_value=.011
        nt.links.new(tex.outputs['Color'],bump.inputs['Height']);nt.links.new(bump.outputs['Normal'],bs.inputs['Normal'])
    materials.append(m)
# Build mesh batches without thousands of operator calls.
def begin(label):
    global verts,faces,mats,uvs,smooth,assembly
    assembly=label;verts=[];faces=[];mats=[];uvs=[];smooth=[]
def finish():
    mesh=bpy.data.meshes.new(assembly)
    mesh.from_pydata(verts,[],faces)
    for m in materials:mesh.materials.append(m)
    mesh.polygons.foreach_set('material_index',mats)
    mesh.polygons.foreach_set('use_smooth',smooth)
    tex=mesh.uv_layers.new(name='Foundry')
    tex.data.foreach_set('uv',uvs)
    mesh.update()
    ob=bpy.data.objects.new(assembly,mesh)
    scene.collection.objects.link(ob)
def emit(v,fs,m,rounded=False,uvtile=None):
    offset=len(verts)
    verts.extend((p.x,-p.z,p.y) for p in v)
    mins=[min(p[j] for p in v) for j in range(3)]
    spans=[max(.001,max(p[j] for p in v)-mins[j]) for j in range(3)]
    tile=uvtile if uvtile is not None else (1 if m==carbon else 3 if m==grill else 2 if m==skin and random.random()<.55 else 0)
    factor=min(.46, .47/max(spans))
    dx,dy=[.018+random.random()*max(0,.45-factor*max(spans)) for _ in range(2)]
    for i,face in enumerate(fs):
        axis=(v[face[1]]-v[face[0]]).cross(v[face[2]]-v[face[0]])
        a,b=((2,1),(0,2),(0,1))[max(range(3),key=lambda j:abs(axis[j]))]
        for idx in face:
            p=v[idx];uvs.extend((tile%2*.5+dx+(p[a]-mins[a])*factor,(1-tile//2)*.5+dy+(p[b]-mins[b])*factor))
        faces.append(tuple(offset+j for j in face));mats.append(m);smooth.append(rounded and i>=2)
def skinrings(rings,m,rounded=False,tile=None):
    l=len(rings[0]);last=(len(rings)-1)*l
    fs=[tuple(reversed(range(l))),tuple(range(last,last+l))]
    for k in range(0,last,l):
        for j in range(l):
            a=k+j;b=k+(j+1)%l
            fs.append((a,b,b+l,a+l))
    emit([p for r in rings for p in r],fs,m,rounded,tile)
def turned(a,b,profile,m,seg=14):
    a,b=V(a),V(b);d=b-a;axis=d.normalized()
    u=axis.orthogonal().normalized();v=axis.cross(u)
    count=seg if not high or seg<=6 else int(seg*1.65)
    circle=[u*cos(i*tau/count)+v*sin(i*tau/count) for i in range(count)]
    skinrings([[a+d*t+p*r for p in circle] for t,r in profile],m,seg>7)
def rod(a,b,r,m=carbon,seg=12):
    turned(a,b,[(0,r),(1,r)],m,seg)
def ram(a,b,r):
    turned(a,b,[(0,r),(.05,r*1.16),(.12,r*1.16),(.14,r),(.53,r),(.55,r*1.09),(.61,r*1.09),(.62,r*.76),(1,r*.76)],carbon)
    a,b=V(a),V(b)
    rod(a.lerp(b,.613),b,r*.79,piston)
    for t in (.15,.49,.56,.93):rod(a.lerp(b,t),a.lerp(b,t+.024),r*(.98 if t>.9 else 1.11),lining)
def hose(points,r,m=carbon,ribs=0):
    p=list(map(V,points))
    def curve(t):
        a,b,c,d=p;u=1-t
        return a*(u**3)+b*(3*u*u*t)+c*(3*t*t*u)+d*t**3
    steps=32 if high else 15
    rings=[];u=None
    for j in range(steps+1):
        t=j/steps
        axis=(curve(t+.001)-curve(t-.001)).normalized()
        u=(axis.orthogonal() if u is None else u-axis*u.dot(axis)).normalized();v=axis.cross(u)
        count=14 if high else 8
        rings.append([curve(t)+r*(u*cos(k*tau/count)+v*sin(k*tau/count)) for k in range(count)])
    skinrings(rings,m,True)
    for j in range(ribs):
        t=(j+.5)/ribs
        rod(curve(t-.17/ribs),curve(t+.17/ribs),r*1.12,lining if j%5==0 else m,10)
# A varying stack of clipped cross-sections gives each casting a custom silhouette.
def loft(sections,m=skin,cut=.21,angle=0,tile=None):
    rings=[]
    for x,y,z,w,d in sections:
        ring=[]
        for u,v in [(-1,-1+cut),(-1,1-cut),(-1+cut,1),(1-cut,1),(1,1-cut),(1,-1+cut),(1-cut,-1),(-1+cut,-1)]:
            ring.append(V((x+u*w*.5,y+angle*u*w*.5,z+v*d*.5)))
        rings.append(ring)
    skinrings(rings,m,False,tile)
def block(pos,dims,m=skin,cut=.2,angle=0):
    x,y,z=pos;w,h,d=dims;f=min(.032,h*.17,w*.13,d*.13)
    loft([(x,y-h/2,z,w-f,d-f),(x,y-h/2+f,z,w,d),(x,y+h/2-f,z,w,d),(x,y+h/2,z,w-f,d-f)],m,cut,angle)
def armor(poly,z,depth,m=skin,s=1,sweep=0,rake=0,bevel=.022):
    pts=[V((s*x,y,z+sweep*x+rake*y)) for x,y in poly]
    if sum(a.x*b.y-b.x*a.y for a,b in zip(pts,pts[1:]+pts[:1]))<0:pts.reverse()
    center=sum(pts,V((0,0,0)))/len(pts)
    rings=[]
    for off,shrink in [(-depth,bevel),(-depth*.74,0),(-bevel,0),(0,bevel)]:
        rings.append([p+(center-p).normalized()*shrink+V((0,0,off)) for p in pts])
    skinrings(rings,m)
def rivets(a,b,count,r=.012):
    for k in range(count):
        p=V(a).lerp(V(b),k/(count-1));rod(p,p+V((0,0,.014)),r,lining,6)
def bearing(pos,r,axis=(0,0,1),light=False):
    p=V(pos);d=V(axis)*r
    for rad,t,depth,m in [(1,-.8,.86,carbon),(.94,.06,.09,lining),(.84,.15,.04,grill),(.54,.19,.09,carbon),(.41,.28,.05,brass),(.28,.33,.02,signal if light else piston)]:
        rod(p+d*t,p+d*(t+depth),rad*r,m,24)
    u=V(axis).orthogonal().normalized()*r;v=V(axis).cross(u)
    for j in range(10):
        a=j*pi/5;pt=p+.14*d+.89*(u*cos(a)+v*sin(a));rod(pt,pt+.065*d,.04*r,carbon,6)
heavy=n in (A,F)
slim=n in (S,E)
span=[1.34,1.18,1.29,1.43,1.32,1.25][n]
def frame():
    begin('01 | Spinal column and transmission')
    loft([(0,-.41,0,.81,.64),(0,-.21,0,1.21,.87),(0,.18,0,.83,.76),(0,.79,0,1.47,1.05),(0,1.34,0,1.97,.94)],carbon)
    for j in range(6):
        y=.03+j*.109
        block((0,y,.412),(.412+j*.035,.083,.19),grill)
        block((0,y,-.44),(.34,.077,.27),lining)
    block((0,-.22,.39),(.55,.33,.4))
    armor([(-.28,-.18),(.28,-.18),(.17,-.59),(0,-.69),(-.17,-.59)],.608,.18)
    for s in (-1,1):
        bearing((s*.585,-.2,0),.242,(s,0,0))
        for j in range(3):
            ram((s*(.28+j*.08),-.125,.31-j*.045),(s*(.54+j*.098),.76,.458-j*.11),.057)
            hose([(s*.43,.74,.29),(s*(.8+j*.08),.38,.26),(s*(.565+j*.085),.29,-.386),(s*.34,-.18,-.22)],.048,carbon,8 if j==0 else 0)
        ram((s*.295,-.135,-.35),(s*.68,.81,-.566),.097)
        hose([(s*.41,1.01,-.525),(s*.58,.82,-.98),(s*.35,.28,-.86),(s*.31,.019,-.42)],.064,carbon,14)
        block((s*.492,1.15,-.577),(.73,1,.46),carbon)
        block((s*.494,1.3,-.813),(.568,.572,.195),grill)
        for j in range(7):
            block((s*.481,1.49-j*.069,-.929),(.496,.031,.09),lining)
        for j in range(3):
            x=s*(.157+j*.157)
            bearing((x,.912,-.838),.073,(0,0,-1))
            hose([(x,.91,-.85),(x,.61,-1.1),(x,.291,-.722),(x,.25,-.438)],.03)
        for j in range(2):
            hose([(s*(.32+j*.105),1.33,-.547),(s*.34,2.32,-.752),(s*1.1,2.25,-.355),(s*1.247,1.27,-.275)],.063 if n==N else .041,carbon,19)
    finish()
def legs(s):
    begin('02 | Load frame '+str(s))
    step=s*.174
    a=(s*.455,-.212,0);b=(s*.704,-1.223,.187+step);f=(s*.87,-2.356,-.026+step)
    for u,v in [(a,b),(b,f)]:
        turned(u,v,[(0,.217),(.26,.309),(.411,.299),(.69,.256),(.89,.199),(1,.213)],carbon,16)
        for j in [-1,1]:
            ram((u[0]+j*.158,u[1],u[2]-.168),(v[0]+j*.168,v[1],v[2]-.222),.082)
    bearing((s*.95,b[1],b[2]),.231,(s,0,0))
    for j in range(4):
        ram((s*(.274+.116*j),-.325,.242),(s*(.512+.109*j),-1.078,.409+step),.054)
    loft([(s*.672,-1.068,.12+step,.64,.72),(s*.571,-.612,.1+step*.52,.78,.791),(s*.543,-.56,.098+step*.5,.705,.692)],skin,.31,-s*.21)
    if n!=N:armor([(.22,-.327),(.68,-.265),(.917,-.547),(.78,-.682),(.271,-.602)],.566+step*.5,.193,skin,s)
    armor([(.42,-.714),(.842,-.619),(.979,-1.025),(.804,-1.16),(.47,-1.02)],.591+step,.16,skin,s)
    armor([(.728,-.74),(.788,-.718),(.893,-1.011),(.832,-1.038)],.612+step,.019,mark,s,bevel=.005)
    rivets((s*.474,-.741,.597+step),(s*.781,-.659,.597+step),5)
    loft([(s*.873,-2.29,step,.54,.62),(s*.81,-1.62,.041+step,.71,.716),(s*.738,-1.456,.06+step,.63,.673)],skin)
    armor([(.474,-1.15),(.763,-1.071),(.97,-1.269),(.826,-1.589),(.54,-1.487)],.612+step,.331,lining,s)
    block((s*.79,-1.88,.401+step),(.33,.59,.154),grill)
    for j in range(6):block((s*.789,-1.658-j*.081,.5+step),(.354,.042,.064),lining,.19,s*.083)
    bearing((s*1.105,-2.286,step),.162,(s,0,0))
    block((s*.866,-2.525,step+.152),(.783,.209,1.236),carbon)
    for j in range(3):
        block((s*.87,-2.376,.109+j*.23+step),(.717,.333-j*.065,.451),skin)
    for j in range(6):block((s*(.585+.109*j),-2.532,.771+step),(.065,.11,.053),lining)
    finish()
def arm(s):
    begin('03 | Servo arm '+str(s))
    x=span
    a=(s*x,1.235,-.077);b=(s*(x+.244),.319,.033);w=(s*(x+.352),-.577,.527)
    rod((s*.704,1.287,0),a,.343)
    bearing((s*(x+.25),1.28,0),.382,(s,0,0))
    rod(a,b,.23)
    for j in range(6):
        t=j*pi/3
        dx,dz=.206*cos(t),.21*sin(t)
        ram((a[0]+dx,1.124,dz),(b[0]+dx,.369,.035+dz),.081)
    for j in range(3):
        hose([(s*(x+.237),1.19,-.22),(s*(x+.471+j*.044),.784,-.262),(s*(x+.381+j*.074),.62,-.227),b],.031)
    bearing((s*(x+.527),.328,.052),.234,(s,0,0))
    rod(b,w,.29)
    loft([(s*(x+.364),-.614,.521,.535,.56),(s*(x+.32),-.136,.284,.848,.8),(s*(x+.241),.282,.122,.764,.731)],skin,.35,s*.17)
    bearing((s*(x+.664),.02,.311),.179,(s,0,0))
    for j in range(3):
        ram((s*(x+.072+j*.152),-.504,.565),(s*(x-.021+j*.159),.293,.307),.049)
    armor([(x-.09,.226),(x+.394,.336),(x+.613,.041),(x+.54,-.476),(x+.243,-.589),(x+.056,-.302)],.784,.183,skin,s,0,-.28)
    if n in (A,R):
        armor([(x+.262,.282),(x+.371,.294),(x+.435,-.483),(x+.318,-.517)],.805,.026,mark,s,0,-.28,.004)
    if n==F:
        block((s*(x+.34),-.164,.614),(1.014,1.48,.976),skin)
        block((s*(x+.34),-.17,1.112),(.808,1.161,.092),grill)
        for j in range(9):block((s*(x+.339),.303-j*.117,1.195),(.829,.066,.126),lining)
        for j in range(4):block((s*(x+.808),.113-j*.214,1.05),(.165,.113,.106),mark,.1,-s*.73)
    block((s*(x+.318),-.703,.55),(.414,.291,.427),carbon)
    for j in range(4):
        px=s*(x+.127+j*.116)
        for k in range(3):
            y=-.886-k*.128+j*.012
            z=.571-.086*k*k
            block((px,y,z),(.103,.164,.176),lining if not k else carbon)
            rod((px-.053,y+.048,z),(px+.053,y+.048,z),.048,piston,8)
    block((s*(x+.054),-.844,.364),(.151,.284,.16),carbon,.2,-s*.4)
    finish()
def chest():
    begin('04 | Thoracic armor')
    loft([(0,.507,0,1.287,.934),(0,1.208,0,2.042,1.195),(0,1.529,0,1.627,1.002)],carbon)
    for s in (-1,1):
        for k in range(3):
            armor([(.376,.84-k*.147),(.922,1.06-k*.127),(.761,.79-k*.128),(.364,.639-k*.129)],.607-k*.029,.305,skin,s,-.116)
        block((s*.69,1.116,.529),(.577,.381,.372),grill,.2,s*.214)
        for k in range(7):
            block((s*(.47+k*.072),1.031+k*.022,.728),(.021,.27,.037),lining,.16,-s*.18)
        armor([(.18,1.372),(.348,1.676),(.911,1.782),(1.18,1.443),(.972,1.189),(.52,1.298)],.942,.578,skin,s,-.32)
        for k in range(2):
            ram((s*(.337+.139*k),.524,.489),(s*(.824+k*.087),.879,.541),.075)
        for k in range(3):
            hose([(s*.856,1.176,.189),(s*(.997+k*.061),.562,.132),(s*.721,.422,.3),(s*.41,.166,.365)],.031,carbon,11 if not k else 0)
        if n==S:
            armor([(0,1.389),(.841,1.758),(1.167,1.602),(.973,1.119),(.137,.714),(0,.799)],1.03,.266,skin,s,-.321)
            armor([(.022,1.322),(.887,1.681),(.988,1.548),(.047,1.047)],1.066,.074,lining,s,-.321)
        elif n==F:
            for j in range(3):
                y=1.638-.232*j
                armor([(.165,y-.005),(.911,y+.081),(1.08,y-.117),(.69,y-.277),(.251,y-.208)],.988-.041*j,.285,skin,s,-.233)
                block((s*.586,y-.159,.876-j*.043),(.082,.129,.076),lining)
        elif n==N:
            armor([(.102,1.413),(.401,1.615),(.944,1.475),(1.079,1.151),(.788,1.108),(.55,1.236),(.302,.918)],1.027,.313,skin,s,-.33)
            armor([(.328,.961),(.929,1.115),(.887,.869),(.478,.723)],.95,.252,skin,s,-.317)
        elif n==R:
            armor([(.002,1.469),(.641,1.693),(1.07,1.471),(.964,1.049),(.51,.88),(.248,.599),(0,.671)],1.01,.34,skin,s,-.302)
            if s==1:armor([(.507,1.646),(.664,1.641),(.48,.861),(.302,.659)],1.031,.041,mark,s,-.302,0,.006)
        else:
            armor([(.018,1.469),(.638,1.667),(1.153,1.382),(.984,1.151),(.537,1.22),(.247,1.098),(.028,1.252)],1,.305,skin,s,-.341)
            if n==A:armor([(.351,1.448),(.731,1.495),(.959,1.36),(.494,1.342)],1.019,.047,mark,s,-.341,0,.006)
        for j in range(4):
            block((s*(.49+.049*j),1.568,.809-.016*j),(.021,.103,.049),carbon,.21,s*.31)
        rivets((s*.282,1.372,.941),(s*.872,1.411,.746),8)
        block((s*.38,1.692,.24),(.311,.14,.592),lining,.2,s*.32)
    if n in (A,E,S):
        y=[.928,.665,0,0,0,1.04][n]
        r=.377 if n==A else .265
        z=.845 if n==S else 1.027
        for k,(rad,mat) in enumerate([(1.17,carbon),(1.094,lining),(.969,carbon),(.633,grill),(.506,brass),(.442,signal)]):
            rod((0,y,z-.42),(0,y,z+.016*k),rad*r,mat,48)
        for j in range(40):
            t=j*tau/40
            def pt(q,h):return (q*r*sin(t+h),y+q*r*cos(t+h),z+.064)
            rod(pt(.504,0),pt(.936,.18),.042*r,brass if j%3==0 else carbon,6)
            if j%2==0:rod(pt(.436,0),(0,y,z+.135),.009,carbon,6)
            if not j%2:
                q=pt(1.04,0);rod((q[0],q[1],z+.015),q,.011,lining,6)
        rod((0,y,z+.107),(0,y,z+.139),r*.17,signal,28)
    elif n==F:
        block((0,.936,.803),(.572,.48,.246),grill)
        for k in range(6):block((0,.786+k*.066,.948),(.482,.022,.072),carbon)
    elif n==N:
        block((0,.951,.749),(.631,.728,.337),carbon)
        for j in range(3):
            for k in range(4):block(((j-1)*.176,.72+k*.039,.934),(.121,.023,.024),signal)
        armor([(-.347,1.376),(0,1.51),(.347,1.376),(.212,.99),(-.22,.99)],1.032,.15)
    finish()
def helmet():
    begin('05 | Cockpit and optical train')
    rod((0,1.43,.133),(0,1.83,.176),.22,carbon,24)
    loft([(0,1.562,.224,.323,.405),(0,1.786,.265,.513,.503),(0,1.894,.201,.465,.528),(0,2.003,.171,.267,.318)],carbon,.48)
    for s in (-1,1):
        bearing((s*.231,1.783,.213),.111,(s,0,0))
        armor([(0,1.801),(.218,1.876),(.19,1.96),(.092,2.018),(0,2.003)],.745,.34,skin,s,-.263,-.083)
        armor([(.021,1.741),(.198,1.783),(.243,1.638),(.091,1.568)],.612,.24,skin,s,-.144)
        block((s*.098,1.78,.582),(.17,.016,.032),signal,.21,s*(.074 if n in (A,F,N) else .31))
        if n==R:
            armor([(.137,1.95),(.228,2.252),(.261,2.278),(.237,1.854)],.483,.093,lining,s)
        if n==S:
            armor([(.173,1.886),(.382,2.109),(.297,1.801)],.42,.224,skin,s)
        if n==A or n==N:
            rod((s*.214,1.872,.106),(s*.228,2.137,.099),.013,lining)
    for k in range(5):block((0,1.627+k*.026,.605),(.143,.012,.021),grill)
    for s in (-1,1):
        for j in range(4):
            block((s*(.134+.019*j),1.887,.583-j*.007),(.011,.086,.012),carbon,.15,s*.23)
        bearing((s*.166,1.68,.605),.026)
    if n in (F,R,N):
        verts[:]=[(x,y-.049,z+.123) for x,y,z in verts]
    finish()
def shoulders(s):
    begin('06 | '+name.title()+' shoulder '+str(s))
    x=span
    loft([(s*x,1.112,-.021,1.081,1.151),(s*(x+.037),1.601,0,.94,1.23),(s*(x-.095),1.862,-.017,.729,.956),(s*(x-.17),1.942,-.047,.448,.719)],skin,.431,-s*.249)
    for j in range(3):
        y=1.664-.179*j
        armor([(x-.146,y+.028),(x+.314,y+.094),(x+.687,y-.319),(x+.731,y-.549),(x+.366,y-.353),(x-.17,y-.255)],.859-j*.05,.64,skin,s,-.207)
        rivets((s*(x+.393),y-.063,.535-j*.05),(s*(x+.569),y-.268,.489-j*.05),4)
    for j in range(4):
        block((s*(x+.146+j*.059),1.657-j*.024,.65),(.025,.101,.059),carbon)
    for q in [-1,1]:
        for j in range(3):
            rod((s*(x+.358),1.383-j*.149,q*.429),(s*(x+.55),1.31-j*.149,q*.429),.024,lining)
    if n==A:
        armor([(.897,1.774),(1.312,1.904),(1.796,1.647),(1.983,.994),(1.219,1.032)],.988,.457,skin,s,-.148)
        armor([(1.188,1.201),(1.916,1.25),(1.967,1.054),(1.259,1.071)],1.009,.04,mark,s,-.148,0,.006)
        block((s*1.489,1.369,.806),(.209,.301,.081),carbon)
        block((s*1.489,1.373,.855),(.124,.249,.069),lining)
        for k in range(2):
            h=2.362-.274*k;u=s*(.818+k*.306)
            turned((u,1.237,-.522),(u,h,-.522),[(0,.231),(.56,.21),(.61,.18),(.91,.18),(.941,.197),(1,.195)],lining,24)
            for j in range(7):rod((u,h-.51+j*.052,-.522),(u,h-.489+j*.052,-.522),.2,carbon,20)
            rod((u,h,-.522),(u,h+.013,-.522),.156,grill,24)
    elif n==S:
        armor([(.899,1.706),(1.321,1.938),(1.82,1.737),(2.233,.871),(1.592,1.252),(1.103,1.309)],1.177,.686,skin,s,-.337)
        for j in range(2):
            armor([(.682,1.655),(2.133+.501*j,2.756-.266*j),(1.31,1.579)],-.318-j*.191,.231,lining,s)
    elif n==N:
        armor([(.978,1.933),(1.331,2.054),(1.833,1.073),(1.429,.929)],.824,.402,skin,s)
        for j in range(3):
            px=s*(1.199+.173*j);y=1.821-.336*j
            bearing((px,y,.841),.191)
            rod((px,y,.901),(px,y,.934),.074,carbon,24)
            rod((px,y,.933),(px,y,.94),.016,signal,12)
    elif n==F:
        for j in range(3):
            h=1.945-j*.301
            armor([(.989,h),(1.736,h+.093),(2.061,h-.178),(2.085,h-.465),(1.105,h-.372)],.972-j*.054,.897,skin,s,-.119)
            for q in (1.26,1.768):block((s*q,h-.243,.992-q*.119-j*.054),(.092,.139,.056),lining)
    elif n==R:
        armor([(.852,1.688),(1.216,1.981),(1.673,1.716),(2.161,.817),(1.613,1.188),(.928,1.29)],1.031,.728,skin,s,-.251)
        start=V((s*.712,.318,-.71));end=V((s*1.284,2.932,-.811))
        rod(start,end,.084,carbon,10)
        for j in range(15):rod(start.lerp(end,.74+.016*j),start.lerp(end,.745+.016*j),.093,brass,10)
        rod(start.lerp(end,.702),start.lerp(end,.723),.213,lining)
    else:
        for j in range(6):
            t=.373+.263*j
            a=V((s*.931,1.279,-.513));u=V((s*sin(t),cos(t),0));v=V((s*cos(t),-sin(t),0))
            L=1.98-.074*j
            p=a+u*L
            rod(a,p,.069,lining)
            corners=[a+u*.36-v*.065,p-v*.147,p+v*.147,a+u*.37+v*.072]
            armor([(abs(q.x),q.y) for q in corners],-.447,.159,skin,s)
            for k in (-1,1):rod(a+u*.38+k*v*.064,p+k*v*.15,.023,piston)
    finish()
def build(source):
    global high
    high=source;random.seed(842+n)
    frame();chest();helmet()
    for s in (-1,1):legs(s);arm(s);shoulders(s)
    print(name,source,sum(len(m.vertices) for m in bpy.data.meshes),'verts',flush=True)
def bake_contact():
    from mathutils.bvhtree import BVHTree
import utils.transport
import utils.session
    coords=[]; polygons=[]
    for ob in scene.objects:
        off=len(coords)
        coords.extend(v.co.copy() for v in ob.data.vertices)
        polygons.extend(tuple(off+i for i in p.vertices) for p in ob.data.polygons)
    tree=BVHTree.FromPolygons(coords,polygons)
    rays=[]
    for i in range(12):
        r=math.sqrt((i+.5)/12)
        rays.append(V((r*cos(i*2.4),r*sin(i*2.4),math.sqrt(1-r*r))))
    for ob in scene.objects:
        mesh=ob.data
        values=[]
        for vert in mesh.vertices:
            normal=vert.normal
            rotation=V((0,0,1)).rotation_difference(normal)
            origin=vert.co+normal*.006
            total=0
            for sample in rays:
                distance=tree.ray_cast(origin,rotation@sample,.47)[3]
                if distance is not None:total+=1-distance/.47
            ao=max(.14,1-total*.088)
            values.extend((ao,ao,ao,1))
        mesh.color_attributes.new(name="Contact",type='FLOAT_COLOR',domain='POINT')
        mesh.color_attributes["Contact"].data.foreach_set('color',values)
        mesh.color_attributes.active_color_index=0
build(True)
bake_contact()
for ob in scene.objects:
    mod=ob.modifiers.new('Milled edges','BEVEL');mod.width=.006;mod.segments=3;mod.limit_method='ANGLE';mod.angle_limit=.59
    mod.harden_normals=True
bpy.ops.wm.save_as_mainfile(filepath=str(out/(name+'.blend')),compress=True)
# Evaluate the editable modifiers with a single edge band for real-time use.
bpy.ops.object.select_all(action='SELECT')
for ob in list(scene.objects):
    bpy.context.view_layer.objects.active=ob
    ob.modifiers[0].segments=1
    bpy.ops.object.modifier_apply(modifier=ob.modifiers[0].name)
bpy.ops.object.join()
print("Web triangles",sum(len(f.vertices)-2 for f in bpy.context.object.data.polygons),flush=True)
# The viewer binds a shared atlas by material name; omit duplicate image payloads.
for m in materials:m.node_tree.nodes.clear();m.use_nodes=False
bpy.ops.export_scene.gltf(filepath=str(base/'public/models'/(name+'.glb')),export_format='GLB',export_materials='EXPORT',export_texcoords=True,export_normals=True,export_yup=True,export_vertex_color='ACTIVE', export_draco_mesh_compression_enable=True,export_draco_position_quantization=14,export_draco_texcoord_quantization=13)
