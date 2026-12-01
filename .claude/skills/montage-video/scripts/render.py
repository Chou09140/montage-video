#!/usr/bin/env python3
"""
ÉTAPE 3 — Rendu final avec Remotion.

  python render.py <dossier_rushes> [--apercu 1.5,8,20] [--seulement final] [--nom ma_video]

Lit montage_travail/motion.json (écrit par Claude) + words_cut.json + cut.mp4 et produit dans <dossier>/exports/ :
  <nom>_final.mp4              vidéo montée avec animations, sous-titres, zooms et effets sonores
  <nom>_sans_animations.mp4    le montage seul (coupes), pour retoucher dans CapCut
  <nom>_animations.mov         animations + sous-titres sur fond transparent (ProRes 4444)
  <nom>_effets_sonores.wav     piste des effets sonores seule (calée sur le montage)
  <nom>_resume.md              résumé : ce qui a été coupé et ajouté, avec minutages

--apercu 1.5,8,20 : rend seulement des images fixes à ces secondes (contrôle rapide) dans montage_travail/apercu/
"""
import argparse, json, os, shutil, subprocess, sys
from pathlib import Path

SKILL = Path(__file__).resolve().parent.parent
REMOTION = SKILL / "remotion"
FPS = 30


def mmss(t):
    t = max(0, t)
    return f"{int(t // 60):02d}:{t % 60:05.2f}"


def detect_theme(video):
    """'clair' si le haut de l'image (zone des titres) est lumineux, sinon 'sombre'."""
    try:
        out = subprocess.run(
            ["ffmpeg", "-v", "error", "-i", str(video), "-vf", "fps=1,crop=iw:ih*0.35:0:ih*0.1,scale=64:-1,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-",
             "-f", "null", "-"], capture_output=True, text=True).stdout
        vals = [float(l.split("=")[1]) for l in out.splitlines() if "YAVG" in l]
        y = sum(vals) / len(vals)
        return "clair" if y > 150 else "sombre"
    except Exception:
        return "sombre"


def _browser():
    """Navigateur de rendu : variable MONTAGE_BROWSER, sinon Chromium pré-installé (machines cloud)."""
    if os.environ.get("MONTAGE_BROWSER"):
        return os.environ["MONTAGE_BROWSER"]
    import glob
    hits = sorted(glob.glob("/opt/pw-browsers/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell"))
    return hits[-1] if hits else None


def remotion(args, cwd=REMOTION):
    cmd = ["npx", "remotion"] + args
    if _browser() and args[0] != "bundle":
        cmd += ["--browser-executable", _browser()]
    print("  →", " ".join(a if len(a) < 60 else "…" for a in cmd[2:4]), args[2] if len(args) > 2 else "")
    r = subprocess.run(cmd, cwd=cwd)
    if r.returncode != 0:
        raise SystemExit("Le rendu Remotion a échoué (voir le message ci-dessus).")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("folder")
    ap.add_argument("--apercu", default="")
    ap.add_argument("--seulement", default="", help="final, plain, sfx, overlay (fond vert), srt, alpha (transparent) ; défaut : final,plain,sfx,overlay,srt")
    ap.add_argument("--nom", default="")
    ap.add_argument("--calque-sans-sous-titres", action="store_true",
                    help="la couche CapCut (fond vert) sans les sous-titres (si elle les refait avec le .srt)")
    a = ap.parse_args()

    folder = Path(a.folder).expanduser().resolve()
    work = folder / "montage_travail"
    exports = folder / "exports"
    exports.mkdir(exist_ok=True)
    name = a.nom or folder.name.replace(" ", "_")

    motion = json.loads((work / "motion.json").read_text())
    wc = json.loads((work / "words_cut.json").read_text())

    # Effets sonores dans le dossier public
    # Dossier "public" de Remotion : uniquement la vidéo coupée + les effets sonores
    public = work / "public"
    if public.exists():
        shutil.rmtree(public)
    (public / "sfx").mkdir(parents=True)
    shutil.copytree(SKILL / "assets" / "sfx", public / "sfx", dirs_exist_ok=True)
    if (folder / "broll").is_dir():
        shutil.copytree(folder / "broll", public / "broll")
    try:
        os.link(work / "cut.mp4", public / "cut.mp4")
    except OSError:
        shutil.copy(work / "cut.mp4", public / "cut.mp4")

    theme = motion.get("theme") or detect_theme(work / "cut.mp4")
    print(f"Thème des textes : {theme}")
    base = {"video": "cut.mp4", "duration": wc["duration"], "theme": theme, "words": wc["words"], "motion": motion}

    def props(mode):
        p = work / f"props_{mode}.json"
        p.write_text(json.dumps(dict(base, mode=mode), ensure_ascii=False))
        return str(p)

    # On "empaquette" le projet une seule fois, puis tous les rendus réutilisent le paquet
    bundle = work / "bundle"
    if bundle.exists():
        shutil.rmtree(bundle)
    print("Préparation du moteur d'animation…")
    remotion(["bundle", "src/index.ts", f"--out-dir={bundle}", f"--public-dir={public}"])
    common = [str(bundle), "Montage"]
    pub = []

    if a.apercu:
        outdir = work / "apercu"
        outdir.mkdir(exist_ok=True)
        pf = props("final")
        for s in a.apercu.split(","):
            f = int(round(float(s) * FPS))
            remotion(["still"] + common + [str(outdir / f"apercu_{float(s):06.2f}.png"), f"--props={pf}", f"--frame={f}", "--scale=0.5"] + pub)
        print(f"✅ Aperçus dans {outdir}")
        return

    # Par défaut : finale + sans animations + effets sonores. La couche transparente (très lourde) sur demande.
    default = os.environ.get("MONTAGE_EXPORTS", "final,plain,sfx,overlay,srt")
    todo = set((a.seulement or default).split(","))
    if "final" in todo:
        print("Rendu de la vidéo finale…")
        remotion(["render"] + common + [str(exports / f"{name}_final.mp4"), f"--props={props('final')}",
                  "--codec=h264", "--crf=18", "--pixel-format=yuv420p", "--audio-bitrate=192k"] + pub)
    if "plain" in todo:
        shutil.copy(work / "cut.mp4", exports / f"{name}_sans_animations.mp4")
    if "overlay" in todo:
        # Kit CapCut : animations + sous-titres sur fond VERT (léger, compatible téléphone et ordinateur)
        print("Rendu des animations sur fond vert (pour CapCut)…")
        pv = work / "props_overlay_vert.json"
        mo = dict(motion, sous_titres=False) if a.calque_sans_sous_titres else motion
        pv.write_text(json.dumps(dict(base, mode="overlay", fond="#00FF00", motion=mo), ensure_ascii=False))
        remotion(["render"] + common + [str(exports / f"{name}_animations_fond_vert.mp4"), f"--props={pv}",
                  "--codec=h264", "--crf=18", "--pixel-format=yuv420p", "--muted"] + pub)
    if "alpha" in todo:
        # Sur demande : vraie transparence (codec Animation, ~80 Mo/min)
        print("Rendu des animations sur fond transparent…")
        tmp = work / "animations_prores.mov"
        remotion(["render"] + common + [str(tmp), f"--props={props('overlay')}",
                  "--codec=prores", "--prores-profile=4444", "--pixel-format=yuva444p10le", "--image-format=png", "--muted"] + pub)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(tmp), "-c:v", "qtrle", "-pix_fmt", "argb",
                        str(exports / f"{name}_animations_transparentes.mov")], check=True)
        tmp.unlink()
    if "srt" in todo:
        write_srt(wc["words"], exports / f"{name}_sous_titres.srt")
    if "sfx" in todo:
        print("Export de la piste d'effets sonores…")
        remotion(["render"] + common + [str(exports / f"{name}_effets_sonores.wav"), f"--props={props('sfx')}", "--codec=wav"] + pub)

    write_summary(folder, work, exports, name, motion, wc)
    make_capcut_kit(exports, name)


def make_capcut_kit(exports, name):
    """Dossier « kit CapCut » (et sa version .zip) : les fichiers à importer dans CapCut + le mode d'emploi."""
    import zipfile
    kit = exports / f"{name}_kit_capcut"
    if kit.exists():
        shutil.rmtree(kit)
    kit.mkdir()
    order = [("_sans_animations.mp4", "1_video_sans_animations.mp4"),
             ("_animations_fond_vert.mp4", "2_animations_fond_vert.mp4"),
             ("_effets_sonores.wav", "3_effets_sonores.wav"),
             ("_sous_titres.srt", "sous_titres_facultatif.srt")]
    for suffix, new in order:
        src = exports / f"{name}{suffix}"
        if not src.exists():
            continue
        wav = exports / f"{name}_effets_sonores.wav"
        if suffix == "_animations_fond_vert.mp4" and wav.exists():
            # les effets sonores sont AUSSI intégrés au calque : ils restent synchronisés si on le déplace
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-i", str(wav), "-map", "0:v", "-map", "1:a",
                            "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", str(kit / new)], check=True)
        elif suffix == "_effets_sonores.wav":
            # MP3 : CapCut refuse parfois les WAV
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-c:a", "libmp3lame", "-b:a", "192k",
                            str(kit / "3_effets_sonores.mp3")], check=True)
        else:
            shutil.copy(src, kit / new)
    (kit / "LISEZ-MOI.txt").write_text(
        "KIT CAPCUT - tout est deja synchronise, tout se place a 0:00\n\n"
        "1. Ouvre CapCut > Creer un projet > Importer : selectionne les fichiers 1 et 2.\n"
        "2. Glisse 1_video_sans_animations.mp4 sur la ligne de montage, tout a gauche.\n"
        "3. Glisse 2_animations_fond_vert.mp4 AU-DESSUS, tout a gauche.\n"
        "   Clique dessus > Supprimer l'arriere-plan > Incrustation chromatique > pipette sur le vert > intensite 20-30.\n"
        "4. Les effets sonores sont DEJA dans le fichier 2 (rien a faire).\n"
        "   Le fichier 3_effets_sonores.mp3 est la meme piste seule, si tu preferes la gerer a part\n"
        "   (dans ce cas, coupe le son du fichier 2).\n\n"
        "Le fichier .srt est facultatif : ne pas double-cliquer dessus.\n"
        "Il sert seulement a importer les sous-titres en texte dans CapCut (Texte > Sous-titres > Importer).\n", encoding="utf-8")
    zp = exports / f"{name}_kit_capcut.zip"
    with zipfile.ZipFile(zp, "w", zipfile.ZIP_STORED) as z:
        for f in sorted(kit.iterdir()):
            z.write(f, f"{kit.name}/{f.name}")
    print(f"Kit CapCut : {zp.name} ({zp.stat().st_size / 1e6:.0f} Mo)")


LABELS = {
    "titre_intro": "Titre animé d'ouverture", "mot_cle": "Mot-clé à l'écran", "chiffre": "Chiffre animé",
    "etiquette": "Étiquette suspendue", "legende": "Légende manuscrite", "todo": "To-do liste animée",
    "carte": "Carte d'étapes", "pastilles": "Pastilles qui défilent", "zoom": "Zoom", "transition": "Transition plein écran",
    "flash": "Transition flash", "cta": "Appel à l'action", "titre_section": "Titre de partie",
    "liste_manuscrite": "Liste manuscrite", "sticker": "Sticker", "image": "Image / B-roll",
}


def describe(ev):
    t = ev["type"]
    if t == "titre_intro": return f"« {(ev.get('surtitre') or '') + ' ' + (ev.get('titre') or ev.get('mot', ''))} »".replace("«  ", "« ")
    if t in ("mot_cle", "etiquette", "transition"): return f"« {((ev.get('surtitre') or '') + ' ' + ev.get('mot', '')).strip()} »"
    if t == "chiffre": return f"{ev.get('prefixe', '')}{ev.get('valeur')}{ev.get('suffixe', '')} {ev.get('legende', '')}".strip()
    if t == "todo": return f"{ev.get('titre', '')} : " + ", ".join(i["texte"] for i in ev.get("items", []))
    if t == "carte": return f"{ev.get('titre')} → " + ", ".join(ev.get("etapes", []))
    if t == "pastilles": return ", ".join(ev.get("mots", []))
    if t == "legende": return ev.get("texte", "")
    if t == "zoom": return f"{ev.get('style', 'doux')} ×{ev.get('force', '')}".rstrip("×")
    if t == "titre_section": return f"« {ev.get('titre', '').replace(chr(10), ' ')} » {ev.get('sous_titre', '')}".strip()
    if t == "liste_manuscrite": return ", ".join(i["texte"] for i in ev.get("items", []))
    if t == "sticker": return ev.get("texte", "")
    if t == "image": return f"{ev.get('fichier')} ({ev.get('mode', 'plein')})"
    if t == "cta": return f"bouton « {ev.get('bouton')} » — {ev.get('texte', '')}"
    return ""


def write_srt(words, out):
    """Sous-titres au format SRT (importables et modifiables dans CapCut), mêmes groupes que la vidéo."""
    MAX_CHARS, MAX_WORDS = 32, 6
    groups, cur = [], []
    for w in words:
        prev = cur[-1] if cur else None
        ln = len(" ".join(x["w"] for x in cur)) + len(w["w"]) + 1
        if prev and (ln > MAX_CHARS or len(cur) >= MAX_WORDS or w["s"] - prev["e"] > 0.35 or w.get("clip") != prev.get("clip")):
            groups.append(cur); cur = []
        cur.append(w)
        if w["w"][-1:] in ".!?…":
            groups.append(cur); cur = []
        elif w["w"][-1:] in ",;:" and len(cur) >= 3 and len(" ".join(x["w"] for x in cur)) > 12:
            groups.append(cur); cur = []
    if cur:
        groups.append(cur)

    def ts(t):
        ms = int(round(max(0, t) * 1000))
        return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"

    lines = []
    for i, g in enumerate(groups):
        end = g[-1]["e"] + 0.3
        if i + 1 < len(groups):
            end = min(end, groups[i + 1][0]["s"])
        txt = " ".join(w["w"] for w in g).rstrip(".,;:")
        lines += [str(i + 1), f"{ts(g[0]['s'])} --> {ts(end)}", txt, ""]
    out.write_text("\n".join(lines), encoding="utf-8")


def write_summary(folder, work, exports, name, motion, wc):
    cuts = json.loads((work / "cuts.json").read_text())
    rem = cuts["removed"]
    by = {}
    for r in rem:
        key = "silence" if r["reason"] == "silence" else ("hésitation" if r["reason"] == "hésitation" else "phrase")
        by.setdefault(key, []).append(r)
    L = [f"# Résumé du montage — {name}", "",
         f"- Durée des rushes : **{mmss(cuts['source_duration'])}**",
         f"- Durée finale : **{mmss(cuts['cut_duration'])}** (−{cuts['source_duration'] - cuts['cut_duration']:.1f} s)", ""]
    L.append("## ✂️ Ce qui a été coupé (minutages dans les rushes d'origine)")
    phr = by.get("phrase", [])
    if phr:
        L.append("")
        L.append("**Phrases ratées / répétées / retirées :**")
        for r in phr:
            L.append(f"- `{r['source']}` {mmss(r['a'])} → {mmss(r['b'])} ({r['dur']:.1f} s) — {r['reason']} : « {r['text']} »")
    hes = by.get("hésitation", [])
    if hes:
        L.append("")
        L.append(f"**Hésitations retirées ({len(hes)}) :** " + ", ".join(f"{mmss(r['a'])} « {r['text']} »" for r in hes))
    sil = by.get("silence", [])
    if sil:
        tot = sum(r["dur"] for r in sil)
        L.append("")
        L.append(f"**Silences raccourcis : {len(sil)}** (total {tot:.1f} s). Les plus longs : " +
                 ", ".join(f"{mmss(r['a'])} ({r['dur']:.1f} s)" for r in sorted(sil, key=lambda r: -r["dur"])[:6]))
    L += ["", "## ✨ Ce qui a été ajouté (minutages dans la vidéo finale)", ""]
    evs = list(motion.get("events", []))
    if motion.get("lower_third"):
        lt = motion["lower_third"]
        evs.append({"type": "lower_third_", "start": lt["start"], "txt": f"Lower third « {lt['nom']} · {lt['titre']} »"})
    for ev in sorted(evs, key=lambda e: e["start"]):
        if ev["type"] == "lower_third_":
            L.append(f"- **{mmss(ev['start'])}** — {ev['txt']}")
        else:
            L.append(f"- **{mmss(ev['start'])}** — {LABELS.get(ev['type'], ev['type'])} : {describe(ev)}")
    L.append(f"- Sous-titres animés sur toute la vidéo" if motion.get("sous_titres", True) else "- Sous-titres désactivés")
    L.append("- Effets sonores (whoosh, pop, clics) calés sur les animations")
    L += ["", "## 📁 Fichiers", ""]
    for f in sorted(exports.glob(f"{name}_*")):
        if f.suffix != ".md":
            L.append(f"- `{f.name}` ({f.stat().st_size / 1e6:.1f} Mo)")
    L += ["", "## 🎞️ Kit CapCut (tout est synchronisé, tout se place à 0:00)", "",
          "1. `_sans_animations.mp4` sur la piste principale.",
          "2. `_animations_fond_vert.mp4` en **superposition** (Incrustation) au-dessus, puis **Supprimer l'arrière-plan → Incrustation chromatique**, choisir le vert, intensité ≈ 20–30.",
          "3. `_effets_sonores.wav` en piste audio.",
          "4. (Facultatif) pour modifier le texte des sous-titres dans CapCut : importer `_sous_titres.srt` (Texte → Sous-titres → Importer) et demander à Claude une version des animations sans sous-titres.",
          "", "> Vraie transparence (sans fond vert, ~80 Mo/min) disponible sur demande : `_animations_transparentes.mov`."]
    out = exports / f"{name}_resume.md"
    out.write_text("\n".join(L))
    print("\n".join(L))
    print(f"\n✅ Terminé → {exports}")


if __name__ == "__main__":
    main()
