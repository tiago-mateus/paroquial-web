import { Check } from "lucide-react";
import type { LinksTemplateId } from "../../shared/api/linksPage";
import { linksTemplateList } from "../links/templates/registry";

type Props = {
  value: LinksTemplateId;
  /** Modelo hoje publicado; ganha a marca "Em uso" quando difere do selecionado. */
  published: LinksTemplateId;
  onChange: (template: LinksTemplateId) => void;
  disabled?: boolean;
};

/** Escolha do modelo, com miniatura, nome e descrição. Selecionar só altera o rascunho. */
export function TemplatePicker({ value, published, onChange, disabled = false }: Props) {
  return <fieldset disabled={disabled} className="m-0 min-w-0 border-0 p-0">
    <legend className="sr-only">Modelo da página de links</legend>
    <div className="grid grid-cols-2 gap-3 @xl/admin:grid-cols-3">
      {linksTemplateList.map((template) => {
        const selected = template.id === value;
        return <label key={template.id} className="block min-w-0 cursor-pointer">
          <input type="radio" name="links-template" value={template.id} checked={selected} onChange={() => onChange(template.id)} className="peer sr-only" />
          <span className="block h-full rounded-xl border border-line bg-surface p-2 transition-colors hover:bg-selection/40 peer-checked:border-primary peer-checked:bg-selection/40 peer-checked:ring-2 peer-checked:ring-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus motion-reduce:transition-none">
            <template.Thumbnail />
            <span className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
              <strong className="text-sm">{template.name}</strong>
              {selected ? <span className="inline-flex items-center gap-1 text-xs font-bold text-primary"><Check size={14} aria-hidden="true" />Selecionado</span>
                : template.id === published ? <span className="text-xs font-semibold text-muted">Em uso</span> : null}
            </span>
            <span className="mt-0.5 block text-xs leading-4 text-muted">{template.summary}</span>
          </span>
        </label>;
      })}
    </div>
  </fieldset>;
}
