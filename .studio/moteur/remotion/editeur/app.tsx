// L'éditeur de montage du studio. Aperçu en direct de la vidéo (même moteur que l'export), script,
// animations, sous-titres, son, légende, versions, export. Tout est enregistré automatiquement.
// Thème sombre tiré de la DA de la cliente : les couleurs et les polices viennent de /theme.css
// (variables --fonce, --clair, --accent, --doux, --secondaire…, calculées par le serveur à partir de son style.json).
import { Player, type PlayerRef } from "@remotion/player";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { fusion, toujoursSurligne } from "../src/moteur/outils";
import { appliquerRetraits, horloge } from "../src/moteur/retraits";
import { Signature } from "../src/moteur/Signature";
import { BRUITAGES, evenementsSonores, srcBruitage } from "../src/moteur/Sons";
import { blocs } from "../src/moteur/SousTitres";
import type { Carte, Effets, Mot, Style } from "../src/moteur/types";

const FPS = 30;
// Cadre de l'application : fond foncé de la DA, textes clairs.
const D = {
  fond: "var(--fonce)",
  texte: "var(--clair)",
  discret: "color-mix(in srgb, var(--clair) 45%, transparent)",
  ligne: "color-mix(in srgb, var(--clair) 12%, transparent)",
  ligneForte: "color-mix(in srgb, var(--clair) 25%, transparent)",
};
// Zones de travail (script, onglets, frise) : fond blanc, écriture foncée, couleur d'accent pour les détails.
const C = {
  fond: "rgba(255,255,255,0.95)",
  panneau: "#FFFFFF",
  ligne: "color-mix(in srgb, var(--fonce) 10%, transparent)",
  ligneForte: "color-mix(in srgb, var(--fonce) 22%, transparent)",
  texte: "var(--fonce)",
  doux: "color-mix(in srgb, var(--fonce) 72%, transparent)",
  discret: "color-mix(in srgb, var(--fonce) 45%, transparent)",
  jaune: "var(--accent)", // couleur d'accent de la DA (le nom est resté de la première version)
  chocolat: "var(--fonce)",
  latte: "var(--clair)",
  surAccent: "var(--sur-accent)", // texte posé sur l'accent
  saisie: "var(--saisie)", // champs à remplir : très clair, pour ressortir sur le blanc
};
// Reflet des vidéos au sol, comme posées sur une table en verre (10 % du bas de la vidéo).
const REFLET_SOL = "below 6px linear-gradient(transparent 90%, rgba(255,255,255,0.22))";
// Ombres longues superposées : contact, portée, puis halo diffus (effet de relief).
const OMBRE_LONGUE = "0 2px 4px rgba(15,8,6,0.20), 0 18px 32px rgba(15,8,6,0.24), 0 50px 90px rgba(15,8,6,0.34)";
// Panneau en verre dépoli posé sur le fond dégradé.
const VERRE: React.CSSProperties = {
  background: "rgba(255,255,255,0.95)",
  backdropFilter: "blur(24px) saturate(140%)",
  WebkitBackdropFilter: "blur(24px) saturate(140%)",
  border: "1px solid rgba(255,255,255,0.45)",
  boxShadow: OMBRE_LONGUE + ", inset 0 1px 0 rgba(255,255,255,0.6)",
};
const TEXTE = "var(--police-texte)";
const TITRE = "var(--police-titre)";
const SERIF = "var(--police-accent)";
const projetUrl = new URLSearchParams(location.search).get("projet") ?? "";
const api = (chemin: string, opts?: RequestInit) => fetch(`${chemin}${chemin.includes("?") ? "&" : "?"}projet=${encodeURIComponent(projetUrl)}`, opts).then((r) => r.json());
const sec = (t: number) => `${t.toFixed(1).replace(".", ",")} s`;
const chrono = (t: number) => `${Math.floor(t / 60)}:${Math.floor(t % 60).toString().padStart(2, "0")}`;
const chronoFin = (t: number) => `${chrono(t)},${Math.floor((t % 1) * 10)}`;
const sansEtoiles = (s: string) => s.replace(/\*/g, "");

type Projet = { nom: string; style: Style; effets: Effets; versions: string[] };
type Selection = { genre: "accroche" | "titres" | "icones" | "chiffres" | "cartes" | "transitions"; index: number } | null;
type Onglet = "script" | "animations" | "soustitres" | "son" | "publier";
type Vignettes = { src: string; pas: number; n: number; l: number; h: number } | null;

// ------------------------------------------------------------------ éléments d'interface

const PETITES_CAPITALES: React.CSSProperties = { fontSize: 10.5, fontWeight: 600, letterSpacing: ".12em", textTransform: "uppercase", color: C.discret };

const Bouton: React.FC<{ onClick: () => void; actif?: boolean; principal?: boolean; danger?: boolean; sombre?: boolean; children: React.ReactNode; titre?: string; petit?: boolean }> = ({ onClick, actif, principal, danger, sombre, children, titre, petit }) => {
  const encre = sombre ? D.texte : C.texte;
  return (
    <button
      title={titre}
      onClick={onClick}
      style={{
        border: `1px solid ${principal ? encre : actif ? C.jaune : sombre ? D.ligneForte : C.ligneForte}`,
        background: principal ? encre : actif ? C.jaune : "transparent",
        color: principal ? (sombre ? C.chocolat : C.latte) : actif ? C.surAccent : danger ? "#B5523F" : encre,
        borderRadius: 999,
        padding: petit ? "4px 11px" : "7px 15px",
        fontWeight: 500,
        fontSize: petit ? 12 : 13,
        letterSpacing: ".01em",
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </button>
  );
};

const Champ: React.FC<{ label: string; children: React.ReactNode; aide?: string }> = ({ label, children, aide }) => (
  <label style={{ display: "block", marginBottom: 16 }}>
    <div style={{ ...PETITES_CAPITALES, marginBottom: 7 }}>{label}</div>
    {children}
    {aide ? <div style={{ fontSize: 12, color: C.discret, marginTop: 6, lineHeight: 1.45 }}>{aide}</div> : null}
  </label>
);

const styleSaisie: React.CSSProperties = { width: "100%", border: `1px solid ${C.ligne}`, borderRadius: 10, padding: "9px 12px", background: C.saisie, color: C.texte, outline: "none", fontSize: 13.5 };
const Texte: React.FC<{ valeur: string; onChange: (v: string) => void; long?: boolean }> = ({ valeur, onChange, long }) =>
  long ? <textarea value={valeur} onChange={(e) => onChange(e.target.value)} rows={3} style={{ ...styleSaisie, resize: "vertical" }} /> : <input value={valeur} onChange={(e) => onChange(e.target.value)} style={styleSaisie} />;
const Nombre: React.FC<{ valeur: number; onChange: (v: number) => void; pas?: number }> = ({ valeur, onChange, pas = 0.1 }) => (
  <input type="number" step={pas} value={Math.round(valeur * 100) / 100} onChange={(e) => onChange(Number(e.target.value))} style={{ ...styleSaisie, width: 96, fontVariantNumeric: "tabular-nums" }} />
);

const Interrupteur: React.FC<{ label: string; valeur: boolean; onChange: (v: boolean) => void; aide?: string }> = ({ label, valeur, onChange, aide }) => (
  <div onClick={() => onChange(!valeur)} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, padding: "13px 0", borderBottom: `1px solid ${C.ligne}`, cursor: "pointer" }}>
    <div>
      <div style={{ fontSize: 13.5, color: C.texte }}>{label}</div>
      {aide ? <div style={{ fontSize: 12, color: C.discret, marginTop: 2 }}>{aide}</div> : null}
    </div>
    <div style={{ width: 34, height: 20, borderRadius: 10, background: valeur ? C.chocolat : C.ligneForte, position: "relative", flexShrink: 0, transition: "background .15s" }}>
      <div style={{ position: "absolute", top: 3, left: valeur ? 17 : 3, width: 14, height: 14, borderRadius: 7, background: valeur ? C.jaune : C.fond, transition: "left .15s" }} />
    </div>
  </div>
);

const Curseur: React.FC<{ min: number; max: number; pas: number; valeur: number; onChange: (v: number) => void }> = ({ min, max, pas, valeur, onChange }) => (
  <input type="range" min={min} max={max} step={pas} value={valeur} onChange={(e) => onChange(Number(e.target.value))} style={{ width: "100%", accentColor: C.chocolat }} />
);

const Note: React.FC<{ children: React.ReactNode }> = ({ children }) => <div style={{ fontSize: 12.5, color: C.doux, marginBottom: 16, lineHeight: 1.5 }}>{children}</div>;

const Titre: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 22, color: C.texte, marginBottom: 14, letterSpacing: "-0.01em" }}>{children}</div>
);

// Le logo de la cliente : son image (style.marque.logo) si elle en a une, sinon son nom écrit avec ses polices :
// police de titre, le mot entre *étoiles* en police d'accent italique, et le point dans sa couleur d'accent.
const Logo: React.FC<{ style: Style }> = ({ style }) => {
  const marque = style.marque ?? { nom: "Mon studio" };
  useEffect(() => void (document.title = `${sansEtoiles(marque.nom)} · Montage`), [marque.nom]);
  if (marque.logo) return <img src="/logo" alt={sansEtoiles(marque.nom)} style={{ height: 34, maxWidth: 220, objectFit: "contain", display: "block" }} />;
  const morceaux = marque.nom.trim().split(/(\*[^*]+\*)/).filter(Boolean);
  return (
    <div style={{ display: "inline-flex", alignItems: "baseline", color: D.texte, userSelect: "none", whiteSpace: "pre" }}>
      {morceaux.map((m, i) =>
        m.startsWith("*") ? (
          <span key={i} style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 26, letterSpacing: "0.01em" }}>{m.slice(1, -1)}</span>
        ) : (
          <span key={i} style={{ fontFamily: TITRE, fontWeight: 900, fontSize: 26, letterSpacing: "-0.04em" }}>{m}</span>
        ),
      )}
      {style.signature?.pointFinal !== false ? <span style={{ width: 8, height: 8, borderRadius: 4, background: C.jaune, marginLeft: 3, alignSelf: "flex-end", marginBottom: 6 }} /> : null}
    </div>
  );
};

// La lumière : un liseré qui tourne autour du bloc (optionnel) et un reflet de la couleur d'accent qui suit la souris.
const Lumiere: React.FC<{ children: React.ReactNode; rayon: number; lisere?: boolean; style?: React.CSSProperties }> = ({ children, rayon, lisere, style }) => {
  const zone = useRef<HTMLDivElement>(null);
  const [reflet, setReflet] = useState<{ x: number; y: number } | null>(null);
  return (
    <div
      ref={zone}
      className={lisere ? "lisere" : undefined}
      onMouseMove={(e) => {
        const r = zone.current?.getBoundingClientRect();
        if (r) setReflet({ x: e.clientX - r.left, y: e.clientY - r.top });
      }}
      onMouseLeave={() => setReflet(null)}
      style={{ position: "relative", borderRadius: rayon + (lisere ? 1.5 : 0), ...style }}
    >
      {children}
      <div
        aria-hidden
        style={{
          position: "absolute",
          inset: lisere ? 1.5 : 0,
          borderRadius: rayon,
          pointerEvents: "none",
          background: reflet ? `radial-gradient(260px circle at ${reflet.x}px ${reflet.y}px, color-mix(in srgb, var(--accent) 30%, transparent), transparent 65%)` : "none",
          mixBlendMode: "multiply",
          opacity: reflet ? 1 : 0,
          transition: "opacity .25s",
        }}
      />
    </div>
  );
};

// La profondeur 3D : le bloc s'incline doucement vers la souris (angle maximum en degrés).
const Incline: React.FC<{ children: React.ReactNode; max: number; actif?: boolean; style?: React.CSSProperties }> = ({ children, max, actif = true, style }) => {
  const [angle, setAngle] = useState({ x: 0, y: 0 });
  return (
    <div
      onMouseMove={(e) => {
        if (!actif) return;
        const r = e.currentTarget.getBoundingClientRect();
        setAngle({ x: ((e.clientY - r.top) / r.height - 0.5) * -2 * max, y: ((e.clientX - r.left) / r.width - 0.5) * 2 * max });
      }}
      onMouseLeave={() => setAngle({ x: 0, y: 0 })}
      style={{ transform: `perspective(1400px) rotateX(${angle.x}deg) rotateY(${angle.y}deg)`, transition: "transform .25s cubic-bezier(.16,1,.3,1)", transformStyle: "preserve-3d", ...style }}
    >
      {children}
    </div>
  );
};

// ------------------------------------------------------------------ catalogue des animations

// vue : moment montré par l'image d'aperçu (secondes après le début) ; boucle : longueur de l'aperçu animé au survol.
const CATALOGUE: { id: string; nom: string; description: string; vue: number; boucle: number; creer: (t: number) => (e: Effets) => Effets }[] = [
  { id: "slide", vue: 0.6, boucle: 1.4, nom: "Slide blanche", description: "Pleine page, ta phrase choc", creer: (t) => (e) => ({ ...e, titres: [...(e.titres ?? []), { start: t, end: t + 1.2, texte: "Ta phrase *choc*.", fond: "blanc" }] }) },
  { id: "flou", vue: 0.7, boucle: 1.4, nom: "Titre sur flou 3D", description: "Visage flouté, texte en 3D", creer: (t) => (e) => ({ ...e, titres: [...(e.titres ?? []), { start: t, end: t + 1.2, texte: "Ta phrase *choc*.", fond: "flou" }] }) },
  { id: "accroche", vue: 1.6, boucle: 2.6, nom: "Accroche", description: "Sur-titre et titre tapé", creer: () => (e) => ({ ...e, accroche: { start: 0, end: 2.5, surtitre: "Sur-titre", titre: "Ton *titre*." } }) },
  { id: "chat", vue: 2.6, boucle: 3.2, nom: "Fenêtre de chat", description: "Ton message, la réponse de Claude", creer: (t) => (e) => ({ ...e, cartes: [...(e.cartes ?? []), { type: "chat", start: t, end: t + 3, assistant: "Claude", message: "Ton message", reponse: "La réponse de Claude." }] }) },
  { id: "checklist", vue: 2.35, boucle: 3.2, nom: "Checklist", description: "Des cases qui se cochent", creer: (t) => (e) => ({ ...e, cartes: [...(e.cartes ?? []), { type: "checklist", start: t, end: t + 3, titre: "Titre", items: [1, 2, 3].map((i) => ({ texte: `Étape ${i}`, at: t + 0.7 * i })) }] }) },
  { id: "entonnoir", vue: 2.0, boucle: 3.2, nom: "Entonnoir", description: "Étapes qui se resserrent", creer: (t) => (e) => ({ ...e, cartes: [...(e.cartes ?? []), { type: "entonnoir", start: t, end: t + 3, titre: "Titre", etapes: [{ label: "Vues", valeur: "10 k" }, { label: "Commentaires", valeur: "500" }, { label: "Ventes", valeur: "40" }] }] }) },
  { id: "groschiffre", vue: 1.8, boucle: 2.7, nom: "Gros chiffre", description: "Vidéo en carte, chiffre géant", creer: (t) => (e) => ({ ...e, cartes: [...(e.cartes ?? []), { type: "chiffre", start: t, end: t + 2.5, valeur: 100, suffixe: " %", label: "Ton chiffre" }] }) },
  { id: "chiffre", vue: 1.3, boucle: 1.8, nom: "Compteur", description: "Un chiffre qui défile", creer: (t) => (e) => ({ ...e, chiffres: [...(e.chiffres ?? []), { start: t, end: t + 1.6, valeur: 100, prefixe: "", suffixe: " %", label: "Ton chiffre", y: 0.15 }] }) },
];

const NOMS_CARTES: Record<Carte["type"], string> = { chat: "Fenêtre de chat", checklist: "Checklist", entonnoir: "Entonnoir", chiffre: "Gros chiffre" };

const listeAnimations = (e: Effets) => {
  const l: { sel: NonNullable<Selection>; nom: string; detail: string; start: number; end: number }[] = [];
  if (e.accroche) l.push({ sel: { genre: "accroche", index: 0 }, nom: "Accroche", detail: sansEtoiles(e.accroche.titre), start: e.accroche.start, end: e.accroche.end });
  (e.titres ?? []).forEach((g, i) => l.push({ sel: { genre: "titres", index: i }, nom: (g.fond ?? "blanc") === "flou" ? "Titre sur flou 3D" : "Slide blanche", detail: sansEtoiles(g.texte), start: g.start, end: g.end }));
  (e.cartes ?? []).forEach((c, i) => l.push({ sel: { genre: "cartes", index: i }, nom: NOMS_CARTES[c.type], detail: c.type === "chat" ? c.message : c.type === "chiffre" ? `${c.valeur}${c.suffixe ?? ""}` : c.titre ?? "", start: c.start, end: c.end }));
  (e.chiffres ?? []).forEach((c, i) => l.push({ sel: { genre: "chiffres", index: i }, nom: "Compteur", detail: `${c.prefixe ?? ""}${c.valeur}${c.suffixe ?? ""}`, start: c.start, end: c.end }));
  (e.icones ?? []).forEach((c, i) => l.push({ sel: { genre: "icones", index: i }, nom: "Icône", detail: c.icone, start: c.start, end: c.end }));
  (e.transitions ?? []).forEach((c, i) => l.push({ sel: { genre: "transitions", index: i }, nom: c.type === "lumiere" ? "Lumière" : "Panoramique", detail: "Transition", start: c.at, end: c.at + 0.4 }));
  return l.sort((a, b) => a.start - b.start);
};

// ------------------------------------------------------------------ application

const App: React.FC = () => {
  const [projet, setProjet] = useState<Projet | null>(null);
  const [effets, setEffetsBrut] = useState<Effets | null>(null);
  const [erreur, setErreur] = useState("");
  const [onglet, setOnglet] = useState<Onglet>("script");
  const [enregistre, setEnregistre] = useState<"ok" | "en cours" | "erreur">("ok");
  const [frame, setFrame] = useState(0);
  const [lecture, setLecture] = useState(false);
  const [selection, setSelection] = useState<Selection>(null);
  const [exportEtat, setExportEtat] = useState<{ etat: string; sortie?: string; erreur?: string }>({ etat: "aucun" });
  const [projets, setProjets] = useState<{ nom: string }[]>([]);
  const [vignettes, setVignettes] = useState<Vignettes>(null);
  const player = useRef<PlayerRef>(null);
  const minuteur = useRef<number>(0);
  const [apercu, setApercu] = useState({ l: 300, h: 533 });
  const observateur = useRef<ResizeObserver | null>(null);
  // la zone aperçu + onglets est mesurée : les deux cadres vidéo (originale, éditée) prennent toute la hauteur
  // libre, au format 9:16 exact, sans dépasser chacun 26 % de la largeur
  const zoneTravail = useCallback((el: HTMLDivElement | null) => {
    observateur.current?.disconnect();
    if (!el) return;
    const calculer = () => {
      const r = el.getBoundingClientRect();
      const hLibre = Math.max(200, (r.height - 26 - 44) / 1.1); // libellés + commandes de lecture + reflet au sol (10 %)
      // largeur multiple de 9 : la hauteur tombe juste (9:16 exact, sans liseré)
      const l = Math.floor(Math.min(r.width * 0.26, (hLibre * 9) / 16) / 9) * 9;
      setApercu({ l, h: (l / 9) * 16 });
    };
    observateur.current = new ResizeObserver(calculer);
    observateur.current.observe(el);
    calculer();
  }, []);

  useEffect(() => {
    api("/api/projet").then((p) => (p.erreur ? setErreur(p.erreur) : (setProjet(p), setEffetsBrut(p.effets))));
    api("/api/projets").then(setProjets);
    api("/api/exporter").then(setExportEtat);
  }, []);
  useEffect(() => {
    if (effets?.video) api(`/api/vignettes?video=${encodeURIComponent(effets.video)}`).then(setVignettes);
  }, [effets?.video]);

  // chaque modification est enregistrée automatiquement (après une courte pause)
  const sauvegarder = useCallback((n: Effets) => {
    setEnregistre("en cours");
    clearTimeout(minuteur.current);
    minuteur.current = window.setTimeout(() => {
      api("/api/projet", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ effets: n }) })
        .then((r) => setEnregistre(r.ok ? "ok" : "erreur"))
        .catch(() => setEnregistre("erreur"));
    }, 600);
  }, []);

  // historique pour les flèches annuler / rétablir. Les gestes rapprochés (un curseur qu'on fait glisser,
  // un texte qu'on tape) comptent pour une seule étape.
  const passe = useRef<Effets[]>([]);
  const futur = useRef<Effets[]>([]);
  const dernierGeste = useRef(0);
  const [, setTailleHistorique] = useState(0);
  const setEffets = useCallback(
    (f: (e: Effets) => Effets) => {
      setEffetsBrut((e) => {
        if (!e) return e;
        const n = f(e);
        if (n === e) return e;
        const maintenant = Date.now();
        if (maintenant - dernierGeste.current > 700) {
          passe.current = [...passe.current.slice(-99), e];
          futur.current = [];
        }
        dernierGeste.current = maintenant;
        setTailleHistorique((x) => x + 1);
        sauvegarder(n);
        return n;
      });
    },
    [sauvegarder],
  );
  const annuler = useCallback(() => {
    setEffetsBrut((e) => {
      const precedent = passe.current[passe.current.length - 1];
      if (!e || !precedent) return e;
      passe.current = passe.current.slice(0, -1);
      futur.current = [...futur.current, e];
      dernierGeste.current = 0;
      setTailleHistorique((x) => x + 1);
      sauvegarder(precedent);
      return precedent;
    });
  }, [sauvegarder]);
  const retablir = useCallback(() => {
    setEffetsBrut((e) => {
      const suivant = futur.current[futur.current.length - 1];
      if (!e || !suivant) return e;
      futur.current = futur.current.slice(0, -1);
      passe.current = [...passe.current, e];
      dernierGeste.current = 0;
      setTailleHistorique((x) => x + 1);
      sauvegarder(suivant);
      return suivant;
    });
  }, [sauvegarder]);
  useEffect(() => {
    // raccourcis clavier : ⌘Z annule, ⇧⌘Z rétablit (pas pendant qu'on écrit dans un champ)
    const touche = (ev: KeyboardEvent) => {
      if (!(ev.metaKey || ev.ctrlKey) || ev.key.toLowerCase() !== "z") return;
      const cible = ev.target as HTMLElement;
      if (cible.tagName === "INPUT" || cible.tagName === "TEXTAREA") return;
      ev.preventDefault();
      if (ev.shiftKey) retablir();
      else annuler();
    };
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, [annuler, retablir]);

  useEffect(() => {
    const p = player.current;
    if (!p) return;
    // pendant la lecture (frameupdate), après un saut (seeked), et l'état lecture / pause
    const f = (e: { detail: { frame: number } }) => setFrame(e.detail.frame);
    const joue = () => setLecture(true);
    const arret = () => setLecture(false);
    p.addEventListener("frameupdate", f);
    p.addEventListener("seeked", f);
    p.addEventListener("play", joue);
    p.addEventListener("pause", arret);
    p.addEventListener("ended", arret);
    return () => {
      p.removeEventListener("frameupdate", f);
      p.removeEventListener("seeked", f);
      p.removeEventListener("play", joue);
      p.removeEventListener("pause", arret);
      p.removeEventListener("ended", arret);
    };
  });

  useEffect(() => {
    if (exportEtat.etat !== "en cours") return;
    const i = setInterval(() => api("/api/exporter").then(setExportEtat), 2000);
    return () => clearInterval(i);
  }, [exportEtat.etat]);

  const h = useMemo(() => (effets ? horloge(effets) : null), [effets]);
  const style = useMemo(() => (projet && effets ? fusion<Style>(projet.style, effets.style) : null), [projet, effets]);
  const inputProps = useMemo(() => (projet && effets ? { style: projet.style, effets, musique: null } : null), [projet, effets]);

  if (erreur) return <div style={{ padding: 40, color: C.texte }}>Impossible d'ouvrir le projet : {erreur}</div>;
  if (!projet || !effets || !h || !style || !inputProps) return <div style={{ padding: 40, color: C.doux }}>Chargement de ta vidéo…</div>;

  const tSortie = frame / FPS;
  const tSource = h.versSource(tSortie);
  const allerA = (tSrc: number) => player.current?.seekTo(Math.round(h.versSortie(tSrc) * FPS));
  const majStyle = (chemin: string[], valeur: unknown) =>
    setEffets((e) => {
      const s = JSON.parse(JSON.stringify(e.style ?? {}));
      let o = s;
      for (const k of chemin.slice(0, -1)) o = o[k] ??= {};
      o[chemin[chemin.length - 1]] = valeur;
      return { ...e, style: s };
    });
  const exporter = () => api("/api/exporter", { method: "POST" }).then(setExportEtat);

  // chiffres de l'en-tête et des onglets
  const gardes = effets.mots.filter((m) => !m.supprime);
  const nbSousTitres = blocs(gardes, style.sousTitres.motsParBloc).length;
  const animations = listeAnimations(effets);
  const nbSons = (style.sons.actifs ? evenementsSonores(appliquerRetraits(effets).effets, style).filter((e) => style.sons[e.son]).length : 0) + (effets.bruitages?.length ?? 0);
  const onglets: [Onglet, string, number | null][] = [
    ["script", "Script", effets.mots.length],
    ["animations", "Animations", animations.length],
    ["soustitres", "Sous-titres", nbSousTitres],
    ["son", "Son", nbSons],
    ["publier", "Publier", null],
  ];

  return (
    <div style={{ position: "relative", isolation: "isolate", overflow: "hidden", display: "flex", flexDirection: "column", height: "100vh", background: D.fond, color: D.texte, padding: "16px 20px 16px", gap: 14, fontFamily: TEXTE }}>
      <FondVivant />
      {/* --------------------------------------------------------- en-tête */}
      <header style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ flex: "1 1 auto", minWidth: 0, display: "flex", alignItems: "center", gap: 14 }}>
          <Logo style={projet.style} />
          <span style={{ width: 1, height: 22, background: D.ligneForte }} />
          <span style={{ fontSize: 12, fontWeight: 600, letterSpacing: ".24em", textTransform: "uppercase", color: D.texte, opacity: 0.85 }}>Montage</span>
        </div>
        <select value={projet.nom} onChange={(e) => (location.search = `?projet=${encodeURIComponent(e.target.value)}`)} style={{ border: `1px solid ${D.ligneForte}`, background: "transparent", color: D.texte, borderRadius: 999, padding: "6px 12px", fontSize: 12.5, outline: "none" }}>
          {projets.map((p) => (
            <option key={p.nom} value={p.nom} style={{ color: "#000" }}>
              {p.nom}
            </option>
          ))}
        </select>
        <div style={{ display: "flex", gap: 6 }}>
          <Fleche sens="arriere" actif={passe.current.length > 0} onClick={annuler} titre="Annuler (⌘Z)" />
          <Fleche sens="avant" actif={futur.current.length > 0} onClick={retablir} titre="Rétablir (⇧⌘Z)" />
        </div>
        <span className="lisere" style={{ borderRadius: 999, display: "inline-flex" }}>
          <Bouton sombre principal onClick={exporter}>
            {exportEtat.etat === "en cours" ? "Export en cours…" : "Exporter"}
          </Bouton>
        </span>
      </header>
      {exportEtat.etat === "fini" || exportEtat.etat === "erreur" ? (
        <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 12.5, color: exportEtat.etat === "fini" ? D.texte : "#E8A598", marginTop: -4 }}>
          <span style={{ width: 6, height: 6, borderRadius: 3, background: exportEtat.etat === "fini" ? C.jaune : "#E8A598" }} />
          {exportEtat.etat === "fini" ? `Vidéo prête : ${exportEtat.sortie?.split("/").pop()}` : "L'export a échoué, demande-moi de regarder."}
          {exportEtat.etat === "fini" ? (
            <Bouton sombre petit onClick={() => api("/api/finder", { method: "POST" })}>
              Voir la vidéo
            </Bouton>
          ) : null}
        </div>
      ) : null}

      {/* --------------------------------------------------------- aperçu + onglets */}
      <div ref={zoneTravail} style={{ flex: 1, minHeight: 0, display: "flex", gap: 14 }}>
        <div style={{ flex: "0 0 auto", width: apercu.l * 2 + 12, display: "flex", flexDirection: "column", gap: 10, minHeight: 0 }}>
          <div style={{ display: "flex", gap: 12 }}>
            <div style={{ ...PETITES_CAPITALES, color: D.texte, width: apercu.l }}>Vidéo originale</div>
            <div style={{ ...PETITES_CAPITALES, color: D.texte, width: apercu.l }}>Vidéo éditée</div>
          </div>
          <Incline max={7} actif={onglet !== "soustitres"} style={{ display: "flex", gap: 12 }}>
          {/* la vidéo telle qu'elle a été filmée, sans habillage, calée sur le même moment que la vidéo éditée */}
          <VideoOriginale src={`/${effets.video}`} temps={tSource} lecture={lecture} largeur={apercu.l} hauteur={apercu.h} />
          <div style={{ position: "relative", flexShrink: 0, width: apercu.l, height: apercu.h, borderRadius: 14, overflow: "hidden", boxShadow: `0 0 0 1px ${D.ligneForte}, ${OMBRE_LONGUE}`, WebkitBoxReflect: REFLET_SOL, background: "#000" }}>
            <Player
              ref={player}
              component={Signature}
              inputProps={inputProps}
              durationInFrames={Math.max(1, Math.round(h.duree * FPS))}
              compositionWidth={1080}
              compositionHeight={1920}
              fps={FPS}
              clickToPlay
              acknowledgeRemotionLicense
              style={{ width: "100%", height: "100%" }}
            />
            {onglet === "soustitres" ? <PoigneeSousTitres style={style} onDeplacer={(x, y) => setEffets((e) => ({ ...e, style: fusion(e.style ?? {}, { sousTitres: { x, hauteur: y } }) }))} /> : null}
          </div>
          </Incline>
          {/* commandes de lecture : lecture / pause et curseur pour se déplacer (sous le reflet des vidéos) */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: Math.round(apercu.h * 0.1) }}>
            <button
              onClick={() => player.current?.toggle()}
              title={lecture ? "Pause" : "Lecture"}
              style={{ width: 34, height: 34, borderRadius: 17, border: "none", background: D.texte, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}
            >
              <svg width="13" height="13" viewBox="0 0 12 12">
                {lecture ? <path d="M2.5 1.5h2.4v9H2.5zM7.1 1.5h2.4v9H7.1z" fill={C.chocolat} /> : <path d="M3 1.3l7.5 4.7L3 10.7z" fill={C.chocolat} />}
              </svg>
            </button>
            <input
              type="range"
              min={0}
              max={Math.max(1, Math.round(h.duree * FPS) - 1)}
              value={frame}
              onChange={(e) => player.current?.seekTo(Number(e.target.value))}
              style={{ flex: 1, minWidth: 0, accentColor: C.jaune }}
            />
            <div style={{ fontSize: 11.5, color: D.discret, fontVariantNumeric: "tabular-nums", flexShrink: 0 }}>
              {chrono(tSortie)} / {chrono(h.duree)}
            </div>
          </div>
        </div>

        <div style={{ flex: 1, minWidth: 300, display: "flex", flexDirection: "column", minHeight: 0 }}>
          <nav style={{ display: "flex", gap: 6, marginBottom: 10, overflowX: "auto", flexShrink: 0, scrollbarWidth: "none" }}>
            {onglets.map(([id, nom, n]) => (
              <button
                key={id}
                onClick={() => setOnglet(id)}
                style={{
                  border: `1px solid ${onglet === id ? C.jaune : D.ligneForte}`,
                  background: onglet === id ? C.jaune : "transparent",
                  color: onglet === id ? C.surAccent : D.texte,
                  borderRadius: 999,
                  padding: "5px 12px",
                  fontSize: 12,
                  fontWeight: 600,
                  whiteSpace: "nowrap",
                }}
              >
                {nom}
                {n !== null ? <span style={{ marginLeft: 6, opacity: 0.55, fontVariantNumeric: "tabular-nums" }}>{n}</span> : null}
              </button>
            ))}
          </nav>
          <Incline max={1.6} style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
          <Lumiere rayon={18} lisere style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
          <div style={{ flex: 1, overflow: "auto", ...VERRE, color: C.texte, borderRadius: 18, padding: "14px 18px 18px" }}>
            {onglet === "script" ? <OngletScript effets={effets} style={style} tSource={tSource} setEffets={setEffets} allerA={allerA} /> : null}
            {onglet === "animations" ? <OngletAnimations effets={effets} styleBase={projet.style} selection={selection} setSelection={setSelection} setEffets={setEffets} tSource={tSource} allerA={allerA} /> : null}
            {onglet === "soustitres" ? <OngletSousTitres style={style} majStyle={majStyle} /> : null}
            {onglet === "son" ? <OngletSon style={style} majStyle={majStyle} effets={effets} setEffets={setEffets} tSource={tSource} allerA={allerA} /> : null}
            {onglet === "publier" ? <OngletPublier effets={effets} style={style} setEffets={setEffets} /> : null}
          </div>
          </Lumiere>
          </Incline>
        </div>
      </div>

      {/* --------------------------------------------------------- frise du temps */}
      <Frise
        effets={effets}
        style={style}
        h={h}
        vignettes={vignettes}
        tSortie={tSortie}
        lecture={lecture}
        setEffets={setEffets}
        selection={selection}
        onAller={(o) => player.current?.seekTo(Math.round(o * FPS))}
        onChoisir={(s) => (setSelection(s), setOnglet("animations"))}
      />
    </div>
  );
};

// Fond : de grands halos très flous (couleur secondaire, couleur douce, une touche d'accent) qui dérivent lentement.
const FondVivant: React.FC = () => (
  <div aria-hidden style={{ position: "fixed", inset: 0, zIndex: -1, pointerEvents: "none", overflow: "hidden" }}>
    <div className="halo" style={{ left: "-12%", top: "-18%", width: "55vw", height: "55vw", background: "var(--secondaire)", opacity: 0.55, animationDuration: "26s" }} />
    <div className="halo" style={{ right: "-15%", top: "20%", width: "45vw", height: "45vw", background: "var(--doux)", opacity: 0.28, animationDuration: "32s", animationDelay: "-8s" }} />
    <div className="halo" style={{ left: "30%", bottom: "-25%", width: "50vw", height: "50vw", background: "var(--accent)", opacity: 0.16, animationDuration: "38s", animationDelay: "-15s" }} />
    {/* léger grain pour la matière */}
    <svg width="100%" height="100%" style={{ position: "absolute", inset: 0, opacity: 0.08, mixBlendMode: "overlay" }}>
      <filter id="grainFond">
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" />
      </filter>
      <rect width="100%" height="100%" filter="url(#grainFond)" />
    </svg>
  </div>
);

// Vidéo originale (sans habillage), muette, qui suit la vidéo éditée : même moment, lecture et pause ensemble.
const VideoOriginale: React.FC<{ src: string; temps: number; lecture: boolean; largeur: number; hauteur: number }> = ({ src, temps, lecture, largeur, hauteur }) => {
  const v = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = v.current;
    if (!el) return;
    const ecart = Math.abs(el.currentTime - temps);
    if (lecture) {
      if (el.paused) el.play().catch(() => undefined);
      if (ecart > 0.25) el.currentTime = temps; // recale seulement si elle a dérivé (ou après un mot coupé)
    } else {
      if (!el.paused) el.pause();
      if (ecart > 0.02) el.currentTime = temps;
    }
  }, [temps, lecture]);
  return (
    <div style={{ position: "relative", flexShrink: 0, width: largeur, height: hauteur, borderRadius: 14, overflow: "hidden", boxShadow: `0 0 0 1px ${D.ligneForte}, ${OMBRE_LONGUE}`, WebkitBoxReflect: REFLET_SOL, background: "#000" }}>
      <video ref={v} src={src} muted playsInline preload="auto" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
    </div>
  );
};

// ------------------------------------------------------------------ flèches annuler / rétablir

const Fleche: React.FC<{ sens: "arriere" | "avant"; actif: boolean; onClick: () => void; titre: string }> = ({ sens, actif, onClick, titre }) => (
  <button
    onClick={onClick}
    disabled={!actif}
    title={titre}
    style={{ width: 34, height: 34, borderRadius: 17, border: `1px solid ${D.ligneForte}`, background: "transparent", display: "flex", alignItems: "center", justifyContent: "center", opacity: actif ? 1 : 0.35, cursor: actif ? "pointer" : "default" }}
  >
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke={D.texte} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={{ transform: sens === "avant" ? "scaleX(-1)" : undefined }}>
      <path d="M6 3.5L2.5 7 6 10.5" />
      <path d="M2.5 7h7a4 4 0 0 1 0 8H8" />
    </svg>
  </button>
);

// ------------------------------------------------------------------ onglet Script

type Outil = "fort" | "trait" | "ligne" | "corriger" | "supprimer";
const OUTILS: { id: Outil; nom: string; aide: string }[] = [
  { id: "fort", nom: "Mot fort", aide: "Clique sur un mot pour le passer en mot fort, affiché en grand sous la ligne. Re-clique pour l'enlever." },
  { id: "trait", nom: "Surligner", aide: "Clique sur un mot pour le surligner. Un ou deux par vidéo, c'est le bon dosage." },
  { id: "ligne", nom: "Ligne", aide: "Clique sur un mot pour passer à la ligne juste après lui (re-clique pour annuler). « Joindre » remonte une ligne sur celle du dessus." },
  { id: "corriger", nom: "Corriger", aide: "Clique sur un mot pour corriger son orthographe, sans toucher à la vidéo." },
  { id: "supprimer", nom: "Couper", aide: "Clique sur un mot pour le couper de la vidéo. Re-clique sur un mot barré pour le remettre." },
];

const OngletScript: React.FC<{ effets: Effets; style: Style; tSource: number; setEffets: (f: (e: Effets) => Effets) => void; allerA: (t: number) => void }> = ({ effets, style, tSource, setEffets, allerA }) => {
  const [outil, setOutil] = useState<Outil>("fort");
  const [edition, setEdition] = useState<number | null>(null);
  const mots = effets.mots;
  // fins de sous-titres (calculées sur les mots gardés, exactement comme dans la vidéo)
  const finsDeBloc = useMemo(() => {
    const gardes = mots.filter((m) => !m.supprime);
    return new Set(blocs(gardes, style.sousTitres.motsParBloc).map((b) => b[b.length - 1]));
  }, [mots, style.sousTitres.motsParBloc]);

  const modifier = (i: number, f: (m: Mot) => Mot) => setEffets((e) => ({ ...e, mots: e.mots.map((m, j) => (j === i ? f(m) : m)) }));
  const cliquer = (i: number) => {
    const m = mots[i];
    if (!m.supprime) allerA(m.start);
    if (outil === "fort") modifier(i, (x) => ({ ...x, motCle: !x.motCle }));
    if (outil === "trait") modifier(i, (x) => ({ ...x, souligne: !x.souligne }));
    // un clic ajoute un retour à la ligne après le mot, un second clic l'annule (et annule aussi une fusion)
    if (outil === "ligne") modifier(i, (x) => (x.finBloc ? { ...x, finBloc: false } : { ...x, finBloc: true, joindre: false }));
    if (outil === "supprimer") modifier(i, (x) => ({ ...x, supprime: !x.supprime }));
    if (outil === "corriger") setEdition(i);
  };

  if (!mots.length) return <Note>Cette vidéo n'a pas encore de script calé sur la voix.</Note>;
  const lignes: number[][] = [[]];
  mots.forEach((m, i) => {
    lignes[lignes.length - 1].push(i);
    if (finsDeBloc.has(m) && i < mots.length - 1) lignes.push([]);
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }}>
      <div style={{ flexShrink: 0, paddingTop: 2, paddingBottom: 12, borderBottom: `1px solid ${C.ligne}` }}>
        <div style={{ display: "flex", gap: 0, border: `1px solid ${C.ligneForte}`, borderRadius: 999, width: "fit-content", maxWidth: "100%", overflowX: "auto", scrollbarWidth: "none" }}>
          {OUTILS.map((o, k) => (
            <button
              key={o.id}
              onClick={() => setOutil(o.id)}
              style={{
                border: "none",
                borderLeft: k ? `1px solid ${C.ligneForte}` : "none",
                background: outil === o.id ? C.chocolat : "transparent",
                color: outil === o.id ? C.latte : C.texte,
                padding: "6px 13px",
                fontSize: 12.5,
                fontWeight: 500,
                whiteSpace: "nowrap",
              }}
            >
              {o.nom}
            </button>
          ))}
        </div>
        <div style={{ fontSize: 12.5, color: C.chocolat, marginTop: 9 }}>{OUTILS.find((o) => o.id === outil)?.aide}</div>
      </div>
      <div style={{ flex: 1, minHeight: 0, overflow: "auto", paddingTop: 6 }}>
      {lignes.map((ligne, k) => {
        const premier = mots[ligne.find((i) => !mots[i].supprime) ?? ligne[0]];
        const enCours = ligne.some((i) => !mots[i].supprime && tSource >= mots[i].start && tSource < mots[i].end + 0.05);
        return (
          <div key={k} style={{ display: "grid", gridTemplateColumns: "44px 1fr auto", gap: 12, padding: "9px 0", borderBottom: `1px solid ${C.ligne}` }}>
            <div style={{ fontSize: 11.5, color: C.chocolat, fontWeight: enCours ? 700 : 500, fontVariantNumeric: "tabular-nums", paddingTop: 3 }}>{chronoFin(premier.start)}</div>
            <div style={{ fontSize: 15, lineHeight: 1.65, color: enCours ? C.texte : C.doux }}>
              {ligne.map((i) => {
                const m = mots[i];
                const actif = !m.supprime && tSource >= m.start && tSource < m.end + 0.05;
                const surligne = (m.souligne || toujoursSurligne(m.text, style)) && !m.supprime;
                if (edition === i)
                  return (
                    <input
                      key={i}
                      autoFocus
                      defaultValue={m.text}
                      onBlur={(e) => (modifier(i, (x) => ({ ...x, text: e.target.value.trim() || x.text })), setEdition(null))}
                      onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
                      style={{ ...styleSaisie, display: "inline-block", width: Math.max(70, m.text.length * 10), padding: "1px 6px", marginRight: 4, borderColor: C.jaune }}
                    />
                  );
                return (
                  <React.Fragment key={i}>
                    <span
                      onClick={() => cliquer(i)}
                      style={{
                        cursor: "pointer",
                        borderRadius: 3,
                        padding: "1px 1px",
                        color: m.supprime ? C.discret : C.texte,
                        background: actif ? C.jaune : surligne ? `linear-gradient(transparent 55%, ${C.jaune} 55%, ${C.jaune} 92%, transparent 92%)` : undefined,
                        fontWeight: m.motCle ? 700 : 400,
                        textDecorationLine: m.supprime ? "line-through" : "none",
                        textDecorationColor: C.discret,
                      }}
                    >
                      {m.text}
                    </span>
                    {m.finBloc ? <span style={{ color: C.chocolat, fontSize: 11, marginLeft: 2 }}>⏎</span> : null}
                    {m.joindre && outil === "ligne" ? (
                      <span title="Séparer à nouveau ici" onClick={() => modifier(i, (x) => ({ ...x, joindre: false }))} style={{ cursor: "pointer", color: C.chocolat, fontSize: 11, marginLeft: 3, border: `1px solid ${C.ligneForte}`, borderRadius: 6, padding: "0 4px" }}>
                        Séparer
                      </span>
                    ) : null}{" "}
                  </React.Fragment>
                );
              })}
            </div>
            {outil === "ligne" && k > 0 ? (
              <button
                title="Remonter cette ligne sur celle du dessus"
                onClick={() => modifier(lignes[k - 1][lignes[k - 1].length - 1], (x) => ({ ...x, joindre: true, finBloc: false }))}
                style={{ alignSelf: "center", border: `1px solid ${C.ligneForte}`, background: "transparent", color: C.chocolat, borderRadius: 999, padding: "3px 10px", fontSize: 11.5, whiteSpace: "nowrap" }}
              >
                ↑ Joindre
              </button>
            ) : (
              <span />
            )}
          </div>
        );
      })}
      </div>
    </div>
  );
};

// ------------------------------------------------------------------ onglet Animations

// Galerie « Ajouter une animation » : chaque animation est montrée en vrai, rendue par le moteur sur ta vidéo.
// L'image est fabriquée une fois par le serveur (puis gardée) ; au survol, l'animation se joue en petit.
type Modele = (typeof CATALOGUE)[number];
const effetsApercu = (e: Effets, a: Modele, t: number) => a.creer(t)({ video: e.video, duree: e.duree, style: e.style, coupes: e.coupes, mots: [] });

const MenuAjout: React.FC<{ effets: Effets; styleBase: Style; tSource: number; annuler: () => void; choisir: (a: Modele) => void }> = ({ effets, styleBase, tSource, annuler, choisir }) => {
  // toujours le même moment de la vidéo pour les aperçus : ils restent en cache
  const t0 = Math.round(Math.min(3, effets.duree / 3) * 10) / 10;
  const debut = (a: Modele) => (a.id === "accroche" ? 0 : t0);
  const liste = useMemo(
    () => CATALOGUE.map((a) => ({ id: a.id, frame: Math.round((debut(a) + a.vue) * FPS), effets: effetsApercu(effets, a, t0) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [effets.video, effets.duree, JSON.stringify(effets.style), t0],
  );
  const [images, setImages] = useState<Record<string, string> | null>(null);
  const [rate, setRate] = useState(false);
  useEffect(() => {
    api("/api/apercus", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ liste }) })
      .then((r) => (r.erreur ? setRate(true) : setImages(r)))
      .catch(() => setRate(true));
  }, [liste]);

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6 }}>
        <Titre>Ajouter une animation</Titre>
        <Bouton petit onClick={annuler}>
          Annuler
        </Bouton>
      </div>
      <Note>
        Passe la souris sur une image pour voir l'animation. Elle sera placée là où la lecture est arrêtée ({sec(tSource)}), puis tu règles son texte et son moment.
        {!images && !rate ? " Les aperçus se préparent sur ta vidéo (environ une minute la première fois)." : ""}
      </Note>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(104px, 1fr))", gap: 12 }}>
        {CATALOGUE.map((a, i) => (
          <CarteApercu key={a.id} modele={a} image={images?.[a.id]} rate={rate} inputProps={{ style: styleBase, effets: liste[i].effets, musique: null }} debut={debut(a)} onClick={() => choisir(a)} />
        ))}
      </div>
    </div>
  );
};

const CarteApercu: React.FC<{ modele: Modele; image?: string; rate: boolean; inputProps: { style: Style; effets: Effets; musique: null }; debut: number; onClick: () => void }> = ({ modele, image, rate, inputProps, debut, onClick }) => {
  const [survol, setSurvol] = useState(false);
  const total = Math.max(1, Math.round(inputProps.effets.duree * FPS));
  const de = Math.max(0, Math.round((debut - 0.2) * FPS));
  const a = Math.min(total - 1, Math.round((debut + modele.boucle) * FPS));
  return (
    <div role="button" onClick={onClick} onMouseEnter={() => setSurvol(true)} onMouseLeave={() => setSurvol(false)} style={{ cursor: "pointer", minWidth: 0 }}>
      <div
        style={{
          position: "relative",
          aspectRatio: "9 / 16",
          borderRadius: 12,
          overflow: "hidden",
          background: C.latte,
          boxShadow: survol ? `0 0 0 2px ${C.jaune}, 0 0 0 3.5px ${C.chocolat}, 0 10px 24px color-mix(in srgb, var(--fonce) 25%, transparent)` : `0 0 0 1px ${C.ligne}, 0 4px 12px color-mix(in srgb, var(--fonce) 12%, transparent)`,
          transform: survol ? "translateY(-2px)" : "none",
          transition: "transform .2s, box-shadow .2s",
        }}
      >
        {image ? <img src={`/${image}`} alt={modele.nom} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} /> : null}
        {!image ? (
          <div className="attente" style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10.5, color: C.discret, textAlign: "center", padding: 8 }}>
            {rate ? "Aperçu indisponible" : "Préparation…"}
          </div>
        ) : null}
        {survol ? (
          <div style={{ position: "absolute", inset: 0 }}>
            <Player component={Signature} inputProps={inputProps} durationInFrames={total} compositionWidth={1080} compositionHeight={1920} fps={FPS} inFrame={de} outFrame={Math.max(de + 1, a)} initialFrame={de} autoPlay loop initiallyMuted acknowledgeRemotionLicense style={{ width: "100%", height: "100%" }} />
          </div>
        ) : null}
      </div>
      <div style={{ fontSize: 12.5, fontWeight: 600, color: C.texte, marginTop: 7, lineHeight: 1.25 }}>{modele.nom}</div>
      <div style={{ fontSize: 11, color: C.discret, marginTop: 2, lineHeight: 1.3 }}>{modele.description}</div>
    </div>
  );
};

const OngletAnimations: React.FC<{ effets: Effets; styleBase: Style; selection: Selection; setSelection: (s: Selection) => void; setEffets: (f: (e: Effets) => Effets) => void; tSource: number; allerA: (t: number) => void }> = ({
  effets,
  styleBase,
  selection,
  setSelection,
  setEffets,
  tSource,
  allerA,
}) => {
  const [ajout, setAjout] = useState(false);
  const liste = listeAnimations(effets);
  const types = new Set(liste.map((a) => a.nom)).size;

  if (selection) return <FormulaireAnimation effets={effets} selection={selection} setEffets={setEffets} tSource={tSource} retour={() => setSelection(null)} />;

  if (ajout)
    return (
      <MenuAjout
        effets={effets}
        styleBase={styleBase}
        tSource={tSource}
        annuler={() => setAjout(false)}
        choisir={(a) => {
          const creer = a.creer(tSource);
          setEffets(creer);
          setAjout(false);
          const n = creer(effets);
          const cible = listeAnimations(n).find((x) => !liste.some((y) => y.sel.genre === x.sel.genre && y.sel.index === x.sel.index) || (a.id === "accroche" && x.sel.genre === "accroche"));
          if (cible) setSelection(cible.sel);
        }}
      />
    );

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, gap: 10 }}>
        <div style={{ fontSize: 12, color: types > 4 ? "#E8A598" : C.discret }}>
          {liste.length} animation{liste.length > 1 ? "s" : ""} · {types} type{types > 1 ? "s" : ""}
          {types > 4 ? " · c'est beaucoup, garde-en 3 ou 4" : ""}
        </div>
        <Bouton principal petit onClick={() => setAjout(true)}>
          Ajouter
        </Bouton>
      </div>
      {liste.length === 0 ? <Note>Aucune animation pour l'instant.</Note> : null}
      {liste.map((a, k) => (
        <div key={k} onClick={() => (setSelection(a.sel), allerA(a.start))} style={{ display: "grid", gridTemplateColumns: "60px 1fr auto", alignItems: "center", gap: 12, padding: "11px 0", borderBottom: `1px solid ${C.ligne}`, cursor: "pointer" }}>
          <div style={{ fontSize: 11.5, color: C.discret, fontVariantNumeric: "tabular-nums" }}>{chronoFin(a.start)}</div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 13.5, color: C.texte }}>{a.nom}</div>
            {a.detail ? <div style={{ fontSize: 12, color: C.discret, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{a.detail}</div> : null}
          </div>
          <div style={{ fontSize: 16, color: C.discret }}>›</div>
        </div>
      ))}
    </div>
  );
};

const ICONES = ["etoile", "scintillement", "check", "eclair", "coeur", "bulle", "lecture"];

const FormulaireAnimation: React.FC<{ effets: Effets; selection: NonNullable<Selection>; setEffets: (f: (e: Effets) => Effets) => void; tSource: number; retour: () => void }> = ({ effets, selection, setEffets, tSource, retour }) => {
  const { genre, index } = selection;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const element: any = genre === "accroche" ? effets.accroche : (effets[genre] as any[] | undefined)?.[index];
  if (!element) return <Bouton onClick={retour}>← Retour</Bouton>;

  const maj = (patch: Record<string, unknown>) =>
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    setEffets((e) => (genre === "accroche" ? { ...e, accroche: { ...e.accroche!, ...patch } } : { ...e, [genre]: (e[genre] as any[]).map((x, i) => (i === index ? { ...x, ...patch } : x)) }));
  const supprimer = () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    setEffets((e) => (genre === "accroche" ? { ...e, accroche: undefined } : { ...e, [genre]: (e[genre] as any[]).filter((_, i) => i !== index) }));
    retour();
  };
  const nom = listeAnimations(effets).find((a) => a.sel.genre === genre && a.sel.index === index)?.nom ?? "";
  const Moment = ({ cle, label }: { cle: "start" | "end" | "at"; label: string }) => (
    <Champ label={label}>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <Nombre valeur={element[cle]} onChange={(v) => maj({ [cle]: v })} />
        <Bouton petit onClick={() => maj({ [cle]: Math.round(tSource * 100) / 100 })} titre="Prend le moment où la lecture est arrêtée">
          Caler sur la lecture
        </Bouton>
      </div>
    </Champ>
  );

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
        <Bouton petit onClick={retour}>
          ← Toutes les animations
        </Bouton>
        <Bouton petit danger onClick={supprimer}>
          Supprimer
        </Bouton>
      </div>
      <Titre>{nom}</Titre>
      {genre === "transitions" ? (
        <Moment cle="at" label="Moment du raccord (s)" />
      ) : (
        <div style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>
          <Moment cle="start" label="Début (s)" />
          <Moment cle="end" label="Fin (s)" />
        </div>
      )}
      {genre === "accroche" ? (
        <>
          <Champ label="Sur-titre">
            <Texte valeur={element.surtitre} onChange={(v) => maj({ surtitre: v })} />
          </Champ>
          <Champ label="Titre" aide="Un mot entre *étoiles* s'écrit dans ta police d'accent, en italique. Le point final prend ta couleur d'accent.">
            <Texte valeur={element.titre} onChange={(v) => maj({ titre: v })} />
          </Champ>
        </>
      ) : null}
      {genre === "titres" ? (
        <>
          <Champ label="Phrase" aide="Un mot entre *étoiles* s'écrit dans ta police d'accent, en italique. Le point final prend ta couleur d'accent.">
            <Texte long valeur={element.texte} onChange={(v) => maj({ texte: v })} />
          </Champ>
          <Champ label="Fond">
            <div style={{ display: "flex", gap: 8 }}>
              <Bouton actif={(element.fond ?? "blanc") === "blanc"} onClick={() => maj({ fond: "blanc" })}>
                Pleine page blanche
              </Bouton>
              <Bouton actif={element.fond === "flou"} onClick={() => maj({ fond: "flou" })}>
                Visage flouté 3D
              </Bouton>
            </div>
          </Champ>
        </>
      ) : null}
      {genre === "icones" ? (
        <>
          <Champ label="Icône">
            <select value={element.icone} onChange={(e) => maj({ icone: e.target.value })} style={styleSaisie}>
              {ICONES.map((i) => (
                <option key={i} style={{ color: "#000" }}>
                  {i}
                </option>
              ))}
            </select>
          </Champ>
          <Champ label="Position horizontale">
            <Curseur min={0.1} max={0.9} pas={0.01} valeur={element.x} onChange={(v) => maj({ x: v })} />
          </Champ>
          <Champ label="Position verticale">
            <Curseur min={0.08} max={0.9} pas={0.01} valeur={element.y} onChange={(v) => maj({ y: v })} />
          </Champ>
        </>
      ) : null}
      {genre === "chiffres" ? (
        <>
          <ChampsChiffre element={element} maj={maj} />
          <Champ label="Position verticale">
            <Curseur min={0.08} max={0.9} pas={0.01} valeur={element.y ?? 0.3} onChange={(v) => maj({ y: v })} />
          </Champ>
        </>
      ) : null}
      {genre === "cartes" && element.type === "chat" ? (
        <>
          <Champ label="Assistant">
            <Texte valeur={element.assistant ?? "Claude"} onChange={(v) => maj({ assistant: v })} />
          </Champ>
          <Champ label="Ton message (il se tape tout seul)">
            <Texte valeur={element.message} onChange={(v) => maj({ message: v })} />
          </Champ>
          <Champ label="La réponse">
            <Texte long valeur={element.reponse} onChange={(v) => maj({ reponse: v })} />
          </Champ>
        </>
      ) : null}
      {genre === "cartes" && element.type === "chiffre" ? <ChampsChiffre element={element} maj={maj} /> : null}
      {genre === "cartes" && (element.type === "checklist" || element.type === "entonnoir") ? (
        <Champ label="Titre">
          <Texte valeur={element.titre ?? ""} onChange={(v) => maj({ titre: v })} />
        </Champ>
      ) : null}
      {genre === "cartes" && element.type === "checklist" ? (
        <Champ label="Les cases" aide="« Cocher ici » : la case se coche au moment où la lecture est arrêtée (cale-la sur le mot que tu dis).">
          {element.items.map((it: { texte: string; at: number }, i: number) => (
            <div key={i} style={{ display: "flex", gap: 8, marginBottom: 8, alignItems: "center", flexWrap: "wrap" }}>
              <div style={{ flex: "1 1 150px" }}>
                <Texte valeur={it.texte} onChange={(v) => maj({ items: element.items.map((x: object, j: number) => (j === i ? { ...x, texte: v } : x)) })} />
              </div>
              <Nombre valeur={it.at} onChange={(v) => maj({ items: element.items.map((x: object, j: number) => (j === i ? { ...x, at: v } : x)) })} />
              <Bouton petit onClick={() => maj({ items: element.items.map((x: object, j: number) => (j === i ? { ...x, at: Math.round(tSource * 100) / 100 } : x)) })}>
                Cocher ici
              </Bouton>
              <Bouton petit danger onClick={() => maj({ items: element.items.filter((_: object, j: number) => j !== i) })}>
                Retirer
              </Bouton>
            </div>
          ))}
          <Bouton petit onClick={() => maj({ items: [...element.items, { texte: "Nouvelle case", at: Math.round(tSource * 100) / 100 }] })}>
            Ajouter une case
          </Bouton>
        </Champ>
      ) : null}
      {genre === "cartes" && element.type === "entonnoir" ? (
        <Champ label="Les étapes, de la plus large à la plus étroite">
          {element.etapes.map((et: { label: string; valeur: string }, i: number) => (
            <div key={i} style={{ display: "flex", gap: 8, marginBottom: 8 }}>
              <Texte valeur={et.label} onChange={(v) => maj({ etapes: element.etapes.map((x: object, j: number) => (j === i ? { ...x, label: v } : x)) })} />
              <div style={{ width: 110 }}>
                <Texte valeur={et.valeur} onChange={(v) => maj({ etapes: element.etapes.map((x: object, j: number) => (j === i ? { ...x, valeur: v } : x)) })} />
              </div>
              <Bouton petit danger onClick={() => maj({ etapes: element.etapes.filter((_: object, j: number) => j !== i) })}>
                Retirer
              </Bouton>
            </div>
          ))}
          <Bouton petit onClick={() => maj({ etapes: [...element.etapes, { label: "Étape", valeur: "0" }] })}>
            Ajouter une étape
          </Bouton>
        </Champ>
      ) : null}
    </div>
  );
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ChampsChiffre: React.FC<{ element: any; maj: (p: Record<string, unknown>) => void }> = ({ element, maj }) => (
  <>
    <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
      <Champ label="Avant">
        <div style={{ width: 80 }}>
          <Texte valeur={element.prefixe ?? ""} onChange={(v) => maj({ prefixe: v })} />
        </div>
      </Champ>
      <Champ label="Valeur">
        <Nombre valeur={element.valeur} pas={1} onChange={(v) => maj({ valeur: v })} />
      </Champ>
      <Champ label="Après">
        <div style={{ width: 80 }}>
          <Texte valeur={element.suffixe ?? ""} onChange={(v) => maj({ suffixe: v })} />
        </div>
      </Champ>
    </div>
    <Champ label="Légende sous le chiffre">
      <Texte valeur={element.label ?? ""} onChange={(v) => maj({ label: v })} />
    </Champ>
  </>
);

// ------------------------------------------------------------------ onglet Sous-titres

const PoigneeSousTitres: React.FC<{ style: Style; onDeplacer: (x: number, y: number) => void }> = ({ style, onDeplacer }) => {
  const zone = useRef<HTMLDivElement>(null);
  const [glisse, setGlisse] = useState(false);
  const x = style.sousTitres.x ?? 0.5;
  const y = style.sousTitres.hauteur;
  // seul le cadre capte la souris : la vidéo reste cliquable
  const bouger = (e: React.PointerEvent) => {
    if (!glisse || !zone.current) return;
    const r = zone.current.getBoundingClientRect();
    const nx = Math.min(0.85, Math.max(0.15, (e.clientX - r.left) / r.width));
    const ny = Math.min(0.9, Math.max(0.08, (e.clientY - r.top) / r.height));
    onDeplacer(Math.abs(nx - 0.5) < 0.03 ? 0.5 : Math.round(nx * 1000) / 1000, Math.round(ny * 1000) / 1000);
  };
  return (
    <div ref={zone} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <div
        onPointerDown={(e) => (setGlisse(true), e.currentTarget.setPointerCapture(e.pointerId))}
        onPointerMove={bouger}
        onPointerUp={() => setGlisse(false)}
        style={{
          position: "absolute",
          left: `${x * 100}%`,
          top: `${y * 100}%`,
          translate: "-50% -50%",
          width: `${62 * (style.sousTitres.taille ?? 1)}%`,
          padding: "9px 0",
          border: `1px dashed ${C.jaune}`,
          borderRadius: 8,
          background: "color-mix(in srgb, var(--accent) 10%, transparent)",
          color: C.jaune,
          textAlign: "center",
          fontSize: 10.5,
          fontWeight: 600,
          letterSpacing: ".12em",
          textTransform: "uppercase",
          cursor: glisse ? "grabbing" : "grab",
          touchAction: "none",
          userSelect: "none",
          pointerEvents: "auto",
        }}
      >
        Glisser
      </div>
    </div>
  );
};

const OngletSousTitres: React.FC<{ style: Style; majStyle: (c: string[], v: unknown) => void }> = ({ style, majStyle }) => (
  <div>
    <Note>Attrape le cadre en pointillés dans l'aperçu et glisse-le où tu veux. Il se recentre tout seul près du milieu.</Note>
    <Champ label={`Taille · ${Math.round((style.sousTitres.taille ?? 1) * 100)} %`}>
      <Curseur min={0.6} max={1.5} pas={0.05} valeur={style.sousTitres.taille ?? 1} onChange={(v) => majStyle(["sousTitres", "taille"], v)} />
    </Champ>
    <Champ label={`Mots par sous-titre · ${style.sousTitres.motsParBloc} au maximum`} aide="Un sous-titre change aussi après chaque mot fort, et là où tu as mis « Ligne » dans le script.">
      <Curseur min={2} max={8} pas={1} valeur={style.sousTitres.motsParBloc} onChange={(v) => majStyle(["sousTitres", "motsParBloc"], v)} />
    </Champ>
    <Bouton onClick={() => (majStyle(["sousTitres", "x"], 0.5), majStyle(["sousTitres", "hauteur"], 0.64), majStyle(["sousTitres", "taille"], 1))}>Revenir à la position d'origine</Bouton>
  </div>
);

// ------------------------------------------------------------------ onglet Son

// Écoute d'un bruitage de la bibliothèque (un seul à la fois).
let ecoute: HTMLAudioElement | null = null;
const ecouter = (son: string, volume: number) => {
  ecoute?.pause();
  ecoute = new Audio(`/${srcBruitage(son)}`);
  ecoute.volume = Math.min(1, volume);
  ecoute.play().catch(() => undefined);
};
const ajouterBruitage = (e: Effets, son: string, at: number): Effets => ({
  ...e,
  bruitages: [...(e.bruitages ?? []), { son, at: Math.round(at * 1000) / 1000 }].sort((x, y) => x.at - y.at),
});

const OngletSon: React.FC<{ style: Style; majStyle: (c: string[], v: unknown) => void; effets: Effets; setEffets: (f: (e: Effets) => Effets) => void; tSource: number; allerA: (t: number) => void }> = ({ style, majStyle, effets, setEffets, tSource, allerA }) => (
  <div>
    <div style={{ ...PETITES_CAPITALES, marginBottom: 6 }}>Bibliothèque de bruitages</div>
    <Note>Glisse un son sur la frise, à l'endroit voulu. Ou clique sur + pour le poser là où la lecture est arrêtée.</Note>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 8, marginBottom: 22 }}>
      {Object.entries(BRUITAGES).map(([id, b]) => (
        <div
          key={id}
          draggable
          onDragStart={(ev) => {
            ev.dataTransfer.setData("text/plain", `flow-son:${id}`);
            ev.dataTransfer.effectAllowed = "copy";
          }}
          style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 8px", borderRadius: 12, background: C.saisie, border: `1px solid ${C.ligne}`, cursor: "grab", userSelect: "none" }}
        >
          <button onClick={() => ecouter(id, style.sons.volume)} title="Écouter" style={{ width: 26, height: 26, borderRadius: 13, border: "none", background: C.chocolat, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <svg width="9" height="9" viewBox="0 0 12 12"><path d="M3 1.3l7.5 4.7L3 10.7z" fill={C.jaune} /></svg>
          </button>
          <span style={{ flex: 1, fontSize: 13, color: C.texte }}>{b.nom}</span>
          <button onClick={() => setEffets((e) => ajouterBruitage(e, id, tSource))} title={`Poser à ${sec(tSource)}`} style={{ width: 24, height: 24, borderRadius: 12, border: `1px solid ${C.ligneForte}`, background: "transparent", color: C.texte, fontSize: 15, lineHeight: 1, flexShrink: 0 }}>
            +
          </button>
        </div>
      ))}
    </div>
    {effets.bruitages?.length ? (
      <>
        <div style={{ ...PETITES_CAPITALES, marginBottom: 2 }}>Posés dans la vidéo</div>
        <div style={{ marginBottom: 22 }}>
          {effets.bruitages.map((b, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderBottom: `1px solid ${C.ligne}` }}>
              <span style={{ width: 10, height: 10, borderRadius: 5, background: C.jaune, border: `1px solid ${C.chocolat}` }} />
              <span onClick={() => allerA(b.at)} style={{ flex: 1, fontSize: 13.5, cursor: "pointer" }}>{BRUITAGES[b.son]?.nom ?? b.son}</span>
              <span style={{ fontSize: 12, color: C.discret, fontVariantNumeric: "tabular-nums" }}>{sec(b.at)}</span>
              <Bouton petit danger onClick={() => setEffets((e) => ({ ...e, bruitages: (e.bruitages ?? []).filter((_, k) => k !== i) }))}>Retirer</Bouton>
            </div>
          ))}
        </div>
      </>
    ) : null}
    <div style={{ ...PETITES_CAPITALES, marginBottom: 2 }}>Sons automatiques</div>
    <Interrupteur label="Bruitages des animations" valeur={style.sons.actifs} onChange={(v) => majStyle(["sons", "actifs"], v)} aide="Un son discret sur chaque animation." />
    <div style={{ padding: "16px 0 22px" }}>
      <Champ label={`Volume des bruitages · ${Math.round(style.sons.volume * 100)} %`}>
        <Curseur min={0} max={1.5} pas={0.05} valeur={style.sons.volume} onChange={(v) => majStyle(["sons", "volume"], v)} />
      </Champ>
    </div>
    <div style={{ ...PETITES_CAPITALES, marginBottom: 2 }}>Caméra</div>
    <Interrupteur label="Recadrage à chaque coupe" valeur={style.camera.recadrageAChaqueCoupe} onChange={(v) => majStyle(["camera", "recadrageAChaqueCoupe"], v)} aide="Le cadrage change légèrement à chaque raccord." />
    <Interrupteur label="Lente avancée" valeur={style.camera.avanceLente} onChange={(v) => majStyle(["camera", "avanceLente"], v)} aide="La caméra s'approche doucement pendant chaque plan." />
  </div>
);

// ------------------------------------------------------------------ onglet Publier

const proposerLegende = (e: Effets, hashtags: string[]) => {
  const gardes = e.mots.filter((m) => !m.supprime);
  const phrases = (e.texte ?? gardes.map((m) => m.text).join(" ")).replace(/[[\]_]/g, "").split(/(?<=[.!?…])\s+/);
  const accroche = e.accroche ? sansEtoiles(e.accroche.titre) : (phrases[0] ?? "");
  const points = [...(e.cartes ?? []).flatMap((c) => (c.type === "checklist" ? c.items.map((i) => i.texte) : [])), ...(e.titres ?? []).map((t) => sansEtoiles(t.texte))].slice(0, 4);
  const motCta = [...gardes].reverse().find((m) => m.souligne)?.text ?? gardes.find((m, i) => /^comment/i.test(gardes[i - 1]?.text ?? "") && i)?.text ?? "INFO";
  // hashtags : les mots forts qui veulent dire quelque chose (pas « vous », pas de doublon avec les hashtags de base)
  const base = hashtags;
  const vides = new Set(["vous", "nous", "moi", "toi", "elle", "lui", "tout", "rien", "fait", "faire", "plus", "aussi", "egalement"]);
  const cles = [...new Set(gardes.filter((m) => m.motCle).map((m) => m.text.toLowerCase().normalize("NFD").replace(/[^a-z]/g, "")))]
    .filter((c) => c.length >= 5 && !vides.has(c) && !base.includes(`#${c}`))
    .slice(0, 4);
  return [
    accroche,
    "",
    ...(points.length ? points.map((p) => `→ ${p}`) : [phrases.slice(1, 3).join(" ")]),
    "",
    `Commente « ${motCta.toUpperCase()} » et je t'envoie tout en DM.`,
    "",
    [...base, ...cles.map((c) => `#${c}`)].join(" "),
  ].join("\n");
};

const OngletPublier: React.FC<{ effets: Effets; style: Style; setEffets: (f: (e: Effets) => Effets) => void }> = ({ effets, style, setEffets }) => {
  const [copie, setCopie] = useState(false);
  const legende = effets.legende ?? "";
  return (
    <div>
      <Titre>Légende Instagram</Titre>
      <Note>Une proposition à partir de ton script et de ton appel à l'action (le mot surligné). Retouche-la librement : elle est enregistrée avec la vidéo.</Note>
      <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
        <Bouton onClick={() => setEffets((e) => ({ ...e, legende: proposerLegende(e, style.hashtags ?? []) }))}>{legende ? "Nouvelle proposition" : "Proposer une légende"}</Bouton>
        {legende ? (
          <Bouton principal onClick={() => navigator.clipboard.writeText(legende).then(() => (setCopie(true), setTimeout(() => setCopie(false), 1500)))}>
            {copie ? "Copiée" : "Copier"}
          </Bouton>
        ) : null}
      </div>
      <textarea value={legende} onChange={(e) => setEffets((x) => ({ ...x, legende: e.target.value }))} rows={14} placeholder="Ta légende apparaîtra ici." style={{ ...styleSaisie, resize: "vertical", lineHeight: 1.6 }} />
      <div style={{ fontSize: 11.5, color: C.discret, marginTop: 6, fontVariantNumeric: "tabular-nums" }}>{legende.length} / 2 200 caractères</div>
    </div>
  );
};

// ------------------------------------------------------------------ frise du temps

// Une couleur par famille, rappelée dans les bulles sous la frise.
const PISTES = [
  { id: "soustitres", nom: "Sous-titres", couleur: "var(--fonce)", bord: "var(--fonce)" },
  { id: "animations", nom: "Animations", couleur: "var(--secondaire)", bord: "var(--secondaire)" },
  { id: "plansblancs", nom: "Plans blancs", couleur: "#FFFFFF", bord: "var(--fonce)" },
  { id: "sons", nom: "Sons", couleur: "var(--accent)", bord: "var(--fonce)" },
] as const;

// Graduations : un repère chiffré tous les `pas` (au moins 56 px d'écart), des traits fins entre les deux.
const PAS_CHIFFRES = [0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 60];
const PAS_TRAITS = [1 / FPS, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10];
const graduation = (t: number, pas: number) => (t >= 60 ? chrono(t) : `${pas < 1 ? t.toFixed(1).replace(".", ",") : Math.round(t)} s`);
const LIBELLES = 74; // colonne des noms de pistes
const HAUTEURS = { regle: 20, video: 40, piste: 20, sons: 22 };

const Frise: React.FC<{ effets: Effets; style: Style; h: ReturnType<typeof horloge>; vignettes: Vignettes; tSortie: number; lecture: boolean; selection: Selection; setEffets: (f: (e: Effets) => Effets) => void; onAller: (o: number) => void; onChoisir: (s: Selection) => void }> = ({ effets, style, h, vignettes, tSortie, lecture, selection, setEffets, onAller, onChoisir }) => {
  const defile = useRef<HTMLDivElement>(null);
  const zone = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(800);
  const [zoom, setZoom] = useState(1);
  const [sonChoisi, setSonChoisi] = useState<number | null>(null);
  const [survol, setSurvol] = useState<number | null>(null); // position (s) d'un bruitage qu'on glisse depuis la bibliothèque
  const D_ = Math.max(0.1, h.duree);
  const pxs = (visible / D_) * zoom; // pixels par seconde
  const largeur = D_ * pxs;
  const px = (o: number) => Math.min(D_, Math.max(0, o)) * pxs;
  const anims = listeAnimations(effets);
  const gardes = effets.mots.filter((m) => !m.supprime);
  const blocsST = blocs(gardes, style.sousTitres.motsParBloc);
  const sons = style.sons.actifs ? evenementsSonores(h.final, style).filter((e) => style.sons[e.son]) : [];
  const estPlanBlanc = (a: (typeof anims)[number]) => a.sel.genre === "titres" && (effets.titres?.[a.sel.index]?.fond ?? style.grandsTitres.fond) === "blanc";
  const tempsSouris = (clientX: number) => {
    const r = zone.current!.getBoundingClientRect();
    return Math.min(D_, Math.max(0, (clientX - r.left) / pxs));
  };

  // largeur visible mesurée : à zoom 1, toute la vidéo tient dans la frise
  useEffect(() => {
    const el = defile.current;
    if (!el) return;
    const o = new ResizeObserver(() => setVisible(el.clientWidth));
    o.observe(el);
    setVisible(el.clientWidth);
    return () => o.disconnect();
  }, []);
  // zoom au trackpad (pincer) ou ⌘ + molette, centré sous la souris
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  useEffect(() => {
    const el = defile.current;
    if (!el) return;
    const roue = (ev: WheelEvent) => {
      if (!(ev.ctrlKey || ev.metaKey)) return;
      ev.preventDefault();
      const r = el.getBoundingClientRect();
      const avant = zoomRef.current;
      const apres = Math.min(16, Math.max(1, avant * Math.exp(-ev.deltaY * 0.01)));
      const x = ev.clientX - r.left;
      const tSouris = (el.scrollLeft + x) / avant;
      setZoom(apres);
      requestAnimationFrame(() => (el.scrollLeft = tSouris * apres - x));
    };
    el.addEventListener("wheel", roue, { passive: false });
    return () => el.removeEventListener("wheel", roue);
  }, []);
  // pendant la lecture, la frise suit la tête de lecture
  useEffect(() => {
    const el = defile.current;
    if (!el || !lecture || zoom <= 1) return;
    const x = px(tSortie);
    if (x > el.scrollLeft + el.clientWidth - 40 || x < el.scrollLeft) el.scrollLeft = x - el.clientWidth * 0.15;
  });
  // touche Effacer : retire le bruitage choisi
  useEffect(() => {
    if (sonChoisi === null) return;
    const touche = (ev: KeyboardEvent) => {
      const cible = ev.target as HTMLElement;
      if (cible.tagName === "INPUT" || cible.tagName === "TEXTAREA") return;
      if (ev.key === "Backspace" || ev.key === "Delete") {
        ev.preventDefault();
        setEffets((e) => ({ ...e, bruitages: (e.bruitages ?? []).filter((_, k) => k !== sonChoisi) }));
        setSonChoisi(null);
      }
      if (ev.key === "Escape") setSonChoisi(null);
    };
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, [sonChoisi, setEffets]);

  const pasChiffres = PAS_CHIFFRES.find((p) => p * pxs >= 56) ?? 60;
  const pasTraits = PAS_TRAITS.find((p) => p * pxs >= 7 && pasChiffres / p >= 2 - 1e-9) ?? pasChiffres;
  const traits = Array.from({ length: Math.floor(D_ / pasTraits + 1e-6) + 1 }, (_, i) => i * pasTraits);
  const chiffres = Array.from({ length: Math.floor(D_ / pasChiffres + 1e-6) + 1 }, (_, i) => i * pasChiffres);

  // bande d'images : une vignette par case, prise au bon moment de la vidéo (les passages coupés disparaissent)
  const caseL = vignettes ? (HAUTEURS.video * vignettes.l) / vignettes.h : 22;
  const cases = vignettes ? Array.from({ length: Math.ceil(largeur / caseL) }, (_, i) => i * caseL) : [];

  const barre = (cle: string, debut: number, fin: number, p: (typeof PISTES)[number], choisi: boolean, titre: string, texte: string, onClick?: () => void) => {
    const l = Math.max(6, px(fin) - px(debut) - 2);
    const fonce = p.couleur === "var(--fonce)" || p.couleur === "var(--secondaire)";
    return (
      <div
        key={cle}
        title={titre}
        onClick={onClick ? (e) => (e.stopPropagation(), onClick()) : undefined}
        style={{
          position: "absolute",
          top: 2,
          height: HAUTEURS.piste - 4,
          left: px(debut),
          width: l,
          borderRadius: 5,
          background: p.couleur,
          border: p.couleur === p.bord ? "none" : `1px solid ${p.bord}`,
          boxShadow: choisi ? `0 0 0 2px ${C.fond}, 0 0 0 3.5px ${C.chocolat}` : "none",
          cursor: onClick ? "pointer" : undefined,
          color: fonce ? C.latte : C.chocolat,
          fontSize: 9.5,
          lineHeight: `${HAUTEURS.piste - 4}px`,
          padding: l > 24 ? "0 5px" : 0,
          overflow: "hidden",
          whiteSpace: "nowrap",
          textOverflow: "ellipsis",
          boxSizing: "border-box",
        }}
      >
        {l > 24 ? texte : null}
      </div>
    );
  };

  // déplacer un bruitage posé à la main : on le tient et on glisse
  const tenirSon = (i: number, ev: React.PointerEvent) => {
    ev.stopPropagation();
    setSonChoisi(i);
    const el = ev.currentTarget as HTMLElement;
    el.setPointerCapture(ev.pointerId);
    const depart = ev.clientX;
    const o0 = h.versSortie(effets.bruitages![i].at);
    const bouger = (m: PointerEvent) => {
      const o = Math.min(D_, Math.max(0, o0 + (m.clientX - depart) / pxs));
      setEffets((e) => ({ ...e, bruitages: (e.bruitages ?? []).map((b, k) => (k === i ? { ...b, at: Math.round(h.versSource(o) * 1000) / 1000 } : b)) }));
    };
    const lacher = () => {
      el.removeEventListener("pointermove", bouger);
      el.removeEventListener("pointerup", lacher);
    };
    el.addEventListener("pointermove", bouger);
    el.addEventListener("pointerup", lacher);
  };
  const sonGlisse = (ev: React.DragEvent) => ev.dataTransfer.types.includes("text/plain");

  const libelle = (nom: string, hauteur: number) => (
    <div style={{ height: hauteur, display: "flex", alignItems: "center", fontSize: 10.5, fontWeight: 600, color: C.doux, whiteSpace: "nowrap" }}>{nom}</div>
  );

  return (
    <div>
    <Incline max={1.2}>
    <Lumiere rayon={18}>
    <div style={{ ...VERRE, color: C.texte, borderRadius: 18, padding: "10px 14px 10px 16px", display: "flex" }}>
      {/* noms des pistes */}
      <div style={{ width: LIBELLES, flexShrink: 0 }}>
        <div style={{ height: HAUTEURS.regle }} />
        {libelle("Vidéo", HAUTEURS.video + 4)}
        {libelle("Sous-titres", HAUTEURS.piste)}
        {libelle("Animations", HAUTEURS.piste)}
        {libelle("Plans blancs", HAUTEURS.piste)}
        {libelle("Sons", HAUTEURS.sons)}
      </div>
      <div ref={defile} style={{ flex: 1, minWidth: 0, overflowX: zoom > 1 ? "auto" : "hidden", overflowY: "hidden", scrollbarWidth: "thin" }}>
        <div
          ref={zone}
          onClick={(e) => (setSonChoisi(null), onAller(tempsSouris(e.clientX)))}
          onDragOver={(e) => {
            if (!sonGlisse(e)) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = "copy";
            setSurvol(tempsSouris(e.clientX));
          }}
          onDragLeave={() => setSurvol(null)}
          onDrop={(e) => {
            const d = e.dataTransfer.getData("text/plain");
            setSurvol(null);
            if (!d.startsWith("flow-son:")) return;
            e.preventDefault();
            const son = d.slice("flow-son:".length);
            if (!BRUITAGES[son]) return;
            const at = h.versSource(tempsSouris(e.clientX));
            setEffets((x) => ajouterBruitage(x, son, at));
          }}
          style={{ position: "relative", width: largeur, cursor: "pointer" }}
        >
          {/* règle */}
          <div style={{ position: "relative", height: HAUTEURS.regle }}>
            <svg width={largeur} height={HAUTEURS.regle} style={{ position: "absolute", inset: 0 }}>
              {traits.map((t) => {
                const fort = Math.abs(t / pasChiffres - Math.round(t / pasChiffres)) < 1e-6;
                return <line key={t} x1={px(t) + 0.5} x2={px(t) + 0.5} y1={fort ? 9 : 14} y2={HAUTEURS.regle} stroke={fort ? C.ligneForte : C.ligne} strokeWidth={1} />;
              })}
            </svg>
            {chiffres.map((t) => (
              <div key={t} style={{ position: "absolute", top: -1, left: px(t) + 3, fontSize: 9.5, color: C.discret, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
                {graduation(t, pasChiffres)}
              </div>
            ))}
          </div>
          {/* vidéo : la bande d'images défile avec le montage */}
          <div style={{ position: "relative", height: HAUTEURS.video, margin: "2px 0", borderRadius: 7, overflow: "hidden", background: C.latte }}>
            {vignettes
              ? cases.map((x) => {
                  const k = Math.min(vignettes.n - 1, Math.max(0, Math.round(h.versSource((x + caseL / 2) / pxs) / vignettes.pas)));
                  return <div key={x} style={{ position: "absolute", left: x, top: 0, width: caseL, height: HAUTEURS.video, backgroundImage: `url(/${vignettes.src})`, backgroundSize: `${vignettes.n * caseL}px ${HAUTEURS.video}px`, backgroundPosition: `${-k * caseL}px 0` }} />;
                })
              : null}
            {/* raccords du montage */}
            {h.morceaux.slice(1).map((m, i) => (
              <div key={i} style={{ position: "absolute", top: 0, bottom: 0, left: px(m.sortie) - 1, width: 2, background: C.fond }} />
            ))}
          </div>
          {/* sous-titres */}
          <div style={{ position: "relative", height: HAUTEURS.piste }}>
            {blocsST.map((b, i) => {
              const texte = b.map((m) => m.text).join(" ");
              return barre(`st${i}`, h.versSortie(b[0].start), h.versSortie(b[b.length - 1].end), PISTES[0], false, texte, texte);
            })}
          </div>
          {/* animations (tout sauf les plans blancs) */}
          <div style={{ position: "relative", height: HAUTEURS.piste }}>
            {anims
              .filter((a) => !estPlanBlanc(a))
              .map((a, i) => {
                const debut = h.versSortie(a.start);
                const fin = a.sel.genre === "transitions" ? debut + 0.25 : h.versSortie(a.end);
                const choisi = selection?.genre === a.sel.genre && selection.index === a.sel.index;
                return barre(`an${i}`, debut, fin, PISTES[1], choisi, `${a.nom}${a.detail ? ` : ${a.detail}` : ""}`, a.detail || a.nom, () => (onChoisir(a.sel), onAller(debut)));
              })}
          </div>
          {/* plans blancs */}
          <div style={{ position: "relative", height: HAUTEURS.piste }}>
            {anims.filter(estPlanBlanc).map((a, i) => {
              const debut = h.versSortie(a.start);
              const choisi = selection?.genre === a.sel.genre && selection.index === a.sel.index;
              return barre(`pb${i}`, debut, h.versSortie(a.end), PISTES[2], choisi, `${a.nom} : ${a.detail}`, a.detail || a.nom, () => (onChoisir(a.sel), onAller(debut)));
            })}
          </div>
          {/* sons : petites pastilles pour les sons automatiques, étiquettes déplaçables pour ceux posés à la main */}
          <div style={{ position: "relative", height: HAUTEURS.sons, borderRadius: 6, background: survol !== null ? "color-mix(in srgb, var(--accent) 35%, transparent)" : "transparent", transition: "background .12s" }}>
            {sons.map((e, i) => (
              <div key={i} title={`Son automatique : ${BRUITAGES[e.son]?.nom ?? e.son}`} style={{ position: "absolute", top: 7, left: px(e.at) - 4, width: 8, height: 8, borderRadius: 4, background: PISTES[3].couleur, border: `1px solid ${PISTES[3].bord}`, opacity: 0.7 }} />
            ))}
            {(effets.bruitages ?? []).map((b, i) => {
              const choisi = sonChoisi === i;
              return (
                <div
                  key={`b${i}`}
                  title={`${BRUITAGES[b.son]?.nom ?? b.son} · glisse pour déplacer, Effacer pour retirer`}
                  onPointerDown={(ev) => tenirSon(i, ev)}
                  onClick={(ev) => ev.stopPropagation()}
                  style={{ position: "absolute", top: 2, left: px(h.versSortie(b.at)), height: HAUTEURS.sons - 4, display: "flex", alignItems: "center", gap: 4, padding: "0 6px 0 4px", borderRadius: "2px 9px 9px 2px", background: PISTES[3].couleur, border: `1px solid ${C.chocolat}`, boxShadow: choisi ? `0 0 0 2px ${C.fond}, 0 0 0 3.5px ${C.chocolat}` : "none", fontSize: 9.5, fontWeight: 600, color: C.chocolat, whiteSpace: "nowrap", cursor: "grab", touchAction: "none", zIndex: choisi ? 2 : 1 }}
                >
                  {BRUITAGES[b.son]?.nom ?? b.son}
                  {choisi ? (
                    <span
                      onPointerDown={(ev) => ev.stopPropagation()}
                      onClick={(ev) => (ev.stopPropagation(), setEffets((e) => ({ ...e, bruitages: (e.bruitages ?? []).filter((_, k) => k !== i) })), setSonChoisi(null))}
                      title="Retirer"
                      style={{ marginLeft: 2, fontSize: 11, lineHeight: 1, cursor: "pointer" }}
                    >
                      ×
                    </span>
                  ) : null}
                </div>
              );
            })}
          </div>
          {/* repère du bruitage qu'on est en train de glisser */}
          {survol !== null ? <div style={{ position: "absolute", top: HAUTEURS.regle, bottom: 0, left: px(survol), width: 2, marginLeft: -1, background: C.chocolat, opacity: 0.5, pointerEvents: "none" }} /> : null}
          {/* tête de lecture */}
          <div style={{ position: "absolute", top: 0, bottom: 0, left: px(tSortie), width: 1.5, marginLeft: -0.75, background: C.chocolat, pointerEvents: "none", zIndex: 3 }}>
            <div style={{ position: "absolute", top: 0, left: -18, width: 36, textAlign: "center", fontSize: 9.5, fontWeight: 600, color: C.chocolat, background: C.jaune, border: `1px solid ${C.chocolat}`, borderRadius: 4, padding: "1px 0", fontVariantNumeric: "tabular-nums" }}>{chronoFin(tSortie)}</div>
          </div>
        </div>
      </div>
    </div>
    </Lumiere>
    </Incline>
      {/* bulles sous la frise : une couleur = une chose ; à droite, le zoom */}
      <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap", alignItems: "center" }}>
        {PISTES.map((p) => (
          <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 7, padding: "5px 12px 5px 9px", borderRadius: 999, background: "linear-gradient(180deg, color-mix(in srgb, var(--clair) 22%, transparent), color-mix(in srgb, var(--clair) 8%, transparent))", border: "1px solid color-mix(in srgb, var(--clair) 38%, transparent)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.35), 0 0 18px color-mix(in srgb, var(--accent) 14%, transparent), 0 6px 16px rgba(0,0,0,0.25)", backdropFilter: "blur(12px)", fontSize: 11.5, fontWeight: 500, color: D.texte }}>
            <span style={{ width: 10, height: 10, borderRadius: 5, background: p.couleur === "var(--fonce)" ? "var(--tres-fonce)" : p.couleur, border: p.couleur === "var(--fonce)" ? `1px solid ${D.ligneForte}` : p.couleur === p.bord ? "none" : `1px solid ${p.bord}` }} />
            {p.nom}
          </div>
        ))}
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8, fontSize: 11.5, color: D.texte }}>
          <span style={{ opacity: 0.7 }}>Zoom</span>
          <button onClick={() => setZoom((z) => Math.max(1, z / 1.5))} title="Dézoomer" style={{ width: 22, height: 22, borderRadius: 11, border: `1px solid ${D.ligneForte}`, background: "transparent", color: D.texte, lineHeight: 1 }}>−</button>
          <input type="range" min={1} max={16} step={0.1} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} style={{ width: 110, accentColor: C.jaune }} />
          <button onClick={() => setZoom((z) => Math.min(16, z * 1.5))} title="Zoomer (ou pince le trackpad sur la frise)" style={{ width: 22, height: 22, borderRadius: 11, border: `1px solid ${D.ligneForte}`, background: "transparent", color: D.texte, lineHeight: 1 }}>+</button>
        </div>
      </div>
    </div>
  );
};

createRoot(document.getElementById("racine")!).render(<App />);
