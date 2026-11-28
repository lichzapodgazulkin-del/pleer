import { useEffect } from "react";
import { AlignLeft } from "lucide-react";
import { useT } from "../../lib/i18n";
import { useLyrics } from "./Transport";
import { usePlayerStore } from "../../store/playerStore";

export function LyricsPanel() {
  const t = useT();
  const { lyrics, loading } = useLyrics();
  const current = usePlayerStore((s) => s.current);
  const currentTime = usePlayerStore((s) => s.currentTime);

  useEffect(() => {
    const element = document.getElementById("lyrics-scroll");
    if (!element) return;
    const activeLine = Math.floor(currentTime / 4);
    const lines = element.querySelectorAll<HTMLElement>("[data-line]");
    const target = lines[activeLine];
    if (target) element.scrollTo({ top: target.offsetTop - element.clientHeight / 2, behavior: "smooth" });
  }, [currentTime]);

  return (
    <div className="w-[380px]">
      <div className="mb-2 flex items-center gap-2">
        <AlignLeft className="h-4 w-4 text-accent" />
        <span className="text-sm font-semibold">{t("player.lyrics")}</span>
      </div>
      {loading && <p className="py-6 text-center text-xs text-sc-muted">{t("common.loading")}</p>}
      {!loading && !lyrics && (
        <div className="px-1 py-4 text-center">
          <p className="text-xs text-sc-muted">{t("player.noLyrics")}</p>
          <p className="mt-1 text-[11px] text-sc-muted/70">{t("player.lyricsHint")}</p>
        </div>
      )}
      {lyrics && (
        <div id="lyrics-scroll" className="max-h-[300px] overflow-y-auto pr-1">
          <p className="mb-2 truncate text-xs font-semibold text-accent">{current?.title}</p>
          {lyrics.split(/\r?\n/).map((line, index) => (
            <p
              key={index}
              data-line
              className={`py-0.5 text-[13px] leading-relaxed transition ${
                Math.floor(currentTime / 4) === index
                  ? "font-semibold text-white"
                  : "text-white/55"
              }`}
            >
              {line || " "}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}