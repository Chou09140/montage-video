import React from "react";
import { AbsoluteFill, Easing, Img, OffthreadVideo, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { Style } from "../types";
import { alpha, melange, palette, polices, prog, SYSTEME, type Palette } from "./commun";

// Motion design plein écran : 4 scènes qui couvrent la vidéo entre start et end
// (carte 3D, peinture à l'encre, boule blanche sur iPhone, Reel ouvert en couches).
// Couleurs et polices viennent du style de la cliente, tous les textes sont des props.

export type EffetCarte = { type: "carte-3d"; start: number; end: number; destination?: string; distance?: string; duree?: string; bouton?: string };
export type EffetPeinture = { type: "peinture-encre"; start: number; end: number; lignes?: string[] };
export type EffetBoule = { type: "boule-blanche"; start: number; end: number; bouton?: string; curseur?: string; notifications?: { app: string; titre: string; texte: string }[]; mot?: string };
export type EffetCouches = { type: "reel-couches"; start: number; end: number; titre?: string; couches?: { titre: string; detail: string }[]; image?: string };
export type EffetMotion = EffetCarte | EffetPeinture | EffetBoule | EffetCouches;

// ---------- outils ----------
const IO = Easing.inOut(Easing.cubic);
const borne = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
// images clés : [[temps, valeur], ...] avec interpolation douce entre chaque
const kf = (t: number, pts: Array<[number, number]>, ease: (x: number) => number = IO) => {
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (t <= pts[i][0]) {
      const [t0, v0] = pts[i - 1];
      const [t1, v1] = pts[i];
      return v0 + (v1 - v0) * ease((t - t0) / (t1 - t0));
    }
  }
  return pts[pts.length - 1][1];
};
// temps de la scène (secondes), calé sur la durée de l'effet : accéléré si l'effet est plus court
// que la durée d'origine, un peu ralenti s'il est plus long (au-delà, on garde la dernière image).
const useTemps = (naturel: number, duree: number) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const v = duree > 0 ? borne(naturel / duree, 0.75, 3) : 1;
  return (frame / fps) * v;
};
const alea = (i: number, a: number, b: number) => {
  const v = Math.sin(i * a + b) * 43758.5453;
  return v - Math.floor(v);
};
const sombre = (pal: Palette, t: number) => melange(pal.fonce, "#000000", t);

// =====================================================================
// 1. Carte 3D : ville grise en relief, parc, rivière, trajet qui se dessine, épingle, carte du bas.
// =====================================================================
const CARTE_DUREE = 2.05;
const PAS = 160;
const rue = (k: number) => -1000 + k * PAS;
const TRAJET: Array<[number, number]> = [[rue(2), 520], [rue(2), rue(7)], [rue(5), rue(7)], [rue(5), rue(5)], [rue(9), rue(5)], [rue(9), rue(3) + 40]];
const PARC = { x0: rue(8) + 20, x1: rue(11) - 20, y0: rue(1) + 20, y1: rue(3) + 10 };
const RIVIERE = { y0: 700, y1: 880 };
const longueur = (pts: Array<[number, number]>) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
const pointA = (pts: Array<[number, number]>, d: number): [number, number] => {
  let reste = d;
  for (let i = 1; i < pts.length; i++) {
    const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (reste <= l) {
      const f = reste / l;
      return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f];
    }
    reste -= l;
  }
  return pts[pts.length - 1];
};

type Boite = { x: number; y: number; w: number; d: number; h: number; dessus: string; cote1: string; cote2: string };
const Bloc: React.FC<{ b: Boite }> = ({ b }) => {
  const face = (st: React.CSSProperties, c: string) => <div style={{ position: "absolute", background: c, ...st }} />;
  return (
    <div style={{ position: "absolute", left: b.x - b.w / 2, top: b.y - b.d / 2, width: b.w, height: b.d, transformStyle: "preserve-3d" }}>
      {face({ left: 0, top: 0, width: b.w, height: b.d, transform: `translateZ(${b.h}px)`, borderRadius: 4 }, b.dessus)}
      {face({ left: 0, top: b.d, width: b.w, height: b.h, transformOrigin: "50% 0", transform: "rotateX(90deg)" }, b.cote1)}
      {face({ left: 0, top: -b.h, width: b.w, height: b.h, transformOrigin: "50% 100%", transform: "rotateX(-90deg)" }, b.cote1)}
      {face({ left: b.w, top: 0, width: b.h, height: b.d, transformOrigin: "0 50%", transform: "rotateY(-90deg)" }, b.cote2)}
      {face({ left: -b.h, top: 0, width: b.h, height: b.d, transformOrigin: "100% 50%", transform: "rotateY(90deg)" }, b.cote2)}
    </div>
  );
};

// immeubles gris neutres et arbres verts (couleurs « naturelles » de la carte)
const BOITES: Boite[] = (() => {
  const out: Boite[] = [];
  const gris = { dessus: "#F4F3F3", cote1: "#D7D5D6", cote2: "#C3C0C1" };
  let k = 0;
  for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) {
    const cx = rue(i) + PAS / 2, cy = rue(j) + PAS / 2;
    k++;
    if (cy + 60 > RIVIERE.y0 && cy - 60 < RIVIERE.y1) continue;
    if (cx > PARC.x0 - 60 && cx < PARC.x1 + 60 && cy > PARC.y0 - 60 && cy < PARC.y1 + 60) continue;
    const deux = alea(k, 127.1, 311.7) > 0.55;
    const h = [18 + alea(k * 3, 127.1, 311.7) * 95, 18 + alea(k * 5, 127.1, 311.7) * 75];
    if (deux) {
      out.push({ x: cx - 30, y: cy, w: 52, d: 110, h: h[0], ...gris });
      out.push({ x: cx + 30, y: cy, w: 52, d: 110, h: h[1], ...gris });
    } else out.push({ x: cx, y: cy, w: 112, d: 112, h: h[0], ...gris });
  }
  for (let a = 0; a < 46; a++) {
    const x = PARC.x0 + 30 + alea(a * 7 + 1, 127.1, 311.7) * (PARC.x1 - PARC.x0 - 60);
    const y = PARC.y0 + 30 + alea(a * 11 + 2, 127.1, 311.7) * (PARC.y1 - PARC.y0 - 60);
    const s = 34 + alea(a * 13, 127.1, 311.7) * 22;
    out.push({ x, y, w: s, d: s, h: 26 + alea(a * 17, 127.1, 311.7) * 34, dessus: a % 3 ? "#8BCB7E" : "#74B868", cote1: "#5E9D55", cote2: "#4E8A47" });
  }
  // tri du fond vers l'avant (le navigateur ne trie pas toujours les faces 3D)
  return out.sort((p, q) => p.y + p.x * 0.4 - (q.y + q.x * 0.4));
})();

const Carte3D: React.FC<{ e: EffetCarte; style: Style }> = ({ e, style }) => {
  const pal = palette(style);
  const pol = polices(style);
  const t = useTemps(CARTE_DUREE, e.end - e.start);

  const L = longueur(TRAJET);
  const trace = prog(t, 0.12, 1.2, Easing.inOut(Easing.quad));
  const tete = pointA(TRAJET, L * trace);
  const epingle = prog(t, 1.18, 1.42, Easing.out(Easing.back(2.2)));
  const carte = prog(t, 1.1, 1.45, Easing.out(Easing.back(1.2)));

  // caméra : suit le bout du trajet, recule un peu
  const fx = kf(t, [[0, -380], [0.12, -380], [1.2, tete[0]], [2.3, tete[0] - 60]]) * 0.65 + tete[0] * 0.35;
  const fy = kf(t, [[0, 300], [0.12, 300], [1.2, tete[1]], [2.3, tete[1] + 40]]) * 0.65 + tete[1] * 0.35;
  const s = kf(t, [[0, 1.1], [1.2, 0.95], [2.3, 0.88]]);
  const rz = kf(t, [[0, -28], [2.3, -36]], Easing.inOut(Easing.quad));
  const d = TRAJET.map((p, i) => `${i ? "L" : "M"}${p[0] + 1200} ${p[1] + 1200}`).join(" ");
  const fin = TRAJET[TRAJET.length - 1];
  const ligne2 = [e.distance ?? "1,2 km", e.duree ?? "14 min à pied"].filter(Boolean).join(" · ");

  return (
    <AbsoluteFill style={{ background: "#ECEAEA", overflow: "hidden" }}>
      <AbsoluteFill style={{ perspective: 2200, perspectiveOrigin: "50% 30%" }}>
        <div style={{ position: "absolute", left: 540, top: 900, width: 0, height: 0, transformStyle: "preserve-3d", transform: `scale(${s}) rotateX(46deg) rotateZ(${rz}deg) translate(${-fx}px, ${-fy}px)` }}>
          {/* sol et rues */}
          <div style={{ position: "absolute", left: -1200, top: -1200, width: 2400, height: 2400, background: "#E4E2E2" }} />
          {Array.from({ length: 13 }).map((_, k) => (
            <React.Fragment key={k}>
              <div style={{ position: "absolute", left: rue(k) - 9, top: -1200, width: 18, height: 2400, background: "#F7F6F6" }} />
              <div style={{ position: "absolute", left: -1200, top: rue(k) - 9, width: 2400, height: 18, background: "#F7F6F6" }} />
            </React.Fragment>
          ))}
          {/* rivière et parc */}
          <div style={{ position: "absolute", left: -1200, top: RIVIERE.y0, width: 2400, height: RIVIERE.y1 - RIVIERE.y0, background: "#C9DCE6" }} />
          <div style={{ position: "absolute", left: PARC.x0, top: PARC.y0, width: PARC.x1 - PARC.x0, height: PARC.y1 - PARC.y0, borderRadius: 30, background: "#BFE1B2" }} />
          {/* trajet qui se dessine */}
          <svg style={{ position: "absolute", left: -1200, top: -1200, transform: "translateZ(2px)" }} width={2400} height={2400}>
            <path d={d} fill="none" stroke={alpha(pal.accent, 0.25)} strokeWidth={34} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${L * trace} ${L * 2}`} />
            <path d={d} fill="none" stroke={pal.accent} strokeWidth={18} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${L * trace} ${L * 2}`} />
            <circle cx={TRAJET[0][0] + 1200} cy={TRAJET[0][1] + 1200} r={20} fill={pal.blanc} stroke={pal.accent} strokeWidth={8} />
            {trace > 0 && trace < 1 && <circle cx={tete[0] + 1200} cy={tete[1] + 1200} r={18} fill={pal.accent} stroke={pal.blanc} strokeWidth={6} />}
          </svg>
          {BOITES.map((b, i) => <Bloc key={i} b={b} />)}
          {/* épingle debout au bout du trajet */}
          {epingle > 0 && (
            <div style={{ position: "absolute", left: fin[0], top: fin[1], transformStyle: "preserve-3d", transform: `rotateZ(${-rz}deg) rotateX(-90deg) scale(${epingle})`, transformOrigin: "0 0" }}>
              <svg style={{ position: "absolute", left: -45, top: -130 }} width={90} height={130} viewBox="0 0 90 130">
                <path d="M45 128 C 45 128 6 70 6 44 A 39 39 0 1 1 84 44 C 84 70 45 128 45 128 Z" fill={pal.accent} stroke={pal.fonce} strokeWidth={3} />
                <circle cx={45} cy={44} r={15} fill={pal.blanc} />
              </svg>
            </div>
          )}
        </div>
      </AbsoluteFill>

      {/* carte du bas (remontée et resserrée pour rester dans la zone sûre d'Instagram) */}
      <div style={{ position: "absolute", left: 65, right: 150, bottom: 420, height: 230, borderRadius: 44, background: pal.blanc, boxShadow: `0 30px 60px ${alpha(pal.texte, 0.2)}`, transform: `translateY(${(1 - carte) * 320}px)`, opacity: borne(carte * 3), display: "flex", alignItems: "center", gap: 24, padding: "0 40px 0 50px", boxSizing: "border-box" }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: pol.titre, fontWeight: 900, fontSize: 64, color: pal.texte, letterSpacing: -2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{e.destination ?? "Mon studio"}</div>
          <div style={{ fontFamily: pol.texte, fontSize: 40, color: pal.discret, marginTop: 6, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{ligne2}</div>
        </div>
        <div style={{ flexShrink: 0, width: 150, height: 150, borderRadius: 75, background: pal.accent, color: pal.surAccent, fontFamily: pol.titre, fontWeight: 900, fontSize: 52, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: `0 12px 24px ${alpha(pal.accent, 0.4)}` }}>{e.bouton ?? "Go"}</div>
      </div>
    </AbsoluteFill>
  );
};

// =====================================================================
// 2. Peinture à l'encre : montagnes en lavis, soleil, barque, bambous, oiseaux, texte vertical, sceau.
// =====================================================================
const PEINTURE_DUREE = 2.0;
const PAPIER = "#F2EDE6";
const ENCRE = "#1C1A1B"; // encre neutre du dessin
const crete = (base: number, pics: Array<[number, number, number]>, graine: number) => {
  const pts: string[] = [];
  for (let x = -40; x <= 1120; x += 12) {
    let y = base;
    for (const [px, ph, pw] of pics) y -= ph * Math.exp(-((x - px) ** 2) / (2 * pw * pw));
    y += (alea(graine + x, 91.7, 17.3) - 0.5) * 10 + Math.sin(x / 23 + graine) * 6;
    pts.push(`${x},${y.toFixed(1)}`);
  }
  return `M-40,1920 L${pts.join(" L")} L1120,1920 Z`;
};
const MONTAGNES = [
  { d: crete(1080, [[300, 380, 120], [620, 300, 140], [900, 420, 110]], 3), c: "#979596", o: 0.35, at: 0.0 },
  { d: crete(1200, [[180, 330, 110], [520, 420, 120], [760, 260, 130]], 7), c: "#6A6869", o: 0.55, at: 0.12 },
  { d: crete(1330, [[80, 260, 100], [420, 300, 140], [980, 340, 120]], 11), c: "#3C3A3B", o: 0.75, at: 0.24 },
];

const PeintureEncre: React.FC<{ e: EffetPeinture; style: Style }> = ({ e, style }) => {
  const pal = palette(style);
  const pol = polices(style);
  const t = useTemps(PEINTURE_DUREE, e.end - e.start);
  const zoom = 1.04 - 0.04 * prog(t, 0, PEINTURE_DUREE, Easing.out(Easing.quad));
  const lignes = (e.lignes && e.lignes.length ? e.lignes : ["FAIT AVEC", "CLAUDE"]).slice(0, 2).map((l) => l.toUpperCase());
  // les lettres s'écrivent l'une après l'autre, première colonne à droite (lecture de droite à gauche)
  const debuts = lignes.map((_, i) => lignes.slice(0, i).reduce((s, l) => s + l.length, 0));
  const total = lignes.reduce((s, l) => s + l.length, 0);
  const maxL = Math.max(...lignes.map((l) => l.length));
  const taille = 54 * Math.min(1, 15 / maxL); // colonnes longues : lettres plus petites
  const sceau = Math.max(1.4, 0.52 + (total - 1) * 0.035 + 0.05);
  const lefts = lignes.length === 1 ? [140] : [190, 90];

  return (
    <AbsoluteFill style={{ background: PAPIER, overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `scale(${zoom})` }}>
        <AbsoluteFill style={{ background: "radial-gradient(90% 70% at 50% 40%, rgba(255,255,255,0.6), rgba(0,0,0,0) 70%), repeating-linear-gradient(90deg, rgba(110,100,90,0.025) 0 1px, transparent 1px 4px)" }} />
        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
          <defs>
            <filter id="mdEncre" x="-10%" y="-10%" width="120%" height="120%">
              <feTurbulence type="fractalNoise" baseFrequency="0.018 0.05" numOctaves={3} seed={4} />
              <feDisplacementMap in="SourceGraphic" scale={26} />
              <feGaussianBlur stdDeviation={2.2} />
            </filter>
            {MONTAGNES.map((m, i) => (
              <linearGradient key={i} id={`mdBrume${i}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0.2" stopColor={m.c} stopOpacity={m.o} />
                <stop offset="0.5" stopColor={m.c} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          {/* soleil dans la couleur d'accent */}
          <circle cx={650} cy={700} r={130 * prog(t, 0.15, 0.6, Easing.out(Easing.back(1.4)))} fill={pal.accent} opacity={0.92} filter="url(#mdEncre)" />
          {MONTAGNES.map((m, i) => {
            const p = prog(t, m.at, m.at + 0.6, Easing.out(Easing.cubic));
            return <path key={i} d={m.d} fill={`url(#mdBrume${i})`} filter="url(#mdEncre)" opacity={p} transform={`translate(0 ${(1 - p) * 40})`} />;
          })}
          {/* eau et barque */}
          <g opacity={prog(t, 0.4, 0.8, IO)}>
            {[0, 1, 2, 3].map((k) => <path key={k} d={`M${260 + k * 40} ${1520 + k * 22} q 120 -6 240 0`} stroke="#3C3A3B" strokeWidth={3} opacity={0.35} fill="none" />)}
            <g transform={`translate(${470 + Math.sin(t * 2) * 6} ${1470})`}>
              <path d="M-120 0 Q 0 40 130 -4 L 110 14 Q 0 46 -100 16 Z" fill={ENCRE} />
              <path d="M0 -4 L 8 -90 L 16 -4 Z" fill={ENCRE} />
              <circle cx={8} cy={-98} r={10} fill={ENCRE} />
              <path d="M-20 -60 L 48 -60 L 14 -84 Z" fill={ENCRE} />
              <path d="M30 -40 L 120 -150" stroke={ENCRE} strokeWidth={3} />
            </g>
          </g>
          {/* oiseaux */}
          {[[700, 380], [760, 340], [820, 400]].map(([x, y], k) => (
            <path key={k} d={`M${x + t * 30} ${y} q 14 -12 26 0 q 12 -12 26 0`} stroke={ENCRE} strokeWidth={4} fill="none" opacity={prog(t, 0.5 + k * 0.08, 0.8 + k * 0.08, IO)} />
          ))}
          {/* bambous à droite */}
          <g filter="url(#mdEncre)" opacity={prog(t, 0.3, 0.7, IO)} transform={`rotate(${Math.sin(t * 1.6) * 1.2} 1000 1920)`}>
            {[[950, 14], [1030, 18]].map(([x, w], k) => (
              <g key={k}>
                <path d={`M${x} 1920 L ${x - 30 + k * 10} 900`} stroke={ENCRE} strokeWidth={w} />
                {[1, 2, 3, 4, 5].map((n) => <path key={n} d={`M${x - 8 - n * 5} ${1920 - n * 190} l 20 0`} stroke={PAPIER} strokeWidth={4} />)}
              </g>
            ))}
            {Array.from({ length: 34 }).map((_, k) => {
              const x = 880 + alea(k, 91.7, 17.3) * 200, y = 980 + alea(k + 40, 91.7, 17.3) * 760;
              const a = -150 + alea(k + 80, 91.7, 17.3) * 120;
              return <path key={k} d={`M${x} ${y} q 60 -22 170 8 q -90 26 -170 -8 Z`} fill={ENCRE} opacity={0.8} transform={`rotate(${a} ${x} ${y})`} />;
            })}
          </g>
        </svg>

        {/* texte vertical qui s'écrit, et le sceau sous la première colonne */}
        {lignes.map((col, ci) => (
          <div key={ci} style={{ position: "absolute", left: lefts[ci], top: 300, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 * (taille / 54) }}>
            {col.split("").map((l, i) => {
              const k = debuts[ci] + i;
              const p = prog(t, 0.4 + k * 0.035, 0.52 + k * 0.035, Easing.out(Easing.cubic));
              return <div key={i} style={{ fontFamily: pol.accent, fontWeight: 700, fontSize: taille, lineHeight: 1, height: (l === " " ? 30 : 60) * (taille / 54), color: pal.texte, opacity: p, filter: `blur(${(1 - p) * 6}px)`, transform: `translateY(${(1 - p) * -10}px)` }}>{l === " " ? "" : l}</div>;
            })}
            {ci === 0 && (
              <div style={{ marginTop: 22, width: 70, height: 70, background: pal.accent, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", opacity: borne((t - sceau) / 0.08), transform: `scale(${1 + 0.6 * (1 - prog(t, sceau, sceau + 0.2, Easing.out(Easing.cubic)))}) rotate(-4deg)` }}>
                <svg width="46" height="40" viewBox="0 0 46 40"><path d="M2 36 L16 10 L24 22 L31 14 L44 36 Z" fill="none" stroke={pal.surAccent} strokeWidth="4" strokeLinejoin="round" /></svg>
              </div>
            )}
          </div>
        ))}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// =====================================================================
// 3. Boule blanche : elle pilote un écran iOS sombre (interrupteur, curseur, notifications, clavier).
// =====================================================================
const BOULE_DUREE = 3.1;
const NOIR = "#0B0A0B";
const CARTE_IOS = "#1D1C1D";
const GRIS_TXT = "#B5B1B3";
const GRIS_FAIBLE = "#8A8688";
const L1 = "AZERTYUIOP".split("");
const L2 = "QSDFGHJKLM".split("");
const L3 = "WXCVBN'".split("");
const KB_HAUT = 1290;
const KW = 93, KH = 118, KG = 14;
const rangY = (r: number) => KB_HAUT + 78 + r * 146;
const colX = (c: number) => 12 + c * (KW + KG) + KW / 2;
// centre d'une touche du clavier AZERTY (lettre inconnue : barre d'espace)
const touche = (l: string): [number, number] => {
  let c = L1.indexOf(l);
  if (c >= 0) return [colX(c), rangY(0) + KH / 2];
  c = L2.indexOf(l);
  if (c >= 0) return [colX(c), rangY(1) + KH / 2];
  c = L3.indexOf(l);
  if (c >= 0) return [160 + c * (KW + KG) - 4 + KW / 2, rangY(2) + KH / 2];
  return [460, rangY(3) + KH / 2];
};
const DECALAGE = 470; // le contenu remonte quand le clavier sort
const ICONES = ["✦", "▶", "💬"];

const BouleBlanche: React.FC<{ e: EffetBoule; style: Style }> = ({ e, style }) => {
  const pal = palette(style);
  const t = useTemps(BOULE_DUREE, e.end - e.start);

  const mot = (e.mot ?? "studio").slice(0, 12);
  const lettres = mot.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().split("");
  // les lettres se tapent entre 2,15 s et 2,65 s (comme le mot de 6 lettres d'origine)
  const pas = lettres.length > 1 ? Math.min(0.1, 0.5 / (lettres.length - 1)) : 0.1;
  const TAPE: Array<[number, string]> = lettres.map((l, i) => [2.15 + i * pas, l]);
  const APPUIS = [0.25, 0.5, 1.45, 1.7, 1.85, ...TAPE.map((x) => x[0]), 2.8];
  const POINTS: Array<[number, number, number]> = [[0.25, 330, 640], [0.5, 120, 860], [1.45, 720, 1282], [1.7, 780, 1457], [1.85, 560, 1620], [2.8, 905, 1150]];
  const tk = TAPE.map(([tt, l]) => [tt, touche(l)] as const);
  const posAppui = (a: number, k: number): [number, number] => {
    if (k >= 5 && k < 5 + tk.length) return tk[k - 5][1];
    const p = POINTS.find((x) => x[0] === a);
    return p ? [p[1], p[2]] : [0, 0];
  };

  const kb = prog(t, 1.85, 2.1, Easing.out(Easing.cubic));
  const shift = -DECALAGE * kb;

  // trajet de la boule (coordonnées de l'écran)
  const bx = kf(t, [[0, 560], [0.22, 330], [0.5, 120], [0.55, 120], [1.05, 960], [1.12, 960], [1.3, 620], [1.45, 720], [1.7, 780], [1.85, 560], ...tk.map(([tt, p]) => [tt, p[0]] as [number, number]), [2.8, 905], [2.92, 905], [3.1, 760]]);
  const by = kf(t, [[0, 380], [0.22, 640], [0.5, 860], [0.55, 860], [1.05, 860], [1.12, 860], [1.3, 1120], [1.45, 1282], [1.7, 1457], [1.85, 1620], ...tk.map(([tt, p]) => [tt, p[1]] as [number, number]), [2.8, 1620 - DECALAGE], [2.92, 1620 - DECALAGE], [3.1, 1330]]);

  // curseur 0 -> 100
  const knobX = kf(t, [[0.5, 120], [1.05, 960]], Easing.inOut(Easing.quad));
  const valeur = Math.round(((knobX - 120) / 840) * 100);
  const glisse = t > 0.48 && t < 1.15;

  // appui : la boule se tasse
  const appui = APPUIS.reduce((m, a) => Math.max(m, 1 - Math.abs(t - a) / 0.07), 0);
  const bouleEchelle = prog(t, 0, 0.15, Easing.out(Easing.back(2))) * (1 - 0.14 * borne(appui) - (glisse ? 0.08 : 0));

  // caméra qui suit la boule
  const s = kf(t, [[0, 1.95], [0.5, 1.75], [1.1, 1.6], [1.45, 1.25], [1.85, 1.06], [2.3, 1.0], [3.1, 1.0]]);
  const fx = borne(540 + (bx - 540) * 0.75, 540 / s, 1080 - 540 / s);
  const fy = borne(960 + (by - 960) * 0.75, 960 / s, 1920 - 960 / s);
  const camera = `translate(${540 - fx * s}px, ${960 - fy * s}px) scale(${s})`;

  const toggle = prog(t, 0.25, 0.4, Easing.out(Easing.cubic));
  const notif = (a: number) => prog(t, a, a + 0.25, Easing.out(Easing.back(1.4)));
  const texte = mot.slice(0, TAPE.filter(([tt]) => t >= tt).length);
  const envoye = prog(t, 2.82, 3.0, Easing.out(Easing.back(1.6)));

  const DEFAUT = [
    { app: "Montage", titre: "Montage terminé", texte: "Ta vidéo est prête" },
    { app: "Studio", titre: "Studio prêt", texte: "Ouvert dans Claude" },
    { app: "Messages", titre: "Messages", texte: "Tu me montres ?" },
  ];
  const notifs = (e.notifications && e.notifications.length ? e.notifications : DEFAUT).slice(0, 3);
  const largeur = 860; // notifications et réponse : resserrées pour la zone sûre d'Instagram
  const touchesActives = (l: string) => TAPE.some(([tt, k]) => k === l && t >= tt && t < tt + Math.min(0.1, pas * 0.95));

  const toucheStyle = (fond: string, taille: number): React.CSSProperties => ({ position: "absolute", height: KH, borderRadius: 14, background: fond, color: "#FFFFFF", fontSize: taille, display: "flex", alignItems: "center", justifyContent: "center" });

  return (
    <AbsoluteFill style={{ background: NOIR, overflow: "hidden", fontFamily: SYSTEME }}>
      <AbsoluteFill style={{ transformOrigin: "0 0", transform: camera }}>
        <AbsoluteFill style={{ background: `radial-gradient(60% 40% at 50% 40%, ${melange(sombre(pal, 0.8), NOIR, 0.4)} 0%, ${NOIR} 70%)` }} />
        <div style={{ position: "absolute", inset: 0, transform: `translateY(${shift}px)` }}>
          {/* interrupteur */}
          <div style={{ position: "absolute", left: 200, top: 575, width: 240, height: 130, borderRadius: 65, background: melange("#3A383C", pal.accent, toggle), boxShadow: toggle > 0.5 ? `0 0 40px ${alpha(pal.accent, 0.45 * toggle)}` : "none" }}>
            <div style={{ position: "absolute", top: 10, left: 10 + 110 * toggle, width: 110, height: 110, borderRadius: 55, background: "#FFFFFF", boxShadow: "0 4px 10px rgba(0,0,0,0.35)" }} />
          </div>
          <div style={{ position: "absolute", left: 470, top: 600, width: 440, color: "#FFFFFF", fontSize: 44, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{e.bouton ?? "Mode montage"}</div>
          <div style={{ position: "absolute", left: 470, top: 656, color: GRIS_FAIBLE, fontSize: 32 }}>{toggle > 0.5 ? "Activé" : "Désactivé"}</div>

          {/* curseur */}
          <div style={{ position: "absolute", left: 120, top: 853, width: 840, height: 14, borderRadius: 7, background: "#3A383A" }} />
          <div style={{ position: "absolute", left: 120, top: 853, width: knobX - 120, height: 14, borderRadius: 7, background: pal.accent, boxShadow: `0 0 24px ${alpha(pal.accent, 0.6)}` }} />
          {Array.from({ length: 21 }).map((_, i) => (
            <div key={i} style={{ position: "absolute", left: 120 + i * 42 - 2, top: 895, width: 4, height: i % 5 === 0 ? 30 : 20, borderRadius: 2, background: 120 + i * 42 <= knobX ? pal.accent : "#4A4749" }} />
          ))}
          <div style={{ position: "absolute", left: 120, top: 945, color: GRIS_TXT, fontSize: 36, fontWeight: 500 }}>{e.curseur ?? "Montage"}</div>
          {t > 0.45 && (
            <div style={{ position: "absolute", left: knobX, top: 735, transform: `translateX(-50%) scale(${prog(t, 0.45, 0.6, Easing.out(Easing.back(2)))})`, background: valeur >= 100 ? pal.accent : "#2D2B2D", color: valeur >= 100 ? pal.surAccent : "#FFFFFF", fontSize: 48, fontWeight: 800, padding: "8px 26px", borderRadius: 22, whiteSpace: "nowrap" }}>
              {valeur} %
            </div>
          )}
          {/* étincelles à 100 */}
          {t > 1.05 && t < 1.6 && Array.from({ length: 14 }).map((_, i) => {
            const a = (i / 14) * Math.PI * 2;
            const p = prog(t, 1.05, 1.5, Easing.out(Easing.cubic));
            return <div key={i} style={{ position: "absolute", left: 960 + Math.cos(a) * (40 + 110 * p), top: 860 + Math.sin(a) * (40 + 110 * p), width: 9, height: 9, borderRadius: 5, background: "#FFFFFF", opacity: 1 - p }} />;
          })}

          {/* notifications */}
          {notifs.map((n, i) => {
            const at = 1.15 + i * 0.2;
            if (t < at) return null;
            const p = notif(at);
            const dernier = i === 2;
            return (
              <div key={i} style={{ position: "absolute", left: 90, top: 1030 + i * 175, width: largeur, height: 155, borderRadius: 42, background: CARTE_IOS, opacity: borne(p * 1.5), transform: `translateY(${(1 - p) * -70}px) scale(${0.9 + 0.1 * p})`, display: "flex", alignItems: "center", gap: 28, padding: "0 32px", boxSizing: "border-box", boxShadow: "0 18px 40px rgba(0,0,0,0.45)" }}>
                <div style={{ flexShrink: 0, width: 92, height: 92, borderRadius: 24, background: dernier ? "linear-gradient(180deg,#65F27A,#22C33A)" : pal.accent, color: dernier ? "#FFFFFF" : pal.surAccent, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 50 }}>{ICONES[i]}</div>
                <div style={{ flex: 1, minWidth: 0, lineHeight: 1.12 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 16 }}>
                    <span style={{ color: GRIS_FAIBLE, fontSize: 26, fontWeight: 600, textTransform: "uppercase", letterSpacing: 1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{n.app}</span>
                    <span style={{ color: GRIS_FAIBLE, fontSize: 26, flexShrink: 0 }}>maintenant</span>
                  </div>
                  <div style={{ color: "#FFFFFF", fontSize: 40, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{n.titre}</div>
                  <div style={{ color: dernier ? pal.pale : GRIS_TXT, fontSize: 34, fontWeight: dernier ? 800 : 400, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{n.texte}</div>
                </div>
              </div>
            );
          })}

          {/* champ de réponse, puis bulle envoyée */}
          {t > 1.6 && (
            <div style={{ position: "absolute", left: 90, top: 1560, width: largeur, height: 120, opacity: prog(t, 1.6, 1.75, IO) }}>
              {envoye < 0.05 ? (
                <div style={{ width: "100%", height: "100%", borderRadius: 60, background: CARTE_IOS, border: `2px solid ${t > 1.85 ? "#4A4749" : "#2C2A2B"}`, display: "flex", alignItems: "center", padding: "0 36px", boxSizing: "border-box", fontSize: 46, color: texte ? "#FFFFFF" : "#777375" }}>
                  {texte || "Répondre…"}
                  {t > 1.9 && Math.floor(t * 3) % 2 === 0 && <span style={{ width: 4, height: 54, background: pal.accent, marginLeft: 4 }} />}
                  <div style={{ marginLeft: "auto", width: 80, height: 80, borderRadius: 40, background: texte ? pal.accent : "#3A383A", color: texte ? pal.surAccent : "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 44, fontWeight: 800 }}>↑</div>
                </div>
              ) : (
                <div style={{ position: "absolute", right: 0, top: 0, height: 120, padding: "0 56px", borderRadius: 60, background: pal.accent, color: pal.surAccent, fontSize: 50, fontWeight: 600, display: "flex", alignItems: "center", whiteSpace: "nowrap", transform: `scale(${envoye})`, transformOrigin: "100% 50%" }}>{mot}</div>
              )}
            </div>
          )}
        </div>

        {/* clavier AZERTY */}
        {kb > 0 && (
          <div style={{ position: "absolute", left: 0, top: KB_HAUT + (1 - kb) * 640, width: 1080, height: 640, background: "#1C1B1E" }}>
            <div style={{ position: "absolute", top: 14, width: "100%", textAlign: "center", color: "#C8C5C7", fontSize: 38 }}>{texte ? `« ${texte} »` : ""}</div>
            {[L1, L2].map((r, ri) => r.map((l, c) => {
              const actif = touchesActives(l);
              return <div key={l} style={{ ...toucheStyle(actif ? "#FFFFFF" : "#4B494E", 54), left: colX(c) - KW / 2, top: rangY(ri) - KB_HAUT, width: KW, color: actif ? "#000000" : "#FFFFFF", boxShadow: "0 3px 0 #0E0D10" }}>{l}</div>;
            }))}
            <div style={{ ...toucheStyle("#2E2D31", 50), left: 12, top: rangY(2) - KB_HAUT, width: 135 }}>⇧</div>
            {L3.map((l, c) => {
              const actif = touchesActives(l);
              return <div key={l} style={{ ...toucheStyle(actif ? "#FFFFFF" : "#4B494E", 54), left: 160 + c * (KW + KG) - 4, top: rangY(2) - KB_HAUT, width: KW, color: actif ? "#000000" : "#FFFFFF" }}>{l}</div>;
            })}
            <div style={{ ...toucheStyle("#2E2D31", 46), right: 12, top: rangY(2) - KB_HAUT, width: 135 }}>⌫</div>
            <div style={{ ...toucheStyle("#2E2D31", 40), left: 12, top: rangY(3) - KB_HAUT, width: 135 }}>123</div>
            <div style={{ ...toucheStyle("#4B494E", 40), left: 160, top: rangY(3) - KB_HAUT, width: 600 }}>espace</div>
            <div style={{ ...toucheStyle(texte ? pal.accent : "#2E2D31", 40), right: 12, top: rangY(3) - KB_HAUT, width: 290, color: texte ? pal.surAccent : "#FFFFFF" }}>envoyer</div>
            {/* touche agrandie au-dessus du doigt */}
            {TAPE.map(([tt, l], i) => {
              if (t < tt || t > tt + Math.min(0.09, pas * 0.9)) return null;
              const [x, y] = touche(l);
              return <div key={i} style={{ position: "absolute", left: x - 62, top: y - KB_HAUT - 210, width: 124, height: 150, borderRadius: 22, background: "#5E5C62", color: "#FFFFFF", fontSize: 76, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 10px 20px rgba(0,0,0,0.5)" }}>{l.toLowerCase()}</div>;
            })}
          </div>
        )}

        {/* ondes à chaque appui */}
        {APPUIS.map((a, i) => {
          if (t < a || t > a + 0.45) return null;
          const p = prog(t, a, a + 0.45, Easing.out(Easing.cubic));
          const [ax, ay] = posAppui(a, i);
          return <div key={i} style={{ position: "absolute", left: ax - 40 - 90 * p, top: ay - 40 - 90 * p, width: 80 + 180 * p, height: 80 + 180 * p, borderRadius: "50%", border: "3px solid rgba(255,255,255,0.7)", opacity: 1 - p }} />;
        })}

        {/* la boule */}
        <div style={{ position: "absolute", left: bx - 48, top: by - 48, width: 96, height: 96, borderRadius: "50%", transform: `scale(${bouleEchelle})`, background: "radial-gradient(circle at 35% 30%, #FFFFFF 0%, #F3F2F2 45%, #CDCACB 100%)", boxShadow: "0 0 50px rgba(255,255,255,0.45), 0 0 120px rgba(255,255,255,0.18), 0 14px 26px rgba(0,0,0,0.5)" }} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// =====================================================================
// 4. « Un Reel, ouvert. » : le Reel se sépare en 5 plaques isométriques avec étiquettes numérotées.
// =====================================================================
const COUCHES_DUREE = 2.0;
const MONO = "'SF Mono', Menlo, Consolas, monospace";
const COUCHES_DEFAUT = [
  { titre: "Sous-titres", detail: "mot à mot" },
  { titre: "Animations", detail: "une prise, sept looks" },
  { titre: "Sons", detail: "bruitages au bon moment" },
  { titre: "Coupes", detail: "zéro blanc" },
  { titre: "Vidéo", detail: "ta prise, en 4K" },
];

// titre : *mot* = police d'accent en italique (couleur pâle), [mot] = surligné, point final dans l'accent
const TitreCouches: React.FC<{ texte: string; style: Style; pal: Palette }> = ({ texte, style, pal }) => {
  const pol = polices(style);
  const point = style.signature?.pointFinal !== false;
  const parts = texte.split(/(\*[^*]+\*|\[[^\]]+\]|[.!?]$)/).filter(Boolean);
  return (
    <>
      {parts.map((p, i) => {
        if (p.startsWith("*")) return <span key={i} style={{ fontFamily: pol.accent, fontStyle: "italic", fontWeight: 500, color: pal.pale, letterSpacing: 0 }}>{p.slice(1, -1)}</span>;
        if (p.startsWith("[")) return <span key={i} style={{ background: pal.accent, color: pal.surAccent, padding: "0 0.12em", borderRadius: "0.12em", boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" }}>{p.slice(1, -1)}</span>;
        if (/^[.!?]$/.test(p)) return <span key={i} style={{ color: point ? pal.accent : undefined }}>{p}</span>;
        return <span key={i}>{p}</span>;
      })}
    </>
  );
};

// Dessin de chaque plaque (0 sous-titres, 1 animations, 2 sons, 3 coupes, 4 vidéo)
const Plaque: React.FC<{ genre: number; pal: Palette; pol: ReturnType<typeof polices>; mot: string; media: React.ReactNode }> = ({ genre, pal, pol, mot, media }) => {
  const fondPlaque = melange(sombre(pal, 0.55), "#FFFFFF", 0.06);
  const base: React.CSSProperties = { position: "absolute", inset: 0, borderRadius: 34, overflow: "hidden", border: "2px solid rgba(255,255,255,0.14)" };
  if (genre === 0) {
    const taille = Math.min(64, 420 / Math.max(1, mot.length * 0.62));
    return (
      <div style={{ ...base, background: fondPlaque }}>
        <div style={{ position: "absolute", left: 70, top: 80, width: 300, height: 30, borderRadius: 15, background: "rgba(255,255,255,0.35)" }} />
        <div style={{ position: "absolute", left: 70, top: 135, width: 200, height: 30, borderRadius: 15, background: "rgba(255,255,255,0.22)" }} />
        <div style={{ position: "absolute", left: 120, top: 250, padding: "10px 30px", borderRadius: 14, background: pal.accent, color: pal.surAccent, fontFamily: pol.titre, fontWeight: 900, fontSize: taille, letterSpacing: -2, whiteSpace: "nowrap" }}>{mot}</div>
      </div>
    );
  }
  if (genre === 1)
    return (
      <div style={{ ...base, background: pal.fonce }}>
        {/* deux vignettes de Reels (dégradés de la palette) */}
        {[[330, 40, 0.15], [460, 90, 0.45]].map(([x, y, m], k) => (
          <div key={k} style={{ position: "absolute", left: x, top: y, width: 120, height: 213, borderRadius: 14, background: `linear-gradient(160deg, ${melange(pal.pale, pal.blanc, m)}, ${pal.accent})`, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="34" height="40" viewBox="0 0 34 40"><path d="M4 3 L31 20 L4 37 Z" fill={alpha(pal.blanc, 0.85)} /></svg>
          </div>
        ))}
        <svg style={{ position: "absolute", left: 80, top: 110 }} width="200" height="200" viewBox="-50 -50 100 100">
          {Array.from({ length: 12 }).map((_, k) => (
            <rect key={k} x={-4} y={-46} width={8} height={36} rx={4} fill={pal.pale} transform={`rotate(${k * 30})`} />
          ))}
        </svg>
      </div>
    );
  if (genre === 2)
    return (
      <div style={{ ...base, background: fondPlaque, display: "flex", alignItems: "center", justifyContent: "center", gap: 9 }}>
        {Array.from({ length: 34 }).map((_, k) => {
          const h = 30 + Math.abs(Math.sin(k * 1.7) * Math.cos(k * 0.45)) * 230;
          return <div key={k} style={{ width: 8, height: h, borderRadius: 4, background: pal.accent }} />;
        })}
      </div>
    );
  if (genre === 3) {
    const blocs: Array<[number, number, number, number, string]> = [
      [40, 50, 190, 90, pal.pale], [250, 50, 140, 90, pal.accent], [410, 50, 150, 90, pal.blanc],
      [40, 160, 120, 90, pal.blanc], [180, 160, 230, 90, pal.doux], [430, 160, 130, 90, pal.accent],
      [40, 270, 260, 90, pal.accent], [320, 270, 240, 90, pal.pale],
    ];
    return (
      <div style={{ ...base, background: fondPlaque }}>
        {blocs.map(([x, y, w, h, c], k) => <div key={k} style={{ position: "absolute", left: x, top: y, width: w, height: h, borderRadius: 12, background: c }} />)}
      </div>
    );
  }
  // la vidéo verticale couchée dans la plaque : on la voit en entier
  return (
    <div style={{ ...base }}>
      <div style={{ position: "absolute", left: 300 - 210, top: 210 - 300, width: 420, height: 600, transform: "rotate(-90deg)", overflow: "hidden" }}>{media}</div>
    </div>
  );
};

const ReelCouches: React.FC<{ e: EffetCouches; style: Style; video?: string }> = ({ e, style, video }) => {
  const pal = palette(style);
  const pol = polices(style);
  const { fps } = useVideoConfig();
  const t = useTemps(COUCHES_DUREE, e.end - e.start);
  const fond = sombre(pal, 0.6);
  const couches = (e.couches && e.couches.length ? e.couches : COUCHES_DEFAUT).slice(0, 5);
  const n = couches.length;

  const titre = prog(t, 0.0, 0.4, Easing.out(Easing.cubic));
  const zoom = 1 + 0.05 * prog(t, 0, COUCHES_DUREE, Easing.inOut(Easing.quad));

  // contenu de la plaque vidéo : image, sinon vidéo de la cliente, sinon dégradé de la palette
  const media = e.image ? (
    <Img src={staticFile(e.image)} style={{ width: 420, height: 600, objectFit: "cover", objectPosition: "50% 40%" }} />
  ) : video ? (
    <OffthreadVideo src={staticFile(video)} muted trimBefore={Math.round(e.start * fps)} style={{ width: 420, height: 600, objectFit: "cover", objectPosition: "50% 40%" }} />
  ) : (
    <div style={{ width: 420, height: 600, background: `radial-gradient(60% 45% at 50% 38%, ${alpha(pal.blanc, 0.55)}, transparent 70%), linear-gradient(170deg, ${pal.doux} 0%, ${pal.pale} 45%, ${pal.accent} 100%)` }} />
  );

  return (
    <AbsoluteFill style={{ background: `radial-gradient(70% 50% at 45% 55%, ${sombre(pal, 0.35)} 0%, ${fond} 75%)`, overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `scale(${zoom})` }}>
        {/* titre */}
        <div style={{ position: "absolute", top: 300, left: 90, right: 90, textAlign: "center", opacity: titre, transform: `translateY(${(1 - titre) * 30}px)`, fontFamily: pol.titre, fontWeight: 900, fontSize: 92, lineHeight: 1.05, color: pal.blanc, letterSpacing: -3 }}>
          <TitreCouches texte={e.titre ?? "Un Reel, *ouvert*."} style={style} pal={pal} />
        </div>

        {/* plaques (la dernière, la vidéo, en bas) */}
        {couches.map((c, i) => {
          const genre = i === n - 1 ? 4 : i;
          const rang = i + (5 - n) / 2; // moins de 5 couches : on centre la pile
          const p = prog(t, 0.15 + (n - 1 - i) * 0.04, 0.95 + (n - 1 - i) * 0.04, Easing.out(Easing.cubic));
          const yFinal = 500 + rang * 250;
          const yDepart = 1030 + rang * 34;
          const y = yDepart + (yFinal - yDepart) * p;
          const l = prog(t, 0.6 + i * 0.07, 0.95 + i * 0.07, Easing.out(Easing.cubic));
          const tailleTitre = Math.min(58, 300 / Math.max(1, c.titre.length * 0.56));
          return (
            <React.Fragment key={i}>
              <div style={{ position: "absolute", left: 335 - 300, top: y - 210, width: 600, height: 420, perspective: 2400, transform: "scale(0.85)" }}>
                <div style={{ position: "absolute", inset: 0, transformStyle: "preserve-3d", transform: "rotateX(62deg) rotateZ(-38deg)" }}>
                  {/* épaisseur */}
                  <div style={{ position: "absolute", inset: 0, borderRadius: 34, background: sombre(pal, 0.85), transform: "translateZ(-16px)", boxShadow: "0 40px 70px rgba(0,0,0,0.6)" }} />
                  <Plaque genre={genre} pal={pal} pol={pol} mot={(couches[0]?.titre ?? "").toUpperCase()} media={media} />
                </div>
              </div>
              {/* étiquette (resserrée à gauche de x = 910 pour la zone sûre) */}
              <div style={{ position: "absolute", left: 610, top: y - 95, width: 300, opacity: l, transform: `translateX(${(1 - l) * 40}px)` }}>
                <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                  <div style={{ width: 70 * l, height: 2, background: alpha(pal.pale, 0.6), marginLeft: -90 }} />
                  <div style={{ width: 14, height: 14, borderRadius: 7, background: pal.accent, marginLeft: -6 }} />
                  <div style={{ fontFamily: MONO, fontSize: 28, color: pal.accent, fontWeight: 700 }}>{String(i + 1).padStart(2, "0")}</div>
                </div>
                <div style={{ fontFamily: pol.titre, fontWeight: 900, fontSize: tailleTitre, color: pal.blanc, letterSpacing: -2, marginTop: 2, lineHeight: 1, whiteSpace: "nowrap" }}>{c.titre}</div>
                <div style={{ fontFamily: MONO, fontSize: 26, color: melange(pal.pale, "#808080", 0.35), marginTop: 8, lineHeight: 1.2 }}>{c.detail}</div>
              </div>
            </React.Fragment>
          );
        })}
      </AbsoluteFill>
      <AbsoluteFill style={{ background: fond, opacity: 1 - borne(t / 0.12) }} />
    </AbsoluteFill>
  );
};

// ---------- aiguillage ----------
export const MotionDesign: React.FC<{ e: EffetMotion; style: Style; video?: string }> = ({ e, style, video }) => {
  switch (e.type) {
    case "carte-3d":
      return <Carte3D e={e} style={style} />;
    case "peinture-encre":
      return <PeintureEncre e={e} style={style} />;
    case "boule-blanche":
      return <BouleBlanche e={e} style={style} />;
    case "reel-couches":
      return <ReelCouches e={e} style={style} video={video} />;
    default:
      return null;
  }
};
