import { Volume2, VolumeX } from "lucide-react";
import { CoverArt } from "../CoverArt";
import { formatClock } from "../../lib/tauri";
import { usePlayerStore } from "../../store/playerStore";
import { useSettingsStore } from "../../store/settingsStore";
import { useLibraryStore } from "../../store/libraryStore";
import { Popover, Slider } from "../common/Controls";
import { EqualizerPanel } from "./EqualizerPanel";
import { QueuePanel } from "./QueuePanel";
import { LyricsPanel } from "./LyricsPanel";
import { OutputPanel } from "./OutputPanel";
import {
  DislikeButton,
  EqualizerButton,
  HqButton,
  LikeButton,
  LyricsButton,
  NextButton,
  OutputButton,
  PlayButton,
  PrevButton,
  QueueButton,
  RepeatButton,
  ShuffleButton,
} from "./Transport";
import { useT } from "../../lib/i18n";

interface Props {
  seek: (seconds: number) => void;
  skip: (delta: number) => void;
}

export function PlayerBar({ seek, skip }: Props) {
  const t = useT();
  const current = usePlayerStore((s) => s.current);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const volume = useSettingsStore((s) => s.volume);
  const muted = useSettingsStore((s) => s.muted);
  const setVolume = useSettingsStore((s) => s.setVolume);
  const setMuted = useSettingsStore((s) => s.setMuted);
  const setView = useLibraryStore((s) => s.setView);

  const total = duration || (current?.durationMs ?? 0) / 1000;
  const percent = Math.round((muted ? 0 : volume) * 100);

  return (
    <footer className="relative z-30 px-3 pb-3 pt-1">
      <div className="glass relative flex items-center gap-4 rounded-2xl px-4 py-3">
        <button
          type="button"
          onClick={() => setView("nowplaying")}
          title={t("player.expand")}
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
        >
          <div className="relative shrink-0">
            <CoverArt
              coverPath={current?.coverPath ?? null}
              alt={current?.title ?? t("player.nothing")}
              className="h-[54px] w-[54px] rounded-xl"
            />
            {isPlaying && current && (
              <span className="absolute -bottom-1 -right-1 flex h-5 items-end gap-[2px] rounded-md bg-black/85 px-1 py-[5px]">
                <span
                  className="eq-bar h-2 w-[2px] rounded-full bg-accent"
                  style={{ animationDelay: "0ms" }}
                />
                <span
                  className="eq-bar h-2 w-[2px] rounded-full bg-accent"
                  style={{ animationDelay: "200ms" }}
                />
                <span
                  className="eq-bar h-2 w-[2px] rounded-full bg-accent"
                  style={{ animationDelay: "400ms" }}
                />
              </span>
            )}
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-white">
              {current?.title ?? t("player.nothing")}
            </div>
            <div className="truncate text-xs text-sc-muted">
              {current?.artist ?? t("player.pick")}
            </div>
          </div>
        </button>

        <div className="flex shrink-0 flex-col items-center gap-1.5">
          <div className="flex items-center gap-0.5">
            <div className="mr-1 hidden items-center lg:flex">
              <LikeButton size="sm" />
              <DislikeButton size="sm" />
              <HqButton size="sm" />
            </div>
            <ShuffleButton size="sm" />
            <button
              type="button"
              title={t("player.seekBack")}
              onClick={() => skip(-10)}
              className="press hidden h-9 items-center rounded-xl px-2 text-[11px] font-semibold text-white/45 hover:bg-white/10 hover:text-white 2xl:flex"
            >
              −10
            </button>
            <PrevButton size="sm" />
            <span className="mx-1.5">
              <PlayButton />
            </span>
            <NextButton size="sm" />
            <button
              type="button"
              title={t("player.seekForward")}
              onClick={() => skip(10)}
              className="press hidden h-9 items-center rounded-xl px-2 text-[11px] font-semibold text-white/45 hover:bg-white/10 hover:text-white 2xl:flex"
            >
              +10
            </button>
            <RepeatButton size="sm" />
          </div>
          <div className="flex w-[440px] max-w-[42vw] items-center gap-2 text-[11px] tabular-nums text-sc-muted">
            <span className="w-9 text-right">{formatClock(currentTime)}</span>
            <Slider
              value={Number.isFinite(currentTime) ? currentTime : 0}
              min={0}
              max={total || 0}
              step={0.1}
              ariaLabel={t("np.kicker")}
              onChange={(value) => seek(value)}
              className="min-w-0 flex-1"
            />
            <span className="w-9">{formatClock(total)}</span>
          </div>
        </div>

        <div className="flex min-w-0 flex-1 items-center justify-end gap-1">
          <div className="hidden items-center xl:flex">
            <Popover
              align="center"
              width="w-[400px]"
              trigger={({ toggle }) => <QueueButton onClick={toggle} />}
            >
              {() => <QueuePanel />}
            </Popover>
            <Popover
              align="center"
              width="w-[380px]"
              trigger={({ toggle }) => (
                <EqualizerButton active={false} onClick={toggle} />
              )}
            >
              {() => <EqualizerPanel />}
            </Popover>
            <Popover
              align="center"
              width="w-[400px]"
              trigger={({ toggle }) => <LyricsButton active={false} onClick={toggle} />}
            >
              {() => <LyricsPanel />}
            </Popover>
            <Popover
              align="center"
              width="w-[330px]"
              trigger={({ toggle }) => <OutputButton onClick={toggle} />}
            >
              {() => <OutputPanel />}
            </Popover>
          </div>
          <div className="flex items-center gap-2 rounded-xl px-1.5 py-1">
            <button
              type="button"
              title={muted ? t("player.volume") : t("player.mute")}
              aria-label={muted ? t("player.volume") : t("player.mute")}
              onClick={() => setMuted(!muted)}
              className={`press flex h-9 w-9 items-center justify-center rounded-xl transition hover:bg-white/10 ${
                muted || volume === 0 ? "text-accent" : "text-white/60 hover:text-white"
              }`}
            >
              {muted || volume === 0 ? (
                <VolumeX className="h-[18px] w-[18px]" />
              ) : (
                <Volume2 className="h-[18px] w-[18px]" />
              )}
            </button>
            <Slider
              value={muted ? 0 : volume}
              min={0}
              max={1}
              step={0.01}
              ariaLabel={t("player.volume")}
              onChange={(value) => setVolume(value)}
              className="w-[104px]"
            />
            <span className="w-10 text-right text-xs tabular-nums text-white/75">{percent}%</span>
          </div>
        </div>
      </div>
    </footer>
  );
}