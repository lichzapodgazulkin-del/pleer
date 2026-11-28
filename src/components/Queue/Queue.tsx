import { ListVideo, Trash2 } from "lucide-react";
import { usePlayerStore } from "../../store/playerStore";
import { useT } from "../../lib/i18n";
import { TrackRow } from "../Library/TrackRow";

export function Queue() {
  const t = useT();
  const queue = usePlayerStore((s) => s.queue);
  const current = usePlayerStore((s) => s.current);
  const removeFromQueue = usePlayerStore((s) => s.removeFromQueue);
  const clearQueue = usePlayerStore((s) => s.clearQueue);

  return (
    <section className="flex h-full flex-col animate-fadein px-8 py-8">
      <header className="mb-6 flex items-end justify-between gap-4">
        <div>
          <p className="text-[10px] uppercase tracking-[0.22em] text-accent">{t("queue.kicker")}</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-white">{t("queue.title")}</h1>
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
          <div className="mb-6">
            <p className="mb-2 text-sm text-sc-muted">{t("queue.now")}</p>
            <TrackRow track={current} index={0} context={queue} />
          </div>
        ) : (
          <div className="surface mb-6 rounded-2xl border-dashed px-6 py-12 text-center">
            <ListVideo className="mx-auto h-7 w-7 text-white/20" />
            <p className="mt-3 text-sm text-sc-muted">{t("queue.empty")}</p>
          </div>
        )}
        <p className="mb-2 text-sm text-sc-muted">{t("queue.next")}</p>
        {queue.length === 0 ? (
          <p className="text-sm text-sc-muted">{t("queue.empty")}</p>
        ) : (
          <div>
            {queue.map((track, i) => (
              <div key={`${track.id}-${i}`} className="group/q relative">
                <TrackRow track={track} index={i + 1} context={queue} />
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