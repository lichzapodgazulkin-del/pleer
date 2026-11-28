import { useMemo } from "react";
import { Heart, Play } from "lucide-react";
import { filterTracks, likedTracks, useLibraryStore } from "../../store/libraryStore";
import { usePlayerStore } from "../../store/playerStore";
import { useT } from "../../lib/i18n";
import { TrackRow } from "../Library/TrackRow";

export function Favorites() {
  const t = useT();
  const tracks = useLibraryStore((s) => s.tracks);
  const query = useLibraryStore((s) => s.query);
  const playTrack = usePlayerStore((s) => s.playTrack);

  const allLiked = useMemo(() => likedTracks(tracks), [tracks]);
  const visible = useMemo(() => filterTracks(allLiked, query), [allLiked, query]);

  return (
    <section className="flex h-full flex-col animate-fadein">
      <header className="flex flex-wrap items-end justify-between gap-4 px-8 pb-4 pt-8">
        <div>
          <p className="text-[10px] uppercase tracking-[0.22em] text-accent">{t("favorites.kicker")}</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-white">{t("favorites.title")}</h1>
          <p className="mt-1 text-sm text-sc-muted">
            {t("favorites.count", { count: allLiked.length })}
          </p>
        </div>
        <button
          type="button"
          disabled={!allLiked.length}
          onClick={() => allLiked[0] && playTrack(allLiked[0], allLiked)}
          className="press inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
        >
          <Play className="h-4 w-4 fill-white" />
          {t("favorites.playAll")}
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">
        {visible.length === 0 ? (
          <div className="surface mx-3 mt-8 rounded-2xl border-dashed px-8 py-16 text-center">
            <Heart className="mx-auto h-8 w-8 text-white/20" />
            <p className="mt-3 text-lg font-semibold text-white">{t("favorites.title")}</p>
            <p className="mt-2 text-sm text-sc-muted">{t("favorites.empty")}</p>
          </div>
        ) : (
          <div className="space-y-0.5">
            {visible.map((track, index) => (
              <TrackRow key={track.id} track={track} index={index} context={visible} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}