# Makes human-official-m.glb / -w.glb: real human bodies (MakeHuman's CC0 data) in our own Classic referee kit, on our rig.
# The body, cloth and shirt parts are the same as build.py's; the skates and the whistle come from athlete-official.glb.
from human import *; import glb
import os; SUB=os.environ.get('SUB')
PART=dict(cloth=0,skin=1,shoe=3,dark=10,sleeve=17,pants=27,steel=70,holder=71,lace=72,crew=73,armband=76,whistle=77,tape=78,cuff=80,toe=81)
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
def build(g):
    w=g=='w'; G='female' if w else 'male'; mac=lambda r:macro(G,r,.6 if w else .74,.44 if w else .45,cup=.55,h=0)
    P0=morph(mac({'caucasian':1})); J0=joints(P0); P=curl(P0,J0); F=Fit(P,shz=.535 if w else .6); Q=slope(F(P,W18)); body=BA['regions']!=255; reg=BA['regions']; Z=F.shZ
    fv=BA['faceVerts'].reshape(-1,4).astype(int); fu=BA['faceUVs'].reshape(-1,4).astype(int); uv0=BA['uvs'].reshape(-1,2).copy(); uv0[:,1]=1-uv0[:,1]
    ok=body[fv[:,0]]; T,V=triangulate(fv[ok],fu[ok]); wt=lambda *b:sum(W18[:,BX[k]] for k in b); arm=wt('shL','shR','elL','elR','handL','handR'); hd=wt('head'); NB=normals(Q,T)
    # other faces: only the head changes
    races=['african','asian']; dP={}
    for r in races:
        Pr=curl(morph(mac({r:1})),J0) if 0 else morph(mac({r:1})); Jr=joints(Pr); d=(Pr-Jr['head____head'])-(P0-J0['head____head']); m=np.clip(wt('head')*1.0,0,1)[:,None]; dP[r]=(P0+d*m,)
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
        H=2.66 if not w else 2.72
        def down(y,k): return lambda p:np.stack([p[:,0]*k+.012*np.sin(np.arctan2(p[:,2],p[:,0])*5+y*3.1+.6)*0,np.full(len(p),y),p[:,2]*k],1)
        s.lip(lambda p:p[:,1]<3.02,[down(2.92,1.004),down(2.84,1.008),down(2.76,1.01),down(H,1.01),down(H-.004,.975),down(H+.05,.97)])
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
    # ---- the striped sweater. Stripes run by distance round the body from the middle of the chest and back,
    # so they keep their width and end at the side seams, and run straight over the shoulders to a seam on top ----
    wrapa=lambda a:(a+np.pi)%(2*np.pi)-np.pi
    s=shirt(True); s.smooth(1,.25); y=s.P[:,1]; lo=sm(3.05,2.72,y)*(s.a['arm']<.3); s.P[:,0]+=.05*lo*np.clip(s.P[:,0]/.3,0,1); W=s.W # the hem moves with the thighs, clear of them in front
    for q,z in(('L',-1),('R',1)): sd=np.clip(.5+s.P[:,2]*z/.35,0,1)*np.minimum(.25*lo,W[:,BX['spine']]*.5); W[:,BX['spine']]-=sd; W[:,BX['hip'+q]]+=sd
    s.split(.5-s.a['arm']); sd=s.side; N=normals(s.P,s.T); nn=dict(nx=N[:,0],ny=N[:,1],nz=N[:,2]); NN=lambda m:(lambda q:q/np.linalg.norm(q,axis=1,keepdims=True))(np.stack([m.a[k] for k in('nx','ny','nz')],1))
    tm=Mesh(s.T[sd].copy(),s.P,s.W,**nn); tm.split(np.where(np.abs(tm.P[:,0])<1e-3,1e-3,tm.P[:,0])); ang=np.linspace(0,np.pi/2,46)
    ysA=np.arange(2.5,5.45,.05); RA_=blur(hull(tm.P,0,0,ysA),1,1)
    def arcs(back):
        """distance round from the middle, per height and angle"""
        L=np.zeros((len(ysA),46))
        for i in range(len(ysA)):
            r=sum(look(RA_[[i,i]],np.array([0,1.]),np.zeros(46),(np.pi-q*ang if back else q*ang)) for q in(-1,1))/2; p=np.stack([r*np.cos(ang),r*np.sin(ang)],1); L[i,1:]=np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))
        return L
    for back in(0,1):
        L=arcs(back); tt=tm.T[(tm.side==(not back))]; mm=Mesh(tt.copy(),tm.P,tm.W,**tm.a)
        def f(T,L=L,back=back,mm=mm):
            p=mm.P[T]; b=np.abs(wrapa(np.arctan2(p[:,:,2],p[:,:,0])-(np.pi if back else 0))); i=np.clip((p[:,:,1]-2.5)/.05,0,len(ysA)-1.001); j=np.clip(b/(np.pi/2)*45,0,44.999); i0=i.astype(int); j0=j.astype(int); fi=i-i0; fj=j-j0
            d=(L[i0,j0]*(1-fj)+L[i0,j0+1]*fj)*(1-fi)+(L[i0+1,j0]*(1-fj)+L[i0+1,j0+1]*fj)*fi; up=sm(4.5,4.8,p[:,:,1]); d=d*(1-up)+np.abs(p[:,:,2])*1.04*up; sg=np.sign(p[:,:,2])*(-1 if back else 1)
            return np.stack([(.5625 if back else .1875)-sg*np.clip(d/.86,0,1)*.1865,np.clip((5.30-p[:,:,1])/(5.30-(2.66 if not w else 2.72)),0,1)*.5],2)
        emit(mm,NN(mm),mm.T,f,'cloth')
    # sleeves: the wrap's seam is on the inside of the arm; over the shoulder the stripes fan in toward the neck
    SL={}
    for q,z in(('L',-1),('R',1)):
        t=s.T[(~sd)&(s.P[s.T].mean(1)[:,2]*z>0)]; mm=Mesh(t.copy(),s.P,s.W,arm=s.a['arm'],**nn); cz=lambda y:Z-.62*sm(4.7,5.25,y)
        mm.split(np.where(mm.P[:,2]*z<cz(mm.P[:,1])+.04,np.where(np.abs(mm.P[:,0])<1e-3,1e-3,mm.P[:,0]),1.))
        def f(T,mm=mm,z=z,cz=cz):
            p=mm.P[T]; b=np.arctan2(p[:,:,0],p[:,:,2]*z-cz(p[:,:,1])); c=p.mean(1); bc=np.arctan2(c[:,0],c[:,2]*z-cz(c[:,1]))[:,None]; b=np.clip(bc+wrapa(b-bc),-np.pi,np.pi); return np.stack([(b/(2*np.pi)+.5)*.75,.52+.2*np.clip((5.25-p[:,:,1])/2.09,0,1)],2)
        emit(mm,NN(mm),mm.T,f,'sleeve'); SL[q]=mm
        # the referee's armband sits on the sleeve
        a=Mesh(mm.T.copy(),mm.P,mm.W,**mm.a); a.split(a.P[:,1]-4.36,1); a.split(4.66-a.P[:,1],1); a.P=a.P+NN(a)*.016; n0=NN(a); a.a={}
        for lo in(1,0): a.lip(lambda p,lo=lo:(np.abs(p[:,1]-(4.36 if lo else 4.66))<.02),[lambda p,lo=lo,z=z:np.stack([p[:,0]*.86,p[:,1]+(-.006 if lo else .006),z*Z+(p[:,2]-z*Z)*.86],1)])
        emit(a,normals(a.P,a.T),a.T,lambda T:np.full(T.shape+(2,),.985),'armband')
    # ---- collar ----
    neck=lambda p:(p[:,1]>4.95)&(np.hypot(p[:,0],p[:,2])<.42); mc=Mesh(s.T[sd].copy(),s.P,s.W); B=mc.bnd(); B=B[neck(mc.P[B[:,0]])&neck(mc.P[B[:,1]])]; u,i=np.unique(B.reshape(-1),return_inverse=True); i=i.reshape(-1,2); b=mc.P[u]; c=b.mean(0); d=b-c; d[:,1]=0; d/=np.linalg.norm(d,axis=1,keepdims=True)
    rows=[b+d*.01+[0,-.045,0],b+d*.016+[0,-.03,0],b+d*.006+[0,.02,0],b-d*.008+[0,.045,0],b-d*.024+[0,.036,0],b-d*.026+[0,-.03,0]]; n=len(u); Pc=np.concatenate(rows); Tc=[]
    for r in range(len(rows)-1): Tc+=[np.stack([i[:,1]+r*n,i[:,0]+r*n,i[:,0]+(r+1)*n],1),np.stack([i[:,1]+r*n,i[:,0]+(r+1)*n,i[:,1]+(r+1)*n],1)]
    Tc=np.concatenate(Tc); C=Mesh(Tc,Pc,np.tile(mc.W[u],(len(rows),1))); emit(C,normals(C.P,C.T),C.T,lambda T:np.full(T.shape+(2,),.985),'crew')
    # ---- ribbed cuffs ----
    for Qn,z in(('L',-1),('R',1)):
        q2=Q[body&(Q[:,2]*z>.3)&(np.abs(Q[:,1]-3.2)<.03)&(arm>.9)]; c=(q2.min(0)+q2.max(0))/2; rx,rz=(q2.max(0)-q2.min(0))[[0,2]]/2; aa=np.arange(25)*np.pi/12; Pp=[];Tt=[]
        for yy,e in((3.12,.006),(3.115,.022),(3.17,.03),(3.215,.042),(3.24,.03)): Pp.append(np.stack([c[0]+(rx+e)*np.cos(aa),np.full(25,yy),c[2]+(rz+e)*np.sin(aa)],1))
        for k in range(4):
            for i_ in range(24): p0=k*25+i_; Tt+=[(p0,p0+25,p0+1),(p0+1,p0+25,p0+26)]
        Pp=np.concatenate(Pp); Wx=np.zeros((len(Pp),18)); Wx[:,BX['el'+Qn]]=1; m2=Mesh(np.array(Tt),Pp,Wx); emit(m2,normals(m2.P,m2.T),m2.T,lambda T:np.full(T.shape+(2,),.985),'cuff')
    # ---- loose black trousers that break over the skates ----
    HEM=.12; ysL=np.arange(.05,3.35,.05); m2=Mesh(T[(~np.isin(reg[T],(5,6)).any(1))],Q.copy(),W18.copy(),arm=arm,z0=Q[:,2].copy()); m2.split(np.where(m2.a['arm']<.3,3.3-m2.P[:,1],-1),1); m2.split(m2.P[:,1]-.42,1); 
    P=m2.P; y=P[:,1]; sg=np.where(m2.a['z0']>=0,1,-1); a=np.arctan2(P[:,2],P[:,0]); r=np.hypot(P[:,0],P[:,2]); rp=np.maximum(look(RP,ysT,y,a),r); PP=np.stack([rp*np.cos(a),y,rp*np.sin(a)],1); PL=P.copy(); cr=2.86; EA=([.05,.4,.8,1.3,1.67,2.1,2.8,3.1],[.1,.085,.075,.075,.075,.075,.05,.03])
    fold=lambda aa,y,z:.012*np.sin(aa*3+y*13)*(ga(y,1.62,.28))+.013*np.sin(y*19+aa*2+z)*ga(y,.5,.2)+.012*np.sin(aa*5-y*6+z)*sm(2.8,2.2,y)*sm(.9,1.6,y)+.024*ga(np.abs(aa),0,.13)*sm(.1,.5,y)*(1-sm(1.4,1.8,y))+.016*ga(np.abs(aa),np.pi,.14)*sm(.1,.5,y)*(1-sm(2.0,2.4,y))
    def boot(aa,y,cx=-.09): # the skate's boot under the cloth: never let the trousers inside it
        rx=np.interp(y,[.1,.45,.62,.85],[.31,.27,.24,.05]); rz=np.interp(y,[.1,.62,.85],[.205,.19,.05]); c,s_=np.cos(aa),np.sin(aa); A2=(c/rx)**2+(s_/rz)**2; B2=-2*c*cx/rx**2; C2=(cx/rx)**2-1; return np.where(y<.85,(-B2+np.sqrt(np.maximum(0,B2*B2-4*A2*C2)))/(2*A2),0)
    RL={}
    for q,z in(('L',-1),('R',1)):
        lg=body&(wt('hip'+q,'knee'+q)>.5)&(Q[:,2]*z>0)&(arm<.1)&(Q[:,1]>.42); R=hull(Q[lg],0,z*.3,ysL,n=60); R=blur(hang(R+np.interp(ysL,*EA)[:,None],ysL,.05),3,3); RL[z]=R; k=sg==z; dz=P[:,2]-z*.3; aa=np.arctan2(dz,P[:,0]); rr=np.hypot(P[:,0],dz); rn=np.maximum(np.maximum(look(R,ysL,y,aa),rr+.012),boot(aa,y))+fold(aa,y,z)
        q3=np.stack([rn*np.cos(aa),y,z*.3+rn*np.sin(aa)],1); q3[:,2]=np.where(z*q3[:,2]<.012,z*.012,q3[:,2]); PL[k]=q3[k]
    t=sm(cr-.32,cr+.12,y)[:,None]; m2.P=PL*(1-t)+PP*t; c0=np.abs(m2.a['z0'])<1e-6; m2.P[c0,2]=0; m2.smooth(4,.5); tk=1-.14*sm(2.62,2.95,m2.P[:,1]); m2.P[:,0]*=tk; m2.P[:,2]*=tk
    def low(yy,x0,k,z): # the leg below the calf: over the boot, a little longer at the heel
        def g_(p):
            aa=np.arctan2(p[:,2]-z*.3,p[:,0]); y_=np.full(len(p),float(yy)); fr=np.cos(aa); r=np.maximum(look(RL[z],ysL,y_,aa),boot(aa,y_))*k+fold(aa,y_,z); return np.stack([r*np.cos(aa),y_-.03*np.clip(-fr,0,1)*(yy<.2),z*.3+r*np.sin(aa)],1)
        return g_
    for z in(-1,1): m2.lip(lambda p,z=z:(np.abs(p[:,1]-.42)<.03)&(p[:,2]*z>=0),[low(.36,-.02,1,z),low(.29,-.03,1.02,z),low(.22,-.04,1.05,z),low(HEM,-.04,1.07,z),low(HEM-.01,-.04,1.0,z),low(HEM+.06,-.04,.95,z)])
    W=np.zeros_like(m2.W); y=m2.P[:,1]; l=1-sm(2.6,3.08,y); m_=np.clip(.5+np.abs(m2.P[:,2])/.4,0,1)
    for q,z in(('L',-1),('R',1)): f=np.where(m2.P[:,2]*z>=0,m_,1-m_)*l; kn=1-sm(1.5,1.85,y); an=.55*(1-sm(.1,.5,y)); W[:,BX['hip'+q]]=f*(1-kn); W[:,BX['knee'+q]]=f*kn*(1-an); W[:,BX['ankle'+q]]=f*kn*an
    W[:,BX['spine']]=1-l; m2.W=W; m2.split(m2.P[:,1]-2.74); N=normals(m2.P,m2.T); nn=dict(nx=N[:,0],ny=N[:,1],nz=N[:,2]); emit(m2,N,m2.T[m2.side],lambda T:np.stack([np.full(T.shape,.3),np.full(T.shape,.748)],2),'pants'); lo=m2.T[~m2.side]
    for q,z in(('L',-1),('R',1)): a=Mesh(lo[m2.P[lo].mean(1)[:,2]*z>0].copy(),m2.P,m2.W,**nn); seam(a,z*.3); emit(a,NN(a),a.T,cyl(a,z*.3,LU[q]+.004,.367,lambda y:.76+.2*np.clip((2.85-y)/2.75,0,1)),'pants')
    # ---- skates and whistle, from the drawn official ----
    import json as js,struct
    bb=open(os.environ.get('OFF','/home/user/platform/shared/vendor/models/athlete-official.glb'),'rb').read(); n0=struct.unpack('<I',bb[12:16])[0]; jj=js.loads(bb[20:20+n0]); bn=bb[28+n0:]; bnames=[q['name'] for q in jj['nodes'] if q.get('name') in BX]; order=[jj['nodes'][k]['name'] for k in jj['skins'][0]['joints']]
    def ac(i,dt,k):
        A_=jj['accessors'][i]; v=jj['bufferViews'][A_['bufferView']]; st=v.get('byteStride') or np.dtype(dt).itemsize*k; o_=v.get('byteOffset',0)+A_.get('byteOffset',0); return np.array([np.frombuffer(bn,dt,k,o_+r*st) for r in range(A_['count'])])
    pr=jj['meshes'][0]['primitives'][0]; at=pr['attributes']; oP,oN,oU,oJ,oW,oq,oI=ac(at['POSITION'],'<f4',3).astype(float),ac(at['NORMAL'],'i1',3)/127,ac(at['TEXCOORD_0'],'<u2',2)/65535,ac(at['JOINTS_0'],'u1',4),ac(at['WEIGHTS_0'],'u1',4)/255,ac(at['_PART'],'u1',1)[:,0],ac(pr['indices'],'<u2',1).reshape(-1,3)
    WW=np.zeros((len(oP),18)); 
    for k in range(4): np.add.at(WW,(np.arange(len(oP)),np.array([BX[order[c]] for c in oJ[:,k]])),oW[:,k])
    hdark=WW[:,BX['handL']]>.5
    fm=Q[body&(W18[:,BX['handL']]>.5)]; tip=fm[:,1].min(); mid=fm[(fm[:,1]>tip+.14)&(fm[:,1]<tip+.24)]; print('hand tip',tip,'fingers x',mid[:,0].min(),mid[:,0].max(),'z',mid[:,2].min(),mid[:,2].max())
    oP[hdark]+=[mid[:,0].mean(),tip+.24-(3.16-.44),mid[:,2].mean()+.69]
    for name in('shoe','toe','dark','steel','holder','lace','whistle','tape'):
        t=oI[oq[oI[:,0]]==PART[name]]; u,inv=np.unique(t.reshape(-1),return_inverse=True); pieces.append((oP[u],oN[u],oU[u],np.full(len(u),PART[name]),WW[u],inv.reshape(-1,3)))
    # ---- put the kit together ----
    o=0; cat=[[] for _ in range(6)]
    for p in pieces:
        for k in range(5): cat[k].append(p[k])
        cat[5].append(p[5]+o); o+=len(p[0])
    K=[np.concatenate(c) for c in cat]; print({k:int((K[3][K[5][:,0]]==v).sum()) for k,v in PART.items()}); j,wk=glb.top4(K[4]); kit=dict(P=K[0],N=K[1],UV=K[2],J=j,W=wk,I=K[5],extra={'part':K[3].astype(np.uint8)})
    # ---- skin that shows: head, neck and hands. Nothing is modeled under the uniform ----
    y=Q[:,1]; show=(hd>.02)|((y>5.0)&(np.hypot(Q[:,0],Q[:,2])<.42)&(arm<.05))|((arm>.7)&(y<3.3)); ks=show[T].all(1); T1,V1=T[ks],V[ks]
    area=1-.45*ga(y,5.14,.09)*(np.hypot(Q[:,0],Q[:,2])<.45)*(arm<.1); ao=np.clip(area*255,0,255)
    q16=lambda d:np.round(np.clip(d,-.99,.99)*32767).astype(np.int16); q8=lambda d:np.round(np.clip(d/2,-1,1)*127).astype(np.int8)
    sk=[Q,NB,W18,ao]+[QR[r]-Q for r in races]+[normals(QR[r],T)-NB for r in races]; I,uv,at,_=weld(T1,V1,uv0,*sk); j,wk=glb.top4(at[2]); part=(at[2][:,[BX['handL'],BX['handR']]].sum(1)+at[2][:,[BX['elL'],BX['elR']]].sum(1)>.5).astype(np.uint8)
    M={'kit':kit,'skin':dict(P=at[0],N=at[1],UV=uv,J=j,W=wk,I=I,extra={'part':part,'ao':ao_(at[3]),'d1':q16(at[4]),'d2':q16(at[5]),'n1':q8(at[6]),'n2':q8(at[7])})}
    names=['eyes_high-poly','eyebrows_eyebrow001','eyelashes_eyelashes01']+['hair_'+h for h in(['ponytail01','braid01','short04','rehmanpolanski_hair_bun_brown'] if w else ['short02','short04'])]
    PH={r:np.where(W18[:,[BX['head']]]>0,dP[r][0],P0) for r in races}; hy=F.headj
    for x in names:
        m_,v,ww,ff,uu,uvs,fs=proxy(x,curl(P0,J0)); ww=np.zeros_like(ww); ww[:,BX['head']]=1; q=F(v,ww); dd=[]
        for r in races: v2=proxy(x,PH[r])[1]; dd.append(F(v2,ww)-q)
        T2,V2=triangulate(ff,uu,fs)
        if x.startswith('hair'): # what the helmet covers is left out
            line=np.full(1,6.0 if w else 5.86); ok=(q[T2][:,:,1].max(1)<line[0])|(q[T2][:,:,0].max(1)<-.47); T2,V2=T2[ok],V2[ok]
        if x in('hair_ponytail01','hair_braid01'): t=sm(-.40,-.47,q[:,0])*sm(5.95,5.85,q[:,1]) if 'pony' in x else sm(5.45,5.25,q[:,1]); ww[:,BX['tail']]=t; ww[:,BX['head']]=1-t
        n=normals(q,T2); uvs=uvs.copy(); uvs[:,1]=1-uvs[:,1]
        if x.startswith('hair'):
            c=np.array([q[:,0].mean()*.5,5.85,0]); rd=q-c; rd/=np.linalg.norm(rd,axis=1,keepdims=True); flip=np.sign((n*rd).sum(1,keepdims=True)); n=n*np.where(flip==0,1,flip)*.6+rd*.6; n/=np.linalg.norm(n,axis=1,keepdims=True)
        I,uv,at,_=weld(T2,V2,uvs,q,n,ww,*dd); j,wk=glb.top4(at[2]); M[x.split('_')[-1] if 'bun' not in x else 'bun']=dict(P=at[0],N=at[1],UV=np.clip(uv,0,1),J=j,W=wk,I=I,extra={'d1':q16(at[3]),'d2':q16(at[4])})
    hq=Q[body&(hd>.5)]; print(g,'head joint',hy,'head box',hq.min(0),hq.max(0),'shZ',Z)
    bp={'root':[0,0,0],'spine':[0,3.12,0],'chest':[0,4.12,0],'neck':[0,5.16,0],'head':[0,5.35,0],'tail':[-.36,5.95,0]}
    for s_,z in(('L',-1),('R',1)): bp.update({'hip'+s_:[0,3.12,.3*z],'knee'+s_:[0,1.67,.3*z],'ankle'+s_:[0,.22,.3*z],'sh'+s_:[0,5.09,Z*z],'el'+s_:[0,4.04,Z*z],'hand'+s_:[0,3.16,Z*z]})
    glb.write(os.environ.get('OUT','/tmp/hu/out')+f'/human-official-{g}.glb',BONES,PAR,{k:np.array(v,float) for k,v in bp.items()},M); return M
ao_=lambda a:np.round(a).astype(np.uint8)
if __name__=='__main__':
    for g in(sys.argv[1:] or ['m','w']): build(g)
