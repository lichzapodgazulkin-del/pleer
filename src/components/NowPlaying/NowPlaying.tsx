import { ChevronLeft, FolderOpen } from "lucide-react";
import { CoverArt } from "../CoverArt";
import { usePlayerStore } from "../../store/playerStore";
import { useSettingsStore } from "../../store/settingsStore";
import { useLibraryStore } from "../../store/libraryStore";
import { useCoverPalette } from "../../hooks/useCoverPalette";
import { useBackgroundSource } from "../Background/BackgroundLayer";
import { formatClock, revealPath } from "../../lib/tauri";
import { seekTo } from "../../lib/audioControl";
import { useT } from "../../lib/i18n";
import { Slider } from "../common/Controls";
import {
  DislikeButton,
  LikeButton,
  NextButton,
  PlayButton,
  PrevButton,
  RepeatButton,
  ShuffleButton,
} from "../Player/Transport";

export function NowPlaying() {
  const t = useT();
  const current = usePlayerStore((s) => s.current);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const queue = usePlayerStore((s) => s.queue);
  const queueIndex = usePlayerStore((s) => s.queueIndex);
  const playAtIndex = usePlayerStore((s) => s.playAtIndex);
  const setView = useLibraryStore((s) => s.setView);
  const volume = useSettingsStore((s) => s.volume);
  const muted = useSettingsStore((s) => s.muted);
  const setVolume = useSettingsStore((s) => s.setVolume);
  const setMuted = useSettingsStore((s) => s.setMuted);
  const performance = useSettingsStore((s) => s.performance);
  const ambientMode = useSettingsStore((s) => s.nowPlayingBackground);
  const setAmbientMode = useSettingsStore((s) => s.setNowPlayingBackground);
  const backgroundBlur = useSettingsStore((s) => s.backgroundBlur);
  const backgroundDim = useSettingsStore((s) => s.backgroundDim);

  const settingsBackground = useBackgroundSource();
  const hasSettingsBackground = Boolean(settingsBackground);
  // без выбранного в настройках фона показываем фон обложки, чтобы окно не пустовало
  const useCoverAmbient = ambientMode === "cover" || !hasSettingsBackground;

  const palette = useCoverPalette(current?.coverPath, performance !== "lite" && useCoverAmbient);

  if (!current) {
    return (
      <section className="flex h-full flex-col animate-fadein items-center justify-center gap-2">
        <p className="text-lg font-semibold">{t("np.empty")}</p>
        <p className="text-sm text-sc-muted">{t("np.empty.hint")}</p>
      </section>
    );
  }

  const total = duration || current.durationMs / 1000;
  const percent = Math.round((muted ? 0 : volume) * 100);
  const ambientBlurPx = backgroundBlur * 0.55;
  const upcoming = queue.slice(queueIndex + 1, queueIndex + 10);

  return (
    <section className="relative h-full animate-fadein overflow-y-auto">
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            useCoverAmbient && performance !== "lite"
              ? `radial-gradient(90% 70% at 50% 12%, ${palette.primary}55, transparent 62%),
                 radial-gradient(80% 70% at 80% 100%, ${palette.secondary}66, transparent 65%),
                 linear-gradient(180deg, rgb(0 0 0 / 0.35), rgb(0 0 0 / 0.72))`
              : "linear-gradient(180deg, rgb(0 0 0 / 0.35), rgb(0 0 0 / 0.72))",
        }}
      />
      {performance !== "lite" && useCoverAmbient && (
        <>
          <div
            className="particle animate-float"
            style={{
              width: 640,
              height: 640,
              left: "50%",
              top: "-18%",
              transform: "translateX(-50%)",
              background: palette.primary,
            }}
          />
          <div
            className="particle animate-float-slow"
            style={{
              width: 520,
              height: 520,
              right: "-6%",
              bottom: "-16%",
              background: palette.secondary,
            }}
          />
        </>
      )}
      {!useCoverAmbient && settingsBackground && (
        <>
          <img
            key={settingsBackground}
            src={settingsBackground}
            alt=""
            aria-hidden
            draggable={false}
            className="pointer-events-none absolute inset-0 -z-10 h-full w-full object-cover"
            style={{
              filter: ambientBlurPx > 0 ? `blur(${ambientBlurPx}px) saturate(150%)` : undefined,
              transform: ambientBlurPx > 0 ? `scale(${1 + Math.min(ambientBlurPx, 40) / 160})` : undefined,
              transition: "filter 300ms ease, transform 300ms ease",
            }}
          />
          <div
            className="pointer-events-none absolute inset-0 -z-10"
            style={{ background: `rgb(0 0 0 / ${backgroundDim / 100})` }}
          />
        </>
      )}

      <div className="mx-auto flex min-h-full w-full max-w-[860px] flex-col items-center px-6 py-8">
        <div className="mb-5 flex w-full items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setView("library")}
            className="press flex h-9 items-center gap-2 rounded-full border border-white/10 bg-black/35 px-3 text-[11px] text-white/75 backdrop-blur transition hover:bg-white/10 hover:text-white"
          >
            <ChevronLeft className="h-4 w-4" />
            {t("player.nowPlaying")}
          </button>
          <p className="text-[11px] uppercase tracking-[0.3em] text-white/45">{t("np.kicker")}</p>
          <div className="flex items-center gap-1 rounded-full border border-white/10 bg-black/35 p-1 backdrop-blur">
            <button
              type="button"
              onClick={() => setAmbientMode("cover")}
              className={`press rounded-full px-3 py-1 text-[11px] transition ${
                ambientMode === "cover" ? "bg-white/15 text-white" : "text-white/50 hover:text-white"
              }`}
            >
              {t("np.ambient.cover")}
            </button>
            <button
              type="button"
              onClick={() => setAmbientMode("settings")}
              className={`press rounded-full px-3 py-1 text-[11px] transition ${
                ambientMode === "settings" ? "bg-white/15 text-white" : "text-white/50 hover:text-white"
              }`}
            >
              {t("np.ambient.settings")}
            </button>
          </div>
        </div>

        {ambientMode === "settings" && !settingsBackground && (
          <button
            type="button"
            onClick={() => setView("settings")}
            className="press -mt-1 mb-2 rounded-full border border-white/10 bg-black/35 px-3 py-1 text-[11px] text-white/60 backdrop-blur transition hover:bg-white/10 hover:text-white"
          >
            {t("np.ambient.empty")}
          </button>
        )}

        <div className="relative">
          <div
            className="absolute -inset-8 -z-10 rounded-[36px] opacity-70"
            style={{
              background: useCoverAmbient ? palette.primary : "rgb(255 255 255 / 0.18)",
              filter: performance === "lite" ? "none" : "blur(52px)",
            }}
          />
          <CoverArt
            coverPath={current.coverPath}
            alt={current.title}
            className="h-[300px] w-[300px] rounded-[22px] shadow-cover sm:h-[360px] sm:w-[360px]"
          />
        </div>

        <div className="mt-7 text-center">
          <h1 className="max-w-[720px] text-[26px] font-bold leading-tight text-white sm:text-[34px]">
            {current.title}
          </h1>
          <p className="mt-1.5 text-sm text-white/65">{current.artist}</p>
          {current.album && <p className="mt-0.5 text-xs text-white/35">{current.album}</p>}
        </div>

        <div className="mt-7 w-full max-w-[620px]">
          <Slider
            value={Number.isFinite(currentTime) ? currentTime : 0}
            min={0}
            max={total || 0}
            step={0.1}
            ariaLabel={t("np.kicker")}
            disabled={!total}
            onChange={(value) => seekTo(value)}
            onCommit={(value) => seekTo(value)}
          />
          <div className="mt-2 flex items-center justify-between text-[11px] tabular-nums text-white/45">
            <span>{formatClock(currentTime)}</span>
            <span>{formatClock(total)}</span>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-center gap-1 sm:gap-2">
          <LikeButton size="lg" />
          <ShuffleButton size="lg" />
          <PrevButton size="lg" />
          <span className="mx-2">
            <PlayButton size="lg" />
          </span>
          <NextButton size="lg" />
          <RepeatButton size="lg" />
          <DislikeButton size="lg" />
        </div>

        <div className="mt-7 grid w-full max-w-[620px] grid-cols-1 gap-3 sm:grid-cols-[1fr_auto]">
          <div className="surface rounded-xl px-4 py-3">
            <div className="mb-2 flex items-center justify-between text-[11px] text-white/50">
              <span>{t("player.volume")}</span>
              <span className="tabular-nums text-white/80">{percent}%</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                title={muted ? t("player.volume") : t("player.mute")}
                onClick={() => setMuted(!muted)}
                className={`press flex h-8 w-8 items-center justify-center rounded-lg transition ${
                  muted ? "text-accent" : "text-white/60 hover:bg-white/10 hover:text-white"
                }`}
              >
                {muted ? <MutedGlyph /> : <SpeakerGlyph />}
              </button>
              <Slider
                value={muted ? 0 : volume}
                min={0}
                max={1}
                step={0.01}
                ariaLabel={t("player.volume")}
                onChange={(value) => setVolume(value)}
                className="min-w-0 flex-1"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() => void revealPath(current.path).catch(() => undefined)}
            className="press surface inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs text-white/75 transition hover:bg-white/10 hover:text-white"
            title={t("np.share.openFolder")}
          >
            <FolderOpen className="h-4 w-4" />
            <span className="sm:hidden">{t("np.share.openFolder")}</span>
          </button>
        </div>

        <div className="glass mt-5 w-full max-w-[620px] rounded-2xl p-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-[0.2em] text-white/45">
              {t("np.queue.hint")}
            </span>
            <span className="text-[11px] tabular-nums text-white/40">
              {Math.max(0, queue.length - queueIndex - 1)}
            </span>
          </div>
          {upcoming.length === 0 ? (
            <p className="py-3 text-center text-xs text-white/35">{t("queue.empty")}</p>
          ) : (
            <div className="max-h-[180px] space-y-1 overflow-y-auto pr-1">
              {upcoming.map((track, offset) => {
                const index = queueIndex + 1 + offset;
                return (
                  <button
                    key={`${track.id}-${index}`}
                    type="button"
                    onClick={() => playAtIndex(index)}
                    className="flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left transition hover:bg-white/8"
                  >
                    <CoverArt
                      coverPath={track.coverPath}
                      alt={track.title}
                      className="h-8 w-8 shrink-0 rounded-md"
                    />
                    <span className="min-w-0 flex-1 truncate text-xs text-white/80">{track.title}</span>
                    <span className="min-w-0 max-w-[40%] truncate text-[11px] text-white/45">
                      {track.artist}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function SpeakerGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 9.5h3L12 5v14l-5-4.5H4z" />
      <path d="M16 9a4.2 4.2 0 0 1 0 6" />
      <path d="M18.6 6.6a7.6 7.6 0 0 1 0 10.8" />
    </svg>
  );
}

function MutedGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 9.5h3L12 5v14l-5-4.5H4z" />
      <path d="M16 9.5l5 5" />
      <path d="M21 9.5l-5 5" />
    </svg>
  );
}
