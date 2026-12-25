// Widget "Aperçu du feed" — Maritchu Community manager
// Une page qui lit un calendrier Notion et dessine une grille Instagram de 3 colonnes.
// À coller dans un Worker Cloudflare. Secret à ajouter dans le Worker : NOTION_TOKEN (la clé Notion).
// Lien d'un client : https://<ton-worker>.workers.dev/?db=<identifiant du calendrier du client>

const REGLAGES = {
  photo: "Photo du feed",           // la case où l'on glisse la photo
  date: "Date de Publication",      // pour ranger du plus récent au plus ancien
  type: "Type de contenus",         // pour enlever les stories
  typesExclus: ["Instagram Stories", "Facebook Stories", "TikTok Stories"],
  masquerPassees: true,             // une publication disparaît le lendemain de sa date
  fuseau: "Europe/Paris",
  casesMinimum: 9,                  // 3 lignes de 3, même vides
  maxPublications: 60,
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const db = (url.searchParams.get("db") || "").replace(/[^0-9a-fA-F]/g, "");

    if (!env.NOTION_TOKEN) return page(message("Il manque la clé Notion (secret NOTION_TOKEN) dans le Worker."));
    if (db.length !== 32) return page(message("Il manque l'identifiant du calendrier dans le lien (?db=…)."));

    try {
      const photos = await lirePhotos(db, env.NOTION_TOKEN);
      return page(grille(photos));
    } catch (e) {
      return page(message("Le calendrier n'a pas pu être lu. Vérifie que la clé Notion a bien accès à cette page."));
    }
  },
};

async function lirePhotos(db, token) {
  const filtre = {
    and: [
      { property: REGLAGES.photo, files: { is_not_empty: true } },
      ...REGLAGES.typesExclus.map((t) => ({ property: REGLAGES.type, multi_select: { does_not_contain: t } })),
      ...(REGLAGES.masquerPassees ? [{ property: REGLAGES.date, date: { on_or_after: aujourdhui() } }] : []),
    ],
  };
  const photos = [];
  let curseur;
  do {
    const rep = await fetch(`https://api.notion.com/v1/databases/${db}/query`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Notion-Version": "2022-06-28",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        filter: filtre,
        sorts: [{ property: REGLAGES.date, direction: "descending" }],
        page_size: 100,
        ...(curseur ? { start_cursor: curseur } : {}),
      }),
    });
    if (!rep.ok) throw new Error(`Notion ${rep.status}`);
    const data = await rep.json();
    for (const p of data.results) {
      const fichiers = p.properties?.[REGLAGES.photo]?.files || [];
      const f = fichiers[0];
      const src = f && (f.type === "file" ? f.file.url : f.external?.url);
      if (src) photos.push({ src, lien: p.url });
    }
    curseur = data.has_more ? data.next_cursor : null;
  } while (curseur && photos.length < REGLAGES.maxPublications);
  return photos.slice(0, REGLAGES.maxPublications);
}

function aujourdhui() {
  // la date du jour en France, au format 2026-12-25
  return new Intl.DateTimeFormat("en-CA", { timeZone: REGLAGES.fuseau }).format(new Date());
}

function echapper(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function grille(photos) {
  const total = Math.max(REGLAGES.casesMinimum, Math.ceil(photos.length / 3) * 3);
  let cases = "";
  for (let i = 0; i < total; i++) {
    const p = photos[i];
    cases += p
      ? `<a class="case" href="${echapper(p.lien)}" target="_blank" rel="noopener"><img src="${echapper(p.src)}" alt="" loading="lazy"></a>`
      : `<div class="case vide"></div>`;
  }
  return `<div class="grille">${cases}</div>`;
}

function message(texte) {
  return `<p class="message">${echapper(texte)}</p>`;
}

function page(contenu) {
  const html = `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Aperçu du feed</title>
<style>
  html, body { margin: 0; background: #FFFFFF; }
  body { padding: 8px; font-family: "Open Sans", Arial, sans-serif; }
  .grille {
    display: grid; grid-template-columns: repeat(3, 1fr); gap: 2px;
    max-width: 480px; margin: 0 auto;
    background: #C5D2DA; border: 2px solid #C5D2DA;
  }
  .case { display: block; aspect-ratio: 3 / 4; background: #F5F1EA; overflow: hidden; }
  .case img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .message { color: #1F3A4D; text-align: center; font-size: 14px; margin: 24px auto; max-width: 420px; }
</style>
</head>
<body>${contenu}</body>
</html>`;
  return new Response(html, {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
}
