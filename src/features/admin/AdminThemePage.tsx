import { AlertTriangle, Check, ChevronDown, RotateCcw, SlidersHorizontal, Wand2 } from "lucide-react";
import { useEffect, type CSSProperties } from "react";
import { ColorPickerButton } from "./ColorPickerPopover";
import { buttonClasses, fieldClasses } from "../../shared/styles/controls";
import {
  adjustThemeColor,
  defaultTheme,
  normalizeHexDraft,
  normalizeThemeColors,
  sameTheme,
  themeContrastReport,
  themeErrors,
  themeFields,
  themePresets,
  themeTokens,
  type ParishTheme,
} from "../../shared/theme/palette";

function formatRatio(ratio: number) {
  return `${ratio.toFixed(1).replace(".", ",")}:1`;
}

export function ThemeEditor({
  draft,
  savedTheme,
  change,
  pending,
  shared,
}: {
  draft: ParishTheme;
  savedTheme?: ParishTheme;
  change: (theme: ParishTheme) => void;
  pending: boolean;
  shared: boolean;
}) {
  const colors = normalizeThemeColors(draft);
  const contrastErrors = colors ? themeErrors(colors) : {};
  const report = colors ? themeContrastReport(colors) : null;
  const issues = themeFields.map(({ key }) =>
    !/^#[0-9a-f]{6}$/i.test(draft[key]) ? "Use um código hexadecimal como #17654D." : contrastErrors[key],
  );
  const hasIssue = issues.some(Boolean);
  const activePreset = themePresets.find(({ theme }) => sameTheme(theme, draft));
  const canUndo = savedTheme ? !sameTheme(draft, savedTheme) : false;
  const previewTokens = colors ? (themeTokens(colors) as CSSProperties) : undefined;
  const scopeText = shared ? "Visível para todos após salvar." : "Salvo neste navegador.";

  useEffect(() => {
    if (!colors || typeof document === "undefined") return;
    const root = document.documentElement;
    const nextTokens = themeTokens(colors);
    for (const [token, value] of Object.entries(nextTokens)) {
      root.style.setProperty(token, value);
    }
    return () => {
      if (savedTheme) {
        const restoreTokens = themeTokens(savedTheme);
        for (const [token, value] of Object.entries(restoreTokens)) {
          root.style.setProperty(token, value);
        }
      } else {
        for (const token of Object.keys(nextTokens)) {
          root.style.removeProperty(token);
        }
      }
    };
  }, [colors, savedTheme]);

  return (
    <fieldset disabled={pending} className="m-0 grid min-w-0 gap-4 border-0 p-0">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {themePresets.map(({ name, theme }) => {
          const selected = sameTheme(theme, draft);
          return (
            <button
              key={name}
              type="button"
              aria-pressed={selected}
              onClick={() => change(theme)}
              className={`group relative overflow-hidden rounded-xl border text-left transition-colors focus-visible:outline-2 focus-visible:outline-focus motion-reduce:transition-none ${
                selected ? "border-primary bg-selection/40 ring-1 ring-primary/30" : "border-line bg-surface hover:border-primary/40"
              }`}
            >
              <span aria-hidden="true" className="grid h-12 grid-cols-[1.6fr_0.8fr_0.6fr]">
                <span style={{ backgroundColor: theme.primary }} />
                <span style={{ backgroundColor: theme.accent }} />
                <span style={{ backgroundColor: theme.canvas }} className="border-l border-black/10" />
              </span>
              <span className="flex items-center justify-between gap-1.5 px-2.5 py-2">
                <span className={`truncate text-xs font-semibold ${selected ? "text-primary" : "text-ink"}`}>{name}</span>
                {selected ? (
                  <span className="grid size-4 shrink-0 place-items-center rounded-full bg-primary text-white">
                    <Check size={10} strokeWidth={3} aria-hidden="true" />
                  </span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>

      <details className="group min-w-0 overflow-hidden rounded-xl border border-line bg-canvas/45">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-3.5 py-2.5 transition-colors hover:bg-selection/30 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-focus motion-reduce:transition-none [&::-webkit-details-marker]:hidden">
          <span className="flex min-w-0 items-center gap-2.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-line bg-surface text-primary">
              <SlidersHorizontal size={15} aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-ink">Personalização avançada</span>
              <span className="block truncate text-xs text-muted">
                {activePreset ? `Base: ${activePreset.name}` : "Cores personalizadas"}
              </span>
            </span>
          </span>
          <span className="flex shrink-0 items-center gap-2">
            {hasIssue ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-danger/10 px-2 py-0.5 text-[11px] font-semibold text-danger">
                <AlertTriangle size={12} aria-hidden="true" />
                Ajustar
              </span>
            ) : (
              <span
                aria-hidden="true"
                className="flex items-center -space-x-1"
              >
                {themeFields.map(({ key }) => (
                  <span
                    key={key}
                    className="size-4 rounded-full border border-surface ring-1 ring-black/10"
                    style={{ backgroundColor: /^#[0-9a-f]{6}$/i.test(draft[key]) ? draft[key] : defaultTheme[key] }}
                  />
                ))}
              </span>
            )}
            <ChevronDown
              size={16}
              aria-hidden="true"
              className="text-muted transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"
            />
          </span>
        </summary>

        <div className="grid gap-4 border-t border-line/80 bg-surface/60 p-3.5 sm:p-4">
          <div className="grid gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">Prévia dos componentes</span>
            {previewTokens ? (
              <div
                style={previewTokens}
                aria-label="Prévia das cores aplicadas em botão, destaque e seleção"
                className="grid gap-2.5 rounded-xl border border-line bg-canvas p-3 text-ink"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex min-h-8 items-center rounded-lg bg-primary px-3 text-xs font-semibold text-white">
                    Botão principal
                  </span>
                  <span className="inline-flex min-h-8 items-center rounded-full bg-accent px-2.5 text-xs font-semibold text-accent-ink">
                    Destaque
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-selection px-2.5 py-2 text-xs">
                  <span className="font-semibold text-primary">Item selecionado</span>
                  <span className="text-muted">Texto secundário</span>
                </div>
              </div>
            ) : (
              <p role="status" className="m-0 rounded-xl border border-line bg-canvas px-3 py-2.5 text-xs text-muted">
                Informe códigos hexadecimais válidos para atualizar a prévia.
              </p>
            )}
          </div>

          <div className="divide-y divide-line/70 rounded-xl border border-line/80 bg-surface px-3">
            {themeFields.map(({ key, label, description }, index) => {
              const issue = issues[index];
              const metric = report?.[key];
              const canAutoAdjust = Boolean(colors && metric && !metric.ok && (key === "primary" || key === "canvas"));

              return (
                <div key={key} className="grid gap-2 py-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <label htmlFor={"theme-" + key} className="text-sm font-semibold text-ink">{label}</label>
                        {metric ? (
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                              metric.ok ? "bg-success/10 text-success" : "bg-danger/10 text-danger"
                            }`}
                          >
                            {metric.ok ? <Check size={11} strokeWidth={2.5} aria-hidden="true" /> : <AlertTriangle size={11} aria-hidden="true" />}
                            {formatRatio(metric.ratio)} {metric.ok ? "OK" : "Baixo"}
                          </span>
                        ) : null}
                      </div>
                      <p className="m-0 text-xs text-muted">
                        {description}
                        {metric ? ` · ${metric.label}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <ColorPickerButton
                        fieldKey={key}
                        label={label}
                        value={draft[key]}
                        fallback={defaultTheme[key]}
                        disabled={pending}
                        onChange={hex => change({ ...draft, [key]: hex })}
                      />
                      <input
                        id={"theme-" + key}
                        maxLength={7}
                        autoComplete="off"
                        autoCapitalize="characters"
                        spellCheck={false}
                        value={draft[key]}
                        onChange={event => change({ ...draft, [key]: normalizeHexDraft(event.target.value) })}
                        aria-invalid={Boolean(issue)}
                        aria-describedby={issue ? "theme-error-" + key : undefined}
                        placeholder={defaultTheme[key]}
                        className={fieldClasses.md + " w-full font-mono text-sm uppercase sm:w-28"}
                      />
                    </div>
                  </div>
                  {issue ? (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p id={"theme-error-" + key} role="alert" className="m-0 text-xs font-semibold text-danger">
                        {issue}
                        {metric && !metric.ok ? ` (atual ${formatRatio(metric.ratio)}, mínimo ${formatRatio(metric.min)})` : ""}
                      </p>
                      {canAutoAdjust && colors ? (
                        <button
                          type="button"
                          onClick={() => change(adjustThemeColor(colors, key))}
                          className={`${buttonClasses.secondary.sm} inline-flex min-h-8 items-center gap-1.5 px-2.5 text-xs`}
                        >
                          <Wand2 size={12} aria-hidden="true" />
                          Ajustar contraste
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line/70 pt-3">
            {savedTheme ? (
              <button
                type="button"
                disabled={!canUndo}
                className={`${buttonClasses.ghost.md} inline-flex min-h-9 items-center gap-1.5 px-2.5 text-xs`}
                onClick={() => change(savedTheme)}
              >
                <RotateCcw size={12} aria-hidden="true" />
                Desfazer ajustes
              </button>
            ) : null}
            <button
              type="button"
              disabled={sameTheme(draft, defaultTheme)}
              className={`${buttonClasses.ghost.md} min-h-9 px-2.5 text-xs`}
              onClick={() => change(defaultTheme)}
            >
              Restaurar padrão
            </button>
          </div>
        </div>
      </details>

      <p className="m-0 -mt-1.5 text-xs text-muted">{scopeText}</p>
    </fieldset>
  );
}
