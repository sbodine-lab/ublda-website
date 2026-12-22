"""Turn a photo that is too small to show sharp into a navy halftone print.

Nothing is invented: the tones of the real photo decide the size of each dot.

    python3 scripts/images/halftone.py public/events/in.webp public/events/in-print.webp

For a picture shown under about 700 px wide, add a coarser dot such as 12 so the
grid does not shimmer:

    python3 scripts/images/halftone.py in.webp out-print.webp 12

Name the result `-print.webp`: the site leaves those files in their own colour.
"""
from PIL import Image, ImageOps, ImageFilter
import numpy as np
NAVY=(10,54,88); PAPER=(226,238,232)
def tone(im,W,gamma=1.0,lo=1,hi=99,sharp=140):
    g=ImageOps.grayscale(im); H=round(g.height*W/g.width)
    g=g.resize((W,H),Image.LANCZOS)
    g=g.filter(ImageFilter.UnsharpMask(radius=W/320,percent=sharp,threshold=2))
    a=np.asarray(g).astype(np.float32); l,h=np.percentile(a,[lo,hi]); a=np.clip((a-l)/(h-l),0,1)
    # local contrast so faces keep shape in the dots
    b=np.asarray(Image.fromarray((a*255).astype('uint8')).filter(ImageFilter.GaussianBlur(W/28))).astype(np.float32)/255
    a=np.clip(a+.35*(a-b),0,1)
    return a**gamma
def screen(a,pitch,deg,soft=.9):
    H,W=a.shape; y,x=np.mgrid[0:H,0:W].astype(np.float32); t=np.deg2rad(deg)
    u=(x*np.cos(t)+y*np.sin(t))*np.pi/pitch*2/1; v=(-x*np.sin(t)+y*np.cos(t))*np.pi/pitch*2
    s=(np.cos(u)+np.cos(v))/4+.5            # 0..1 threshold surface
    # equalise so ink coverage follows tone
    q=np.quantile(s[::7,::7],np.linspace(0,1,257)); s=np.interp(s,q,np.linspace(0,1,257)).astype(np.float32)
    k=pitch/ (4*soft)
    return np.clip(((1-a)-s)*k+.5,0,1)
def mix(paper,*inks):
    out=np.zeros(inks[0][0].shape+(3,),np.float32)+np.array(paper,np.float32)
    for cov,col in inks: out=out*(1-cov[...,None])+np.array(col,np.float32)*cov[...,None]
    return Image.fromarray(out.astype('uint8'))

if __name__=='__main__':
    import sys
    src,out=sys.argv[1:3]; im=Image.open(src).convert('RGB')
    pitch=float(sys.argv[3]) if len(sys.argv)>3 else 8.5
    ink=screen(tone(im,2000,.8,sharp=80),pitch,45,soft=1.6 if pitch>=10 else .9)
    mix(PAPER,(ink,NAVY)).quantize(4,dither=0).convert('RGB').save(out,'WEBP',lossless=True,method=6)
