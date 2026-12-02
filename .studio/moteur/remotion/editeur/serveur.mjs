// Éditeur de montage du studio : serveur local (http://localhost:3210).
// - sert aussi la page d'aperçus (/apercus?page=<nom>) : choix de polices, carrousels, planche, styles, animations ;
// - sert le thème (couleurs et polices de la DA de la cliente, tirées de son style.json) et son logo ;
// - sert l'interface (editeur/app.tsx, assemblée avec esbuild au démarrage) et les fichiers de public/ ;
// - lit / enregistre l'effets.json d'un dossier de travail, avec un historique des versions ;
// - lance l'export (composer.py --rendu) et donne son état.
// Usage : node editeur/serveur.mjs --studio "<dossier du studio de la cliente>" [--port 3210]
// Ouvrir : http://localhost:3210/?projet=<dossier dans Montage/En cours/>
import { spawn, execFile } from "node:child_process";
import { createReadStream, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync, copyFileSync } from "node:fs";
import { createHash } from "node:crypto";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const ICI = path.dirname(fileURLToPath(import.meta.url));
const REMOTION = path.resolve(ICI, "..");
const PUBLIC = path.join(REMOTION, "public");
const MOTEUR = path.resolve(REMOTION, "..");
const OUTILS = process.env.STUDIO_OUTILS ?? path.join(process.env.HOME ?? process.env.USERPROFILE, "studio-outils");
const option = (nom) => (process.argv.includes(nom) ? process.argv[process.argv.indexOf(nom) + 1] : undefined);
// dossier du studio de la cliente : --studio, sinon STUDIO_PROJET, sinon celui noté à l'installation
const configuration = path.join(OUTILS, "studio.json");
const STUDIO = path.resolve(option("--studio") ?? process.env.STUDIO_PROJET ?? (existsSync(configuration) ? JSON.parse(readFileSync(configuration, "utf-8").replace(/^\uFEFF/, "")).projet : "."));
// sous-dossiers du dossier de la cliente (mêmes noms que DOSSIERS dans outils/chemins.py ;
// ANCIEN = studio installé avec le kit d'avant le 29/10/2026, dossiers travail/, exports/, ma-marque/)
const ANCIEN = existsSync(path.join(STUDIO, "ma-marque"));
const TRAVAIL = ANCIEN ? path.join(STUDIO, "travail") : path.join(STUDIO, "Montage", "En cours");
const EXPORTS = ANCIEN ? path.join(STUDIO, "exports") : path.join(STUDIO, "Montage", "Vidéos finies");
const DOSSIER_STYLE = path.join(STUDIO, ".claude", "skills", "mon-style");
const STYLE = path.join(DOSSIER_STYLE, "style.json");
const STYLE_DEFAUT = path.join(REMOTION, "src", "moteur", "styleParDefaut.json");
const lireStyle = () => JSON.parse(readFileSync(existsSync(STYLE) ? STYLE : STYLE_DEFAUT, "utf-8"));
const PAGES = ANCIEN ? path.join(STUDIO, "ma-marque", "apercus", "pages") : path.join(STUDIO, ".studio", "apercus", "pages");
const WINDOWS = process.platform === "win32";
const PYTHON = WINDOWS ? path.join(OUTILS, "python", "Scripts", "python.exe") : path.join(OUTILS, "python", "bin", "python");
// Mac : ffmpeg complet de Homebrew ; Windows : ffmpeg et whisper rangés dans ~/studio-outils
const CHEMINS = WINDOWS
  ? [path.join(OUTILS, "ffmpeg", "bin"), path.join(OUTILS, "whisper")]
  : ["/opt/homebrew/opt/ffmpeg-full/bin", "/usr/local/opt/ffmpeg-full/bin", "/opt/homebrew/bin", "/usr/local/bin"];
const ENV = { ...process.env, PATH: [...CHEMINS, process.env.PATH ?? process.env.Path].join(path.delimiter) };
if (WINDOWS) ENV.Path = ENV.PATH;
const NODE = process.execPath; // le même Node que celui qui fait tourner l'éditeur
const PORT = Number(option("--port")) || 3210;

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".mp4": "video/mp4", ".mov": "video/quicktime", ".wav": "audio/wav", ".mp3": "audio/mpeg", ".ttf": "font/ttf", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".svg": "image/svg+xml", ".webp": "image/webp" };

// ------------------------------------------------------------ assemblage de l'interface
let app = "";
const assembler = async () => {
  const r = await esbuild.build({
    entryPoints: [path.join(ICI, "app.tsx")],
    bundle: true,
    write: false,
    format: "esm",
    jsx: "automatic",
    minify: true,
    loader: { ".json": "json" },
    define: { "process.env.NODE_ENV": '"production"' },
  });
  app = r.outputFiles[0].text;
};

let appApercus = "";
const assemblerApercus = async () => {
  const r = await esbuild.build({
    entryPoints: [path.join(ICI, "apercus.tsx")],
    bundle: true,
    write: false,
    format: "esm",
    jsx: "automatic",
    minify: true,
    loader: { ".json": "json" },
    define: { "process.env.NODE_ENV": '"production"' },
  });
  appApercus = r.outputFiles[0].text;
};

// ------------------------------------------------------------ thème : la palette de l'éditeur tirée de la DA
const hex = (c) => {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(c ?? "").trim());
  if (!m) return null;
  const h = m[1].length === 3 ? [...m[1]].map((x) => x + x).join("") : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};
const versHex = (rgb) => "#" + rgb.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
const melange = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t); // t = part de b
const luminance = (rgb) => {
  const l = rgb.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2];
};
const NOIR = [0, 0, 0], BLANC = [255, 255, 255];
const theme = () => {
  const style = lireStyle();
  const c = style.couleurs ?? {}, e = style.editeur ?? {};
  // fond : la couleur foncée de la DA, assombrie si elle est trop claire pour un fond d'application
  let fonce = hex(e.fond) ?? hex(c.noir) ?? [34, 34, 34];
  while (!e.fond && luminance(fonce) > 0.05) fonce = melange(fonce, NOIR, 0.15);
  let clair = hex(e.clair) ?? hex(c.grisFond) ?? hex(c.blanc) ?? [245, 245, 245];
  while (luminance(clair) < 0.75) clair = melange(clair, BLANC, 0.2);
  const accent = hex(e.accent) ?? hex(c.accent) ?? [245, 197, 66];
  const doux = hex(e.doux) ?? hex(c.doux) ?? hex(c.grisBordure) ?? melange(clair, accent, 0.3);
  const secondaire = hex(e.secondaire) ?? melange(accent, fonce, 0.45);
  const surAccent = hex(c.surAccent) ?? (luminance(accent) > 0.45 ? fonce : BLANC);
  const p = style.polices ?? {};
  const vars = {
    "--fonce": versHex(fonce), "--tres-fonce": versHex(melange(fonce, NOIR, 0.4)), "--clair": versHex(clair),
    "--accent": versHex(accent), "--sur-accent": versHex(surAccent), "--doux": versHex(doux), "--secondaire": versHex(secondaire),
    "--saisie": versHex(melange(clair, BLANC, 0.4)),
    "--police-titre": `'${p.titre ?? "system-ui"}', system-ui, sans-serif`,
    "--police-texte": `'${p.texte ?? "system-ui"}', system-ui, sans-serif`,
    "--police-accent": `'${p.accentSerif ?? p.titre ?? "serif"}', serif`,
  };
  const listePolices = path.join(PUBLIC, "fonts", "polices.json");
  const faces = existsSync(listePolices) ? JSON.parse(readFileSync(listePolices, "utf-8")) : [];
  return (
    faces.map((f) => `@font-face { font-family: "${f.famille}"; src: url("/${f.fichier}"); font-style: ${f.style}; font-weight: ${f.graisse}; }`).join("\n") +
    `\n:root { ${Object.entries(vars).map(([k, v]) => `${k}: ${v};`).join(" ")} }\n`
  );
};
const fichierLogo = () => {
  const l = lireStyle().marque?.logo;
  return l ? path.resolve(DOSSIER_STYLE, l) : null;
};

// ------------------------------------------------------------ projets
const dossierProjet = (nom) => {
  const d = path.resolve(TRAVAIL, nom || "");
  if (!d.startsWith(TRAVAIL) || !existsSync(path.join(d, "effets.json"))) throw new Error(`Projet introuvable : ${nom}`);
  return d;
};
const listeProjets = () => {
  const out = [];
  const visiter = (d, rel) => {
    for (const n of readdirSync(d)) {
      const p = path.join(d, n);
      if (!statSync(p).isDirectory() || n === "versions" || n === "images") continue;
      if (existsSync(path.join(p, "effets.json"))) out.push({ nom: path.join(rel, n), modifie: statSync(path.join(p, "effets.json")).mtimeMs });
      visiter(p, path.join(rel, n));
    }
  };
  visiter(TRAVAIL, "");
  return out.sort((a, b) => b.modifie - a.modifie);
};
const composer = (args) =>
  new Promise((ok, ko) => {
    execFile(PYTHON, ["-I", path.join(MOTEUR, "outils", "composer.py"), ...args], { env: ENV, cwd: MOTEUR, maxBuffer: 1e8 }, (err, _o, e) => (err ? ko(new Error(e || err.message)) : ok()));
  });
const chargerProjet = async (nom) => {
  const d = dossierProjet(nom);
  const props = path.join(d, "props_signature.json");
  if (!existsSync(props) || statSync(props).mtimeMs < statSync(path.join(d, "effets.json")).mtimeMs) await composer([path.join(d, "effets.json"), "--preparer"]);
  const p = JSON.parse(readFileSync(props, "utf-8"));
  return { nom, style: lireStyle(), effets: p.effets, versions: versions(d) };
};
const horodatage = () => new Date().toLocaleString("sv-SE").replace(/[: ]/g, "-");
const versions = (d) => {
  const v = path.join(d, "versions");
  return existsSync(v) ? readdirSync(v).filter((n) => n.endsWith(".json")).sort().reverse() : [];
};
const enregistrer = (nom, effets) => {
  const d = dossierProjet(nom);
  const v = path.join(d, "versions");
  mkdirSync(v, { recursive: true });
  // l'effets.json d'origine (avant toute retouche) est gardé une fois pour toutes
  if (!existsSync(path.join(v, "0000-origine.json"))) copyFileSync(path.join(d, "effets.json"), path.join(v, "0000-origine.json"));
  writeFileSync(path.join(d, "effets.json"), JSON.stringify(effets, null, 2));
  const props = JSON.parse(readFileSync(path.join(d, "props_signature.json"), "utf-8"));
  writeFileSync(path.join(d, "props_signature.json"), JSON.stringify({ ...props, effets }));
};
const garderVersion = (nom) => {
  const d = dossierProjet(nom);
  mkdirSync(path.join(d, "versions"), { recursive: true });
  copyFileSync(path.join(d, "effets.json"), path.join(d, "versions", `${horodatage()}.json`));
  return versions(d);
};

// ------------------------------------------------------------ vignettes de la vidéo (bande d'images de la frise)
// Une image toutes les `pas` secondes, collées côte à côte dans un seul JPEG (public/vignettes/), gardé en cache.
const VIGNETTES = path.join(PUBLIC, "vignettes");
const vignettes = (video) => {
  const chemin = path.resolve(PUBLIC, video);
  if (!chemin.startsWith(PUBLIC) || !existsSync(chemin)) return Promise.resolve(null);
  const nom = `${path.basename(chemin, path.extname(chemin))}-${Math.round(statSync(chemin).mtimeMs)}`;
  const meta = path.join(VIGNETTES, `${nom}.json`);
  if (existsSync(meta)) return Promise.resolve(JSON.parse(readFileSync(meta, "utf-8")));
  mkdirSync(VIGNETTES, { recursive: true });
  return new Promise((ok) => {
    execFile("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", chemin], { env: ENV }, (err, sortie) => {
      const duree = Number(sortie) || 0;
      if (err || !duree) return ok(null);
      const pas = Math.max(0.25, duree / 600); // au plus 600 images (largeur JPEG limitée)
      const n = Math.ceil(duree / pas);
      const h = 120;
      const jpg = path.join(VIGNETTES, `${nom}.jpg`);
      execFile("ffmpeg", ["-loglevel", "error", "-y", "-i", chemin, "-vf", `fps=1/${pas},scale=-2:${h},tile=${n}x1`, "-frames:v", "1", "-q:v", "5", jpg], { env: ENV }, (e2) => {
        if (e2) return ok(null);
        execFile("ffprobe", ["-v", "error", "-select_streams", "v", "-show_entries", "stream=width", "-of", "csv=p=0", jpg], { env: ENV }, (_e3, w) => {
          const info = { src: `vignettes/${nom}.jpg`, pas, n, l: Math.round(Number(w) / n), h };
          writeFileSync(meta, JSON.stringify(info));
          ok(info);
        });
      });
    });
  });
};

// ------------------------------------------------------------ aperçus des animations (menu « Ajouter »)
// Une image par animation, rendue par le moteur sur la vidéo du projet ; gardées en cache tant que rien ne change.
const APERCUS = path.join(PUBLIC, "apercus");
const enCours = {};
const apercus = (liste) => {
  const style = lireStyle();
  const cle = createHash("sha1").update(JSON.stringify({ style, liste })).digest("hex").slice(0, 16);
  const dossier = path.join(APERCUS, cle);
  const urls = Object.fromEntries(liste.map((a) => [a.id, `apercus/${cle}/${a.id}.jpg`]));
  if (liste.every((a) => existsSync(path.join(dossier, `${a.id}.jpg`)))) return Promise.resolve(urls);
  enCours[cle] ??= new Promise((ok, ko) => {
    mkdirSync(dossier, { recursive: true });
    const requete = path.join(dossier, "requete.json");
    writeFileSync(requete, JSON.stringify({ style, liste }));
    execFile(NODE, [path.join(REMOTION, "scripts", "apercus.mjs"), requete, dossier], { env: ENV, cwd: REMOTION, maxBuffer: 1e8 }, (err, _o, e) => {
      delete enCours[cle];
      err ? ko(new Error(e || err.message)) : ok(urls);
    });
  });
  return enCours[cle];
};

// ------------------------------------------------------------ export
const exports_ = {}; // nom -> { etat, sortie, erreur }
const exporter = (nom) => {
  const d = dossierProjet(nom);
  mkdirSync(EXPORTS, { recursive: true });
  const sortie = path.join(EXPORTS, `${new Date().toISOString().slice(0, 10)}-${nom.replace(/[\\/]/g, "-")}.mp4`);
  exports_[nom] = { etat: "en cours", sortie };
  const p = spawn(PYTHON, ["-I", path.join(MOTEUR, "outils", "composer.py"), path.join(d, "effets.json"), "--rendu", sortie], { env: ENV, cwd: MOTEUR });
  let log = "";
  p.stderr.on("data", (x) => (log = (log + x).slice(-4000)));
  p.on("close", (code) => (exports_[nom] = code === 0 ? { etat: "fini", sortie } : { etat: "erreur", sortie, erreur: log }));
};

// ------------------------------------------------------------ serveur
const lireCorps = (req) => new Promise((ok) => { let b = ""; req.on("data", (x) => (b += x)); req.on("end", () => ok(b ? JSON.parse(b) : {})); });
const json = (res, data, code = 200) => { res.writeHead(code, { "Content-Type": "application/json" }); res.end(JSON.stringify(data)); };

const fichier = (req, res, chemin) => {
  const taille = statSync(chemin).size;
  const type = TYPES[path.extname(chemin).toLowerCase()] ?? "application/octet-stream";
  const plage = /bytes=(\d*)-(\d*)/.exec(req.headers.range ?? "");
  if (plage) {
    // lecture par morceaux : indispensable pour avancer et reculer dans la vidéo
    const debut = plage[1] ? Number(plage[1]) : 0;
    const fin = plage[2] ? Number(plage[2]) : taille - 1;
    res.writeHead(206, { "Content-Type": type, "Content-Range": `bytes ${debut}-${fin}/${taille}`, "Accept-Ranges": "bytes", "Content-Length": fin - debut + 1 });
    createReadStream(chemin, { start: debut, end: fin }).pipe(res);
  } else {
    res.writeHead(200, { "Content-Type": type, "Content-Length": taille, "Accept-Ranges": "bytes" });
    createReadStream(chemin).pipe(res);
  }
};

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    const nom = url.searchParams.get("projet");
    try {
      if (url.pathname === "/") {
        res.writeHead(200, { "Content-Type": TYPES[".html"] });
        return res.end(readFileSync(path.join(ICI, "index.html")));
      }
      if (url.pathname === "/apercus") {
        res.writeHead(200, { "Content-Type": TYPES[".html"] });
        return res.end(readFileSync(path.join(ICI, "apercus.html")));
      }
      if (url.pathname === "/apercus.js") {
        await assemblerApercus();
        res.writeHead(200, { "Content-Type": TYPES[".js"], "Cache-Control": "no-store" });
        return res.end(appApercus);
      }
      if (url.pathname === "/api/page") {
        const n = url.searchParams.get("page") ?? "";
        if (!/^[\w-]+$/.test(n)) throw new Error("Page invalide");
        const p = path.join(PAGES, `${n}.json`);
        return json(res, existsSync(p) ? { ...JSON.parse(readFileSync(p, "utf-8")), modifie: statSync(p).mtimeMs } : { attente: true });
      }
      if (url.pathname === "/theme.css") {
        res.writeHead(200, { "Content-Type": TYPES[".css"], "Cache-Control": "no-store" });
        return res.end(theme());
      }
      if (url.pathname === "/logo") {
        const l = fichierLogo();
        if (l && existsSync(l)) return fichier(req, res, l);
        res.writeHead(404);
        return res.end("Pas de logo");
      }
      if (url.pathname === "/app.js") {
        await assembler(); // toujours la dernière version de l'interface et du moteur
        res.writeHead(200, { "Content-Type": TYPES[".js"], "Cache-Control": "no-store" });
        return res.end(app);
      }
      if (url.pathname === "/api/projets") return json(res, listeProjets());
      if (url.pathname === "/api/vignettes") return json(res, await vignettes(url.searchParams.get("video") ?? ""));
      if (url.pathname === "/api/projet" && req.method === "GET") return json(res, await chargerProjet(nom ?? listeProjets()[0]?.nom));
      if (url.pathname === "/api/projet" && req.method === "PUT") { enregistrer(nom, (await lireCorps(req)).effets); return json(res, { ok: true }); }
      if (url.pathname === "/api/apercus" && req.method === "POST") return json(res, await apercus((await lireCorps(req)).liste));
      if (url.pathname === "/api/versions" && req.method === "POST") return json(res, garderVersion(nom));
      if (url.pathname === "/api/version") {
        const v = url.searchParams.get("nom") ?? "";
        if (!/^[\w-]+\.json$/.test(v)) throw new Error("Version invalide");
        return json(res, JSON.parse(readFileSync(path.join(dossierProjet(nom), "versions", v), "utf-8")));
      }
      if (url.pathname === "/api/exporter" && req.method === "POST") { exporter(nom); return json(res, exports_[nom]); }
      if (url.pathname === "/api/exporter") return json(res, exports_[nom] ?? { etat: "aucun" });
      if (url.pathname === "/api/finder" && req.method === "POST") {
        const s = exports_[nom]?.sortie;
        // montre la vidéo exportée dans le Finder (Mac) ou l'Explorateur (Windows)
        if (s && existsSync(s)) WINDOWS ? execFile("explorer.exe", [`/select,${s}`]) : execFile("open", ["-R", s]);
        return json(res, { ok: true });
      }
      // fichiers de public/ (vidéos, polices, sons)
      const chemin = path.resolve(PUBLIC, decodeURIComponent(url.pathname.slice(1)));
      if (chemin.startsWith(PUBLIC) && existsSync(chemin) && statSync(chemin).isFile()) return fichier(req, res, chemin);
      res.writeHead(404);
      res.end("Introuvable");
    } catch (e) {
      json(res, { erreur: String(e.message ?? e) }, 500);
    }
  })
  .listen(PORT, async () => {
    await assembler();
    console.log(`Éditeur prêt : http://localhost:${PORT} (studio : ${STUDIO})`);
  });
