import { create } from "zustand";
import type {
  AppSettings,
  AudioQuality,
  BackgroundKind,
  Language,
  NowPlayingBackground,
  PerformanceMode,
  ThemeName,
} from "../types";
import { themeAccent } from "../lib/themes";
import { loadSettings, saveSettings } from "../lib/tauri";

export const DEFAULT_HOTKEYS: Record<string, string> = {
  playPause: "Space",
  next: "Ctrl+Right",
  previous: "Ctrl+Left",
  volumeUp: "Ctrl+Up",
  volumeDown: "Ctrl+Down",
  shuffle: "Ctrl+S",
  repeat: "Ctrl+R",
  like: "Ctrl+L",
  settings: "Ctrl+,",
  nowPlaying: "Ctrl+N",
};

export const DEFAULT_SETTINGS: AppSettings = {
  theme: "soundcloud",
  accent: "#ff5500",
  performance: "beauty",
  backgroundKind: "none",
  backgroundPreset: "architecture",
  backgroundPath: null,
  backgroundUrl: null,
  backgroundBlur: 40,
  backgroundDim: 55,
  nowPlayingBackground: "cover",
  language: "ru",
  autostart: false,
  hotkeys: { ...DEFAULT_HOTKEYS },
  volume: 0.91,
  muted: false,
  speed: 1,
  hq: true,
  eqEnabled: true,
  eqLow: 0,
  eqMid: 0,
  eqHigh: 0,
  outputDeviceId: "",
  audioQuality: "high",
  normalizeVolume: false,
  gapless: true,
  cacheLimitMb: 512,
  profileName: "Слушатель",
  showLyrics: false,
};

interface SettingsState extends AppSettings {
  hydrated: boolean;
  hydrate: () => Promise<void>;
  patch: (partial: Partial<AppSettings>) => void;
  setTheme: (theme: ThemeName) => void;
  setAccent: (accent: string) => void;
  setPerformance: (mode: PerformanceMode) => void;
  setBackgroundKind: (kind: BackgroundKind) => void;
  setBackgroundPreset: (preset: string) => void;
  setBackgroundPath: (path: string | null) => void;
  setBackgroundUrl: (url: string | null) => void;
  setNowPlayingBackground: (value: NowPlayingBackground) => void;
  setLanguage: (language: Language) => void;
  setAutostart: (enabled: boolean) => void;
  setHotkey: (action: string, combo: string) => void;
  resetHotkeys: () => void;
  setVolume: (volume: number) => void;
  setMuted: (muted: boolean) => void;
  setSpeed: (speed: number) => void;
  setHq: (hq: boolean) => void;
  setEqEnabled: (enabled: boolean) => void;
  setEqBand: (band: "eqLow" | "eqMid" | "eqHigh", value: number) => void;
  setOutputDevice: (id: string) => void;
  setAudioQuality: (quality: AudioQuality) => void;
  setProfileName: (name: string) => void;
  setShowLyrics: (value: boolean) => void;
  resetAll: () => void;
}

function clean(incoming: Partial<AppSettings> | null | undefined): AppSettings {
  if (!incoming) return { ...DEFAULT_SETTINGS };
  const merged: AppSettings = {
    ...DEFAULT_SETTINGS,
    ...incoming,
    hotkeys: { ...DEFAULT_HOTKEYS, ...(incoming.hotkeys ?? {}) },
  };
  merged.volume = Math.min(1, Math.max(0, Number(merged.volume) || 0));
  merged.speed = Math.min(2, Math.max(0.5, Number(merged.speed) || 1));
backgroundBlur: Math.min(100, Math.max(0, Number(merged.backgroundBlur) || 0));
    merged.backgroundDim = Math.min(95, Math.max(0, Number(merged.backgroundDim) || 0));
    if (merged.nowPlayingBackground !== "settings") merged.nowPlayingBackground = "cover";
  merged.accent = /^#[0-9a-f]{6}$/i.test(merged.accent) ? merged.accent : DEFAULT_SETTINGS.accent;
  return merged;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  ...DEFAULT_SETTINGS,
  hydrated: false,

  hydrate: async () => {
    try {
      const remote = await loadSettings();
      set({ ...clean(remote), hydrated: true });
    } catch {
      set({ ...clean(null), hydrated: true });
    }
  },

  patch: (partial) => set(partial),

  setTheme: (theme) => set({ theme, accent: themeAccent(theme, get().accent) }),

  setAccent: (accent) => set({ accent, theme: "custom" }),

  setPerformance: (performance) => set({ performance }),

  setBackgroundKind: (backgroundKind) => set({ backgroundKind }),

  setBackgroundPreset: (backgroundPreset) => set({ backgroundPreset }),

  setBackgroundPath: (backgroundPath) => set({ backgroundPath }),

  setBackgroundUrl: (backgroundUrl) => set({ backgroundUrl }),

  setNowPlayingBackground: (nowPlayingBackground) => set({ nowPlayingBackground }),

  setLanguage: (language) => set({ language }),

  setAutostart: (autostart) => set({ autostart }),

  setHotkey: (action, combo) =>
    set((state) => ({ hotkeys: { ...state.hotkeys, [action]: combo } })),

  resetHotkeys: () => set({ hotkeys: { ...DEFAULT_HOTKEYS } }),

  setVolume: (volume) =>
    set({ volume: Math.min(1, Math.max(0, volume)), muted: volume === 0 }),

  setMuted: (muted) => set({ muted }),

  setSpeed: (speed) => set({ speed: Math.min(2, Math.max(0.5, speed)) }),

  setHq: (hq) => set({ hq }),

  setEqEnabled: (eqEnabled) => set({ eqEnabled }),

  setEqBand: (band, value) =>
    set({ [band]: Math.min(12, Math.max(-12, value)) } as Partial<SettingsState>),

  setOutputDevice: (outputDeviceId) => set({ outputDeviceId }),

  setAudioQuality: (audioQuality) => set({ audioQuality }),

  setProfileName: (profileName) => set({ profileName }),

  setShowLyrics: (showLyrics) => set({ showLyrics }),

  resetAll: () => set({ ...DEFAULT_SETTINGS }),
}));

function pickSettings(state: AppSettings): AppSettings {
  return {
    theme: state.theme,
    accent: state.accent,
    performance: state.performance,
    backgroundKind: state.backgroundKind,
    backgroundPreset: state.backgroundPreset,
    backgroundPath: state.backgroundPath,
    backgroundUrl: state.backgroundUrl,
    backgroundBlur: state.backgroundBlur,
    backgroundDim: state.backgroundDim,
    nowPlayingBackground: state.nowPlayingBackground,
    language: state.language,
    autostart: state.autostart,
    hotkeys: { ...state.hotkeys },
    volume: state.volume,
    muted: state.muted,
    speed: state.speed,
    hq: state.hq,
    eqEnabled: state.eqEnabled,
    eqLow: state.eqLow,
    eqMid: state.eqMid,
    eqHigh: state.eqHigh,
    outputDeviceId: state.outputDeviceId,
    audioQuality: state.audioQuality,
    normalizeVolume: state.normalizeVolume,
    gapless: state.gapless,
    cacheLimitMb: state.cacheLimitMb,
    profileName: state.profileName,
    showLyrics: state.showLyrics,
  };
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;

export function persistSettings(): void {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    void saveSettings(pickSettings(useSettingsStore.getState())).catch(() => undefined);
  }, 220);
}

useSettingsStore.subscribe((state, previous) => {
  if (!state.hydrated) return;
  const keys = Object.keys(DEFAULT_SETTINGS) as Array<keyof AppSettings>;
  const changed = keys.some((key) => state[key] !== previous[key]);
  if (changed) persistSettings();
});

export function currentSettingsSnapshot(): AppSettings {
  return clean(pickSettings(useSettingsStore.getState()));
}