from PIL import Image,ImageDraw;import os,sys
base='out/pre7/';out=sys.argv[1];rows=[(n,sorted(os.listdir(base+n))) for n in sys.argv[2:] if os.path.isdir(base+n) and os.listdir(base+n)]
c=min(6,max(len(v) for _,v in rows));o=Image.new('RGB',(c*380,len(rows)*214));d=ImageDraw.Draw(o)
for r,(n,v) in enumerate(rows):
    if len(v)>c: v=[v[int(k*(len(v)-1)/(c-1))] for k in range(c)]
    for k,f in enumerate(v): o.paste(Image.open(f'{base}{n}/{f}').resize((380,214)),(k*380,r*214))
    d.text((6,r*214+4),n,fill=(255,60,60))
o.save(out)
