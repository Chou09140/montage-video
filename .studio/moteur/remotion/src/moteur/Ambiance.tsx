import React from "react";
import { lightLeak } from "@remotion/effects/light-leak";
import { AbsoluteFill, interpolate, Solid, useCurrentFrame, useVideoConfig } from "remotion";
import { EASE_OUT, clamp, fontStack } from "./outils";
import { TitreTexte } from "./TitreTexte";
import type { Effets, Style } from "./types";

// Léger grain de film : bruit fractal SVG, différent à chaque image, en mode incrustation.
export const Grain: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "overlay", opacity: 0.16 }}>
      <svg width="100%" height="100%">
        <filter id="grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={frame % 97} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#grain)" />
      </svg>
    </AbsoluteFill>
  );
};

// Transition « lumière colorée » : une fuite de lumière qui passe sur le raccord.
export const FuiteLumiere: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames, width, height } = useVideoConfig();
  // lumière chaude naturelle (jaune-orangé), en écran et atténuée : elle colore sans masquer le visage
  return (
    <AbsoluteFill style={{ mixBlendMode: "screen", pointerEvents: "none", opacity: 0.55 }}>
      <Solid
        width={width}
        height={height}
        effects={[lightLeak({ seed: 3, hueShift: 0, progress: interpolate(frame, [0, durationInFrames - 1], [0, 1], clamp) })]}
      />
    </AbsoluteFill>
  );
};

// Barre de chapitres en haut de l'écran : un segment par chapitre qui se remplit, titre du chapitre en cours.
export const BarreChapitres: React.FC<{ effets: Effets; style: Style }> = ({ effets, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const ch = effets.chapitres ?? [];
  if (!ch.length) return null;
  const courant = ch.filter((c) => c.start <= t).length - 1;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", top: 96, left: 70, right: 70, display: "flex", gap: 10 }}>
        {ch.map((c, i) => {
          const fin = ch[i + 1]?.start ?? effets.duree;
          const p = interpolate(t, [c.start, fin], [0, 1], clamp);
          return (
            <div key={i} style={{ flex: fin - c.start, height: 8, borderRadius: 4, background: "rgba(255,255,255,0.35)", overflow: "hidden" }}>
              <div style={{ width: `${p * 100}%`, height: "100%", background: style.couleurs.blanc }} />
            </div>
          );
        })}
      </div>
      {courant >= 0 ? (
        <div style={{ position: "absolute", top: 122, left: 70, fontFamily: fontStack(style.polices.texte), fontWeight: 600, fontSize: 30, color: style.couleurs.blanc, textShadow: "0 1px 8px rgba(0,0,0,0.35)" }}>
          {ch[courant].titre}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

// Carte de fin avec le nom.
export const CarteFin: React.FC<{ sousTitre?: string; style: Style }> = ({ sousTitre, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = interpolate(frame, [0, 0.4 * fps], [0, 1], { ...clamp, easing: EASE_OUT });
  return (
    <AbsoluteFill style={{ backgroundColor: `rgba(255,255,255,${p})`, justifyContent: "center", alignItems: "center", textAlign: "center" }}>
      <div style={{ opacity: p, translate: `0px ${(1 - p) * 24}px` }}>
        <TitreTexte texte={`${style.nom}.`} couleur={style.couleurs.noir} taille={150} style={style} />
        {sousTitre ? (
          <div style={{ marginTop: 18 }}>
            <TitreTexte texte={sousTitre} couleur={style.couleurs.grisTexte} taille={58} style={style} />
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
