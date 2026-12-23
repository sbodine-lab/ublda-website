"""Writes ways.json: traffic lanes (from lanes.json, made by render.py) and the main walks, in metres.
python ways.py <folder with the Overture extracts> <lanes.json> <ways.json>"""
import json,sys,os
SRC,LAN,OUT=map(os.path.abspath,sys.argv[1:4]);sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));os.chdir(SRC)
from overture import L
from shapely.geometry import LineString,box
from shapely.ops import linemerge
F=box(-190,-150,190,115);S=L('segment')
def line(ids,name,width):
    g=linemerge([S[i]['m'] for i in ids]) if len(ids)>1 else S[ids[0]]['m'];g=g.intersection(box(-205,-165,205,130))
    out=[]
    for l in getattr(g,'geoms',[g]):
        if l.geom_type=='LineString' and l.length>4:out.append(dict(name=name,width=width,points=[[round(x,2),round(y,2)] for x,y in l.coords]))
    return out
w=[dict(name='Tappan, Ross side',width=3.2,points=[[-18.2,46],[-18.0,20],[-17.9,-40],[-17.7,-90]])]
w+=line([131],'Tappan, west side',2)+line([236],'north of Ross',3.4)+line([240],'north of Blau',3)+line([229],'between Ross and the garage',3.6)+line([233],'between Ross and Kresge',2.6)+line([217],'south to Hill',2.4)+line([203],'Hill, north side',2)+line([214],'Hill, south side',2)+line([125],'Monroe, south side',1.8)+line([227],'East University, west side',2.2)
w.append(dict(name='Ross entrance',width=5,points=[[-18,9.4],[-10,9.6],[-3.4,9.8]]))
w.append(dict(name='garden walk beside the auditorium',width=3.4,points=[[-1,38.4],[15,38.0],[35,37.2],[54,37.4]]))
lanes=json.load(open(LAN))
json.dump(dict(frame=dict(origin=[42.2729,-83.7379],units='metres',x='east',y='north',picture=dict(x=[-190,190],y=[-150,115],pixels=[3840,2678]),camera=dict(position=[-25,10,380],note='straight down; a point at height z shifts away from (-25,10) by the factor 380/(380-z)')),lanes=lanes,walks=w),open(OUT,'w'),indent=0,separators=(',',':'))
print(len(lanes),[(l['street'],l['direction'],l['points'][0],l['points'][-1]) for l in lanes]);print(len(w),[(l['name'],len(l['points'])) for l in w])
