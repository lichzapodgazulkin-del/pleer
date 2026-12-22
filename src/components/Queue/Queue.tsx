import { ListVideo, Play, Trash2 } from "lucide-react";
import { usePlayerStore } from "../../store/playerStore";
import { useT } from "../../lib/i18n";
import { CoverArt } from "../CoverArt";
import { TrackRow } from "../Library/TrackRow";
import { formatDuration } from "../../lib/tauri";

export function Queue() {
  const t = useT();
  const queue = usePlayerStore((s) => s.queue);
  const queueIndex = usePlayerStore((s) => s.queueIndex);
  const current = usePlayerStore((s) => s.current);
  const removeFromQueue = usePlayerStore((s) => s.removeFromQueue);
  const clearQueue = usePlayerStore((s) => s.clearQueue);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const setPlaying = usePlayerStore((s) => s.setPlaying);

  const upcoming = queue.map((track, i) => ({ track, i })).filter(({ i }) => i !== queueIndex);

  return (
    <section className="flex h-full flex-col animate-fadein px-8 py-8">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] uppercase tracking-[0.22em] text-accent">{t("queue.kicker")}</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-white">{t("queue.title")}</h1>
          <p className="mt-1 text-sm text-sc-muted">{queue.length ? `${queue.length} tracks` : t("queue.empty")}</p>
        </div>
        <button
          type="button"
          onClick={() => clearQueue()}
          className="press inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs text-white/70 hover:bg-white/10 hover:text-white"
        >
          <Trash2 className="h-3.5 w-3.5" />
          {t("queue.clear")}
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {current ? (
          <div className="surface mb-6 overflow-hidden rounded-2xl border border-white/8 p-4">
            <p className="mb-3 text-[10px] uppercase tracking-[0.18em] text-white/40">{t("queue.now")}</p>
            <div className="flex items-center gap-4">
              <button type="button" onClick={() => setPlaying(!isPlaying)} className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl shadow-card">
                <CoverArt coverPath={current.coverPath} alt={current.title} className="h-full w-full" />
                <div className="absolute inset-0 flex items-center justify-center bg-black/25">
                  <Play className={`h-6 w-6 text-white ${isPlaying ? "opacity-70" : ""} fill-white`} />
                </div>
              </button>
              <div className="min-w-0 flex-1">
                <div className="truncate text-lg font-semibold text-white">{current.title}</div>
                <div className="truncate text-sm text-sc-muted">{current.artist}</div>
                <div className="mt-1 text-xs text-white/35">{formatDuration(current.durationMs)}</div>
              </div>
            </div>
          </div>
        ) : (
          <div className="surface mb-6 rounded-2xl border-dashed px-6 py-12 text-center">
            <ListVideo className="mx-auto h-7 w-7 text-white/20" />
            <p className="mt-3 text-sm text-sc-muted">{t("queue.empty")}</p>
          </div>
        )}

        <div className="mb-2 flex items-center justify-between">
          <p className="text-sm text-sc-muted">{t("queue.next")}</p>
          <span className="text-[11px] text-white/35">{Math.max(0, upcoming.length)}</span>
        </div>
        {upcoming.length === 0 ? (
          <p className="px-1 py-4 text-sm text-sc-muted">{t("queue.empty")}</p>
        ) : (
          <div className="space-y-1">
            {upcoming.map(({ track, i }) => (
              <div key={`${track.id}-${i}`} className="group/q relative">
                <TrackRow track={track} index={i} context={queue} />
                <button
                  type="button"
                  onClick={() => removeFromQueue(i)}
                  className="absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-lg bg-black/60 px-2 py-1 text-[11px] text-white/60 hover:text-white group-hover/q:block"
                >
                  {t("common.delete")}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
