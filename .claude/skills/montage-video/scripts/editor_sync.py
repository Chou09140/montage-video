#!/usr/bin/env python3
"""
Lien avec le « Studio montage » (page d'édition de Maritchu, artifact claude.ai).

  python editor_sync.py export <dossier> --id <id_video> --titre "Titre" --video-url /_blob/xxx
      → écrit montage_travail/editeur_doc.json : le document à enregistrer dans la base de l'éditeur
        (collection "videos", document <id_video>) avec l'outil ArtifactData (action "set").

  python editor_sync.py import <dossier> <doc.json>
      → applique les modifications faites dans l'éditeur (doc lu avec ArtifactData "get") :
        motion.json (animations), corrections.json (sous-titres), edl.json (coupes).
        Ensuite : relancer cut.py (recale les animations si les coupes ont changé) puis render.py.
"""
import json, sys
from datetime import datetime, timezone
from pathlib import Path

INTERNAL = {"supprime", "ajoute", "suggestion"}


def groups_of(words):
    MAX_CHARS, MAX_WORDS = 32, 6
    out, cur = [], []
    for w in words:
        prev = cur[-1] if cur else None
        ln = len(" ".join(x["w"] for x in cur)) + len(w["w"]) + 1
        if prev and (ln > MAX_CHARS or len(cur) >= MAX_WORDS or w["s"] - prev["e"] > 0.35 or w.get("clip") != prev.get("clip")):
            out.append(cur); cur = []
        cur.append(w)
        if w["w"][-1:] in ".!?…":
            out.append(cur); cur = []
        elif w["w"][-1:] in ",;:" and len(cur) >= 3 and len(" ".join(x["w"] for x in cur)) > 12:
            out.append(cur); cur = []
    if cur:
        out.append(cur)
    return out


def export(folder, vid, titre, video_url):
    work = Path(folder).expanduser().resolve() / "montage_travail"
    motion = json.loads((work / "motion.json").read_text())
    wc = json.loads((work / "words_cut.json").read_text())
    edl = json.loads((work / "edl.json").read_text())
    theme = motion.get("theme")
    if not theme:
        try:
            theme = json.loads((work / "props_final.json").read_text()).get("theme")
        except Exception:
            theme = "sombre"
    phrases = [{"s": round(g[0]["s"], 2), "e": round(g[-1]["e"], 2), "texte": " ".join(w["w"] for w in g)}
               for g in groups_of(wc["words"])]
    clips = [{"id": c["id"], "texte": c["text"], "keep": bool(c.get("keep", True)), "reason": c.get("reason", "")}
             for c in edl["clips"]]
    segs = json.loads((work / "segments.json").read_text()) if (work / "segments.json").exists() else []
    doc = {"titre": titre, "duree": wc["duration"], "theme": theme or "sombre", "video_url": video_url,
           "motion": motion, "phrases": phrases, "clips": clips, "segments": segs,
           "retouches": {"segs": {}, "coupes": []}, "note": "", "statut": "nouveau",
           "maj": datetime.now(timezone.utc).isoformat()}
    out = work / "editeur_doc.json"
    out.write_text(json.dumps(doc, ensure_ascii=False))
    print(f"Document éditeur prêt : {out} ({out.stat().st_size // 1024} Ko) — id « {vid} »")


def do_import(folder, doc_path):
    work = Path(folder).expanduser().resolve() / "montage_travail"
    doc = json.loads(Path(doc_path).read_text())
    doc = doc.get("data", doc)  # accepte la réponse brute d'ArtifactData
    report = []

    # 1. Animations
    m = doc["motion"]
    orig_events = [dict(e) for e in m.get("events", [])]
    kept = []
    for e in m.get("events", []):
        if e.get("supprime"):
            report.append(f"supprimé : {e['type']} à {e['start']} s")
            continue
        if e.get("ajoute"):
            report.append(f"ajouté : {e['type']} à {e['start']} s")
        kept.append({k: v for k, v in e.items() if k not in INTERNAL and v is not None})
    m["events"] = kept
    (work / "motion.json").write_text(json.dumps(m, ensure_ascii=False, indent=1))

    # 2. Sous-titres modifiés -> corrections.json (par phrase, retrouvée par son texte)
    cp = work / "corrections.json"
    corr = json.loads(cp.read_text()) if cp.exists() else {}
    ph = [p for p in doc.get("phrases", []) if p.get("texte_modifie") not in (None, "", p["texte"])]
    if ph:
        lst = corr.setdefault("phrases", [])
        for p in ph:
            lst.append({"avant": p["texte"], "apres": p["texte_modifie"]})
            report.append(f"sous-titre : « {p['texte']} » → « {p['texte_modifie']} »")
        cp.write_text(json.dumps(corr, ensure_ascii=False, indent=1))

    # 3. Coupes
    edl = json.loads((work / "edl.json").read_text())
    by_id = {c["id"]: c for c in edl["clips"]}
    cuts_changed = False
    for c in doc.get("clips", []):
        e = by_id.get(c["id"])
        if e is not None and bool(e.get("keep", True)) != bool(c["keep"]):
            e["keep"] = bool(c["keep"])
            if not e["keep"]:
                e["reason"] = e.get("reason") or "coupée par Maritchu"
            cuts_changed = True
            report.append(("phrase remise : « " if c["keep"] else "phrase coupée : « ") + c["texte"] + " »")

    # 4. Retouches de la frise vidéo -> plages à ajouter / retirer (temps des rushes)
    segs = doc.get("segments", [])
    ret = doc.get("retouches") or {}
    man = edl.setdefault("manuel", {"ajouter": [], "retirer": []})
    man.setdefault("ajouter", []); man.setdefault("retirer", [])
    for k, r in (ret.get("segs") or {}).items():
        sg = segs[int(k)]
        f, a, b = sg["file"], sg["a"], sg["b"]
        if r.get("supprime"):
            man["retirer"].append({"file": f, "a": a, "b": b}); report.append(f"morceau {int(k)+1} supprimé"); cuts_changed = True
            continue
        d0, d1 = r.get("debut", 0) or 0, r.get("fin", 0) or 0
        if d0 > 0: man["ajouter"].append({"file": f, "a": a - d0, "b": a})
        if d0 < 0: man["retirer"].append({"file": f, "a": a, "b": a - d0})
        if d1 > 0: man["ajouter"].append({"file": f, "a": b, "b": b + d1})
        if d1 < 0: man["retirer"].append({"file": f, "a": b + d1, "b": b})
        if d0 or d1:
            report.append(f"morceau {int(k)+1} : début {d0:+.2f} s, fin {d1:+.2f} s"); cuts_changed = True
    for c in ret.get("coupes") or []:
        for sg in segs:
            lo, hi = max(c["de"], sg["out"]), min(c["a"], sg["out"] + sg["b"] - sg["a"])
            if hi > lo:
                man["retirer"].append({"file": sg["file"], "a": sg["a"] + lo - sg["out"], "b": sg["a"] + hi - sg["out"]})
        report.append(f"passage coupé : {c['de']} s → {c['a']} s"); cuts_changed = True
    (work / "edl.json").write_text(json.dumps(edl, ensure_ascii=False, indent=1))

    # 5. Suggestions à traiter par Claude
    sugg = []
    if (doc.get("note") or "").strip():
        sugg.append(f"REMARQUE GÉNÉRALE : {doc['note'].strip()}")
    for e in orig_events:
        if e.get("suggestion"):
            sugg.append(f"SUGGESTION sur {e['type']} à {e['start']} s ({e.get('titre') or e.get('mot') or e.get('texte') or e.get('bouton') or ''}) : {e['suggestion']}")
    for k, r in (ret.get("segs") or {}).items():
        if r.get("suggestion"):
            sg = segs[int(k)]
            sugg.append(f"SUGGESTION sur le morceau {int(k)+1} ({sg['out']} s dans le montage) : {r['suggestion']}")

    print("\n".join(report) or "Aucune modification.")
    if sugg:
        print("\n--- Suggestions de Maritchu (à appliquer à la main, puis lui dire ce qui a été fait) ---")
        print("\n".join(sugg))
    print("COUPES_MODIFIEES" if cuts_changed else "COUPES_INCHANGEES")


if __name__ == "__main__":
    if sys.argv[1] == "export":
        a = sys.argv[2:]
        folder = a[0]
        opt = {a[i]: a[i + 1] for i in range(1, len(a) - 1, 2)}
        export(folder, opt["--id"], opt.get("--titre", opt["--id"]), opt.get("--video-url", ""))
    else:
        do_import(sys.argv[2], sys.argv[3])
