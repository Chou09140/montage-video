import React from "react";
import { Video } from "@remotion/media";
import { blur } from "@remotion/effects/blur";
import { colorCorrection } from "@remotion/effects/color-correction";
import { zoomBlur } from "@remotion/effects/zoom-blur";
import { AbsoluteFill, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { Morceau } from "./retraits";
import { CARD_SHADOW, EASE_IN_OUT, EASE_OUT, clamp } from "./outils";
import type { Effets, Style } from "./types";

// Ta vidéo, avec la caméra virtuelle : recadrage à chaque coupe, lente avancée, zooms avec flou de
// mouvement, panoramique rapide, réduction en carte arrondie et flou derrière les grands titres.
// Chaque effet ne joue que si le style l'active.
export const CoucheVideo: React.FC<{ effets: Effets; style: Style; morceaux: Morceau[] }> = ({ effets, style, morceaux }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const t = frame / fps;
  const cam = style.camera;

  // 1. Recadrage à chaque coupe + lente avancée à l'intérieur du plan
  const coupes = [...(effets.coupes ?? [])].sort((a, b) => a - b);
  const plan = coupes.filter((c) => c <= t).length;
  const debutPlan = plan === 0 ? 0 : coupes[plan - 1];
  const finPlan = coupes[plan] ?? effets.duree;
  let echelle = cam.recadrageAChaqueCoupe ? (plan % 2 === 0 ? 1 : 1.12) : 1;
  let decalageY = cam.recadrageAChaqueCoupe && plan % 2 === 1 ? -40 : 0;
  if (cam.avanceLente) echelle += 0.035 * Math.min(1, (t - debutPlan) / Math.max(0.01, finPlan - debutPlan));

  // 2. Zooms ponctuels, avec flou de mouvement proportionnel à la vitesse du zoom
  let flouZoom = 0;
  if (cam.zooms) {
    for (const z of effets.zooms ?? []) {
      const force = z.force ?? 0.25;
      const courbe = (s: number) =>
        interpolate(s, [z.start, z.start + 0.3, z.end - 0.3, z.end], [0, 1, 1, 0], { ...clamp, easing: EASE_IN_OUT });
      const v = courbe(t);
      echelle *= 1 + force * v;
      flouZoom = Math.max(flouZoom, Math.abs(courbe(t + 1 / fps) - v) * force * 14);
    }
  }

  // 3. Panoramique rapide : l'image file sur le côté autour du raccord, floutée horizontalement
  let pan = 0;
  let flouPan = 0;
  if (style.transitions) {
    for (const tr of effets.transitions ?? []) {
      if (tr.type !== "panoramique") continue;
      const d = 0.22;
      if (t >= tr.at - d && t < tr.at) {
        const p = interpolate(t, [tr.at - d, tr.at], [0, 1], { ...clamp, easing: Easing2In });
        pan = -p * width * 0.9;
        flouPan = p * 60;
      } else if (t >= tr.at && t < tr.at + d) {
        const p = interpolate(t, [tr.at, tr.at + d], [1, 0], { ...clamp, easing: EASE_OUT });
        pan = p * width * 0.9;
        flouPan = p * 60;
      }
    }
  }

  // 4. Carte : la vidéo se réduit en carte arrondie en haut de l'écran
  let carte = 0;
  for (const c of effets.cartes ?? []) {
    carte = Math.max(
      carte,
      interpolate(t, [c.start, c.start + 0.45, c.end - 0.45, c.end], [0, 1, 1, 0], { ...clamp, easing: EASE_IN_OUT }),
    );
  }

  // 5. Grand titre sur fond flou : le visage est flouté et assombri derrière le texte
  let flouTitre = 0;
  {
    for (const g of (effets.titres ?? []).filter((g) => (g.fond ?? style.grandsTitres.fond) === "flou")) {
      flouTitre = Math.max(
        flouTitre,
        interpolate(t, [g.start, g.start + 0.2, g.end - 0.2, g.end], [0, 1, 1, 0], { ...clamp, easing: EASE_IN_OUT }),
      );
    }
  }

  const effects = [
    ...(style.ambiance.etalonnage ? [colorCorrection({ contrast: 1.08, saturation: 1.06, temperature: 0.06, blacks: -0.04 })] : []),
    ...(flouZoom > 0.01 ? [zoomBlur({ amount: Math.min(0.35, flouZoom), center: [0.5, 0.42] })] : []),
    ...(flouPan > 0.5 ? [blur({ radius: flouPan, horizontal: true, vertical: false })] : []),
    ...(flouTitre > 0.01 ? [blur({ radius: 40 * flouTitre })] : []),
  ];

  const s = interpolate(carte, [0, 1], [1, 0.52]);
  return (
    <AbsoluteFill style={{ backgroundColor: carte > 0.3 ? style.couleurs.grisFond : style.couleurs.noir }}>
      <AbsoluteFill
        style={{
          scale: String(s),
          translate: `0px ${interpolate(carte, [0, 1], [0, -360])}px`,
          borderRadius: interpolate(carte, [0, 1], [0, 72]),
          overflow: "hidden",
          boxShadow: carte > 0.01 ? CARD_SHADOW : "none",
        }}
      >
        <AbsoluteFill style={{ scale: String(echelle), translate: `${pan}px ${decalageY}px`, transformOrigin: "50% 42%" }}>
          {/* un morceau de vidéo par passage gardé (les mots supprimés sont sautés) */}
          {morceaux.map((m, i) => (
            <Sequence key={i} name={`Morceau ${i + 1}`} from={Math.round(m.sortie * fps)} durationInFrames={Math.max(1, Math.round((m.fin - m.debut) * fps))}>
              <Video src={staticFile(effets.video)} trimBefore={Math.round(m.debut * fps)} effects={effects} objectFit="cover" style={{ width: "100%", height: "100%" }} />
            </Sequence>
          ))}
        </AbsoluteFill>
        {flouTitre > 0 ? <AbsoluteFill style={{ backgroundColor: `rgba(0,0,0,${0.35 * flouTitre})` }} /> : null}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const Easing2In = (x: number) => x * x * x;
