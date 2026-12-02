// Aperçus du menu « Ajouter une animation » de l'éditeur : une image par animation, rendue par le vrai moteur
// sur la vidéo de la cliente. Usage (depuis remotion/) : node scripts/apercus.mjs <requete.json> <dossier>
// requete.json : { style, liste: [{ id, frame, effets }] } -> <dossier>/<id>.jpg
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { readFileSync } from "node:fs";
import path from "node:path";

const [requetePath, dossier] = process.argv.slice(2);
const { style, liste } = JSON.parse(readFileSync(requetePath, "utf-8"));

const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const chromiumOptions = { gl: "angle" };

for (const { id, frame, effets } of liste) {
  const inputProps = { style, effets, musique: null };
  const composition = await selectComposition({ serveUrl, id: "Signature", inputProps, timeoutInMilliseconds: 120000 });
  await renderStill({ serveUrl, composition, inputProps, frame: Math.min(frame, composition.durationInFrames - 1), output: path.join(dossier, `${id}.jpg`), imageFormat: "jpeg", jpegQuality: 85, scale: 0.3, timeoutInMilliseconds: 120000, chromiumOptions });
  console.log(`✓ ${id}`);
}
