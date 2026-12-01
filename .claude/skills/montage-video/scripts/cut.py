#!/usr/bin/env python3
"""
ÉTAPE 2 — Premier montage (découpe) à partir de montage_travail/edl.json.

  python cut.py <dossier_rushes>

- Garde uniquement les mots des clips "keep": true (moins les "drop_words").
- Supprime les silences : toute pause > max_pause est raccourcie
  (on garde pad_before avant et pad_after après chaque prise de parole).
- Encode chaque morceau puis les assemble -> montage_travail/cut.mp4
  (audio normalisé à -14 LUFS, standard des réseaux sociaux).
- Écrit montage_travail/words_cut.json (mots re-minutés sur le montage)
  et montage_travail/cuts.json (ce qui a été coupé, pour le résumé).
"""
import json, math, re, subprocess, sys

FILLERS = {"euh", "heu", "euhh", "euuh", "hum", "hmm", "mmh", "mh", "hein", "bah", "beh", "ben"}
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

FPS = 30
WORK = None


def fr_floor(t):
    return math.floor(t * FPS + 1e-6) / FPS


def fr_ceil(t):
    return math.ceil(t * FPS - 1e-6) / FPS


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        sys.stderr.write(r.stderr[-3000:])
        raise SystemExit("FFmpeg a échoué")


_ENERGY = {}


def energy(files, f, work=None):
    """Niveau sonore (dB) par tranche de 10 ms + seuil de parole adapté au rush."""
    if f not in _ENERGY:
        import numpy as np
        raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(WORK / files[f]["norm"]), "-vn", "-ac", "1",
                              "-ar", "16000", "-f", "f32le", "-"], capture_output=True, check=True).stdout
        x = np.frombuffer(raw, dtype=np.float32)
        n = len(x) // 160
        rms = np.sqrt((x[: n * 160].reshape(n, 160) ** 2).mean(axis=1) + 1e-12)
        db = 20 * np.log10(rms)
        floor = float(np.percentile(db, 15))
        speech = float(np.percentile(db, 90))
        thr = min(max(floor + 0.35 * (speech - floor), -50.0), speech - 12)
        _ENERGY[f] = (db, thr)
    return _ENERGY[f]


def refine_with_energy(intervals, files, pb, pa, mp):
    import numpy as np
    out = []
    for iv in intervals:
        db, thr = energy(files, iv["file"])
        i0, i1 = int(iv["a"] * 100), int(math.ceil(iv["b"] * 100))
        seg = db[i0:i1] > thr
        # ignorer les "clics" isolés (< 40 ms)
        idx = np.flatnonzero(seg)
        if len(idx) == 0:
            out.append(iv); continue
        # repérer les zones de parole
        runs, start = [], idx[0]
        for k in range(1, len(idx)):
            if idx[k] - idx[k - 1] > 1:
                runs.append((start, idx[k - 1])); start = idx[k]
        runs.append((start, idx[-1]))
        runs = [r for r in runs if r[1] - r[0] >= 3]
        if not runs:
            out.append(iv); continue
        # regrouper les zones séparées par une pause courte
        groups, cur = [], [runs[0][0], runs[0][1]]
        for r0, r1 in runs[1:]:
            if (r0 - cur[1]) / 100 <= mp + pb + pa:
                cur[1] = r1
            else:
                groups.append(cur); cur = [r0, r1]
        groups.append(cur)
        parts = []
        for g0, g1 in groups:
            a = max(iv["a"], (i0 + g0) / 100 - pb)
            b = min(iv["b"], (i0 + g1 + 1) / 100 + pa)
            parts.append(dict(iv, a=a, b=b, words=[]))
        # chaque mot va dans UNE seule partie : celle qui contient (ou est la plus proche de) son milieu
        for w in iv["words"]:
            m = (w["s"] + w["e"]) / 2
            best = min(parts, key=lambda P: 0 if P["a"] <= m <= P["b"] else min(abs(m - P["a"]), abs(m - P["b"])))
            best["words"].append(w)
        out += parts
    return out


def apply_manual(intervals, man, by_file, files):
    """manuel = {"ajouter": [{file,a,b}], "retirer": [{file,a,b}]} : force à garder / à couper des plages."""
    add, rem = man.get("ajouter", []), man.get("retirer", [])
    if not add and not rem:
        return intervals
    per = {}
    for iv in intervals:
        per.setdefault(iv["file"], []).append([iv["a"], iv["b"]])
    for r in add:
        per.setdefault(r["file"], []).append([max(0.0, r["a"]), min(files[r["file"]]["duration"], r["b"])])
    out = []
    for f in sorted(per):
        spans = sorted(per[f])
        merged = []
        for a, b in spans:
            if merged and a <= merged[-1][1] + 0.01:
                merged[-1][1] = max(merged[-1][1], b)
            else:
                merged.append([a, b])
        for r in [r for r in rem if r["file"] == f]:
            nxt = []
            for a, b in merged:
                if r["b"] <= a or r["a"] >= b:
                    nxt.append([a, b]); continue
                if r["a"] > a: nxt.append([a, r["a"]])
                if r["b"] < b: nxt.append([r["b"], b])
            merged = [m for m in nxt if m[1] - m[0] > 0.04]
        ivs = [{"file": f, "a": a, "b": b, "words": [], "last_e": b} for a, b in merged]
        prev_kept = {id(w) for iv in intervals if iv["file"] == f for w in iv["words"]}
        for w in by_file.get(f, []):
            m = (w["s"] + w["e"]) / 2
            if not ivs:
                break
            best = min(ivs, key=lambda P: 0 if P["a"] <= m <= P["b"] else min(abs(m - P["a"]), abs(m - P["b"])))
            dist = 0 if best["a"] <= m <= best["b"] else min(abs(m - best["a"]), abs(m - best["b"]))
            # mot déjà gardé avant : on le garde s'il est encore (presque) dans un morceau ; sinon seulement s'il est dedans
            if (id(w) in prev_kept and dist <= 0.35) or dist == 0:
                best["words"].append(w)
        for iv in ivs:
            iv["clip"] = iv["words"][0]["clip"] if iv["words"] else None
        out += ivs
    return out


def compute(edl, files):
    st = edl.get("settings", {})
    pb, pa, mp = st.get("pad_before", 0.08), st.get("pad_after", 0.14), st.get("max_pause", 0.2)

    # Liste à plat de tous les mots, avec leur statut et la raison éventuelle
    by_file = {}
    for c in edl["clips"]:
        drops = set(c.get("drop_words", []))
        for j, w in enumerate(c["words"]):
            keep = c.get("keep", True) and j not in drops
            reason = ""
            if not c.get("keep", True):
                reason = c.get("reason") or "phrase retirée"
            elif j in drops:
                bare = re.sub(r"[^\wà-ÿ]", "", w["w"].lower())
                reason = "hésitation" if bare in FILLERS else "faux départ / reprise"
            # Whisper "étire" parfois un mot sur une hésitation non transcrite ("au……… niveau") :
            # on limite la durée d'un mot à une durée plausible pour sa longueur.
            letters = len([ch for ch in w["w"] if ch.isalpha()])
            cap = st.get("max_word_base", 0.25) + st.get("max_word_per_letter", 0.08) * letters
            w2 = dict(w)
            if w2["e"] - w2["s"] > cap:
                w2["e"] = round(w2["s"] + cap, 3)
            by_file.setdefault(c["file"], []).append(
                dict(w2, keep=keep, reason=reason, clip=c["id"]))

    intervals = []  # (file, a, b, [words])
    for f in sorted(by_file):
        ws = sorted(by_file[f], key=lambda w: w["s"])
        dur = files[f]["duration"]
        cur = None
        for i, w in enumerate(ws):
            if not w["keep"]:
                if cur:
                    intervals.append(cur); cur = None
                continue
            prev_end = ws[i - 1]["e"] if i > 0 else 0.0
            next_start = ws[i + 1]["s"] if i + 1 < len(ws) else dur
            a = max(w["s"] - pb, prev_end if i > 0 and not ws[i-1]["keep"] else 0.0, 0.0)
            b = min(w["e"] + pa, next_start if i + 1 < len(ws) and not ws[i+1]["keep"] else dur, dur)
            # pause courte -> on la garde telle quelle ; pause longue -> coupée (il reste pa + pb)
            if cur and (w["s"] - cur["last_e"]) <= mp + pb + pa:
                cur["b"] = max(cur["b"], b)
                cur["last_e"] = w["e"]
                cur["clip"] = w["clip"]
                cur["words"].append(w)
            else:
                if cur:
                    intervals.append(cur)
                cur = {"file": f, "a": a, "b": b, "last_e": w["e"], "clip": w["clip"], "words": [w]}
        if cur:
            intervals.append(cur)

    # Affinage avec l'énergie du son : Whisper décale parfois ses minutages
    intervals = refine_with_energy(intervals, files, pb, pa, mp)

    # Retouches manuelles faites dans le Studio (temps des rushes d'origine)
    intervals = apply_manual(intervals, edl.get("manuel", {}), by_file, files)

    # Calage sur les images + éviter les chevauchements
    out, t = [], 0.0
    for iv in intervals:
        a, b = fr_floor(iv["a"]), fr_ceil(iv["b"])
        if out and out[-1]["file"] == iv["file"] and a < out[-1]["b"]:
            a = out[-1]["b"]
        if b - a < 1 / FPS:
            continue
        iv.update(a=a, b=b, out=t)
        t = round(t + (b - a), 6)
        out.append(iv)
    return out, by_file


def removed_ranges(intervals, by_file, files):
    """Plages supprimées (temps source), avec la raison principale."""
    res = []
    for f, info in enumerate(files):
        ivs = [iv for iv in intervals if iv["file"] == f]
        cursor = 0.0
        holes = []
        for iv in ivs:
            if iv["a"] - cursor > 0.05:
                holes.append((cursor, iv["a"]))
            cursor = iv["b"]
        if info["duration"] - cursor > 0.05:
            holes.append((cursor, info["duration"]))
        ws = by_file.get(f, [])
        for a, b in holes:
            inside = [w for w in ws if w["s"] < b and w["e"] > a and not w["keep"]]
            if inside:
                reasons = sorted({w["reason"] for w in inside})
                text = " ".join(w["w"] for w in inside)
                reason = " / ".join(reasons)
            else:
                reason, text = "silence", ""
            res.append({"file": f, "source": info["source"], "a": round(a, 2), "b": round(b, 2),
                        "dur": round(b - a, 2), "reason": reason, "text": text})
    return res


def apply_corrections(work, words):
    """Corrections de transcription conservées d'un découpage à l'autre (montage_travail/corrections.json) :
    {"remplacer": {"démocler": "des mots-clés"},
     "selon_suivant": [["des", "offres,", "tes"]],          # remplace "des" par "tes" quand le mot suivant est "offres,"
     "inserer": [{"avant": "aussi", "apres_mot": "qu'il", "mots": ["les", "choses"], "duree": 0.5}]}"""
    p = work / "corrections.json"
    if not p.exists():
        return words
    c = json.loads(p.read_text())
    rep = c.get("remplacer", {})
    ctx = c.get("selon_suivant", [])
    for i, w in enumerate(words):
        nxt = words[i + 1]["w"] if i + 1 < len(words) else ""
        for old, follow, new in ctx:
            if w["w"] == old and nxt == follow:
                w["w"] = new
        if w["w"] in rep:
            w["w"] = rep[w["w"]]
    # phrases réécrites dans l'éditeur : on retrouve la suite de mots par son texte
    for ph in c.get("phrases", []):
        target = ph["avant"].split()
        n = len(target)
        for i in range(len(words) - n + 1):
            if [w["w"] for w in words[i:i + n]] == target:
                new_toks = ph["apres"].split()
                if not new_toks:
                    del words[i:i + n]
                    break
                s0, e0 = words[i]["s"], words[i + n - 1]["e"]
                tot = sum(len(t) + 1 for t in new_toks)
                acc, rep = 0, []
                for t in new_toks:
                    a = s0 + (e0 - s0) * acc / tot
                    acc += len(t) + 1
                    rep.append({"w": t, "s": round(a, 3), "e": round(s0 + (e0 - s0) * acc / tot, 3), "clip": words[i].get("clip")})
                words[i:i + n] = rep
                break
    for ins in c.get("inserer", []):
        for i, w in enumerate(words):
            nxt = words[i + 1]["w"] if i + 1 < len(words) else ""
            if w["w"] == ins["avant"] and (not ins.get("apres_mot") or nxt == ins["apres_mot"]):
                d = ins.get("duree", 0.5)
                n = len(ins["mots"])
                new = [{"w": m, "s": round(w["s"] - d + k * d / n, 3), "e": round(w["s"] - d + (k + 1) * d / n - 0.02, 3),
                        "clip": w.get("clip")} for k, m in enumerate(ins["mots"])]
                words[i:i] = new
                break
    print(f"Corrections de transcription appliquées ({p.name})")
    return words


def retime_motion(work, old_words, new_words):
    """Après un nouveau découpage, recale motion.json sur la nouvelle timeline (en suivant les mots)."""
    import difflib
    mp = work / "motion.json"
    if not mp.exists() or not old_words:
        return
    a = [w["w"] for w in old_words]
    b = [w["w"] for w in new_words]
    pairs = []
    for blk in difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
        for k in range(blk.size):
            pairs.append((old_words[blk.a + k]["s"], new_words[blk.b + k]["s"]))
    if len(pairs) < 2:
        return
    pairs.sort()
    xs, ys = [p[0] for p in pairs], [p[1] for p in pairs]

    def f(t):
        import bisect
        i = bisect.bisect_left(xs, t)
        if i <= 0:
            return max(0.0, ys[0] + (t - xs[0]))
        if i >= len(xs):
            return ys[-1] + (t - xs[-1])
        x0, x1, y0, y1 = xs[i - 1], xs[i], ys[i - 1], ys[i]
        return y0 + (t - x0) if t - x0 < x1 - t else y1 - (x1 - t)

    m = json.loads(mp.read_text())
    evs = list(m.get("events", []))
    if m.get("lower_third"):
        evs.append(m["lower_third"])
    for ev in evs:
        old_start, old_end = ev["start"], ev.get("end")
        ev["start"] = round(f(old_start), 2)
        if old_end is not None:
            ev["end"] = round(max(ev["start"] + 0.4, f(old_end)), 2)
        for it in ev.get("items", []):
            it["at"] = round(f(it["at"]), 2)
    mp.write_text(json.dumps(m, ensure_ascii=False, indent=1))
    print("Animations recalées sur le nouveau montage (motion.json)")


def main():
    global WORK
    folder = Path(sys.argv[1]).expanduser().resolve()
    work = WORK = folder / "montage_travail"
    edl = json.loads((work / "edl.json").read_text())
    files = json.loads((work / "transcript.json").read_text())["files"]

    intervals, by_file = compute(edl, files)
    if not intervals:
        raise SystemExit("Rien à garder : vérifie edl.json")

    seg_dir = work / "segments"
    seg_dir.mkdir(exist_ok=True)
    for old in seg_dir.glob("*"):
        old.unlink()

    def enc(k_iv):
        k, iv = k_iv
        d = iv["b"] - iv["a"]
        fade = min(0.012, d / 4)
        src = work / files[iv["file"]]["norm"]
        dst = seg_dir / f"{k:04d}.mkv"
        run(["ffmpeg", "-y", "-v", "error", "-ss", f"{iv['a']:.4f}", "-i", str(src), "-t", f"{d:.4f}",
             "-af", f"afade=t=in:d={fade:.3f},afade=t=out:st={max(0, d - fade):.3f}:d={fade:.3f}",
             "-c:v", "libx264", "-preset", "fast", "-crf", "17", "-r", str(FPS), "-pix_fmt", "yuv420p",
             "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", str(dst)])
        return dst

    print(f"Assemblage de {len(intervals)} morceaux…")
    with ThreadPoolExecutor(max_workers=4) as ex:
        segs = list(ex.map(enc, enumerate(intervals)))
    lst = work / "segments.txt"
    lst.write_text("".join(f"file '{s.as_posix()}'\n" for s in segs))
    run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", str(lst),
         "-c:v", "copy", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
         "-movflags", "+faststart", str(work / "cut.mp4")])

    # Mots re-minutés sur la timeline du montage
    words = []
    for iv in intervals:
        for w in iv["words"]:
            s = iv["out"] + max(0.0, w["s"] - iv["a"])
            e = iv["out"] + min(iv["b"] - iv["a"], w["e"] - iv["a"])
            words.append({"w": w["w"], "s": round(s, 3), "e": round(max(e, s + 0.05), 3), "clip": w["clip"]})
    words = apply_corrections(work, words)
    old_wc = work / "words_cut.json"
    old_words = json.loads(old_wc.read_text())["words"] if old_wc.exists() else []
    retime_motion(work, old_words, words)
    total = intervals[-1]["out"] + intervals[-1]["b"] - intervals[-1]["a"]
    (work / "words_cut.json").write_text(json.dumps({"duration": round(total, 3), "fps": FPS, "words": words},
                                                    ensure_ascii=False, indent=1))

    rem = removed_ranges(intervals, by_file, files)
    src_total = sum(f["duration"] for f in files)
    (work / "segments.json").write_text(json.dumps(
        [{"file": iv["file"], "a": round(iv["a"], 3), "b": round(iv["b"], 3), "out": round(iv["out"], 3)} for iv in intervals]))
    (work / "cuts.json").write_text(json.dumps({"source_duration": round(src_total, 2),
                                                "cut_duration": round(total, 2), "removed": rem},
                                               ensure_ascii=False, indent=1))

    # Transcription lisible sur la timeline du montage (pour placer les animations)
    lines, cur, cur_clip = [], [], None
    for w in words:
        if cur and w["clip"] != cur_clip:
            lines.append(f"[{cur[0]['s']:6.2f} → {cur[-1]['e']:6.2f}] " + " ".join(f"{x['w']}" for x in cur))
            cur = []
        cur.append(w); cur_clip = w["clip"]
    if cur:
        lines.append(f"[{cur[0]['s']:6.2f} → {cur[-1]['e']:6.2f}] " + " ".join(f"{x['w']}" for x in cur))
    (work / "timeline.txt").write_text("\n".join(lines))
    print("\n".join(lines))
    print(f"\n✅ Montage : {src_total:.1f} s → {total:.1f} s  ({len(rem)} coupes) → {work/'cut.mp4'}")


if __name__ == "__main__":
    main()
