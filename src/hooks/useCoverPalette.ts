import { useEffect, useState } from "react";
import { fileUrl } from "../lib/tauri";

interface Palette {
  primary: string;
  secondary: string;
}

const FALLBACKS: Palette[] = [
  { primary: "#ff5500", secondary: "#2b1a3d" },
  { primary: "#3b82f6", secondary: "#111a33" },
  { primary: "#22c55e", secondary: "#0f2a1e" },
  { primary: "#a855f7", secondary: "#2a1233" },
  { primary: "#ef4444", secondary: "#33141a" },
];

export function useCoverPalette(coverPath: string | null | undefined, enabled: boolean): Palette {
  const [palette, setPalette] = useState<Palette>(FALLBACKS[0]);

  useEffect(() => {
    if (!enabled) return;
    const src = fileUrl(coverPath);
    if (!src) {
      setPalette(FALLBACKS[0]);
      return;
    }
    let cancelled = false;
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.src = src;
    image.onload = () => {
      if (cancelled) return;
      try {
        const size = 24;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        if (!context) return;
        context.drawImage(image, 0, 0, size, size);
        const { data } = context.getImageData(0, 0, size, size);
        let r = 0;
        let g = 0;
        let b = 0;
        let weight = 0;
        let vr = 0;
        let vg = 0;
        let vb = 0;
        let maxWeight = 0;
        for (let index = 0; index < data.length; index += 4) {
          const alpha = data[index + 3] / 255;
          if (alpha < 0.5) continue;
          const pixelR = data[index];
          const pixelG = data[index + 1];
          const pixelB = data[index + 2];
          const saturation = Math.max(pixelR, pixelG, pixelB) - Math.min(pixelR, pixelG, pixelB);
          const brightness = (pixelR + pixelG + pixelB) / 3;
          if (brightness < 18 || brightness > 240) continue;
          r += pixelR * alpha;
          g += pixelG * alpha;
          b += pixelB * alpha;
          weight += alpha;
          const vivid = saturation * alpha;
          if (vivid > maxWeight) {
            maxWeight = vivid;
            vr = pixelR;
            vg = pixelG;
            vb = pixelB;
          }
        }
        if (weight > 0) {
          const base = [r / weight, g / weight, b / weight];
          const vivid =
            maxWeight > 8
              ? [vr, vg, vb]
              : base.map((channel) => Math.min(255, channel * 1.35));
          setPalette({
            primary: `rgb(${vivid.map((channel) => Math.round(channel)).join(",")})`,
            secondary: `rgb(${base.map((channel) => Math.round(channel * 0.55)).join(",")})`,
          });
        }
      } catch {
        setPalette(FALLBACKS[Math.floor(Math.random() * FALLBACKS.length)]);
      }
    };
    image.onerror = () => {
      if (!cancelled) setPalette(FALLBACKS[0]);
    };
    return () => {
      cancelled = true;
    };
  }, [coverPath, enabled]);

  return palette;
}