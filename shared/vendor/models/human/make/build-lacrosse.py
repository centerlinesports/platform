# Makes human-soccer-m.glb / -w.glb: real human bodies (MakeHuman's CC0 data) in our own soccer kit, on our rig.
from human import *; import glb
import os; SUB=os.environ.get('SUB')
PART=dict(cloth=0,skin=1,shoe=3,sole=4,accent=5,sock=6,glove=7,dark=10,band=16,shorts=28,white=12,sleeve=17,padcap=22,pants=27,collar=60)
sm=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
ga=lambda x,m,s:np.exp(-((x-m)**2)/(2*s*s))
class Mesh:
    """triangles over positions, 18 weights and named per-point values"""
    def __init__(s,T,P,W,**a): s.T,s.P,s.W,s.a=T,P,W,a; s.clean()
    def clean(s):
        u,i=np.unique(s.T.reshape(-1),return_inverse=True); s.T=i.reshape(-1,3); s.P=s.P[u]; s.W=s.W[u]; s.a={k:v[u] for k,v in s.a.items()}; return s
    def add(s,i,j,t):
        t=np.asarray(t)[:,None]; n=len(s.P); mix=lambda v:np.concatenate([v,(v[i].T*(1-t[:,0])+v[j].T*t[:,0]).T]); s.P=mix(s.P); s.W=mix(s.W); s.a={k:mix(v.astype(float)) for k,v in s.a.items()}; return n
    def edges(s):
        E=np.sort(np.concatenate([s.T[:,[0,1]],s.T[:,[1,2]],s.T[:,[2,0]]]),1); return np.unique(E,axis=0,return_inverse=True)
    def subdiv(s):
        E,inv=s.edges(); inv=inv.reshape(3,-1); n=s.add(E[:,0],E[:,1],np.full(len(E),.5)); a,b,c=s.T.T; ab,bc,ca=n+inv; s.T=np.concatenate([np.stack(x,1) for x in((a,ab,ca),(ab,b,bc),(ca,bc,c),(ab,bc,ca))]); return s
    def split(s,f,keep=None):
        """cut along f=0; keep=1 drops the part below. Sets s.side for the triangles."""
        f=np.where(np.abs(f)<1e-4,1e-4,f); E,inv=s.edges(); inv=inv.reshape(3,-1); fa,fb=f[E[:,0]],f[E[:,1]]; x=fa*fb<0; new=np.full(len(E),-1); k=np.where(x)[0]; n=s.add(E[k,0],E[k,1],fa[k]/(fa[k]-fb[k])); new[k]=n+np.arange(len(k)); out=[];sd=[]
        for t in range(len(s.T)):
            v=s.T[t]; m=[new[inv[0,t]],new[inv[1,t]],new[inv[2,t]]]; g=f[v]>0
            if g.all() or not g.any(): out.append(v); sd.append(g[0]); continue
            r=0 if g[0]!=g[1] and g[0]!=g[2] else 1 if g[1]!=g[0] and g[1]!=g[2] else 2; a,b,c=v[r],v[(r+1)%3],v[(r+2)%3]; ab,ca=m[r],m[(r+2)%3]
            out+= [(a,ab,ca),(ab,b,c),(ab,c,ca)]; sd+=[g[r],not g[r],not g[r]]
        s.T=np.array(out); sd=np.array(sd)
        if keep is not None: s.T=s.T[sd==bool(keep)]; s.clean(); return s
        s.side=sd; return s
    def bnd(s):
        """boundary edges, directed as in their triangle"""
        D=np.concatenate([s.T[:,[0,1]],s.T[:,[1,2]],s.T[:,[2,0]]]); k=np.sort(D,1); _,i,c=np.unique(k,axis=0,return_inverse=True,return_counts=True); return D[c[i.reshape(-1)]==1]
    def smooth(s,n,w=.5,fix=None):
        E,_=s.edges(); d=np.zeros(len(s.P)); np.add.at(d,E[:,0],1); np.add.at(d,E[:,1],1); b=np.zeros(len(s.P),bool); b[s.bnd().reshape(-1)]=1; k=~b if fix is None else ~(b|fix)
        for _ in range(n):
            A=np.zeros_like(s.P); np.add.at(A,E[:,0],s.P[E[:,1]]); np.add.at(A,E[:,1],s.P[E[:,0]]); s.P[k]+=w*(A/d[:,None]-s.P)[k]
        return s
    def lip(s,sel,steps):
        """grow the open edge whose points satisfy sel: steps is a list of functions P->new P (from the edge)"""
        B=s.bnd(); B=B[sel(s.P[B[:,0]])&sel(s.P[B[:,1]])]
        if not len(B): return s
        u,i=np.unique(B.reshape(-1),return_inverse=True); i=i.reshape(-1,2); prev=u; base=s.P[u].copy()
        for g in steps:
            n=len(s.P); s.P=np.concatenate([s.P,g(base)]); s.W=np.concatenate([s.W,s.W[u]]); s.a={k:np.concatenate([v,v[u]]) for k,v in s.a.items()}; cur=n+np.arange(len(u)); a,b=i.T
            s.T=np.concatenate([s.T,np.stack([prev[b],prev[a],cur[a]],1),np.stack([prev[b],cur[a],cur[b]],1)]); prev=cur
        return s
def hull(P,cx,cz,ys,h=.05,n=72):
    """how far out a tight wrap around the points reaches, per height and angle, about the axis (cx,cz)"""
    a=np.arange(n)*2*np.pi/n; D=np.stack([np.cos(a),np.sin(a)],1); R=np.zeros((len(ys),n)); dd=(a[:,None]-a[None]+np.pi)%(2*np.pi)-np.pi; c=np.cos(dd); c[np.abs(dd)>1.25]=0
    for i,y in enumerate(ys):
        q=P[np.abs(P[:,1]-y)<h][:,[0,2]]-[cx,cz]
        if len(q)<3: R[i]=np.nan; continue
        s=(q@D.T).max(0); R[i]=np.where(c>0,s[None]/np.where(c>0,c,1),9).min(1)
    for i in range(len(ys)):
        if np.isnan(R[i,0]): j=np.where(~np.isnan(R[:,0]))[0]; R[i]=R[j[np.argmin(abs(j-i))]]
    return R
def look(R,ys,y,a):
    n=R.shape[1]; i=np.clip((y-ys[0])/(ys[1]-ys[0]),0,len(ys)-1.001); j=(a%(2*np.pi))/(2*np.pi)*n; i0=i.astype(int); j0=j.astype(int)%n; fi=i-i0; fj=j-np.floor(j); j1=(j0+1)%n
    return (R[i0,j0]*(1-fj)+R[i0,j1]*fj)*(1-fi)+(R[i0+1,j0]*(1-fj)+R[i0+1,j1]*fj)*fi
def blur(R,ky,ka):
    for _ in range(ky): R=np.concatenate([R[:1],(R[:-2]+2*R[1:-1]+R[2:])/4,R[-1:]])
    for _ in range(ka): R=(np.roll(R,1,1)+2*R+np.roll(R,-1,1))/4
    return R
def hang(R,ys,k):
    """cloth falls from the widest point above: it comes back in by k at most per foot"""
    d=ys[1]-ys[0]
    for i in range(len(ys)-2,-1,-1): R[i]=np.maximum(R[i],R[i+1]-k*d)
    return R
around=lambda a:1-(a%(2*np.pi))/(2*np.pi)
LU={'L':0,'R':.375}
def slope(Q,h=W18[:,BX['head']]+W18[:,BX['neck']]*0):
    """shoulders that fall away from the neck, as they do with the arms down (the source stands with arms out)"""
    y=Q[:,1]; z=np.abs(Q[:,2]); x=Q[:,0]; top=5.27-.42*np.clip(z-.24,0,None)-1.4*np.clip(z-.52,0,None)**1.6-.35*(x+.03)**2*4; k=.045; c=-k*np.log(np.exp(-np.clip((y-top)/k,-30,30))+1)+y-0 # soft minimum of y and the line
    c=y-k*np.log1p(np.exp(np.clip((y-top)/k,-40,40))); w=sm(.2,.3,z)*sm(4.5,4.75,y)*(1-np.clip(h*4,0,1)); Q=Q.copy(); Q[:,1]=y+(c-y)*w; return Q
def rest(Z):
    bp={'root':[0,0,0],'spine':[0,3.12,0],'chest':[0,4.12,0],'neck':[0,5.16,0],'head':[0,5.35,0],'tail':[-.36,5.95,0]}
    for s_,z in(('L',-1),('R',1)): bp.update({'hip'+s_:[0,3.12,.3*z],'knee'+s_:[0,1.67,.3*z],'ankle'+s_:[0,.22,.3*z],'sh'+s_:[0,5.09,Z*z],'el'+s_:[0,4.04,Z*z],'hand'+s_:[0,3.16,Z*z]})
    return {k:np.array(v,float) for k,v in bp.items()}
def thumb(P0,J,deg):
    """a fist around a shaft: fingers curled by human.py's curl, then the thumb laid across the first finger. Also returns the middle of the hole, per side"""
    P=curl(P0,J,deg); hole={}; B={b['name']:b for b in BM['bones']}
    # where the bones went: fit each one's rotation from its own points
    def moved(n,pt):
        w=W163[:,BI[n]]>.9; a,b=P0[w],P[w]; ca,cb=a.mean(0),b.mean(0); u,_,v=np.linalg.svd((a-ca).T@(b-cb)); d=np.sign(np.linalg.det(v.T@u.T)); R=v.T@np.diag([1,1,d])@u.T; return R@(pt-ca)+cb
    for s in 'LR':
        q=lambda n,e:J[B[f'finger{n}.{s}'][e]]; mid=[]
        for f in (2,3,4): k=[moved(f'finger{f}-1.{s}',q(f'{f}-1','head')),moved(f'finger{f}-2.{s}',q(f'{f}-2','head')),moved(f'finger{f}-3.{s}',q(f'{f}-3','head')),moved(f'finger{f}-3.{s}',q(f'{f}-3','tail'))]; mid.append(np.mean(k,0))
        c=np.mean(mid,0); hole[s]=c; k=[moved(f'finger2-2.{s}',q('2-2','head')),moved(f'finger2-3.{s}',q('2-3','head'))]; out=(k[0]+k[1])/2-mid[0]; goal=(k[0]+k[1])/2+out/np.linalg.norm(out)*.13
        up=(mid[0]-mid[2]); up/=np.linalg.norm(up); goal=goal+up*.12
        a,b,t=q('1-2','head'),q('1-3','head'),q('1-3','tail'); R1=arc(b-a,(goal-a)*.6+(b-a)*.4); b2=a+R1@(b-a); t2=a+R1@(t-a); R2=arc(t2-b2,goal-b2)
        w2,w3=W163[:,BI[f'finger1-2.{s}']],W163[:,BI[f'finger1-3.{s}']]; f1=(P0-a)@R1.T+a; f2=(f1-b2)@R2.T+b2; P=P+(f1-P0)*w2[:,None]+(f2-P0)*w3[:,None]
    return P,hole
# helmet and goggles are moved from our model's head onto the human one: scale about our head's middle, then shift
FITH={'m':([.0,5.80,0],[.97,.92,.97],[.09,-.14,0]),'w':([.0,5.80,0],[.97,.92,.97],[.09,-.05,0])}
FITG={'w':([.0,5.765,0],[1,1,.97],[.075,-.06,0])}
def gear(pieces,bp,g,w):
    import rd; j,acc=rd.read(os.environ.get('LAX','athlete-lacrosse.glb')); at=j['meshes'][0]['primitives'][0]; I=acc(at['indices'])[:,0].astype(int).reshape(-1,3); at=at['attributes']
    P,N,uv,Jt,Wt,pt=[acc(at[k]) for k in('POSITION','NORMAL','TEXCOORD_0','JOINTS_0','WEIGHTS_0','_PART')]; pt=np.round(pt[:,0]*(255 if pt.max()<=1 else 1)).astype(int); sk=j['skins'][0]; names=[j['nodes'][i]['name'] for i in sk['joints']]; ib=acc(sk['inverseBindMatrices'])
    W=np.zeros((len(P),18)); sh=np.zeros_like(P); Wt=Wt/Wt.sum(1,keepdims=True)
    for k in range(4):
        for b,n in enumerate(names):
            m=Jt[:,k]==b
            if m.any(): W[m,BX[n]]+=Wt[m,k]; sh[m]+=Wt[m,k][:,None]*(bp[n]+ib[b,12:15])
    print('arm shift',np.abs(sh[pt==7]).max(0)); P=P+sh
    want=[8,9,10,12,45,49,50,52,53,7,47,48,44]+([40,41,42,43,46] if w else [])
    for v in want:
        t=I[(pt[I]==v).all(1)]
        if v in(10,12): t=t[P[t][:,:,1].mean(1)>5]
        u,i=np.unique(t.reshape(-1),return_inverse=True); q=P[u].copy()
        if v in(8,9,10,12,45,49,50,52,53,42,43): c,s,d=[np.array(a,float) for a in (FITG if v in(42,43) else FITH)[g]]; q=(q-c)*s+c+d
        if v==44: z=np.where(q[:,2]>0,1,-1)*bp['shR'][2]; q=np.stack([q[:,0]*.88,4.02+(q[:,1]-4.04)*.8,z+(q[:,2]-z)*.88],1) # below the sleeve, close to a real arm
        if v==41: c=np.where(q[:,1]>2.5,0,np.sign(q[:,2])*.22); k=np.where(q[:,1]>2.5,.78,.84); q=np.stack([-.03+(q[:,0]+.03)*k,q[:,1],c+(q[:,2]-c)*k],1)
        pieces.append((q,N[u],uv[u],np.full(len(u),v),W[u],i.reshape(-1,3)))
def build(g):
    w=g=='w'; G='female' if w else 'male'; mac=lambda r:macro(G,r,.6 if w else .74,.44 if w else .45,cup=.55,h=0)
    P0=morph(mac({'caucasian':1})); J0=joints(P0); P,HO=thumb(P0,J0,(70,88,60)); F=Fit(P,shz=.535 if w else .6); Q=slope(F(P,W18)); body=BA['regions']!=255; reg=BA['regions']; Z=F.shZ
    fv=BA['faceVerts'].reshape(-1,4).astype(int); fu=BA['faceUVs'].reshape(-1,4).astype(int); uv0=BA['uvs'].reshape(-1,2).copy(); uv0[:,1]=1-uv0[:,1]
    ok=body[fv[:,0]]; T,V=triangulate(fv[ok],fu[ok]); wt=lambda *b:sum(W18[:,BX[k]] for k in b); arm=wt('shL','shR','elL','elR','handL','handR'); hd=wt('head'); NB=normals(Q,T)
    for q in 'LR': h=HO[q]@F.C.T; M_=F.M[BX['hand'+q]]; h=M_[:,:3]@h+M_[:,3]; print(g,'hole',q,(h-[0,3.16,Z*(-1 if q=='L' else 1)]).round(3))
    # other faces: only the head changes
    races=['african','asian']; dP={}
    for r in races:
        Pr=morph(mac({r:1})); Jr=joints(Pr); d=(Pr-Jr['head____head'])-(P0-J0['head____head']); m=np.clip(wt('head')*1.0,0,1)[:,None]; dP[r]=(P0+d*m,)
    QR={r:slope(F(np.where(W18[:,[BX['head']]]>0,dP[r][0],P),W18)) for r in races}
    inner=np.zeros(NV,bool); out={}
    # ---- shirt ----
    ysT=np.arange(2.5,5.45,.05); tor=body&(arm<.3)&(hd<.2)&(wt('hipL','hipR')<.97); RT=hull(Q[tor],0,0,ysT); raw=RT.copy(); RT=RT+np.interp(ysT,[2.6,3.0,3.6,4.3,4.8,5.1],[.04,.045,.055,.045,.03,.012])[:,None]; RT=hang(RT,ysT,.34 if w else .26)
    pel=body&(arm<.2)&(Q[:,1]>2.3)&(Q[:,1]<3.7); RP=blur(hang(hull(Q[pel],0,0,ysT)+.04,ysT,.05),2,2); RT=blur(np.maximum(RT,RP+np.interp(ysT,[3.2,3.35,3.5],[.02,.02,-9])[:,None]),2,2)
    m=Mesh(T[(~np.isin(reg[T],(6,9)).any(1))],Q.copy(),W18.copy(),arm=arm,hd=hd,z0=Q[:,2].copy(),nx=NB[:,0],ny=NB[:,1],nz=NB[:,2]); 
    m.split(m.P[:,1]-3.0+5*(m.a['arm']>.5),1); m.split(5.215-.0*m.P[:,2]-.30*(m.P[:,0]-.0)-1.15*np.maximum(0,np.abs(m.P[:,2])-.16)*0-m.P[:,1]+.9*np.maximum(0,np.abs(m.P[:,2])-.2),1)
    for z in(-1,1): m.split(np.where((m.P[:,2]*z>0)&(m.a['arm']>.3),m.P[:,1]-3.17,1),1)
    m.smooth(1,.3)
    ym=np.arange(3.0,5.4,.05)
    def drape(m,long):
        P=m.P; n=np.stack([m.a[k] for k in('nx','ny','nz')],1); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9; A_=m.a['arm']; y=P[:,1]
        a=np.arctan2(P[:,2],P[:,0]); r=np.hypot(P[:,0],P[:,2]); wT=(1-sm(.05,.45,A_))*(1-sm(4.7,5.0,y)); R=look(RT,ysT,y,a); rn=r+(np.maximum(R,r+.02)-r)*wT
        thin=P+n*(.022+.012*sm(5.2,4.8,y))[:,None]; Pt=np.stack([rn*np.cos(a),y,rn*np.sin(a)],1); out_=thin*(1-wT[:,None])+Pt*wT[:,None]
        for q,z in(('L',-1),('R',1)):
            am=body&(wt('sh'+q,'el'+q)>.75)&(Q[:,1]<4.9); RA=hull(Q[am],0,z*Z,ym,n=48); e=np.interp(ym,[3.1,3.25,4.0,4.35,4.8,5.0],[.018,.03,.05,.055,.05,.03] if long else [.06,.06,.06,.07 if not w else .055,.03,.01]); RA=blur(hang(RA+e[:,None],ym,.05 if not long else .22),2,2)
            s_=(P[:,2]*z>0); dz=P[:,2]-z*Z; aa=np.arctan2(dz,P[:,0]); rr=np.hypot(P[:,0],dz); wA=sm(.55,.95,A_)*(1-sm(4.72,4.98,y))*s_; Rr=look(RA,ym,y,aa); rq=rr+(np.maximum(Rr,rr+.015)-rr)
            Pa=np.stack([rq*np.cos(aa),y,z*Z+rq*np.sin(aa)],1); out_=out_*(1-wA[:,None])+Pa*wA[:,None]
        m.P=out_
        return m
    def folds(P,a,A_,seed,amp=1):
        y=P[:,1]; b=lambda x,c,s:ga(x,c,s); d=np.abs((a+np.pi)%(2*np.pi)-np.pi)
        f=.014*np.sin(a*5+y*3.1+seed)*b(y,3.15,.3)+.012*np.sin(a*8-y*7+seed)*b(y,3.6,.3)+.016*np.sin(d*5-y*10)*b(y,4.45,.3)*sm(.7,1.4,d)+.008*np.sin(a*13+y*5)*b(y,3.0,.25); return amp*f*(1-sm(.1,.5,A_))
    import copy
    def shirt(long):
        s=copy.deepcopy(m); (long or SUB) and None or (0 if long or not SUB else s.subdiv()); s.a['y0']=s.P[:,1].copy(); hem=3.2 if long else (4.36 if w else 4.32); s.split(np.where(s.a['arm']>.5,s.P[:,1]-hem,1),1); drape(s,long); s.smooth(6 if not long else 4,.5)
        a=np.arctan2(s.P[:,2],s.P[:,0]); s.a['a0']=a; r=1+folds(s.P,a,s.a['arm'],.6)/np.maximum(.2,np.hypot(s.P[:,0],s.P[:,2])); s.P[:,0]*=r; s.P[:,2]*=r
        y=s.P[:,1]; f=s.a['arm']>.6; amp=.012 if not long else .016
        for z in(-1,1):
            k=f&(s.P[:,2]*z>0); aa=np.arctan2(s.P[:,2]-z*Z,s.P[:,0]); q=1+amp*np.sin(aa*4+y*(14 if long else 9)+z)*sm(4.95,4.6,y)*sm(3.2,3.4,y)/.2; s.P[k,0]=(s.P[:,0]*q)[k]; s.P[k,2]=(z*Z+(s.P[:,2]-z*Z)*q)[k]
        H=2.84 if not w else 2.9
        def down(y,k): return lambda p:np.stack([p[:,0]*k+.012*np.sin(np.arctan2(p[:,2],p[:,0])*5+y*3.1+.6)*0,np.full(len(p),y),p[:,2]*k],1)
        s.lip(lambda p:p[:,1]<3.02,[down(2.95,1.002),down(H,1.004),down(H-.004,.975),down(H+.05,.97)])
        for z in(-1,1): s.lip(lambda p,z=z:(np.abs(p[:,1]-hem)<.03)&(p[:,2]*z>.3)&(p[:,1]>3.1),[lambda p,k=k,dy=dy,z=z:np.stack([p[:,0]*k,p[:,1]+dy,z*Z+(p[:,2]-z*Z)*k],1) for k,dy in((1.0,-.015),(.93,-.018),(.9,.05))])
        W=s.W; l=.25*(1-sm(2.78,3.05,s.P[:,1])); 
        for q,z in(('L',-1),('R',1)): sd=np.clip(.5+s.P[:,2]*z/.3,0,1)*l; W[:,BX['spine']]-=sd; W[:,BX['hip'+q]]+=sd
        hipw=W[:,BX['hipL']]+W[:,BX['hipR']]; ex=np.maximum(0,hipw-.3); sc=np.where(hipw>.3,.3/np.maximum(hipw,1e-9),1); W[:,BX['hipL']]*=sc; W[:,BX['hipR']]*=sc; W[:,BX['spine']]+=ex; s.W=np.clip(W,0,None); s.W/=s.W.sum(1,keepdims=True)
        return s
    pieces=[] # P,N,uv,part,W,T
    def emit(mesh,N,T,uvf,part):
        """uvf(tri points index)-> uv per corner"""
        uv=uvf(T); k=np.concatenate([T.reshape(-1,1).astype(float),np.round(uv.reshape(-1,2),5)],1); u,ix,inv=np.unique(k,axis=0,return_index=True,return_inverse=True); vi=u[:,0].astype(int); pieces.append((mesh.P[vi],N[vi],u[:,1:],np.full(len(vi),PART[part]),mesh.W[vi],inv.reshape(-1,3)))
    def cyl(mesh,cz,u0,uw,vf):
        def f(T):
            p=mesh.P[T]; a=np.arctan2(p[:,:,2]-cz,p[:,:,0]); c=p.mean(1); ac=np.arctan2(c[:,2]-cz,c[:,0])[:,None]; a=ac+((a-ac+np.pi)%(2*np.pi)-np.pi); base=np.floor(ac/(2*np.pi)); a=np.clip(a-base*2*np.pi,0,2*np.pi) # clipped at the front seam
            return np.stack([u0+(1-a/(2*np.pi))*uw,np.broadcast_to(vf(p[:,:,1]),a.shape)],2)
        return f
    def seam(mesh,cz,cond=None):
        """a clean cut down the front, where the texture starts and ends"""
        p=mesh.P; f=np.where((p[:,0]>0)&(cond(p) if cond else True),p[:,2]-cz,1.); f=np.where((p[:,0]>0)&(cond(p) if cond else True),f,np.where(p[:,2]-cz>=0,1,-1)*1.0); 
        # only cut triangles in front: elsewhere treat as one side
        keep=(p[mesh.T][:,:,0].mean(1)>0); rest=mesh.T[~keep]; full=mesh.T; mesh.T=full[keep]; 
        f2=p[:,2]-cz; mesh.split(f2); mesh.T=np.concatenate([mesh.T,rest]); return mesh
    for long in(False,True):
        s=shirt(long); s.smooth(1,.25); seam(s,0); 
        for z in(-1,1): 
            pass
        s.split(.5-s.a['arm']); sd=s.side; N=normals(s.P,s.T); 
        if not long: emit(s,N,s.T[sd],cyl(s,0,0,.75,lambda y:np.clip((5.31-y)/2.53,0,1)*.46),'cloth'); SH=s; NS=N; shT=s.T[sd]
        bot=3.18 if long else 4.28
        for q,z in(('L',-1),('R',1)):
            t=s.T[(~sd)&(s.P[s.T].mean(1)[:,2]*z>0)]; mm=Mesh(t.copy(),s.P,s.W,nx=N[:,0],ny=N[:,1],nz=N[:,2]); seam(mm,z*Z); emit(mm,np.stack([mm.a[k] for k in('nx','ny','nz')],1),mm.T,cyl(mm,z*Z,LU[q],.375,lambda y:.48+.12*np.clip((5.21-y)/(5.21-bot),0,1)),'sleeve' if long else 'padcap')
    # ---- collar: a ribbed band standing on the neck opening ----
    mc=Mesh(shT.copy(),SH.P,SH.W); neck=lambda p:(p[:,1]>4.95)&(np.hypot(p[:,0],p[:,2])<.42); B=mc.bnd(); B=B[neck(mc.P[B[:,0]])&neck(mc.P[B[:,1]])]; u,i=np.unique(B.reshape(-1),return_inverse=True); i=i.reshape(-1,2); b=mc.P[u]; c=b.mean(0); d=b-c; d[:,1]=0; d/=np.linalg.norm(d,axis=1,keepdims=True)
    rows=[b+d*.008+[0,-.03,0],b+d*.011+[0,-.02,0],b+d*.0+[0,.012,0],b-d*.012+[0,.026,0],b-d*.024+[0,.02,0],b-d*.024+[0,-.03,0]]; n=len(u); Pc=np.concatenate(rows); Tc=[]
    for r in range(len(rows)-1): Tc+=[np.stack([i[:,1]+r*n,i[:,0]+r*n,i[:,0]+(r+1)*n],1),np.stack([i[:,1]+r*n,i[:,0]+(r+1)*n,i[:,1]+(r+1)*n],1)]
    Tc=np.concatenate(Tc); C=Mesh(Tc,Pc,np.tile(mc.W[u],(len(rows),1))); emit(C,normals(C.P,C.T),C.T,lambda T:np.full(T.shape+(2,),.985),'collar')
    # ---- shorts and the coach's long pants ----
    ysL=np.arange(.2,3.35,.05); 
    def bottoms(hem,ease,long):
        s=Mesh(T[(~np.isin(reg[T],(5,6)).any(1))],Q.copy(),W18.copy(),arm=arm,z0=Q[:,2].copy()); s.split(np.where(s.a['arm']<.3,3.3-s.P[:,1],-1),1); s.split(s.P[:,1]-hem,1)
        if not long and SUB: s.subdiv()
        P=s.P; y=P[:,1]; sg=np.where(s.a['z0']>=0,1,-1); res=P.copy()
        a=np.arctan2(P[:,2],P[:,0]); r=np.hypot(P[:,0],P[:,2]); rp=np.maximum(look(RP,ysT,y,a),r); PP=np.stack([rp*np.cos(a),y,rp*np.sin(a)],1); PL=P.copy(); cr=2.86
        for q,z in(('L',-1),('R',1)):
            lg=body&(wt('hip'+q,'knee'+q)>.5)&(Q[:,2]*z>0)&(arm<.1); R=hull(Q[lg],0,z*.3,ysL,n=60); R=blur(hang(R+np.interp(ysL,ease[0],ease[1])[:,None],ysL,.02 if not long else .16),2,2); k=sg==z; dz=P[:,2]-z*.3; aa=np.arctan2(dz,P[:,0]); rr=np.hypot(P[:,0],dz); rn=np.maximum(look(R,ysL,y,aa),rr+.01)
            f=.02*np.sin(aa*5+z+y*3)*sm(2.75,2.1,y)+.012*np.sin(aa*9-y*5)*sm(2.8,2.3,y) if not long else .016*np.sin(aa*3+y*13)*(ga(y,1.6,.3)+ga(y,.45,.2))+.012*np.sin(aa*5-y*6)*sm(2.8,2.2,y)
            rn=rn+f; q3=np.stack([rn*np.cos(aa),y,z*.3+rn*np.sin(aa)],1); q3[:,2]=np.where(z*q3[:,2]<.012,z*.012,q3[:,2]); PL[k]=q3[k]
        t=sm(cr-.32,cr+.12,y)[:,None]; s.P=PL*(1-t)+PP*t; c0=np.abs(s.a['z0'])<1e-6; s.P[c0,2]=0; s.smooth(5,.5); tk=1-.13*sm(2.86,3.05,s.P[:,1]); s.P[:,0]*=tk; s.P[:,2]*=tk
        for z in(-1,1): s.lip(lambda p,z=z:(np.abs(p[:,1]-hem)<.02)&(p[:,2]*z>=0),[lambda p,k=k,dy=dy,z=z:np.stack([p[:,0]*k,p[:,1]+dy,z*.3+(p[:,2]-z*.3)*k],1) for k,dy in((1.0,-.02),(.95,-.022),(.93,.06))])
        # loose cloth follows the thigh, a little less near the hips
        W=np.zeros_like(s.W); y=s.P[:,1]; l=1-sm(2.6,3.08,y); m_=np.clip(.5+np.abs(s.P[:,2])/.4,0,1)
        for q,z in(('L',-1),('R',1)):
            f=np.where(s.P[:,2]*z>=0,m_,1-m_)*l; kn=1-sm(1.5,1.85,y) if long else .05*(1-sm(2.05,2.3,y)); an=.35*(1-sm(.3,.5,y)); W[:,BX['hip'+q]]=f*(1-kn); W[:,BX['knee'+q]]=f*kn*(1-an); W[:,BX['ankle'+q]]=f*kn*an
        W[:,BX['spine']]=1-l; s.W=W; return s
    hs=2.0 if not w else 2.12
    s=bottoms(hs,([1.9,2.05,2.4,2.8,3.1],[.1,.1,.075,.05,.03] if not w else [.075,.075,.06,.045,.03]),False); seamY=2.72; s.split(s.P[:,1]-seamY); top=s.T[s.side]; low=s.T[~s.side]; N=normals(s.P,np.concatenate([top,low]))
    def nm(t): return Mesh(t.copy(),s.P,s.W,nx=N[:,0],ny=N[:,1],nz=N[:,2])
    def NN(m): return np.stack([m.a[k] for k in('nx','ny','nz')],1)
    a=nm(top); seam(a,0); emit(a,NN(a),a.T,cyl(a,0,0,.75,lambda y:.62+.04*np.clip((3.3-y)/(3.3-seamY),0,1)),'shorts')
    for q,z in(('L',-1),('R',1)): a=nm(low[s.P[low].mean(1)[:,2]*z>0]); seam(a,z*.3); emit(a,NN(a),a.T,cyl(a,z*.3,LU[q],.375,lambda y:.665+.155*np.clip((2.85-y)/(2.87-hs),0,1)),'shorts')
    s=bottoms(.3,([.2,.35,.7,1.3,2.0,2.8,3.1],[.02,.03,.035,.05,.06,.05,.03]),True); emit(s,normals(s.P,s.T),s.T,lambda T:np.full(T.shape+(2,),.985),'pants')
    # ---- socks over shin guards ----
    s=Mesh(T[(~np.isin(reg[T],(5,6)).any(1))],Q.copy(),W18.copy(),nx=NB[:,0],ny=NB[:,1],nz=NB[:,2]); top=1.50; s.split(np.where(s.P[:,1]<2,top-s.P[:,1],-1),1); s.split(s.P[:,1]-.2,1); s.smooth(2,.4); n=np.stack([s.a[k] for k in('nx','ny','nz')],1); n/=np.linalg.norm(n,axis=1,keepdims=True); y=s.P[:,1]
    for z in(-1,1):
        k=s.P[:,2]*z>0; lg=body&(Q[:,2]*z>0)&(Q[:,1]<2)&(arm<.1); R=blur(hull(Q[lg],0,z*.3,ysL,n=60),1,2); aa=np.arctan2(s.P[:,2]-z*.3,s.P[:,0]); rr=np.hypot(s.P[:,0],s.P[:,2]-z*.3); d=np.abs(aa); g_=.02/(1+(d/.75)**6)/(1+(np.abs(y-.88)/.34)**8); t=sm(1.38,1.42,y)*.012
        rn=rr*.5+np.maximum(rr,look(R,ysL,y,aa))*.5+.02+g_+t; f=sm(.35,.47,y); rn=rn*f+(rr*.97)*(1-f); s.P[k]=np.stack([rn*np.cos(aa),y,z*.3+rn*np.sin(aa)],1)[k]
    for z in(-1,1): s.lip(lambda p,z=z:(p[:,1]>top-.02)&(p[:,2]*z>0),[lambda p,z=z:np.stack([p[:,0]*.9,p[:,1]+.004,z*.3+(p[:,2]-z*.3)*.9],1),lambda p,z=z:np.stack([p[:,0]*.86,p[:,1]-.05,z*.3+(p[:,2]-z*.3)*.86],1)])
    N=normals(s.P,s.T)
    for q,z in(('L',-1),('R',1)): a=Mesh(s.T[s.P[s.T].mean(1)[:,2]*z>0].copy(),s.P,s.W,nx=N[:,0],ny=N[:,1],nz=N[:,2]); seam(a,z*.3); emit(a,NN(a),a.T,cyl(a,z*.3,LU[q],.375,lambda y:.84+.11*np.clip((1.5-y)/1.2,0,1)),'sock')
    # ---- boots: MakeHuman's plain shoe, with our sole, stripe and studs ----
    mm,v,ww,ff,uu,uvs,fs=proxy('shoes_shoes02',P); q=F(v,ww); T2,_=triangulate(ff,uu,fs); W=np.zeros_like(ww)
    for Qn,z in(('L',-1),('R',1)):
        k=q[:,2]*z>0; an=1-.5*sm(.3,.55,q[:,1]); W[k,BX['ankle'+Qn]]=an[k]; W[k,BX['knee'+Qn]]=1-an[k]
    s=Mesh(T2,q,W); s.P[:,1]=np.maximum(s.P[:,1],.0); s.P[:,1]+=.035-s.P[:,1].min(); 
    for z in(-1,1):
        k=s.P[:,2]*z>0; xs=np.linspace(s.P[:,0].min(),s.P[:,0].max(),24); my=np.array([s.P[k&(np.abs(s.P[:,0]-x)<.05)][:,1].min() for x in xs]); s.P[k,1]-=((np.interp(s.P[:,0],xs,my)-.035)*sm(.36,.1,s.P[:,1]))[k]
    s.split(.41-s.P[:,1],1); N=normals(s.P,s.T); s.P+=N*.006; out['shoebb']=(s.P.min(0),s.P.max(0)); s.split(s.P[:,1]-.085); up=s.T[s.side]; so=s.T[~s.side]; N=normals(s.P,s.T)
    X0,X1=s.P[:,0].min(),s.P[:,0].max()
    # a slanted stripe on both sides
    st=Mesh(up.copy(),s.P,s.W,nx=N[:,0],ny=N[:,1],nz=N[:,2]); L=lambda p:(p[:,0]-.1)+.7*(p[:,1]-.2); st.split(L(st.P)-.035); st.split(L(st.P)+.035); st.split(st.P[:,1]-.3); cc=st.P[st.T].mean(1); st.side=(np.abs(L(cc))<.035)&(cc[:,1]<.3); emit(st,NN(st),st.T[st.side],lambda T:np.full(T.shape+(2,),.985),'accent'); emit(st,NN(st),st.T[~st.side],lambda T:np.full(T.shape+(2,),.985),'shoe'); emit(s,N,so,lambda T:np.full(T.shape+(2,),.985),'sole')
    def solid(Pp,Tt,Wb,part):
        Wx=np.zeros((len(Pp),18)); Wx[:,BX[Wb]]=1; s=Mesh(Tt,Pp,Wx); emit(s,normals(s.P,s.T),s.T,lambda T:np.full(T.shape+(2,),.985),part)
    c8=np.arange(8)*np.pi/4
    for Qn,z in(('L',-1),('R',1)):
        kz=s.P[(s.P[:,2]*z>0)]; 
        for x,dz in((X0+.13,-.06),(X0+.13,.06),(X0+.55*(X1-X0),-.09),(X0+.55*(X1-X0),.09),(X0+.72*(X1-X0),-.1),(X0+.72*(X1-X0),.1),(X0+.88*(X1-X0),0)):
            c=kz[np.abs(kz[:,0]-x)<.06][:,2]; cz=(c.min()+c.max())/2; nb=kz[np.hypot(kz[:,0]-x,kz[:,2]-cz-dz)<.06]; yb=nb[:,1].min() if len(nb) else .04; Pp=np.concatenate([np.stack([x+r*np.cos(c8),np.full(8,y),cz+dz+r*np.sin(c8)],1) for r,y in((.034,yb+.012),(.022,-.005))]+[[[x,-.005,cz+dz]]]); Tt=[]
            for i in range(8): j=(i+1)%8; Tt+=[(i,j,8+i),(j,8+j,8+i),(8+i,8+j,16)]
            solid(Pp,np.array(Tt),'ankle'+Qn,'sole')
        for i in range(4): # laces
            x=X0+(.42+i*.075)*(X1-X0); near=kz[(np.abs(kz[:,0]-x)<.035)]; yt=near[:,1].max(); cz=near[near[:,1]>yt-.02][:,2].mean(); t=np.linspace(-1,1,7); L=[]
            for tt in t: 
                nn=near[np.abs(near[:,2]-(cz+tt*.06))<.03]; yy=nn[:,1].max() if len(nn) else yt; L.append([x+tt*.008*(1 if i%2 else -1),yy+.006,cz+tt*.06])
            L=np.array(L); Pp=np.concatenate([L+[-.011,-.004,0],L+[0,.007,0],L+[.011,-.004,0]]); Tt=[]
            for r in(0,1):
                for a_ in range(6): p0=r*7+a_; Tt+=[(p0,p0+1,p0+7),(p0+1,p0+8,p0+7)]
            solid(Pp,np.array(Tt),'ankle'+Qn,'accent')
    # ---- lacrosse gear from our own model: helmet, gloves, arm pads; goggles, kilt and leg pads for women ----
    skull=body&(hd>.95); lo,hi=Q[skull].min(0),Q[skull].max(0); print('skull',lo.round(3),hi.round(3))
    bp=rest(Z); gear(pieces,bp,g,w)
    # ---- put the kit together ----
    o=0; cat=[[] for _ in range(6)]
    for p in pieces:
        for k in range(5): cat[k].append(p[k])
        cat[5].append(p[5]+o); o+=len(p[0])
    K=[np.concatenate(c) for c in cat]; print({int(v):int((K[3][K[5][:,0]]==v).sum()) for v in np.unique(K[3])}); j,wk=glb.top4(K[4]); kit=dict(P=K[0],N=K[1],UV=K[2],J=j,W=wk,I=K[5],extra={'part':K[3].astype(np.uint8)})
    # ---- skin that shows: head and neck, arms below the sleeve, knees ----
    y=Q[:,1]; show=(hd>.02)|((y>5.0)&(np.hypot(Q[:,0],Q[:,2])<.42)&(arm<.05))|((arm>.7)&(y<4.5))|((y>1.38)&(y<(2.26 if w else 2.1))&(arm<.1)); ks=show[T].all(1); T1,V1=T[ks],V[ks]
    # nothing of the mouth's inside
    area=1-(.45*ga(y,5.14,.09)*(np.hypot(Q[:,0],Q[:,2])<.45)*(arm<.1)+.5*sm(4.18,4.36,y)*(arm>.5)+.5*sm(1.95 if not w else 2.07,2.12 if not w else 2.24,y)*(y<2.5)*(arm<.1)+.35*ga(y,1.52,.035)*(arm<.1)); ao=np.clip(area*255,0,255)
    sk=[Q,NB,W18,ao]+[QR[r]-Q for r in races]+[normals(QR[r],T)-NB for r in races]
    I,uv,at,_=weld(T1,V1,uv0,*sk); hdv=at[3]; q16=lambda d:np.round(np.clip(d,-.99,.99)*32767).astype(np.int16); q8=lambda d:np.round(np.clip(d/2,-1,1)*127).astype(np.int8)
    j,wk=glb.top4(at[2]); part=np.where((at[2][:,[BX['handL'],BX['handR']]].sum(1)>.5),1,np.where(at[2][:,[BX['head'],BX['neck'],BX['chest'],BX['spine']]].sum(1)>.5,0,np.where(at[0][:,1]>2.8,2,3))).astype(np.uint8) # 0 head, 1 hand, 2 arm, 3 leg
    M={'kit':kit,'skin':dict(P=at[0],N=at[1],UV=uv,J=j,W=wk,I=I,extra={'part':part,'ao':ao_(at[3]),'d1':q16(at[4]),'d2':q16(at[5]),'n1':q8(at[6]),'n2':q8(at[7])})}
    names=['eyes_high-poly','eyebrows_eyebrow001','eyelashes_eyelashes01']+['hair_'+h for h in(['ponytail01','braid01','afro01','short04','rehmanpolanski_hair_bun_brown'] if w else ['short01','short02','short04','afro01'])]
    PH={r:np.where(W18[:,[BX['head']]]>0,dP[r][0],P) for r in races}
    for x in names:
        m_,v,ww,ff,uu,uvs,fs=proxy(x,P); ww=np.zeros_like(ww); ww[:,BX['head']]=1; q=F(v,ww); dd=[]
        for r in races: v2=proxy(x,PH[r])[1]; dd.append(F(v2,ww)-q)
        # what hangs behind (ponytail, braid) swings on the tail bone
        if x in('hair_ponytail01','hair_braid01'): t=sm(-.40,-.47,q[:,0])*sm(5.95,5.85,q[:,1]) if 'pony' in x else sm(5.45,5.25,q[:,1]); ww[:,BX['tail']]=t; ww[:,BX['head']]=1-t
        T2,V2=triangulate(ff,uu,fs); n=normals(q,T2); uvs=uvs.copy(); uvs[:,1]=1-uvs[:,1]
        if x.startswith('hair'): # rounder light on hair cards
            c=np.array([q[:,0].mean()*.5,5.85,0]); rd=q-c; rd/=np.linalg.norm(rd,axis=1,keepdims=True); flip=np.sign((n*rd).sum(1,keepdims=True)); n=n*np.where(flip==0,1,flip)*.6+rd*.6; n/=np.linalg.norm(n,axis=1,keepdims=True)
        I,uv,at,_=weld(T2,V2,uvs,q,n,ww,*dd); j,wk=glb.top4(at[2]); M[x.split('_')[-1] if 'bun' not in x else 'bun']=dict(P=at[0],N=at[1],UV=np.clip(uv,0,1),J=j,W=wk,I=I,extra={'d1':q16(at[3]),'d2':q16(at[4])})
    hy=F.headj; print(g,'head',hy,'shZ',Z,'top',Q[body][:,1].max(),'shoe',out['shoebb'])
    glb.write(f'/tmp/hu/out/human-lacrosse-{g}.glb',BONES,PAR,{k:np.array(v,float) for k,v in bp.items()},M); return M
ao_=lambda a:np.round(a).astype(np.uint8)
if __name__=='__main__':
    for g in(sys.argv[1:] or ['m','w']): build(g)
