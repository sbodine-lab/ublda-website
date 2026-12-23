"""Reads the Overture extracts (WKT in degrees) and gives each entry its shape in local metres as e['m']."""
import json,math,shapely
from shapely.ops import transform
la,lo=42.2729,-83.7379
def xy(x,y):return((x-lo)*111320*math.cos(math.radians(la)),(y-la)*110990)
def L(name):
    o=[]
    for e in json.load(open(name+'.json')):e['m']=transform(xy,shapely.from_wkt(e['g']));o.append(e)
    return o
