import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { CoverArt } from "../CoverArt";
import { getRecommendations } from "../../lib/tauri";
import { useLibraryStore } from "../../store/libraryStore";
import { usePlayerStore } from "../../store/playerStore";
import { useT } from "../../lib/i18n";
import type { RecsPayload, Track } from "../../types";

function Rail({ title, tracks }: { title: string; tracks: Track[] }) {
  const t = useT();
  const playTrack = usePlayerStore((s) => s.playTrack);
  if (!tracks.length) return null;
  return (
    <div className="mb-8">
      <h2 className="mb-3 text-lg font-semibold text-white">{title}</h2>
      <div className="flex gap-4 overflow-x-auto pb-2">
        {tracks.slice(0, 12).map((track) => (
          <button
            key={track.id}
            type="button"
            onClick={() => playTrack(track, tracks)}
            className="press hover-lift w-36 shrink-0 text-left"
          >
            <CoverArt
              coverPath={track.coverPath}
              alt={track.title}
              className="aspect-square w-36 rounded-xl shadow-[0_14px_34px_rgba(0,0,0,0.5)]"
            />
            <div className="mt-2 truncate text-sm font-semibold text-white">{track.title}</div>
            <div className="truncate text-xs text-sc-muted">{track.artist}</div>
            {track.liked && (
              <span className="mt-1 inline-block text-[10px] text-accent">{t("player.like")}</span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Recommendations() {
  const t = useT();
  const tracks = useLibraryStore((s) => s.tracks);
  const current = usePlayerStore((s) => s.current);
  const [recs, setRecs] = useState<RecsPayload | null>(null);

  useEffect(() => {
    void getRecommendations(current?.id).then(setRecs);
  }, [current?.id, tracks.length]);

  return (
    <section className="h-full animate-fadein overflow-y-auto px-8 py-8">
      <p className="text-[10px] uppercase tracking-[0.22em] text-accent">{t("recs.kicker")}</p>
      <h1 className="mb-8 mt-1 text-3xl font-bold tracking-tight text-white">{t("recs.title")}</h1>
      {!tracks.length ? (
        <div className="surface rounded-2xl border-dashed px-6 py-16 text-center">
          <Sparkles className="mx-auto h-7 w-7 text-white/20" />
          <p className="mt-3 text-sm text-sc-muted">{t("recs.empty")}</p>
        </div>
      ) : (
        <>
          <Rail title={t("recs.similar")} tracks={recs?.similar ?? []} />
          <Rail title={t("recs.frequent")} tracks={recs?.frequent ?? []} />
          <Rail title={t("recs.recent")} tracks={recs?.recent ?? []} />
        </>
      )}
    </section>
  );
}