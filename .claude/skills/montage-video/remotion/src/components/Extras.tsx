import React from "react";
import { AbsoluteFill, Img, interpolate, OffthreadVideo, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONTS, LAYOUT } from "../brand";
import { clamp, easeOut, enter, exit, themeColors } from "./anim";

type Theme = "clair" | "sombre";

/** Texte manuscrit qui s'écrit lettre par lettre (Dancing Script) */
const Typed: React.FC<{ text: string; frame: number; speed?: number; style?: React.CSSProperties }> = ({ text, frame, speed = 1.6, style }) => {
  const n = Math.max(0, Math.floor(frame * speed));
  return (
    <span style={style}>
      <span>{text.slice(0, n)}</span>
      <span style={{ opacity: 0 }}>{text.slice(n)}</span>
    </span>
  );
};

/**
 * STICKER : pastille ronde inclinée (ex. "-50 %", "GRATUIT", "NEW") qui "pop"
 */
export const Sticker: React.FC<{ texte: string; size?: number; couleur?: string; frame: number; fps: number; rotate?: number }> = ({
  texte,
  size = 110,
  couleur = COLORS.orange,
  frame,
  fps,
  rotate = -14,
}) => {
  const p = enter(frame, fps, 0, 260, 10);
  const wobble = Math.sin(frame / 4) * 4 * Math.exp(-frame / 18);
  const lines = texte.toUpperCase().split(" ");
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        background: couleur,
        border: `${Math.round(size * 0.05)}px solid ${COLORS.white}`,
        boxShadow: "0 8px 22px rgba(0,0,0,0.35)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        transform: `scale(${p}) rotate(${rotate + wobble}deg)`,
        flexShrink: 0,
      }}
    >
      {lines.map((l, i) => (
        <div key={i} style={{ fontFamily: FONTS.title, color: COLORS.white, fontSize: Math.min(size * 0.34, (size * 0.82) / Math.max(l.length * 0.72, 1)), lineHeight: 0.95 }}>
          {l}
        </div>
      ))}
    </div>
  );
};

/**
 * TITRE DE SECTION (style doux) : titre gras + sous-ligne manuscrite qui s'écrit, sticker facultatif.
 * Idéal pour l'accroche du début, le titre d'une partie, la phrase de conclusion.
 */
export const SectionTitle: React.FC<{
  titre: string;
  sous_titre?: string;
  sticker?: string;
  align?: "centre" | "gauche";
  y?: number;
  theme: Theme;
  dur: number;
}> = ({ titre, sous_titre, sticker, align = "centre", y, theme, dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = themeColors(theme);
  const p = enter(frame, fps, 0, 200, 18);
  const out = exit(frame, dur, 7);
  const lines = titre.split("\n");
  const longest = Math.max(...lines.map((l) => l.length));
  const size = Math.min(92, Math.floor(900 / (longest * 0.62)));
  return (
    <AbsoluteFill style={{ top: y ?? LAYOUT.titleTop - 20, alignItems: align === "gauche" ? "flex-start" : "center", paddingLeft: align === "gauche" ? LAYOUT.side : 0, opacity: out }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: align === "gauche" ? "flex-start" : "center" }}>
        {lines.map((l, i) => (
          <div
            key={i}
            style={{
              fontFamily: FONTS.title,
              fontSize: size,
              lineHeight: 1.08,
              color: t.main,
              textShadow: theme === "clair" ? "0 4px 16px rgba(255,255,255,0.5)" : "0 4px 18px rgba(0,0,0,0.55)",
              opacity: interpolate(p, [0, 1], [0, 1]),
              transform: `translateY(${(1 - enter(frame, fps, i * 3, 200, 18)) * 30}px)`,
              textAlign: align === "gauche" ? "left" : "center",
            }}
          >
            {l}
          </div>
        ))}
        {sous_titre || sticker ? (
          <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 6 }}>
            {sticker ? <Sticker texte={sticker} size={96} frame={frame - 6} fps={fps} /> : null}
            {sous_titre ? (
              <Typed
                text={sous_titre}
                frame={frame - 8}
                style={{
                  fontFamily: FONTS.script,
                  fontWeight: 700,
                  fontSize: 54,
                  color: theme === "clair" ? COLORS.rust : COLORS.white,
                  textShadow: theme === "clair" ? "none" : "0 3px 12px rgba(0,0,0,0.6)",
                  letterSpacing: "0.02em",
                }}
              />
            ) : null}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

/**
 * LISTE MANUSCRITE : lignes "– texte" qui s'écrivent au moment où elles sont dites
 */
export const HandList: React.FC<{ titre?: string; items: { texte: string; at: number }[]; theme: Theme; dur: number; y?: number }> = ({ titre, items, theme, dur, y }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const out = exit(frame, dur, 8);
  const color = theme === "clair" ? COLORS.navy : COLORS.white;
  const shadow = theme === "clair" ? "0 2px 10px rgba(255,255,255,0.6)" : "0 3px 12px rgba(0,0,0,0.65)";
  return (
    <AbsoluteFill style={{ top: y ?? LAYOUT.cardTop + 20, alignItems: "center", opacity: out }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
        {titre ? (
          <div style={{ fontFamily: FONTS.title, fontSize: 56, color, textShadow: shadow, marginBottom: 6, opacity: enter(frame, fps, 0) }}>{titre}</div>
        ) : null}
        {items.map((it, i) => {
          const f = frame - Math.round(it.at * fps);
          if (f < 0) return null;
          return (
            <div key={i} style={{ display: "flex", alignItems: "baseline", gap: 14 }}>
              <span style={{ fontFamily: FONTS.script, fontWeight: 700, fontSize: 58, color: COLORS.gold, textShadow: shadow, opacity: interpolate(f, [0, 4], [0, 1], clamp) }}>–</span>
              <Typed text={it.texte} frame={f} speed={1.4} style={{ fontFamily: FONTS.script, fontWeight: 700, fontSize: 58, color, textShadow: shadow, lineHeight: 1.25 }} />
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/**
 * STICKER SEUL posé sur l'image (x, y entre 0 et 1)
 */
export const StickerEvent: React.FC<{ texte: string; x?: number; y?: number; taille?: number; couleur?: string; dur: number }> = ({ texte, x = 0.8, y = 0.2, taille = 150, couleur, dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const out = exit(frame, dur, 6);
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <div style={{ position: "absolute", left: x * 1080 - taille / 2, top: y * 1920 - taille / 2 }}>
        <Sticker texte={texte} size={taille} frame={frame} fps={fps} couleur={couleur ? (COLORS as any)[couleur] ?? couleur : undefined} />
      </div>
    </AbsoluteFill>
  );
};

/**
 * IMAGE / B-ROLL fourni par l'utilisatrice (dossier "broll" à côté des rushes)
 * mode "plein" : plein écran avec léger zoom lent ; mode "incrustation" : carte arrondie en bas, légèrement inclinée
 */
export const Broll: React.FC<{ fichier: string; mode?: "plein" | "incrustation"; dur: number; position?: "bas" | "haut" }> = ({ fichier, mode = "plein", dur, position = "bas" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const isVideo = /\.(mp4|mov|m4v|webm)$/i.test(fichier);
  const src = staticFile(`broll/${fichier}`);
  const media = (style: React.CSSProperties) =>
    isVideo ? <OffthreadVideo src={src} muted style={style} /> : <Img src={src} style={style} />;
  if (mode === "plein") {
    const z = interpolate(frame, [0, dur], [1.04, 1.14]);
    const o = interpolate(frame, [0, 3, dur - 3, dur], [0, 1, 1, 0], clamp);
    return (
      <AbsoluteFill style={{ opacity: o, overflow: "hidden", background: "#000" }}>
        {media({ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${z})` })}
      </AbsoluteFill>
    );
  }
  const p = enter(frame, fps, 0, 170, 16);
  const out = exit(frame, dur, 8);
  return (
    <AbsoluteFill>
      <div
        style={{
          position: "absolute",
          left: 120,
          top: position === "bas" ? 1080 : 260,
          width: 600,
          height: 560,
          borderRadius: 26,
          overflow: "hidden",
          boxShadow: "0 24px 60px rgba(0,0,0,0.45)",
          border: `8px solid ${COLORS.white}`,
          transform: `translateY(${(1 - p) * 300 + (1 - out) * 200}px) rotate(${-4 + (1 - p) * -8}deg) scale(${0.9 + 0.1 * p})`,
          opacity: Math.min(1, p * 1.5) * out,
        }}
      >
        {media({ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${interpolate(frame, [0, dur], [1.0, 1.08])})` })}
      </div>
    </AbsoluteFill>
  );
};

export const _unused = easeOut;
