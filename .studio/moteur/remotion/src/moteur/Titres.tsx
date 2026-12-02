import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { EASE_OUT, TEXT_SHADOW, clamp, entree, fontStack, sortie } from "./outils";
import { TitreTexte } from "./TitreTexte";
import type { Style } from "./types";

// Accroche d'ouverture : un sur-titre, puis le titre qui s'écrit lettre par lettre (curseur à la fin).
// Options : taille (px du titre, 112 par défaut), haut (0 à 1, 250 px par défaut) ; un retour à la ligne "\n" dans le titre est respecté.
export const Accroche: React.FC<{ surtitre: string; titre: string; style: Style; durationInFrames: number; taille?: number; haut?: number }> = ({ surtitre, titre, style, durationInFrames, taille = 112, haut }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const total = titre.replace(/\*/g, "").length;
  const debut = 0.3 * fps;
  const lettres = Math.floor(interpolate(frame, [debut, debut + total * 1.6], [0, total], clamp));
  const tape = lettres < total;
  const op = sortie(frame, durationInFrames, fps);

  return (
    <AbsoluteFill style={{ alignItems: "center", pointerEvents: "none", opacity: op }}>
      <div style={{ position: "absolute", top: haut !== undefined ? Math.round(haut * 1920) : 250, padding: "0 100px", textAlign: "center", textShadow: TEXT_SHADOW }}>
        <div
          style={{
            opacity: interpolate(frame, [0, 8], [0, 1], { ...clamp, easing: EASE_OUT }),
            translate: `0px ${interpolate(frame, [0, 10], [14, 0], { ...clamp, easing: EASE_OUT })}px`,
            fontFamily: fontStack(style.polices.texte),
            fontWeight: 600,
            fontSize: 34,
            letterSpacing: "0.22em",
            textTransform: "uppercase",
            color: style.couleurs.blanc,
            marginBottom: 22,
          }}
        >
          {surtitre}
        </div>
        <TitreTexte texte={titre} couleur={style.couleurs.blanc} taille={taille} style={style} poidsAccent={700} lettres={lettres} />
        {tape ? <span style={{ fontFamily: fontStack(style.polices.titre), fontSize: taille * 0.93, color: style.couleurs.accent, opacity: Math.floor(frame / 8) % 2 ? 0.2 : 1 }}>|</span> : null}
      </div>
    </AbsoluteFill>
  );
};

// Grand titre sur une phrase choc. Fond "blanc" : slide plein écran en coupe franche.
// Fond "flou" : le visage est flouté derrière (géré par CoucheVideo) et le texte entre en 3D si le style l'active.
// La slide blanche garde toujours sa montée douce (validée telle quelle) : rebond et 3D ne s'appliquent qu'au fond flou.
export const GrandTitre: React.FC<{ texte: string; fond?: "blanc" | "flou"; style: Style; durationInFrames: number }> = ({ texte, fond, style, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const blanc = (fond ?? style.grandsTitres.fond) === "blanc";
  const en3D = !blanc && style.animations.entree3D;
  const p = blanc ? interpolate(frame, [1, 1 + 0.33 * fps], [0, 1], { ...clamp, easing: EASE_OUT }) : entree(frame, fps, style);
  const rot = en3D ? interpolate(frame, [0, 0.5 * fps], [68, 0], { ...clamp, easing: EASE_OUT }) : 0;
  const profondeur = en3D ? interpolate(frame, [0, 0.5 * fps], [-500, 0], { ...clamp, easing: EASE_OUT }) : 0;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: blanc ? style.couleurs.blanc : "transparent",
        justifyContent: "center",
        alignItems: "center",
        padding: "0 100px",
        textAlign: "center",
        perspective: 1400,
        opacity: blanc ? 1 : sortie(frame, durationInFrames, fps),
      }}
    >
      <div
        style={{
          opacity: Math.min(1, p * 1.4),
          translate: en3D ? `0px 0px ${profondeur}px` : `0px ${(1 - Math.min(1, p)) * 22}px`,
          rotate: rot ? `x ${rot}deg` : undefined,
          textShadow: blanc ? "none" : TEXT_SHADOW,
        }}
      >
        <TitreTexte texte={texte} couleur={blanc ? style.couleurs.noir : style.couleurs.blanc} taille={124} style={style} poidsAccent={blanc ? 400 : 600} />
      </div>
    </AbsoluteFill>
  );
};
