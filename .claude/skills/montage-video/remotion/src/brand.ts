// ============================================================
//  IDENTITÉ VISUELLE — Maritchu · Coach Instagram
//  Modifier ici pour changer couleurs / polices de TOUTES les vidéos.
// ============================================================
export const COLORS = {
  navy: "#103e5b", // bleu nuit (couleur principale)
  teal: "#0c6980", // bleu canard
  orange: "#ff9919", // orange vif (accent)
  gold: "#fcb72e", // jaune or (mise en valeur)
  rust: "#a84500", // rouille
  copper: "#b3693a", // cuivre
  brown: "#824c00", // brun doré
  cream: "#fbf5ec", // fond clair des cartes
  white: "#ffffff",
  ink: "#0b2233", // texte foncé
};

export const FONTS = {
  title: "'Archivo Black', sans-serif", // titres
  subs: "'Open Sans', sans-serif", // sous-titres (en MAJUSCULES)
  body: "'Merriweather', serif", // corps de texte
  script: "'Dancing Script', cursive", // légendes manuscrites
};

// Dégradé "or" de la marque (mots-clés importants)
export const GOLD_GRADIENT = `linear-gradient(100deg, ${COLORS.brown} 0%, ${COLORS.gold} 35%, ${COLORS.orange} 60%, ${COLORS.rust} 100%)`;

export const VIDEO = { width: 1080, height: 1920, fps: 30 };

// Zones de l'écran (vertical 9:16, en tenant compte de l'interface Instagram/TikTok)
export const LAYOUT = {
  titleTop: 300, // haut des titres / mots-clés
  cardTop: 230, // haut des cartes / to-do
  subtitleY: 1400, // sous-titres plus bas (préférence du 01/12/2026)
  lowerThirdY: 1400, // haut du lower third
  ctaY: 880, // au-dessus des sous-titres
  side: 70, // marge latérale
};

export const SFX_VOLUME = 0.32;

// Sous-titres (préférence du 01/12/2026 : plus petits, minuscules, mot en cours surligné en bleu)
export const SUBTITLES = {
  fontSize: 46, // taille du texte (avant : 64)
  uppercase: false, // true = MAJUSCULES
  textColor: COLORS.white,
  highlightBg: COLORS.teal, // fond du mot prononcé (bleu canard)
  highlightText: COLORS.white,
};
