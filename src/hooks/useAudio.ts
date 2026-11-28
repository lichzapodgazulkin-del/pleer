import { useCallback, useEffect, useRef } from "react";
import { usePlayerStore } from "../store/playerStore";
import { fileUrl, incrementPlay, updateSmtc } from "../lib/tauri";
import { registerAudio } from "../lib/audioControl";
import { useLibraryStore } from "../store/libraryStore";
import { useSettingsStore } from "../store/settingsStore";

interface EqNodes {
  low: BiquadFilterNode;
  mid: BiquadFilterNode;
  high: BiquadFilterNode;
}

export function useAudio() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const contextRef = useRef<AudioContext | null>(null);
  const eqRef = useRef<EqNodes | null>(null);
  const graphRef = useRef<Promise<void> | null>(null);
  const countedRef = useRef<string | null>(null);
  const sinkRef = useRef<string>("");
  const current = usePlayerStore((s) => s.current);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const repeat = usePlayerStore((s) => s.repeat);
  const setPlaying = usePlayerStore((s) => s.setPlaying);
  const setProgress = usePlayerStore((s) => s.setProgress);
  const next = usePlayerStore((s) => s.next);

  const volume = useSettingsStore((s) => s.volume);
  const muted = useSettingsStore((s) => s.muted);
  const speed = useSettingsStore((s) => s.speed);
  const eqEnabled = useSettingsStore((s) => s.eqEnabled);
  const eqLow = useSettingsStore((s) => s.eqLow);
  const eqMid = useSettingsStore((s) => s.eqMid);
  const eqHigh = useSettingsStore((s) => s.eqHigh);
  const outputDeviceId = useSettingsStore((s) => s.outputDeviceId);
  const normalizeVolume = useSettingsStore((s) => s.normalizeVolume);

  const applyEq = useCallback(() => {
    const nodes = eqRef.current;
    const context = contextRef.current;
    if (!nodes || !context) return;
    const { eqEnabled, eqLow, eqMid, eqHigh } = useSettingsStore.getState();
    const now = context.currentTime;
    nodes.low.gain.setTargetAtTime(eqEnabled ? eqLow : 0, now, 0.02);
    nodes.mid.gain.setTargetAtTime(eqEnabled ? eqMid : 0, now, 0.02);
    nodes.high.gain.setTargetAtTime(eqEnabled ? eqHigh : 0, now, 0.02);
  }, []);

  /**
   * Web Audio-граф создаётся лениво и только если контекст реально запущен:
   * подвешенный AudioContext прогоняет звук в никуда — это тишина.
   * Если поднять контекст не удалось, играем напрямую через элемент.
   */
  const ensureGraph = useCallback((): Promise<void> => {
    if (graphRef.current) return graphRef.current;
    const audio = audioRef.current;
    if (!audio) return Promise.resolve();
    graphRef.current = (async () => {
      try {
        const context = new AudioContext();
        if (context.state !== "running") {
          try {
            await context.resume();
          } catch {
            /* нет активации — уходим на прямое воспроизведение */
          }
        }
        if (context.state !== "running") {
          void context.close().catch(() => undefined);
          return;
        }
        const source = context.createMediaElementSource(audio);
        const low = context.createBiquadFilter();
        low.type = "lowshelf";
        low.frequency.value = 160;
        const mid = context.createBiquadFilter();
        mid.type = "peaking";
        mid.frequency.value = 1200;
        mid.Q.value = 0.8;
        const high = context.createBiquadFilter();
        high.type = "highshelf";
        high.frequency.value = 6000;
        source.connect(low);
        low.connect(mid);
        mid.connect(high);
        high.connect(context.destination);
        contextRef.current = context;
        eqRef.current = { low, mid, high };
        applyEq();
      } catch {
        contextRef.current = null;
        eqRef.current = null;
      }
    })();
    return graphRef.current;
  }, [applyEq]);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = "metadata";
    // обязателен для Web Audio: без него MediaElementAudioSourceNode отдаёт тишину
    audio.crossOrigin = "anonymous";
    audioRef.current = audio;
    registerAudio(audio);

    const onTime = () => {
      setProgress(audio.currentTime, audio.duration || 0);
      const track = usePlayerStore.getState().current;
      if (
        track &&
        countedRef.current !== track.id &&
        audio.duration > 0 &&
        audio.currentTime / audio.duration >= 0.3
      ) {
        countedRef.current = track.id;
        void incrementPlay(track.id).then(() => {
          void useLibraryStore.getState().hydrate();
        });
      }
    };
    const onEnded = () => {
      const mode = usePlayerStore.getState().repeat;
      if (mode === "one") {
        audio.currentTime = 0;
        void audio.play();
        return;
      }
      next();
    };
    const onPlay = () => {
      void ensureGraph();
      const context = contextRef.current;
      if (context && context.state === "suspended") void context.resume();
      setPlaying(true);
    };
    const onPause = () => setPlaying(false);
    const onError = () => {
      setPlaying(false);
      setProgress(0, 0);
    };

    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("error", onError);
    audio.addEventListener("loadedmetadata", onTime);

    return () => {
      audio.pause();
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("error", onError);
      audio.removeEventListener("loadedmetadata", onTime);
      if (contextRef.current) void contextRef.current.close().catch(() => undefined);
      contextRef.current = null;
      eqRef.current = null;
      graphRef.current = null;
      registerAudio(null);
      audioRef.current = null;
    };
  }, [ensureGraph, next, setPlaying, setProgress]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!current) {
      audio.removeAttribute("src");
      audio.load();
      void updateSmtc({ title: "", artist: "", playing: false });
      return;
    }
    countedRef.current = null;
    const src = fileUrl(current.path);
    if (!src) return;
    audio.src = src;
    audio.load();
    if (isPlaying) {
      void ensureGraph().then(() => audio.play()).catch(() => setPlaying(false));
    }
    void updateSmtc({
      title: current.title,
      artist: current.artist,
      playing: isPlaying,
    });
  }, [current?.id, ensureGraph, setPlaying]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const context = contextRef.current;
    if (isPlaying) {
      if (context && context.state === "suspended") void context.resume();
      void ensureGraph().then(() => audio.play()).catch(() => setPlaying(false));
    } else {
      audio.pause();
    }
    if (current) {
      void updateSmtc({
        title: current.title,
        artist: current.artist,
        playing: isPlaying,
      });
    }
  }, [isPlaying, current, ensureGraph, setPlaying]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.loop = repeat === "one";
  }, [repeat]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.playbackRate = speed > 0 ? speed : 1;
  }, [speed]);

  useEffect(() => {
    applyEq();
  }, [applyEq, eqEnabled, eqLow, eqMid, eqHigh]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const track = usePlayerStore.getState().current;
    if (!track) return;
    audio.preservesPitch = true;
  }, [current?.id]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = normalizeVolume ? Math.min(1, volume * 1.08) : muted ? 0 : volume;
  }, [normalizeVolume, volume, muted]);

  useEffect(() => {
    const audio = audioRef.current as (HTMLAudioElement & { setSinkId?: (id: string) => Promise<void> }) | null;
    if (!audio || typeof audio.setSinkId !== "function") return;
    if (sinkRef.current === outputDeviceId) return;
    sinkRef.current = outputDeviceId;
    void audio.setSinkId(outputDeviceId).catch(() => undefined);
  }, [outputDeviceId]);

  const seek = (seconds: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const limit = Number.isFinite(audio.duration) ? audio.duration : seconds;
    audio.currentTime = Math.max(0, Math.min(seconds, limit));
    setProgress(audio.currentTime, audio.duration || 0);
  };

  const skip = (delta: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    seek(audio.currentTime + delta);
  };

  return { seek, skip, audioRef };
}