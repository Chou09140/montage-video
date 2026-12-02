import { Easing, interpolate, spring } from "remotion";
import type { Style } from "./types";

// Courbes : départ franc, arrivée très douce (jamais de dépassement), et transition douce.
export const EASE_OUT = Easing.bezier(0.16, 1, 0.3, 1);
export const EASE_IN_OUT = Easing.bezier(0.65, 0, 0.35, 1);

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// Apparition d'un élément : avec rebond si le style l'autorise, sinon montée douce sans dépassement.
export const entree = (frame: number, fps: number, style: Style, delay = 0) =>
  style.animations.rebond
    ? spring({ frame: frame - delay, fps, config: { damping: 9, stiffness: 170, mass: 0.7 } })
    : interpolate(frame - delay, [0, 0.35 * fps], [0, 1], { ...clamp, easing: EASE_OUT });

// Disparition douce sur les dernières images.
export const sortie = (frame: number, durationInFrames: number, fps: number) =>
  interpolate(frame, [durationInFrames - 0.25 * fps, durationInFrames], [1, 0], { ...clamp, easing: EASE_IN_OUT });

// Mots que la cliente veut toujours voir surlignés (style.motsSurlignes), sans tenir compte des accents ni de la ponctuation.
const sansAccents = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^\p{L}\p{N}'-]/gu, "");
export const toujoursSurligne = (text: string, style: Style) => (style.motsSurlignes ?? []).some((m) => sansAccents(m) === sansAccents(text));

export const fontStack = (name: string) => `'${name}', sans-serif`;

export const TEXT_SHADOW = "0 2px 14px rgba(0,0,0,0.30), 0 0 2px rgba(0,0,0,0.18)";
export const CARD_SHADOW = "0 24px 60px rgba(0,0,0,0.22), 0 4px 14px rgba(0,0,0,0.10)";

// Fusion du style du skill avec la surcharge éventuelle d'une vidéo.
export const fusion = <T,>(base: T, over: unknown): T => {
  if (!over || typeof over !== "object" || Array.isArray(over)) return (over ?? base) as T;
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [k, v] of Object.entries(over as Record<string, unknown>)) {
    out[k] = fusion((base as Record<string, unknown>)?.[k], v);
  }
  return out as T;
};
