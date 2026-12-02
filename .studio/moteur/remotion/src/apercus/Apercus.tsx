import React from "react";
import { AbsoluteFill } from "remotion";
import { loadFonts } from "../fonts";
import { fontStack } from "../moteur/outils";
import { surligne, TitreTexte } from "../moteur/TitreTexte";
import type { Style } from "../moteur/types";

loadFonts();

// Images fixes montrées à la cliente pendant la création de sa DA : duos de polices, carrousels d'essai,
// et sa planche de direction artistique. Rendues par scripts/rendre_images.mjs (outils/apercus.py).

export type Palette = { nom?: string; fond: string; doux: string; fonce: string; accent: string; surAccent?: string };
export type Polices = { titre: string; texte: string; accent?: string };

// Un style minimal pour réutiliser les titres du moteur (mot entre *étoiles* en police d'accent, point final).
const styleDe = (p: Palette, polices: Polices, motsSurlignes: string[] = []): Style =>
  ({
    nom: "apercu",
    couleurs: { noir: p.fonce, blanc: p.fond, accent: p.accent, surAccent: p.surAccent ?? p.fonce, doux: p.doux, grisTexte: p.fonce, grisDiscret: p.fonce, grisBordure: p.doux, grisFond: p.doux },
    polices: { titre: polices.titre, texte: polices.texte, accentSerif: polices.accent ?? polices.titre },
    motsSurlignes,
    signature: { pointFinal: true },
  }) as unknown as Style;

// Texte avec un mot entre [crochets] surligné dans la couleur d'accent.
const AvecSurligne: React.FC<{ texte: string; style: Style }> = ({ texte, style }) => (
  <>
    {texte.split(/(\[[^\]]+\])/).map((m, i) =>
      m.startsWith("[") ? (
        <span key={i} style={surligne(style)}>
          {m.slice(1, -1)}
        </span>
      ) : (
        <span key={i}>{m}</span>
      ),
    )}
  </>
);

// ------------------------------------------------------------------ duos de polices

export type DuosProps = { duos: { nom: string; titre: string; texte: string; accent?: string; ambiance?: string }[]; palette: Palette; phrase?: string };

export const DuosPolices: React.FC<DuosProps> = ({ duos, palette, phrase }) => (
  <AbsoluteFill style={{ backgroundColor: palette.fond, padding: "70px 90px", gap: 34, color: palette.fonce }}>
    {duos.map((d) => {
      const style = styleDe(palette, d);
      return (
        <div key={d.nom} style={{ display: "flex", gap: 50, alignItems: "center", background: palette.doux, borderRadius: 36, padding: "44px 56px", flex: 1 }}>
          {d.nom ? <div style={{ fontFamily: fontStack(d.titre), fontWeight: 900, fontSize: 120, width: 120, textAlign: "center", color: palette.fonce }}>{d.nom}</div> : null}
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 18 }}>
            <TitreTexte texte={phrase ?? "Mes Reels, *enfin* simples."} couleur={palette.fonce} taille={86} style={style} poidsAccent={600} />
            <div style={{ fontFamily: fontStack(d.texte), fontSize: 34, lineHeight: 1.4, maxWidth: 1100 }}>
              Voici à quoi ressembleront tes textes et tes sous-titres : simples, lisibles, à ton image.
            </div>
            <div style={{ fontFamily: fontStack(d.texte), fontSize: 24, letterSpacing: "0.08em", textTransform: "uppercase", opacity: 0.7 }}>
              Titres : {d.titre} · Textes : {d.texte}
              {d.accent && d.accent !== d.titre ? ` · Accent : ${d.accent}` : ""}
              {d.ambiance ? ` — ${d.ambiance}` : ""}
            </div>
          </div>
        </div>
      );
    })}
  </AbsoluteFill>
);

// ------------------------------------------------------------------ slide de carrousel d'essai (1080 x 1350)

export type SlideProps = {
  palette: Palette;
  polices: Polices;
  marque?: string;
  numero: number;
  total: number;
  type: "couverture" | "texte" | "fin";
  titre: string;
  texte?: string;
};

export const SlideCarrousel: React.FC<SlideProps> = ({ palette, polices, marque, numero, total, type, titre, texte }) => {
  const style = styleDe(palette, polices);
  const fond = type === "couverture" ? palette.fond : type === "texte" ? palette.doux : palette.fonce;
  const encre = type === "fin" ? palette.fond : palette.fonce;
  return (
    <AbsoluteFill style={{ backgroundColor: fond, padding: 96, color: encre, fontFamily: fontStack(polices.texte) }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28, letterSpacing: "0.12em", textTransform: "uppercase", opacity: 0.75 }}>
        <span>{marque ?? ""}</span>
        <span>
          {numero}/{total}
        </span>
      </div>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: type === "couverture" ? "flex-end" : "center", gap: 40 }}>
        <TitreTexte texte={titre} couleur={encre} taille={type === "couverture" ? 118 : 88} style={style} poidsAccent={600} />
        {texte ? (
          type === "fin" ? (
            <div style={{ alignSelf: "flex-start", background: palette.accent, color: palette.surAccent ?? palette.fonce, borderRadius: 999, padding: "22px 44px", fontSize: 40, fontWeight: 700 }}>{texte}</div>
          ) : (
            <div style={{ fontSize: 44, lineHeight: 1.45 }}>
              <AvecSurligne texte={texte} style={style} />
            </div>
          )
        ) : null}
      </div>
      {type === "couverture" ? <div style={{ height: 14, width: 180, background: palette.accent, borderRadius: 7, marginTop: 56 }} /> : null}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ planche de direction artistique (1600 x 2200)

export type CouleurDA = { nom: string; hex: string; groupe: "principale" | "signature" | "nuance"; part?: number; usage?: string };
export type PlancheProps = {
  marque: string; // le mot entre *étoiles* s'écrit en police d'accent italique
  sousTitre?: string;
  couleurs: CouleurDA[];
  polices: Polices;
  exempleTitre: string;
  regles?: string[];
  palette: Palette;
  motsSurlignes?: string[];
};

const Titre: React.FC<{ children: React.ReactNode; polices: Polices; couleur: string }> = ({ children, polices, couleur }) => (
  <div style={{ fontFamily: fontStack(polices.texte), fontSize: 24, fontWeight: 700, letterSpacing: "0.22em", textTransform: "uppercase", color: couleur, opacity: 0.65, marginBottom: 22 }}>{children}</div>
);

const contraste = (hex: string) => {
  const h = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.6 ? "#1A1A1A" : "#FFFFFF";
};

export const PlancheDA: React.FC<PlancheProps> = ({ marque, sousTitre, couleurs, polices, exempleTitre, regles, palette, motsSurlignes }) => {
  const style = styleDe(palette, polices, motsSurlignes);
  const encre = palette.fonce;
  const principales = couleurs.filter((c) => c.groupe === "principale");
  const autres = couleurs.filter((c) => c.groupe !== "principale");
  const avecPart = couleurs.filter((c) => c.part);
  const roles: [string, string, React.CSSProperties][] = [
    ["Titres", polices.titre, { fontWeight: 900, letterSpacing: "-0.03em" }],
    ["Textes et sous-titres", polices.texte, { fontWeight: 400 }],
    ...(polices.accent && polices.accent !== polices.titre ? ([["Accent (un mot par titre)", polices.accent, { fontStyle: "italic", fontWeight: 500 }]] as [string, string, React.CSSProperties][]) : []),
  ];
  return (
    <AbsoluteFill style={{ backgroundColor: palette.fond, padding: "90px 100px", color: encre, fontFamily: fontStack(polices.texte), gap: 64 }}>
      {/* en-tête */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", borderBottom: `2px solid ${encre}22`, paddingBottom: 40 }}>
        <TitreTexte texte={marque.trim().endsWith(".") ? marque : `${marque}.`} couleur={encre} taille={110} style={style} poidsAccent={500} />
        <div style={{ fontSize: 26, letterSpacing: "0.2em", textTransform: "uppercase", opacity: 0.65, textAlign: "right" }}>{sousTitre ?? "Direction artistique"}</div>
      </div>

      {/* couleurs principales */}
      <div>
        <Titre polices={polices} couleur={encre}>Couleurs principales</Titre>
        <div style={{ display: "flex", gap: 28 }}>
          {principales.map((c) => (
            <div key={c.hex} style={{ flex: 1, borderRadius: 28, overflow: "hidden", border: `2px solid ${encre}18` }}>
              <div style={{ background: c.hex, height: 230, padding: 26, display: "flex", alignItems: "flex-end", color: contraste(c.hex), fontSize: 52, fontWeight: 800, fontFamily: fontStack(polices.titre) }}>
                {c.part ? `${c.part} %` : ""}
              </div>
              <div style={{ padding: "22px 26px", background: "#FFFFFF", color: "#1A1A1A" }}>
                <div style={{ fontSize: 34, fontWeight: 700 }}>{c.nom}</div>
                <div style={{ fontSize: 26, opacity: 0.6, marginTop: 4 }}>{c.hex.toUpperCase()}</div>
                {c.usage ? <div style={{ fontSize: 24, marginTop: 10, lineHeight: 1.35 }}>{c.usage}</div> : null}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* signature et nuances */}
      {autres.length ? (
        <div>
          <Titre polices={polices} couleur={encre}>Signature et nuances</Titre>
          <div style={{ display: "flex", gap: 28 }}>
            {autres.map((c) => (
              <div key={c.hex} style={{ flex: 1, display: "flex", gap: 22, alignItems: "center", background: "#FFFFFF", color: "#1A1A1A", borderRadius: 24, padding: 18, border: `2px solid ${encre}18` }}>
                <div style={{ width: 96, height: 96, borderRadius: 48, background: c.hex, border: "2px solid #00000014", flexShrink: 0 }} />
                <div>
                  <div style={{ fontSize: 30, fontWeight: 700 }}>
                    {c.nom}
                    {c.groupe === "signature" ? " ★" : ""}
                  </div>
                  <div style={{ fontSize: 24, opacity: 0.6 }}>
                    {c.hex.toUpperCase()}
                    {c.part ? ` · ${c.part} %` : ""}
                  </div>
                  {c.usage ? <div style={{ fontSize: 22, marginTop: 4 }}>{c.usage}</div> : null}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* proportions */}
      {avecPart.length ? (
        <div>
          <Titre polices={polices} couleur={encre}>Proportions</Titre>
          <div style={{ display: "flex", height: 54, borderRadius: 27, overflow: "hidden", border: `2px solid ${encre}22` }}>
            {avecPart.map((c) => (
              <div key={c.hex} style={{ flex: c.part, background: c.hex }} />
            ))}
          </div>
        </div>
      ) : null}

      {/* typographies */}
      <div>
        <Titre polices={polices} couleur={encre}>Typographies</Titre>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {roles.map(([role, police, css]) => (
            <div key={role} style={{ display: "flex", alignItems: "center", gap: 40, background: palette.doux, borderRadius: 24, padding: "22px 34px" }}>
              <div style={{ fontFamily: fontStack(police), fontSize: 110, lineHeight: 1, width: 190, ...css }}>Aa</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: fontStack(police), fontSize: 50, ...css }}>{police}</div>
                <div style={{ fontSize: 26, opacity: 0.7, marginTop: 4 }}>{role}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* exemple de titre + règles */}
      <div style={{ display: "flex", gap: 40, flex: 1 }}>
        <div style={{ flex: 3, background: palette.fonce, borderRadius: 32, padding: 56, display: "flex", flexDirection: "column", justifyContent: "center" }}>
          <Titre polices={polices} couleur={palette.fond}>Exemple de titre</Titre>
          <TitreTexte texte={exempleTitre} couleur={palette.fond} taille={84} style={{ ...style, couleurs: { ...style.couleurs, noir: palette.fond } }} poidsAccent={500} />
        </div>
        {regles?.length ? (
          <div style={{ flex: 2, background: "#FFFFFF", color: "#1A1A1A", borderRadius: 32, padding: "44px 46px", border: `2px solid ${encre}18` }}>
            <Titre polices={polices} couleur="#1A1A1A">Les règles</Titre>
            {regles.map((r) => (
              <div key={r} style={{ display: "flex", gap: 16, fontSize: 28, lineHeight: 1.4, marginBottom: 14 }}>
                <span style={{ width: 16, height: 16, borderRadius: 8, background: palette.accent, border: "2px solid #00000022", marginTop: 10, flexShrink: 0 }} />
                <span>{r}</span>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
