import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { SFX_VOLUME } from "./brand";
import { ensureFonts } from "./fonts";
import { MontageProps, MotionEvent } from "./types";
import { Annotation, BigNumber, BigWord, HangingTag } from "./components/Titles";
import { CTA, LowerThird, Pills, StepsCard, TodoList } from "./components/Cards";
import { Flash, FullTransition, Viewfinder } from "./components/Transitions";
import { Subtitles } from "./components/Subtitles";
import { Broll, HandList, SectionTitle, StickerEvent } from "./components/Extras";

ensureFonts();

/** Durée par défaut (s) de chaque type d'animation si "end" n'est pas donné */
const DEFAULT_DUR: Record<string, number> = {
  titre_intro: 2.4, mot_cle: 1.8, chiffre: 2.2, etiquette: 2.2, legende: 2.0, todo: 5, carte: 3,
  pastilles: 2.6, zoom: 2.5, titre_section: 2.8, liste_manuscrite: 5, sticker: 2, image: 2, transition: 1.3, flash: 0.5, cta: 4, lower_third: 3.5,
};

/** Effets sonores automatiques : [fichier, décalage en s] */
export const sfxFor = (ev: MotionEvent): [string, number][] => {
  if (ev.son === false) return [];
  switch (ev.type) {
    case "titre_intro": return [["whoosh.wav", 0]];
    case "mot_cle": return [["pop.wav", 0.05]];
    case "chiffre": return [["tick.wav", 0.05], ["ding.wav", 1.0]];
    case "etiquette": return [["swoosh.wav", 0]];
    case "lower_third": return [["swoosh.wav", 0]];
    case "pastilles": return [["swoosh.wav", 0]];
    case "carte": return [["pop.wav", 0], ["ding.wav", Math.max(0.6, (ev.end ?? ev.start + 3) - ev.start - 0.75)]];
    case "todo": return [["pop.wav", 0], ...(ev.items ?? []).map((it: any) => ["click.wav", it.at - ev.start + 0.15] as [string, number])];
    case "zoom": return ev.style === "punch" ? [["whoosh_soft.wav", 0]] : ev.style === "viseur" ? [["click.wav", 0]] : [];
    case "transition": return [["whoosh.wav", 0]];
    case "flash": return [["whoosh.wav", 0]];
    case "cta": return [["pop.wav", 0], ["click.wav", 22 / 30]];
    case "titre_section": return [["swoosh.wav", 0], ...(ev.sticker ? [["pop.wav", 0.25] as [string, number]] : [])];
    case "liste_manuscrite": return (ev.items ?? []).map((it: any) => ["swoosh.wav", it.at - ev.start] as [string, number]);
    case "sticker": return [["pop.wav", 0]];
    case "image": return ev.mode === "incrustation" ? [["swoosh.wav", 0]] : [];
    default: return [];
  }
};

const endOf = (ev: MotionEvent) => ev.end ?? ev.start + (DEFAULT_DUR[ev.type] ?? 2);

/** Facteur de zoom à l'instant t */
const zoomAt = (t: number, zooms: MotionEvent[]) => {
  let z = 1;
  for (const ev of zooms) {
    const a = ev.start, b = endOf(ev), f = ev.force ?? (ev.style === "punch" ? 1.22 : 1.12);
    if (t < a || t > b) continue;
    if (ev.style === "punch" || ev.style === "viseur") {
      // zoom immédiat puis léger glissement
      const k = interpolate(t, [a, a + 0.12, b - 0.12, b], [1, f, f + 0.03, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
      z = Math.max(z, k);
    } else {
      const k = interpolate(t, [a, a + 0.6, b - 0.5, b], [1, f, f, 1], {
        extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic),
      });
      z = Math.max(z, k);
    }
  }
  return z;
};

const Graphic: React.FC<{ ev: MotionEvent; dur: number; theme: "clair" | "sombre" }> = ({ ev, dur, theme }) => {
  switch (ev.type) {
    case "titre_intro":
      return <BigWord surtitre={ev.surtitre} mot={ev.titre ?? ev.mot} style={ev.style ?? "marque"} theme={theme} dur={dur} intro />;
    case "mot_cle":
      return <BigWord surtitre={ev.surtitre} mot={ev.mot} style={ev.style ?? "marque"} theme={theme} dur={dur} />;
    case "chiffre":
      return <BigNumber valeur={ev.valeur} depart={ev.depart} prefixe={ev.prefixe} suffixe={ev.suffixe} legende={ev.legende} decimales={ev.decimales} theme={theme} dur={dur} />;
    case "etiquette":
      return <HangingTag surtitre={ev.surtitre} mot={ev.mot} theme={theme} dur={dur} x={ev.x} />;
    case "legende":
      return <Annotation texte={ev.texte} x={ev.x} y={ev.y} fleche={ev.fleche} theme={theme} dur={dur} />;
    case "todo":
      return <TodoList titre={ev.titre} items={(ev.items ?? []).map((it: any) => ({ ...it, at: it.at - ev.start }))} dur={dur} />;
    case "carte":
      return <StepsCard titre={ev.titre} titre_fin={ev.titre_fin} sous_titre={ev.sous_titre} etapes={ev.etapes ?? []} dur={dur} />;
    case "pastilles":
      return <Pills mots={ev.mots ?? []} dur={dur} y={ev.y} />;
    case "transition":
      return <FullTransition surtitre={ev.surtitre} mot={ev.mot} numero={ev.numero} dur={dur} />;
    case "flash":
      return <Flash dur={dur} />;
    case "cta":
      return <CTA bouton={ev.bouton} texte={ev.texte} icone={ev.icone} dur={dur} fleche={ev.fleche !== false} />;
    case "titre_section":
      return <SectionTitle titre={ev.titre} sous_titre={ev.sous_titre} sticker={ev.sticker} align={ev.align} y={ev.y} theme={theme} dur={dur} />;
    case "liste_manuscrite":
      return <HandList titre={ev.titre} items={(ev.items ?? []).map((it: any) => ({ ...it, at: it.at - ev.start }))} theme={theme} dur={dur} y={ev.y} />;
    case "sticker":
      return <StickerEvent texte={ev.texte} x={ev.x} y={ev.y} taille={ev.taille} couleur={ev.couleur} dur={dur} />;
    case "image":
      return <Broll fichier={ev.fichier} mode={ev.mode} position={ev.position} dur={dur} />;
    case "zoom":
      return ev.style === "viseur" ? <Viewfinder dur={dur} force={ev.force ?? 1.2} /> : null;
    default:
      return null;
  }
};

export const Montage: React.FC<MontageProps> = ({ mode, video, theme, words, motion, fond }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const events = [...(motion.events ?? [])];
  if (motion.lower_third) {
    events.push({ type: "lower_third", ...motion.lower_third } as MotionEvent);
  }
  const zooms = events.filter((e) => e.type === "zoom");
  const z = zoomAt(t, zooms);
  // pas de sous-titres pendant les transitions plein écran et l'appel à l'action
  const hidden: [number, number][] = events
    .filter((e) => e.sous_titres === false || ((e.type === "transition" || e.type === "cta") && e.sous_titres !== true))
    .map((e) => [e.start, endOf(e)]);

  return (
    <AbsoluteFill style={{ backgroundColor: mode === "final" ? "#000" : fond ?? "transparent" }}>
      {mode === "final" ? (
        <AbsoluteFill style={{ transform: `scale(${z})`, transformOrigin: "50% 38%" }}>
          <OffthreadVideo src={staticFile(video)} />
        </AbsoluteFill>
      ) : null}

      {mode !== "sfx" &&
        events
          .filter((ev) => ev.type === "image")
          .map((ev, i) => {
            const from = Math.round(ev.start * fps);
            const dur = Math.max(4, Math.round(endOf(ev) * fps) - from);
            return (
              <Sequence key={`img${i}`} from={from} durationInFrames={dur}>
                <Graphic ev={ev} dur={dur} theme={theme} />
              </Sequence>
            );
          })}

      {mode !== "sfx" &&
        events.map((ev, i) => {
          const from = Math.round(ev.start * fps);
          const dur = Math.max(4, Math.round(endOf(ev) * fps) - from);
          if (ev.type === "lower_third") {
            return (
              <Sequence key={i} from={from} durationInFrames={dur} layout="none">
                <LowerThird nom={ev.nom} titre={ev.titre} dur={dur} />
              </Sequence>
            );
          }
          if (ev.type === "transition" || ev.type === "flash" || ev.type === "image") return null; // dessinées à part
          return (
            <Sequence key={i} from={from} durationInFrames={dur}>
              <Graphic ev={ev} dur={dur} theme={ev.theme ?? theme} />
            </Sequence>
          );
        })}

      {mode !== "sfx" && motion.sous_titres !== false ? <Subtitles words={words} hidden={hidden} /> : null}

      {mode !== "sfx" &&
        events
          .filter((ev) => ev.type === "transition" || ev.type === "flash")
          .map((ev, i) => {
            const from = Math.round(ev.start * fps);
            const dur = Math.max(4, Math.round(endOf(ev) * fps) - from);
            return (
              <Sequence key={`tr${i}`} from={from} durationInFrames={dur}>
                <Graphic ev={ev} dur={dur} theme={theme} />
              </Sequence>
            );
          })}

      {mode !== "overlay" &&
        events.flatMap((ev, i) =>
          sfxFor(ev).map(([file, offset], k) => (
            <Sequence key={`s${i}-${k}`} from={Math.max(0, Math.round((ev.start + offset) * fps))} durationInFrames={Math.round(2 * fps)} layout="none">
              <Audio src={staticFile(`sfx/${file}`)} volume={SFX_VOLUME * (ev.volume ?? 1)} />
            </Sequence>
          ))
        )}
    </AbsoluteFill>
  );
};
