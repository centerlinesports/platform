# MakeHuman (CC0) body -> our 18-bone rig, facing +X, arms and legs straight down, our joint lengths, feet as units.
import sys; sys.path.insert(0,'/tmp/hu')
from mhp import *
BM,BA=load('base.pack'); TM,TA=load('targets.pack')
D={k:(TA[k+'lo'].astype(np.uint16)|(TA[k+'hi'].astype(np.uint16)<<8)).astype(np.int16) for k in 'xyz'}
def target(n):
    o,c,s=TM['targets'][n]; ix=np.cumsum(TA['idx'][o:o+c].astype(np.int64))
    return ix,np.stack([(np.cumsum(D[k][o:o+c].astype(np.int64))&65535).astype(np.uint16).astype(np.int16) for k in 'xyz'],1)*s
def morph(w):
    P=BA['positions'].reshape(-1,3).astype(float).copy()
    for n,k in w.items():
        if k: i,d=target(n); np.add.at(P,i,d*k)
    return P
def macro(g,race,mus,wei,cup=.0,h=.0,prop=.5):
    w={}
    for r,k in race.items(): w[f'macrodetails/{r}-{g}-young']=k
    ms=('maxmuscle',(mus-.5)*2) if mus>.5 else ('minmuscle',(.5-mus)*2); ws=('maxweight',(wei-.5)*2) if wei>.5 else ('minweight',(.5-wei)*2)
    for m,mk in ((ms[0],ms[1]),('averagemuscle',1-ms[1])):
        for v,vk in ((ws[0],ws[1]),('averageweight',1-ws[1])):
            k=mk*vk
            if k<1e-6: continue
            w[f'macrodetails/universal-{g}-young-{m}-{v}']=k
            w[f'macrodetails/proportions/{g}-young-{m}-{v}-idealproportions']=k*prop
            if h: w[f'macrodetails/height/{g}-young-{m}-{v}-{"max" if h>0 else "min"}height']=k*abs(h)
            if g=='female' and cup:
                n=f'breast/female-young-{m}-{v}-mincup-maxfirmness'
                if n in TM['targets']: w[n]=k*cup
    for n in list(w):
        if n not in TM['targets']: print('missing',n); del w[n]
    return w
def joints(P): return {k:P[v].mean(0) for k,v in BM['joints'].items()}
BI={b['name']:i for i,b in enumerate(BM['bones'])}; NV=19158
W163=np.zeros((NV,163)); 
for v in range(NV):
    for k in range(BA['wOff'][v],BA['wOff'][v+1]): W163[v,BA['wBone'][k]]+=BA['wVal'][k]
W163/=np.maximum(W163.sum(1,keepdims=True),1e-9)
def rot(ax,a):
    ax=ax/np.linalg.norm(ax); K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]); return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
def arc(a,b):
    a=a/np.linalg.norm(a); b=b/np.linalg.norm(b); c=np.cross(a,b); s=np.linalg.norm(c)
    return np.eye(3) if s<1e-9 else rot(c,np.arctan2(s,a@b))
def curl(P,J,deg=(24,30,22)):
    """relaxed fingers"""
    A={}; ch={}
    for b in BM['bones']: ch.setdefault(b['parent'],[]).append(b)
    def go(b,R,t):
        n=b['name']; hd=J[b['head']]; R2,t2=R,t
        if n.startswith('finger') and not n.startswith('finger1'):
            s=n[-1]; j=int(n[8]); f=int(n[6]); dirv=J[b['tail']]-hd
            across=J[f'finger5-1.{s}____head']-J[f'finger2-1.{s}____head']
            pal=np.cross(across,dirv)  # out of the palm or the back
            q=rot(across,np.radians(deg[j-1]*(1+.12*(f-2)))*(1 if s=='L' else 1))
            # curl toward the palm: the thumb side tells which way that is
            th=J[f'finger1-3.{s}____head']-J[f'wrist.{s}____head']; side=np.sign((q@dirv-dirv)@th*1.0)
            pl=SIGN[s]; q=rot(across,pl*np.radians(deg[j-1]*(.9+.12*(f-2))))
            R2=R@q; t2=t+R@(hd-q@hd)
        A[n]=(R2,t2)
        for c in ch.get(n,[]): go(c,R2,t2)
    for b in ch[None]: go(b,np.eye(3),np.zeros(3))
    M=np.stack([np.concatenate([A[b['name']][0],A[b['name']][1][:,None]],1) for b in BM['bones']]) # 163,3,4
    T=np.einsum('vb,bij->vij',W163,M); return np.einsum('vij,vj->vi',T[:,:,:3],P)+T[:,:,3]
SIGN={'L':1,'R':-1}
BONES=['root','hipL','kneeL','ankleL','hipR','kneeR','ankleR','spine','chest','neck','head','shL','elL','handL','shR','elR','handR','tail']
PAR=dict(root=None,hipL='root',kneeL='hipL',ankleL='kneeL',hipR='root',kneeR='hipR',ankleR='kneeR',spine='root',chest='spine',neck='chest',head='neck',shL='chest',elL='shL',handL='elL',shR='chest',elR='shR',handR='elR',tail='head')
BX={n:i for i,n in enumerate(BONES)}
def mapb(n):
    s=n[-1] if n[-2:] in('.L','.R') else ''; b=n[:-2] if s else n
    if b in('root','pelvis','spine05','spine04'): return {'spine':1}
    if b=='spine03': return {'spine':.5,'chest':.5}
    if b in('spine02','spine01','breast','clavicle'): return {'chest':1}
    if b=='shoulder01': return {'chest':.5,'sh'+s:.5}
    if b.startswith('upperarm'): return {'sh'+s:1}
    if b.startswith('lowerarm'): return {'el'+s:1}
    if b.startswith(('wrist','finger','metacarpal')): return {'hand'+s:1}
    if b.startswith('upperleg'): return {'hip'+s:1}
    if b.startswith('lowerleg'): return {'knee'+s:1}
    if b.startswith(('foot','toe')): return {'ankle'+s:1}
    if b in('neck01','neck02'): return {'neck':1}
    if b=='neck03': return {'neck':.5,'head':.5}
    return {'head':1}
MAP=np.zeros((163,18))
for b,i in BI.items():
    for k,v in mapb(b).items(): MAP[i,BX[k]]=v
W18=W163@MAP
HIP,THIGH,SHIN=3.12,1.45,1.45
class Fit:
    """turns points in MakeHuman space (dm, facing +z) into our space, given 18-bone weights"""
    def __init__(s,P,shz=None):
        J=joints(P); C=np.array([[0,0,1],[0,1,0],[-1,0,0]],float); s.C=C; Q=P@C.T; body=BA['regions']!=255; J={k:C@v for k,v in J.items()}
        top,bot=Q[body][:,1].max(),Q[body][:,1].min(); s.s=S=6.12/(top-bot); s.height=top-bot
        hipy=(J['upperleg01.L____head'][1]); ny=J['neck01____head'][1]; sx=(J['upperarm01.L____head'][0]+J['upperarm01.R____head'][0])/2
        s.shZ=shz or S*abs(J['upperarm01.L____head'][2]); s.hipZ=.3
        ky=(5.16-HIP)/(ny-hipy); A={}
        cx=J['neck01____head'][0]*.35+sx*.65
        tor=(np.diag([S,ky,S]),np.array([-cx*S-.02,HIP-ky*hipy,0])); A['root']=A['spine']=A['chest']=tor
        hd=J['head____head']; nk=np.array([hd[0]*S,0,0]); hp=tor[0]@J['neck01____head']+tor[1]+ (hd-J['neck01____head'])*S
        A['head']=A['tail']=(np.eye(3)*S,hp-S*hd); s.headj=hp
        nb=J['neck01____head']; A['neck']=(np.eye(3)*S,tor[0]@nb+tor[1]-S*nb)
        def seg(a,b,ta,tb,c=1,yaw=np.eye(3)):
            d=b-a; L=np.linalg.norm(d); R=arc(d,tb-ta); u=(tb-ta)/np.linalg.norm(tb-ta); k=np.linalg.norm(tb-ta)/L
            M=(np.eye(3)*S*c+np.outer(u,u)*(k-S*c))@yaw@R; return M,ta-M@a
        for q,z in (('L',-1),('R',1)):
            h,k,f=[J[f'{n}.{q}____head'] for n in('upperleg01','lowerleg01','foot')]
            sole=Q[body&(W18[:,BX['ankle'+q]]>.5)][:,1].min(); an=(f[1]-sole)*S+.045
            hz=np.array([0,HIP,z*.3]); kz=np.array([.01,HIP-THIGH,z*.3]); az=np.array([-.03,an,z*.3])
            A['hip'+q]=seg(h,k,hz+[tor[0][0,0]*h[0]+tor[1][0],0,0],kz); A['knee'+q]=seg(k,f,kz,az)
            tj=J[f'toe2-1.{q}____head']-f; y=np.arctan2(tj[2],tj[0]); Y=rot(np.array([0,1,0.]),y-z*-.07); M=Y*S; A['ankle'+q]=(M,az-M@f)
            a,e,w=[J[f'{n}.{q}____head'] for n in('upperarm01','lowerarm01','wrist')]; m=J[f'finger3-1.{q}____head']
            a0=np.array([0,5.09,z*s.shZ]); e0=np.array([0,4.04,z*s.shZ]); w0=np.array([.02,3.16,z*s.shZ])
            A['sh'+q]=seg(a,e,a0,e0); A['el'+q]=seg(e,w,e0,w0)
            # the palm: arm rotation, then turned so it faces the thigh
            R=arc(m-w,np.array([.03,-1,0])); ac=R@(J[f'finger5-1.{q}____head']-J[f'finger2-1.{q}____head']); yw=np.arctan2(ac[2],ac[0]); 
            want=np.pi-0.35*z; T=rot(np.array([0,1,0.]),yw-want); M=T@R*S; A['hand'+q]=(M,w0-M@w); s.tw=yw
            # twist the forearm with it (half at the elbow end is left to the blend)
            Ma,ta=A['el'+q]; T2=rot(np.array([0,1,0.]),(yw-want)); A['tw'+q]=(yw-want)
        s.A=A; s.M=np.stack([np.concatenate([A[b][0],A[b][1][:,None]],1) for b in BONES]); s.J=J
    def __call__(s,P,W):
        Q=P@s.C.T; T=np.einsum('vb,bij->vij',W,s.M); R=np.einsum('vij,vj->vi',T[:,:,:3],Q)+T[:,:,3]
        # forearm twist grows from the elbow to the wrist
        for q,z in (('L',-1),('R',1)):
            a=s.A['tw'+q]; a=(a+np.pi)%(2*np.pi)-np.pi; w=W[:,BX['el'+q]]*np.clip((4.04-R[:,1])/.88,0,1); t=a*w; c,n=np.cos(t),np.sin(t); x=R[:,0].copy(); zz=R[:,2]-z*s.shZ; m=w>0
            R[m,0]=(c*x+n*zz)[m]; R[m,2]=(z*s.shZ-n*x+c*zz)[m]
        return R
def tris(fv):
    f=fv.reshape(-1,4); return f
def proxy(name,P):
    m,a=load('proxies/'+name+'.pack'); r=a['refs'].reshape(-1,3); w=a['weights'].reshape(-1,3); o=a['offsets'].reshape(-1,3).astype(float)
    sc=np.array([abs(P[i,k]-P[j,k])/d for k,(i,j,d) in enumerate(m['scale'])]) if m.get('scale') else np.ones(3)
    V=np.einsum('vk,vkj->vj',w,P[r])+o*sc; W=np.einsum('vk,vkj->vj',w,W18[r]); W=np.clip(W,0,None); W/=W.sum(1,keepdims=True)
    fs=a['faceSizes']; F=[];U=[];i=0
    fvv,fu=a['faceVerts'],a['faceUVs']
    if len(fvv)==4*len(fs): F=fvv.reshape(-1,4); U=fu.reshape(-1,4)
    return m,V,W,F.astype(int),U.astype(int),a['uvs'].reshape(-1,2),fs
def triangulate(F,U,fs=None):
    q=F[:,3]!=F[:,2] if fs is None else fs==4
    T=np.concatenate([F[:,[0,1,2]],F[q][:,[0,2,3]]]); V=np.concatenate([U[:,[0,1,2]],U[q][:,[0,2,3]]]); return T,V
def weld(T,V,uvs,*attrs):
    """triangles with separate position and uv indices -> one index; attrs are per position"""
    k=T.reshape(-1).astype(np.int64)*1000000+V.reshape(-1); u,inv=np.unique(k,return_inverse=True); vi=u//1000000; ui=u%1000000
    return inv.reshape(-1,3),uvs[ui],[a[vi] for a in attrs],vi
def normals(P,T):
    n=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); N=np.zeros_like(P)
    for k in range(3): np.add.at(N,T[:,k],n)
    return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
