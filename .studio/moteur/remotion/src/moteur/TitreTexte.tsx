import React from "react";
import { fontStack, toujoursSurligne } from "./outils";
import type { Style } from "./types";

// Point final de la signature : couleur d'accent ; avec un fin contour de la couleur foncée si le style le demande
// (utile quand l'accent est très clair et posé sur du blanc).
// pointFinal: false (dans le style, ou le style de la vidéo) : pas de point du tout (chiffres, cartes).
export const Point: React.FC<{ style: Style }> = ({ style }) => style.signature?.pointFinal === false ? null : (
  <span style={style.signature?.contourPoint ? { color: style.couleurs.accent, WebkitTextStroke: `0.05em ${style.couleurs.noir}`, paintOrder: "stroke fill" } : { color: style.couleurs.accent }}>.</span>
);

// Surlignage : une bande d'accent sous la moitié basse du mot.
export const surligne = (style: Style): React.CSSProperties => ({
  backgroundImage: `linear-gradient(transparent 58%, ${style.couleurs.accent} 58%, ${style.couleurs.accent} 92%, transparent 92%)`,
  padding: "0 0.04em",
});

// Texte de titre : police de titre, le mot entre *étoiles* en police d'accent italique,
// les mots de style.motsSurlignes surlignés, et le point final dans la couleur d'accent (si style.signature.pointFinal).
export const TitreTexte: React.FC<{ texte: string; couleur: string; taille: number; style: Style; poidsAccent?: number; lettres?: number }> = ({
  texte,
  couleur,
  taille,
  style,
  poidsAccent = 400,
  lettres,
}) => {
  const brut = texte.trim();
  const point = brut.endsWith(".");
  const corps = point ? brut.slice(0, -1) : brut;
  // lettres : nombre de caractères déjà « tapés » (accroche lettre par lettre), étoiles non comptées
  let reste = lettres ?? Infinity;
  const morceaux = corps.split(/(\*[^*]+\*)/).filter(Boolean).map((m) => {
    const accent = m.startsWith("*");
    const t = accent ? m.slice(1, -1) : m;
    const visible = t.slice(0, Math.max(0, reste));
    reste -= t.length;
    return { accent, t: visible };
  });
  const pointVisible = point && reste > 0;
  const pointCouleur = style.signature?.pointFinal !== false;

  return (
    <span style={{ fontFamily: fontStack(style.polices.titre), fontWeight: 1000, fontSize: taille, letterSpacing: "-0.04em", lineHeight: 1.02, color: couleur, whiteSpace: "pre-line" }}>
      {morceaux.map((m, i) =>
        m.accent ? (
          <span
            key={i}
            style={{
              fontFamily: fontStack(style.polices.accentSerif),
              fontStyle: "italic",
              fontWeight: poidsAccent,
              letterSpacing: "-0.01em",
              fontSize: taille * 1.06,
              ...(toujoursSurligne(m.t.trim(), style) ? surligne(style) : {}),
            }}
          >
            {m.t}
          </span>
        ) : (
          <span key={i}>
            {m.t.split(/(\s+)/).map((p, j) => (
              <span key={j} style={p.trim() && toujoursSurligne(p, style) ? surligne(style) : undefined}>
                {p}
              </span>
            ))}
          </span>
        ),
      )}
      {pointVisible ? pointCouleur ? <Point style={style} /> : "." : null}
    </span>
  );
};
