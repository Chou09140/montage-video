import { continueRender, delayRender, staticFile } from "remotion";

// Polices Google Fonts de la cliente, téléchargées par outils/polices.py dans public/fonts,
// avec la liste des fichiers dans public/fonts/polices.json.
type Face = { famille: string; fichier: string; style: string; graisse: number };

let loaded = false;

export const loadFonts = () => {
  if (loaded || typeof document === "undefined") return;
  loaded = true;
  const handle = delayRender("Chargement des polices");
  fetch(staticFile("fonts/polices.json"))
    .then((r) => (r.ok ? r.json() : []))
    .then((faces: Face[]) =>
      Promise.allSettled(
        faces.map((f) => {
          const face = new FontFace(f.famille, `url(${staticFile(f.fichier)})`, { style: f.style, weight: String(f.graisse) });
          document.fonts.add(face);
          return face.load();
        }),
      ),
    )
    .catch((err) => console.error(err))
    .finally(() => continueRender(handle));
};
