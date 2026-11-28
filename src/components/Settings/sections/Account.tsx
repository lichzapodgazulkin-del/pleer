import { useState } from "react";
import { Award, Download, Music4, Upload, User } from "lucide-react";
import { useSettingsStore } from "../../../store/settingsStore";
import { useLibraryStore } from "../../../store/libraryStore";
import { useT } from "../../../lib/i18n";
import { SettingRow, SettingsCard } from "../primitives";
import {
  exportLibrary,
  importLibrary,
  pickJsonFile,
  pickSavePath,
  readTextFile,
  writeTextFile,
} from "../../../lib/tauri";

export function AccountSection() {
  const t = useT();
  const profileName = useSettingsStore((s) => s.profileName);
  const setProfileName = useSettingsStore((s) => s.setProfileName);
  const tracks = useLibraryStore((s) => s.tracks);
  const playlists = useLibraryStore((s) => s.playlists);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const likedCount = tracks.filter((track) => track.liked).length;
  const dislikedCount = tracks.filter((track) => track.disliked).length;

  const doExport = async () => {
    setBusy(true);
    try {
      const raw = await exportLibrary();
      const target = await pickSavePath("pleer-library.json");
      if (!target) {
        setMessage(null);
        return;
      }
      await writeTextFile(target, raw);
      setMessage(`${t("account.exported")}: ${target}`);
    } catch {
      setMessage(t("account.export.fail"));
    } finally {
      setBusy(false);
    }
  };

  const doImport = async () => {
    setBusy(true);
    try {
      const picked = await pickJsonFile();
      if (!picked) {
        setMessage(null);
        return;
      }
      const raw = await readTextFile(picked);
      const library = await importLibrary(raw);
      await useLibraryStore.getState().hydrate();
      setMessage(`${t("account.imported")}: ${library.tracks.length} / ${library.playlists.length}`);
    } catch {
      setMessage(t("account.import.fail"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <SettingsCard title={t("account.profile")} icon={<User className="h-4 w-4" />}>
        <div className="flex items-center gap-4 pt-2">
          <div className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-white/5 ring-1 ring-white/10">
            <img src="/icon.png" alt="" className="h-12 w-12 rounded-full object-cover" />
          </div>
          <div className="min-w-0 flex-1">
            <input
              value={profileName}
              onChange={(event) => setProfileName(event.target.value)}
              maxLength={32}
              className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-accent"
            />
            <p className="mt-1 text-[11px] text-white/45">{t("account.plan")}</p>
          </div>
        </div>
      </SettingsCard>

      <SettingsCard title={t("account.stats")} icon={<Award className="h-4 w-4" />}>
        <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-4">
          {[
            { label: t("nav.tracks"), value: tracks.length },
            { label: t("player.like"), value: likedCount },
            { label: t("player.dislike"), value: dislikedCount },
            { label: t("nav.playlists"), value: playlists.length },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl border border-white/8 bg-black/30 p-4">
              <div className="text-xl font-semibold tabular-nums text-white">{stat.value}</div>
              <div className="mt-1 text-[11px] text-white/50">{stat.label}</div>
            </div>
          ))}
        </div>
      </SettingsCard>

      <SettingsCard title={t("account.data")} hint={t("account.data.hint")} icon={<Music4 className="h-4 w-4" />}>
        <SettingRow title={t("account.export")} hint={t("account.export.hint")}>
          <button
            type="button"
            disabled={busy}
            onClick={() => void doExport()}
            className="press inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            {t("account.export")}
          </button>
        </SettingRow>
        <SettingRow title={t("account.import")} hint={t("account.import.hint")}>
          <button
            type="button"
            disabled={busy}
            onClick={() => void doImport()}
            className="press inline-flex items-center gap-2 rounded-full border border-white/12 px-4 py-2 text-xs text-white/75 hover:bg-white/10 hover:text-white disabled:opacity-50"
          >
            <Upload className="h-3.5 w-3.5" />
            {t("account.import")}
          </button>
        </SettingRow>
        {message && <p className="mt-2 text-xs text-white/55">{message}</p>}
      </SettingsCard>
    </div>
  );
}