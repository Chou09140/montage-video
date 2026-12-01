export type Word = { w: string; s: number; e: number; clip?: number };

export type MotionEvent = {
  type: string;
  start: number; // secondes (timeline du montage)
  end?: number;
  son?: boolean; // false = pas d'effet sonore
  [k: string]: any;
};

export type MontageProps = {
  mode: "final" | "overlay" | "sfx";
  video: string; // fichier dans le dossier public (cut.mp4)
  duration: number; // secondes
  theme: "clair" | "sombre"; // clair = vidéo claire -> textes foncés
  words: Word[];
  motion: {
    sous_titres?: boolean;
    lower_third?: { nom: string; titre: string; start: number; end?: number } | null;
    events: MotionEvent[];
  };
};
