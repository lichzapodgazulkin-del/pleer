import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";

interface SliderProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  onCommit?: (value: number) => void;
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
}

export function Slider({
  value,
  min,
  max,
  step = 0.01,
  onChange,
  onCommit,
  disabled,
  className = "w-full",
  ariaLabel,
}: SliderProps) {
  const [pending, setPending] = useState<number | null>(null);
  const pendingRef = useRef<number | null>(null);
  const onCommitRef = useRef(onCommit);
  onCommitRef.current = onCommit;

  // пока тянут мышью, значение из стора не должно перебивать перетаскивание
  const shown = pending ?? (Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min);
  const ratio = max > min ? Math.min(1, Math.max(0, (shown - min) / (max - min))) : 0;

  const commit = () => {
    const next = pendingRef.current;
    if (next === null) return;
    pendingRef.current = null;
    setPending(null);
    onCommitRef.current?.(next);
  };

  const cancel = () => {
    pendingRef.current = null;
    setPending(null);
  };

  // отпустить мышь может и вне ползунка — фиксируем значение глобально
  const dragging = pending !== null;
  useEffect(() => {
    if (!dragging) return;
    const release = () => commit();
    const abort = () => cancel();
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", abort);
    return () => {
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", abort);
    };
  }, [dragging]);

  return (
    <input
      type="range"
      aria-label={ariaLabel}
      min={min}
      max={max}
      step={step}
      value={shown}
      disabled={disabled}
      onChange={(event) => {
        const next = Number(event.target.value);
        pendingRef.current = next;
        setPending(next);
        onChange(next);
      }}
      onKeyUp={commit}
      className={className}
      style={{ "--slider-fill": `${ratio * 100}%` } as CSSProperties}
    />
  );
}

interface PopoverProps {
  trigger: (props: { open: boolean; toggle: () => void }) => React.ReactNode;
  children: (props: { close: () => void }) => React.ReactNode;
  align?: "left" | "right" | "center";
  width?: string;
}

export function Popover({ trigger, children, align = "right", width = "w-80" }: PopoverProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const alignClass =
    align === "left" ? "left-0" : align === "center" ? "left-1/2 -translate-x-1/2" : "right-0";

  return (
    <div className="relative" ref={containerRef}>
      {trigger({ open, toggle: () => setOpen((prev) => !prev) })}
      {open && (
        <div
          className={`glass absolute bottom-[calc(100%+12px)] z-50 ${width} ${alignClass} animate-popin rounded-2xl p-3`}
        >
          {children({ close: () => setOpen(false) })}
        </div>
      )}
    </div>
  );
}