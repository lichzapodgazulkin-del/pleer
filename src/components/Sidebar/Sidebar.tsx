import { Disc3, Heart, Library as LibraryIcon, ListMusic, ListVideo, Settings } from "lucide-react";
import { useLibraryStore } from "../../store/libraryStore";
import { useT } from "../../lib/i18n";
import type { ViewId } from "../../types";

const items: Array<{ id: ViewId; label: string; icon: typeof LibraryIcon }> = [
  { id: "library", label: "nav.library", icon: LibraryIcon },
  { id: "recommendations", label: "nav.recommendations", icon: Heart },
  { id: "playlists", label: "nav.playlists", icon: ListMusic },
  { id: "queue", label: "nav.queue", icon: ListVideo },
  { id: "favorites", label: "nav.favorites", icon: Heart },
];

export function Sidebar() {
  const t = useT();
  const view = useLibraryStore((s) => s.view);
  const setView = useLibraryStore((s) => s.setView);
  const tracks = useLibraryStore((s) => s.tracks);
  const playlists = useLibraryStore((s) => s.playlists);

  return (
    <aside className="glass-panel z-20 flex w-[236px] shrink-0 flex-col rounded-r-2xl border-l-0 border-t-0 border-b-0">
      <div className="flex items-center gap-3 px-5 py-5">
        <div className="grid h-10 w-10 place-items-center overflow-hidden rounded-xl bg-accent shadow-[0_8px_24px_rgba(0,0,0,0.45)]">
          <img src="/icon.png" alt="" className="h-full w-full object-cover" />
        </div>
        <div className="min-w-0">
          <div className="text-base font-bold tracking-tight text-white">{t("app.name")}</div>
          <div className="truncate text-[11px] text-sc-muted">{t("app.tagline")}</div>
        </div>
      </div>

      <nav className="flex flex-col gap-1 px-3">
        {items.map((item) => {
          const Icon = item.icon;
          const active = view === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setView(item.id)}
              className={`press flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                active
                  ? "bg-white/10 text-white"
                  : "text-white/55 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${active ? "text-accent" : ""}`} />
              <span className="truncate">{t(item.label)}</span>
            </button>
          );
        })}
      </nav>

      <div className="mt-auto space-y-3 px-5 py-5">
        <button
          type="button"
          onClick={() => setView("settings")}
          className={`press flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
            view === "settings"
              ? "bg-white/10 text-white"
              : "text-white/55 hover:bg-white/5 hover:text-white"
          }`}
        >
          <Settings className={`h-4 w-4 shrink-0 ${view === "settings" ? "text-accent" : ""}`} />
          <span className="truncate">{t("nav.settings")}</span>
        </button>
        <div className="flex items-center gap-2 text-[11px] text-white/40">
          <Disc3 className="h-3.5 w-3.5 shrink-0" />
          {t("app.stats", { tracks: tracks.length, playlists: playlists.length })}
        </div>
        <p className="text-[11px] leading-relaxed text-white/35">{t("app.offline")}</p>
      </div>
    </aside>
  );
}