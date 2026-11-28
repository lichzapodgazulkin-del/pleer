import { RotateCcw } from "lucide-react";
import { useSettingsStore } from "../../store/settingsStore";
import { useT } from "../../lib/i18n";
import { Slider } from "../common/Controls";
import { Toggle } from "../Settings/primitives";

const BANDS = [
  { key: "eqLow", from: "sound.bass", color: "#38bdf8" },
  { key: "eqMid", from: "sound.mid", color: "#a855f7" },
  { key: "eqHigh", from: "sound.treble", color: "#f472b6" },
] as const;

export function EqualizerPanel() {
  const t = useT();
  const eqEnabled = useSettingsStore((s) => s.eqEnabled);
  const eqLow = useSettingsStore((s) => s.eqLow);
  const eqMid = useSettingsStore((s) => s.eqMid);
  const eqHigh = useSettingsStore((s) => s.eqHigh);
  const setEqEnabled = useSettingsStore((s) => s.setEqEnabled);
  const setEqBand = useSettingsStore((s) => s.setEqBand);
  const patch = useSettingsStore((s) => s.patch);

  const values: Record<(typeof BANDS)[number]["key"], number> = {
    eqLow,
    eqMid,
    eqHigh,
  };

  return (
    <div className="w-[340px]">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold">{t("sound.eq")}</span>
          <Toggle checked={eqEnabled} onChange={setEqEnabled} label={t("sound.eq.enabled")} />
        </div>
        <button
          type="button"
          title={t("player.resetEq")}
          onClick={() => {
            patch({ eqLow: 0, eqMid: 0, eqHigh: 0 });
          }}
          className="press flex h-7 w-7 items-center justify-center rounded-lg text-white/50 hover:bg-white/10 hover:text-white"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {BANDS.map((band) => (
          <div key={band.key} className="rounded-xl border border-white/8 bg-black/30 p-3">
            <div className="mb-2 flex items-baseline justify-between">
              <span className="text-[11px] text-white/60">{t(band.from)}</span>
              <span className="text-[11px] font-semibold tabular-nums" style={{ color: band.color }}>
                {values[band.key] > 0 ? "+" : ""}
                {values[band.key].toFixed(1)}
              </span>
            </div>
            <Slider
              value={values[band.key]}
              min={-12}
              max={12}
              step={0.5}
              disabled={!eqEnabled}
              ariaLabel={t(band.from)}
              onChange={(next) => setEqBand(band.key, next)}
              className="w-full"
            />
          </div>
        ))}
      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-sc-muted">{t("sound.eq.hint")}</p>
    </div>
  );
}