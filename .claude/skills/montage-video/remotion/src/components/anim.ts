import { Easing, interpolate, spring } from "remotion";
import { COLORS } from "../brand";

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Ressort d'entrée (0 -> 1) */
export const enter = (frame: number, fps: number, delay = 0, stiffness = 180, damping = 16) =>
  spring({ frame: frame - delay, fps, config: { stiffness, damping, mass: 0.7 } });

/** Sortie (1 -> 0) sur les `len` dernières images */
export const exit = (frame: number, dur: number, len = 8) =>
  interpolate(frame, [dur - len, dur], [1, 0], { ...clamp, easing: Easing.in(Easing.cubic) });

export const easeOut = Easing.out(Easing.cubic);

/** Couleurs de texte selon le thème de la vidéo */
export const themeColors = (theme: "clair" | "sombre") =>
  theme === "clair"
    ? { main: COLORS.navy, soft: COLORS.teal, shadow: "0 6px 24px rgba(255,255,255,0.55)", stroke: "rgba(255,255,255,0.0)" }
    : { main: COLORS.white, soft: COLORS.gold, shadow: "0 6px 30px rgba(0,0,0,0.55)", stroke: "rgba(0,0,0,0)" };

export const sec = (s: number, fps: number) => Math.round(s * fps);
