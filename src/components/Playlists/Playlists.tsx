import { useMemo, useState } from "react";
import { ListMusic, Music2, Play, Plus, Search, Trash2 } from "lucide-react";
import { useLibraryStore } from "../../store/libraryStore";
import { usePlayerStore } from "../../store/playerStore";
import { addToPlaylist, createPlaylist, deletePlaylist, removeFromPlaylist } from "../../lib/tauri";
import { useT } from "../../lib/i18n";

import { CoverArt } from "../CoverArt";

type SortKey = "recent" | "name" | "count";

export function Playlists() {
  const t = useT();
  const playlists = useLibraryStore((s) => s.playlists);
  const tracks = useLibraryStore((s) => s.tracks);
  const selectedPlaylistId = useLibraryStore((s) => s.selectedPlaylistId);
  const setSelectedPlaylist = useLibraryStore((s) => s.setSelectedPlaylist);
  const applyLibrary = useLibraryStore((s) => s.applyLibrary);
  const playTrack = usePlayerStore((s) => s.playTrack);

  const [name, setName] = useState("");
  const [playlistQuery, setPlaylistQuery] = useState("");
  const [trackQuery, setTrackQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("recent");
  const [addOpen, setAddOpen] = useState(false);
  const [suggestionSeed, setSuggestionSeed] = useState(0);

  const selected = playlists.find((p) => p.id === selectedPlaylistId) ?? playlists[0] ?? null;

  const visiblePlaylists = useMemo(() => {
    const q = playlistQuery.trim().toLowerCase();
    let list = playlists.filter((p) => !q || p.name.toLowerCase().includes(q));
    list = [...list].sort((a, b) => {
      if (sort === "name") return a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
      if (sort === "count") return b.trackIds.length - a.trackIds.length || b.createdAt - a.createdAt;
      return b.createdAt - a.createdAt;
    });
    return list;
  }, [playlists, playlistQuery, sort]);

  const listed = useMemo(() => {
    if (!selected) return [];
    return selected.trackIds
      .map((id) => tracks.find((tr) => tr.id === id))
      .filter((track): track is NonNullable<typeof track> => Boolean(track));
  }, [selected, tracks]);

  const filteredListed = useMemo(() => {
    const q = trackQuery.trim().toLowerCase();
    if (!q || addOpen) return listed;
    return listed.filter((track) =>
      [track.title, track.artist, track.album].some((v) => v.toLowerCase().includes(q)),
    );
  }, [listed, trackQuery, addOpen]);

  const addCandidates = useMemo(() => {
    if (!selected) return [];
    const q = trackQuery.trim().toLowerCase();
    const pool = tracks
      .filter((track) => !selected.trackIds.includes(track.id))
      .filter((track) =>
        !q || [track.title, track.artist, track.album].some((v) => v.toLowerCase().includes(q)),
      );
    const score = (id: string) => {
      let h = suggestionSeed;
      for (let i = 0; i < id.length; i += 1) h = (h * 33 + id.charCodeAt(i)) | 0;
      return Math.abs(h);
    };
    return [...pool].sort((a, b) => score(a.id) - score(b.id)).slice(0, 3);
  }, [tracks, selected, trackQuery, suggestionSeed]);

  const onCreate = async () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const library = await createPlaylist(trimmed);
    applyLibrary(library);
    const created = library.playlists[library.playlists.length - 1];
    if (created) setSelectedPlaylist(created.id);
    setName("");
  };

  const playAll = () => {
    if (!listed.length) return;
    playTrack(listed[0], listed);
  };

  const coverFor = (trackIds: string[]) => {
    for (const id of trackIds) {
      const tr = tracks.find((t) => t.id === id);
      if (tr?.coverPath) return tr.coverPath;
    }
    return null;
  };

  return (
    <section className="flex h-full animate-fadein">
      <div className="flex w-[300px] shrink-0 flex-col border-r border-white/8 p-5">
        <p className="text-[10px] uppercase tracking-[0.22em] text-accent">{t("playlists.kicker")}</p>
        <h1 className="mb-4 mt-1 text-2xl font-bold tracking-tight text-white">{t("playlists.title")}</h1>

        <div className="mb-3 flex gap-2">
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") void onCreate();
            }}
            placeholder={t("playlists.new")}
            className="min-w-0 flex-1 rounded-xl border border-white/8 bg-black/35 px-3 py-2 text-sm text-white outline-none transition focus:border-accent"
          />
          <button
            type="button"
            onClick={() => void onCreate()}
            title={t("playlists.create")}
            aria-label={t("playlists.create")}
            className="press flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent text-white"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <div className="relative mb-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/35" />
          <input
            value={playlistQuery}
            onChange={(e) => setPlaylistQuery(e.target.value)}
            placeholder={t("playlists.search")}
            className="w-full rounded-xl border border-white/8 bg-black/25 py-2 pl-8 pr-3 text-xs text-white outline-none transition focus:border-white/20"
          />
        </div>

        <div className="mb-3 flex items-center gap-1">
          {([
            ["recent", t("playlists.sortRecent")],
            ["name", t("playlists.sortName")],
            ["count", t("playlists.sortCount")],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSort(key)}
              className={`press rounded-full px-2.5 py-1 text-[10px] transition ${
                sort === key ? "bg-white/12 text-white" : "text-white/45 hover:bg-white/5 hover:text-white/80"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="min-h-0 flex-1 space-y-1 overflow-y-auto pr-1">
          {visiblePlaylists.length === 0 ? (
            <p className="px-2 py-6 text-center text-xs text-white/35">
              {playlists.length === 0 ? t("playlists.empty") : t("playlists.noMatch")}
            </p>
          ) : (
            visiblePlaylists.map((playlist) => {
              const active = (selected?.id ?? null) === playlist.id;
              const cover = coverFor(playlist.trackIds);
              return (
                <button
                  key={playlist.id}
                  type="button"
                  onClick={() => setSelectedPlaylist(playlist.id)}
                  className={`press group flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition ${
                    active ? "bg-white/10 text-white" : "text-white/65 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-white/5">
                    {cover ? (
                      <CoverArt coverPath={cover} alt={playlist.name} className="h-full w-full" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <Music2 className="h-4 w-4 text-white/25" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{playlist.name}</div>
                    <div className="text-[11px] text-white/40">{t("playlists.count", { count: playlist.trackIds.length })}</div>
                  </div>
                  {active && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />}
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className="min-w-0 flex-1 overflow-y-auto px-6 py-6">
        {!selected ? (
          <div className="surface rounded-2xl border-dashed px-6 py-16 text-center">
            <ListMusic className="mx-auto h-7 w-7 text-white/20" />
            <p className="mt-3 text-sm text-sc-muted">{t("playlists.pick")}</p>
          </div>
        ) : (
          <>
            <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
              <div className="flex min-w-0 items-center gap-4">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-white/5 shadow-card">
                  {coverFor(selected.trackIds) ? (
                    <CoverArt coverPath={coverFor(selected.trackIds)} alt={selected.name} className="h-full w-full" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-accent/30 to-white/5">
                      <ListMusic className="h-6 w-6 text-white/40" />
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-white/40">{t("playlists.kicker")}</p>
                  <h2 className="truncate text-2xl font-bold text-white">{selected.name}</h2>
                  <p className="text-sm text-sc-muted">{t("playlists.count", { count: listed.length })}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={playAll}
                  disabled={!listed.length}
                  className="press inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  {t("playlists.playAll")}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void deletePlaylist(selected.id).then(applyLibrary);
                  }}
                  className="press inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs text-white/70 hover:bg-white/10 hover:text-white"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {t("common.delete")}
                </button>
              </div>
            </div>

            <div className="mb-4 flex items-center gap-2">
              <button
                type="button"
                onClick={() => { setAddOpen((v) => !v); setSuggestionSeed((n) => n + 1); }}
                className={`press inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm transition ${
                  addOpen ? "border-accent/40 bg-accent/15 text-white" : "border-white/10 bg-white/5 text-white/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Plus className="h-4 w-4" />
                {t("playlists.addTrack")}
              </button>
              <div className="text-[11px] text-white/35 tabular-nums">
                {t("playlists.count", { count: listed.length })}
              </div>
            </div>

            {addOpen && (
              <div className="surface mb-4 overflow-hidden rounded-2xl border border-white/8">
                <div className="flex items-center gap-2 border-b border-white/6 p-3">
                  <div className="relative min-w-0 flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/35" />
                    <input
                      value={trackQuery}
                      onChange={(e) => setTrackQuery(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") setSuggestionSeed((n) => n + 1); }}
                      placeholder={t("playlists.addHint")}
                      className="w-full rounded-xl border border-white/8 bg-black/25 py-2 pl-8 pr-3 text-sm text-white outline-none transition focus:border-white/20"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setSuggestionSeed((n) => n + 1)}
                    className="press inline-flex items-center gap-2 rounded-xl bg-accent px-3 py-2 text-xs font-semibold text-white"
                    title={t("nav.search")}
                  >
                    <Search className="h-3.5 w-3.5" />
                    {t("nav.search")}
                  </button>
                </div>
                <div className="p-2">
                  {addCandidates.length === 0 ? (
                    <p className="px-2 py-6 text-center text-xs text-white/35">{t("library.noResults")}</p>
                  ) : (
                    <div className="grid grid-cols-1 gap-1">
                      {addCandidates.map((track) => (
                        <button
                          key={track.id}
                          type="button"
                          onClick={() => {
                            void addToPlaylist(selected.id, track.id).then((library) => {
                              applyLibrary(library);
                            });
                            setSuggestionSeed((n) => n + 1);
                          }}
                          className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-white/7"
                        >
                          <CoverArt coverPath={track.coverPath} alt={track.title} className="h-10 w-10 shrink-0 rounded-lg" />
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-sm font-medium text-white/90">{track.title}</div>
                            <div className="truncate text-[11px] text-white/40">{track.artist}</div>
                          </div>
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent">
                            <Plus className="h-4 w-4" />
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {filteredListed.length === 0 ? (
              <div className="surface rounded-2xl border-dashed px-6 py-14 text-center">
                <ListMusic className="mx-auto h-7 w-7 text-white/20" />
                <p className="mt-3 text-sm text-sc-muted">
                  {listed.length === 0 ? t("playlists.empty") : t("playlists.noMatch")}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
                {filteredListed.map((track, index) => (
                  <div key={track.id} className="group surface relative overflow-hidden rounded-2xl border border-white/6 transition hover:bg-white/[0.07]">
                    <button
                      type="button"
                      onClick={() => playTrack(track, filteredListed)}
                      className="block w-full text-left"
                    >
                      <div className="relative aspect-square w-full overflow-hidden bg-black/30">
                        <CoverArt coverPath={track.coverPath} alt={track.title} className="h-full w-full transition duration-300 group-hover:scale-[1.03]" />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-70" />
                        <div className="pointer-events-none absolute bottom-2 left-2 rounded-md bg-black/55 px-1.5 py-0.5 text-[10px] tabular-nums text-white/80">
                          {index + 1}
                        </div>
                        <div className="pointer-events-none absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-full bg-accent text-white opacity-0 shadow-lg transition group-hover:opacity-100">
                          <Play className="ml-0.5 h-4 w-4 fill-current" />
                        </div>
                      </div>
                      <div className="p-3">
                        <div className="truncate text-sm font-semibold text-white">{track.title}</div>
                        <div className="mt-0.5 truncate text-xs text-sc-muted">{track.artist}</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => void removeFromPlaylist(selected.id, track.id).then(applyLibrary)}
                      className="absolute right-2 top-2 rounded-lg bg-black/65 px-2 py-1 text-[10px] text-white/70 opacity-0 backdrop-blur transition hover:text-white group-hover:opacity-100"
                      title={t("playlists.remove")}
                    >
                      {t("playlists.remove")}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
