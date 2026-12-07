# Assemble un montage coupé à partir de coupes.json, puis règle le volume (-16 LUFS, crête -1.5 dBTP).
# Image : 1080 x 1920 à 30 i/s ; une vidéo horizontale est recadrée au centre (jamais déformée).
# Usage : python3 assembler.py <dossier de travail> <rush>
import json, re, subprocess, sys
work, src = sys.argv[1], sys.argv[2]
seg = [(round(a * 30) / 30, round(b * 30) / 30) for a, b in json.load(open(f"{work}/coupes.json"))]
# Chaque morceau est lu comme une entrée à part (-ss/-t) : la mémoire reste basse même sur une longue vidéo 4K
# (avec trim sur une seule entrée, ffmpeg garde en mémoire toutes les images en attente).
fc, ins = [], []
for i, (a, b) in enumerate(seg):
    d = b - a
    ins += ["-ss", f"{a:.4f}", "-t", f"{d:.4f}", "-i", src]
    fc.append(f"[{i}:v:0]setpts=PTS-STARTPTS,fps=30,trim=duration={d:.4f},scale=1080:1920:force_original_aspect_ratio=increase:flags=lanczos,crop=1080:1920,setsar=1,format=yuv420p[v{i}]")
    fc.append(f"[{i}:a:0]asetpts=PTS-STARTPTS,atrim=duration={d:.4f},afade=t=in:d=0.01,afade=t=out:st={d-0.01:.4f}:d=0.01[a{i}]")
fc.append("".join(f"[v{i}][a{i}]" for i in range(len(seg))) + f"concat=n={len(seg)}:v=1:a=1[v][a]")
brut = f"{work}/coupe_brut.mov"
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *ins, "-filter_complex", ";".join(fc),
                "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-crf", "14", "-preset", "medium",
                "-c:a", "pcm_s16le", brut], check=True)
af = "highpass=f=80,afftdn=nr=12:nf=-55:tn=1,loudnorm=I=-16:TP=-1.5:LRA=11"
r = subprocess.run(["ffmpeg", "-hide_banner", "-i", brut, "-af", af + ":print_format=json", "-f", "null", "-"],
                   capture_output=True, text=True).stderr
m = json.loads(re.search(r"\{[^{}]*\}", r[r.rfind("Parsed_loudnorm"):]).group(0))
af2 = af + (f":measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
            f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true,aresample=48000")
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", brut, "-c:v", "copy", "-af", af2,
                "-c:a", "pcm_s16le", f"{work}/coupe.mov"], check=True)
t = 0
for a, b in seg:
    print(f"rush {a:.3f}-{b:.3f} -> montage {t:.3f}")
    t += b - a
print("durée", round(t, 3))
