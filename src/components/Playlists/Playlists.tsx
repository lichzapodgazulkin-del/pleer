import { useMemo, useState } from "react";
import { ListMusic, Plus, Trash2 } from "lucide-react";
import { useLibraryStore } from "../../store/libraryStore";
import { addToPlaylist, createPlaylist, deletePlaylist, removeFromPlaylist } from "../../lib/tauri";
import { useT } from "../../lib/i18n";
import { TrackRow } from "../Library/TrackRow";

export function Playlists() {
  const t = useT();
  const playlists = useLibraryStore((s) => s.playlists);
  const tracks = useLibraryStore((s) => s.tracks);
  const selectedPlaylistId = useLibraryStore((s) => s.selectedPlaylistId);
  const setSelectedPlaylist = useLibraryStore((s) => s.setSelectedPlaylist);
  const applyLibrary = useLibraryStore((s) => s.applyLibrary);
  const [name, setName] = useState("");
  const [addId, setAddId] = useState("");

  const selected = playlists.find((p) => p.id === selectedPlaylistId) ?? playlists[0];
  const listed = useMemo(() => {
    if (!selected) return [];
    return selected.trackIds
      .map((id) => tracks.find((t) => t.id === id))
      .filter((track): track is NonNullable<typeof track> => Boolean(track));
  }, [selected, tracks]);

  const onCreate = async () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const library = await createPlaylist(trimmed);
    applyLibrary(library);
    const created = library.playlists[library.playlists.length - 1];
    if (created) setSelectedPlaylist(created.id);
    setName("");
  };

  return (
    <section className="flex h-full animate-fadein">
      <div className="flex w-[270px] shrink-0 flex-col border-r border-white/8 p-5">
        <p className="text-[10px] uppercase tracking-[0.22em] text-accent">{t("playlists.kicker")}</p>
        <h1 className="mb-4 mt-1 text-2xl font-bold tracking-tight text-white">{t("playlists.title")}</h1>
        <div className="mb-4 flex gap-2">
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") void onCreate();
            }}
            placeholder={t("playlists.new")}
            className="min-w-0 flex-1 rounded-xl border border-white/8 bg-black/35 px-3 py-2 text-sm text-white outline-none focus:border-accent"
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
        <div className="min-h-0 flex-1 space-y-1 overflow-y-auto">
          {playlists.map((playlist) => (
            <button
              key={playlist.id}
              type="button"
              onClick={() => setSelectedPlaylist(playlist.id)}
              className={`press flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition ${
                selected?.id === playlist.id
                  ? "bg-white/10 text-white"
                  : "text-white/55 hover:bg-white/5 hover:text-white"
              }`}
            >
              <span className="truncate">{playlist.name}</span>
              <span className="text-xs text-sc-muted">{playlist.trackIds.length}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="min-w-0 flex-1 overflow-y-auto px-6 py-6">
        {!selected ? (
          <div className="surface rounded-2xl border-dashed px-6 py-16 text-center">
            <ListMusic className="mx-auto h-7 w-7 text-white/20" />
            <p className="mt-3 text-sm text-sc-muted">{t("playlists.empty")}</p>
          </div>
        ) : (
          <>
            <div className="mb-5 flex items-end justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold text-white">{selected.name}</h2>
                <p className="text-sm text-sc-muted">{t("playlists.count", { count: listed.length })}</p>
              </div>
              <button
                type="button"
                onClick={() => void deletePlaylist(selected.id).then(applyLibrary)}
                className="press inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs text-white/70 hover:bg-white/10 hover:text-white"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {t("common.delete")}
              </button>
            </div>
            <div className="mb-4 flex gap-2">
              <select
                value={addId}
                onChange={(event) => setAddId(event.target.value)}
                className="min-w-0 flex-1 rounded-xl border border-white/8 bg-black/35 px-3 py-2 text-sm text-white outline-none"
              >
                <option value="">{t("playlists.addTrack")}</option>
                {tracks.map((track) => (
                  <option key={track.id} value={track.id}>
                    {track.artist} — {track.title}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  if (!addId) return;
                  void addToPlaylist(selected.id, addId).then((library) => {
                    applyLibrary(library);
                    setAddId("");
                  });
                }}
                className="press rounded-xl bg-accent px-4 text-sm font-semibold text-white"
              >
                {t("common.add")}
              </button>
            </div>
            {listed.map((track, index) => (
              <div key={track.id} className="group relative">
                <TrackRow track={track} index={index} context={listed} />
                <button
                  type="button"
                  onClick={() => void removeFromPlaylist(selected.id, track.id).then(applyLibrary)}
                  className="absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-lg bg-black/60 px-2 py-1 text-[11px] text-white/60 hover:text-white group-hover:block"
                >
                  {t("playlists.remove")}
                </button>
              </div>
            ))}
          </>
        )}
      </div>
    </section>
  );
}