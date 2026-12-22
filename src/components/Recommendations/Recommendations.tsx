import { useEffect, useMemo, useState } from "react";
import { Play, RefreshCw, Shuffle, Sparkles } from "lucide-react";
import { CoverArt } from "../CoverArt";
import { useLibraryStore } from "../../store/libraryStore";
import { usePlayerStore } from "../../store/playerStore";
import { useT } from "../../lib/i18n";
import type { Track } from "../../types";

function hashSeed(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i += 1) h = (h * 31 + input.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function mulberry32(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), t | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  const rand = mulberry32(seed);
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function scoreByVibe(track: Track, seed: Track | null, likedArtists: Set<string>, likedGenres: Set<string>): number {
  let score = 0;
  if (seed) {
    if (seed.artist && track.artist && track.artist.toLowerCase() === seed.artist.toLowerCase()) score += 5;
    if (seed.genre && track.genre && track.genre.toLowerCase() === seed.genre.toLowerCase()) score += 4;
    if (seed.album && track.album && track.album.toLowerCase() === seed.album.toLowerCase()) score += 2;
  }
  if (track.artist && likedArtists.has(track.artist.toLowerCase())) score += 2;
  if (track.genre && likedGenres.has(track.genre.toLowerCase())) score += 2;
  if (track.liked) score += 1.5;
  if (track.playCount > 0) score += Math.min(2, track.playCount / 5);
  if (track.disliked) score -= 6;
  return score;
}

function pickVibeTracks(tracks: Track[], seed: Track | null, count: number, nonce: number): Track[] {
  const liked = tracks.filter((t) => t.liked);
  const likedArtists = new Set(liked.map((t) => t.artist.toLowerCase()).filter(Boolean));
  const likedGenres = new Set(liked.map((t) => t.genre.toLowerCase()).filter(Boolean));
  const pool = tracks.filter((t) => !t.disliked && t.id !== seed?.id);
  const scored = pool.map((t) => ({ t, s: scoreByVibe(t, seed, likedArtists, likedGenres) }));
  // bucket by score for stable-but-fresh feel
  const buckets = new Map<number, Track[]>();
  for (const { t, s } of scored) {
    const key = Math.round(s * 2);
    const arr = buckets.get(key) ?? [];
    arr.push(t);
    buckets.set(key, arr);
  }
  const keys = [...buckets.keys()].sort((a, b) => b - a);
  const result: Track[] = [];
  for (const k of keys) {
    const bucket = shuffled(buckets.get(k) ?? [], nonce + k * 97);
    for (const t of bucket) {
      result.push(t);
      if (result.length >= count) return result;
    }
  }
  return result.slice(0, count);
}

function pickRandomFit(tracks: Track[], exclude: Set<string>, count: number, nonce: number): Track[] {
  const pool = tracks.filter((t) => !exclude.has(t.id) && !t.disliked);
  const soft = pool.length >= count ? pool : tracks.filter((t) => !exclude.has(t.id));
  return shuffled(soft, nonce + 555).slice(0, count);
}

function Rail({
  title,
  tracks,
  onPlayAll,
}: {
  title: string;
  tracks: Track[];
  onPlayAll?: () => void;
}) {
  const playTrack = usePlayerStore((s) => s.playTrack);
  if (!tracks.length) return null;
  return (
    <div className="mb-8">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-white">{title}</h2>
        {onPlayAll && (
          <button
            type="button"
            onClick={onPlayAll}
            className="press inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] text-white/70 hover:bg-white/10 hover:text-white"
          >
            <Play className="h-3 w-3 fill-current" />
            Play
          </button>
        )}
      </div>
      <div className="flex gap-4 overflow-x-auto pb-2">
        {tracks.map((track) => (
          <button
            key={track.id}
            type="button"
            onClick={() => playTrack(track, tracks)}
            className="press group w-40 shrink-0 text-left"
          >
            <div className="relative overflow-hidden rounded-xl shadow-[0_14px_34px_rgba(0,0,0,0.45)]">
              <CoverArt
                coverPath={track.coverPath}
                alt={track.title}
                className="aspect-square w-40 transition duration-300 group-hover:scale-[1.03]"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent opacity-0 transition group-hover:opacity-100" />
              <div className="pointer-events-none absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-full bg-accent text-white opacity-0 shadow-lg transition group-hover:opacity-100">
                <Play className="ml-0.5 h-4 w-4 fill-current" />
              </div>
            </div>
            <div className="mt-2 truncate text-sm font-semibold text-white">{track.title}</div>
            <div className="truncate text-xs text-sc-muted">{track.artist}</div>
            {track.genre && <div className="mt-0.5 truncate text-[10px] text-white/30">{track.genre}</div>}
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
  const playTrack = usePlayerStore((s) => s.playTrack);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    // reshuffle when library changes significantly
    setNonce((n) => n + 1);
  }, [tracks.length]);

  const [seedId, setSeedId] = useState<string | null>(null);

  useEffect(() => {
    if (!tracks.length) { setSeedId(null); return; }
    setSeedId((prev) => {
      if (prev && tracks.some((t) => t.id === prev)) return prev;
      if (current) return current.id;
      const liked = tracks.filter((tr) => tr.liked);
      if (liked.length) return liked[hashSeed(String(tracks.length)) % liked.length].id;
      const played = [...tracks].sort((a, b) => b.playCount - a.playCount)[0];
      return (played ?? tracks[0]).id;
    });
  }, [tracks, current?.id]);

  const seed = useMemo(
    () => tracks.find((t) => t.id === seedId) ?? current ?? tracks[0] ?? null,
    [tracks, seedId, current],
  );

  const vibeMix = useMemo(() => pickVibeTracks(tracks, seed, 14, nonce), [tracks, seed, nonce]);

  const similar = useMemo(() => {
    if (!seed) return [];
    const same = tracks.filter((tr) => {
      if (tr.id === seed.id || tr.disliked) return false;
      const artistOk = seed.artist && tr.artist && tr.artist.toLowerCase() === seed.artist.toLowerCase();
      const genreOk = seed.genre && tr.genre && tr.genre.toLowerCase() === seed.genre.toLowerCase();
      return artistOk || genreOk;
    });
    const base = same.length >= 6 ? same : [...same, ...tracks.filter((tr) => tr.id !== seed.id && !tr.disliked && !same.some((s) => s.id === tr.id))];
    return shuffled(base, nonce + hashSeed(seed.id)).slice(0, 12);
  }, [tracks, seed, nonce]);

  const fresh = useMemo(() => {
    const used = new Set<string>([...vibeMix, ...similar].map((t) => t.id));
    return pickRandomFit(tracks, used, 12, nonce + 99);
  }, [tracks, vibeMix, similar, nonce]);

  const frequent = useMemo(() => {
    const played = tracks.filter((t) => t.playCount > 0);
    const base = (played.length ? [...played].sort((a, b) => b.playCount - a.playCount) : shuffled(tracks, nonce + 7)).slice(0, 12);
    return base;
  }, [tracks, nonce]);

  const recent = useMemo(() => [...tracks].sort((a, b) => b.addedAt - a.addedAt).slice(0, 12), [tracks]);

  const hero = vibeMix[0] ?? seed;

  return (
    <section className="h-full animate-fadein overflow-y-auto px-8 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] uppercase tracking-[0.22em] text-accent">{t("recs.kicker")}</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-white">{t("recs.title")}</h1>
          {seed && (
            <p className="mt-1 text-sm text-sc-muted">
              {seed.artist ? `${seed.artist}${seed.genre ? ` · ${seed.genre}` : ""}` : t("recs.mix")}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => setNonce((n) => n + 1)}
          className="press inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs text-white/75 hover:bg-white/10 hover:text-white"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          {t("recs.refresh")}
        </button>
      </div>

      {!tracks.length ? (
        <div className="surface rounded-2xl border-dashed px-6 py-16 text-center">
          <Sparkles className="mx-auto h-7 w-7 text-white/20" />
          <p className="mt-3 text-sm text-sc-muted">{t("recs.empty")}</p>
        </div>
      ) : (
        <>
          {hero && (
            <div className="surface relative mb-8 overflow-hidden rounded-3xl border border-white/8 p-5 sm:p-6">
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-accent/18 via-transparent to-white/5" />
              <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
                <div className="relative w-[180px] shrink-0 self-center sm:self-auto">
                  <CoverArt
                    key={hero.id}
                    coverPath={hero.coverPath}
                    alt={hero.title}
                    className="aspect-square w-[180px] rounded-2xl shadow-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-accent">{t("recs.mix")}</p>
                  <h2 className="mt-2 truncate text-2xl font-bold text-white sm:text-3xl">{hero.title}</h2>
                  <p className="mt-1 truncate text-sm text-white/65">{hero.artist}</p>
                  <p className="mt-3 text-xs text-white/40">
                    {vibeMix.length} tracks · {seed?.genre || seed?.artist || "mix"}
                  </p>
                  <div className="mt-5 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => playTrack(hero, vibeMix.length ? vibeMix : tracks)}
                      className="press inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      {t("playlists.playAll")}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const list = shuffled(vibeMix.length ? vibeMix : tracks, nonce + Date.now());
                        if (list[0]) playTrack(list[0], list);
                        setNonce((n) => n + 1);
                      }}
                      className="press inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white/80 hover:bg-white/10 hover:text-white"
                    >
                      <Shuffle className="h-4 w-4" />
                      Shuffle
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          <Rail title={t("recs.mix")} tracks={vibeMix} onPlayAll={() => vibeMix[0] && playTrack(vibeMix[0], vibeMix)} />
          <Rail title={t("recs.similar")} tracks={similar} onPlayAll={() => similar[0] && playTrack(similar[0], similar)} />
          <Rail title={t("recs.fresh")} tracks={fresh} onPlayAll={() => fresh[0] && playTrack(fresh[0], fresh)} />
          <Rail title={t("recs.frequent")} tracks={frequent} onPlayAll={() => frequent[0] && playTrack(frequent[0], frequent)} />
          <Rail title={t("recs.recent")} tracks={recent} onPlayAll={() => recent[0] && playTrack(recent[0], recent)} />
        </>
      )}
    </section>
  );
}
