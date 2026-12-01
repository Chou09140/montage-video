import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONTS, LAYOUT, SUBTITLES } from "../brand";
import { clamp } from "./anim";
import { Word } from "../types";

/**
 * SOUS-TITRES — phrase par phrase, Open Sans en MAJUSCULES, un peu sous le centre.
 * Les mots se dévoilent au rythme de la voix ; le mot en cours est surligné en or.
 */
const MAX_CHARS = 32; // caractères max par groupe (≈ 2 lignes)
const MAX_WORDS = 6;

type Group = { words: Word[]; s: number; e: number };

export const buildGroups = (words: Word[]): Group[] => {
  const groups: Group[] = [];
  let cur: Word[] = [];
  const flush = () => {
    if (cur.length) groups.push({ words: cur, s: cur[0].s, e: cur[cur.length - 1].e });
    cur = [];
  };
  words.forEach((w, i) => {
    const prev = cur[cur.length - 1];
    const len = cur.map((x) => x.w).join(" ").length + w.w.length + 1;
    if (prev && (len > MAX_CHARS || cur.length >= MAX_WORDS || w.s - prev.e > 0.35 || (w.clip !== undefined && w.clip !== prev.clip))) flush();
    cur.push(w);
    if (/[.!?…]$/.test(w.w)) flush();
    else if (/[,;:]$/.test(w.w) && cur.map((x) => x.w).join(" ").length > 12 && cur.length >= 3) flush();
  });
  flush();
  return groups;
};

const clean = (w: string) => w.replace(/[.,;:!?…]+$/g, "").replace(/^[«"]|[»"]$/g, "");

export const Subtitles: React.FC<{ words: Word[]; hidden: [number, number][] }> = ({ words, hidden }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const groups = useMemo(() => buildGroups(words), [words]);
  if (hidden.some(([a, b]) => t >= a && t < b)) return null;
  const gi = groups.findIndex((g, i) => {
    const next = groups[i + 1];
    const end = Math.min(g.e + 0.6, next ? next.s : g.e + 0.6);
    return t >= g.s - 0.05 && t < end;
  });
  if (gi < 0) return null;
  const g = groups[gi];
  const gIn = interpolate(t, [g.s - 0.05, g.s + 0.08], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-start", top: LAYOUT.subtitleY - 70 }}>
      <div
        style={{
          width: 900,
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          columnGap: 18,
          rowGap: 2,
          transform: `scale(${0.94 + 0.06 * gIn})`,
        }}
      >
        {g.words.map((w, i) => {
          const p = interpolate(t, [w.s - 0.06, w.s + 0.06], [0, 1], clamp);
          const active = t >= w.s && t < w.e + 0.05;
          return (
            <span
              key={i}
              style={{
                fontFamily: FONTS.subs,
                fontWeight: 800,
                fontSize: SUBTITLES.fontSize,
                lineHeight: 1.25,
                textTransform: SUBTITLES.uppercase ? "uppercase" : "none",
                color: active ? SUBTITLES.highlightText : SUBTITLES.textColor,
                background: active ? SUBTITLES.highlightBg : "transparent",
                borderRadius: 12,
                padding: "0 10px",
                margin: "0 -10px",
                opacity: p,
                transform: `translateY(${(1 - p) * 10}px) scale(${active ? 1.04 : 1})`,
                display: "inline-block",
                WebkitTextStroke: active ? "0px transparent" : `5px ${COLORS.ink}`,
                paintOrder: "stroke fill",
                textShadow: active ? "none" : "0 4px 14px rgba(0,0,0,0.45)",
                boxShadow: active ? "0 6px 16px rgba(0,0,0,0.3)" : "none",
              }}
            >
              {clean(w.w)}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
