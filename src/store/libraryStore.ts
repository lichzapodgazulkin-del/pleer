import { create } from "zustand";
import type { Library, Playlist, Track, ViewId } from "../types";
import { loadLibrary, removeTrack as removeTrackFromBackend } from "../lib/tauri";

interface LibraryState {
  tracks: Track[];
  playlists: Playlist[];
  view: ViewId;
  query: string;
  selectedPlaylistId: string | null;
  dragging: boolean;
  loading: boolean;
  setView: (view: ViewId) => void;
  setQuery: (query: string) => void;
  setSelectedPlaylist: (id: string | null) => void;
  setDragging: (dragging: boolean) => void;
  hydrate: () => Promise<void>;
  applyLibrary: (library: Library) => void;
  upsertTracks: (incoming: Track[]) => void;
  patchTrack: (id: string, patch: Partial<Track>) => void;
  removeTrack: (id: string) => Promise<void>;
}

export function filterTracks(tracks: Track[], query: string): Track[] {
  const q = query.trim().toLowerCase();
  if (!q) return tracks;
  return tracks.filter((track) =>
    [track.title, track.artist, track.album, track.genre].some((value) =>
      value.toLowerCase().includes(q),
    ),
  );
}

export function likedTracks(tracks: Track[]): Track[] {
  return tracks.filter((track) => track.liked);
}

export const useLibraryStore = create<LibraryState>((set, get) => ({
  tracks: [],
  playlists: [],
  view: "library",
  query: "",
  selectedPlaylistId: null,
  dragging: false,
  loading: true,
  setView: (view) => set({ view }),
  setQuery: (query) => set({ query }),
  setSelectedPlaylist: (id) => set({ selectedPlaylistId: id, view: "playlists" }),
  setDragging: (dragging) => set({ dragging }),
  applyLibrary: (library) =>
    set({
      tracks: library.tracks,
      playlists: library.playlists,
      loading: false,
    }),
  upsertTracks: (incoming) =>
    set((state) => {
      const map = new Map(state.tracks.map((track) => [track.id, track]));
      for (const track of incoming) map.set(track.id, track);
      return { tracks: Array.from(map.values()) };
    }),
  patchTrack: (id, patch) =>
    set((state) => ({
      tracks: state.tracks.map((track) => (track.id === id ? { ...track, ...patch } : track)),
    })),
  removeTrack: async (id) => {
    get().applyLibrary(await removeTrackFromBackend(id));
  },
  hydrate: async () => {
    const library = await loadLibrary();
    get().applyLibrary(library);
  },
}));