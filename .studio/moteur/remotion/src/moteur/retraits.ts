import type { Effets, Mot } from "./types";

// Mots supprimés dans l'éditeur : la vidéo est recoupée à ces endroits.
// Tous les temps de effets.json restent sur la timeline d'origine ; cette fonction les convertit
// sur la timeline finale (après retraits) et donne les morceaux de vidéo à garder.

export type Morceau = { debut: number; fin: number; sortie: number }; // secondes : source -> début dans la vidéo finale

const FPS = 30;
const image = (t: number) => Math.round(t * FPS) / FPS;

// Plage retirée pour un mot : du milieu de la pause d'avant au milieu de la pause d'après.
// (À l'export, composer.py recale ces bords dans le vrai silence le plus proche.)
export const plagesRetirees = (effets: Effets) => {
  const mots = effets.mots;
  const plages: { start: number; end: number }[] = [...(effets.retraits ?? [])];
  mots.forEach((m, i) => {
    if (!m.supprime) return;
    const avant = mots[i - 1];
    const apres = mots[i + 1];
    const debut = avant ? (avant.end + m.start) / 2 : Math.max(0, m.start - 0.08);
    const fin = apres ? (m.end + apres.start) / 2 : Math.min(effets.duree, m.end + 0.08);
    plages.push({ start: debut, end: fin });
  });
  plages.sort((a, b) => a.start - b.start);
  const fusion: { start: number; end: number }[] = [];
  for (const p of plages) {
    const der = fusion[fusion.length - 1];
    if (der && p.start <= der.end + 0.01) der.end = Math.max(der.end, p.end);
    else fusion.push({ ...p });
  }
  return fusion.map((p) => ({ start: image(p.start), end: image(p.end) })).filter((p) => p.end > p.start);
};

// Pour l'éditeur : passer d'un temps de la timeline d'origine à la vidéo finale, et inversement.
export const horloge = (effets: Effets) => {
  const { morceaux, effets: final } = appliquerRetraits(effets);
  const versSortie = (s: number) => {
    for (const m of morceaux) {
      if (s < m.debut) return m.sortie;
      if (s <= m.fin) return m.sortie + (s - m.debut);
    }
    return final.duree;
  };
  const versSource = (o: number) => {
    const m = [...morceaux].reverse().find((x) => o >= x.sortie) ?? morceaux[0];
    return m ? Math.min(m.fin, m.debut + (o - m.sortie)) : o;
  };
  return { morceaux, final, versSortie, versSource, duree: final.duree };
};

export const appliquerRetraits =(effets: Effets): { effets: Effets; morceaux: Morceau[] } => {
  const plages = plagesRetirees(effets);
  const morceaux: Morceau[] = [];
  let t = 0;
  let sortie = 0;
  for (const p of [...plages, { start: image(effets.duree), end: image(effets.duree) }]) {
    if (p.start - t >= 1 / FPS) {
      morceaux.push({ debut: t, fin: p.start, sortie });
      sortie += p.start - t;
    }
    t = Math.max(t, p.end);
  }
  if (!plages.length) return { effets, morceaux };

  const convertir = (s: number) => {
    for (const m of morceaux) {
      if (s < m.debut) return m.sortie; // dans une plage retirée : on saute au morceau suivant
      if (s <= m.fin) return m.sortie + (s - m.debut);
    }
    return sortie;
  };
  const dansRetrait = (m: Mot) => plages.some((p) => (m.start + m.end) / 2 >= p.start && (m.start + m.end) / 2 < p.end);

  const parcourir = (v: unknown, cle?: string): unknown => {
    if (Array.isArray(v)) return cle === "coupes" ? v.map((x) => convertir(x as number)) : v.map((x) => parcourir(x));
    if (v && typeof v === "object") {
      const o: Record<string, unknown> = {};
      for (const [k, x] of Object.entries(v)) o[k] = k === "style" || k === "retraits" ? x : parcourir(x, k);
      return o;
    }
    return typeof v === "number" && (cle === "start" || cle === "end" || cle === "at") ? convertir(v) : v;
  };

  const out = parcourir({ ...effets, mots: effets.mots.filter((m) => !dansRetrait(m)) }) as Effets;
  out.duree = sortie;
  // chaque nouveau raccord est une coupe (recadrage de caméra)
  out.coupes = [...(out.coupes ?? []), ...morceaux.slice(1).map((m) => m.sortie)].sort((a, b) => a - b);
  for (const key of ["titres", "icones", "chiffres", "cartes", "zooms"] as const) {
    (out as Record<string, unknown>)[key] = ((out[key] ?? []) as { start: number; end: number }[]).filter((x) => x.end > x.start);
  }
  return { effets: out, morceaux };
};
