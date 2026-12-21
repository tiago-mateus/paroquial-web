import { Check, X } from "lucide-react";
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import { normalizeHexDraft, type ParishTheme } from "../../shared/theme/palette";
import { buttonClasses, fieldClasses } from "../../shared/styles/controls";

type HSV = { h: number; s: number; v: number };

const ROLE_SWATCHES: Record<keyof ParishTheme, readonly string[]> = {
  primary: ["#17654D", "#1E4D40", "#264D78", "#2B3A67", "#713749", "#79472D", "#5C3D2E", "#334155"],
  accent: ["#F1CA67", "#E6B84C", "#CADBEC", "#EBC8AD", "#EEC994", "#D8E2DC", "#E9D8A6", "#B7C9E2"],
  canvas: ["#F7F7EF", "#FAF8F4", "#F2F5F9", "#FAF3F3", "#FBF4E9", "#F4F6F4", "#F5F5F5", "#FFFFFF"],
};

function hexToRgb(hex: string): [number, number, number] {
  const clean = /^#[0-9a-f]{6}$/i.test(hex) ? hex.slice(1) : "17654D";
  return [
    Number.parseInt(clean.slice(0, 2), 16),
    Number.parseInt(clean.slice(2, 4), 16),
    Number.parseInt(clean.slice(4, 6), 16),
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    "#" +
    [r, g, b]
      .map(value => Math.min(255, Math.max(0, Math.round(value))).toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()
  );
}

function hexToHsv(hex: string): HSV {
  const [rRaw, gRaw, bRaw] = hexToRgb(hex);
  const r = rRaw / 255;
  const g = gRaw / 255;
  const b = bRaw / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;

  let h = 0;
  if (delta !== 0) {
    if (max === r) h = ((g - b) / delta) % 6;
    else if (max === g) h = (b - r) / delta + 2;
    else h = (r - g) / delta + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : delta / max;
  return { h, s, v: max };
}

function hsvToHex({ h, s, v }: HSV): string {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

export function ColorPickerButton({
  fieldKey,
  label,
  value,
  fallback,
  disabled,
  onChange,
}: {
  fieldKey: keyof ParishTheme;
  label: string;
  value: string;
  fallback: string;
  disabled?: boolean;
  onChange: (hex: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const safeHex = /^#[0-9a-f]{6}$/i.test(value) ? value.toUpperCase() : fallback.toUpperCase();
  const [hsv, setHsv] = useState<HSV>(() => hexToHsv(safeHex));
  const triggerRef = useRef<HTMLButtonElement>(null);
  const satRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const openPicker = () => {
    setHsv(hexToHsv(safeHex));
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const updateFromPointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    const rect = satRef.current?.getBoundingClientRect();
    if (!rect) return;
    const s = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const v = 1 - Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
    const next = { ...hsv, s, v };
    setHsv(next);
    onChange(hsvToHex(next));
  };

  const handleHueChange = (nextHue: number) => {
    const next = { ...hsv, h: nextHue };
    setHsv(next);
    onChange(hsvToHex(next));
  };

  const handleSwatch = (hex: string) => {
    const upper = hex.toUpperCase();
    setHsv(hexToHsv(upper));
    onChange(upper);
  };

  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-label={`Selecionar ${label.toLowerCase()}`}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={openPicker}
        className="group relative grid size-10 shrink-0 cursor-pointer place-items-center rounded-lg border border-control-border bg-surface p-1 transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span
          className="block size-full rounded-[5px] ring-1 ring-inset ring-black/10"
          style={{ backgroundColor: safeHex }}
        />
      </button>

      {open
        ? createPortal(
            <div
              className="fixed inset-0 z-[120] flex items-end justify-center bg-black/35 p-3 backdrop-blur-[1px] sm:items-center"
              onMouseDown={event => {
                if (event.target === event.currentTarget) close();
              }}
            >
              <div
                role="dialog"
                aria-modal="true"
                aria-label={`Seletor de ${label.toLowerCase()}`}
                className="grid w-full max-w-xs gap-3.5 rounded-2xl border border-line bg-surface p-4 text-ink shadow-2xl"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className="size-6 shrink-0 rounded-md ring-1 ring-inset ring-black/15"
                      style={{ backgroundColor: safeHex }}
                    />
                    <span className="text-sm font-semibold text-ink">{label}</span>
                  </div>
                  <button
                    type="button"
                    onClick={close}
                    aria-label="Fechar seletor de cor"
                    className="grid size-8 place-items-center rounded-lg text-muted transition-colors hover:bg-selection/50 hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                </div>

                <div
                  ref={satRef}
                  role="presentation"
                  onPointerDown={event => {
                    draggingRef.current = true;
                    event.currentTarget.setPointerCapture(event.pointerId);
                    updateFromPointer(event);
                  }}
                  onPointerMove={event => {
                    if (draggingRef.current) updateFromPointer(event);
                  }}
                  onPointerUp={() => {
                    draggingRef.current = false;
                  }}
                  onPointerCancel={() => {
                    draggingRef.current = false;
                  }}
                  className="relative h-44 w-full touch-none select-none overflow-hidden rounded-xl ring-1 ring-inset ring-black/10"
                  style={{
                    backgroundColor: `hsl(${hsv.h}, 100%, 50%)`,
                    backgroundImage:
                      "linear-gradient(to top, #000, rgba(0,0,0,0)), linear-gradient(to right, #fff, rgba(255,255,255,0))",
                  }}
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_1px_4px_rgba(0,0,0,0.45)]"
                    style={{
                      left: `${hsv.s * 100}%`,
                      top: `${(1 - hsv.v) * 100}%`,
                      backgroundColor: safeHex,
                    }}
                  />
                </div>

                <div className="grid gap-1.5">
                  <label className="sr-only" htmlFor={`hue-${fieldKey}`}>
                    Matiz de {label.toLowerCase()}
                  </label>
                  <input
                    id={`hue-${fieldKey}`}
                    type="range"
                    min={0}
                    max={360}
                    value={Math.round(hsv.h)}
                    onChange={event => handleHueChange(Number(event.target.value))}
                    className="h-3.5 w-full cursor-pointer appearance-none rounded-full ring-1 ring-inset ring-black/10"
                    style={{
                      background:
                        "linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)",
                    }}
                  />
                </div>

                <div className="grid gap-1.5">
                  <span className="text-[11px] font-semibold text-muted">Sugestões rápidas</span>
                  <div className="grid grid-cols-8 gap-1.5">
                    {ROLE_SWATCHES[fieldKey].map(swatch => {
                      const selected = safeHex === swatch.toUpperCase();
                      return (
                        <button
                          key={swatch}
                          type="button"
                          aria-label={`Usar cor ${swatch}`}
                          aria-pressed={selected}
                          onClick={() => handleSwatch(swatch)}
                          className={`relative grid aspect-square w-full place-items-center rounded-md ring-1 ring-inset transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-focus ${
                            selected ? "ring-2 ring-primary" : "ring-black/15"
                          }`}
                          style={{ backgroundColor: swatch }}
                        >
                          {selected ? (
                            <Check
                              size={12}
                              strokeWidth={3}
                              aria-hidden="true"
                              className={fieldKey === "canvas" ? "text-ink" : "text-white drop-shadow"}
                            />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-0.5">
                  <input
                    aria-label={`Código hexadecimal de ${label.toLowerCase()}`}
                    maxLength={7}
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    value={value}
                    onChange={event => {
                      const normalized = normalizeHexDraft(event.target.value);
                      onChange(normalized);
                      if (/^#[0-9a-f]{6}$/i.test(normalized)) {
                        setHsv(hexToHsv(normalized));
                      }
                    }}
                    className={`${fieldClasses.md} min-w-0 flex-1 font-mono text-sm uppercase`}
                  />
                  <button
                    type="button"
                    onClick={close}
                    className={`${buttonClasses.primary.md} min-h-10 px-4 text-sm`}
                  >
                    Concluir
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
