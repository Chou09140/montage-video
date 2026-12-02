import React from "react";
import { Composition } from "remotion";
import { DuosPolices, PlancheDA, SlideCarrousel } from "./apercus/Apercus";
import type { DuosProps, PlancheProps, SlideProps } from "./apercus/Apercus";
import { Signature } from "./moteur/Signature";
import { appliquerRetraits } from "./moteur/retraits";
import styleParDefaut from "./moteur/styleParDefaut.json";
import type { SignatureProps, Style } from "./moteur/types";

const REEL = { width: 1080, height: 1920, fps: 30 };

// Moteur d'animation : props = style (skill mon-style de la cliente) + effets.json, assemblés par outils/composer.py.
// Les vraies props de chaque vidéo sont passées au rendu avec --props=<fichier>.json.
const signatureVide = { style: styleParDefaut as unknown as Style, effets: { video: "", duree: 5, mots: [] }, musique: null } satisfies SignatureProps;

const palette = { fond: "#FFFFFF", doux: "#F1EEE9", fonce: "#222222", accent: "#F5C542" };
const polices = { titre: "Montserrat", texte: "Inter", accent: "Lora" };

export const RemotionRoot: React.FC = () => (
  <>
  <Composition
    id="Signature"
    component={Signature}
    width={REEL.width}
    height={REEL.height}
    fps={REEL.fps}
    durationInFrames={REEL.fps * 5}
    defaultProps={signatureVide}
    calculateMetadata={({ props }) => ({
      durationInFrames: Math.max(1, Math.round(appliquerRetraits(props.effets).effets.duree * REEL.fps)),
    })}
  />
  {/* images de création de la DA (outils/apercus.py) */}
  <Composition
    id="DuosPolices"
    component={DuosPolices}
    width={1600}
    height={1200}
    fps={30}
    durationInFrames={1}
    defaultProps={{ duos: [{ nom: "A", ...polices }], palette } satisfies DuosProps}
    calculateMetadata={({ props }) => ({ height: 140 + props.duos.length * 470 })}
  />
  <Composition
    id="SlideCarrousel"
    component={SlideCarrousel}
    width={1080}
    height={1350}
    fps={30}
    durationInFrames={1}
    defaultProps={{ palette, polices, numero: 1, total: 3, type: "couverture", titre: "Mes Reels, *enfin* simples." } satisfies SlideProps}
  />
  <Composition
    id="PlancheDA"
    component={PlancheDA}
    width={1600}
    height={2300}
    fps={30}
    durationInFrames={1}
    defaultProps={{ marque: "Ma *marque*", couleurs: [], polices, exempleTitre: "Mes Reels, *enfin* simples.", palette } satisfies PlancheProps}
  />
  </>
);
