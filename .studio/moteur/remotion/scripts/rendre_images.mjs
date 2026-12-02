// Images fixes d'une composition (planche de DA, carrousels d'essai, duos de polices, aperçus de style).
// Un seul « bundle » Remotion, puis une image par élément.
// Usage (depuis remotion/) : node scripts/rendre_images.mjs <commande.json>
// commande.json : { "composition": "SlideCarrousel", "echelle": 0.5, "images": [{ "props": {...}, "image": 0, "sortie": "/chemin/x.png" }] }
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { readFileSync } from "node:fs";
import path from "node:path";

const commande = JSON.parse(readFileSync(process.argv[2], "utf-8"));
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
for (const it of commande.images) {
  const composition = await selectComposition({ serveUrl, id: commande.composition, inputProps: it.props, timeoutInMilliseconds: 120000 });
  await renderStill({
    serveUrl,
    composition,
    inputProps: it.props,
    frame: it.image ?? 0,
    output: it.sortie,
    imageFormat: it.sortie.endsWith(".png") ? "png" : "jpeg",
    scale: commande.echelle ?? 1,
    timeoutInMilliseconds: 120000,
    chromiumOptions: { gl: "angle" },
  });
  console.log(`✓ ${path.basename(it.sortie)}`);
}
