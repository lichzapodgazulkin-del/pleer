import { useMemo } from "react";
import { FolderPlus, Music2, Play, Search, Shuffle, Upload } from "lucide-react";
import { filterTracks, useLibraryStore } from "../../store/libraryStore";
import { usePlayerStore } from "../../store/playerStore";
import { importPaths, pickAudioFiles, pickMusicFolder } from "../../lib/tauri";
import { useT } from "../../lib/i18n";
import { CoverArt } from "../CoverArt";
import { TrackRow } from "./TrackRow";

export function Library() {
  const t = useT();
  const all = useLibraryStore((s) => s.tracks);
  const query = useLibraryStore((s) => s.query);
  const setQuery = useLibraryStore((s) => s.setQuery);
  const upsertTracks = useLibraryStore((s) => s.upsertTracks);
  const hydrate = useLibraryStore((s) => s.hydrate);
  const loading = useLibraryStore((s) => s.loading);
  const playTrack = usePlayerStore((s) => s.playTrack);

  const tracks = useMemo(() => filterTracks(all, query), [all, query]);
  const covers = all.map((t) => t.coverPath).filter(Boolean).slice(0, 4) as string[];

  const addFiles = async () => {
    const paths = await pickAudioFiles();
    if (!paths?.length) return;
    upsertTracks(await importPaths(paths));
    await hydrate();
  };

  const addFolder = async () => {
    const folder = await pickMusicFolder();
    if (!folder) return;
    upsertTracks(await importPaths([folder]));
    await hydrate();
  };

  const playAll = () => { if (tracks[0]) playTrack(tracks[0], tracks); };
  const playShuffle = () => {
    if (!tracks.length) return;
    const shuffled = [...tracks].sort(() => Math.random() - 0.5);
    playTrack(shuffled[0], shuffled);
  };

  return (
    <section className="flex h-full flex-col animate-fadein">
      <header className="px-8 pb-4 pt-8">
        <div className="surface relative overflow-hidden rounded-3xl border border-white/8 p-6">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-accent/15 via-transparent to-white/5" />
          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex items-end gap-5">
              <div className="grid h-28 w-28 shrink-0 grid-cols-2 gap-1 overflow-hidden rounded-2xl bg-white/5 shadow-cover sm:h-32 sm:w-32">
                {covers.length > 0 ? (
                  [0, 1, 2, 3].map((i) => {
                    const src = covers[i] ?? covers[0];
                    return src ? <CoverArt key={`${src}-${i}`} coverPath={src} alt="" className="h-full w-full" /> : <div key={i} className="bg-white/5" />;
                  })
                ) : (
                  <div className="col-span-2 row-span-2 flex items-center justify-center bg-gradient-to-br from-accent/25 to-white/5">
                    <Music2 className="h-10 w-10 text-white/25" />
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-[0.22em] text-accent">{t("library.kicker")}</p>
                <h1 className="mt-1 text-4xl font-bold tracking-tight text-white">{t("library.title")}</h1>
                <p className="mt-2 text-sm text-sc-muted">
                  {all.length ? t("library.count", { count: all.length }) : t("library.empty.hint")}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button type="button" disabled={!tracks.length} onClick={playAll} className="press inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-40">
                    <Play className="h-4 w-4 fill-white" />
                    {t("favorites.playAll")}
                  </button>
                  <button type="button" disabled={!tracks.length} onClick={playShuffle} className="press inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white/80 hover:bg-white/10 hover:text-white disabled:opacity-40">
                    <Shuffle className="h-4 w-4" />
                    Shuffle
                  </button>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => void addFiles()} className="press inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/10">
                <Upload className="h-4 w-4" />
                {t("library.addFiles")}
              </button>
              <button type="button" onClick={() => void addFolder()} className="press inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/10">
                <FolderPlus className="h-4 w-4" />
                {t("library.addFolder")}
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="px-8 pb-3">
        <label className="flex items-center gap-2 rounded-xl border border-white/8 bg-black/35 px-3 py-2.5 backdrop-blur-md">
          <Search className="h-4 w-4 text-sc-muted" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("library.search")}
            className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/35"
          />
          {query && <span className="text-[11px] text-white/35 tabular-nums">{tracks.length}</span>}
        </label>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">
        {loading ? (
          <p className="px-3 py-10 text-sm text-sc-muted">{t("common.loading")}</p>
        ) : tracks.length === 0 ? (
          <div className="surface mx-3 mt-8 rounded-2xl border-dashed px-8 py-16 text-center">
            <Music2 className="mx-auto h-8 w-8 text-white/20" />
            <p className="mt-3 text-lg font-semibold text-white">
              {all.length ? t("library.noResults") : t("library.empty.title")}
            </p>
            <p className="mt-2 text-sm text-sc-muted">{t("library.empty.hint")}</p>
          </div>
        ) : (
          <div className="space-y-0.5">
            {tracks.map((track, index) => (
              <TrackRow key={track.id} track={track} index={index} context={tracks} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
