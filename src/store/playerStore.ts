import { create } from "zustand";
import type { RepeatMode, Track } from "../types";
import { setReaction } from "../lib/tauri";
import { useLibraryStore } from "./libraryStore";

function shuffleCopy<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function resolveTrack(state: PlayerState, trackId: string): Track | null {
  if (state.current?.id === trackId) return state.current;
  const fromQueue = state.queue.find((track) => track.id === trackId);
  if (fromQueue) return fromQueue;
  return useLibraryStore.getState().tracks.find((track) => track.id === trackId) ?? null;
}

interface PlayerState {
  current: Track | null;
  queue: Track[];
  queueIndex: number;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  shuffle: boolean;
  repeat: RepeatMode;
  history: Track[];
  setPlaying: (isPlaying: boolean) => void;
  setProgress: (currentTime: number, duration: number) => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  playTrack: (track: Track, context?: Track[]) => void;
  playAtIndex: (index: number) => void;
  next: () => Track | null;
  prev: () => Track | null;
  toggleLike: (trackId: string) => void;
  toggleDislike: (trackId: string) => void;
  addToQueue: (track: Track) => void;
  addToQueueNext: (track: Track) => void;
  removeFromQueue: (index: number) => void;
  clearQueue: () => void;
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  current: null,
  queue: [],
  queueIndex: -1,
  isPlaying: false,
  currentTime: 0,
  duration: 0,
  shuffle: false,
  repeat: "off",
  history: [],
  setPlaying: (isPlaying) => set({ isPlaying }),
  setProgress: (currentTime, duration) => set({ currentTime, duration }),
  toggleShuffle: () => {
    const { shuffle, queue, current } = get();
    if (!current) {
      set({ shuffle: !shuffle });
      return;
    }
    if (!shuffle) {
      const rest = queue.filter((track) => track.id !== current.id);
      set({ shuffle: true, queue: [current, ...shuffleCopy(rest)], queueIndex: 0 });
    } else {
      set({ shuffle: false });
    }
  },
  cycleRepeat: () =>
    set((state) => ({
      repeat: state.repeat === "off" ? "all" : state.repeat === "all" ? "one" : "off",
    })),
  playTrack: (track, context) => {
    const { shuffle } = get();
    const ctx = context && context.length ? context : [track];
    let queue = ctx;
    let queueIndex = Math.max(
      0,
      ctx.findIndex((item) => item.id === track.id),
    );
    if (shuffle) {
      const rest = ctx.filter((item) => item.id !== track.id);
      queue = [track, ...shuffleCopy(rest)];
      queueIndex = 0;
    }
    set({
      current: track,
      queue,
      queueIndex,
      isPlaying: true,
      currentTime: 0,
      history: [track, ...get().history.filter((item) => item.id !== track.id)].slice(0, 50),
    });
  },
  playAtIndex: (index) => {
    const { queue } = get();
    if (index < 0 || index >= queue.length) return;
    set({
      current: queue[index],
      queueIndex: index,
      isPlaying: true,
      currentTime: 0,
    });
  },
  next: () => {
    const { queue, queueIndex, repeat, current } = get();
    if (!queue.length) return current;
    if (repeat === "one") return current;
    const nextIndex = queueIndex + 1;
    if (nextIndex < queue.length) {
      const track = queue[nextIndex];
      set({ current: track, queueIndex: nextIndex, isPlaying: true, currentTime: 0 });
      return track;
    }
    if (repeat === "all") {
      const track = queue[0];
      set({ current: track, queueIndex: 0, isPlaying: true, currentTime: 0 });
      return track;
    }
    set({ isPlaying: false });
    return current;
  },
  prev: () => {
    const { queue, queueIndex, currentTime, current } = get();
    if (!queue.length) return current;
    if (currentTime > 3 && current) {
      set({ currentTime: 0 });
      return current;
    }
    const prevIndex = queueIndex <= 0 ? 0 : queueIndex - 1;
    const track = queue[prevIndex];
    set({ current: track, queueIndex: prevIndex, isPlaying: true, currentTime: 0 });
    return track;
  },
  toggleLike: (trackId) => {
    const source = resolveTrack(get(), trackId);
    if (!source) return;
    const liked = !source.liked;
    set((state) => ({
      current: state.current?.id === trackId ? { ...state.current, liked, disliked: false } : state.current,
      queue: state.queue.map((track) =>
        track.id === trackId ? { ...track, liked, disliked: false } : track,
      ),
    }));
    useLibraryStore.getState().patchTrack(trackId, { liked, disliked: false });
    void setReaction(trackId, liked, false);
  },
  toggleDislike: (trackId) => {
    const source = resolveTrack(get(), trackId);
    if (!source) return;
    const disliked = !source.disliked;
    set((state) => ({
      current: state.current?.id === trackId ? { ...state.current, disliked, liked: false } : state.current,
      queue: state.queue.map((track) =>
        track.id === trackId ? { ...track, disliked, liked: false } : track,
      ),
    }));
    useLibraryStore.getState().patchTrack(trackId, { disliked, liked: false });
    void setReaction(trackId, false, disliked);
  },
  addToQueue: (track) => {
    set((state) => ({ queue: [...state.queue, track] }));
  },
  addToQueueNext: (track) => {
    set((state) => {
      const queue = [...state.queue];
      queue.splice(Math.max(0, state.queueIndex + 1), 0, track);
      return { queue, queueIndex: state.queueIndex + 1 };
    });
  },
  removeFromQueue: (index) => {
    set((state) => ({ queue: state.queue.filter((_, position) => position !== index) }));
  },
  clearQueue: () => {
    set({ queue: [], queueIndex: -1 });
  },
}));