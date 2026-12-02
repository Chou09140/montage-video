import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import type { Effets, Style } from "../types";
import { AutourDeToi, cameraAutour, type EffetAutour, type EffetZoomChiffres } from "./AutourDeToi";
import { MotionDesign, type EffetMotion } from "./MotionDesign";
import { SousTitresBiblio, type EffetSousTitres } from "./SousTitresStyles";
import { MessagesTelephone, type EffetMessages } from "./Telephone";
import { RevelationPoints, type EffetRevelation } from "./Transitions";

// Bibliothèque d'animations du studio : les effets de la page « Ta bibliothèque d'animations ».
// Dans effets.json, ils sont rangés dans la liste "bibliotheque" (un objet par effet, avec son "type").
// Tous les effets prennent les couleurs et les polices du style de la cliente.

export type EffetBiblio = EffetSousTitres | EffetAutour | EffetMessages | EffetRevelation | EffetMotion;

// Effets qui couvrent tout l'écran (la vidéo et les sous-titres normaux sont cachés pendant ce temps).
const PLEIN_ECRAN = new Set(["messages", "carte-3d", "peinture-encre", "boule-blanche", "reel-couches"]);

const liste = (effets: Effets): EffetBiblio[] =>
  ((effets as Effets & { bibliotheque?: EffetBiblio[] }).bibliotheque ?? []).filter((e) => e && e.end > e.start);

// Sous-titres normaux : on enlève les mots pris en charge par un style de la bibliothèque ou cachés par un plein écran.
export const sansMotsBiblio = (effets: Effets): Effets => {
  // les widgets avec une demande écrite : la barre de saisie prend la place des sous-titres (comme le modèle)
  const plages = liste(effets).filter((e) => e.type === "sous-titres" || PLEIN_ECRAN.has(e.type) || (e.type === "widgets" && !!e.demande));
  if (!plages.length) return effets;
  return { ...effets, mots: effets.mots.filter((m) => !plages.some((p) => m.start >= p.start - 0.05 && m.start < p.end)) };
};

// Mouvement de caméra (zoom par-dessus l'épaule) : enveloppe la couche vidéo.
export const CameraBiblio: React.FC<{ effets: Effets; children: React.ReactNode }> = ({ effets, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const zoom = liste(effets).find((e): e is EffetZoomChiffres => e.type === "zoom-chiffres" && t >= e.start && t < e.end);
  if (!zoom) return <>{children}</>;
  const c = cameraAutour(zoom, t - zoom.start);
  return <AbsoluteFill style={{ transform: `scale(${c.scale})`, transformOrigin: `${c.x}px ${c.y}px` }}>{children}</AbsoluteFill>;
};

const UnEffet: React.FC<{ e: EffetBiblio; style: Style; effets: Effets }> = ({ e, style, effets }) => {
  switch (e.type) {
    case "sous-titres":
      return <SousTitresBiblio e={e} style={style} mots={effets.mots} />;
    case "widgets":
    case "note":
    case "autocollant":
    case "zoom-chiffres":
    case "graphiques":
      return <AutourDeToi e={e} style={style} />;
    case "messages":
      return <MessagesTelephone e={e} style={style} />;
    case "revelation-points":
      return <RevelationPoints e={e} style={style} />;
    case "carte-3d":
    case "peinture-encre":
    case "boule-blanche":
    case "reel-couches":
      return <MotionDesign e={e} style={style} video={effets.video} />;
    default:
      return null; // type inconnu : ignoré (ancienne version du moteur)
  }
};

// Toutes les animations de la bibliothèque, chacune à son moment.
export const Bibliotheque: React.FC<{ effets: Effets; style: Style }> = ({ effets, style }) => {
  const { fps } = useVideoConfig();
  return (
    <>
      {liste(effets).map((e, i) => (
        <Sequence key={`biblio${i}`} name={`Bibliothèque : ${e.type}`} from={Math.round(e.start * fps)} durationInFrames={Math.max(1, Math.round((e.end - e.start) * fps))} layout="none">
          <AbsoluteFill style={{ pointerEvents: "none" }}>
            <UnEffet e={e} style={style} effets={effets} />
          </AbsoluteFill>
        </Sequence>
      ))}
    </>
  );
};
