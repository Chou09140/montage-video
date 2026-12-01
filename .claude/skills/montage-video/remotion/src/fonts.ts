import "@fontsource/archivo-black/400.css";
import "@fontsource/open-sans/600.css";
import "@fontsource/open-sans/700.css";
import "@fontsource/open-sans/800.css";
import "@fontsource/merriweather/400.css";
import "@fontsource/merriweather/700.css";
import "@fontsource/dancing-script/700.css";
import { continueRender, delayRender } from "remotion";

let done = false;
export const ensureFonts = () => {
  if (done || typeof document === "undefined") return;
  done = true;
  const h = delayRender("Chargement des polices");
  Promise.all([
    document.fonts.load("400 100px 'Archivo Black'"),
    document.fonts.load("600 60px 'Open Sans'"),
    document.fonts.load("700 60px 'Open Sans'"),
    document.fonts.load("800 60px 'Open Sans'"),
    document.fonts.load("400 40px 'Merriweather'"),
    document.fonts.load("700 40px 'Merriweather'"),
    document.fonts.load("700 60px 'Dancing Script'"),
  ])
    .then(() => continueRender(h))
    .catch(() => continueRender(h));
};
