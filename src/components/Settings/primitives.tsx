import type { ReactNode } from "react";

export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`press relative h-6 w-11 shrink-0 rounded-full border transition ${
        checked
          ? "border-transparent bg-accent"
          : "border-white/10 bg-white/8 hover:bg-white/12"
      }`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
          checked ? "left-[22px]" : "left-0.5 bg-white/80"
        }`}
      />
    </button>
  );
}

export function SettingRow({
  title,
  hint,
  children,
  vertical,
}: {
  title: ReactNode;
  hint?: ReactNode;
  children?: ReactNode;
  vertical?: boolean;
}) {
  if (vertical) {
    return (
      <div className="flex flex-col gap-3 border-b border-white/5 py-5 last:border-b-0">
        <div>
          <div className="text-sm font-semibold text-white">{title}</div>
          {hint && <div className="mt-1 text-xs leading-relaxed text-sc-muted">{hint}</div>}
        </div>
        {children}
      </div>
    );
  }
  return (
    <div className="flex items-center justify-between gap-6 border-b border-white/5 py-4 last:border-b-0">
      <div className="min-w-0">
        <div className="text-sm font-medium text-white">{title}</div>
        {hint && <div className="mt-1 text-xs leading-relaxed text-sc-muted">{hint}</div>}
      </div>
      <div className="flex shrink-0 items-center gap-3">{children}</div>
    </div>
  );
}

export function SettingsCard({
  title,
  hint,
  icon,
  children,
}: {
  title: string;
  hint?: string;
  icon?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="surface rounded-2xl p-5">
      <header className="mb-2 flex items-center gap-3">
        {icon && (
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent/15 text-accent">
            {icon}
          </span>
        )}
        <div>
          <h3 className="text-base font-semibold">{title}</h3>
          {hint && <p className="text-xs text-sc-muted">{hint}</p>}
        </div>
      </header>
      <div className="mt-2">{children}</div>
    </section>
  );
}

export function Select({
  value,
  onChange,
  options,
  className = "",
}: {
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
  className?: string;
}) {
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className={`press rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white outline-none hover:border-white/20 focus:border-accent ${className}`}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value} className="bg-[#16161a]">
          {option.label}
        </option>
      ))}
    </select>
  );
}