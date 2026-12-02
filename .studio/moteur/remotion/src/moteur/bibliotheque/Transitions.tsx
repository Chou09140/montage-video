import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import type { Style } from "../types";
import { melange, palette } from "./commun";

// Transition « révélation en points » (par-dessus la vidéo) : des petits points dans la couleur d'accent apparaissent
// en fondu et scintillent sur un voile foncé, puis le voile se perce de trous ronds qui grossissent jusqu'à se toucher :
// la vidéo dessous apparaît sans coupure.

export type EffetRevelation = { type: "revelation-points"; start: number; end: number /* environ 0,9 à 1,4 s */ };

const GW = 1080, GH = 1920, PC = 40, PCW = GW / PC, PR = Math.ceil(GH / PCW);
// bruit pseudo-aléatoire stable (mêmes points d'une image à l'autre)
const hash = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
// interpolation linéaire par morceaux (bornée)
const lin = (x: number, xs: number[], ys: number[]) => {
  if (x <= xs[0]) return ys[0];
  for (let i = 1; i < xs.length; i++) if (x <= xs[i]) return ys[i - 1] + (ys[i] - ys[i - 1]) * (x - xs[i - 1]) / (xs[i] - xs[i - 1]);
  return ys[ys.length - 1];
};

export const RevelationPoints: React.FC<{ e: EffetRevelation; style: Style }> = ({ e, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const duree = Math.max(0.1, e.end - e.start);
  const p = Math.max(0, t / duree); // 0 -> 1 sur la durée de l'effet
  if (p >= 1) return null;

  const pal = palette(style);
  const voileCouleur = melange(pal.fonce, "#000000", 0.75);
  // trois tons de points : accent, puis deux teintes plus claires
  const tons = [pal.accent, melange(pal.accent, pal.blanc, 0.3), melange(pal.accent, pal.blanc, 0.55)];

  const f = Math.floor(t * 20); // scintillement : les points changent 20 fois par seconde
  const points01 = lin(p, [0, 0.18, 0.38, 0.62], [0, 1, 1, 0]);
  const trou = lin(p, [0.3, 0.68, 1], [0, 0.42, 0.78]); // rayon des trous, en cellules
  const voile = lin(p, [0.8, 1], [1, 0]);

  const ronds: string[] = [], points: React.ReactNode[] = [];
  for (let r = 0; r < PR; r++) for (let c = 0; c < PC; c++) {
    const cx = (c + 0.5) * PCW, cy = (r + 0.5) * PCW;
    const h = hash(c + f * 0.31, r + f * 0.77), h2 = hash(c * 1.7, r * 2.3);
    if (trou > 0) {
      const rr = PCW * Math.min(0.78, trou * (0.55 + 0.6 * h2) * (p > 0.68 ? 1 : h > 0.25 ? 1 : 0.3));
      if (rr > 0.5) ronds.push(`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${rr.toFixed(1)}"/>`);
    }
    if (points01 > 0 && h > 0.42) {
      points.push(<circle key={`${r}-${c}`} cx={cx} cy={cy} r={PCW * (0.18 + 0.24 * h2)} fill={h > 0.8 ? tons[2] : h > 0.6 ? tons[1] : tons[0]} opacity={0.45 + 0.55 * (h - 0.42) / 0.58} />);
    }
  }
  // masque SVG : voile plein, percé de trous ronds (noir = transparent)
  const masque = `<svg xmlns="http://www.w3.org/2000/svg" width="${GW}" height="${GH}"><defs><mask id="m"><rect width="${GW}" height="${GH}" fill="white"/><g fill="black">${ronds.join("")}</g></mask></defs><rect width="${GW}" height="${GH}" fill="black" mask="url(#m)"/></svg>`;
  const url = `url("data:image/svg+xml;utf8,${encodeURIComponent(masque)}")`;

  return (
    <AbsoluteFill style={{ opacity: voile, pointerEvents: "none" }}>
      <AbsoluteFill style={{ background: voileCouleur, WebkitMaskImage: url, maskImage: url, WebkitMaskSize: "100% 100%", maskSize: "100% 100%" }} />
      <svg width={GW} height={GH} style={{ position: "absolute", inset: 0, opacity: points01 }}>{points}</svg>
    </AbsoluteFill>
  );
};
