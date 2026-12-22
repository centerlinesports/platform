import gzip,json,struct,numpy as np
A='/tmp/mh/ara3d-data/package/assets/'
def load(f):
    d=gzip.decompress(open(A+f,'rb').read()); n=struct.unpack('<I',d[4:8])[0]
    h=json.loads(d[8:8+n]); o=8+n; r={}
    T={'Uint32Array':'<u4','Float32Array':'<f4','Uint8Array':'u1','Int16Array':'<i2','Uint16Array':'<u2','Int32Array':'<i4','Int8Array':'i1'}
    for a in h['arrays']: r[a['name']]=np.frombuffer(d,T[a['type']],a['length'],o+a['offset'])
    return h['meta'],r
