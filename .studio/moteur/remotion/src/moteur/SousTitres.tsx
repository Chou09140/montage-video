import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { EASE_OUT, TEXT_SHADOW, clamp, fontStack, toujoursSurligne } from "./outils";
import type { Effets, Mot, Style } from "./types";

// Découpe les mots en blocs : un bloc se termine sur un mot-clé, sur un changement de ligne choisi (finBloc),
// après N mots, ou sur une pause.
export const blocs = (mots: Mot[], max: number) => {
  const out: Mot[][] = [];
  let cur: Mot[] = [];
  mots.forEach((m, i) => {
    cur.push(m);
    const suivant = mots[i + 1];
    // « joindre » (choisi dans l'éditeur) l'emporte sur les coupures automatiques
    if (!suivant || (!m.joindre && (m.motCle || m.finBloc || cur.length >= max || suivant.start - m.end > 0.35))) {
      out.push(cur);
      cur = [];
    }
  });
  return out;
};

// Sous-titres animés mot à mot : chaque mot apparaît quand il est dit.
// "signature" : petits mots en ligne, mot-clé en grand dessous. "ligne" : tout sur une ligne.
// Mot actif : dans la couleur d'accent ("couleur"), souligné ("trait"), ou rien ("aucun").
// Cachés pendant les cartes et les grands titres.
export const SousTitres: React.FC<{ effets: Effets; style: Style }> = ({ effets, style }) => {
  const frame = useCurrentFrame();
  const { fps, height, width } = useVideoConfig();
  const t = frame / fps;
  const st = style.sousTitres;

  const cache = [...(effets.cartes ?? []), ...(effets.titres ?? [])].some((c) => t >= c.start && t < c.end);
  if (cache) return null;

  const tous = blocs(effets.mots, st.motsParBloc);
  const idx = tous.findIndex((b, i) => {
    const suivant = tous[i + 1];
    const fin = suivant && suivant[0].start - b[b.length - 1].end < 0.4 ? suivant[0].start : b[b.length - 1].end + 0.15;
    return t >= b[0].start && t < fin;
  });
  if (idx < 0) return null;
  const bloc = tous[idx];

  const fort = st.mise === "signature" ? bloc.find((m) => m.motCle) : undefined;
  const petits = fort ? bloc.filter((m) => m !== fort) : bloc;
  const policeCle =
    st.motsCles === "titre"
      ? { fontFamily: fontStack(style.polices.titre), fontWeight: 1000, letterSpacing: "-0.035em" }
      : { fontFamily: fontStack(style.polices.texte), fontWeight: 900, letterSpacing: "-0.02em" };

  const couleurMot = (m: Mot) => {
    const actif = t >= m.start && t < m.end + 0.05;
    return st.motActif === "couleur" && actif ? style.couleurs.accent : style.couleurs.blanc;
  };
  const trait = (m: Mot) => {
    const actif = st.motActif === "trait" && t >= m.start && t < m.end + 0.05;
    // les mots choisis par la cliente (style.motsSurlignes) sont toujours surlignés
    return m.souligne || toujoursSurligne(m.text, style) || actif
      ? { textDecorationLine: "underline" as const, textDecorationColor: style.couleurs.accent, textDecorationThickness: "0.22em", textUnderlineOffset: "0.02em", textDecorationSkipInk: "none" as const }
      : {};
  };
  const apparition = (m: Mot, distance: number) => ({
    opacity: interpolate(frame, [m.start * fps, m.start * fps + 5], [0, 1], { ...clamp, easing: EASE_OUT }),
    translate: `0px ${interpolate(frame, [m.start * fps, m.start * fps + 6], [distance, 0], { ...clamp, easing: EASE_OUT })}px`,
  });

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: height * st.hauteur,
          translate: `${((st.x ?? 0.5) - 0.5) * width}px -50%`,
          scale: String(st.taille ?? 1),
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          padding: "0 110px",
          textShadow: TEXT_SHADOW,
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: 14, rowGap: 4, fontFamily: fontStack(style.polices.texte), fontWeight: 400, fontSize: 54, lineHeight: 1.08 }}>
          {petits.map((m, i) => {
            const cle = st.mise === "ligne" && m.motCle;
            return (
              <span key={i} style={{ ...apparition(m, 8), color: couleurMot(m), ...trait(m), ...(cle ? { ...policeCle, fontSize: 70 } : {}) }}>
                {m.text}
              </span>
            );
          })}
        </div>
        {fort ? (
          <div style={{ ...apparition(fort, 14), ...policeCle, marginTop: -4, fontSize: 128, lineHeight: 0.95, textAlign: "center", color: couleurMot(fort), ...trait(fort) }}>
            {fort.text}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
