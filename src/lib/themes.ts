import type { PerformanceMode, ThemeName } from "../types";

export interface Label {
  ru: string;
  en: string;
}

export interface ThemePreset {
  id: ThemeName;
  label: Label;
  accent: string;
  swatch: string;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: "soundcloud",
    label: { ru: "SoundCloud", en: "SoundCloud" },
    accent: "#ff5500",
    swatch: "linear-gradient(135deg, #ff8534 0%, #ff5500 55%, #d63f00 100%)",
  },
  {
    id: "dark",
    label: { ru: "Тьма", en: "Dark" },
    accent: "#f2f2f4",
    swatch: "linear-gradient(135deg, #ffffff 0%, #c9c9ce 45%, #55555c 100%)",
  },
  {
    id: "neon",
    label: { ru: "Неон", en: "Neon" },
    accent: "#a855f7",
    swatch: "linear-gradient(135deg, #d8b4fe 0%, #a855f7 50%, #4c1d95 100%)",
  },
  {
    id: "forest",
    label: { ru: "Лес", en: "Forest" },
    accent: "#22c55e",
    swatch: "linear-gradient(135deg, #86efac 0%, #22c55e 50%, #14532d 100%)",
  },
  {
    id: "carmin",
    label: { ru: "Кармин", en: "Crimson" },
    accent: "#ef4444",
    swatch: "linear-gradient(135deg, #fca5a5 0%, #ef4444 50%, #7f1d1d 100%)",
  },
  {
    id: "custom",
    label: { ru: "Своя", en: "Custom" },
    accent: "#38bdf8",
    swatch: "linear-gradient(135deg, #bae6fd 0%, #38bdf8 50%, #075985 100%)",
  },
];

export function themeAccent(theme: ThemeName, custom: string): string {
  if (theme === "custom") return custom;
  return THEME_PRESETS.find((preset) => preset.id === theme)?.accent ?? "#ff5500";
}

export interface PerformancePreset {
  id: PerformanceMode;
  label: Label;
  hint: Label;
  icon: "zap" | "gauge" | "sparkles";
}

export const PERFORMANCE_PRESETS: PerformancePreset[] = [
  {
    id: "lite",
    label: { ru: "Лайт", en: "Lite" },
    hint: {
      ru: "Отключает размытие, частицы и анимации. Максимальная скорость работы.",
      en: "Disables blur, particles and animations. Maximum speed.",
    },
    icon: "zap",
  },
  {
    id: "medium",
    label: { ru: "Средний", en: "Medium" },
    hint: {
      ru: "Компромиссный вариант: меньше размытия и частиц, мягкие анимации.",
      en: "Balanced option: less blur and particles, soft animations.",
    },
    icon: "gauge",
  },
  {
    id: "beauty",
    label: { ru: "Красота", en: "Beauty" },
    hint: {
      ru: "Включает все визуальные эффекты, включая жидкое стекло и анимации. Требует мощного железа.",
      en: "Enables every visual effect including liquid glass and animations. Needs a powerful PC.",
    },
    icon: "sparkles",
  },
];

export function hexToRgb(hex: string): string {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.padEnd(6, "0").slice(0, 6);
  const value = Number.parseInt(full, 16);
  if (Number.isNaN(value)) return "255 85 0";
  return `${(value >> 16) & 255} ${(value >> 8) & 255} ${value & 255}`;
}

export function isLightAccent(hex: string): boolean {
  const [r, g, b] = hexToRgb(hex).split(" ").map((n) => Number(n) / 255);
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.72;
}

export function applyAccent(accent: string): void {
  const root = document.documentElement;
  root.style.setProperty("--accent-rgb", hexToRgb(accent));
  root.style.setProperty("--accent-text", isLightAccent(accent) ? "#101014" : "#ffffff");
}