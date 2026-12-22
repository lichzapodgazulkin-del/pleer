import { useMemo } from "react";
import { Heart, Play, Shuffle } from "lucide-react";
import { filterTracks, likedTracks, useLibraryStore } from "../../store/libraryStore";
import { usePlayerStore } from "../../store/playerStore";
import { useT } from "../../lib/i18n";
import { CoverArt } from "../CoverArt";
import { TrackRow } from "../Library/TrackRow";

export function Favorites() {
  const t = useT();
  const tracks = useLibraryStore((s) => s.tracks);
  const query = useLibraryStore((s) => s.query);
  const playTrack = usePlayerStore((s) => s.playTrack);

  const allLiked = useMemo(() => likedTracks(tracks), [tracks]);
  const visible = useMemo(() => filterTracks(allLiked, query), [allLiked, query]);
  const covers = allLiked.map((t) => t.coverPath).filter(Boolean).slice(0, 4) as string[];

  const playAll = () => {
    if (!allLiked.length) return;
    playTrack(allLiked[0], allLiked);
  };
  const playShuffle = () => {
    if (!allLiked.length) return;
    const shuffled = [...allLiked].sort(() => Math.random() - 0.5);
    playTrack(shuffled[0], shuffled);
  };

  return (
    <section className="flex h-full flex-col animate-fadein">
      <header className="px-8 pb-5 pt-8">
        <div className="surface relative overflow-hidden rounded-3xl border border-white/8 p-6">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-accent/20 via-fuchsia-500/5 to-transparent" />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end">
            <div className="grid h-36 w-36 shrink-0 grid-cols-2 gap-1 overflow-hidden rounded-2xl bg-white/5 shadow-cover">
              {covers.length > 0 ? (
                [0, 1, 2, 3].map((i) => {
                  const src = covers[i] ?? covers[0];
                  return src ? (
                    <CoverArt key={`${src}-${i}`} coverPath={src} alt="" className="h-full w-full" />
                  ) : (
                    <div key={i} className="bg-white/5" />
                  );
                })
              ) : (
                <div className="col-span-2 row-span-2 flex items-center justify-center bg-gradient-to-br from-accent/30 to-white/5">
                  <Heart className="h-12 w-12 fill-white/20 text-white/30" />
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] uppercase tracking-[0.22em] text-accent">{t("favorites.kicker")}</p>
              <h1 className="mt-1 text-4xl font-bold tracking-tight text-white">{t("favorites.title")}</h1>
              <p className="mt-2 text-sm text-sc-muted">{t("favorites.count", { count: allLiked.length })}</p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={!allLiked.length}
                  onClick={playAll}
                  className="press inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-40"
                >
                  <Play className="h-4 w-4 fill-white" />
                  {t("favorites.playAll")}
                </button>
                <button
                  type="button"
                  disabled={!allLiked.length}
                  onClick={playShuffle}
                  className="press inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white/80 hover:bg-white/10 hover:text-white disabled:opacity-40"
                >
                  <Shuffle className="h-4 w-4" />
                  Shuffle
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">
        {visible.length === 0 ? (
          <div className="surface mx-3 mt-4 rounded-2xl border-dashed px-8 py-16 text-center">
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
