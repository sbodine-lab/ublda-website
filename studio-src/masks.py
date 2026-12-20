import cv2, numpy as np, json, sys
img = cv2.imread(sys.argv[1], cv2.IMREAD_UNCHANGED).astype(np.float32)
bgr, a = img[...,:3], img[...,3]
pal = {"navy":(10,54,88),"teal":(103,184,179),"gold":(209,165,75),"olive":(141,136,57)}
names=list(pal); cols=np.array([pal[n][::-1] for n in names],np.float32)
d=((bgr[...,None,:]-cols[None,None])**2).sum(-1); lab=d.argmin(-1)
vis = a>110
m={n:((lab==i)&vis).astype(np.uint8)*255 for i,n in enumerate(names)}
k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7))
navy=m["navy"]; gold=cv2.bitwise_or(m["gold"],m["olive"]); teal_vis=cv2.bitwise_or(m["teal"],m["olive"])
# A = convex hull of teal-visible pixels, minus background pixels inside it
cnts,_=cv2.findContours(cv2.morphologyEx(teal_vis,cv2.MORPH_OPEN,k),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
hull=cv2.convexHull(np.vstack(cnts)); A=np.zeros_like(navy); cv2.fillPoly(A,[hull],255)
bg=((~vis)&(A>0)).astype(np.uint8)
bg=cv2.morphologyEx(bg,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(25,25)))
nl,cc,st,_=cv2.connectedComponentsWithStats(bg)
ys,xs=np.nonzero(A); cx=int(xs.mean()); by=ys.max()-4
big=cc[by,cx]; print('notch label',big)
A[cc==big]=0
out={}
k15=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(17,17))
for name,mask in [("teal",A),("navy",navy),("gold",gold)]:
    mask=cv2.morphologyEx(mask,cv2.MORPH_CLOSE,k); mask=cv2.morphologyEx(mask,cv2.MORPH_OPEN,k15 if name=="gold" else k)
    mask=cv2.GaussianBlur(mask,(9,9),0); mask=(mask>127).astype(np.uint8)*255
    cs,_=cv2.findContours(mask,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
    polys=[]
    for c in cs:
        if cv2.contourArea(c)<3000: continue
        p=c[:,0,:].astype(np.float32)
        # smooth along contour
        n=len(p); ker=9
        pp=np.concatenate([p[-ker:],p,p[:ker]])
        sm=np.stack([np.convolve(pp[:,j],np.ones(2*ker+1)/(2*ker+1),'same')[ker:-ker] for j in (0,1)],1)
        sm=sm[::3]
        polys.append(sm.tolist())
    out[name]=polys
    cv2.imwrite(sys.argv[2]+f"/mask_{name}.png",mask)
    print(name,[len(p) for p in polys])
u=cv2.bitwise_or(cv2.bitwise_or(cv2.imread(sys.argv[2]+"/mask_teal.png",0),cv2.imread(sys.argv[2]+"/mask_navy.png",0)),cv2.imread(sys.argv[2]+"/mask_gold.png",0))
u=cv2.dilate(u,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(31,31)))
u=cv2.morphologyEx(u,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(61,61)))
cs,_=cv2.findContours(u,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
c=max(cs,key=cv2.contourArea)[:,0,:].astype(np.float32)
out["outline"]=[c[::3].tolist()]
cv2.imwrite(sys.argv[2]+"/mask_outline.png",u)
json.dump(out,open(sys.argv[2]+"/mark_polys.json","w"))
