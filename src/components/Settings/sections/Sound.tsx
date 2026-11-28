import { Gauge, MonitorSpeaker, SlidersHorizontal, Sparkles } from "lucide-react";
import { useSettingsStore } from "../../../store/settingsStore";
import { useT } from "../../../lib/i18n";
import { SettingRow, SettingsCard, Select, Toggle } from "../primitives";
import { Slider } from "../../common/Controls";
import { useAudioOutputs } from "../../Player/OutputPanel";
import type { AudioQuality } from "../../../types";

const QUALITIES: Array<{ id: AudioQuality; label: string; hint: string }> = [
  { id: "auto", label: "sound.quality.auto", hint: "sound.quality.auto.hint" },
  { id: "high", label: "sound.quality.high", hint: "sound.quality.high.hint" },
  { id: "lossless", label: "sound.quality.lossless", hint: "sound.quality.lossless.hint" },
];

export function SoundSection() {
  const t = useT();
  const volume = useSettingsStore((s) => s.volume);
  const setVolume = useSettingsStore((s) => s.setVolume);
  const muted = useSettingsStore((s) => s.muted);
  const setMuted = useSettingsStore((s) => s.setMuted);
  const eqEnabled = useSettingsStore((s) => s.eqEnabled);
  const setEqEnabled = useSettingsStore((s) => s.setEqEnabled);
  const eqLow = useSettingsStore((s) => s.eqLow);
  const eqMid = useSettingsStore((s) => s.eqMid);
  const eqHigh = useSettingsStore((s) => s.eqHigh);
  const setEqBand = useSettingsStore((s) => s.setEqBand);
  const patch = useSettingsStore((s) => s.patch);
  const outputDeviceId = useSettingsStore((s) => s.outputDeviceId);
  const setOutputDevice = useSettingsStore((s) => s.setOutputDevice);
  const audioQuality = useSettingsStore((s) => s.audioQuality);
  const setAudioQuality = useSettingsStore((s) => s.setAudioQuality);
  const hq = useSettingsStore((s) => s.hq);
  const setHq = useSettingsStore((s) => s.setHq);
  const gapless = useSettingsStore((s) => s.gapless);
  const normalizeVolume = useSettingsStore((s) => s.normalizeVolume);
  const { devices } = useAudioOutputs();

  return (
    <div className="space-y-4">
      <SettingsCard title={t("sound.master")} icon={<Gauge className="h-4 w-4" />}>
        <SettingRow title={t("sound.master")} hint={`${Math.round((muted ? 0 : volume) * 100)}%`}>
          <Toggle checked={muted} onChange={setMuted} label={t("player.mute")} />
          <Slider
            value={muted ? 0 : volume}
            min={0}
            max={1}
            step={0.01}
            className="w-48"
            ariaLabel={t("sound.master")}
            onChange={(value) => setVolume(value)}
          />
          <span className="w-10 text-right text-xs tabular-nums text-white/60">
            {Math.round((muted ? 0 : volume) * 100)}%
          </span>
        </SettingRow>
      </SettingsCard>

      <SettingsCard title={t("sound.eq")} hint={t("sound.eq.hint")} icon={<SlidersHorizontal className="h-4 w-4" />}>
        <SettingRow title={t("sound.eq.enabled")}>
          <Toggle checked={eqEnabled} onChange={setEqEnabled} label={t("sound.eq.enabled")} />
        </SettingRow>
        <div className="grid grid-cols-1 gap-3 py-4 sm:grid-cols-3">
          {(
            [
              { key: "eqLow", label: "sound.bass" },
              { key: "eqMid", label: "sound.mid" },
              { key: "eqHigh", label: "sound.treble" },
            ] as const
          ).map((band) => {
            const value =
              band.key === "eqLow" ? eqLow : band.key === "eqMid" ? eqMid : eqHigh;
            return (
              <div key={band.key} className="rounded-xl border border-white/8 bg-black/30 p-3">
                <div className="mb-2 flex items-center justify-between text-[11px]">
                  <span className="text-white/60">{t(band.label)}</span>
                  <span className="tabular-nums text-white/80">
                    {value > 0 ? "+" : ""}
                    {value.toFixed(1)} dB
                  </span>
                </div>
                <Slider
                  value={value}
                  min={-12}
                  max={12}
                  step={0.5}
                  disabled={!eqEnabled}
                  ariaLabel={t(band.label)}
                  onChange={(next) => setEqBand(band.key, next)}
                />
              </div>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => patch({ eqLow: 0, eqMid: 0, eqHigh: 0 })}
          className="press mb-2 rounded-full border border-white/10 px-3 py-1.5 text-xs text-white/60 hover:bg-white/10 hover:text-white"
        >
          {t("player.resetEq")}
        </button>
      </SettingsCard>

      <SettingsCard title={t("sound.output")} hint={t("sound.output.hint")} icon={<MonitorSpeaker className="h-4 w-4" />}>
        <SettingRow title={t("sound.output")} vertical>
          <Select
            value={outputDeviceId}
            onChange={setOutputDevice}
            options={[
              { value: "", label: t("player.outputDefault") },
              ...devices
                .filter((device) => device.deviceId !== "default")
                .map((device) => ({ value: device.deviceId, label: device.label })),
            ]}
            className="w-full max-w-md"
          />
        </SettingRow>
      </SettingsCard>

      <SettingsCard title={t("sound.quality")} icon={<Sparkles className="h-4 w-4" />}>
        <div className="grid grid-cols-1 gap-2 pt-2 sm:grid-cols-3">
          {QUALITIES.map((item) => {
            const active = audioQuality === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setAudioQuality(item.id)}
                className={`press rounded-2xl border p-4 text-left transition ${
                  active
                    ? "border-accent bg-accent/10"
                    : "border-white/8 bg-black/30 hover:border-white/20 hover:bg-white/5"
                }`}
              >
                <span className="text-sm font-medium text-white">{t(item.label)}</span>
                <p className="mt-1 text-xs text-white/50">{t(item.hint)}</p>
              </button>
            );
          })}
        </div>
      </SettingsCard>

      <SettingsCard title={t("sound.extra")}>
        <SettingRow title={t("sound.hq")} hint={t("sound.hq.hint")}>
          <Toggle checked={hq} onChange={setHq} label={t("sound.hq")} />
        </SettingRow>
        <SettingRow title={t("sound.gapless")} hint={t("sound.gapless.hint")}>
          <Toggle
            checked={gapless}
            onChange={(value) => patch({ gapless: value })}
            label={t("sound.gapless")}
          />
        </SettingRow>
        <SettingRow title={t("sound.normalize")} hint={t("sound.normalize.hint")}>
          <Toggle
            checked={normalizeVolume}
            onChange={(value) => patch({ normalizeVolume: value })}
            label={t("sound.normalize")}
          />
        </SettingRow>
      </SettingsCard>
    </div>
  );
}