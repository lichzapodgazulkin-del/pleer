export type RepeatMode = "off" | "one" | "all";

export type ViewId =
  | "library"
  | "recommendations"
  | "playlists"
  | "queue"
  | "favorites"
  | "nowplaying"
  | "settings";

export type ThemeName = "soundcloud" | "dark" | "neon" | "forest" | "carmin" | "custom";

export type GlassMode = "beauty" | "lite";

export type PerformanceMode = "lite" | "medium" | "beauty";

export type BackgroundKind = "none" | "preset" | "file" | "url" | "online";

export type NowPlayingBackground = "cover" | "settings";

export type Language = "ru" | "en";

export type AudioQuality = "auto" | "high" | "lossless";

export interface Track {
  id: string;
  path: string;
  title: string;
  artist: string;
  album: string;
  genre: string;
  durationMs: number;
  coverPath: string | null;
  addedAt: number;
  playCount: number;
  liked?: boolean;
  disliked?: boolean;
}

export interface Playlist {
  id: string;
  name: string;
  trackIds: string[];
  createdAt: number;
}

export interface Library {
  tracks: Track[];
  playlists: Playlist[];
}

export interface RecsPayload {
  similar: Track[];
  frequent: Track[];
  recent: Track[];
}

export interface EqBands {
  low: number;
  mid: number;
  high: number;
}

export interface AppSettings {
  theme: ThemeName;
  accent: string;
  performance: PerformanceMode;
  backgroundKind: BackgroundKind;
  backgroundPreset: string;
  backgroundPath: string | null;
  backgroundUrl: string | null;
  backgroundBlur: number;
  backgroundDim: number;
  nowPlayingBackground: NowPlayingBackground;
  language: Language;
  autostart: boolean;
  hotkeys: Record<string, string>;
  volume: number;
  muted: boolean;
  speed: number;
  hq: boolean;
  eqEnabled: boolean;
  eqLow: number;
  eqMid: number;
  eqHigh: number;
  outputDeviceId: string;
  audioQuality: AudioQuality;
  normalizeVolume: boolean;
  gapless: boolean;
  cacheLimitMb: number;
  profileName: string;
  showLyrics: boolean;
}

export interface StorageInfo {
  dataDir: string;
  cacheDir: string;
  libraryBytes: number;
  coversBytes: number;
  backgroundsBytes: number;
  coverCount: number;
  trackCount: number;
  playlistCount: number;
  totalPlays: number;
}

export interface OnlineImage {
  id: string;
  url: string;
  thumb: string;
  title: string;
  author: string;
  source: string;
}