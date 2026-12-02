// Page d'aperçus du studio, ouverte dans le panneau de droite pendant la création de la DA et du style :
// duos de polices, carrousels d'essai, planche de DA, styles de montage A / B / C, animations.
// Claude écrit la page dans .studio/apercus/pages/<nom>.json (outils/apercus.py page …) ; elle se met à jour toute seule.
// Les vidéos tournent en boucle (vrai moteur, comme dans l'éditeur) ; les images fixes sont rendues à la volée.
import { Player, Thumbnail } from "@remotion/player";
import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { DuosPolices, PlancheDA, SlideCarrousel } from "../src/apercus/Apercus";
import { Signature } from "../src/moteur/Signature";

const FPS = 30;
type Visuel = { composition: "DuosPolices" | "SlideCarrousel" | "PlancheDA" | "Signature"; props: Record<string, any>; boucle?: [number, number] };
type Bloc = { lettre?: string; nom?: string; lignes?: string[]; visuels: Visuel[]; large?: boolean };
type Page = { titre?: string; sousTitre?: string; question?: string; colonnes?: number; blocs?: Bloc[]; modifie?: number; attente?: boolean };

const TAILLES: Record<Visuel["composition"], (p: any) => [number, number]> = {
  DuosPolices: (p) => [1600, 140 + (p.duos?.length ?? 1) * 470],
  SlideCarrousel: () => [1080, 1350],
  PlancheDA: () => [1600, 2300],
  Signature: () => [1080, 1920],
};
const COMPOSANTS: Record<Visuel["composition"], React.FC<any>> = { DuosPolices, SlideCarrousel, PlancheDA, Signature };
const nomPage = new URLSearchParams(location.search).get("page") ?? "";

const Apercu: React.FC<{ v: Visuel }> = ({ v }) => {
  const [l, h] = TAILLES[v.composition](v.props);
  const commun = { component: COMPOSANTS[v.composition], inputProps: v.props, compositionWidth: l, compositionHeight: h, fps: FPS, style: { width: "100%", display: "block" } };
  if (v.composition !== "Signature") return <Thumbnail {...commun} durationInFrames={1} frameToDisplay={0} />;
  const duree = Math.max(1, Math.round((v.props.effets?.duree ?? 4) * FPS));
  const [a, b] = v.boucle ?? [0, v.props.effets?.duree ?? 4];
  return (
    <Player
      {...commun}
      durationInFrames={duree}
      inFrame={Math.round(a * FPS)}
      outFrame={Math.min(duree - 1, Math.max(Math.round(a * FPS) + 1, Math.round(b * FPS)))}
      autoPlay
      loop
      initiallyMuted
      controls={false}
      clickToPlay={false}
      acknowledgeRemotionLicense
    />
  );
};

const Carte: React.FC<{ bloc: Bloc }> = ({ bloc }) => (
  <article style={{ background: "#FFFFFF", color: "var(--fonce)", borderRadius: 20, padding: 16, display: "flex", flexDirection: "column", gap: 12, gridColumn: bloc.large ? "1 / -1" : undefined, boxShadow: "0 18px 40px rgba(0,0,0,0.25)" }}>
    {bloc.lettre || bloc.nom ? (
      <header style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {bloc.lettre ? (
          <span style={{ flexShrink: 0, width: 40, height: 40, borderRadius: 20, background: "var(--accent)", color: "var(--sur-accent)", display: "grid", placeItems: "center", fontFamily: "var(--police-titre)", fontWeight: 900, fontSize: 20 }}>{bloc.lettre}</span>
        ) : null}
        {bloc.nom ? <h2 style={{ margin: 0, fontFamily: "var(--police-titre)", fontWeight: 800, fontSize: 21, lineHeight: 1.15 }}>{bloc.nom}</h2> : null}
      </header>
    ) : null}
    {bloc.lignes?.length ? (
      <ul style={{ margin: 0, padding: "0 0 0 18px", fontSize: 14, lineHeight: 1.45, color: "color-mix(in srgb, var(--fonce) 80%, transparent)" }}>
        {bloc.lignes.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    ) : null}
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${bloc.visuels.length}, 1fr)`, gap: 8 }}>
      {bloc.visuels.map((v, i) => (
        <div key={i} style={{ borderRadius: 12, overflow: "hidden", background: "#000", boxShadow: "0 0 0 1px rgba(0,0,0,0.08)" }}>
          <Apercu v={v} />
        </div>
      ))}
    </div>
  </article>
);

const App: React.FC = () => {
  const [page, setPage] = useState<Page>({ attente: true });
  useEffect(() => {
    let modifie = -1;
    const lire = () =>
      fetch(`/api/page?page=${encodeURIComponent(nomPage)}`)
        .then((r) => r.json())
        .then((p: Page) => {
          if (p.attente) return setPage(p);
          if (p.modifie !== modifie) (modifie = p.modifie ?? 0), setPage(p);
        })
        .catch(() => {});
    lire();
    const t = setInterval(lire, 1500); // Claude peut réécrire la page : elle se met à jour toute seule
    return () => clearInterval(t);
  }, []);

  if (page.attente)
    return (
      <main style={{ padding: 28 }}>
        <div className="attente" style={{ height: 22, width: 220, borderRadius: 11, opacity: 0.25, marginBottom: 14 }} />
        <p style={{ opacity: 0.8 }}>Claude prépare tes aperçus…</p>
      </main>
    );
  return (
    <main style={{ padding: "26px 20px 40px", maxWidth: 1400, margin: "0 auto" }}>
      {page.titre ? <h1 style={{ margin: "0 0 6px", fontFamily: "var(--police-titre)", fontWeight: 900, fontSize: 30, letterSpacing: "-0.02em" }}>{page.titre}</h1> : null}
      {page.sousTitre ? <p style={{ margin: "0 0 18px", opacity: 0.8, maxWidth: 760 }}>{page.sousTitre}</p> : null}
      <section style={{ display: "grid", gridTemplateColumns: `repeat(auto-fit, minmax(${page.colonnes && page.colonnes > 3 ? 180 : 230}px, 1fr))`, gap: 16 }}>
        {(page.blocs ?? []).map((b, i) => (
          <Carte key={`${page.modifie}-${i}`} bloc={b} />
        ))}
      </section>
      {page.question ? <p style={{ marginTop: 22, fontSize: 16, fontWeight: 600 }}>{page.question}</p> : null}
    </main>
  );
};

createRoot(document.getElementById("racine")!).render(<App />);
