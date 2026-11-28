import { useMemo } from "react";
import { FolderPlus, Search, Upload } from "lucide-react";
import { filterTracks, useLibraryStore } from "../../store/libraryStore";
import { importPaths, pickAudioFiles, pickMusicFolder } from "../../lib/tauri";
import { useT } from "../../lib/i18n";
import { TrackRow } from "./TrackRow";

export function Library() {
  const t = useT();
  const all = useLibraryStore((s) => s.tracks);
  const query = useLibraryStore((s) => s.query);
  const setQuery = useLibraryStore((s) => s.setQuery);
  const upsertTracks = useLibraryStore((s) => s.upsertTracks);
  const hydrate = useLibraryStore((s) => s.hydrate);
  const loading = useLibraryStore((s) => s.loading);

  const tracks = useMemo(() => filterTracks(all, query), [all, query]);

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

  return (
    <section className="flex h-full flex-col animate-fadein">
      <header className="flex flex-wrap items-end justify-between gap-4 px-8 pb-4 pt-8">
        <div>
          <p className="text-[10px] uppercase tracking-[0.22em] text-accent">{t("library.kicker")}</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-white">{t("library.title")}</h1>
          <p className="mt-1 text-sm text-sc-muted">
            {all.length ? t("library.count", { count: all.length }) : t("library.empty.hint")}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void addFiles()}
            className="press inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white shadow-[0_10px_30px_rgba(0,0,0,0.45)]"
          >
            <Upload className="h-4 w-4" />
            {t("library.addFiles")}
          </button>
          <button
            type="button"
            onClick={() => void addFolder()}
            className="press inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/10"
          >
            <FolderPlus className="h-4 w-4" />
            {t("library.addFolder")}
          </button>
        </div>
      </header>

      <div className="px-8 pb-3">
        <label className="flex items-center gap-2 rounded-xl border border-white/8 bg-black/35 px-3 py-2 backdrop-blur-md">
          <Search className="h-4 w-4 text-sc-muted" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("library.search")}
            className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/35"
          />
        </label>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">
        {loading ? (
          <p className="px-3 py-10 text-sm text-sc-muted">{t("common.loading")}</p>
        ) : tracks.length === 0 ? (
          <div className="surface mx-3 mt-8 rounded-2xl border-dashed px-8 py-16 text-center">
            <p className="text-lg font-semibold text-white">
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