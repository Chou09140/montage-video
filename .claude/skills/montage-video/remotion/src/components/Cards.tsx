import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONTS, LAYOUT } from "../brand";
import { clamp, easeOut, enter, exit } from "./anim";

const cardShadow = "0 24px 60px rgba(11,34,51,0.28), 0 4px 12px rgba(11,34,51,0.12)";

const Check: React.FC<{ p: number; size?: number }> = ({ p, size = 44 }) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: 12,
      border: `4px solid ${p > 0 ? COLORS.orange : "#c9bfb2"}`,
      background: p > 0 ? COLORS.orange : "transparent",
      transform: `scale(${1 + 0.25 * Math.sin(Math.min(p, 1) * Math.PI)})`,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
    }}
  >
    <svg width={size * 0.7} height={size * 0.7} viewBox="0 0 24 24">
      <path d="M4 12.5 L10 18 L20 6" fill="none" stroke="#fff" strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round"
        pathLength={1} strokeDasharray={1} strokeDashoffset={1 - Math.min(1, p)} />
    </svg>
  </div>
);

/**
 * TO-DO LISTE : la carte descend, puis chaque ligne apparaît et se coche au moment où elle est dite.
 * items : [{ texte, at }] (at = seconde où la ligne est dite, timeline du montage ; relatif géré par Montage)
 */
export const TodoList: React.FC<{ titre?: string; items: { texte: string; at: number }[]; dur: number }> = ({ titre = "À faire", items, dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const inP = enter(frame, fps, 0, 170, 18);
  const out = exit(frame, dur, 9);
  return (
    <AbsoluteFill style={{ alignItems: "center", top: LAYOUT.cardTop }}>
      <div
        style={{
          width: 820,
          background: "rgba(251,245,236,0.97)",
          borderRadius: 34,
          boxShadow: cardShadow,
          padding: "34px 44px 30px",
          transform: `translateY(${(1 - inP) * -120 + (1 - out) * -60}px) scale(${0.92 + 0.08 * inP})`,
          opacity: Math.min(inP * 1.4, out),
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 18 }}>
          <div style={{ width: 14, height: 14, borderRadius: 7, background: COLORS.orange }} />
          <div style={{ fontFamily: FONTS.subs, fontWeight: 800, fontSize: 28, letterSpacing: "0.22em", color: COLORS.copper, textTransform: "uppercase" }}>
            {titre}
          </div>
        </div>
        {items.map((it, i) => {
          const atF = Math.round(it.at * fps);
          const show = enter(frame, fps, atF - 4, 220, 18);
          const check = interpolate(frame, [atF + 4, atF + 12], [0, 1], { ...clamp, easing: easeOut });
          if (frame < atF - 4) return <div key={i} style={{ height: 0 }} />;
          return (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 22,
                padding: "14px 0",
                borderTop: i === 0 ? "none" : "2px solid rgba(179,105,58,0.15)",
                opacity: show,
                transform: `translateX(${(1 - show) * 40}px)`,
              }}
            >
              <Check p={check} />
              <div
                style={{
                  fontFamily: FONTS.body,
                  fontWeight: 700,
                  fontSize: 40,
                  color: COLORS.navy,
                  position: "relative",
                }}
              >
                {it.texte}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/**
 * CARTE D'ÉTAPES (ex. "INSTALLATION" avec une roue de chargement puis "INSTALLÉ ✓")
 */
export const StepsCard: React.FC<{ titre: string; titre_fin?: string; sous_titre?: string; etapes: string[]; dur: number }> = ({
  titre,
  titre_fin,
  sous_titre,
  etapes,
  dur,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const inP = enter(frame, fps, 0, 170, 18);
  const out = exit(frame, dur, 9);
  const doneAt = Math.max(20, dur - 22);
  const stepDur = (doneAt - 10) / Math.max(etapes.length, 1);
  const finished = frame >= doneAt;
  const spin = frame * 12;
  const doneP = enter(frame, fps, doneAt, 260, 12);
  return (
    <AbsoluteFill style={{ alignItems: "center", top: LAYOUT.cardTop }}>
      <div
        style={{
          width: 860,
          background: "rgba(255,255,255,0.97)",
          borderRadius: 30,
          boxShadow: cardShadow,
          padding: "30px 36px",
          transform: `translateY(${(1 - inP) * -120 + (1 - out) * -60}px) scale(${0.92 + 0.08 * inP})`,
          opacity: Math.min(inP * 1.4, out),
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          {finished ? (
            <div style={{ transform: `scale(${doneP})` }}>
              <Check p={1} size={56} />
            </div>
          ) : (
            <div style={{ width: 56, height: 56, borderRadius: 28, border: `6px solid #eadfce`, borderTopColor: COLORS.orange, transform: `rotate(${spin}deg)` }} />
          )}
          <div>
            <div style={{ fontFamily: FONTS.title, fontSize: 44, color: COLORS.navy, lineHeight: 1 }}>
              {(finished && titre_fin ? titre_fin : titre).toUpperCase()}
            </div>
            {sous_titre ? (
              <div style={{ fontFamily: FONTS.subs, fontWeight: 600, fontSize: 24, color: "#8a8077", marginTop: 6 }}>{sous_titre}</div>
            ) : null}
          </div>
        </div>
        <div style={{ display: "flex", gap: 14, marginTop: 24 }}>
          {etapes.map((e, i) => {
            const p = interpolate(frame, [10 + i * stepDur, 10 + (i + 1) * stepDur - 2], [0, 1], clamp);
            return (
              <div
                key={i}
                style={{
                  flex: 1,
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "14px 14px",
                  borderRadius: 14,
                  background: p >= 1 ? "rgba(255,153,25,0.12)" : "#f4efe8",
                  border: `2px solid ${p >= 1 ? COLORS.orange : "transparent"}`,
                }}
              >
                <Check p={p >= 1 ? 1 : 0} size={30} />
                <div style={{ fontFamily: FONTS.subs, fontWeight: 700, fontSize: 24, color: COLORS.navy }}>{e}</div>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * PASTILLES QUI DÉFILENT (deux rangées en sens inverse) — pour une énumération
 */
export const Pills: React.FC<{ mots: string[]; dur: number; y?: number }> = ({ mots, dur, y }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const inP = enter(frame, fps, 0, 160, 20);
  const out = exit(frame, dur, 8);
  const row = (offset: number, dir: number, colorful: boolean) => {
    const list = [...mots, ...mots, ...mots, ...mots];
    return (
      <div
        style={{
          display: "flex",
          gap: 18,
          transform: `translateX(${dir * (frame * 7) + offset}px)`,
          whiteSpace: "nowrap",
        }}
      >
        {list.map((m, i) => (
          <div
            key={i}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "16px 26px",
              borderRadius: 18,
              background: colorful ? (i % 2 ? COLORS.navy : COLORS.white) : COLORS.white,
              boxShadow: "0 10px 24px rgba(0,0,0,0.22)",
            }}
          >
            <span style={{ fontFamily: FONTS.subs, fontWeight: 800, fontSize: 18, color: COLORS.orange }}>{String((i % mots.length) + 1).padStart(2, "0")}</span>
            <span style={{ fontFamily: FONTS.title, fontSize: 34, color: colorful && i % 2 ? COLORS.white : COLORS.navy }}>{m.toUpperCase()}</span>
          </div>
        ))}
      </div>
    );
  };
  return (
    <AbsoluteFill style={{ top: y ?? 820, opacity: Math.min(inP, out) }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 340, transform: `scale(${0.9 + 0.1 * inP})` }}>
        {row(-900, 1, true)}
        {row(-300, -1, false)}
      </div>
    </AbsoluteFill>
  );
};

/**
 * LOWER THIRD : Prénom + titre, en bas à gauche
 */
export const LowerThird: React.FC<{ nom: string; titre: string; dur: number }> = ({ nom, titre, dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const bar = interpolate(frame, [0, 10], [0, 1], { ...clamp, easing: easeOut });
  const name = enter(frame, fps, 6, 200, 20);
  const sub = enter(frame, fps, 12, 200, 20);
  const out = interpolate(frame, [dur - 10, dur], [1, 0], { ...clamp, easing: easeOut });
  return (
    <AbsoluteFill style={{ top: LAYOUT.lowerThirdY, left: LAYOUT.side }}>
      <div style={{ display: "flex", alignItems: "stretch", gap: 0, clipPath: `inset(0 ${(1 - out) * 100}% 0 0)` }}>
        <div style={{ width: 14, background: COLORS.orange, borderRadius: 7, transform: `scaleY(${bar})`, transformOrigin: "bottom" }} />
        <div style={{ paddingLeft: 22, overflow: "hidden" }}>
          <div
            style={{
              display: "inline-block",
              background: COLORS.navy,
              padding: "10px 24px 12px",
              borderRadius: 14,
              fontFamily: FONTS.title,
              fontSize: 54,
              color: COLORS.white,
              transform: `translateX(${(1 - name) * -110}%)`,
              boxShadow: "0 10px 30px rgba(0,0,0,0.25)",
            }}
          >
            {nom}
          </div>
          <div
            style={{
              fontFamily: FONTS.script,
              fontWeight: 700,
              fontSize: 54,
              color: COLORS.gold,
              marginTop: 2,
              marginLeft: 8,
              textShadow: "0 3px 12px rgba(0,0,0,0.55)",
              opacity: sub,
              transform: `translateY(${(1 - sub) * 24}px)`,
            }}
          >
            {titre}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * APPEL À L'ACTION : bouton + curseur qui clique + flèche vers le bas + petite phrase
 */
export const CTA: React.FC<{ bouton: string; texte?: string; icone?: string; dur: number; fleche?: boolean }> = ({
  bouton,
  texte,
  icone = "lien",
  dur,
  fleche = true,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = enter(frame, fps, 0, 220, 12);
  const clickAt = 22;
  const cursor = interpolate(frame, [4, clickAt], [0, 1], { ...clamp, easing: easeOut });
  const press = frame >= clickAt && frame < clickAt + 6 ? 0.92 : 1;
  const ripple = interpolate(frame, [clickAt, clickAt + 14], [0, 1], clamp);
  const arrow = interpolate(frame, [clickAt + 6, clickAt + 22], [1, 0], { ...clamp, easing: easeOut });
  const txt = interpolate(frame, [clickAt + 14, clickAt + 26], [0, 1], clamp);
  const out = exit(frame, dur, 8);
  const icons: Record<string, string> = { lien: "🔗", fleche: "➜", coeur: "♥", message: "💬", plus: "＋", cloche: "🔔", enregistrer: "🔖", partage: "➤", aucune: "" };
  return (
    <AbsoluteFill style={{ alignItems: "center", top: LAYOUT.ctaY, opacity: out }}>
      <div style={{ position: "relative", transform: `scale(${pop * press})` }}>
        <div
          style={{
            position: "absolute",
            inset: -10,
            borderRadius: 60,
            border: `5px solid ${COLORS.gold}`,
            opacity: frame >= clickAt ? 1 - ripple : 0,
            transform: `scale(${1 + ripple * 0.35})`,
          }}
        />
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            background: COLORS.white,
            padding: "22px 44px",
            borderRadius: 60,
            boxShadow: "0 18px 40px rgba(0,0,0,0.3)",
            border: `4px solid ${COLORS.orange}`,
          }}
        >
          <span style={{ fontSize: 40 }}>{icons[icone] ?? icone}</span>
          <span style={{ fontFamily: FONTS.title, fontSize: 52, color: COLORS.navy }}>{bouton.toUpperCase()}</span>
        </div>
        {/* curseur */}
        <svg
          width="70"
          height="80"
          viewBox="0 0 24 28"
          style={{
            position: "absolute",
            left: interpolate(cursor, [0, 1], [520, 300]),
            top: interpolate(cursor, [0, 1], [260, 52]),
            opacity: interpolate(frame, [2, 6, clickAt + 18, clickAt + 26], [0, 1, 1, 0], clamp),
            transform: `scale(${press})`,
            filter: "drop-shadow(0 4px 6px rgba(0,0,0,0.4))",
          }}
        >
          <path d="M2 2 L2 22 L7.5 17 L11 25 L14.5 23.5 L11 15.8 L18.5 15.8 Z" fill="#fff" stroke="#111" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      </div>
      {fleche ? (
        <svg width="90" height="170" viewBox="0 0 90 170" style={{ marginTop: 18 }}>
          <path d="M45 6 C 30 50, 60 90, 45 150 M25 128 L45 152 L66 128" fill="none" stroke={COLORS.gold} strokeWidth={7}
            strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={arrow}
            style={{ filter: "drop-shadow(0 3px 8px rgba(0,0,0,0.45))" }} />
        </svg>
      ) : null}
      {texte ? (
        <div
          style={{
            fontFamily: FONTS.subs,
            fontWeight: 800,
            fontSize: 30,
            letterSpacing: "0.25em",
            color: COLORS.white,
            textTransform: "uppercase",
            textShadow: "0 3px 12px rgba(0,0,0,0.7)",
            opacity: txt,
            marginTop: 6,
            textAlign: "center",
            maxWidth: 900,
          }}
        >
          {texte}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
