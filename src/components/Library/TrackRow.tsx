import { Heart, ImageOff, MoreHorizontal, Pause, Play, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { CoverArt } from "../CoverArt";
import { formatDuration, addToPlaylist } from "../../lib/tauri";
import { usePlayerStore } from "../../store/playerStore";
import { useLibraryStore } from "../../store/libraryStore";
import { useT } from "../../lib/i18n";
import type { Track } from "../../types";

interface Props {
  track: Track;
  index: number;
  context: Track[];
}

export function TrackRow({ track, index, context }: Props) {
  const t = useT();
  const [menuOpen, setMenuOpen] = useState(false);
  const current = usePlayerStore((s) => s.current);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const setPlaying = usePlayerStore((s) => s.setPlaying);
  const addToQueue = usePlayerStore((s) => s.addToQueue);
  const toggleLike = usePlayerStore((s) => s.toggleLike);
  const patchTrack = useLibraryStore((s) => s.patchTrack);
  const playlists = useLibraryStore((s) => s.playlists);
  const applyLibrary = useLibraryStore((s) => s.applyLibrary);
  const removeFromLibrary = useLibraryStore((s) => s.removeTrack);
  const active = current?.id === track.id;

  const onClick = () => {
    if (active) setPlaying(!isPlaying);
    else playTrack(track, context);
  };

  return (
    <div
      className={`group relative grid grid-cols-[28px_48px_1fr_160px_90px_84px] items-center gap-3 rounded-xl px-3 py-2 transition ${
        active ? "bg-white/10" : "hover:bg-white/5"
      }`}
    >
      <button
        type="button"
        onClick={onClick}
        onDoubleClick={() => playTrack(track, context)}
        className="flex h-6 items-center justify-center text-xs text-sc-muted"
        aria-label={active && isPlaying ? t("player.pause") : t("player.play")}
      >
        <span className="group-hover:hidden">{index + 1}</span>
        <span className="hidden group-hover:block">
          {active && isPlaying ? (
            <Pause className="h-3.5 w-3.5 fill-accent text-accent" />
          ) : (
            <Play className="h-3.5 w-3.5 fill-white text-white" />
          )}
        </span>
      </button>

      <button type="button" onClick={onClick} onDoubleClick={() => playTrack(track, context)}>
        <CoverArt
          coverPath={track.coverPath}
          alt={track.title}
          className="h-12 w-12 rounded-lg shadow-[0_6px_18px_rgba(0,0,0,0.4)]"
        />
      </button>

      <button type="button" onClick={onClick} onDoubleClick={() => playTrack(track, context)} className="min-w-0 text-left">
        <div className={`truncate text-sm font-semibold ${active ? "text-accent" : "text-white"}`}>
          {track.title}
        </div>
        <div className="truncate text-xs text-sc-muted">{track.artist}</div>
      </button>

      <span className="truncate text-xs text-sc-muted">{track.album}</span>

      <div className="flex items-center justify-end gap-1">
        <button
          type="button"
          title={t("player.like")}
          aria-label={t("player.like")}
          onClick={() => toggleLike(track.id)}
          className={`press flex h-7 w-7 items-center justify-center rounded-lg transition hover:bg-white/10 ${
            track.liked ? "text-accent" : "text-white/30 opacity-0 group-hover:opacity-100"
          }`}
        >
          <Heart className={`h-3.5 w-3.5 ${track.liked ? "fill-accent" : ""}`} />
        </button>
        <button
          type="button"
          title={t("library.addToQueue")}
          aria-label={t("library.addToQueue")}
          onClick={() => addToQueue(track)}
          className="press flex h-7 w-7 items-center justify-center rounded-lg text-white/30 opacity-0 transition hover:bg-white/10 hover:text-white group-hover:opacity-100"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="relative flex items-center justify-end gap-2">
        <span className="text-xs tabular-nums text-sc-muted">{formatDuration(track.durationMs)}</span>
        <button
          type="button"
          aria-label={t("common.more")}
          onClick={() => setMenuOpen((open) => !open)}
          className={`press flex h-7 w-7 items-center justify-center rounded-lg text-white/40 transition hover:bg-white/10 hover:text-white ${
            menuOpen ? "opacity-100" : "opacity-0 group-hover:opacity-100"
          }`}
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
        {menuOpen && (
          <div className="surface absolute right-0 top-9 z-30 w-56 rounded-xl p-1.5 shadow-[0_18px_40px_rgba(0,0,0,0.5)]">
            {playlists.map((playlist) => (
              <button
                key={playlist.id}
                type="button"
                onClick={() => {
                  void addToPlaylist(playlist.id, track.id).then((library) => {
                    applyLibrary(library);
                    setMenuOpen(false);
                  });
                }}
                className="press flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-white/75 hover:bg-white/10 hover:text-white"
              >
                <Plus className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{playlist.name}</span>
              </button>
            ))}
            {!playlists.length && (
              <p className="px-2.5 py-2 text-[11px] text-white/40">{t("playlists.empty")}</p>
            )}
            <button
              type="button"
              onClick={() => {
                void removeFromLibrary(track.id);
                setMenuOpen(false);
              }}
              className="press flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-red-300/90 hover:bg-red-500/15"
            >
              <Trash2 className="h-3.5 w-3.5 shrink-0" />
              {t("library.remove")}
            </button>
            <button
              type="button"
              onClick={() => {
                patchTrack(track.id, { coverPath: null });
                setMenuOpen(false);
              }}
              className="press flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-white/75 hover:bg-white/10 hover:text-white"
            >
              <ImageOff className="h-3.5 w-3.5 shrink-0" />
              {t("library.coverReset")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}