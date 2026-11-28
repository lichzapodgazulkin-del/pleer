import { Trash2, X } from "lucide-react";
import { usePlayerStore } from "../../store/playerStore";
import { useT } from "../../lib/i18n";
import { CoverArt } from "../CoverArt";
import { formatClock } from "../../lib/tauri";

export function QueuePanel() {
  const t = useT();
  const queue = usePlayerStore((s) => s.queue);
  const queueIndex = usePlayerStore((s) => s.queueIndex);
  const current = usePlayerStore((s) => s.current);
  const playAtIndex = usePlayerStore((s) => s.playAtIndex);
  const removeFromQueue = usePlayerStore((s) => s.removeFromQueue);
  const clearQueue = usePlayerStore((s) => s.clearQueue);

  return (
    <div className="w-[380px]">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-sm font-semibold">{t("player.queue")}</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            title={t("queue.clear")}
            onClick={clearQueue}
            className="press flex h-7 w-7 items-center justify-center rounded-lg text-white/50 hover:bg-white/10 hover:text-white"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="max-h-[320px] overflow-y-auto pr-1">
        {queue.length === 0 && current && (
          <QueueRow
            title={current.title}
            artist={current.artist}
            coverPath={current.coverPath}
            duration={current.durationMs}
            active
          />
        )}
        {queue.length === 0 && !current && (
          <p className="px-1 py-6 text-center text-xs text-sc-muted">{t("queue.empty")}</p>
        )}
        {queue.map((track, index) => (
          <div key={`${track.id}-${index}`} className="group flex items-center">
            <button
              type="button"
              onClick={() => playAtIndex(index)}
              className={`flex min-w-0 flex-1 items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-white/8 ${
                index === queueIndex ? "bg-white/8" : ""
              }`}
            >
              <CoverArt
                coverPath={track.coverPath}
                alt={track.title}
                className="h-9 w-9 shrink-0 rounded-lg"
              />
              <div className="min-w-0 flex-1">
                <div
                  className={`truncate text-xs font-semibold ${
                    index === queueIndex ? "text-accent" : "text-white"
                  }`}
                >
                  {track.title}
                </div>
                <div className="truncate text-[11px] text-sc-muted">{track.artist}</div>
              </div>
              <span className="text-[11px] tabular-nums text-sc-muted">
                {formatClock(track.durationMs / 1000)}
              </span>
            </button>
            <button
              type="button"
              title={t("common.delete")}
              onClick={() => removeFromQueue(index)}
              className="press flex h-7 w-7 items-center justify-center rounded-lg text-white/40 opacity-0 hover:bg-white/10 hover:text-white group-hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function QueueRow({
  title,
  artist,
  coverPath,
  duration,
  active,
}: {
  title: string;
  artist: string;
  coverPath: string | null;
  duration: number;
  active: boolean;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-white/8 px-2 py-2">
      <CoverArt coverPath={coverPath} alt={title} className="h-9 w-9 shrink-0 rounded-lg" />
      <div className="min-w-0 flex-1">
        <div className={`truncate text-xs font-semibold ${active ? "text-accent" : ""}`}>{title}</div>
        <div className="truncate text-[11px] text-sc-muted">{artist}</div>
      </div>
      <span className="text-[11px] tabular-nums text-sc-muted">{formatClock(duration / 1000)}</span>
    </div>
  );
}