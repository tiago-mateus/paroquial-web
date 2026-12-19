import { Check } from "lucide-react";
import { buttonClasses, fieldClasses } from "../../shared/styles/controls";
import { defaultTheme, normalizeThemeColors, sameTheme, themeErrors, themeFields, themePresets, type ParishTheme } from "../../shared/theme/palette";

export function ThemeEditor({ draft, change, pending, shared }: { draft: ParishTheme; change: (theme: ParishTheme) => void; pending: boolean; shared: boolean }) {
  const colors = normalizeThemeColors(draft);
  const contrastErrors = colors ? themeErrors(colors) : {};
  const issues = themeFields.map(({ key }) => !/^#[0-9a-f]{6}$/i.test(draft[key]) ? "Use um código hexadecimal como #17654D." : contrastErrors[key]);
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

      <details className="min-w-0 rounded-xl border border-line/80 bg-canvas/40 px-3.5">
        <summary className="min-h-10 cursor-pointer py-2.5 text-xs font-semibold text-muted focus-visible:outline-2 focus-visible:outline-focus">
          Personalização avançada
        </summary>
        <div className="divide-y divide-line/70 pb-1">
          {themeFields.map(({ key, label, description }, index) => {
            const issue = issues[index];
            return (
              <div key={key} className="py-2.5">
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                  <div>
                    <label htmlFor={"theme-" + key} className="text-sm font-semibold text-ink">{label}</label>
                    <p className="m-0 text-xs text-muted">{description}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      aria-label={"Seletor de " + label.toLowerCase()}
                      value={/^#[0-9a-f]{6}$/i.test(draft[key]) ? draft[key] : defaultTheme[key]}
                      onChange={event => change({ ...draft, [key]: event.target.value.toUpperCase() })}
                      className="size-10 cursor-pointer rounded-lg border border-control-border bg-surface p-1"
                    />
                    <input
                      id={"theme-" + key}
                      maxLength={7}
                      spellCheck={false}
                      value={draft[key]}
                      onChange={event => change({ ...draft, [key]: event.target.value.toUpperCase() })}
                      aria-invalid={Boolean(issue)}
                      aria-describedby={issue ? "theme-error-" + key : undefined}
                      className={fieldClasses.md + " max-w-26 font-mono text-sm"}
                    />
                  </div>
                </div>
                {issue ? <p id={"theme-error-" + key} className="m-0 mt-1 text-xs font-semibold text-danger">{issue}</p> : null}
              </div>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 py-2.5">
          <p className="m-0 text-xs leading-5 text-muted">
            {shared ? "Visível para todos após salvar." : "Salvo neste navegador."}
          </p>
          <button type="button" disabled={sameTheme(draft, defaultTheme)} className={`${buttonClasses.ghost.md} min-h-9 px-2.5 text-xs`} onClick={() => change(defaultTheme)}>
            Restaurar padrão
          </button>
        </div>
      </details>
    </fieldset>
  );
}
