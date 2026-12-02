// Petites vidéos d'aperçu (version cloud : pas de panneau de droite, on envoie des MP4 dans la conversation).
// Usage (depuis remotion/) : node scripts/rendre_videos.mjs <commande.json>
// commande.json : { "composition": "Signature", "echelle": 0.5, "videos": [{ "props": {...}, "debut": 0, "fin": 4.2, "sortie": "/chemin/x.mp4" }] }
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { readFileSync } from "node:fs";
import path from "node:path";

const commande = JSON.parse(readFileSync(process.argv[2], "utf-8"));
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
for (const it of commande.videos) {
  const composition = await selectComposition({ serveUrl, id: commande.composition, inputProps: it.props, timeoutInMilliseconds: 120000 });
  const fps = composition.fps;
  const fin = Math.min(composition.durationInFrames - 1, Math.round((it.fin ?? composition.durationInFrames / fps) * fps) - 1);
  await renderMedia({
    serveUrl, composition, inputProps: it.props, codec: "h264", outputLocation: it.sortie,
    frameRange: [Math.round((it.debut ?? 0) * fps), fin], scale: commande.echelle ?? 0.5, muted: true,
    timeoutInMilliseconds: 120000, chromiumOptions: { gl: "angle" },
  });
  console.log(`✓ ${path.basename(it.sortie)}`);
}
