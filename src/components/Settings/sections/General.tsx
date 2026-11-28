import { useEffect, useRef, useState } from "react";
import { Globe, Keyboard, Power } from "lucide-react";
import { useSettingsStore, DEFAULT_HOTKEYS } from "../../../store/settingsStore";
import { useT } from "../../../lib/i18n";
import { SettingRow, SettingsCard, Toggle } from "../primitives";

const ACTIONS = [
  { key: "playPause", label: "action.playPause" },
  { key: "next", label: "action.next" },
  { key: "previous", label: "action.previous" },
  { key: "volumeUp", label: "action.volumeUp" },
  { key: "volumeDown", label: "action.volumeDown" },
  { key: "shuffle", label: "action.shuffle" },
  { key: "repeat", label: "action.repeat" },
  { key: "like", label: "action.like" },
  { key: "nowPlaying", label: "action.nowPlaying" },
  { key: "settings", label: "action.settings" },
] as const;

function comboFromEvent(event: KeyboardEvent): string | null {
  const parts: string[] = [];
  if (event.ctrlKey) parts.push("Ctrl");
  if (event.altKey) parts.push("Alt");
  if (event.shiftKey) parts.push("Shift");
  if (event.metaKey) parts.push("Meta");
  const key = event.key.length === 1 ? event.key.toUpperCase() : event.key;
  if (["Control", "Alt", "Shift", "Meta"].includes(event.key)) return null;
  parts.push(key);
  return parts.join("+");
}

export function GeneralSection() {
  const t = useT();
  const language = useSettingsStore((s) => s.language);
  const setLanguage = useSettingsStore((s) => s.setLanguage);
  const autostart = useSettingsStore((s) => s.autostart);
  const setAutostart = useSettingsStore((s) => s.setAutostart);
  const hotkeys = useSettingsStore((s) => s.hotkeys);
  const setHotkey = useSettingsStore((s) => s.setHotkey);
  const resetHotkeys = useSettingsStore((s) => s.resetHotkeys);
  const showLyrics = useSettingsStore((s) => s.showLyrics);
  const setShowLyrics = useSettingsStore((s) => s.setShowLyrics);
  const [recording, setRecording] = useState<string | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => cleanupRef.current?.();
  }, []);

  const startRecording = (action: string) => {
    cleanupRef.current?.();
    setRecording(action);
    const handler = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();
      const combo = comboFromEvent(event);
      if (!combo) return;
      cleanupRef.current?.();
      setHotkey(action, combo);
      setRecording(null);
    };
    window.addEventListener("keydown", handler, true);
    const timer = window.setTimeout(() => {
      cleanupRef.current?.();
      setRecording(null);
    }, 4000);
    cleanupRef.current = () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", handler, true);
      cleanupRef.current = null;
    };
  };

  return (
    <div className="space-y-4">
      <SettingsCard title={t("settings.nav.general")} hint={t("settings.nav.general.hint")} icon={<Globe className="h-4 w-4" />}>
        <SettingRow title={t("general.language")}>
          <div className="flex gap-1 rounded-full border border-white/10 bg-black/40 p-1">
            {(["ru", "en"] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setLanguage(value)}
                className={`press rounded-full px-3 py-1 text-xs ${
                  language === value ? "bg-accent text-white" : "text-white/60 hover:text-white"
                }`}
              >
                {value === "ru" ? t("general.languageRu") : t("general.languageEn")}
              </button>
            ))}
          </div>
        </SettingRow>
        <SettingRow title={t("general.showLyrics")} hint={t("general.showLyrics.hint")}>
          <Toggle checked={showLyrics} onChange={setShowLyrics} label={t("general.showLyrics")} />
        </SettingRow>
      </SettingsCard>

      <SettingsCard title={t("general.startup")} icon={<Power className="h-4 w-4" />}>
        <SettingRow title={t("general.autostart")} hint={t("general.autostart.hint")}>
          <Toggle checked={autostart} onChange={setAutostart} label={t("general.autostart")} />
        </SettingRow>
      </SettingsCard>

      <SettingsCard
        title={t("general.hotkeys")}
        hint={t("general.hotkeys.hint")}
        icon={<Keyboard className="h-4 w-4" />}
      >
        <div className="divide-y divide-white/5">
          {ACTIONS.map((action) => {
            const value = hotkeys[action.key] ?? DEFAULT_HOTKEYS[action.key];
            const isRecording = recording === action.key;
            return (
              <div key={action.key} className="flex items-center justify-between gap-4 py-2.5">
                <span className="text-sm text-white/85">{t(action.label)}</span>
                <button
                  type="button"
                  onClick={() => startRecording(action.key)}
                  className={`press min-w-[140px] rounded-lg border px-3 py-1.5 text-xs tabular-nums transition ${
                    isRecording
                      ? "border-accent bg-accent/15 text-accent"
                      : "border-white/10 bg-black/40 text-white/70 hover:border-white/25 hover:text-white"
                  }`}
                >
                  {isRecording ? t("general.hotkeys.record") : value}
                </button>
              </div>
            );
          })}
        </div>
        <button
          type="button"
          onClick={resetHotkeys}
          className="press mt-3 rounded-full border border-white/10 px-3 py-1.5 text-xs text-white/60 hover:bg-white/10 hover:text-white"
        >
          {t("general.hotkeys.reset")}
        </button>
      </SettingsCard>
    </div>
  );
}