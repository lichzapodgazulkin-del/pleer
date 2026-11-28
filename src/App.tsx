import { useEffect } from "react";
import { useAudio } from "./hooks/useAudio";
import { useLibraryStore } from "./store/libraryStore";
import { usePlayerStore } from "./store/playerStore";
import { useSettingsStore } from "./store/settingsStore";
import { onDragDrop, onMediaControl, importPaths } from "./lib/tauri";
import { useT } from "./lib/i18n";
import { applyAccent } from "./lib/themes";
import { BackgroundLayer } from "./components/Background/BackgroundLayer";
import { Sidebar } from "./components/Sidebar/Sidebar";
import { PlayerBar } from "./components/Player/PlayerBar";
import { Library } from "./components/Library/Library";
import { Recommendations } from "./components/Recommendations/Recommendations";
import { Playlists } from "./components/Playlists/Playlists";
import { Queue } from "./components/Queue/Queue";
import { Favorites } from "./components/Favorites/Favorites";
import { NowPlaying } from "./components/NowPlaying/NowPlaying";
import { Settings } from "./components/Settings/Settings";

function matchesCombo(event: KeyboardEvent, combo: string): boolean {
  if (!combo) return false;
  const parts = combo.split("+");
  const key = parts[parts.length - 1].toLowerCase();
  const needCtrl = parts.some((p) => p === "Ctrl");
  const needAlt = parts.some((p) => p === "Alt");
  const needShift = parts.some((p) => p === "Shift");
  const needMeta = parts.some((p) => p === "Meta");
  if (event.ctrlKey !== needCtrl) return false;
  if (event.altKey !== needAlt) return false;
  if (event.shiftKey !== needShift) return false;
  if (event.metaKey !== needMeta) return false;
  return event.key.toLowerCase() === key;
}

export default function App() {
  const t = useT();
  const { seek, skip } = useAudio();
  const view = useLibraryStore((s) => s.view);
  const dragging = useLibraryStore((s) => s.dragging);
  const hydrateLibrary = useLibraryStore((s) => s.hydrate);
  const upsertTracks = useLibraryStore((s) => s.upsertTracks);
  const setDragging = useLibraryStore((s) => s.setDragging);
  const setView = useLibraryStore((s) => s.setView);

  const hydrateSettings = useSettingsStore((s) => s.hydrate);
  const performance = useSettingsStore((s) => s.performance);
  const accent = useSettingsStore((s) => s.accent);

  useEffect(() => {
    void hydrateSettings();
  }, [hydrateSettings]);

  useEffect(() => {
    applyAccent(accent);
  }, [accent]);

  useEffect(() => {
    document.documentElement.dataset.perf = performance;
  }, [performance]);

  useEffect(() => {
    void hydrateLibrary();
  }, [hydrateLibrary]);

  useEffect(() => {
    let unlistenDrop: (() => void) | undefined;
    let unlistenMedia: (() => void) | undefined;

    void onDragDrop(async (paths) => {
      setDragging(false);
      if (!paths.length) return;
      const tracks = await importPaths(paths);
      upsertTracks(tracks);
      await hydrateLibrary();
    }).then((fn) => {
      unlistenDrop = fn;
    });

    void onMediaControl((action) => {
      const player = usePlayerStore.getState();
      if (action === "play") player.setPlaying(true);
      if (action === "pause") player.setPlaying(false);
      if (action === "toggle") player.setPlaying(!player.isPlaying);
      if (action === "next") player.next();
      if (action === "previous") player.prev();
      if (action === "like" && player.current) player.toggleLike(player.current.id);
    }).then((fn) => {
      unlistenMedia = fn;
    });

    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      const settings = useSettingsStore.getState();
      const player = usePlayerStore.getState();

      if (matchesCombo(event, settings.hotkeys.playPause ?? "Space")) {
        event.preventDefault();
        player.setPlaying(!player.isPlaying);
        return;
      }
      if (matchesCombo(event, settings.hotkeys.next ?? "")) {
        event.preventDefault();
        player.next();
        return;
      }
      if (matchesCombo(event, settings.hotkeys.previous ?? "")) {
        event.preventDefault();
        player.prev();
        return;
      }
      if (matchesCombo(event, settings.hotkeys.volumeUp ?? "")) {
        event.preventDefault();
        settings.setVolume(settings.volume + 0.05);
        return;
      }
      if (matchesCombo(event, settings.hotkeys.volumeDown ?? "")) {
        event.preventDefault();
        settings.setVolume(settings.volume - 0.05);
        return;
      }
      if (matchesCombo(event, settings.hotkeys.shuffle ?? "")) {
        event.preventDefault();
        player.toggleShuffle();
        return;
      }
      if (matchesCombo(event, settings.hotkeys.repeat ?? "")) {
        event.preventDefault();
        player.cycleRepeat();
        return;
      }
      if (matchesCombo(event, settings.hotkeys.like ?? "") && player.current) {
        event.preventDefault();
        player.toggleLike(player.current.id);
        return;
      }
      if (matchesCombo(event, settings.hotkeys.nowPlaying ?? "")) {
        event.preventDefault();
        setView("nowplaying");
        return;
      }
      if (matchesCombo(event, settings.hotkeys.settings ?? "")) {
        event.preventDefault();
        setView("settings");
      }
    };
    window.addEventListener("keydown", onKey);

    return () => {
      unlistenDrop?.();
      unlistenMedia?.();
      window.removeEventListener("keydown", onKey);
    };
  }, [hydrateLibrary, setDragging, setView, upsertTracks]);

  return (
    <div className="relative z-10 flex h-full flex-col">
      <BackgroundLayer />
      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <main className="relative min-w-0 flex-1 overflow-hidden">
          {view === "library" && <Library />}
          {view === "recommendations" && <Recommendations />}
          {view === "playlists" && <Playlists />}
          {view === "queue" && <Queue />}
          {view === "favorites" && <Favorites />}
          {view === "nowplaying" && <NowPlaying />}
          {view === "settings" && <Settings />}
          {dragging && (
            <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-black/55 backdrop-blur-sm">
              <div className="surface rounded-2xl border-dashed border-accent px-10 py-8 text-center">
                <p className="text-lg font-semibold text-white">{t("app.drop.title")}</p>
                <p className="mt-1 text-sm text-sc-muted">{t("app.drop.hint")}</p>
              </div>
            </div>
          )}
        </main>
      </div>
      {view !== "nowplaying" && <PlayerBar seek={seek} skip={skip} />}
    </div>
  );
}