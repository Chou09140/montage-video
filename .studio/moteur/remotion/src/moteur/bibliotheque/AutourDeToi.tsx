import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import type { Style } from "../types";
import { clamp } from "../outils";
import { SYSTEME, alpha, palette, polices, prog, ressort, verre, type Palette } from "./commun";

// « Autour de toi » : des éléments posés AUTOUR de la cliente, par-dessus sa vidéo (dessinée dessous par le moteur).
// Widgets iPhone, note qui se coche, gros titre autocollant, zoom caméra + chiffres en verre, graphiques en verre.
// Zones sûres Instagram : tout entre y 300 et 1500, rien d'important à droite de x 930 entre y 800 et 1600,
// et le centre (visage, ~x 300-780, y 500-1000) reste libre : « jamais d'animation sur la tête ».

export type EffetWidgets = { type: "widgets"; start: number; end: number; jour?: string; date?: string; vues?: string; abonnes?: string; carte?: string; sousCarte?: string; demande?: string };
export type EffetNote = { type: "note"; start: number; end: number; titre?: string; y?: number /* haut de la note (0 à 1), 300 px par défaut */; taille?: number /* échelle, 0,72 au plus par défaut */; items: { texte: string; at?: number /* secondes absolues où l'élément se coche ; sinon réparti sur l'effet */ }[] };
export type EffetAutocollant = { type: "autocollant"; start: number; end: number; texte: string; sousTexte?: string; y?: number };
export type EffetZoomChiffres = { type: "zoom-chiffres"; start: number; end: number; cartes: { label: string; de: number; a: number; suffixe?: string }[] /* 1 ou 2 */ };
export type EffetGraphiques = {
  type: "graphiques"; start: number; end: number;
  courbe?: { label: string; de: number; a: number; suffixe?: string };
  anneau?: { label: string; valeur: number };
  nombre?: { label: string; de: number; a: number; suffixe?: string };
  barres?: number[];
};
export type EffetAutour = EffetWidgets | EffetNote | EffetAutocollant | EffetZoomChiffres | EffetGraphiques;

const W = 1080;
const EASE_IO = Easing.bezier(0.65, 0, 0.35, 1);
const EASE_OUT = Easing.bezier(0.16, 1, 0.3, 1);
const OMBRE = "0 24px 50px rgba(0,0,0,0.28)";

// ---------- nombres ----------
// 114K au-delà de 10 000, sinon 8 084 (espace fine des milliers).
const milliers = (n: number) => String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
export const formatNombre = (n: number, suffixe = "") =>
  (n < 0 ? "-" : "") + (Math.abs(n) >= 10000 ? `${Math.round(Math.abs(n) / 1000)}K` : milliers(n)) + suffixe;
// Un texte comme « 12,4K » ou « +320 » qui compte depuis 0 (p de 0 à 1) ; sinon affiché tel quel.
const compteTexte = (texte: string, p: number) => {
  const m = texte.match(/^([^\d]*)(\d[\d\s .,]*\d|\d)(.*)$/);
  if (!m) return texte;
  const brut = m[2].replace(/[\s ]/g, "");
  const dec = brut.match(/[.,](\d{1,2})$/);
  const sep = dec ? brut[brut.length - dec[1].length - 1] : "";
  const v = parseFloat(dec ? brut.slice(0, -dec[1].length - 1).replace(/[.,]/g, "") + "." + dec[1] : brut.replace(/[.,]/g, ""));
  if (!isFinite(v)) return texte;
  const x = v * p;
  const corps = dec ? x.toFixed(dec[1].length).replace(".", sep) : milliers(x);
  return m[1] + corps + m[3];
};

// fondu de sortie sur les 0,25 dernières secondes
const finDouce = (t: number, d: number) => 1 - prog(t, d - 0.25, d);

// ---------- petites icônes ----------
const Asterisque: React.FC<{ taille: number; couleur: string }> = ({ taille, couleur }) => (
  <svg width={taille} height={taille} viewBox="0 0 100 100">
    {Array.from({ length: 12 }, (_, i) => (
      <rect key={i} x="46" y={i % 2 ? 12 : 4} width="8" height={i % 2 ? 38 : 46} rx="4" fill={couleur} transform={`rotate(${i * 30} 50 50)`} />
    ))}
  </svg>
);
const Coeur: React.FC<{ taille: number; couleur: string }> = ({ taille, couleur }) => (
  <svg width={taille} height={taille} viewBox="0 0 24 24">
    <path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.2 5.3 3.1 1.7-1.9 3.2-3.1 5.3-3.1 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z" fill={couleur} />
  </svg>
);
const Etoile: React.FC<{ taille: number; couleur: string; bord: string }> = ({ taille, couleur, bord }) => (
  <svg width={taille} height={taille} viewBox="0 0 24 24"><path d="M12 1.5l2.6 7.9 7.9 2.6-7.9 2.6-2.6 7.9-2.6-7.9L1.5 12l7.9-2.6z" fill={couleur} stroke={bord} strokeWidth="1.2" /></svg>
);
const Fleche: React.FC<{ taille: number; fond: string; bord: string }> = ({ taille, fond, bord }) => (
  <svg width={taille} height={taille} viewBox="0 0 24 24"><path d="M4 2l15 11-6.5 1.2 3.6 7.1-2.8 1.4-3.6-7.1L4 20z" fill={fond} stroke={bord} strokeWidth="1.4" strokeLinejoin="round" /></svg>
);

// ======================================================================================================
// 1. widgets : 4 widgets iPhone autour de la tête (2 à gauche, 2 à droite) + barre de saisie en verre
// ======================================================================================================
const Widgets: React.FC<{ e: EffetWidgets; style: Style; pal: Palette; t: number; d: number }> = ({ e, style, pal, t, d }) => {
  const { fps } = useVideoConfig();
  const frame = useCurrentFrame();
  const pol = polices(style);
  const T = t - 0.25; // calage sur l'original (les cartes partaient juste avant le plein écran)
  const TAILLE = 245;
  const carte = (dl: number, x: number, y: number, fond: string, enfants: React.ReactNode) => {
    const p = ressort(frame, fps, dl + 0.25, { damping: 12, stiffness: 190, mass: 0.7 });
    return (
      <div style={{ position: "absolute", left: x, top: y, width: TAILLE, height: TAILLE, borderRadius: 56, background: fond, boxShadow: OMBRE, transform: `scale(${0.4 + 0.6 * p})`, opacity: Math.min(1, p * 2), padding: 27, boxSizing: "border-box", overflow: "hidden" }}>{enfants}</div>
    );
  };
  const courbe = interpolate(T, [0.15, 0.9], [0, 1], clamp);
  const compte = interpolate(T, [-0.05, 0.9], [0, 1], { ...clamp, easing: EASE_OUT });
  const barre = ressort(frame, fps, 0.55);
  const pastilles = ressort(frame, fps, 0.65);
  const blancDoux = alpha(pal.blanc, 0.8);
  return (
    <AbsoluteFill style={{ opacity: finDouce(t, d) }}>
      {carte(-0.15, 65, 300, pal.blanc, <>
        <div style={{ fontFamily: SYSTEME, fontWeight: 700, fontSize: 29, color: pal.accent, letterSpacing: 1 }}>{e.jour ?? "LUNDI"}</div>
        <div style={{ fontFamily: SYSTEME, fontWeight: 300, fontSize: 108, color: pal.texte, lineHeight: 1.05, marginTop: -4 }}>{e.date ?? "1"}</div>
        <div style={{ fontFamily: SYSTEME, fontWeight: 600, fontSize: 27, color: pal.discret, marginTop: 6 }}>Jour de post</div>
      </>)}
      {carte(-0.05, 65, 550, pal.fonce, <>
        <Asterisque taille={58} couleur={pal.blanc} />
        <div style={{ fontFamily: SYSTEME, fontWeight: 700, fontSize: 33, color: pal.blanc, marginTop: 20, lineHeight: 1.1 }}>{e.carte ?? "Montage en cours"}</div>
        {e.sousCarte && <div style={{ fontFamily: SYSTEME, fontWeight: 500, fontSize: 25, color: blancDoux }}>{e.sousCarte}</div>}
        <div style={{ height: 11, borderRadius: 6, background: alpha(pal.blanc, 0.25), marginTop: 16 }}>
          <div style={{ width: `${30 + 60 * interpolate(T, [-0.1, 1.1], [0, 1], clamp)}%`, height: "100%", borderRadius: 6, background: pal.pale }} />
        </div>
      </>)}
      {carte(0.0, 770, 300, pal.texte, <>
        <div style={{ fontFamily: SYSTEME, fontWeight: 600, fontSize: 25, color: alpha(pal.blanc, 0.65) }}>Vues des Reels</div>
        <div style={{ fontFamily: pol.titre, fontWeight: 900, fontSize: 70, color: pal.blanc, marginTop: 4, letterSpacing: -2, whiteSpace: "nowrap" }}>{compteTexte(e.vues ?? "12,4K", compte)}</div>
        <svg width="190" height="74" viewBox="0 0 230 90" style={{ marginTop: 6 }}>
          <path d="M4 80 C40 74 55 60 80 62 S120 40 140 44 S185 18 226 8" fill="none" stroke={pal.pale} strokeWidth="7" strokeLinecap="round" strokeDasharray="300" strokeDashoffset={300 * (1 - courbe)} />
        </svg>
      </>)}
      {carte(0.1, 770, 550, pal.blanc, <>
        <div style={{ fontFamily: SYSTEME, fontWeight: 600, fontSize: 25, color: pal.discret }}>Abonnés</div>
        <div style={{ fontFamily: pol.titre, fontWeight: 900, fontSize: 66, color: pal.texte, marginTop: 6, letterSpacing: -2, whiteSpace: "nowrap" }}>{compteTexte(e.abonnes ?? "+320", compte)}</div>
        <div style={{ display: "flex", gap: 11, marginTop: 26 }}>{[pal.accent, pal.pale, pal.fonce].map((c, i) => <div key={i} style={{ width: 42, height: 42, borderRadius: 11, background: c }} />)}</div>
      </>)}
      {/* barre de saisie en verre + pastilles : seulement si une demande est écrite */}
      {e.demande && (
        <>
          <div style={{ position: "absolute", left: 65, right: 160, top: 1180, height: 118, borderRadius: 59, background: alpha("#FFFFFF", 0.9), boxShadow: `0 20px 50px rgba(0,0,0,0.25), inset 0 1px 0 #FFFFFF`, display: "flex", alignItems: "center", padding: "0 20px 0 36px", gap: 22, transform: `translateY(${(1 - barre) * 60}px)`, opacity: barre }}>
            <Asterisque taille={50} couleur={pal.accent} />
            <div style={{ flex: 1, fontFamily: SYSTEME, fontSize: 40, fontWeight: 500, color: pal.accent, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{e.demande}</div>
            <div style={{ width: 84, height: 84, borderRadius: 42, background: pal.accent, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <svg width="44" height="44" viewBox="0 0 24 24"><path d="M12 19V5M5 12l7-7 7 7" stroke={pal.surAccent} strokeWidth="2.6" fill="none" strokeLinecap="round" /></svg>
            </div>
          </div>
          <div style={{ position: "absolute", left: 65, top: 1322, display: "flex", gap: 16, opacity: pastilles, transform: `translateY(${(1 - pastilles) * 40}px)` }}>
            <div style={{ padding: "16px 34px", borderRadius: 40, background: pal.blanc, fontFamily: SYSTEME, fontWeight: 700, fontSize: 34, color: pal.texte, boxShadow: "0 10px 24px rgba(0,0,0,0.2)" }}>4K</div>
            <div style={{ padding: "16px 34px", borderRadius: 40, background: pal.fonce, fontFamily: SYSTEME, fontWeight: 700, fontSize: 34, color: pal.blanc, boxShadow: "0 10px 24px rgba(0,0,0,0.2)" }}>Sous-titres activés</div>
          </div>
        </>
      )}
    </AbsoluteFill>
  );
};

// ======================================================================================================
// 2. note : une note iPhone au-dessus de la tête, la dernière ligne s'écrit, puis tout se coche
// ======================================================================================================
const Note: React.FC<{ e: EffetNote; pal: Palette; t: number; d: number }> = ({ e, pal, t, d }) => {
  const { fps } = useVideoConfig();
  const frame = useCurrentFrame();
  const items = e.items.length ? e.items : [{ texte: "accroche en 3 s" }, { texte: "une seule prise" }, { texte: "publier à 19 h" }];
  const n = items.length;
  const p = ressort(frame, fps, 0, { damping: 15, stiffness: 160, mass: 0.8 });
  // moments où chaque ligne se coche (temps locaux) : donnés, sinon répartis entre 0,5 s et la fin
  const pas = Math.min(0.6, Math.max(0.16, (d - 1.1) / Math.max(1, n)));
  const coches = items.map((it, i) => (it.at !== undefined ? it.at - e.start : 0.5 + i * pas + (i === n - 1 ? 0.35 : 0)));
  const dernier = items[n - 1].texte;
  const debutTape = 0.45, finTape = Math.min(coches[n - 1] - 0.05, debutTape + Math.max(0.4, dernier.length * 0.035));
  const nTape = Math.round(interpolate(t, [debutTape, Math.max(debutTape + 0.01, finTape)], [0, dernier.length], clamp));
  // hauteur de la note : on réduit l'échelle si la liste est longue, pour ne pas descendre sur le visage
  const hauteur = 26 + 40 + 10 + 67 + 30 + 14 + n * 62 + 30;
  const echelle = e.taille ?? Math.min(0.72, 330 / hauteur);
  const gris = alpha(pal.discret, 0.45);
  return (
    <AbsoluteFill style={{ opacity: finDouce(t, d) }}>
      <div style={{ position: "absolute", left: 70, width: 940, top: e.y !== undefined ? Math.round(e.y * 1920) : 300, borderRadius: 48, background: pal.blanc, boxShadow: "0 30px 70px rgba(0,0,0,0.32)", padding: "26px 44px 30px", boxSizing: "border-box", transform: `translateY(${(1 - p) * -120}px) scale(${echelle * (0.87 + 0.13 * p)})`, opacity: Math.min(1, p * 2), transformOrigin: "50% 0" }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontFamily: SYSTEME, fontSize: 32, color: pal.accent, fontWeight: 500 }}><span>‹ Notes</span><span style={{ fontWeight: 700 }}>OK</span></div>
        <div style={{ fontFamily: SYSTEME, fontWeight: 800, fontSize: 56, color: pal.texte, marginTop: 10 }}>{e.titre ?? "Ma vidéo de demain"}</div>
        <div style={{ fontFamily: SYSTEME, fontSize: 26, color: pal.discret, marginTop: 2 }}>Aujourd'hui à 7:12</div>
        <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 10 }}>
          {items.map((it, i) => {
            const c = coches[i];
            const coche = ressort(frame, fps, c, { damping: 11, stiffness: 260, mass: 0.6 });
            const raye = interpolate(t, [c + 0.05, c + 0.2], [0, 1], clamp);
            const tape = i === n - 1 && t < finTape + 0.05;
            const txt = i === n - 1 ? it.texte.slice(0, nTape) : it.texte;
            const on = coche > 0.05;
            return (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 20, height: 52 }}>
                <div style={{ width: 44, height: 44, borderRadius: 22, border: `3px solid ${on ? pal.accent : gris}`, background: on ? pal.accent : "transparent", display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${0.7 + 0.3 * (on ? coche : 1)})`, boxSizing: "border-box", flexShrink: 0 }}>
                  {on && <svg width="26" height="26" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" stroke={pal.surAccent} strokeWidth="3.2" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                </div>
                <div style={{ position: "relative", fontFamily: SYSTEME, fontSize: 38, color: raye > 0.5 ? pal.discret : pal.texte, whiteSpace: "nowrap" }}>
                  {txt}
                  {tape && t > 0.3 && <span style={{ color: pal.accent, opacity: Math.floor(t * 4) % 2 ? 1 : 0 }}>|</span>}
                  <div style={{ position: "absolute", left: 0, top: "52%", height: 3, width: `${raye * 100}%`, background: pal.discret }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ======================================================================================================
// 3. autocollant : un gros titre façon sticker (contour blanc épais, ombre d'accent) + cœurs, étoiles, curseur
// ======================================================================================================
const Autocollant: React.FC<{ e: EffetAutocollant; style: Style; pal: Palette; t: number; d: number }> = ({ e, style, pal, t, d }) => {
  const { fps } = useVideoConfig();
  const frame = useCurrentFrame();
  const pol = polices(style);
  const y0 = Math.max(300, Math.min(1300, e.y ?? 300));
  const dy = y0 - 250; // l'original était posé à y 250
  const taille = Math.min(112, 900 / (0.64 * Math.max(1, e.texte.length)));
  const T0 = 0.1; // calage : le titre part à 0,05 s
  const titre = ressort(frame, fps, T0 - 0.05, { damping: 9, stiffness: 220, mass: 0.6 });
  const deco = (el: React.ReactNode, dl: number, x: number, y: number, rot = 0) => {
    const p = ressort(frame, fps, T0 + dl, { damping: 8, stiffness: 240, mass: 0.5 });
    return <div style={{ position: "absolute", left: x, top: y + dy + Math.sin(t * 5 + x) * 6, transform: `scale(${p}) rotate(${rot}deg)` }}>{el}</div>;
  };
  const sous = ressort(frame, fps, T0 + 0.3);
  return (
    <AbsoluteFill style={{ opacity: finDouce(t, d) }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: y0, textAlign: "center", transform: `scale(${0.3 + 0.7 * titre}) rotate(-3deg)`, opacity: Math.min(1, titre * 2) }}>
        <span style={{ fontFamily: pol.titre, fontWeight: 900, fontSize: taille, color: pal.pale, WebkitTextStroke: `16px ${pal.blanc}`, paintOrder: "stroke fill", letterSpacing: -2, whiteSpace: "nowrap", textShadow: `0 10px 0 ${pal.accent}, 0 20px 30px rgba(0,0,0,0.3)` }}>{e.texte}</span>
      </div>
      {deco(<Coeur taille={70} couleur={pal.accent} />, 0.15, 70, 250, -18)}
      {deco(<Coeur taille={60} couleur={pal.pale} />, 0.25, 940, 330, 14)}
      {deco(<Etoile taille={54} couleur={pal.pale} bord={pal.blanc} />, 0.2, 80, 360)}
      {deco(<Etoile taille={46} couleur={pal.accent} bord={pal.blanc} />, 0.3, 950, 250)}
      {deco(<Fleche taille={70} fond={pal.blanc} bord={pal.texte} />, 0.35, 830, 360, -8)}
      {e.sousTexte && (
        <div style={{ position: "absolute", left: 40, right: 40, top: y0 + 135, textAlign: "center", fontFamily: pol.accent, fontStyle: "italic", fontSize: 40, color: pal.blanc, textShadow: "0 3px 14px rgba(0,0,0,0.5)", opacity: sous }}>{e.sousTexte}</div>
      )}
    </AbsoluteFill>
  );
};

// ======================================================================================================
// Verre « liquide » des graphiques (blanc translucide, liseré clair) + étiquettes, nombres, courbe, barres
// ======================================================================================================
const verreLiquide = (): React.CSSProperties => ({
  ...verre("#FFFFFF", 0.3),
  position: "absolute",
  background: "linear-gradient(160deg, rgba(255,255,255,0.46), rgba(255,255,255,0.18))",
  border: "2px solid rgba(255,255,255,0.7)",
  boxShadow: "0 24px 60px rgba(0,0,0,0.22), inset 0 2px 0 rgba(255,255,255,0.85)",
  backdropFilter: "blur(22px) saturate(1.3)",
  WebkitBackdropFilter: "blur(22px) saturate(1.3)",
  borderRadius: 40,
  overflow: "hidden",
});
const Etiquette: React.FC<{ texte: string; police: string; style?: React.CSSProperties }> = ({ texte, police, style }) => (
  <div style={{ position: "absolute", fontFamily: police, fontWeight: 600, textTransform: "uppercase", fontSize: 22, letterSpacing: 3, color: "rgba(255,255,255,0.95)", textShadow: "0 1px 6px rgba(0,0,0,0.45)", whiteSpace: "nowrap", ...style }}>{texte}</div>
);
const Nombre: React.FC<{ v: number; suffixe?: string; taille: number; police: string; style?: React.CSSProperties }> = ({ v, suffixe, taille, police, style }) => (
  <div style={{ position: "absolute", fontFamily: police, fontWeight: 900, fontSize: taille, color: "#FFFFFF", textShadow: "0 4px 20px rgba(0,0,0,0.3)", whiteSpace: "nowrap", ...style }}>{formatNombre(v, suffixe)}</div>
);
const Courbe: React.FC<{ w: number; h: number; p: number; accent: string }> = ({ w, h, p, accent }) => {
  const id = "courbe" + React.useId().replace(/[^a-zA-Z0-9]/g, "");
  const N = 40;
  const pts = Array.from({ length: N + 1 }, (_, i) => {
    const u = i / N;
    return [u * w, h * (0.9 - 0.78 * Math.pow(u, 2.2))] as const;
  });
  const vis = pts.slice(0, Math.max(1, Math.round(p * N)) + 1);
  const dd = vis.map(([a, b], i) => `${i ? "L" : "M"}${a},${b}`).join(" ");
  const fin = vis[vis.length - 1];
  return (
    <svg width={w} height={h} style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={accent} stopOpacity="0.4" /><stop offset="1" stopColor={accent} stopOpacity="0" /></linearGradient>
      </defs>
      {[0.33, 0.66].map((g) => <line key={g} x1="0" x2={w} y1={g * h} y2={g * h} stroke="rgba(255,255,255,0.4)" strokeWidth="2" />)}
      <path d={`${dd} L${fin[0]},${h} L0,${h} Z`} fill={`url(#${id})`} />
      <path d={dd} fill="none" stroke={accent} strokeWidth="10" strokeLinejoin="round" strokeLinecap="round" style={{ filter: `drop-shadow(0 0 10px ${accent})` }} />
      <circle cx={fin[0]} cy={fin[1]} r="11" fill="#FFFFFF" stroke={accent} strokeWidth="5" />
    </svg>
  );
};
const BARRES_DEFAUT = [1, 0.62, 0.55, 0.4, 0.3, 0.22, 0.24];
const Barres: React.FC<{ w: number; h: number; p: number; valeurs: number[]; accent: string }> = ({ w, h, p, valeurs, accent }) => {
  const max = Math.max(...valeurs.map((v) => Math.abs(v)), 1e-9);
  const bw = w / valeurs.length;
  return (
    <div style={{ position: "relative", width: w, height: h }}>
      {valeurs.map((v, i) => {
        const q = interpolate(p, [i * 0.06, i * 0.06 + 0.5], [0, 1], { ...clamp, easing: EASE_OUT });
        const fort = i === 0;
        return <div key={i} style={{ position: "absolute", bottom: 0, left: i * bw + bw * 0.14, width: bw * 0.72, height: h * (Math.abs(v) / max) * q, borderRadius: 8, background: fort ? accent : alpha(accent, 0.55), boxShadow: fort ? `0 0 16px ${accent}` : "none" }} />;
      })}
    </div>
  );
};

// ======================================================================================================
// 4. zoom-chiffres : la caméra zoome vers le haut gauche (carte 1 + courbe), puis glisse à droite (carte 2 + barres)
// ======================================================================================================
const S_ZOOM = 1.38;
const OY_ZOOM = 447; // 170 / (S - 1) : point fixe vertical de l'original
// moments clés (secondes depuis le début de l'effet)
const tempsZoom = (e: EffetZoomChiffres) => {
  const d = Math.max(0.8, e.end - e.start);
  const deux = e.cartes.length > 1;
  const glisse = deux ? Math.max(1.05, Math.min(d * 0.48, d - 1.0)) : Infinity;
  return { d, deux, glisse };
};
export const cameraAutour = (e: EffetZoomChiffres, t: number): { scale: number; x: number; y: number } => {
  const { d, glisse } = tempsZoom(e);
  const u = t - 0.1;
  const entre = interpolate(u, [-0.1, 0.45], [0, 1], { ...clamp, easing: EASE_IO });
  const g = isFinite(glisse) ? interpolate(t, [glisse, glisse + 0.5], [0, 1], { ...clamp, easing: EASE_IO }) : 0;
  const scale = (1 + (S_ZOOM - 1) * entre) * interpolate(u, [0.45, d], [1, 1.03], clamp);
  return { scale, x: W * g * entre, y: OY_ZOOM };
};
const ZoomChiffres: React.FC<{ e: EffetZoomChiffres; style: Style; pal: Palette; t: number }> = ({ e, style, pal, t }) => {
  const { fps } = useVideoConfig();
  const frame = useCurrentFrame();
  const pol = polices(style);
  const { d, deux, glisse } = tempsZoom(e);
  const c1 = e.cartes[0] ?? { label: "Vues", de: 0, a: 114000 };
  const c2 = e.cartes[1];
  const fin = finDouce(t, d);
  const u = t - 0.1;
  const a1 = ressort(frame, fps, 0.35, { damping: 15, stiffness: 160, mass: 1 }) * (deux ? interpolate(t, [glisse - 0.05, glisse + 0.15], [1, 0], clamp) : 1) * fin;
  const t2 = glisse + 0.35;
  const a2 = deux ? ressort(frame, fps, t2, { damping: 15, stiffness: 160, mass: 1 }) * fin : 0;
  const p1 = interpolate(u, [0.3, 0.9], [0, 1], { ...clamp, easing: EASE_OUT });
  const p2 = interpolate(t, [t2 + 0.05, t2 + 0.55], [0, 1], { ...clamp, easing: EASE_OUT });
  return (
    <AbsoluteFill>
      {a1 > 0.01 && (
        <div style={{ ...verreLiquide(), left: 65, top: 300, width: 490, height: 310, opacity: a1, transform: `scale(${0.9 + 0.1 * a1})`, transformOrigin: "0 0" }}>
          <Etiquette texte={c1.label} police={pol.texte} style={{ left: 30, top: 30, fontSize: 19 }} />
          <Nombre v={interpolate(p1, [0, 1], [c1.de, c1.a])} suffixe={c1.suffixe} taille={76} police={pol.titre} style={{ right: 30, top: 50 }} />
          <div style={{ position: "absolute", left: 30, top: 140 }}><Courbe w={440} h={140} p={p1} accent={pal.accent} /></div>
        </div>
      )}
      {c2 && a2 > 0.01 && (
        <div style={{ ...verreLiquide(), right: 65, top: 300, width: 490, height: 310, opacity: a2, transform: `scale(${0.9 + 0.1 * a2})`, transformOrigin: "100% 0" }}>
          <Etiquette texte={c2.label} police={pol.texte} style={{ left: 30, top: 30, fontSize: 19 }} />
          <Nombre v={interpolate(p2, [0, 1], [c2.de, c2.a])} suffixe={c2.suffixe} taille={76} police={pol.titre} style={{ right: 30, top: 50 }} />
          <div style={{ position: "absolute", left: 30, top: 140 }}><Barres w={440} h={140} p={p2} valeurs={BARRES_DEFAUT} accent={pal.accent} /></div>
        </div>
      )}
    </AbsoluteFill>
  );
};

// ======================================================================================================
// 5. graphiques : courbe en haut à gauche, barres en haut à droite, anneau + nombre en bas à gauche
// Sans aucun graphique précisé : tous, avec des chiffres d'exemple. Sinon : seulement ceux donnés.
// ======================================================================================================
const Graphiques: React.FC<{ e: EffetGraphiques; style: Style; pal: Palette; t: number; d: number }> = ({ e, style, pal, t, d }) => {
  const { fps } = useVideoConfig();
  const frame = useCurrentFrame();
  const pol = polices(style);
  const rien = !e.courbe && !e.anneau && !e.nombre && !e.barres;
  const courbe = e.courbe ?? (rien ? { label: "Vues du compte", de: 0, a: 48000 } : undefined);
  const anneau = e.anneau ?? (rien ? { label: "Non-abonnés", valeur: 29 } : undefined);
  const nombre = e.nombre ?? (rien ? { label: "Comptes touchés", de: 0, a: 6720 } : undefined);
  const barres = e.barres && e.barres.length ? e.barres : rien ? BARRES_DEFAUT.slice(0, 5) : undefined;
  const p = (dl: number, dur = 1.4) => interpolate(t, [dl, dl + dur], [0, 1], { ...clamp, easing: Easing.bezier(0.33, 0, 0.3, 1) });
  const cfg = { damping: 15, stiffness: 150, mass: 1 };
  const fin = finDouce(t, d);
  const a1 = ressort(frame, fps, 0, cfg) * fin, a2 = ressort(frame, fps, 0.3, cfg) * fin, a3 = ressort(frame, fps, 0.38, cfg) * fin, a4 = ressort(frame, fps, 0.46, cfg) * fin;
  const valAnneau = anneau ? interpolate(p(0.3, 1.1), [0, 1], [0, Math.max(0, Math.min(100, anneau.valeur))]) : 0;
  return (
    <AbsoluteFill>
      {courbe && (
        <div style={{ ...verreLiquide(), left: 65, top: 300, width: 350, height: 300, opacity: a1, transform: `scale(${0.92 + 0.08 * a1})`, transformOrigin: "0 0" }}>
          <Etiquette texte={courbe.label} police={pol.texte} style={{ left: 26, top: 26, fontSize: 17, letterSpacing: 2 }} />
          <Nombre v={interpolate(p(0.1), [0, 1], [courbe.de, courbe.a])} suffixe={courbe.suffixe} taille={66} police={pol.titre} style={{ left: 24, top: 50 }} />
          <div style={{ position: "absolute", left: 26, top: 150 }}><Courbe w={298} h={120} p={p(0.1)} accent={pal.accent} /></div>
        </div>
      )}
      {anneau && (
        <div style={{ ...verreLiquide(), left: 65, top: 1080, width: 250, height: 250, opacity: a2, transform: `scale(${0.85 + 0.15 * a2})` }}>
          <svg width="250" height="250" style={{ position: "absolute", inset: 0 }}>
            <circle cx="125" cy="115" r="72" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="18" />
            <circle cx="125" cy="115" r="72" fill="none" stroke={pal.accent} strokeWidth="18" strokeLinecap="round" strokeDasharray={`${(2 * Math.PI * 72 * valAnneau) / 100} 999`} transform="rotate(-90 125 115)" style={{ filter: `drop-shadow(0 0 8px ${pal.accent})` }} />
          </svg>
          <div style={{ position: "absolute", left: 0, right: 0, top: 88, textAlign: "center", fontFamily: pol.titre, fontWeight: 900, fontSize: 52, color: "#FFFFFF" }}>{Math.round(valAnneau)} %</div>
          <Etiquette texte={anneau.label} police={pol.texte} style={{ left: 0, right: 0, bottom: 14, textAlign: "center", fontSize: 18, letterSpacing: 2 }} />
        </div>
      )}
      {nombre && (
        <div style={{ ...verreLiquide(), left: 65, top: anneau ? 1345 : 1080, width: 290, height: 125, opacity: a3, transform: `scale(${0.85 + 0.15 * a3})` }}>
          <Nombre v={interpolate(p(0.38), [0, 1], [nombre.de, nombre.a])} suffixe={nombre.suffixe} taille={60} police={pol.titre} style={{ left: 28, top: 8 }} />
          <Etiquette texte={nombre.label} police={pol.texte} style={{ left: 30, bottom: 16, fontSize: 18, letterSpacing: 2 }} />
        </div>
      )}
      {barres && (
        <div style={{ ...verreLiquide(), left: 700, top: 300, width: 315, height: 420, opacity: a4, transform: `scale(${0.85 + 0.15 * a4})`, transformOrigin: "100% 0" }}>
          <div style={{ position: "absolute", left: 24, bottom: 26 }}><Barres w={267} h={360} p={p(0.46, 0.9)} valeurs={barres} accent={pal.accent} /></div>
        </div>
      )}
    </AbsoluteFill>
  );
};

// ======================================================================================================
// Point d'entrée : rendu dans une <Sequence from={e.start}> (image 0 = début de l'effet)
// ======================================================================================================
export const AutourDeToi: React.FC<{ e: EffetAutour; style: Style }> = ({ e, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const d = Math.max(0.3, e.end - e.start);
  const pal = palette(style);
  switch (e.type) {
    case "widgets": return <Widgets e={e} style={style} pal={pal} t={t} d={d} />;
    case "note": return <Note e={e} pal={pal} t={t} d={d} />;
    case "autocollant": return <Autocollant e={e} style={style} pal={pal} t={t} d={d} />;
    case "zoom-chiffres": return <ZoomChiffres e={e} style={style} pal={pal} t={t} />;
    case "graphiques": return <Graphiques e={e} style={style} pal={pal} t={t} d={d} />;
    default: return null;
  }
};
