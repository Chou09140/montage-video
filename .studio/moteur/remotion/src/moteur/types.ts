import type { EffetBiblio } from "./bibliotheque/Bibliotheque";
// Moteur d'animation du studio : types du style (skill mon-style/style.json de la cliente)
// et du fichier d'effets d'une vidéo (effets.json). Tous les temps sont en secondes,
// sur la timeline de la vidéo déjà dérushée.

export type Son = { src: string; pic: number } | null; // pic : instant fort du son, en secondes depuis son début
export type TypeSon = "whoosh" | "montee" | "impact" | "scintillement" | "clic" | "pop";

export type Style = {
  nom: string;
  marque?: { nom: string; logo?: string | null }; // pour l'éditeur (logo : image dans le dossier du skill mon-style)
  couleurs: {
    noir: string; // couleur foncée principale (texte des slides, fonds forts)
    blanc: string; // couleur claire principale (fond des slides)
    accent: string; // signature (point, surlignage, pastille)
    surAccent?: string; // couleur du texte posé sur l'accent (l'accent peut être très clair)
    doux?: string; // couleur douce de la DA (cartes, fonds doux)
    grisTexte: string;
    grisDiscret: string;
    grisBordure: string;
    grisFond: string;
  };
  polices: { titre: string; texte: string; accentSerif: string };
  motsSurlignes?: string[]; // mots toujours surlignés, partout (ex. le nom de la marque)
  motsABienEcrire?: string[]; // aidés à la transcription (prénom, marque, outils)
  signature?: { pointFinal?: boolean; contourPoint?: boolean }; // point final des titres dans la couleur d'accent
  hashtags?: string[]; // hashtags de base proposés dans la légende (onglet Publier)
  editeur?: Partial<Record<"fond" | "clair" | "accent" | "doux" | "secondaire", string>>; // retouches de la palette de l'éditeur
  sousTitres: {
    mise: "signature" | "ligne";
    motActif: "aucun" | "couleur" | "trait";
    motsCles: "texte-black" | "titre";
    hauteur: number; // position verticale du centre des sous-titres (0 = haut, 1 = bas)
    x?: number; // position horizontale du centre (0,5 = milieu)
    taille?: number; // échelle (1 = normal)
    motsParBloc: number;
  };
  animations: { rebond: boolean; entree3D: boolean; particules: boolean };
  grandsTitres: { fond: "blanc" | "flou" };
  camera: { recadrageAChaqueCoupe: boolean; avanceLente: boolean; zooms: boolean };
  transitions: boolean;
  ambiance: { grain: boolean; etalonnage: boolean; chapitres: boolean; carteFin: boolean };
  sons: { actifs: boolean; volume: number } & Record<TypeSon, Son>;
  musique: { active: boolean; sousLaVoixDb: number; baisseQuandJeParleDb: number };
};

// motCle : mot fort ; souligne : trait d'accent ; finBloc : le sous-titre change de ligne après ce mot ;
// joindre : le sous-titre ne change PAS après ce mot (fusion avec la ligne suivante) ;
// supprime : mot retiré dans l'éditeur (la vidéo est recoupée).
export type Mot = { text: string; start: number; end: number; motCle?: boolean; souligne?: boolean; finBloc?: boolean; joindre?: boolean; supprime?: boolean };

export type Carte =
  | { type: "entonnoir"; start: number; end: number; titre?: string; etapes: { label: string; valeur: string }[] }
  | { type: "chiffre"; start: number; end: number; valeur: number; prefixe?: string; suffixe?: string; label: string }
  | { type: "chat"; start: number; end: number; assistant?: string; message: string; reponse: string }
  | { type: "checklist"; start: number; end: number; titre?: string; items: { texte: string; at: number }[] };

export type Effets = {
  video: string; // fichier dans public/
  duree: number;
  style?: Partial<Record<keyof Style, unknown>>; // surcharge du style pour cette vidéo seulement
  mots: Mot[];
  coupes?: number[]; // raccords du dérush : recadrage de caméra
  accroche?: { start: number; end: number; surtitre: string; titre: string; taille?: number; haut?: number };
  titres?: { start: number; end: number; texte: string; fond?: "blanc" | "flou" }[]; // fond : sinon celui du style
  icones?: { start: number; end: number; icone: string; x: number; y: number; taille?: number }[];
  chiffres?: { start: number; end: number; valeur: number; prefixe?: string; suffixe?: string; label?: string; x?: number; y?: number }[];
  cartes?: Carte[];
  zooms?: { start: number; end: number; force?: number }[];
  transitions?: { at: number; type: "lumiere" | "panoramique" }[];
  chapitres?: { start: number; titre: string }[];
  fin?: { start: number; sousTitre?: string };
  retraits?: { start: number; end: number }[]; // plages coupées en plus des mots supprimés
  legende?: string; // légende Instagram (onglet Publier de l'éditeur)
  texte?: string; // ce qui est dit, mot pour mot ([mot] = mot-clé, _mot_ = trait d'accent) : composer.py en tire "mots"
  bruitages?: { at: number; son: string }[]; // sons posés à la main dans la frise (son : clé de BRUITAGES), at = moment fort
  bibliotheque?: EffetBiblio[]; // animations de la bibliothèque (voir bibliotheque/Bibliotheque.tsx)
};

// Ajouté par composer.py : musique déjà mise à niveau, et gain image par image (baisse quand on parle).
export type Musique = { src: string; gains: number[] } | null;

export type SignatureProps = { style: Style; effets: Effets; musique: Musique };
