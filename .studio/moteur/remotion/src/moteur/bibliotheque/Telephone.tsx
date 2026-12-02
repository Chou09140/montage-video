import React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Easing } from "remotion";
import type { Style } from "../types";
import { clampOpts, matrice, melange, alpha, palette, SYSTEME, type Pt } from "./commun";

// Effet « téléphone posé sur la table » (plein écran) : décor photo fixe, l'écran s'allume juste avant le 1er message,
// les notifications Messages en verre sortent de l'écran et s'empilent au-dessus du téléphone.
// Couleurs tirées du style de la cliente (fonce, accent) ; police système pour imiter l'iPhone.

export type EffetMessages = {
  type: "messages";
  start: number;
  end: number;
  messages: { texte: string; at?: number /* secondes absolues ; sinon réparties */; fort?: boolean }[];
  heure?: string; // heure de l'écran verrouillé (défaut « 9:41 »)
  date?: string; // ligne de date au-dessus de l'heure (défaut : aucune)
  decor?: string; // fichier dans public/ (défaut : bibliotheque/table-cafe.jpg)
  ecran?: [number, number][]; // 4 coins de la vitre dans le décor 1080x1920 (haut-gauche, haut-droit, bas-droit, bas-gauche)
};

const ECRAN_DEFAUT: Pt[] = [[233, 1227], [560, 1187], [890, 1582], [452, 1672]];

// Icône de l'app Messages (le vert iOS d'origine)
const IconeMessages: React.FC<{ taille: number }> = ({ taille }) => (
  <div style={{ width: taille, height: taille, borderRadius: taille * 0.24, background: "linear-gradient(180deg,#65F27A,#22C33A)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
    <svg width={taille * 0.66} height={taille * 0.6} viewBox="0 0 40 36">
      <path d="M20 2C9.5 2 1.5 8.8 1.5 17c0 4.6 2.5 8.7 6.5 11.4-.4 2.6-1.8 4.8-3.6 6.3 3.6-.2 7-1.6 9.3-3.6 2 .5 4.1.8 6.3.8 10.5 0 18.5-6.8 18.5-15S30.5 2 20 2z" fill="#fff" />
    </svg>
  </div>
);

export const MessagesTelephone: React.FC<{ e: EffetMessages; style: Style }> = ({ e, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const duree = Math.max(0.1, e.end - e.start);
  const pal = palette(style);
  const ecran = (e.ecran && e.ecran.length === 4 ? e.ecran : ECRAN_DEFAUT) as Pt[];

  // instants locaux des messages : ceux donnés, sinon répartis (1er à 0,6 s, on garde ~1,2 s à la fin)
  const n = e.messages.length;
  const pasAuto = n > 1 ? Math.min(1, Math.max(0.25, (duree - 1.8) / (n - 1))) : 0;
  const messages = e.messages
    .map((m, i) => ({ ...m, at: m.at != null ? m.at - e.start : 0.6 + i * pasAuto }))
    .sort((a, b) => a.at - b.at);
  if (messages.length === 0) return null;

  // léger travelling avant sur toute la durée (le décor « respire »)
  const zoom = interpolate(t, [0, duree], [1, 1.07], { ...clampOpts, easing: Easing.inOut(Easing.cubic) });

  // écran qui s'allume juste avant le 1er message
  const allume = interpolate(t, [messages[0].at - 0.35, messages[0].at - 0.05], [0, 1], clampOpts);

  // centre de l'écran (point de départ des notifications)
  const cx = ecran.reduce((s, p) => s + p[0], 0) / 4;
  const cy = ecran.reduce((s, p) => s + p[1], 0) / 4;

  const W = 900, H = 1950; // taille « logique » de l'écran avant déformation
  const carteH = 168, baseY = 1010; // haut de la carte la plus récente (bas de la pile)
  // espacement : 190 px, resserré si beaucoup de messages pour que la pile reste entre y 300 et 1500
  const pas = n > 1 ? Math.min(carteH + 22, (baseY - 300) / (n - 1)) : carteH + 22;

  const arrives = messages.filter((m) => t >= m.at).length;
  const son = style.sons.actifs ? style.sons.pop : null;

  // dégradé de l'écran verrouillé, tiré des couleurs de la cliente
  const fondEcran = `radial-gradient(120% 80% at 30% 20%, ${melange(pal.fonce, pal.accent, 0.3)} 0%, ${melange(pal.fonce, "#000000", 0.5)} 55%, ${melange(pal.fonce, "#000000", 0.8)} 100%)`;

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ transform: `scale(${zoom})`, transformOrigin: `${cx}px ${cy - 250}px` }}>
        <Img src={staticFile(e.decor ?? "bibliotheque/table-cafe.jpg")} style={{ width: 1080, height: 1920, objectFit: "cover" }} />

        {/* l'écran du téléphone, collé en perspective sur la vitre */}
        <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "0 0", transform: matrice(W, H, ecran), opacity: allume, borderRadius: 120, overflow: "hidden" }}>
          <div style={{ position: "absolute", inset: 0, background: fondEcran }} />
          <div style={{ position: "absolute", top: 230, width: "100%", textAlign: "center", color: "rgba(255,255,255,0.92)", fontFamily: SYSTEME }}>
            {e.date ? <div style={{ fontSize: 64, fontWeight: 600 }}>{e.date}</div> : <div style={{ height: 76 }} />}
            <div style={{ fontSize: 290, fontWeight: 700, lineHeight: 1, letterSpacing: -6 }}>{e.heure ?? "9:41"}</div>
          </div>
          {/* les notifications apparaissent aussi sur l'écran verrouillé */}
          {messages.map((m, i) => {
            if (t < m.at) return null;
            const p = spring({ frame: frame - m.at * fps, fps, config: { damping: 16, stiffness: 180 } });
            return (
              <div key={i} style={{ position: "absolute", left: 50, right: 50, top: 900 + (arrives - 1 - i) * 200, height: 180, borderRadius: 50, background: "rgba(255,255,255,0.22)", opacity: p, transform: `translateY(${(1 - p) * -60}px)` }} />
            );
          })}
        </div>
        {/* reflet de la lumière de l'écran sur le bois */}
        <div style={{ position: "absolute", left: cx - 420, top: cy - 300, width: 840, height: 600, borderRadius: "50%", background: `radial-gradient(closest-side, ${alpha(pal.accent, 0.22)}, ${alpha(pal.accent, 0)})`, opacity: allume * 0.8, mixBlendMode: "screen" }} />
      </AbsoluteFill>

      {/* les notifications en verre qui sortent de l'écran et s'empilent au-dessus du téléphone */}
      <AbsoluteFill style={{ perspective: 1800 }}>
        {messages.map((m, i) => {
          const local = frame - m.at * fps;
          if (local < 0) return null;
          const p = spring({ frame: local, fps, config: { damping: 15, stiffness: 140, mass: 0.9 } });
          // la plus récente en bas de la pile, les anciennes montent quand une nouvelle arrive
          const rang = arrives - 1 - i;
          const monte = spring({ frame: frame - messages[Math.min(i + rang, messages.length - 1)].at * fps, fps, config: { damping: 18, stiffness: 160 } });
          const yFinal = baseY - rang * pas * (rang > 0 ? Math.min(1, monte + 0.0001) : 1);
          const y = interpolate(p, [0, 1], [cy - carteH / 2, yFinal]);
          const x = interpolate(p, [0, 1], [cx - 450, 90]);
          const sc = interpolate(p, [0, 1], [0.35, 1]);
          const rotX = interpolate(p, [0, 1], [62, 8]);
          const flou = interpolate(p, [0, 0.6], [10, 0], { extrapolateRight: "clamp" });
          // flottement léger une fois posée
          const flotte = Math.sin((t - m.at) * 2.2 + i) * 4 * p;
          return (
            <div key={i} style={{ position: "absolute", left: x, top: y + flotte, width: 900, height: carteH, transform: `scale(${sc}) rotateX(${rotX}deg)`, transformOrigin: "50% 100%", opacity: Math.min(1, p * 2.2), filter: `blur(${flou}px)` }}>
              <div style={{ position: "absolute", inset: 0, borderRadius: 44, background: alpha(melange(pal.blanc, pal.doux, 0.25), 0.8), backdropFilter: "blur(30px) saturate(1.6)", WebkitBackdropFilter: "blur(30px) saturate(1.6)", border: "1.5px solid rgba(255,255,255,0.75)", boxShadow: `0 30px 60px ${alpha(pal.fonce, 0.35)}, 0 6px 14px ${alpha(pal.fonce, 0.18)}, inset 0 1px 0 rgba(255,255,255,0.9)`, display: "flex", alignItems: "center", gap: 30, padding: "0 36px" }}>
                <IconeMessages taille={92} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontFamily: SYSTEME, fontSize: 38, fontWeight: 700, color: pal.texte }}>
                    <span>Messages</span>
                    <span style={{ fontWeight: 500, fontSize: 32, color: pal.discret }}>maintenant</span>
                  </div>
                  <div style={{ fontFamily: SYSTEME, fontSize: m.fort ? 46 : 40, fontWeight: m.fort ? 800 : 500, color: m.fort ? pal.accent : pal.texte, marginTop: 6, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", letterSpacing: m.fort ? 1 : 0 }}>{m.texte}</div>
                </div>
              </div>
            </div>
          );
        })}
      </AbsoluteFill>

      {/* un son « pop » du style à chaque message, calé sur son instant fort */}
      {son
        ? messages.map((m, i) => (
            <Sequence key={i} name={`Son message ${i + 1}`} from={Math.round((m.at - son.pic) * fps)} durationInFrames={Math.round(1.5 * fps)} layout="none">
              <Audio src={staticFile(son.src)} volume={style.sons.volume} />
            </Sequence>
          ))
        : null}
    </AbsoluteFill>
  );
};
