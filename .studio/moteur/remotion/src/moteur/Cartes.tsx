import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { CARD_SHADOW, EASE_IN_OUT, EASE_OUT, clamp, fontStack } from "./outils";
import { formatChiffre, valeurDefilee } from "./Icones";
import { Point } from "./TitreTexte";
import type { Carte, Style } from "./types";

// Panneau d'animation qui joue sous la vidéo réduite en carte (la réduction est gérée par CoucheVideo).
export const PanneauCarte: React.FC<{ carte: Carte; style: Style; durationInFrames: number }> = ({ carte, style, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const op = interpolate(frame, [0.25 * fps, 0.55 * fps, durationInFrames - 0.45 * fps, durationInFrames - 0.2 * fps], [0, 1, 1, 0], { ...clamp, easing: EASE_IN_OUT });
  const montee = interpolate(frame, [0.25 * fps, 0.7 * fps], [40, 0], { ...clamp, easing: EASE_OUT });
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 90, right: 90, top: 1150, height: 640, opacity: op, translate: `0px ${montee}px` }}>
        {carte.type === "entonnoir" ? <Entonnoir carte={carte} style={style} /> : null}
        {carte.type === "chiffre" ? <GrosChiffre carte={carte} style={style} /> : null}
        {carte.type === "chat" ? <FenetreChat carte={carte} style={style} /> : null}
        {carte.type === "checklist" ? <Checklist carte={carte} style={style} /> : null}
      </div>
    </AbsoluteFill>
  );
};

const titreCarte = (style: Style): React.CSSProperties => ({
  fontFamily: fontStack(style.polices.titre),
  fontWeight: 1000,
  fontSize: 52,
  letterSpacing: "-0.03em",
  color: style.couleurs.noir,
  marginBottom: 26,
  textAlign: "center",
});

const Entonnoir: React.FC<{ carte: Extract<Carte, { type: "entonnoir" }>; style: Style }> = ({ carte, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const n = carte.etapes.length;
  return (
    <div>
      {carte.titre ? <div style={titreCarte(style)}>{carte.titre}</div> : null}
      {carte.etapes.map((e, i) => {
        const d = 0.5 * fps + i * 0.3 * fps;
        const p = interpolate(frame, [d, d + 0.4 * fps], [0, 1], { ...clamp, easing: EASE_OUT });
        const largeur = 100 - (i * 55) / Math.max(1, n - 1);
        const dernier = i === n - 1;
        return (
          <div key={i} style={{ display: "flex", justifyContent: "center", marginBottom: 14, opacity: p, translate: `0px ${(1 - p) * 20}px` }}>
            <div
              style={{
                width: `${largeur}%`,
                height: 104,
                borderRadius: 24,
                background: dernier ? style.couleurs.accent : style.couleurs.noir,
                color: dernier ? style.couleurs.surAccent ?? style.couleurs.noir : style.couleurs.blanc,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "0 34px",
                fontFamily: fontStack(style.polices.texte),
                fontSize: 36,
              }}
            >
              <span>{e.label}</span>
              <span style={{ fontFamily: fontStack(style.polices.titre), fontWeight: 1000, fontSize: 44 }}>{e.valeur}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
};

const GrosChiffre: React.FC<{ carte: Extract<Carte, { type: "chiffre" }>; style: Style }> = ({ carte, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const v = valeurDefilee(Math.max(0, frame - 0.45 * fps), fps, carte.valeur, 1.2);
  return (
    <div style={{ textAlign: "center", paddingTop: 40 }}>
      <div style={{ fontFamily: fontStack(style.polices.titre), fontWeight: 1000, fontSize: 250, letterSpacing: "-0.05em", lineHeight: 1, color: style.couleurs.noir, fontVariantNumeric: "tabular-nums" }}>
        {carte.prefixe ?? ""}
        {formatChiffre(v, carte.valeur)}
        {carte.suffixe ?? ""}
        <Point style={style} />
      </div>
      <div style={{ fontFamily: fontStack(style.polices.texte), fontSize: 46, color: style.couleurs.grisTexte, marginTop: 14 }}>{carte.label}</div>
    </div>
  );
};

export const CHAT = { imagesParLettre: 0.7, reflexion: 0.4 };

const FenetreChat: React.FC<{ carte: Extract<Carte, { type: "chat" }>; style: Style }> = ({ carte, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const assistant = carte.assistant ?? "Claude";
  // mêmes valeurs que dans Sons.tsx (clic à l'envoi, pop à l'arrivée de la réponse)
  const debut = 0.5 * fps;
  const vitesse = CHAT.imagesParLettre;
  const tape = Math.floor(interpolate(frame, [debut, debut + carte.message.length * vitesse], [0, carte.message.length], clamp));
  const envoye = debut + carte.message.length * vitesse + 4;
  const reflexion = frame >= envoye && frame < envoye + CHAT.reflexion * fps;
  const reponseDebut = envoye + CHAT.reflexion * fps;
  const motsReponse = carte.reponse.split(" ");
  const motsVisibles = Math.floor(interpolate(frame, [reponseDebut, reponseDebut + motsReponse.length * 1.3], [0, motsReponse.length], clamp));
  const couleurAssistant = style.couleurs.accent; // pastille dans la couleur d'accent de la DA

  return (
    <div style={{ background: style.couleurs.blanc, borderRadius: 40, boxShadow: CARD_SHADOW, padding: "34px 38px", fontFamily: fontStack(style.polices.texte) }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 26, fontWeight: 600, fontSize: 38, color: style.couleurs.noir }}>
        <span style={{ width: 22, height: 22, borderRadius: 11, background: couleurAssistant, border: `2px solid ${style.couleurs.noir}` }} />
        {assistant}
      </div>
      {/* Mon message, qui se tape tout seul dans la zone de saisie, puis part dans la conversation */}
      {frame >= envoye ? (
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 22, opacity: interpolate(frame, [envoye, envoye + 6], [0, 1], clamp) }}>
          <div style={{ background: style.couleurs.grisFond, borderRadius: 28, padding: "22px 28px", fontSize: 44, maxWidth: "85%", color: style.couleurs.noir }}>{carte.message}</div>
        </div>
      ) : null}
      {reflexion ? (
        <div style={{ display: "flex", gap: 10, padding: "10px 4px" }}>
          {[0, 1, 2].map((i) => (
            <span key={i} style={{ width: 16, height: 16, borderRadius: 8, background: style.couleurs.noir, opacity: 0.3 + 0.7 * Math.abs(Math.sin((frame - envoye) / 4 - i * 0.8)) }} />
          ))}
        </div>
      ) : null}
      {frame >= reponseDebut ? (
        <div style={{ fontSize: 46, lineHeight: 1.3, color: style.couleurs.noir }}>
          {motsReponse.map((m, i) => (
            <span key={i} style={{ opacity: i < motsVisibles ? 1 : 0 }}>
              {m}{" "}
            </span>
          ))}
        </div>
      ) : null}
      {frame < envoye ? (
        <div style={{ marginTop: 20, border: `2px solid ${style.couleurs.grisBordure}`, borderRadius: 26, padding: "22px 26px", fontSize: 42, color: style.couleurs.noir, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span>
            {carte.message.slice(0, tape)}
            <span style={{ color: style.couleurs.noir }}>|</span>
          </span>
          <span style={{ width: 54, height: 54, borderRadius: 27, background: style.couleurs.noir, flexShrink: 0 }} />
        </div>
      ) : null}
    </div>
  );
};

const Checklist: React.FC<{ carte: Extract<Carte, { type: "checklist" }>; style: Style }> = ({ carte, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <div style={{ background: style.couleurs.blanc, borderRadius: 40, boxShadow: CARD_SHADOW, padding: "40px 44px" }}>
      {carte.titre ? <div style={{ ...titreCarte(style), textAlign: "left" }}>{carte.titre}</div> : null}
      {carte.items.map((it, i) => {
        const at = (it.at - carte.start) * fps; // moment où la case se coche
        const coche = interpolate(frame, [at, at + 8], [0, 1], { ...clamp, easing: EASE_OUT });
        return (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 26, padding: "18px 0", fontFamily: fontStack(style.polices.texte), fontSize: 42, color: style.couleurs.noir }}>
            <svg width="62" height="62" viewBox="0 0 24 24">
              <rect x="1.5" y="1.5" width="21" height="21" rx="6" fill={coche > 0 ? style.couleurs.noir : "none"} stroke={coche > 0 ? style.couleurs.noir : style.couleurs.grisBordure} strokeWidth="2" />
              <path d="M6.5 12.5l3.6 3.6L17.5 8.5" fill="none" stroke={style.couleurs.blanc} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="20" strokeDashoffset={20 * (1 - coche)} />
            </svg>
            <span style={{ opacity: 0.45 + 0.55 * coche }}>{it.texte}</span>
          </div>
        );
      })}
    </div>
  );
};
