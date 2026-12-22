# skin sheets with the torso blanked, hair and eyes as webp
from human import *; from PIL import Image,ImageDraw,ImageFilter; import os
O='/tmp/hu/out/tex/'; os.makedirs(O,exist_ok=True)
uv=BA['uvs'].reshape(-1,2); fv=BA['faceVerts'].reshape(-1,4); fu=BA['faceUVs'].reshape(-1,4); r=BA['regions']
mk=Image.new('L',(2048,2048),0); d=ImageDraw.Draw(mk)
for v,u in zip(fv,fu):
    if (r[v]==2).any() or (r[v]==3).any(): d.polygon([(uv[i][0]*2048,(1-uv[i][1])*2048) for i in u],fill=255)
d.rectangle((1536,1740,1910,2030),fill=255) # tongue
for n in ('caucasian','asian','african'):
    for g in('male','female'):
        im=Image.open(A+f'textures/skin_young_{n}_{g}.jpg').convert('RGB'); med=im.crop((300,200,500,300)).resize((1,1)).getpixel((0,0))
        im.paste(med,(0,0,2048,2048),mk); im.save(O+f'skin-{n}-{g}-hd.jpg',quality=82); im.resize((1024,1024),3).save(O+f'skin-{n}-{g}.jpg',quality=82)
for h in ('short01','short02','short03','short04','afro01','ponytail01','braid01','rehmanpolanski_hair_bun_brown'):
    for s in('','_dye'):
        im=Image.open(A+f'textures/hair_{h}{s}.png').convert('RGBA'); im.resize((512,512),1).save(O+f'hair-{h}{s}.webp',quality=82,alpha_quality=80)
for e in('brown','blue','darkbrown','green'): Image.open(A+f'textures/eyes_{e}.png').convert('RGBA').resize((256,256),3).save(O+f'eyes-{e}.png')
for b in('eyebrows_eyebrow001','eyebrows_eyebrow009','eyelashes_eyelashes01'):
    for q in [b]: Image.open(A+f'textures/{q}.png').convert('RGBA').resize((256,256),3).save(O+f'{q}.png')
Image.open(A+'textures/outfit_shoes03.jpg').resize((512,512)).save(O+'s3.jpg')
