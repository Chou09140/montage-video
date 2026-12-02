// Images fixes de contrôle : un seul « bundle » Remotion, puis une image par animation.
// Usage (depuis remotion/) : node scripts/images_fixes.mjs <props.json> <dossier>
// Le dossier doit contenir liste.json : [[nom, image], ...]. Produit <nom>.jpg et planche.jpg.
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

const [propsPath, dossier] = process.argv.slice(2);
const inputProps = JSON.parse(readFileSync(propsPath, "utf-8"));
const liste = JSON.parse(readFileSync(path.join(dossier, "liste.json"), "utf-8"));
if (!liste.length) {
  console.log("Aucune image de contrôle à faire (ni sous-titres ni animations).");
  process.exit(0);
}

const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const composition = await selectComposition({ serveUrl, id: "Signature", inputProps, timeoutInMilliseconds: 120000 });
const chromiumOptions = { gl: "angle" };

for (const [nom, frame] of liste) {
  const output = path.join(dossier, `${nom}.jpg`);
  await renderStill({ serveUrl, composition, inputProps, frame, output, imageFormat: "jpeg", scale: 0.4, timeoutInMilliseconds: 120000, chromiumOptions });
  console.log(`✓ ${nom} (image ${frame})`);
}

// Planche : toutes les images côte à côte, 6 par ligne, avec leur nom.
const fichiers = liste.map(([n]) => path.join(dossier, `${n}.jpg`));
const parLigne = 6;
const args = [];
fichiers.forEach((f) => args.push("-i", f));
const etiquettes = liste
  .map(([n], i) => `[${i}]drawtext=text='${n}':x=8:y=h-34:fontsize=20:fontcolor=white:box=1:boxcolor=black@0.6:boxborderw=6[e${i}]`)
  .join(";");
const vides = (parLigne - (fichiers.length % parLigne)) % parLigne;
let filtre = etiquettes;
for (let k = 0; k < vides; k++) filtre += `;color=c=gray:s=432x768:d=1[v${k}]`;
const tous = [...liste.map((_, i) => `[e${i}]`), ...Array.from({ length: vides }, (_, k) => `[v${k}]`)];
const lignes = [];
for (let i = 0; i < tous.length; i += parLigne) {
  filtre += `;${tous.slice(i, i + parLigne).join("")}hstack=inputs=${parLigne}[l${lignes.length}]`;
  lignes.push(`[l${lignes.length}]`);
}
filtre += lignes.length > 1 ? `;${lignes.join("")}vstack=inputs=${lignes.length}[out]` : `;${lignes[0]}null[out]`;
try {
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...args, "-filter_complex", filtre, "-map", "[out]", "-frames:v", "1", path.join(dossier, "planche.jpg")]);
} catch {
  // ffmpeg sans police pour écrire les noms (cela arrive sous Windows) : la même planche, sans les noms
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...args, "-filter_complex", filtre.replace(/\[(\d+)\]drawtext=[^\[]*\[e\d+\]/g, "[$1]null[e$1]"), "-map", "[out]", "-frames:v", "1", path.join(dossier, "planche.jpg")]);
}
console.log(`Planche : ${path.join(dossier, "planche.jpg")}`);
