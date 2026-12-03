import { Check } from "lucide-react";
import { buttonClasses, fieldClasses } from "../../shared/styles/controls";
import { defaultTheme, normalizeThemeColors, sameTheme, themeErrors, themeFields, themePresets, type ParishTheme } from "../../shared/theme/palette";

export function ThemeEditor({ draft, change, pending, shared }: { draft: ParishTheme; change: (theme: ParishTheme) => void; pending: boolean; shared: boolean }) {
  const colors = normalizeThemeColors(draft);
  const contrastErrors = colors ? themeErrors(colors) : {};
  const issues = themeFields.map(({ key }) => !/^#[0-9a-f]{6}$/i.test(draft[key]) ? "Use um código hexadecimal como #17654D." : contrastErrors[key]);
  return <fieldset disabled={pending} className="m-0 grid min-w-0 gap-6 border-0 p-0 pt-4">
      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className="mb-3 p-0 font-display text-xl">Paletas prontas</legend>
        <div className="grid grid-cols-2 gap-2 sm:gap-3">
          {themePresets.map(({ name, theme }) => {
            const selected = sameTheme(theme, draft);
            return <button key={name} type="button" aria-pressed={selected} onClick={() => change(theme)}
              className={"grid min-w-0 gap-2 rounded-xl border p-3 text-left text-sm font-semibold hover:bg-selection/40 " + (selected ? "border-primary bg-selection/50 text-primary" : "border-line")}>
              <span aria-hidden="true" className="flex items-center gap-1.5">
                {themeFields.map(({ key }) => <span key={key} className="size-5 rounded-full border border-black/15" style={{ backgroundColor: theme[key] }} />)}
                {selected ? <Check className="ml-auto shrink-0" size={16} /> : null}
              </span>
              <span>{name}</span>
            </button>;
          })}
        </div>
      </fieldset>
      <details className="min-w-0 border-t border-line">
        <summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold text-primary">Personalização avançada</summary>
        <div className="divide-y divide-line">
          {themeFields.map(({ key, label, description }, index) => {
            const issue = issues[index];
            return <div key={key} className="py-2.5">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                <div><label htmlFor={"theme-" + key} className="text-sm font-semibold">{label}</label><p className="m-0 text-sm text-muted">{description}</p></div>
                <div className="flex items-center gap-2">
                  <input type="color" aria-label={"Seletor de " + label.toLowerCase()} value={/^#[0-9a-f]{6}$/i.test(draft[key]) ? draft[key] : defaultTheme[key]}
                    onChange={event => change({ ...draft, [key]: event.target.value.toUpperCase() })} className="size-11 cursor-pointer rounded-lg border border-control-border bg-surface p-1.5" />
                  <input id={"theme-" + key} maxLength={7} spellCheck={false} value={draft[key]} onChange={event => change({ ...draft, [key]: event.target.value.toUpperCase() })}
                    aria-invalid={Boolean(issue)} aria-describedby={issue ? "theme-error-" + key : undefined} className={fieldClasses.md + " max-w-27 font-mono"} />
                </div>
              </div>
              {issue ? <p id={"theme-error-" + key} className="m-0 mt-1 text-sm text-danger">{issue}</p> : null}
            </div>;
          })}
        </div>
      </details>
      <div className="grid gap-3 border-t border-line pt-4">
        <p className="m-0 text-sm text-muted">{shared ? "Ao publicar, visitantes e administradores verão a nova paleta." : "O tema salvo será aplicado ao painel e ao site público neste navegador."}</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={sameTheme(draft, defaultTheme)} className={buttonClasses.ghost.md} onClick={() => change(defaultTheme)}>Restaurar padrão</button>
        </div>
      </div>
    </fieldset>;
}
