# La fenêtre de droite : montre les pages d'aperçus (polices, couleurs, planche, propositions A/B/C).
# Usage (en arrière-plan, depuis son dossier) : ~/studio-outils/python/bin/python -I serveur.py --port 3220
# Puis ouvrir http://localhost:3220/?page=<nom> dans le panneau de droite de l'app Claude.
# Ne sert que les fichiers de SON dossier, et seulement sur son ordinateur (127.0.0.1).
import argparse
import json
import mimetypes
import os
import sys
import urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import chemins  # noqa: E402

ICI = Path(__file__).resolve().parent


class Pages(BaseHTTPRequestHandler):
    studio = None

    def log_message(self, *a):
        pass

    def envoyer(self, code, corps, type_):
        self.send_response(code)
        self.send_header("Content-Type", type_)
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(corps)))
        self.end_headers()
        self.wfile.write(corps)

    def do_GET(self):
        url = urllib.parse.urlparse(self.path)
        q = urllib.parse.parse_qs(url.query)
        if url.path in ("/", "/voir"):
            return self.envoyer(200, (ICI / "visionneuse.html").read_bytes(), "text/html; charset=utf-8")
        if url.path == "/api/page":
            nom = os.path.basename(q.get("nom", [""])[0])
            f = Path(chemins.dossier(self.studio, "apercus", "pages", f"{nom}.json"))
            if not nom or not f.exists():
                return self.envoyer(404, b'{"erreur": "pas encore de page"}', "application/json")
            page = json.loads(f.read_text(encoding="utf-8"))
            # la version change dès que la page ou une de ses images change : la fenêtre se met à jour seule
            dates = [f.stat().st_mtime] + [(Path(self.studio) / i).stat().st_mtime for r in page.get("rangees", [])
                                           for i in r.get("images", []) if (Path(self.studio) / i).exists()]
            page["version"] = str(int(max(dates) * 1000))
            return self.envoyer(200, json.dumps(page, ensure_ascii=False).encode(), "application/json; charset=utf-8")
        if url.path == "/api/studio":  # le dossier servi : la fenêtre d'une autre cliente (ou d'un autre test) ne doit pas servir
            return self.envoyer(200, json.dumps({"studio": str(Path(self.studio).resolve())}, ensure_ascii=False).encode(),
                                "application/json; charset=utf-8")
        if url.path == "/api/pages":
            d = Path(chemins.dossier(self.studio, "apercus", "pages"))
            noms = sorted((p.stem for p in d.glob("*.json")), key=lambda n: -(d / f"{n}.json").stat().st_mtime) if d.exists() else []
            return self.envoyer(200, json.dumps(noms).encode(), "application/json")
        if url.path == "/fichier":
            chemin = (Path(self.studio) / q.get("chemin", [""])[0]).resolve()
            if Path(self.studio).resolve() not in chemin.parents or not chemin.is_file():
                return self.envoyer(404, b"introuvable", "text/plain")
            return self.envoyer(200, chemin.read_bytes(), mimetypes.guess_type(chemin.name)[0] or "application/octet-stream")
        self.envoyer(404, b"introuvable", "text/plain")


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--port", type=int, default=3220)
    p.add_argument("--studio")
    a = p.parse_args()
    Pages.studio = chemins.studio(a.studio)
    serveur = ThreadingHTTPServer(("127.0.0.1", a.port), Pages)
    print(f"Fenêtre prête : http://localhost:{a.port}/?page=<nom>", flush=True)
    serveur.serve_forever()


if __name__ == "__main__":
    main()
