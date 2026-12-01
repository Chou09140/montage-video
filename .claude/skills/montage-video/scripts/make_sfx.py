#!/usr/bin/env python3
"""Génère les effets sonores de la marque (100 % synthétisés => aucun droit d'auteur).
   python make_sfx.py <dossier_sortie>"""
import sys, wave
from pathlib import Path
import numpy as np

SR = 48000
rng = np.random.default_rng(7)


def env(n, a, r):
    e = np.ones(n)
    ai = int(a * SR); ri = int(r * SR)
    if ai: e[:ai] = np.linspace(0, 1, ai)
    if ri: e[-ri:] *= np.linspace(1, 0, ri) ** 2
    return e


def lowpass(x, alpha):
    y = np.zeros_like(x); acc = 0.0
    a = np.broadcast_to(alpha, x.shape)
    for i in range(len(x)):
        acc += a[i] * (x[i] - acc); y[i] = acc
    return y


def save(path, x, gain=0.9):
    x = x / (np.max(np.abs(x)) + 1e-9) * gain
    st = np.stack([x, x], axis=1)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((st * 32767).astype(np.int16).tobytes())


def whoosh(d=0.55, soft=False):
    n = int(d * SR); t = np.linspace(0, 1, n)
    noise = rng.normal(0, 1, n)
    sweep = 0.02 + 0.25 * np.sin(np.pi * t) ** 2
    x = lowpass(noise, sweep) - lowpass(noise, sweep * 0.15)
    x *= np.sin(np.pi * t) ** (1.2 if not soft else 2)
    return x


def pop():
    n = int(0.12 * SR); t = np.arange(n) / SR
    f = 900 * np.exp(-t * 28) + 280
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 38)
    return x


def click():
    n = int(0.05 * SR); t = np.arange(n) / SR
    x = np.sin(2 * np.pi * 2200 * t) * np.exp(-t * 160) + 0.4 * rng.normal(0, 1, n) * np.exp(-t * 400)
    return x


def tick():
    out = np.zeros(int(0.9 * SR))
    for k in range(9):
        c = click() * (0.5 + 0.05 * k)
        s = int(k * 0.09 * SR)
        out[s:s + len(c)] += c
    return out


def ding():
    n = int(0.9 * SR); t = np.arange(n) / SR
    x = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * dcy) for f, a, dcy in
            [(1318.5, 1, 4.5), (1975.5, 0.5, 6), (2637, 0.25, 8), (659.3, 0.3, 5)])
    return x * env(n, 0.003, 0.05)


def swoosh():
    return whoosh(0.35, soft=True)


if __name__ == "__main__":
    out = Path(sys.argv[1] if len(sys.argv) > 1 else ".")
    out.mkdir(parents=True, exist_ok=True)
    save(out / "whoosh.wav", whoosh())
    save(out / "whoosh_soft.wav", whoosh(0.4, soft=True), 0.6)
    save(out / "swoosh.wav", swoosh(), 0.7)
    save(out / "pop.wav", pop(), 0.8)
    save(out / "click.wav", click(), 0.7)
    save(out / "tick.wav", tick(), 0.5)
    save(out / "ding.wav", ding(), 0.6)
    print("Effets sonores générés dans", out)
