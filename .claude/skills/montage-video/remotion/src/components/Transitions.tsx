import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONTS, GOLD_GRADIENT } from "../brand";
import { clamp, easeOut, enter } from "./anim";

/**
 * TRANSITION PLEIN ÉCRAN entre deux parties :
 * fond de la marque + gros mot animé + "écho" du mot. La voix continue dessous.
 */
export const FullTransition: React.FC<{ surtitre?: string; mot: string; numero?: string; dur: number }> = ({ surtitre, mot, numero, dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const open = interpolate(frame, [0, 9], [0, 150], { ...clamp, easing: easeOut });
  const close = interpolate(frame, [dur - 8, dur], [0, 100], { ...clamp, easing: Easing2 });
  const word = enter(frame, fps, 5, 200, 14);
  const blob = 1 + 0.06 * Math.sin(frame / 6);
  const size = Math.min(190, Math.floor(900 / (Math.max(mot.length, 3) * 0.86)));
  return (
    <AbsoluteFill
      style={{
        background: COLORS.cream,
        clipPath: `circle(${open}% at 50% 50%)`,
        transform: `translateY(${-close}%)`,
        overflow: "hidden",
      }}
    >
      {/* grille de points */}
      <AbsoluteFill style={{ backgroundImage: `radial-gradient(${COLORS.copper}55 2.5px, transparent 3px)`, backgroundSize: "54px 54px", opacity: 0.6 }} />
      {/* cercle doré */}
      <div
        style={{
          position: "absolute",
          left: 540 - 300,
          top: 960 - 300,
          width: 600,
          height: 600,
          borderRadius: 300,
          background: `radial-gradient(circle at 35% 30%, ${COLORS.gold}, ${COLORS.orange} 55%, ${COLORS.rust})`,
          transform: `scale(${interpolate(frame, [0, 14], [0.2, 1], { ...clamp, easing: easeOut }) * blob}) rotate(${frame * 2}deg)`,
          boxShadow: `0 40px 120px ${COLORS.orange}66`,
        }}
      />
      {/* coins de cadre */}
      {[
        { left: 50, top: 60, r: 0 },
        { right: 50, top: 60, r: 90 },
        { right: 50, bottom: 60, r: 180 },
        { left: 50, bottom: 60, r: 270 },
      ].map((c, i) => (
        <div key={i} style={{ position: "absolute", ...c, width: 60, height: 60, borderTop: `5px solid ${COLORS.navy}`, borderLeft: `5px solid ${COLORS.navy}`, transform: `rotate(${c.r}deg)` }} />
      ))}
      <div style={{ position: "absolute", top: 80, left: 130, fontFamily: FONTS.subs, fontWeight: 800, fontSize: 22, letterSpacing: "0.3em", color: COLORS.navy }}>
        {numero ? `PARTIE ${numero}` : "MARITCHU"}
      </div>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        {surtitre ? (
          <div style={{ fontFamily: FONTS.title, fontSize: 64, color: COLORS.navy, opacity: word, transform: `translateY(${(1 - word) * 30}px)` }}>
            {surtitre.toUpperCase()}
          </div>
        ) : null}
        <div style={{ position: "relative" }}>
          {[3, 2, 1].map((k) => (
            <div
              key={k}
              style={{
                position: "absolute",
                inset: 0,
                fontFamily: FONTS.title,
                fontSize: size,
                color: "transparent",
                WebkitTextStroke: `2px ${COLORS.navy}`,
                opacity: 0.18 * word,
                transform: `translateY(${k * 22 * word}px)`,
                textAlign: "center",
              }}
            >
              {mot.toUpperCase()}
            </div>
          ))}
          <div
            style={{
              position: "relative",
              fontFamily: FONTS.title,
              fontSize: size,
              color: COLORS.navy,
              transform: `scale(${0.5 + 0.5 * word}) rotate(${(1 - word) * -6}deg)`,
              opacity: word,
              textAlign: "center",
              lineHeight: 1.05,
            }}
          >
            {mot.toUpperCase()}
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const Easing2 = (t: number) => t * t * t;

/** FLASH : bandes diagonales aux couleurs de la marque qui balaient l'écran (≈ 0,5 s) */
export const Flash: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const colors = [COLORS.navy, COLORS.orange, COLORS.gold, COLORS.teal];
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {colors.map((c, i) => {
        const p = interpolate(frame, [i * 1.5, dur - 4 + i * 1.5], [-1.3, 1.3], clamp);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: -600,
              top: -400,
              width: 2400,
              height: 340,
              background: c,
              transform: `rotate(-62deg) translateY(${p * 1700 + (i - 1.5) * 300}px)`,
              transformOrigin: "50% 50%",
              marginTop: 1200,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/** VISEUR CAMÉRA (accompagne un zoom "viseur") : coins, REC qui clignote, infos */
export const Viewfinder: React.FC<{ dur: number; force?: number }> = ({ dur, force = 1.2 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const inP = enter(frame, fps, 0, 220, 20);
  const out = interpolate(frame, [dur - 6, dur], [1, 0], clamp);
  const rec = Math.floor(frame / 15) % 2 === 0;
  const tc = (f: number) => {
    const s = Math.floor(f / fps);
    return `00:00:${String(s).padStart(2, "0")}:${String(f % fps).padStart(2, "0")}`;
  };
  const m = 60 + (1 - inP) * 40;
  const corner = (style: React.CSSProperties, r: number) => (
    <div style={{ position: "absolute", width: 90, height: 90, borderTop: "5px solid #fff", borderLeft: "5px solid #fff", transform: `rotate(${r}deg)`, ...style }} />
  );
  const txt: React.CSSProperties = { position: "absolute", fontFamily: FONTS.subs, fontWeight: 700, fontSize: 26, color: "#fff", letterSpacing: "0.12em", textShadow: "0 2px 6px rgba(0,0,0,0.6)" };
  return (
    <AbsoluteFill style={{ opacity: Math.min(inP, out) }}>
      {corner({ left: m, top: m + 160 }, 0)}
      {corner({ right: m, top: m + 160 }, 90)}
      {corner({ right: m, bottom: m + 180 }, 180)}
      {corner({ left: m, bottom: m + 180 }, 270)}
      <div style={{ ...txt, left: m + 20, top: m + 190, display: "flex", alignItems: "center", gap: 10 }}>
        <span style={{ width: 18, height: 18, borderRadius: 9, background: rec ? "#ff3b30" : "transparent", display: "inline-block" }} /> REC
      </div>
      <div style={{ ...txt, right: m + 20, top: m + 190 }}>{tc(frame)}</div>
      <div style={{ ...txt, left: m + 20, bottom: m + 210, fontSize: 22 }}>4K · 30 IPS · ZOOM ×{force.toFixed(1).replace(".", ",")}</div>
      {/* cadre de mise au point */}
      <div style={{ position: "absolute", left: 540 - 130, top: 760 - 130, width: 260, height: 260, border: "3px solid rgba(255,255,255,0.85)", borderRadius: 8, transform: `scale(${1.4 - 0.4 * inP})` }} />
    </AbsoluteFill>
  );
};

/** GOLD bar helper (non utilisé directement) */
export const goldBg = GOLD_GRADIENT;
