import { invoke } from "@tauri-apps/api/core";
import { convertFileSrc } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import { open, save } from "@tauri-apps/plugin-dialog";
import type { AppSettings, Library, RecsPayload, StorageInfo, Track } from "../types";

export const AUDIO_FILTERS = [
  {
    name: "Audio",
    extensions: ["mp3", "wav", "flac", "m4a", "ogg", "aac", "wma"],
  },
] as Array<{ name: string; extensions: string[] }>;

export function fileUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  try {
    // убираем Windows-вербатим префикс \\?\ — ассет-протокол его не понимает
    const cleaned = path.replace(/^\\\\\?\\UNC\\/i, "\\\\").replace(/^\\\\\?\\/, "");
    return convertFileSrc(cleaned);
  } catch {
    return null;
  }
}

export async function loadLibrary(): Promise<Library> {
  return invoke<Library>("get_library");
}

export async function importPaths(paths: string[]): Promise<Track[]> {
  return invoke<Track[]>("import_paths", { paths });
}

export async function removeTrack(id: string): Promise<Library> {
  return invoke<Library>("remove_track", { id });
}

export async function incrementPlay(id: string): Promise<void> {
  await invoke("increment_play", { id });
}

export async function setReaction(id: string, liked: boolean, disliked: boolean): Promise<Library> {
  return invoke<Library>("set_reaction", { id, liked, disliked });
}

export async function createPlaylist(name: string): Promise<Library> {
  return invoke<Library>("create_playlist", { name });
}

export async function renamePlaylist(id: string, name: string): Promise<Library> {
  return invoke<Library>("rename_playlist", { id, name });
}

export async function deletePlaylist(id: string): Promise<Library> {
  return invoke<Library>("delete_playlist", { id });
}

export async function addToPlaylist(playlistId: string, trackId: string): Promise<Library> {
  return invoke<Library>("add_to_playlist", { playlistId, trackId });
}

export async function removeFromPlaylist(
  playlistId: string,
  trackId: string,
): Promise<Library> {
  return invoke<Library>("remove_from_playlist", { playlistId, trackId });
}

export async function getRecommendations(seedId?: string | null): Promise<RecsPayload> {
  return invoke<RecsPayload>("get_recommendations", { seedId: seedId ?? null });
}

export async function updateSmtc(payload: {
  title: string;
  artist: string;
  playing: boolean;
}): Promise<void> {
  await invoke("update_smtc", payload);
}

export async function pickAudioFiles(): Promise<string[] | null> {
  const selected = await open({
    multiple: true,
    directory: false,
    filters: [...AUDIO_FILTERS],
  });
  if (!selected) return null;
  return Array.isArray(selected) ? selected : [selected];
}

export async function pickMusicFolder(): Promise<string | null> {
  const selected = await open({
    directory: true,
    multiple: false,
  });
  if (!selected) return null;
  return Array.isArray(selected) ? selected[0] : selected;
}

export async function pickImageFile(): Promise<string | null> {
  const selected = await open({
    multiple: false,
    directory: false,
    filters: [
      {
        name: "Images",
        extensions: ["png", "jpg", "jpeg", "webp", "gif", "bmp"],
      },
    ],
  });
  if (!selected) return null;
  return Array.isArray(selected) ? selected[0] : selected;
}

export async function loadSettings(): Promise<AppSettings> {
  return invoke<AppSettings>("get_settings");
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await invoke("save_settings", { payload: settings });
}

export async function setAutostart(enable: boolean): Promise<boolean> {
  return invoke<boolean>("set_autostart", { enable });
}

export async function autostartState(): Promise<boolean> {
  return invoke<boolean>("autostart_state");
}

export async function loadLyrics(path: string): Promise<string> {
  return invoke<string>("get_lyrics", { path });
}

export async function loadStorageInfo(): Promise<StorageInfo> {
  return invoke<StorageInfo>("storage_info");
}

export async function clearCache(): Promise<StorageInfo> {
  return invoke<StorageInfo>("clear_cache");
}

export async function openDataDir(): Promise<void> {
  await invoke("open_data_dir");
}

export async function dataDir(): Promise<string> {
  return invoke<string>("data_dir");
}

export async function importBackground(path: string): Promise<string> {
  return invoke<string>("import_background", { path });
}

export async function exportLibrary(): Promise<string> {
  return invoke<string>("export_library");
}

export async function importLibrary(raw: string): Promise<Library> {
  return invoke<Library>("import_library", { raw });
}

export async function writeTextFile(path: string, contents: string): Promise<void> {
  await invoke("write_text_file", { path, contents });
}

export async function readTextFile(path: string): Promise<string> {
  return invoke<string>("read_text_file", { path });
}

export async function pickJsonFile(): Promise<string | null> {
  const selected = await open({
    multiple: false,
    directory: false,
    filters: [{ name: "JSON", extensions: ["json"] }],
  });
  if (!selected) return null;
  return Array.isArray(selected) ? selected[0] : selected;
}

export async function pickSavePath(defaultName: string): Promise<string | null> {
  const selected = await save({ defaultPath: defaultName, filters: [{ name: "JSON", extensions: ["json"] }] });
  if (!selected) return null;
  return typeof selected === "string" ? selected : null;
}

export async function revealPath(path: string): Promise<void> {
  await invoke("reveal_path", { path });
}

export async function onMediaControl(
  handler: (action: string) => void,
): Promise<UnlistenFn> {
  return listen<string>("media-control", (event) => handler(event.payload));
}

export async function onDragDrop(
  handler: (paths: string[]) => void,
): Promise<UnlistenFn> {
  return getCurrentWebview().onDragDropEvent((event) => {
    if (event.payload.type === "drop") {
      handler(event.payload.paths);
    }
  });
}

export function formatDuration(ms: number): string {
  if (!ms || ms < 0 || !Number.isFinite(ms)) return "0:00";
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function formatClock(seconds: number): string {
  return formatDuration(Math.max(0, seconds) * 1000);
}
