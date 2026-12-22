import { Clock3, ListVideo, Pause, Play, Trash2, X } from "lucide-react";
import { usePlayerStore } from "../../store/playerStore";
import { useT } from "../../lib/i18n";
import { CoverArt } from "../CoverArt";
import { formatDuration } from "../../lib/tauri";

export function Queue() {
  const t = useT();
  const queue = usePlayerStore((s) => s.queue);
  const queueIndex = usePlayerStore((s) => s.queueIndex);
  const current = usePlayerStore((s) => s.current);
  const removeFromQueue = usePlayerStore((s) => s.removeFromQueue);
  const clearQueue = usePlayerStore((s) => s.clearQueue);
  const playAtIndex = usePlayerStore((s) => s.playAtIndex);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const setPlaying = usePlayerStore((s) => s.setPlaying);

  const upcoming = queue
    .map((track, i) => ({ track, i }))
    .filter(({ i }) => i > queueIndex);

  return (
    <section className="flex h-full flex-col animate-fadein px-8 py-8">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] uppercase tracking-[0.22em] text-accent">{t("queue.kicker")}</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-white">{t("queue.title")}</h1>
          <p className="mt-1 text-sm text-sc-muted">
            {queue.length ? `${upcoming.length} next · ${queue.length} total` : t("queue.empty")}
          </p>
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

      <div className="min-h-0 flex-1 overflow-y-auto pr-1">
        {current ? (
          <div className="surface mb-6 overflow-hidden rounded-3xl border border-white/8 p-5">
            <p className="mb-3 text-[10px] uppercase tracking-[0.18em] text-white/40">{t("queue.now")}</p>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setPlaying(!isPlaying)}
                className="group relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl shadow-cover"
                aria-label={isPlaying ? t("player.pause") : t("player.play")}
              >
                <CoverArt coverPath={current.coverPath} alt={current.title} className="h-full w-full" />
                <div className="absolute inset-0 flex items-center justify-center bg-black/20 transition group-hover:bg-black/35">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm">
                    {isPlaying ? <Pause className="h-4 w-4 fill-white" /> : <Play className="ml-0.5 h-4 w-4 fill-white" />}
                  </span>
                </div>
              </button>
              <div className="min-w-0 flex-1">
                <div className="truncate text-xl font-bold text-white">{current.title}</div>
                <div className="mt-1 truncate text-sm text-sc-muted">{current.artist}</div>
                <div className="mt-2 flex items-center gap-3 text-xs text-white/35">
                  <span className="inline-flex items-center gap-1"><Clock3 className="h-3.5 w-3.5" />{formatDuration(current.durationMs)}</span>
                  {current.album && <span className="truncate">{current.album}</span>}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="surface mb-6 rounded-2xl border-dashed px-6 py-14 text-center">
            <ListVideo className="mx-auto h-7 w-7 text-white/20" />
            <p className="mt-3 text-sm text-sc-muted">{t("queue.empty")}</p>
          </div>
        )}

        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm font-medium text-white/80">{t("queue.next")}</p>
          <span className="text-[11px] text-white/35">{upcoming.length}</span>
        </div>

        {upcoming.length === 0 ? (
          <div className="surface rounded-2xl border-dashed px-6 py-10 text-center text-sm text-sc-muted">
            {t("queue.empty")}
          </div>
        ) : (
          <div className="space-y-2">
            {upcoming.map(({ track, i }, pos) => (
              <div
                key={`${track.id}-${i}`}
                className="group flex items-center gap-3 rounded-2xl border border-white/6 bg-white/[0.03] px-3 py-2.5 transition hover:bg-white/[0.06]"
              >
                <span className="w-6 shrink-0 text-center text-[11px] tabular-nums text-white/30">{pos + 1}</span>
                <button
                  type="button"
                  onClick={() => playAtIndex(i)}
                  className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl"
                  aria-label={t("player.play")}
                >
                  <CoverArt coverPath={track.coverPath} alt={track.title} className="h-full w-full" />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition group-hover:bg-black/30">
                    <Play className="h-4 w-4 fill-white text-white opacity-0 transition group-hover:opacity-100" />
                  </div>
                </button>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-white">{track.title}</div>
                  <div className="truncate text-xs text-sc-muted">{track.artist}</div>
                </div>
                <span className="hidden text-xs tabular-nums text-white/35 sm:block">{formatDuration(track.durationMs)}</span>
                <button
                  type="button"
                  onClick={() => removeFromQueue(i)}
                  className="press flex h-8 w-8 items-center justify-center rounded-lg text-white/30 transition hover:bg-white/10 hover:text-white"
                  aria-label={t("common.delete")}
                  title={t("common.delete")}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
