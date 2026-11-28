import { useState } from "react";
import { HardDrive, MonitorSpeaker, Palette, User, Wrench } from "lucide-react";
import { useT } from "../../lib/i18n";
import { GeneralSection } from "./sections/General";
import { AppearanceSection } from "./sections/Appearance";
import { SoundSection } from "./sections/Sound";
import { StorageSection } from "./sections/Storage";
import { AccountSection } from "./sections/Account";

const SECTIONS = [
  { id: "general", label: "settings.nav.general", hint: "settings.nav.general.hint", icon: Wrench },
  { id: "appearance", label: "settings.nav.appearance", hint: "settings.nav.appearance.hint", icon: Palette },
  { id: "sound", label: "settings.nav.sound", hint: "settings.nav.sound.hint", icon: MonitorSpeaker },
  { id: "storage", label: "settings.nav.storage", hint: "settings.nav.storage.hint", icon: HardDrive },
  { id: "account", label: "settings.nav.account", hint: "settings.nav.account.hint", icon: User },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

export function Settings() {
  const t = useT();
  const [active, setActive] = useState<SectionId>("appearance");

  return (
    <div className="flex h-full min-h-0 animate-fadein">
      <nav className="hidden w-[262px] shrink-0 flex-col gap-1 border-r border-white/8 p-5 md:flex">
        <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.22em] text-accent">
          {t("app.name")}
        </p>
        <h1 className="px-3 pb-4 pt-1 text-2xl font-bold tracking-tight">{t("settings.title")}</h1>
        {SECTIONS.map((section) => {
          const Icon = section.icon;
          const isActive = active === section.id;
          return (
            <button
              key={section.id}
              type="button"
              onClick={() => setActive(section.id)}
              className={`press group flex items-start gap-3 rounded-xl px-3 py-3 text-left transition ${
                isActive ? "bg-white/10 text-white" : "text-white/60 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${isActive ? "text-accent" : ""}`} />
              <span className="min-w-0">
                <span className="block text-sm font-medium">{t(section.label)}</span>
                <span className="mt-0.5 block truncate text-[11px] text-white/40">
                  {t(section.hint)}
                </span>
              </span>
            </button>
          );
        })}
      </nav>

      <div className="min-w-0 flex-1 overflow-y-auto p-6 md:p-8">
        <div className="mb-5 flex gap-2 md:hidden">
          {SECTIONS.map((section) => (
            <button
              key={section.id}
              type="button"
              onClick={() => setActive(section.id)}
              className={`press rounded-full px-3 py-1.5 text-xs ${
                active === section.id ? "bg-accent text-white" : "bg-white/8 text-white/60"
              }`}
            >
              {t(section.label)}
            </button>
          ))}
        </div>
        {active === "general" && <GeneralSection />}
        {active === "appearance" && <AppearanceSection />}
        {active === "sound" && <SoundSection />}
        {active === "storage" && <StorageSection />}
        {active === "account" && <AccountSection />}
      </div>
    </div>
  );
}