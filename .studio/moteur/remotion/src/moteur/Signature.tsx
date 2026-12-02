import React, { useMemo } from "react";
import { AbsoluteFill, Sequence, useVideoConfig } from "remotion";
import { loadFonts } from "../fonts";
import { BarreChapitres, CarteFin, FuiteLumiere, Grain } from "./Ambiance";
import { PanneauCarte } from "./Cartes";
import { CoucheVideo } from "./CoucheVideo";
import { Chiffre, Icone } from "./Icones";
import { fusion } from "./outils";
import { appliquerRetraits } from "./retraits";
import { MusiqueFond, Sons } from "./Sons";
import { SousTitres } from "./SousTitres";
import { Accroche, GrandTitre } from "./Titres";
import type { SignatureProps, Style } from "./types";
import { Bibliotheque, CameraBiblio, sansMotsBiblio } from "./bibliotheque/Bibliotheque";

loadFonts();

// Moteur d'animation : compose toute la vidéo à partir du style (skill mon-style de la cliente)
// et du fichier d'effets de la vidéo. Le style décide de ce qui est activé.
export const Signature: React.FC<SignatureProps> = ({ style: base, effets: brut, musique }) => {
  const { fps } = useVideoConfig();
  const style = fusion<Style>(base, brut.style);
  // mots supprimés dans l'éditeur : tous les temps passent sur la timeline finale
  const { effets, morceaux } = useMemo(() => appliquerRetraits(brut), [brut]);
  const d = (start: number, end: number) => Math.max(1, Math.round((end - start) * fps));

  return (
    <AbsoluteFill style={{ backgroundColor: style.couleurs.noir }}>
      <CameraBiblio effets={effets}>
        <CoucheVideo effets={effets} style={style} morceaux={morceaux} />
      </CameraBiblio>

      {(effets.cartes ?? []).map((c, i) => (
        <Sequence key={`carte${i}`} name={`Carte ${c.type}`} from={Math.round(c.start * fps)} durationInFrames={d(c.start, c.end)} layout="none">
          <PanneauCarte carte={c} style={style} durationInFrames={d(c.start, c.end)} />
        </Sequence>
      ))}

      <SousTitres effets={sansMotsBiblio(effets)} style={style} />

      {(effets.chiffres ?? []).map((c, i) => (
        <Sequence key={`chiffre${i}`} name="Chiffre" from={Math.round(c.start * fps)} durationInFrames={d(c.start, c.end)} layout="none">
          <Chiffre {...c} style={style} durationInFrames={d(c.start, c.end)} />
        </Sequence>
      ))}

      {(effets.icones ?? []).map((c, i) => (
        <Sequence key={`icone${i}`} name={`Icône ${c.icone}`} from={Math.round(c.start * fps)} durationInFrames={d(c.start, c.end)} layout="none">
          <Icone {...c} style={style} durationInFrames={d(c.start, c.end)} />
        </Sequence>
      ))}

      {effets.accroche ? (
        <Sequence name="Accroche" from={Math.round(effets.accroche.start * fps)} durationInFrames={d(effets.accroche.start, effets.accroche.end)} layout="none">
          <Accroche {...effets.accroche} style={style} durationInFrames={d(effets.accroche.start, effets.accroche.end)} />
        </Sequence>
      ) : null}

      {(effets.titres ?? []).map((g, i) => (
        <Sequence key={`titre${i}`} name="Grand titre" from={Math.round(g.start * fps)} durationInFrames={d(g.start, g.end)}>
          <GrandTitre texte={g.texte} fond={g.fond} style={style} durationInFrames={d(g.start, g.end)} />
        </Sequence>
      ))}

      {style.transitions
        ? (effets.transitions ?? [])
            .filter((tr) => tr.type === "lumiere")
            .map((tr, i) => (
              <Sequence key={`lumiere${i}`} name="Lumière colorée" from={Math.max(0, Math.round((tr.at - 0.4) * fps))} durationInFrames={Math.round(0.8 * fps)}>
                <FuiteLumiere />
              </Sequence>
            ))
        : null}

      {style.ambiance.chapitres ? <BarreChapitres effets={effets} style={style} /> : null}

      {style.ambiance.carteFin && effets.fin ? (
        <Sequence name="Carte de fin" from={Math.round(effets.fin.start * fps)}>
          <CarteFin sousTitre={effets.fin.sousTitre} style={style} />
        </Sequence>
      ) : null}

      {style.ambiance.grain ? <Grain /> : null}

      {/* bibliothèque d'animations (page « Ta bibliothèque d'animations ») */}
      <Bibliotheque effets={effets} style={style} />

      <Sons effets={effets} style={style} />
      {style.musique.active ? <MusiqueFond musique={musique} /> : null}
    </AbsoluteFill>
  );
};
