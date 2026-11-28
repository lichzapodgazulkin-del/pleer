import { usePlayerStore } from "../store/playerStore";

let element: HTMLAudioElement | null = null;

export function registerAudio(node: HTMLAudioElement | null): void {
  element = node;
}

export function seekTo(seconds: number): void {
  const audio = element;
  if (!audio) return;
  const limit = Number.isFinite(audio.duration) ? audio.duration : seconds;
  const next = Math.max(0, Math.min(seconds, limit));
  audio.currentTime = next;
  usePlayerStore.getState().setProgress(next, audio.duration || 0);
}