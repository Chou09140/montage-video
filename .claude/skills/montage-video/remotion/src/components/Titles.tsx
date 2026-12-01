import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONTS, GOLD_GRADIENT, LAYOUT } from "../brand";
import { clamp, easeOut, enter, exit, themeColors } from "./anim";

type Theme = "clair" | "sombre";

/** Taille de police automatique pour qu'un mot tienne sur la largeur */
const fitSize = (text: string, max: number, width = 940) => {
  const est = text.length * 0.78; // Archivo Black ≈ 0.78em par caractère (majuscules)
  return Math.min(max, Math.floor(width / Math.max(est, 1)));
};

/**
 * TITRE / MOT-CLÉ GÉANT
 * - surtitre : petit texte espacé au-dessus ("PLUS BESOIN DE")
 * - mot : le mot géant ("LOGICIELS")
 * - style : "marque" (bleu nuit / blanc), "or" (dégradé doré), "orange"
 */
export const BigWord: React.FC<{
  surtitre?: string;
  mot: string;
  style?: "marque" | "or" | "orange";
  theme: Theme;
  dur: number;
  intro?: boolean;
  y?: number;
}> = ({ surtitre, mot, style = "marque", theme, dur, intro, y }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = themeColors(theme);
  const words = mot.toUpperCase().split(" ");
  const lines: string[] = [];
  // Coupe en lignes de ~11 caractères max
  for (const w of words) {
    const last = lines[lines.length - 1];
    if (last && (last + " " + w).length <= 11) lines[lines.length - 1] = last + " " + w;
    else lines.push(w);
  }
  const longest = Math.max(...lines.map((l) => l.length));
  const size = fitSize("X".repeat(longest), intro ? 150 : 135);
  const out = exit(frame, dur, 7);
  const subIn = enter(frame, fps, 0, 200, 20);

  const fill =
    style === "or"
      ? { backgroundImage: GOLD_GRADIENT, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }
      : { color: style === "orange" ? COLORS.orange : t.main };

  let letterIndex = 0;
  return (
    <AbsoluteFill style={{ alignItems: "center", top: y ?? LAYOUT.titleTop, opacity: out }}>
      {surtitre ? (
        <div
          style={{
            fontFamily: FONTS.subs,
            fontWeight: 800,
            fontSize: 30,
            letterSpacing: "0.32em",
            color: theme === "clair" ? COLORS.copper : COLORS.gold,
            textTransform: "uppercase",
            opacity: subIn,
            transform: `translateY(${(1 - subIn) * 20}px)`,
            marginBottom: 6,
            textShadow: theme === "clair" ? "none" : t.shadow,
          }}
        >
          {surtitre}
        </div>
      ) : null}
      {lines.map((line, li) => (
        <div key={li} style={{ display: "flex", lineHeight: 0.95, filter: theme === "clair" ? "none" : "drop-shadow(0 8px 24px rgba(0,0,0,0.45))" }}>
          {line.split("").map((ch, ci) => {
            const i = letterIndex++;
            const p = enter(frame, fps, 3 + i * 1.3, 220, 14);
            const blur = interpolate(p, [0, 1], [12, 0], clamp);
            return (
              <span
                key={ci}
                style={{
                  fontFamily: FONTS.title,
                  fontSize: size,
                  whiteSpace: "pre",
                  display: "inline-block",
                  transform: `translateY(${(1 - p) * 70}px) scale(${0.6 + 0.4 * p}) ${
                    frame > dur - 7 ? `translateY(${(1 - out) * -30}px)` : ""
                  }`,
                  opacity: Math.min(1, p * 1.5),
                  filter: `blur(${blur}px)`,
                  ...fill,
                  backgroundSize: `${line.length * size * 0.8}px 100%`,
                  backgroundPosition: `${-ci * size * 0.78}px 0`,
                }}
              >
                {ch}
              </span>
            );
          })}
        </div>
      ))}
      {/* trait d'accent */}
      <div
        style={{
          marginTop: 18,
          height: 10,
          borderRadius: 5,
          background: style === "or" ? GOLD_GRADIENT : COLORS.orange,
          width: interpolate(frame, [8, 22], [0, Math.min(420, longest * size * 0.45)], { ...clamp, easing: easeOut }),
        }}
      />
    </AbsoluteFill>
  );
};

/**
 * CHIFFRE ANIMÉ (compteur)
 * valeur : nombre final ; prefixe / suffixe : "+", "%", "k", "€"... ; legende : texte manuscrit sous le chiffre
 */
export const BigNumber: React.FC<{
  valeur: number;
  depart?: number;
  prefixe?: string;
  suffixe?: string;
  legende?: string;
  decimales?: number;
  theme: Theme;
  dur: number;
}> = ({ valeur, depart = 0, prefixe = "", suffixe = "", legende, decimales = 0, theme, dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = themeColors(theme);
  const countDur = Math.min(Math.round(fps * 1.0), Math.max(8, dur - 10));
  const v = interpolate(frame, [2, countDur], [depart, valeur], { ...clamp, easing: easeOut });
  const pop = enter(frame, fps, 0, 240, 13);
  const done = enter(frame, fps, countDur, 300, 10);
  const txt = v.toLocaleString("fr-FR", { minimumFractionDigits: decimales, maximumFractionDigits: decimales });
  const out = exit(frame, dur, 7);
  const label = `${prefixe}${txt}${suffixe}`;
  const size = Math.min(230, Math.floor(950 / (Math.max(label.length, 3) * 0.78)));
  return (
    <AbsoluteFill style={{ alignItems: "center", top: LAYOUT.titleTop - 20, opacity: out }}>
      <div
        style={{
          fontFamily: FONTS.title,
          fontSize: size,
          lineHeight: 1,
          backgroundImage: GOLD_GRADIENT,
          WebkitBackgroundClip: "text",
          backgroundClip: "text",
          color: "transparent",
          transform: `scale(${(0.4 + 0.6 * pop) * (1 + 0.08 * Math.sin(done * Math.PI))})`,
          filter: theme === "clair" ? "drop-shadow(0 6px 14px rgba(16,62,91,0.25))" : "drop-shadow(0 8px 24px rgba(0,0,0,0.5))",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {label}
      </div>
      {legende ? (
        <div
          style={{
            fontFamily: FONTS.script,
            fontWeight: 700,
            fontSize: 64,
            color: t.main,
            marginTop: -6,
            textShadow: t.shadow,
            opacity: interpolate(frame, [8, 18], [0, 1], clamp),
            transform: `rotate(-3deg) translateY(${interpolate(frame, [8, 18], [20, 0], clamp)}px)`,
          }}
        >
          {legende}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/**
 * ÉTIQUETTE SUSPENDUE (comme une étiquette de prix qui se balance)
 */
export const HangingTag: React.FC<{ surtitre?: string; mot: string; theme: Theme; dur: number; x?: number }> = ({
  surtitre,
  mot,
  dur,
  x = 0.62,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const drop = enter(frame, fps, 0, 120, 9);
  const swing = Math.sin(frame / 5) * 14 * Math.exp(-frame / 22);
  const out = exit(frame, dur, 8);
  const words = mot.toUpperCase().split(" ");
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <div
        style={{
          position: "absolute",
          left: x * 1080 - 150,
          top: -40,
          width: 300,
          transformOrigin: "150px 0px",
          transform: `translateY(${(drop - 1) * 500 + (1 - out) * -200}px) rotate(${swing + 4}deg)`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        <div style={{ width: 3, height: 330, background: COLORS.ink, opacity: 0.8 }} />
        <div
          style={{
            width: 280,
            padding: "34px 18px 30px",
            background: COLORS.cream,
            borderRadius: 18,
            boxShadow: "0 18px 40px rgba(0,0,0,0.28)",
            textAlign: "center",
            position: "relative",
            clipPath: "polygon(20% 0, 80% 0, 100% 14%, 100% 100%, 0 100%, 0 14%)",
          }}
        >
          <div style={{ position: "absolute", top: 14, left: 130, width: 20, height: 20, borderRadius: 10, background: "#d9cdbd" }} />
          {surtitre ? (
            <div style={{ fontFamily: FONTS.subs, fontWeight: 800, fontSize: 20, letterSpacing: "0.3em", color: COLORS.copper, marginTop: 12 }}>
              {surtitre.toUpperCase()}
            </div>
          ) : null}
          {words.map((w, i) => (
            <div key={i} style={{ fontFamily: FONTS.title, fontSize: w.length > 7 ? 44 : 56, color: COLORS.navy, lineHeight: 1.02 }}>
              {w}
            </div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * LÉGENDE MANUSCRITE avec flèche dessinée (Dancing Script)
 * x, y : position (0 à 1) ; fleche : "gauche" | "droite" | "bas" | "aucune"
 */
export const Annotation: React.FC<{ texte: string; x?: number; y?: number; fleche?: string; theme: Theme; dur: number }> = ({
  texte,
  x = 0.68,
  y = 0.3,
  fleche = "gauche",
  theme,
  dur,
}) => {
  const frame = useCurrentFrame();
  const t = themeColors(theme);
  const reveal = interpolate(frame, [0, 14], [0, 100], { ...clamp, easing: easeOut });
  const draw = interpolate(frame, [6, 20], [1, 0], { ...clamp, easing: easeOut });
  const out = exit(frame, dur, 7);
  const arrowPath =
    fleche === "droite" ? "M10 30 C 60 0, 120 10, 170 40 M150 22 L170 40 L146 50" :
    fleche === "bas" ? "M60 10 C 30 60, 50 110, 70 160 M52 140 L70 160 L84 138" :
    "M170 30 C 120 0, 60 10, 10 40 M30 22 L10 40 L34 50";
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <div style={{ position: "absolute", left: x * 1080, top: y * 1920, transform: "translate(-50%, -50%)", textAlign: "center" }}>
        <div
          style={{
            fontFamily: FONTS.script,
            fontWeight: 700,
            fontSize: 62,
            color: theme === "clair" ? COLORS.teal : COLORS.gold,
            whiteSpace: "nowrap",
            clipPath: `inset(0 ${100 - reveal}% 0 0)`,
            textShadow: t.shadow,
            transform: "rotate(-4deg)",
          }}
        >
          {texte}
        </div>
        {fleche !== "aucune" ? (
          <svg width="180" height="170" viewBox="0 0 180 170" style={{ marginTop: -10, overflow: "visible" }}>
            <path
              d={arrowPath}
              fill="none"
              stroke={theme === "clair" ? COLORS.teal : COLORS.gold}
              strokeWidth={6}
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={1}
              strokeDasharray={1}
              strokeDashoffset={draw}
            />
          </svg>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
