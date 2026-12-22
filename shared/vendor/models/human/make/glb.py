import numpy as np,json,struct
CT={'i1':5120,'u1':5121,'i2':5122,'u2':5123,'u4':5125,'f4':5126}
def write(path,bones,par,bpos,meshes):
    """meshes: {name:dict(P,N,UV,J(n4),W(n4),I,extra={name:uint8/int16 array})}"""
    buf=bytearray(); views=[]; acc=[]
    def add(a,dt,typ,norm=False,target=34962,mm=False):
        a=np.ascontiguousarray(a.astype('<'+dt)); k=a.itemsize*(a.shape[1] if a.ndim>1 else 1); st=None
        if a.ndim>1 and k%4: a=np.concatenate([a,np.zeros((len(a),(4-k%4)//a.itemsize),a.dtype)],1); st=k+4-k%4
        if a.ndim==1 and target==34962 and k%4: b=np.zeros((len(a),4//a.itemsize),a.dtype); b[:,0]=a; a=b; st=4
        while len(buf)%4: buf.append(0)
        v={'buffer':0,'byteOffset':len(buf),'byteLength':a.nbytes}
        if target: v['target']=target
        if st: v['byteStride']=st
        buf.extend(a.tobytes()); views.append(v); c={'bufferView':len(views)-1,'componentType':CT[dt],'count':len(a),'type':typ}
        if norm: c['normalized']=True
        if mm: c['min']=[float(x) for x in a[:,:3].min(0)]; c['max']=[float(x) for x in a[:,:3].max(0)]
        acc.append(c); return len(acc)-1
    nodes=[]; ix={b:i for i,b in enumerate(bones)}
    for b in bones:
        p=bpos[b]-(bpos[par[b]] if par[b] else 0); n={'name':b,'translation':[float(x) for x in p]}; ch=[ix[c] for c in bones if par[c]==b]
        if ch: n['children']=ch
        nodes.append(n)
    ib=np.tile(np.eye(4,dtype='f4').T.reshape(-1),(len(bones),1)); 
    for i,b in enumerate(bones): ib[i,12:15]=-bpos[b]
    ibm=add(ib,'f4','MAT4',target=None); ms=[];mats=[]; info={}
    for name,m in meshes.items():
        W=np.round(m['W']*255).astype(int); W[:,0]+=255-W.sum(1); big=len(m['P'])>65535
        at={'POSITION':add(m['P'],'f4','VEC3',mm=True),'NORMAL':add(np.round(m['N']*127),'i1','VEC3',True),'TEXCOORD_0':add(np.clip(np.round(m['UV']*65535),0,65535),'u2','VEC2',True),'JOINTS_0':add(m['J'],'u1','VEC4'),'WEIGHTS_0':add(W,'u1','VEC4',True)}
        for k,a in m.get('extra',{}).items(): at['_'+k.upper()]=add(a,{'uint8':'u1','int16':'i2','int8':'i1'}[str(a.dtype)],'SCALAR' if a.ndim==1 else 'VEC%d'%a.shape[1])
        mats.append({'name':name}); ms.append({'name':name,'primitives':[{'attributes':at,'indices':add(m['I'].reshape(-1),'u4' if big else 'u2','SCALAR',target=34963),'material':len(mats)-1}]}); info[name]=(len(m['P']),len(m['I']))
    kids=[]
    for i,(name,m) in enumerate(meshes.items()): nodes.append({'name':name,'mesh':i,'skin':0}); kids.append(len(nodes)-1)
    nodes.append({'name':'Athlete','children':[0]+kids})
    j={'asset':{'version':'2.0','generator':'make-human-soccer.py'},'extensionsUsed':['KHR_mesh_quantization'],'extensionsRequired':['KHR_mesh_quantization'],'scene':0,'scenes':[{'nodes':[len(nodes)-1]}],'nodes':nodes,'meshes':ms,'materials':mats,'skins':[{'joints':list(range(len(bones))),'skeleton':0,'inverseBindMatrices':ibm}],'accessors':acc,'bufferViews':views,'buffers':[{'byteLength':len(buf)}]}
    s=json.dumps(j,separators=(',',':')).encode(); s+=b' '*(-len(s)%4); buf+=b'\0'*(-len(buf)%4)
    open(path,'wb').write(b'glTF'+struct.pack('<II',2,28+len(s)+len(buf))+struct.pack('<I4s',len(s),b'JSON')+s+struct.pack('<I4s',len(buf),b'BIN\0')+buf)
    print(path,round((28+len(s)+len(buf))/1024),'KB',info)
def top4(W):
    i=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,i,1); w[w<.004]=0; w/=w.sum(1,keepdims=True); i[w==0]=0; return i,w
