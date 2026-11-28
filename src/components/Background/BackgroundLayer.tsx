import { useEffect, useMemo, useState } from "react";
import { useSettingsStore } from "../../store/settingsStore";
import { backgroundPreset } from "../../lib/backgrounds";
import { fileUrl } from "../../lib/tauri";
import { hexToRgb } from "../../lib/themes";

export function useBackgroundSource(): string | null {
  const kind = useSettingsStore((s) => s.backgroundKind);
  const preset = useSettingsStore((s) => s.backgroundPreset);
  const path = useSettingsStore((s) => s.backgroundPath);
  const url = useSettingsStore((s) => s.backgroundUrl);

  return useMemo(() => {
    if (kind === "preset") return backgroundPreset(preset)?.url ?? null;
    if (kind === "file") return fileUrl(path);
    if (kind === "url" || kind === "online") return url && url.trim() ? url.trim() : null;
    return null;
  }, [kind, preset, path, url]);
}

export function BackgroundLayer() {
  const rawSource = useBackgroundSource();
  const [failed, setFailed] = useState(false);
  const blur = useSettingsStore((s) => s.backgroundBlur);
  const dim = useSettingsStore((s) => s.backgroundDim);
  const performance = useSettingsStore((s) => s.performance);
  const accent = useSettingsStore((s) => s.accent);
  const accentRgb = useMemo(() => hexToRgb(accent), [accent]);

  const source = failed ? null : rawSource;
  const blurPx = source ? blur * 0.55 : 0;

  // сбрасываем ошибку, когда выбран другой источник
  useEffect(() => setFailed(false), [rawSource]);

  const base = source
    ? undefined
    : `radial-gradient(120% 90% at 15% 0%, rgb(${accentRgb} / 0.16), transparent 55%),
       radial-gradient(90% 80% at 90% 100%, rgb(120 90 255 / 0.12), transparent 60%),
       linear-gradient(160deg, #0f1014 0%, #0a0a0d 60%, #08080a 100%)`;

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div
        className="absolute inset-0"
        style={{
          background: base,
          backgroundSize: "cover",
          backgroundPosition: "center",
          filter: blurPx > 0 ? `blur(${blurPx}px)` : undefined,
          transform: blurPx > 0 ? `scale(${1 + Math.min(blurPx, 40) / 160})` : undefined,
          transition: "background 400ms ease, filter 400ms ease, transform 400ms ease",
        }}
      >
        {source && (
          <img
            key={source}
            src={source}
            alt=""
            aria-hidden
            draggable={false}
            className="h-full w-full object-cover"
            onError={() => setFailed(true)}
          />
        )}
      </div>
      <div
        className="absolute inset-0"
        style={{ background: `rgb(0 0 0 / ${dim / 100})` }}
      />
      <div className="vignette absolute inset-0" />
      {performance !== "lite" && (
        <>
          <div
            className="particle animate-float"
            style={{
              width: 520,
              height: 520,
              left: "-8%",
              top: "-12%",
              background: `rgb(${accentRgb} / 0.32)`,
            }}
          />
          <div
            className="particle animate-float-slow"
            style={{
              width: 460,
              height: 460,
              right: "-6%",
              bottom: "-14%",
              background: "rgb(120 90 255 / 0.26)",
            }}
          />
        </>
      )}
    </div>
  );
}