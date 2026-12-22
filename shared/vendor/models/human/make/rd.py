import json,struct,numpy as np
def read(p):
    d=open(p,'rb').read(); n=struct.unpack('<I',d[12:16])[0]; j=json.loads(d[20:20+n]); b=d[28+n:]; CT={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}; NC=dict(SCALAR=1,VEC2=2,VEC3=3,VEC4=4,MAT4=16)
    def acc(i):
        a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; t=np.dtype(CT[a['componentType']]); k=NC[a['type']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); st=v.get('byteStride',t.itemsize*k)
        r=np.lib.stride_tricks.as_strided(np.frombuffer(b,'u1',offset=o,count=st*(a['count']-1)+t.itemsize*k),(a['count'],t.itemsize*k),(st,1)).copy().view(t).reshape(a['count'],k).astype(float)
        if a.get('normalized'): r/={5120:127,5121:255,5122:32767,5123:65535}[a['componentType']]
        return r
    return j,acc
if __name__=='__main__':
    import sys
    j,acc=read(sys.argv[1]); print([ (n.get('name'),n.get('translation')) for n in j['nodes']]); 
    for m in j['meshes']:
        at=m['primitives'][0]['attributes']; print(m.get('name'),{k:(j['accessors'][v]['type'],j['accessors'][v]['componentType'],j['accessors'][v]['count']) for k,v in at.items()})
        pk=[k for k in at if 'PART' in k.upper() or k=='COLOR_0']
        if pk:
            P=acc(at['POSITION']); c=acc(at[pk[0]]); 
            if '--parts' in sys.argv:
                q=np.round(c[:,0]*(255 if c.max()<=1 else 1)).astype(int)
                for v in np.unique(q): s=P[q==v]; print(v,len(s),s.min(0).round(2),s.max(0).round(2))
