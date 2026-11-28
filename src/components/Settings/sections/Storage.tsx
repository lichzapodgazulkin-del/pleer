import { useEffect, useState } from "react";
import { FolderOpen, HardDrive, Music, Trash2 } from "lucide-react";
import { useSettingsStore } from "../../../store/settingsStore";
import { useLibraryStore } from "../../../store/libraryStore";
import { useT, formatBytes } from "../../../lib/i18n";
import { SettingRow, SettingsCard } from "../primitives";
import { Slider } from "../../common/Controls";
import { clearCache, dataDir, loadStorageInfo, openDataDir } from "../../../lib/tauri";
import type { StorageInfo } from "../../../types";

export function StorageSection() {
  const t = useT();
  const cacheLimit = useSettingsStore((s) => s.cacheLimitMb);
  const patch = useSettingsStore((s) => s.patch);
  const tracks = useLibraryStore((s) => s.tracks);
  const playlists = useLibraryStore((s) => s.playlists);
  const [info, setInfo] = useState<StorageInfo | null>(null);
  const [dir, setDir] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    void loadStorageInfo()
      .then((value) => {
        if (alive) setInfo(value);
      })
      .catch(() => undefined);
    void dataDir()
      .then((value) => {
        if (alive) setDir(value);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  const clear = async () => {
    setBusy(true);
    try {
      const value = await clearCache();
      setInfo(value);
      await useLibraryStore.getState().hydrate();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <SettingsCard title={t("storage.data")} icon={<FolderOpen className="h-4 w-4" />}>
        <SettingRow title={t("storage.data")} hint={dir || "—"} vertical>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void openDataDir()}
              className="press rounded-full bg-accent px-3 py-1.5 text-xs font-semibold text-white"
            >
              {t("storage.open")}
            </button>
            <button
              type="button"
              onClick={() => void dataDir().then((value) => setDir(value))}
              className="press rounded-full border border-white/12 px-3 py-1.5 text-xs text-white/70 hover:bg-white/10 hover:text-white"
            >
              {t("common.refresh")}
            </button>
          </div>
        </SettingRow>
      </SettingsCard>

      <SettingsCard title={t("storage.cache")} icon={<HardDrive className="h-4 w-4" />}>
        <SettingRow
          title={t("storage.cache.covers")}
          hint={info ? t("storage.covers", { count: info.coverCount, size: formatBytes(info.coversBytes) }) : "…"}
        >
          <button
            type="button"
            disabled={busy}
            onClick={() => void clear()}
            className="press inline-flex items-center gap-2 rounded-full bg-red-500/15 px-3 py-1.5 text-xs text-red-300 hover:bg-red-500/25 disabled:opacity-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {t("storage.clearCache")}
          </button>
        </SettingRow>
        <SettingRow title={t("storage.limit")} hint={`${cacheLimit} MB`}>
          <Slider
            value={cacheLimit}
            min={100}
            max={5000}
            step={50}
            className="w-40"
            ariaLabel={t("storage.limit")}
            onChange={(value) => patch({ cacheLimitMb: value })}
          />
        </SettingRow>
        <SettingRow title={t("storage.library.size")} hint={info ? formatBytes(info.libraryBytes) : "…"} />
        <SettingRow
          title={t("storage.backgrounds.size")}
          hint={info ? formatBytes(info.backgroundsBytes) : "…"}
        />
        <SettingRow
          title={t("storage.total")}
          hint={info ? t("storage.total", { size: formatBytes(info.libraryBytes) }) : "…"}
        />
      </SettingsCard>

      <SettingsCard title={t("storage.library")} icon={<Music className="h-4 w-4" />}>
        <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-3">
          {[
            { label: t("nav.tracks"), value: tracks.length },
            { label: t("nav.playlists"), value: playlists.length },
            { label: t("account.stat.plays"), value: info?.totalPlays ?? 0 },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl border border-white/8 bg-black/30 p-4">
              <div className="text-xl font-semibold tabular-nums text-white">{stat.value}</div>
              <div className="mt-1 text-[11px] text-white/50">{stat.label}</div>
            </div>
          ))}
        </div>
      </SettingsCard>
    </div>
  );
}