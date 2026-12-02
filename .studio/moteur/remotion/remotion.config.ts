import { Config } from "@remotion/cli/config";
import { cpus } from "node:os";

// Rendu Reel : H.264, qualité élevée, son AAC.
Config.setVideoImageFormat("jpeg");
Config.setJpegQuality(95);
Config.setCodec("h264");
Config.setCrf(16);
Config.setPixelFormat("yuv420p");
// 4 images à la fois, ou moins sur un petit PC (Remotion refuse d'en demander plus que de cœurs)
Config.setConcurrency(Math.max(1, Math.min(4, cpus().length)));

// Effets WebGL (@remotion/effects) : rendu GPU via ANGLE
Config.setChromiumOpenGlRenderer("angle");
