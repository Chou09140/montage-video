import React from "react";
import { CalculateMetadataFunction, Composition } from "remotion";
import { Montage } from "./Montage";
import { MontageProps } from "./types";
import { VIDEO } from "./brand";

const calc: CalculateMetadataFunction<MontageProps> = ({ props }) => ({
  durationInFrames: Math.max(1, Math.round(props.duration * VIDEO.fps)),
});

const demo: MontageProps = {
  mode: "overlay",
  video: "cut.mp4",
  duration: 20,
  theme: "sombre",
  words: [],
  motion: {
    sous_titres: true,
    lower_third: { nom: "Maritchu", titre: "Coach Instagram", start: 3, end: 6.5 },
    events: [
      { type: "titre_intro", start: 0, end: 2.5, surtitre: "3 astuces pour", titre: "Instagram" },
      { type: "mot_cle", start: 7, end: 9, surtitre: "c'est juste", mot: "GÉNIAL", style: "or" },
      { type: "chiffre", start: 9.5, end: 12, valeur: 10000, suffixe: "", legende: "abonnés en 3 mois" },
      { type: "transition", start: 12.5, end: 13.8, surtitre: "étape", mot: "2", numero: "02" },
      { type: "cta", start: 15, end: 19, bouton: "Commente GUIDE", icone: "message", texte: "et je t'envoie le guide en DM" },
    ],
  },
};

export const RemotionRoot: React.FC = () => (
  <Composition
    id="Montage"
    component={Montage}
    width={VIDEO.width}
    height={VIDEO.height}
    fps={VIDEO.fps}
    durationInFrames={600}
    defaultProps={demo}
    calculateMetadata={calc}
  />
);
