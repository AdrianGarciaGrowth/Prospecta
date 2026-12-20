#!/usr/bin/env python3
"""Run Prospecta locally and retrieve open Overture Places by area. No API key."""
import argparse
import json
import math
import os
import re
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError
import shutil
import subprocess
import tempfile
import threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs

ROOT = Path(__file__).resolve().parent
WEB = ROOT if (ROOT / "index.html").is_file() else ROOT.parent / "dist"
LOCK = threading.Lock()

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(WEB), **kwargs)

    def send_json(self, payload, status=200):
        data = json.dumps(payload, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_POST(self):
        if urlparse(self.path).path != "/api/gemini":
            return self.send_json({"error":"Ruta no encontrada."},404)
        host = self.headers.get("Host", "")
        origin = self.headers.get("Origin", "")
        if host not in (f"127.0.0.1:{self.server.server_port}", f"localhost:{self.server.server_port}") or origin != "http://" + host or self.headers.get("Sec-Fetch-Site") not in (None,"same-origin"):
            return self.send_json({"error":"Solo se permiten solicitudes desde Prospecta local."},403)
        key = os.environ.get("GEMINI_API_KEY","").strip()
        if not key:
            return self.send_json({"error":"Configura GEMINI_API_KEY en el servidor local y reinícialo."},400)
        model = os.environ.get("GEMINI_MODEL","gemini-3.5-flash-lite")
        if not re.fullmatch(r"gemini-[a-zA-Z0-9.-]+", model):
            return self.send_json({"error":"GEMINI_MODEL no es válido."},400)
        try:
            size = int(self.headers.get("Content-Length","0"))
            if not 1 <= size <= 25000:
                raise ValueError()
            prompt = json.loads(self.rfile.read(size)).get("prompt","")
            if not isinstance(prompt,str) or not 1 <= len(prompt) <= 10000:
                raise ValueError()
        except (ValueError,AttributeError):
            return self.send_json({"error":"Solicitud de diseño no válida."},400)
        payload = {"contents":[{"parts":[{"text":prompt}]}],"generationConfig":{"responseMimeType":"application/json","maxOutputTokens":2048}}
        req = Request(f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
                      data=json.dumps(payload).encode(),headers={"Content-Type":"application/json","x-goog-api-key":key},method="POST")
        try:
            with urlopen(req,timeout=90) as response:
                result = json.loads(response.read(2*1024*1024))
            text = "".join(p.get("text","") for p in result.get("candidates",[{}])[0].get("content",{}).get("parts",[]) if not p.get("thought"))
            if not text:
                return self.send_json({"error":"Gemini devolvió una respuesta vacía."},502)
            return self.send_json({"text":text})
        except HTTPError as e:
            messages = {400:"Solicitud o clave no válida.",401:"Clave de Gemini no válida.",403:"No tienes acceso a ese modelo.",404:"Modelo no disponible. Configura GEMINI_MODEL.",429:"Se alcanzó la cuota de Gemini."}
            return self.send_json({"error":messages.get(e.code,"Gemini API respondió con un error.")},e.code if e.code in messages else 502)
        except (OSError,ValueError,IndexError,KeyError):
            return self.send_json({"error":"No se pudo completar la conexión con Gemini API."},502)

    def do_GET(self):
        u = urlparse(self.path)
        if u.path == "/api/health":
            return self.send_json({"overture": bool(shutil.which("overturemaps"))})
        if u.path != "/api/overture":
            return super().do_GET()
        # Refuse requests from remote webpages and bind server to localhost.
        if self.headers.get("Sec-Fetch-Site") not in (None, "same-origin", "none"):
            return self.send_json({"error": "Solicitud externa no permitida."}, 403)
        q = parse_qs(u.query)
        try:
            lat, lon, radius = (float(q[k][0]) for k in ("lat", "lon", "radius"))
            if not all(map(math.isfinite,(lat,lon,radius))) or not -85 <= lat <= 85 or not -180 <= lon <= 180 or not 100 <= radius <= 5000:
                raise ValueError()
        except (KeyError, IndexError, ValueError):
            return self.send_json({"error":"Utiliza coordenadas válidas y radio entre 100 y 5000 metros."}, 400)
        cli = shutil.which("overturemaps")
        if not cli:
            return self.send_json({"error":"Modo Overture automático: instala overturemaps con python -m pip install overturemaps y reinicia el servidor."})
        if not LOCK.acquire(blocking=False):
            return self.send_json({"error":"Modo Overture automático: ya hay una descarga en curso."})
        try:
            dy=radius/111320
            dx=radius/(111320*max(math.cos(math.radians(lat)),0.08))
            west,east=max(-180,lon-dx),min(180,lon+dx)
            south,north=max(-85,lat-dy),min(85,lat+dy)
            bbox=f"{west:.6f},{south:.6f},{east:.6f},{north:.6f}"
            with tempfile.TemporaryDirectory(prefix="prospecta-") as td:
                out=Path(td)/"places.geojson"
                run=subprocess.run([cli,"download","--bbox="+bbox,"-f","geojson","--type=place","-o",str(out)],capture_output=True,text=True,timeout=165,check=False)
                if run.returncode or not out.exists():
                    return self.send_json({"error":"Modo Overture automático: no se pudo descargar el área. Revisa internet, actualiza overturemaps o reduce el radio."})
                if out.stat().st_size>100*1024*1024:
                    return self.send_json({"error":"Modo Overture automático: archivo demasiado grande. Reduce el radio."})
                result=json.loads(out.read_text(encoding="utf-8"))
                if result.get("type")!="FeatureCollection":
                    return self.send_json({"error":"Modo Overture automático: formato de datos inesperado."})
                return self.send_json(result)
        except (subprocess.TimeoutExpired,OSError,ValueError) as e:
            return self.send_json({"error":"Modo Overture automático: la descarga falló o superó el tiempo disponible. Intenta con un área menor."})
        finally:
            LOCK.release()

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--port",type=int,default=8765)
    args=p.parse_args()
    server=ThreadingHTTPServer(("127.0.0.1",args.port),Handler)
    print(f"Prospecta: http://127.0.0.1:{args.port}",flush=True)
    print("Pulsa Ctrl+C para cerrar el servidor.",flush=True)
    try: server.serve_forever()
    except KeyboardInterrupt: pass
    finally: server.server_close()

