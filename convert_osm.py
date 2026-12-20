#!/usr/bin/env python3
"""Convert a regional .osm.pbf extract to a lightweight Prospecta OSM JSON file."""
import argparse
import json
import sys
from pathlib import Path

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("input",type=Path)
    p.add_argument("output",type=Path)
    p.add_argument("--bbox",type=float,nargs=4,metavar=("WEST","SOUTH","EAST","NORTH"),help="optional bounding box in longitude/latitude")
    args=p.parse_args()
    try:
        import osmium
    except ImportError:
        sys.exit("Instala pyosmium: python -m pip install osmium")
    if not args.input.is_file():
        sys.exit("No se encontró el archivo de entrada.")
    kinds={"amenity","shop","tourism","office","craft","leisure","healthcare"}
    general={"name","phone","email","website","url","whatsapp","instagram","facebook","tiktok","linkedin","twitter","youtube"}
    amenity={"restaurant","cafe","fast_food","bar","pub","ice_cream","clinic","doctors","dentist","pharmacy","veterinary","car_rental"}
    tourism={"hotel","hostel","guest_house","motel","apartment"}
    leisure={"fitness_centre","sports_centre"}
    def business(t):
        return bool(t.get("name")) and (bool(t.get("shop")) or bool(t.get("office")) or bool(t.get("craft")) or bool(t.get("healthcare")) or t.get("amenity") in amenity or t.get("tourism") in tourism or t.get("leisure") in leisure)
    def within(lat,lon):
        if not args.bbox:return True
        west,south,east,north=args.bbox
        return west<=lon<=east and south<=lat<=north
    args.output.parent.mkdir(parents=True,exist_ok=True)
    tmp=args.output.with_suffix(args.output.suffix+".tmp")
    n=0
    with tmp.open("w",encoding="utf-8") as f:
        f.write('{"source":"OpenStreetMap contributors","license":"ODbL 1.0","elements":[')
        class Handler(osmium.SimpleHandler):
            def add(self,o,kind,lat,lon):
                nonlocal n
                if not within(lat,lon):return
                t=dict(o.tags)
                if not business(t):return
                tags={k:v for k,v in t.items() if k in kinds|general or k.startswith(("contact:","addr:"))}
                e={"type":kind,"id":o.id,"lat":lat,"lon":lon,"tags":tags}
                if n:f.write(",")
                json.dump(e,f,ensure_ascii=False,separators=(",",":"))
                n+=1
            def node(self,n):
                if n.location.valid() and n.tags.get("name"):
                    self.add(n,"node",n.location.lat,n.location.lon)
            def way(self,w):
                if not w.tags.get("name") or not business(dict(w.tags)):return
                coords=[(node.location.lat,node.location.lon) for node in w.nodes if node.location.valid()]
                if coords:self.add(w,"way",sum(c[0] for c in coords)/len(coords),sum(c[1] for c in coords)/len(coords))
        Handler().apply_file(str(args.input),locations=True,idx="flex_mem")
        f.write("]}")
    tmp.replace(args.output)
    print(f"{n} negocios guardados en {args.output}. Importa este JSON en Prospecta.")
if __name__=="__main__":main()
