import { useEffect, useState } from "react";
import { Check, Gauge, Image as ImageIcon, Layers, Link2, Palette, Search, Sparkles, Upload, Zap } from "lucide-react";
import { useSettingsStore } from "../../../store/settingsStore";
import { useT } from "../../../lib/i18n";
import { THEME_PRESETS, PERFORMANCE_PRESETS } from "../../../lib/themes";
import { BACKGROUND_PRESETS, randomOnlineImages, searchOnlineImages } from "../../../lib/backgrounds";
import { importBackground, pickImageFile } from "../../../lib/tauri";
import type { BackgroundKind, NowPlayingBackground, OnlineImage } from "../../../types";
import { SettingRow, SettingsCard } from "../primitives";
import { Slider } from "../../common/Controls";

const KIND_TILES: Array<{ id: BackgroundKind; label: string; icon: typeof ImageIcon }> = [
  { id: "none", label: "appearance.bg.none", icon: ImageIcon },
  { id: "preset", label: "appearance.bg.preset", icon: ImageIcon },
  { id: "file", label: "appearance.bg.file", icon: Upload },
  { id: "url", label: "appearance.bg.url", icon: Link2 },
  { id: "online", label: "appearance.bg.online", icon: Search },
];

const KIND_HINTS: Record<BackgroundKind, string> = {
  none: "appearance.bg.none.hint",
  preset: "appearance.bg.online.hint2",
  file: "appearance.bg.file.hint",
  url: "appearance.bg.url.hint",
  online: "appearance.bg.online.hint",
};

const AMBIENT_TILES: Array<{
  id: NowPlayingBackground;
  label: string;
  icon: typeof ImageIcon;
}> = [
  { id: "cover", label: "np.ambient.cover", icon: ImageIcon },
  { id: "settings", label: "np.ambient.settings", icon: Layers },
];

export function AppearanceSection() {
  const t = useT();
  const theme = useSettingsStore((s) => s.theme);
  const accent = useSettingsStore((s) => s.accent);
  const setTheme = useSettingsStore((s) => s.setTheme);
  const setAccent = useSettingsStore((s) => s.setAccent);
  const performance = useSettingsStore((s) => s.performance);
  const setPerformance = useSettingsStore((s) => s.setPerformance);
  const kind = useSettingsStore((s) => s.backgroundKind);
  const setKind = useSettingsStore((s) => s.setBackgroundKind);
  const preset = useSettingsStore((s) => s.backgroundPreset);
  const setPreset = useSettingsStore((s) => s.setBackgroundPreset);
  const path = useSettingsStore((s) => s.backgroundPath);
  const setPath = useSettingsStore((s) => s.setBackgroundPath);
  const url = useSettingsStore((s) => s.backgroundUrl);
  const setUrl = useSettingsStore((s) => s.setBackgroundUrl);
  const blur = useSettingsStore((s) => s.backgroundBlur);
  const dim = useSettingsStore((s) => s.backgroundDim);
  const nowPlayingBackground = useSettingsStore((s) => s.nowPlayingBackground);
  const setNowPlayingBackground = useSettingsStore((s) => s.setNowPlayingBackground);
  const patch = useSettingsStore((s) => s.patch);

  const [urlDraft, setUrlDraft] = useState(url ?? "");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<OnlineImage[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const hasBackground =
    kind === "preset" || kind === "online" || (kind === "file" && Boolean(path)) || (kind === "url" && Boolean(url));

  useEffect(() => {
    setUrlDraft(url ?? "");
  }, [url]);

  const chooseFile = async () => {
    const picked = await pickImageFile();
    if (!picked) return;
    try {
      const stored = await importBackground(picked);
      setPath(stored);
      setKind("file");
      setMessage(t("appearance.bg.applied"));
    } catch {
      setMessage(t("appearance.bg.invalidUrl"));
    }
  };

  const applyUrl = () => {
    const trimmed = urlDraft.trim();
    if (!/^https?:\/\//i.test(trimmed)) {
      setMessage(t("appearance.bg.invalidUrl"));
      return;
    }
    setUrl(trimmed);
    setKind("url");
    setMessage(t("appearance.bg.applied"));
  };

  const applyOnline = (image: OnlineImage) => {
    setUrl(image.url);
    setKind("online");
    setMessage(t("appearance.bg.applied"));
  };

  const search = async (random = false) => {
    setLoading(true);
    try {
      const list = random ? await randomOnlineImages() : await searchOnlineImages(query);
      setResults(list);
      if (!list.length) setMessage(t("appearance.bg.online.empty"));
    } catch {
      setMessage(t("appearance.bg.online.empty"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <SettingsCard title={t("appearance.theme")} hint={t("appearance.theme.hint")} icon={<Palette className="h-4 w-4" />}>
        <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-3">
          {THEME_PRESETS.map((presetItem) => {
            const active = theme === presetItem.id;
            return (
              <button
                key={presetItem.id}
                type="button"
                onClick={() => setTheme(presetItem.id)}
                className={`press group relative overflow-hidden rounded-2xl border p-4 text-left transition ${
                  active
                    ? "border-accent bg-accent/10"
                    : "border-white/8 bg-black/30 hover:border-white/20 hover:bg-white/5"
                }`}
              >
                <div
                  className="mb-3 h-9 w-9 rounded-xl"
                  style={{ background: presetItem.swatch }}
                />
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-white">
                    {t(`appearance.theme.${presetItem.id}`)}
                  </span>
                  {active && <Check className="h-3.5 w-3.5 text-accent" />}
                </div>
              </button>
            );
          })}
        </div>
        <SettingRow title={t("appearance.custom.color")}>
          <label className="flex items-center gap-3">
            <input
              type="color"
              value={accent}
              onChange={(event) => setAccent(event.target.value)}
              className="h-9 w-14 rounded-lg"
              aria-label={t("appearance.custom.pick")}
            />
            <span className="w-20 text-xs uppercase tabular-nums text-white/60">{accent}</span>
          </label>
        </SettingRow>
      </SettingsCard>

      <SettingsCard
        title={t("appearance.background")}
        hint={t("appearance.background.hint")}
        icon={<ImageIcon className="h-4 w-4" />}
      >
        <div className="grid grid-cols-2 gap-2 pt-2 sm:grid-cols-5">
          {KIND_TILES.map((tile) => {
            const Icon = tile.icon;
            const active = kind === tile.id;
            return (
              <button
                key={tile.id}
                type="button"
                onClick={() => setKind(tile.id)}
                className={`press flex flex-col items-center gap-2 rounded-2xl border px-3 py-4 text-xs transition ${
                  active
                    ? "border-accent bg-accent/10 text-white"
                    : "border-white/8 bg-black/30 text-white/60 hover:border-white/20 hover:text-white"
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? "text-accent" : ""}`} />
                {t(tile.label)}
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-sc-muted">{t(KIND_HINTS[kind])}</p>

        {kind === "preset" && (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {BACKGROUND_PRESETS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setPreset(item.id)}
                className={`press group relative aspect-[16/10] overflow-hidden rounded-xl border transition ${
                  preset === item.id ? "border-accent" : "border-white/10 hover:border-white/30"
                }`}
              >
                <img src={item.url} alt={t(`appearance.preset.${item.id}`)} className="h-full w-full object-cover" />
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-2 py-3 text-[11px] text-white">
                  {t(`appearance.preset.${item.id}`)}
                </span>
              </button>
            ))}
          </div>
        )}

        {kind === "file" && (
          <div className="mt-4 flex items-center gap-3">
            <button
              type="button"
              onClick={() => void chooseFile()}
              className="press inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white"
            >
              <Upload className="h-3.5 w-3.5" />
              {t("common.browse")}
            </button>
            {path && <span className="truncate text-xs text-white/50">{path.split(/[\\/]/).pop()}</span>}
          </div>
        )}

        {kind === "url" && (
          <div className="mt-4 flex items-center gap-2">
            <input
              type="url"
              value={urlDraft}
              onChange={(event) => setUrlDraft(event.target.value)}
              placeholder="https://..."
              className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm outline-none focus:border-accent"
            />
            <button
              type="button"
              onClick={applyUrl}
              className="press rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white"
            >
              {t("common.apply")}
            </button>
          </div>
        )}

        {kind === "online" && (
          <div className="mt-4">
            <div className="flex items-center gap-2">
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") void search();
                }}
                placeholder="architecture, bridge, landscape..."
                className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm outline-none focus:border-accent"
              />
              <button
                type="button"
                onClick={() => void search()}
                className="press inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white"
              >
                <Search className="h-3.5 w-3.5" />
                {t("appearance.bg.online.query")}
              </button>
              <button
                type="button"
                onClick={() => void search(true)}
                className="press rounded-full border border-white/12 px-3 py-2 text-xs text-white/70 hover:bg-white/10 hover:text-white"
              >
                {t("appearance.bg.online.random")}
              </button>
            </div>
            <div className="mt-3 grid max-h-[260px] grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4">
              {loading && <p className="col-span-full py-6 text-center text-xs text-white/50">{t("common.loading")}</p>}
              {!loading &&
                results.map((image) => (
                  <button
                    key={image.id}
                    type="button"
                    onClick={() => applyOnline(image)}
                    title={`${image.title} — ${image.author}`}
                    className="press group relative aspect-[16/10] overflow-hidden rounded-lg border border-white/10 hover:border-accent"
                  >
                    <img
                      src={image.thumb}
                      alt={image.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute inset-x-0 bottom-0 translate-y-full bg-black/85 px-2 py-1 text-[10px] text-white transition group-hover:translate-y-0">
                      {t("appearance.bg.online.use")}
                    </span>
                  </button>
                ))}
            </div>
          </div>
        )}

        {message && <p className="mt-3 text-xs text-accent">{message}</p>}

        <SettingRow title={t("np.ambient.switch")} hint={t("np.ambient.switch.hint")} vertical>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {AMBIENT_TILES.map((item) => {
              const Icon = item.icon;
              const active = nowPlayingBackground === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setNowPlayingBackground(item.id)}
                  className={`press flex items-center gap-3 rounded-xl border px-3 py-2.5 text-xs transition ${
                    active
                      ? "border-accent bg-accent/10 text-white"
                      : "border-white/8 bg-black/30 text-white/60 hover:border-white/20 hover:text-white"
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${active ? "text-accent" : ""}`} />
                  <span className="flex-1 text-left">{t(item.label)}</span>
                  {active && <Check className="h-3.5 w-3.5 text-accent" />}
                </button>
              );
            })}
          </div>
          {nowPlayingBackground === "settings" && !hasBackground && (
            <button
              type="button"
              onClick={() => setKind("preset")}
              className="press self-start rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white"
            >
              {t("appearance.background")}
            </button>
          )}
        </SettingRow>
      </SettingsCard>

      <SettingsCard
        title={t("appearance.performance")}
        hint={t("appearance.performance.hint")}
        icon={<Sparkles className="h-4 w-4" />}
      >
        <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-3">
          {PERFORMANCE_PRESETS.map((item) => {
            const active = performance === item.id;
            const Icon = item.icon === "zap" ? Zap : item.icon === "gauge" ? Gauge : Sparkles;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setPerformance(item.id)}
                className={`press rounded-2xl border p-4 text-left transition ${
                  active
                    ? "border-accent bg-accent/10"
                    : "border-white/8 bg-black/30 hover:border-white/20 hover:bg-white/5"
                }`}
              >
                <div className="flex items-center gap-2">
                  <Icon className={`h-4 w-4 ${active ? "text-accent" : "text-white/60"}`} />
                  <span className="text-sm font-medium text-white">{t(`appearance.perf.${item.id}`)}</span>
                  {active && <Check className="h-3.5 w-3.5 text-accent" />}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-white/50">{t(`appearance.perf.${item.id}.hint`)}</p>
              </button>
            );
          })}
        </div>
        <SettingRow title={t("appearance.blur")}>
          <Slider
            value={blur}
            min={0}
            max={100}
            step={1}
            className="w-40"
            ariaLabel={t("appearance.blur")}
            onChange={(value) => patch({ backgroundBlur: value })}
          />
          <span className="w-10 text-right text-xs tabular-nums text-white/60">{Math.round(blur)}</span>
        </SettingRow>
        <SettingRow title={t("appearance.dim")}>
          <Slider
            value={dim}
            min={0}
            max={95}
            step={1}
            className="w-40"
            ariaLabel={t("appearance.dim")}
            onChange={(value) => patch({ backgroundDim: value })}
          />
          <span className="w-10 text-right text-xs tabular-nums text-white/60">{Math.round(dim)}</span>
        </SettingRow>
      </SettingsCard>
    </div>
  );
}