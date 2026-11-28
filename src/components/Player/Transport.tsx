import { useEffect, useRef, useState } from "react";
import {
  AlignLeft,
  Heart,
  ListMusic,
  MonitorSpeaker,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  ThumbsDown,
  Volume2,
  VolumeX,
} from "lucide-react";
import { usePlayerStore } from "../../store/playerStore";
import { useSettingsStore } from "../../store/settingsStore";
import { useT } from "../../lib/i18n";
import { loadLyrics } from "../../lib/tauri";

export function IconButton({
  onClick,
  title,
  active = false,
  disabled = false,
  dot = false,
  pulseKey,
  className = "",
  children,
}: {
  onClick?: () => void;
  title: string;
  active?: boolean;
  disabled?: boolean;
  dot?: boolean;
  pulseKey?: number | string | boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const [pulse, setPulse] = useState(false);
  const first = useRef(true);

  useEffect(() => {
    if (!pulseKey) return;
    if (first.current) {
      first.current = false;
      return;
    }
    setPulse(true);
    const timer = setTimeout(() => setPulse(false), 430);
    return () => clearTimeout(timer);
  }, [pulseKey]);

  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={`press relative flex h-9 w-9 items-center justify-center rounded-xl transition ${
        active ? "text-accent" : "text-white/55 hover:bg-white/10 hover:text-white"
      } ${disabled ? "pointer-events-none opacity-30" : ""} ${className}`}
    >
      <span className={pulse ? "animate-pulse-heart" : ""}>{children}</span>
      {dot && (
        <span
          className={`absolute bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full ${
            active ? "bg-accent" : "bg-white/45"
          }`}
        />
      )}
    </button>
  );
}

export function PlayButton({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const t = useT();
  const current = usePlayerStore((s) => s.current);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const setPlaying = usePlayerStore((s) => s.setPlaying);

  const dimensions =
    size === "lg" ? "h-[76px] w-[76px]" : size === "sm" ? "h-10 w-10" : "h-14 w-14";
  const iconSize = size === "lg" ? "h-9 w-9" : size === "sm" ? "h-4 w-4" : "h-6 w-6";

  return (
    <button
      type="button"
      title={isPlaying ? t("player.pause") : t("player.play")}
      aria-label={isPlaying ? t("player.pause") : t("player.play")}
      disabled={!current}
      onClick={() => current && setPlaying(!isPlaying)}
      className={`press group flex ${dimensions} shrink-0 items-center justify-center rounded-full bg-white text-black shadow-cover transition disabled:opacity-40 ${
        size === "lg" ? "hover-lift hover-glow" : ""
      } hover:bg-accent hover:text-white`}
    >
      {isPlaying ? (
        <Pause className={`${iconSize} fill-current`} />
      ) : (
        <Play className={`${iconSize} ml-0.5 fill-current`} />
      )}
    </button>
  );
}

export function LikeButton({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const t = useT();
  const current = usePlayerStore((s) => s.current);
  const toggleLike = usePlayerStore((s) => s.toggleLike);
  const iconSize = size === "lg" ? "h-6 w-6" : size === "sm" ? "h-4 w-4" : "h-5 w-5";
  const liked = Boolean(current?.liked);
  return (
    <IconButton
      title={t("player.like")}
      active={liked}
      pulseKey={liked}
      onClick={() => current && toggleLike(current.id)}
      className={liked ? "" : ""}
    >
      <Heart className={`${iconSize} ${liked ? "fill-accent text-accent" : ""}`} />
    </IconButton>
  );
}

export function DislikeButton({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const t = useT();
  const current = usePlayerStore((s) => s.current);
  const toggleDislike = usePlayerStore((s) => s.toggleDislike);
  const iconSize = size === "lg" ? "h-6 w-6" : size === "sm" ? "h-4 w-4" : "h-5 w-5";
  const disliked = Boolean(current?.disliked);
  return (
    <IconButton
      title={t("player.dislike")}
      active={disliked}
      onClick={() => current && toggleDislike(current.id)}
    >
      <ThumbsDown className={`${iconSize} ${disliked ? "fill-accent" : ""}`} />
    </IconButton>
  );
}

export function ShuffleButton({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const t = useT();
  const shuffle = usePlayerStore((s) => s.shuffle);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const iconSize = size === "lg" ? "h-6 w-6" : size === "sm" ? "h-4 w-4" : "h-5 w-5";
  return (
    <IconButton title={t("player.shuffle")} active={shuffle} dot onClick={toggleShuffle}>
      <Shuffle className={`${iconSize} ${shuffle ? "text-accent" : ""}`} />
    </IconButton>
  );
}

export function RepeatButton({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const t = useT();
  const repeat = usePlayerStore((s) => s.repeat);
  const cycleRepeat = usePlayerStore((s) => s.cycleRepeat);
  const iconSize = size === "lg" ? "h-6 w-6" : size === "sm" ? "h-4 w-4" : "h-5 w-5";
  const Icon = repeat === "one" ? Repeat1 : Repeat;
  const title =
    repeat === "one" ? t("player.repeatOne") : repeat === "all" ? t("player.repeatAll") : t("player.repeat");
  return (
    <IconButton title={title} active={repeat !== "off"} dot onClick={cycleRepeat}>
      <Icon className={`${iconSize} ${repeat !== "off" ? "text-accent" : ""}`} />
    </IconButton>
  );
}

export function EqualizerButton({
  size = "md",
  onClick,
  active,
}: {
  size?: "sm" | "md" | "lg";
  onClick: () => void;
  active: boolean;
}) {
  const t = useT();
  const iconSize = size === "lg" ? "h-6 w-6" : size === "sm" ? "h-4 w-4" : "h-5 w-5";
  return (
    <IconButton title={t("player.equalizer")} active={active} onClick={onClick}>
      <SlidersHorizontal className={`${iconSize} ${active ? "text-accent" : ""}`} />
    </IconButton>
  );
}

export function QueueButton({
  size = "md",
  onClick,
}: {
  size?: "sm" | "md" | "lg";
  onClick: () => void;
}) {
  const t = useT();
  const iconSize = size === "lg" ? "h-6 w-6" : size === "sm" ? "h-4 w-4" : "h-5 w-5";
  return (
    <IconButton title={t("player.queue")} onClick={onClick}>
      <ListMusic className={`${iconSize}`} />
    </IconButton>
  );
}

export function LyricsButton({
  size = "md",
  onClick,
  active,
}: {
  size?: "sm" | "md" | "lg";
  onClick: () => void;
  active: boolean;
}) {
  const t = useT();
  const iconSize = size === "lg" ? "h-6 w-6" : size === "sm" ? "h-4 w-4" : "h-5 w-5";
  return (
    <IconButton title={t("player.lyrics")} active={active} onClick={onClick}>
      <AlignLeft className={`${iconSize} ${active ? "text-accent" : ""}`} />
    </IconButton>
  );
}

export function OutputButton({
  size = "md",
  onClick,
  deviceLabel,
}: {
  size?: "sm" | "md" | "lg";
  onClick: () => void;
  deviceLabel?: string;
}) {
  const t = useT();
  const iconSize = size === "lg" ? "h-6 w-6" : size === "sm" ? "h-4 w-4" : "h-5 w-5";
  return (
    <IconButton title={`${t("player.output")}${deviceLabel ? `: ${deviceLabel}` : ""}`} onClick={onClick}>
      <MonitorSpeaker className={`${iconSize}`} />
    </IconButton>
  );
}

export function HqButton({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const t = useT();
  const hq = useSettingsStore((s) => s.hq);
  const setHq = useSettingsStore((s) => s.setHq);
  const current = usePlayerStore((s) => s.current);
  const lossless = current ? /\.(flac|wav|alac|aiff?)$/i.test(current.path) : false;
  const iconSize = size === "lg" ? "h-5 w-5" : size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4";
  return (
    <IconButton title={t("player.hq")} active={hq} onClick={() => setHq(!hq)} dot={lossless}>
      <span className="flex items-center gap-1">
        <Sparkles className={`${iconSize} ${hq ? "text-accent" : ""}`} />
        {size !== "sm" && (
          <span className={`text-[10px] font-bold ${hq ? "text-accent" : "text-white/55"}`}>HQ</span>
        )}
      </span>
    </IconButton>
  );
}

export function PrevButton({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const t = useT();
  const prev = usePlayerStore((s) => s.prev);
  const iconSize = size === "lg" ? "h-7 w-7" : size === "sm" ? "h-4 w-4" : "h-5 w-5";
  return (
    <IconButton title={t("player.prev")} className="hover-lift" onClick={() => prev()}>
      <SkipBack className={`${iconSize} fill-white/90`} />
    </IconButton>
  );
}

export function NextButton({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const t = useT();
  const next = usePlayerStore((s) => s.next);
  const iconSize = size === "lg" ? "h-7 w-7" : size === "sm" ? "h-4 w-4" : "h-5 w-5";
  return (
    <IconButton title={t("player.next")} className="hover-lift" onClick={() => next()}>
      <SkipForward className={`${iconSize} fill-white/90`} />
    </IconButton>
  );
}

export function useLyrics() {
  const current = usePlayerStore((s) => s.current);
  const [lyrics, setLyrics] = useState("");
  const [loading, setLoading] = useState(false);
  const showLyrics = useSettingsStore((s) => s.showLyrics);

  useEffect(() => {
    let cancelled = false;
    if (!current) {
      setLyrics("");
      return;
    }
    setLoading(true);
    void loadLyrics(current.path)
      .then((text) => {
        if (!cancelled) setLyrics(text);
      })
      .catch(() => {
        if (!cancelled) setLyrics("");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [current?.id]);

  return { lyrics, loading, showLyrics };
}

export { Volume2, VolumeX };