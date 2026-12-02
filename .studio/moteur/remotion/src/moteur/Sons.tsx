import React from "react";
import { Audio } from "@remotion/media";
import { Sequence, staticFile, useVideoConfig } from "remotion";
import { CHAT } from "./Cartes";
import type { Effets, Musique, Style, TypeSon } from "./types";

type Evenement = { at: number; son: TypeSon };

// Bibliothèque de l'éditeur : bruitages à glisser dans la frise (public/sons/studio, fabriqués par outils/bruitages.py).
// pic : instant fort du son, en secondes depuis son début (c'est lui qui tombe sur le moment choisi).
export const BRUITAGES: Record<string, { nom: string; pic: number }> = {
  whoosh: { nom: "Whoosh", pic: 0.34 },
  whoosh_court: { nom: "Whoosh court", pic: 0.21 },
  whoosh_lent: { nom: "Whoosh lent", pic: 0.56 },
  swipe: { nom: "Swipe", pic: 0.22 },
  scintillement: { nom: "Scintillement", pic: 0.05 },
  pop: { nom: "Pop", pic: 0.03 },
  clic: { nom: "Clic", pic: 0.14 },
  double_clic: { nom: "Double clic", pic: 0.14 },
  frappe: { nom: "Clavier", pic: 0.03 },
};
export const srcBruitage = (son: string) => `sons/studio/${son}.wav`;

// Un effet sonore discret sur chaque animation : la liste est déduite des effets eux-mêmes.
// `at` est le moment fort à l'image ; le son démarre plus tôt pour que son pic tombe pile dessus.
export const evenementsSonores = (effets: Effets, style: Style): Evenement[] => {
  const ev: Evenement[] = [];
  if (effets.accroche) ev.push({ at: effets.accroche.start + 0.3, son: "montee" });
  for (const g of effets.titres ?? []) ev.push({ at: g.start, son: (g.fond ?? style.grandsTitres.fond) === "blanc" ? "whoosh" : "impact" });
  for (const i of effets.icones ?? []) {
    ev.push({ at: i.start, son: "pop" });
    if (style.animations.particules) ev.push({ at: i.start + 0.05, son: "scintillement" });
  }
  for (const c of effets.chiffres ?? []) ev.push({ at: c.start + 0.3, son: "montee" });
  for (const c of effets.cartes ?? []) {
    ev.push({ at: c.start + 0.2, son: "whoosh" });
    if (c.type === "checklist") for (const it of c.items) ev.push({ at: it.at, son: "clic" });
    if (c.type === "chat") {
      const envoi = c.start + 0.5 + (c.message.length * CHAT.imagesParLettre + 4) / 30;
      ev.push({ at: envoi, son: "clic" }, { at: envoi + CHAT.reflexion, son: "pop" });
    }
    if (c.type === "chiffre") ev.push({ at: c.start + 0.6, son: "montee" });
  }
  if (style.camera.zooms) for (const z of effets.zooms ?? []) ev.push({ at: z.start + 0.15, son: "whoosh" });
  if (style.transitions) for (const tr of effets.transitions ?? []) ev.push({ at: tr.at, son: "whoosh" });
  if (style.ambiance.carteFin && effets.fin) ev.push({ at: effets.fin.start + 0.2, son: "scintillement" });
  return ev.sort((a, b) => a.at - b.at);
};

// Les sons automatiques suivent l'interrupteur « Bruitages » ; ceux posés à la main jouent toujours.
export const Sons: React.FC<{ effets: Effets; style: Style }> = ({ effets, style }) => {
  const { fps } = useVideoConfig();
  return (
    <>
      {style.sons.actifs
        ? evenementsSonores(effets, style).map((e, i) => {
            const son = style.sons[e.son];
            if (!son) return null;
            return (
              <Sequence key={i} name={`Son ${e.son}`} from={Math.max(0, Math.round((e.at - son.pic) * fps))} layout="none">
                <Audio src={staticFile(son.src)} volume={style.sons.volume} />
              </Sequence>
            );
          })
        : null}
      {(effets.bruitages ?? []).map((b, i) => {
        const son = BRUITAGES[b.son];
        if (!son) return null;
        return (
          <Sequence key={`b${i}`} name={`Bruitage ${son.nom}`} from={Math.max(0, Math.round((b.at - son.pic) * fps))} layout="none">
            <Audio src={staticFile(srcBruitage(b.son))} volume={style.sons.volume} />
          </Sequence>
        );
      })}
    </>
  );
};

// Musique de fond : déjà réglée 20 dB sous la voix par composer.py ; le gain image par image la fait baisser quand on parle.
export const MusiqueFond: React.FC<{ musique: Musique }> = ({ musique }) => {
  if (!musique) return null;
  const g = musique.gains;
  return <Audio name="Musique" src={staticFile(musique.src)} loop volume={(f) => g[Math.min(g.length - 1, Math.max(0, f))] ?? 0} />;
};
