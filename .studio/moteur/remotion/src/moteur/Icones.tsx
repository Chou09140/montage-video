import React from "react";
import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";
import { EASE_OUT, clamp, entree, fontStack, sortie } from "./outils";
import { Point } from "./TitreTexte";
import type { Style } from "./types";

// Icônes simples dessinées en SVG (24 x 24).
const TRACES: Record<string, React.ReactNode> = {
  check: <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />,
  etoile: <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" strokeWidth="1.6" strokeLinejoin="round" />,
  eclair: <path d="M13 2L4.5 13.5H11L10 22l8.5-11.5H12z" strokeWidth="1.4" strokeLinejoin="round" />,
  coeur: <path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20z" strokeWidth="1.4" />,
  scintillement: <path d="M12 2.5l1.9 6.1 6.1 1.9-6.1 1.9-1.9 6.1-1.9-6.1-6.1-1.9 6.1-1.9zM19 15l.8 2.2 2.2.8-2.2.8L19 21l-.8-2.2-2.2-.8 2.2-.8z" strokeWidth="1" />,
  bulle: <path d="M4 5.5h16v10H9l-5 4z" fill="none" strokeWidth="2" strokeLinejoin="round" />,
  lecture: <path d="M8 5l11 7-11 7z" strokeWidth="1.4" strokeLinejoin="round" />,
};

// Icône qui apparaît (avec rebond si le style l'autorise) et, si activées, des particules qui s'en échappent.
export const Icone: React.FC<{ icone: string; x: number; y: number; taille?: number; style: Style; durationInFrames: number }> = ({
  icone,
  x,
  y,
  taille = 190,
  style,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const p = entree(frame, fps, style);
  const op = sortie(frame, durationInFrames, fps) * Math.min(1, p * 2);
  const pleine = icone !== "check" && icone !== "bulle";
  const couleur = icone === "coeur" ? "#FF4D6D" : style.couleurs.surAccent ?? style.couleurs.noir;

  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: op }}>
      <div style={{ position: "absolute", left: x * width - taille / 2, top: y * height - taille / 2, width: taille, height: taille }}>
        {style.animations.particules
          ? Array.from({ length: 14 }).map((_, i) => {
              const angle = (i / 14) * Math.PI * 2 + random(`a${i}`) * 0.4;
              const dist = interpolate(frame, [2, 0.7 * fps], [0, taille * (0.75 + random(`d${i}`) * 0.6)], { ...clamp, easing: EASE_OUT });
              const o = interpolate(frame, [2, 0.25 * fps, 0.8 * fps], [0, 1, 0], clamp);
              const r = 6 + random(`r${i}`) * 8;
              return (
                <div
                  key={i}
                  style={{
                    position: "absolute",
                    left: taille / 2 + Math.cos(angle) * dist - r / 2,
                    top: taille / 2 + Math.sin(angle) * dist - r / 2,
                    width: r,
                    height: r,
                    borderRadius: r,
                    background: i % 3 === 0 ? style.couleurs.blanc : style.couleurs.accent,
                    opacity: o,
                  }}
                />
              );
            })
          : null}
        <div
          style={{
            width: taille,
            height: taille,
            borderRadius: taille / 2,
            background: style.couleurs.accent,
            boxShadow: "0 18px 40px rgba(0,0,0,0.25)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            scale: String(Math.max(0, p)),
          }}
        >
          <svg width={taille * 0.56} height={taille * 0.56} viewBox="0 0 24 24" fill={pleine ? couleur : "none"} stroke={couleur}>
            {TRACES[icone] ?? TRACES.etoile}
          </svg>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// Chiffre qui défile jusqu'à sa valeur.
export const valeurDefilee = (frame: number, fps: number, valeur: number, duree = 1.1) =>
  interpolate(frame, [0, duree * fps], [0, valeur], { ...clamp, easing: EASE_OUT });

export const formatChiffre = (v: number, cible: number) =>
  Number.isInteger(cible) ? Math.round(v).toLocaleString("fr-FR") : v.toLocaleString("fr-FR", { maximumFractionDigits: 1, minimumFractionDigits: 1 });

export const Chiffre: React.FC<{
  valeur: number;
  prefixe?: string;
  suffixe?: string;
  label?: string;
  x?: number;
  y?: number;
  style: Style;
  durationInFrames: number;
}> = ({ valeur, prefixe = "", suffixe = "", label, x = 0.5, y = 0.3, style, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const p = entree(frame, fps, style);
  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: sortie(frame, durationInFrames, fps) * Math.min(1, p * 2) }}>
      <div style={{ position: "absolute", left: 0, width, top: y * height, translate: `${(x - 0.5) * width}px -50%`, textAlign: "center", textShadow: "0 4px 24px rgba(0,0,0,0.35)" }}>
        <div style={{ fontFamily: fontStack(style.polices.titre), fontWeight: 1000, fontSize: 210, letterSpacing: "-0.05em", color: style.couleurs.blanc, fontVariantNumeric: "tabular-nums", lineHeight: 1, scale: String(0.85 + 0.15 * p) }}>
          {prefixe}
          {formatChiffre(valeurDefilee(frame, fps, valeur), valeur)}
          {suffixe}
          <Point style={style} />
        </div>
        {label ? <div style={{ fontFamily: fontStack(style.polices.texte), fontSize: 46, color: style.couleurs.blanc, marginTop: 8 }}>{label}</div> : null}
      </div>
    </AbsoluteFill>
  );
};
