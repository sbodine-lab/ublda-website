"""Turns the linear EXR into the finished picture: python grade.py in.exr out.png [stops]"""
import sys,os,bpy,numpy as np
from PIL import Image,ImageFilter
def load(f):
    i=bpy.data.images.load(os.path.abspath(f));w,h=i.size;a=np.empty(w*h*4,np.float32);i.pixels.foreach_get(a);return a.reshape(h,w,4)[::-1,:,:3]
def grade(a,ev=.3):
    x=np.maximum(a,0)*2**ev*np.array([1.015,1.,.975],np.float32)                          # a touch of warmth
    y=np.where(x<.5,x,.5+.5*(1-np.exp(-(x-.5)/.5)))                                       # soft shoulder keeps white roofs readable
    s=np.where(y<=.0031308,12.92*y,1.055*np.power(np.maximum(y,1e-8),1/2.4)-.055)
    l=s@np.array([.2126,.7152,.0722],np.float32);s=l[...,None]+(s-l[...,None])*1.03
    return np.clip(s,0,1)
if __name__=='__main__':
    a=grade(load(sys.argv[1]),float(sys.argv[3]) if len(sys.argv)>3 else .3)
    Image.fromarray((a*255+.5).astype(np.uint8)).filter(ImageFilter.UnsharpMask(.8,38,2)).save(sys.argv[2])
