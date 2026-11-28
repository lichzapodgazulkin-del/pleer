import { useCallback, useEffect, useState } from "react";
import { Check, MonitorSpeaker } from "lucide-react";
import { useSettingsStore } from "../../store/settingsStore";
import { useT } from "../../lib/i18n";

interface Device {
  deviceId: string;
  label: string;
}

export function useAudioOutputs() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [supported, setSupported] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      setSupported(true);
      setDevices(
        list
          .filter((device) => device.kind === "audiooutput")
          .map((device, index) => ({
            deviceId: device.deviceId,
            label: device.label || `Device ${index + 1}`,
          })),
      );
    } catch {
      setSupported(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const handler = () => void refresh();
    navigator.mediaDevices.addEventListener?.("devicechange", handler);
    return () => navigator.mediaDevices.removeEventListener?.("devicechange", handler);
  }, [refresh]);

  return { devices, supported, refresh };
}

export function OutputPanel() {
  const t = useT();
  const outputDeviceId = useSettingsStore((s) => s.outputDeviceId);
  const setOutputDevice = useSettingsStore((s) => s.setOutputDevice);
  const { devices, supported } = useAudioOutputs();

  const activeLabel =
    devices.find((device) => device.deviceId === outputDeviceId)?.label ??
    t("player.outputDefault");

  return (
    <div className="w-[300px]">
      <div className="mb-2 flex items-center gap-2">
        <MonitorSpeaker className="h-4 w-4 text-accent" />
        <span className="text-sm font-semibold">{t("sound.output")}</span>
      </div>
      <div className="max-h-[260px] space-y-1 overflow-y-auto pr-1">
        <button
          type="button"
          onClick={() => setOutputDevice("")}
          className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition hover:bg-white/8 ${
            outputDeviceId === "" ? "bg-white/8 text-accent" : "text-white/75"
          }`}
        >
          {t("player.outputDefault")}
          {outputDeviceId === "" && <Check className="h-3.5 w-3.5" />}
        </button>
        {devices
          .filter((device) => device.deviceId !== "default")
          .map((device) => (
            <button
              key={device.deviceId}
              type="button"
              onClick={() => setOutputDevice(device.deviceId)}
              className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-xs transition hover:bg-white/8 ${
                outputDeviceId === device.deviceId ? "bg-white/8 text-accent" : "text-white/75"
              }`}
            >
              <span className="truncate">{device.label}</span>
              {outputDeviceId === device.deviceId && <Check className="h-3.5 w-3.5 shrink-0" />}
            </button>
          ))}
      </div>
      <p className="mt-3 text-[11px] leading-relaxed text-sc-muted">
        {supported ? t("sound.output.hint") : t("player.outputFallback")}
      </p>
      <p className="mt-1 truncate text-[11px] text-white/40">
        {t("player.output")}: {activeLabel}
      </p>
    </div>
  );
}