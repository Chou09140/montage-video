import React from "react";
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { toujoursSurligne } from "../outils";
import type { Mot, Style } from "../types";
import { alpha, faireBlocs, melange, palette, polices, type Palette } from "./commun";

// 8 styles de sous-titres de la bibliothèque : machine à écrire, éditorial, pastilles, fumée, notifications,
// mot géant, avion en papier, néon. Couleurs et polices : celles du style de la cliente (palette, polices).
// Mot d'accent = mot-clé (motCle) ; mot surligné = mot de style.motsSurlignes ou mot avec un trait (souligne).

export type StyleSousTitres = "machine" | "editorial" | "pastilles" | "fumee" | "notifications" | "geant" | "avion" | "neon";
export type EffetSousTitres = { type: "sous-titres"; style: StyleSousTitres; start: number; end: number; compteur?: string; y?: number /* 0..1 centre vertical, facultatif */ };

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const OUT = Easing.bezier(0.16, 1, 0.3, 1);
// police de machine à écrire (générique, pas une police de marque)
const MACHINE = "'Courier New', Courier, monospace";

// ---------- blocs ----------
type MotS = { brut: string; debut: number; fin: number; accent: boolean; surligne: boolean; ligne: number };
type BlocS = { mots: MotS[]; debut: number; fin: number };
type Props = { s: number; blocs: BlocS[]; st: Style; pal: Palette; fps: number; top: number; compteur?: string };

// Mots de la plage -> blocs (n mots au plus). coupeApresCle : le bloc s'arrête après un mot-clé (style géant).
const preparer = (mots: Mot[], e: EffetSousTitres, st: Style, n: number, coupeApresCle = false): BlocS[] => {
  const groupes: MotS[][] = [];
  for (const b of faireBlocs(mots, e.start, e.end, n)) {
    let cur: MotS[] = [];
    b.mots.forEach((m, k) => {
      cur.push({ brut: m.text, debut: m.start, fin: m.end, accent: !!m.motCle, surligne: toujoursSurligne(m.text, st) || !!m.souligne, ligne: 0 });
      if (k === b.mots.length - 1 || (coupeApresCle && m.motCle)) { groupes.push(cur); cur = []; }
    });
  }
  const blocs = groupes.map((ms) => ({ mots: ms, debut: ms[0].debut - 0.08, fin: e.end }));
  blocs.forEach((b, i) => { if (blocs[i + 1]) b.fin = blocs[i + 1].debut; });
  return blocs;
};

// Répartit les mots d'un bloc en lignes : au plus `max` lettres par ligne ; avant / après un mot fort si demandé.
const enLignes = (blocs: BlocS[], max: number, avantCle = false, apresCle = false) => {
  for (const b of blocs) {
    let li = 0, n = 0;
    b.mots.forEach((m, k) => {
      const prec = b.mots[k - 1];
      const cle = m.accent || m.surligne;
      const precCle = !!prec && (prec.accent || prec.surligne);
      if (k > 0 && (n + m.brut.length > max || (avantCle && cle) || (apresCle && precCle))) { li++; n = 0; }
      m.ligne = li;
      n += m.brut.length + 1;
    });
  }
  return blocs;
};

const blocActif = (s: number, blocs: BlocS[]) =>
  blocs.find((x) => s >= x.debut && s < x.fin + 0.001) ?? (blocs.length && s >= blocs[blocs.length - 1].debut ? blocs[blocs.length - 1] : null);

// sépare la ponctuation finale d'un mot (pour la colorer dans l'accent)
const ponct = (w: string): [string, string] => {
  const m = w.match(/^(.*?)([.,!?]*)$/);
  return [m?.[1] ?? w, m?.[2] ?? ""];
};
const hasard = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// Surlignage dans la couleur d'accent, qui se déroule de gauche à droite (p de 0 à 1).
const Surligne: React.FC<{ pal: Palette; children: React.ReactNode; p?: number; o?: number; pad?: string; radius?: number }> = ({ pal, children, p = 1, o = 1, pad = "0.02em 0.16em 0.06em", radius = 10 }) => (
  <span style={{ position: "relative", display: "inline-block", padding: pad, color: pal.surAccent }}>
    <span style={{ position: "absolute", inset: 0, background: pal.accent, opacity: o, filter: o < 1 ? `blur(${(1 - o) * 14}px)` : undefined, borderRadius: radius, transformOrigin: "0 50%", transform: `scaleX(${p})` }} />
    <span style={{ position: "relative" }}>{children}</span>
  </span>
);

// ───────────── 1. Machine à écrire ─────────────
// Lettres frappées une à une (petit choc, léger décalage), dernière ligne plus grande, lueur crème, curseur bloc d'accent.
export const StyleMachine: React.FC<Props> = ({ s, blocs, pal, top }) => {
  const b = blocActif(s, blocs);
  if (!b) return null;
  const left = 64;
  const lueur = "0 0 8px rgba(255,236,214,0.9), 0 0 24px rgba(255,170,120,0.55), 0 3px 14px rgba(0,0,0,0.5)";
  const nbLignes = Math.max(...b.mots.map((m) => m.ligne)) + 1;
  let dernier = { li: 0 };
  const lignes = Array.from({ length: nbLignes }, (_, li) => b.mots.filter((m) => m.ligne === li));
  const tout = b.mots[b.mots.length - 1].fin;
  const clign = Math.floor(s * 3.2) % 2 === 0 || s < tout + 0.1;
  const fond = interpolate(s, [b.debut, b.debut + 0.25], [0, 1], clamp);
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: top - 120, height: 760, background: "linear-gradient(to bottom, rgba(20,10,8,0), rgba(20,10,8,0.55) 30%, rgba(20,10,8,0.55) 75%, rgba(20,10,8,0))", opacity: fond }} />
      <div style={{ position: "absolute", left, top, fontFamily: MACHINE, fontWeight: 700, color: "#FFF1E2", textShadow: lueur }}>
        {lignes.map((ms, li) => {
          const grand = li === nbLignes - 1 && nbLignes > 1;
          const taille = grand ? 104 : 78;
          return (
            <div key={li} style={{ whiteSpace: "nowrap", fontSize: taille, lineHeight: 1.12, letterSpacing: -taille * 0.04 }}>
              {ms.map((m, i) => {
                if (s < m.debut) return null;
                dernier = { li };
                const lettres = Array.from(m.brut);
                const pas = Math.max(0.03, (Math.max(m.debut + 0.05, m.fin) - m.debut) / lettres.length);
                const contenu = lettres.map((c, k) => {
                  const dt = s - (m.debut + k * pas);
                  if (dt < 0) return null;
                  const choc = interpolate(dt, [0, 0.06], [1.35, 1], { ...clamp, easing: OUT });
                  const h = hasard(li * 31 + i * 7 + k);
                  const ponc = /[.,!?]/.test(c);
                  return <span key={k} style={{ display: "inline-block", transform: `translateY(${(h - 0.5) * 6}px) rotate(${(h - 0.5) * 3}deg) scale(${choc})`, opacity: 0.88 + 0.12 * h, color: ponc && !m.surligne ? pal.accent : undefined }}>{c}</span>;
                });
                const fini = s >= m.debut + pas * lettres.length;
                const t1 = m.debut + pas * lettres.length;
                return (
                  <span key={i} style={{ marginRight: taille * 0.32, display: "inline-block" }}>
                    {m.surligne && fini ? <Surligne pal={pal} radius={6} pad="0 0.1em" p={interpolate(s, [t1, t1 + 0.15], [0, 1], { ...clamp, easing: OUT })}>{contenu}</Surligne> : contenu}
                  </span>
                );
              })}
              {dernier.li === li && li === Math.max(0, ...b.mots.filter((m) => s >= m.debut).map((m) => m.ligne)) && (
                <span style={{ display: "inline-block", width: taille * 0.5, height: taille * 0.95, marginLeft: -taille * 0.26, verticalAlign: `-${taille * 0.14}px`, background: pal.accent, boxShadow: `0 0 18px ${alpha(pal.accent, 0.8)}`, opacity: clign ? 1 : 0 }} />
              )}
            </div>
          );
        })}
      </div>
    </>
  );
};

// ───────────── 2. Éditorial ─────────────
// Police d'accent droite, mot-clé en italique, mot surligné dans l'accent, ponctuation dans l'accent ; compteur facultatif.
export const StyleEditorial: React.FC<Props> = ({ s, blocs, pal, st, top, compteur }) => {
  const b = blocActif(s, blocs);
  if (!b) return null;
  const pol = polices(st);
  const ombre = "0 2px 14px rgba(0,0,0,0.45), 0 0 2px rgba(0,0,0,0.25)";
  const apparu = interpolate(s, [b.debut, b.debut + 0.12], [0, 1], clamp);
  return (
    <div style={{ position: "absolute", left: 96, top, right: 150 }}>
      {compteur && <div style={{ fontFamily: pol.texte, fontSize: 26, fontWeight: 500, letterSpacing: 3, color: "rgba(255,255,255,0.85)", textShadow: ombre, marginBottom: 14, opacity: apparu }}>{compteur}</div>}
      <div style={{ lineHeight: 1.12 }}>
        {b.mots.map((m, i) => {
          const dt = s - m.debut + 0.03;
          if (dt < 0) return null;
          const p = interpolate(dt, [0, 0.16], [0, 1], { ...clamp, easing: OUT });
          const [mot, pt] = ponct(m.brut);
          return (
            <span key={i} style={{ fontFamily: pol.accent, fontSize: 84, fontWeight: 500, fontStyle: m.accent ? "italic" : "normal", color: pal.blanc, textShadow: m.surligne ? "none" : ombre, display: "inline-block", marginRight: 22, opacity: p, transform: `translateY(${(1 - p) * 16}px)` }}>
              {m.surligne ? <Surligne pal={pal} p={interpolate(dt, [0.02, 0.2], [0, 1], { ...clamp, easing: OUT })} radius={8}>{mot}</Surligne> : mot}
              {pt && <span style={{ color: pal.accent, textShadow: "none", fontWeight: 800 }}>{pt}</span>}
            </span>
          );
        })}
      </div>
    </div>
  );
};

// ───────────── 3. Pastilles « pop sticker » ─────────────
const Etoile: React.FC<{ c: string; t: number; trait: string }> = ({ c, t, trait }) => (
  <svg width={t} height={t} viewBox="0 0 24 24"><path d="M12 1.5l2.6 6.7 7.1.4-5.5 4.6 1.8 6.9L12 16.3 6 20.1l1.8-6.9L2.3 8.6l7.1-.4z" fill={c} stroke={trait} strokeWidth={1.6} strokeLinejoin="round" /></svg>
);
const Fleur: React.FC<{ c: string; t: number; trait: string; coeur: string }> = ({ c, t, trait, coeur }) => (
  <svg width={t} height={t} viewBox="0 0 24 24">
    {[0, 72, 144, 216, 288].map((r) => <ellipse key={r} cx="12" cy="6.2" rx="3.6" ry="5" fill={c} stroke={trait} strokeWidth={1.4} transform={`rotate(${r} 12 12)`} />)}
    <circle cx="12" cy="12" r="3" fill={coeur} stroke={trait} strokeWidth={1.4} />
  </svg>
);
const Rond: React.FC<{ c: string; t: number; trait: string }> = ({ c, t, trait }) => (
  <svg width={t} height={t} viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill={c} stroke={trait} strokeWidth={2} /></svg>
);

export const StylePastilles: React.FC<Props> = ({ s, blocs, pal, st, top }) => {
  const b = blocActif(s, blocs);
  if (!b) return null;
  const pol = polices(st);
  const encre = pal.texte;
  const couleurs: Array<[string, string]> = [[pal.pale, encre], [pal.blanc, encre], [pal.doux, pal.fonce], [pal.pale, pal.fonce]];
  const nbLignes = Math.max(...b.mots.map((m) => m.ligne)) + 1;
  let n = 0;
  const debut = b.mots[0].debut;
  const deco = [
    { x: -30, y: -70, at: 0.05, el: <Etoile c={pal.accent} t={58} trait={encre} /> },
    { x: 560, y: -96, at: 0.15, el: <Rond c={pal.pale} t={44} trait={encre} /> },
    { x: 640, y: 120, at: 0.35, el: <Fleur c={pal.blanc} t={66} trait={encre} coeur={pal.accent} /> },
    { x: -46, y: 190, at: 0.5, el: <Etoile c={pal.pale} t={40} trait={encre} /> },
  ];
  return (
    <div style={{ position: "absolute", left: 80, top, width: 850 }}>
      {deco.map((d, i) => {
        const dt = s - debut - d.at;
        if (dt < 0) return null;
        const p = interpolate(dt, [0, 0.22], [0, 1], { ...clamp, easing: Easing.out(Easing.back(3)) });
        const flotte = Math.sin((s + i) * 5) * 6;
        return <div key={i} style={{ position: "absolute", left: d.x, top: d.y + flotte, transform: `scale(${p}) rotate(${(1 - p) * -90 + Math.sin(s * 3 + i) * 8}deg)` }}>{d.el}</div>;
      })}
      {Array.from({ length: nbLignes }, (_, li) => (
        <div key={li} style={{ display: "flex", flexWrap: "wrap", gap: 14, marginBottom: 16 }}>
          {b.mots.filter((m) => m.ligne === li).map((m, i) => {
            const k = n++;
            const dt = s - m.debut + 0.04;
            if (dt < 0) return null;
            const p = interpolate(dt, [0, 0.2], [0, 1], { ...clamp, easing: Easing.out(Easing.back(2.6)) });
            const [fond, texte] = m.surligne ? [pal.accent, pal.surAccent] : li > 0 ? [pal.fonce, pal.blanc] : couleurs[k % couleurs.length];
            const incl = [-3, 2, -2, 3, -1][k % 5];
            const [mot, pt] = ponct(m.brut);
            return (
              <div key={i} style={{
                fontFamily: pol.titre, fontWeight: 900, fontSize: li > 0 ? 92 : 74, letterSpacing: -1.5, lineHeight: 1, color: texte, background: fond, whiteSpace: "nowrap",
                padding: li > 0 ? "14px 26px 20px" : "12px 22px 16px", borderRadius: 22, border: `5px solid ${encre}`, boxShadow: `6px 7px 0 ${encre}`,
                transform: `scale(${p}) rotate(${incl * p}deg)`, transformOrigin: "50% 80%",
              }}>
                {mot}
                {pt && <span style={{ color: m.surligne ? pal.surAccent : pal.accent }}>{pt}</span>}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
};

// ───────────── 4. Fumée ─────────────
// Les mots arrivent du flou ; au bloc suivant, l'ancien monte, grossit et se dissout en fumée.
export const StyleFumee: React.FC<Props> = ({ s, blocs, pal, st, top }) => {
  const pol = polices(st);
  const ombre = "0 2px 14px rgba(0,0,0,0.40)";
  const DUREE_FUMEE = 0.8;
  return (
    <div style={{ position: "absolute", left: 65, right: 150, top }}>
      {blocs.map((b, bi) => {
        const dernier = bi === blocs.length - 1;
        if (s < b.debut || (!dernier && s > b.fin + DUREE_FUMEE)) return null;
        const fume = dernier ? 0 : interpolate(s, [b.fin, b.fin + DUREE_FUMEE], [0, 1], clamp);
        let lettre = 0;
        return (
          <div key={bi} style={{ position: "absolute", left: 0, right: 0, textAlign: "center" }}>
            {/* volutes de fumée qui montent pendant la sortie */}
            {fume > 0 && Array.from({ length: 7 }, (_, i) => {
              const r = hasard(bi * 10 + i);
              return <div key={`f${i}`} style={{ position: "absolute", left: `${22 + r * 56}%`, top: 10 - fume * (60 + r * 80), width: 160 + r * 120, height: 90 + r * 60, borderRadius: "50%", background: `radial-gradient(closest-side, ${alpha(pal.doux, 0.55)}, ${alpha(pal.doux, 0)})`, filter: "blur(18px)", opacity: Math.sin(Math.PI * fume) * 0.45, transform: `translateX(${fume * (30 + r * 70)}px) scale(${1 + fume})` }} />;
            })}
            {b.mots.map((m, i) => {
              const dt = s - m.debut + (bi === 0 ? 0.05 : -0.24);
              if (dt < 0) return null;
              const p = interpolate(dt, [0, 0.2], [0, 1], { ...clamp, easing: OUT });
              const fm = interpolate(fume, [0, 0.8], [0, 1], { ...clamp, easing: Easing.out(Easing.sin) });
              const [mot, pt] = ponct(m.brut);
              const lettres = (mot + pt).split("").map((c, ci) => {
                const r = hasard(lettre++ + bi * 50);
                return <span key={ci} style={{ display: "inline-block", whiteSpace: "pre", color: pt && ci >= mot.length && !m.surligne ? pal.accent : undefined, transform: `translate(${fm * (r - 0.2) * 26}px, ${-fm * r * 24}px)` }}>{c}</span>;
              });
              return (
                <span key={i} style={{ display: "inline-block", marginRight: 22, marginBottom: 6, fontFamily: pol.titre, fontWeight: 900, fontSize: 92, letterSpacing: -2, color: pal.blanc, textShadow: ombre,
                  opacity: p * Math.max(0, 1 - fm * 1.6), filter: `blur(${(1 - p) * 12 + fm * 18}px)`, transform: `translate(${fm * 40}px, ${(1 - p) * 26 - fm * 190}px) scale(${1 + fm * 0.25})` }}>
                  {m.surligne ? <Surligne pal={pal} radius={12}>{lettres}</Surligne> : lettres}
                </span>
              );
            })}
          </div>
        );
      })}
    </div>
  );
};

// ───────────── 5. Notifications en verre (façon iPhone) ─────────────
// Chaque bloc tombe d'en haut comme une nouvelle notification (rebond, dé-floutage) ; les précédentes glissent dessous.
export const StyleWidgets: React.FC<Props> = ({ s, blocs, pal, st, fps, top }) => {
  const vus = blocs.filter((x) => s >= x.debut - 0.05);
  if (!vus.length) return null;
  const pol = polices(st);
  const app0 = (st.marque?.nom ?? "Studio").toUpperCase();
  const W = 940;
  return (
    <div style={{ position: "absolute", left: 70, top, width: W }}>
      {vus.map((b, bi) => {
        const rang = vus.length - 1 - bi; // 0 = la plus récente
        if (rang > 2) return null;
        const app = spring({ frame: Math.round((s - b.debut + 0.05) * fps), fps, config: { damping: 13, stiffness: 160 } });
        const pos0 = bi < vus.length - 1 ? spring({ frame: Math.round((s - vus[bi + 1].debut + 0.05) * fps), fps, config: { damping: 16, stiffness: 170 } }) : 0;
        const r = rang === 0 ? 0 : rang - 1 + pos0;
        const y = rang === 0 ? (1 - app) * -160 : 30 * (r + 1); // les anciennes dépassent juste dessous
        const sc = rang === 0 ? 0.9 + 0.1 * app : 1 - 0.06 * (r + 1);
        const reflet = interpolate(s, [b.debut, b.debut + 0.7], [-50, 130], clamp);
        return (
          <div key={bi} style={{ position: "absolute", left: 0, top: 0, width: W, zIndex: 10 - rang, opacity: rang === 0 ? Math.min(1, app * 1.6) : 1 - 0.3 * (r + 1), filter: rang === 0 ? `blur(${(1 - Math.min(1, app)) * 10}px)` : `blur(${r * 1.5}px)`, transform: `translateY(${y}px) scale(${sc})`, transformOrigin: "50% 0" }}>
            <div style={{ position: "relative", padding: "26px 34px 34px", borderRadius: 52, background: `linear-gradient(160deg, rgba(255,255,255,0.9), ${alpha(pal.doux, 0.74)} 55%, rgba(255,255,255,0.68))`, border: "2px solid rgba(255,255,255,0.85)", boxShadow: `0 24px 60px rgba(0,0,0,0.35), inset 0 2px 0 rgba(255,255,255,0.95), inset 0 -2px 12px ${alpha(pal.pale, 0.5)}`, overflow: "hidden" }}>
              {/* reflet qui glisse sur le verre */}
              <div style={{ position: "absolute", top: -40, left: `${reflet}%`, width: 120, height: 400, transform: "rotate(25deg)", background: "linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.7), rgba(255,255,255,0))" }} />
              <div style={{ display: "flex", alignItems: "center", gap: 18, marginBottom: 12, opacity: rang === 0 ? 1 : 0 }}>
                <div style={{ width: 62, height: 62, borderRadius: 16, background: `linear-gradient(140deg, ${pal.accent}, ${pal.fonce})`, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: `0 4px 12px ${alpha(pal.fonce, 0.4)}` }}>
                  <svg width="36" height="36" viewBox="0 0 24 24"><path d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z" fill="#fff" /></svg>
                </div>
                <div style={{ fontFamily: pol.texte, fontWeight: 700, fontSize: 34, color: alpha(pal.texte, 0.75), letterSpacing: 0.5, flex: 1 }}>{app0}</div>
                <div style={{ fontFamily: pol.texte, fontWeight: 500, fontSize: 30, color: alpha(pal.texte, 0.5) }}>maintenant</div>
              </div>
              <div style={{ fontFamily: pol.titre, fontWeight: 900, fontSize: 92, lineHeight: 1.02, letterSpacing: -3, color: pal.texte, opacity: rang === 0 ? 1 : 0 }}>
                {b.mots.map((m, i) => {
                  if (s < m.debut - 0.03) return null;
                  const p = interpolate(s, [m.debut - 0.03, m.debut + 0.1], [0, 1], { ...clamp, easing: OUT });
                  const [mot, pt] = ponct(m.brut);
                  return (
                    <span key={i} style={{ display: "inline-block", marginRight: 20, opacity: p, transform: `translateY(${(1 - p) * 18}px)`, fontFamily: m.accent ? pol.accent : undefined, fontStyle: m.accent ? "italic" : undefined, fontWeight: m.accent ? 800 : undefined }}>
                      {m.surligne ? <Surligne pal={pal} radius={14} p={interpolate(s, [m.debut + 0.05, m.debut + 0.25], [0, 1], { ...clamp, easing: OUT })}>{mot}</Surligne> : mot}
                      {pt && <span style={{ color: pal.accent }}>{pt}</span>}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

// ───────────── 6. Mot géant ─────────────
// Petits mots qui tombent (police de titre en majuscules / police d'accent italique en alternance), puis le mot-clé
// énorme en majuscules avec un rebond. Mot surligné (motsSurlignes ou trait) : surligné dans l'accent.
export const StyleGeant: React.FC<Props> = ({ s, blocs, pal, st, top }) => {
  const b = blocActif(s, blocs);
  if (!b) return null;
  const pol = polices(st);
  const ombre = "0 4px 24px rgba(0,0,0,0.45)";
  const petits = b.mots.filter((m) => !m.accent);
  const gros = b.mots.filter((m) => m.accent);
  return (
    <div style={{ position: "absolute", left: 65, right: 150, top, textAlign: "center" }}>
      <div style={{ color: pal.blanc, textShadow: ombre, minHeight: 130, lineHeight: 1.05, padding: "0 40px" }}>
        {petits.map((m, i) => {
          const dt = s - m.debut + 0.04;
          if (dt < 0) return null;
          const p = interpolate(dt, [0, 0.16], [0, 1], { ...clamp, easing: Easing.out(Easing.back(2)) });
          const serif = i % 2 === 1;
          const [mot, pt] = ponct(m.brut);
          const corps = m.surligne ? <Surligne pal={pal} radius={12}>{mot}</Surligne> : mot;
          return (
            <span key={i} style={{ display: "inline-block", marginRight: 18, fontFamily: serif ? pol.accent : pol.titre, fontStyle: serif ? "italic" : "normal", fontWeight: serif ? 700 : 900, fontSize: serif ? 110 : 100, letterSpacing: serif ? -2 : -4, textTransform: serif ? "none" : "uppercase", color: serif ? pal.pale : pal.blanc, textShadow: m.surligne ? "none" : undefined, opacity: Math.min(1, p * 2), transform: `translateY(${(1 - p) * 40}px) scale(${0.7 + 0.3 * p})` }}>
              {corps}{pt && <span style={{ color: pal.accent }}>{pt}</span>}
            </span>
          );
        })}
      </div>
      {gros.map((m, i) => {
        const dt = s - m.debut + 0.04;
        if (dt < 0) return null;
        const p = interpolate(dt, [0, 0.22], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.8)) });
        const [mot, pt] = ponct(m.brut);
        // le mot tient dans la zone visible Instagram (865 px de large)
        const taille = Math.min(236, 1440 / Math.max(1, (mot + pt).length));
        return (
          <div key={i} style={{ fontFamily: pol.titre, fontWeight: 900, fontSize: taille, lineHeight: 1, letterSpacing: -taille * 0.042, whiteSpace: "nowrap", color: pal.blanc, textShadow: m.surligne ? "none" : ombre, transform: `scale(${0.4 + 0.6 * p})`, opacity: Math.min(1, p * 2), marginTop: 6 }}>
            {m.surligne ? <Surligne pal={pal} radius={22} p={interpolate(dt, [0.08, 0.3], [0, 1], { ...clamp, easing: OUT })} pad="0 0.08em 0.04em">{mot.toUpperCase()}</Surligne> : mot.toUpperCase()}
            {pt && <span style={{ color: pal.accent }}>{pt}</span>}
          </div>
        );
      })}
    </div>
  );
};

// ───────────── 7. Avion en papier ─────────────
// Un avion en papier traverse l'écran ; les mots apparaissent dans son sillage, puis il s'envole en haut à droite.
const AvionPapier: React.FC<{ t: number; pal: Palette }> = ({ t, pal }) => (
  <svg width={t} height={t} viewBox="0 0 48 48">
    <path d="M4 22L44 6 34 42 24 30z" fill={pal.blanc} stroke={pal.texte} strokeWidth="2" strokeLinejoin="round" />
    <path d="M24 30L44 6 18 27z" fill={pal.pale} stroke={pal.texte} strokeWidth="2" strokeLinejoin="round" />
    <path d="M18 27l2 13 4-10z" fill={pal.accent} stroke={pal.texte} strokeWidth="2" strokeLinejoin="round" />
  </svg>
);
export const StyleAvion: React.FC<Props> = ({ s, blocs, pal, st, top }) => {
  const pol = polices(st);
  const ombre = "0 3px 18px rgba(0,0,0,0.45)";
  return (
    <>
      {blocs.map((b, bi) => {
        const dernier = bi === blocs.length - 1;
        if (s < b.debut - 0.25 || (!dernier && s > b.fin + 0.35)) return null;
        const d0 = b.mots[0].debut, d1 = b.mots[b.mots.length - 1].fin;
        // arrive de la gauche un peu avant le 1er mot, suit les mots, puis s'envole en haut à droite
        const x = interpolate(s, [d0 - 0.25, d1 + 0.05, d1 + 0.5], [-120, 880, 1200], { ...clamp, easing: Easing.inOut(Easing.quad) });
        const y = interpolate(s, [d0 - 0.25, d1 + 0.05, d1 + 0.5], [40, -10, -260], { ...clamp, easing: Easing.in(Easing.quad) });
        const sortie = dernier ? 1 : interpolate(s, [b.fin, b.fin + 0.3], [1, 0], clamp);
        return (
          <div key={bi} style={{ position: "absolute", left: 0, right: 0, top }}>
            {/* traînée en pointillés */}
            <svg style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }} width={1080} height={200}>
              <path d={`M ${Math.max(60, x - 360)} 70 Q ${x - 160} ${70 + 30} ${x} ${y + 60}`} stroke="rgba(255,255,255,0.75)" strokeWidth="4" strokeDasharray="10 12" fill="none" strokeLinecap="round" opacity={interpolate(s, [d1 + 0.2, d1 + 0.5], [1, 0], clamp)} />
            </svg>
            <div style={{ position: "absolute", left: 65, right: 150, top: 0, textAlign: "center", opacity: sortie }}>
              {b.mots.map((m, i) => {
                const dt = s - m.debut + 0.04;
                if (dt < 0) return null;
                const p = interpolate(dt, [0, 0.16], [0, 1], { ...clamp, easing: OUT });
                const [mot, pt] = ponct(m.brut);
                return (
                  <span key={i} style={{ display: "inline-block", marginRight: 20, fontFamily: pol.titre, fontWeight: 900, fontSize: 86, letterSpacing: -2, color: m.surligne || m.accent ? pal.pale : pal.blanc, textShadow: ombre, opacity: p, transform: `translateX(${(1 - p) * -30}px)`, filter: `blur(${(1 - p) * 6}px)` }}>
                    {mot}{pt && <span style={{ color: pal.accent }}>{pt}</span>}
                  </span>
                );
              })}
            </div>
            <div style={{ position: "absolute", left: x - 40, top: y + 10, transform: `rotate(${interpolate(s, [d1 + 0.05, d1 + 0.5], [8, -28], clamp)}deg)` }}><AvionPapier t={96} pal={pal} /></div>
          </div>
        );
      })}
    </>
  );
};

// ───────────── 8. Néon ─────────────
// Chaque mot s'allume en grésillant quand il est dit (cœur du tube presque blanc, lueur dans l'accent) ;
// la pièce prend une lumière de la couleur d'accent qui vacille avec le néon.
const vacille = (dt: number, graine: number) => {
  if (dt < 0) return 0;
  const seq = [0.0, 0.7, 0.1, 0.9, 0.2, 1, 0.55, 1];
  const k = Math.floor(dt / 0.035);
  if (k < seq.length) return seq[(k + graine) % 2 === 0 ? k : Math.max(0, k - 1)];
  return 0.94 + 0.06 * Math.sin(dt * 47 + graine * 3); // léger bourdonnement du tube
};
export const StyleNeon: React.FC<Props> = ({ s, blocs, pal, st, top }) => {
  const b = blocActif(s, blocs);
  if (!b || s < b.debut - 0.1) return null;
  const pol = polices(st);
  const mots = b.mots;
  const allume = mots.reduce((n, m) => n + (s >= m.debut - 0.04 ? vacille(s - m.debut + 0.04, 0) : 0), 0) / Math.max(1, mots.length);
  const nb = Math.max(...mots.map((m) => m.ligne)) + 1;
  const lignes = Array.from({ length: nb }, (_, li) => mots.filter((m) => m.ligne === li)).filter((l) => l.length);
  const coeur = melange(pal.accent, "#FFFFFF", 0.93);
  const lueurGros = pal.accent;
  const lueurPetit = melange(pal.accent, "#FFFFFF", 0.35);
  const tube = (c: string) => `0 0 4px #fff, 0 0 10px ${c}, 0 0 22px ${c}, 0 0 46px ${c}, 0 0 90px ${c}`;
  return (
    <>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 85% 40% at 50% ${((top + 200) / 1920) * 100}%, ${alpha(melange(pal.accent, "#FFFFFF", 0.2), 0.55)}, ${alpha(pal.accent, 0.18)} 55%, rgba(0,0,0,0) 80%)`, mixBlendMode: "screen", opacity: 0.85 * allume }} />
      <div style={{ position: "absolute", left: 65, right: 150, top, textAlign: "center" }}>
        {lignes.map((ms, li) => (
          <div key={li} style={{ lineHeight: 1.0 }}>
            {ms.map((m, i) => {
              const o = vacille(s - m.debut + 0.04, i + li);
              const gros = m.accent || m.surligne;
              const taille = gros ? Math.min(230, 1700 / Math.max(1, m.brut.length)) : 92;
              return (
                <span key={i} style={{ display: "inline-block", whiteSpace: "nowrap", marginRight: gros ? 0 : 30, padding: "0 6px", fontFamily: gros ? pol.accent : pol.titre, fontStyle: gros ? "italic" : "normal", fontWeight: 800, fontSize: taille, letterSpacing: gros ? -3 : 10, textTransform: gros ? "none" : "uppercase", color: coeur, textShadow: tube(gros ? lueurGros : lueurPetit), opacity: o }}>
                  {m.brut}
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </>
  );
};

// ---------- réglages par style ----------
// n : mots par bloc ; top : haut du texte par défaut ; centre : centre vertical approximatif (pour e.y).
// lignes : découpe en lignes (lettres max, coupure avant / après un mot fort).
type Reglage = { C: React.FC<Props>; n: number; top: number; centre: number; lignes?: [number, boolean, boolean]; coupeApresCle?: boolean };
const REGLAGES: Record<StyleSousTitres, Reglage> = {
  machine: { C: StyleMachine, n: 4, top: 1060, centre: 1230, lignes: [10, false, false] },
  editorial: { C: StyleEditorial, n: 4, top: 1080, centre: 1200 },
  pastilles: { C: StylePastilles, n: 4, top: 1040, centre: 1140, lignes: [13, true, false] },
  fumee: { C: StyleFumee, n: 3, top: 1130, centre: 1180 },
  notifications: { C: StyleWidgets, n: 3, top: 300, centre: 450 },
  geant: { C: StyleGeant, n: 5, top: 960, centre: 1160, coupeApresCle: true },
  avion: { C: StyleAvion, n: 3, top: 1060, centre: 1110 },
  neon: { C: StyleNeon, n: 4, top: 1020, centre: 1190, lignes: [12, true, true] },
};

// Rendu dans une <Sequence from={e.start}> : temps de la vidéo = e.start + frame / fps.
export const SousTitresBiblio: React.FC<{ e: EffetSousTitres; style: Style; mots: Mot[] }> = ({ e, style, mots }) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const r = REGLAGES[e.style] ?? REGLAGES.editorial;
  const blocs = React.useMemo(() => {
    const bs = preparer(mots, e, style, r.n, r.coupeApresCle);
    return r.lignes ? enLignes(bs, ...r.lignes) : bs;
  }, [mots, e, style, r]);
  if (!blocs.length) return null;
  const s = e.start + frame / fps;
  const top = e.y == null ? r.top : r.top + (e.y * height - r.centre);
  const C = r.C;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <C s={s} blocs={blocs} st={style} pal={palette(style)} fps={fps} top={top} compteur={e.compteur} />
    </AbsoluteFill>
  );
};
