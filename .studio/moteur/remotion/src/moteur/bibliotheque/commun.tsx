import React from "react";
import { Easing, interpolate, spring } from "remotion";
import { fontStack } from "../outils";
import type { Mot, Style } from "../types";

// Bibliothèque d'animations du studio : outils partagés par tous les effets.
// Règle d'or : AUCUNE couleur ni police en dur. Tout vient du style de la cliente (skill mon-style),
// à travers palette(style) et polices(style).

export type Pt = [number, number];

// ---------- couleurs ----------
const hex = (c: string): [number, number, number] => {
  const h = c.replace("#", "");
  const v = h.length === 3 ? h.split("").map((x) => x + x).join("") : h.slice(0, 6);
  return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
};
const versHex = (r: number, g: number, b: number) =>
  "#" + [r, g, b].map((x) => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, "0")).join("");

// Mélange deux couleurs (t = 0 : a, t = 1 : b).
export const melange = (a: string, b: string, t: number) => {
  const [r1, g1, b1] = hex(a);
  const [r2, g2, b2] = hex(b);
  return versHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
};
// Couleur avec transparence (a entre 0 et 1).
export const alpha = (c: string, a: number) => {
  const [r, g, b] = hex(c);
  return `rgba(${r},${g},${b},${a})`;
};
const luminance = (c: string) => {
  const [r, g, b] = hex(c).map((x) => x / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

// Palette d'un effet, tirée du style de la cliente :
// fonce = sa couleur foncée, accent = sa couleur signature, doux = son fond doux, pale = l'accent très éclairci,
// texte = couleur des textes sur fond clair, discret = légendes, blanc = son blanc, surAccent = texte posé sur l'accent.
export type Palette = { fonce: string; accent: string; doux: string; pale: string; texte: string; discret: string; blanc: string; surAccent: string };
export const palette = (style: Style): Palette => {
  const c = style.couleurs;
  const accent = c.accent;
  return {
    fonce: c.noir,
    accent,
    doux: c.doux ?? melange(accent, c.blanc, 0.88),
    pale: melange(accent, c.blanc, 0.62),
    texte: c.grisTexte ?? c.noir,
    discret: c.grisDiscret ?? melange(c.noir, c.blanc, 0.45),
    blanc: c.blanc,
    surAccent: c.surAccent ?? (luminance(accent) > 0.6 ? c.noir : c.blanc),
  };
};

// Polices de la cliente : titre (gras), texte, accent (serif italique, un mot d'accent).
export const polices = (style: Style) => ({
  titre: fontStack(style.polices.titre),
  texte: fontStack(style.polices.texte),
  accent: fontStack(style.polices.accentSerif),
});
// Police « système » pour imiter les interfaces iPhone (notifications, réglages, notes).
export const SYSTEME = "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Helvetica Neue', Arial, sans-serif";

// ---------- temps ----------
export const clampOpts = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const DOUX = Easing.bezier(0.16, 1, 0.3, 1);
// progression 0 -> 1 entre t0 et t1 (secondes), avec une courbe douce
export const prog = (t: number, t0: number, t1: number, easing = DOUX) => interpolate(t, [t0, t1], [0, 1], { ...clampOpts, easing });
// ressort (rebond) qui démarre à t0 (secondes)
export const ressort = (frame: number, fps: number, t0: number, config: Partial<{ damping: number; stiffness: number; mass: number }> = {}) =>
  spring({ frame: frame - t0 * fps, fps, config: { damping: 14, stiffness: 170, mass: 0.8, ...config } });
// apparition au début et disparition à la fin d'un effet de durée d (secondes)
export const entreeSortie = (t: number, d: number, entree = 0.25, sortie = 0.25) =>
  Math.min(prog(t, 0, entree), 1 - prog(t, d - sortie, d));

// ---------- perspective ----------
// Homographie : rectangle w x h -> 4 points (haut-gauche, haut-droit, bas-droit, bas-gauche) -> transform matrix3d CSS.
export const matrice = (w: number, h: number, p: Pt[]): string => {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = p;
  const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2;
  const sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
  const det = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / det;
  const hh = (dx1 * sy - sx * dy1) / det;
  const a = x1 - x0 + g * x1, b = x3 - x0 + hh * x3, c = x0;
  const d = y1 - y0 + g * y1, e = y3 - y0 + hh * y3, f = y0;
  const m = [a / w, d / w, 0, g / w, b / h, e / h, 0, hh / h, 0, 0, 1, 0, c, f, 0, 1];
  return `matrix3d(${m.join(",")})`;
};

// ---------- verre ----------
// Carte en verre dépoli (widgets, notifications, graphiques)
export const verre = (teinte = "#FFFFFF", opacite = 0.72): React.CSSProperties => ({
  background: alpha(teinte, opacite),
  backdropFilter: "blur(28px) saturate(1.5)",
  WebkitBackdropFilter: "blur(28px) saturate(1.5)",
  border: `1.5px solid ${alpha("#FFFFFF", 0.7)}`,
  boxShadow: "0 28px 60px rgba(0,0,0,0.28), 0 6px 14px rgba(0,0,0,0.14), inset 0 1px 0 rgba(255,255,255,0.85)",
});

// ---------- texte ----------
// Mini-balisage des textes des effets : *mot* = police d'accent en italique, [mot] = surligné dans la couleur d'accent.
export const TexteBalise: React.FC<{ texte: string; style: Style; surligneStyle?: React.CSSProperties }> = ({ texte, style, surligneStyle }) => {
  const pal = palette(style);
  const pol = polices(style);
  const morceaux = texte.split(/(\*[^*]+\*|\[[^\]]+\])/g).filter(Boolean);
  return (
    <>
      {morceaux.map((m, i) =>
        m.startsWith("*") ? (
          <span key={i} style={{ fontFamily: pol.accent, fontStyle: "italic", fontWeight: 500 }}>{m.slice(1, -1)}</span>
        ) : m.startsWith("[") ? (
          <span key={i} style={{ background: pal.accent, color: pal.surAccent, padding: "0 0.14em", borderRadius: "0.12em", boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone", ...surligneStyle }}>{m.slice(1, -1)}</span>
        ) : (
          <span key={i}>{m}</span>
        ),
      )}
    </>
  );
};

// ---------- sous-titres ----------
// Un bloc = quelques mots affichés ensemble ; la cliente garde ses mots-clés (motCle) et ses mots surlignés.
export type MotT = Mot & { i: number };
export type Bloc = { mots: MotT[]; start: number; end: number };
// Découpe les mots d'une plage en blocs (au plus n mots, coupure sur finBloc ou sur une pause > 0,45 s).
export const faireBlocs = (mots: Mot[], start: number, end: number, n = 3): Bloc[] => {
  const dedans = mots.map((m, i) => ({ ...m, i })).filter((m) => !m.supprime && m.start >= start - 0.05 && m.start < end);
  const blocs: Bloc[] = [];
  let cur: MotT[] = [];
  dedans.forEach((m, k) => {
    cur.push(m);
    const suivant = dedans[k + 1];
    if (cur.length >= n || m.finBloc || !suivant || suivant.start - m.end > 0.45) {
      blocs.push({ mots: cur, start: cur[0].start, end: suivant ? Math.min(suivant.start, end) : end });
      cur = [];
    }
  });
  return blocs;
};
