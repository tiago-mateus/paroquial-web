import { Check } from "lucide-react";
import { useId } from "react";
import { AdminSwitch } from "./AdminSwitch";
import type { PublicLink, UpsertLinkRequest } from "../../shared/api/links";
import { imageUrlError, LINKS_PAGE_LIMITS } from "../../shared/api/linksPage";
import { PublicLinkPreview } from "../links/PublicLinkCard";
import {
  LINK_TEMPLATES, LINK_TEMPLATE_LABELS, resolveLinkColor, resolveLinkIcon,
  resolveLinkTemplate, resolveLinkVariant,
} from "../links/linkPresentation";
import { channelDestination, channelTypes, type ChannelType } from "./channelTypes";
import { buttonClasses } from "../../shared/styles/controls";
import { fieldClassName, labelClassName } from "./AdminFormStyles";

const icons = { site: "Site", whatsapp: "WhatsApp", facebook: "Facebook", instagram: "Instagram", youtube: "YouTube", email: "E-mail", phone: "Telefone", map: "Mapa", link: "Link" };
const colors = { slate: "Neutra", blue: "Azul", green: "Verde", pink: "Rosa", red: "Vermelha", orange: "Laranja", amber: "Âmbar", indigo: "Índigo" };

export function AdminChannelFields({
  form,
  type,
  step,
  onChange,
  validationError,
}: {
  form: UpsertLinkRequest;
  type: ChannelType | null;
  step: "data" | "style";
  onChange: (form: UpsertLinkRequest) => void;
  validationError?: string;
}) {
  const id = useId();
  const preview: PublicLink = {
    ...form,
    id: "preview",
    title: form.title.trim() || "Nome do link",
    url: channelDestination(type, form.url) || "exemplo.com",
  };
  const color = resolveLinkColor(preview);
  const Icon = resolveLinkIcon(preview);
  const variant = resolveLinkVariant(form.variant);
  const visible = form.isActive !== false;

  function change<Key extends keyof UpsertLinkRequest>(key: Key, value: UpsertLinkRequest[Key]) {
    onChange({ ...form, [key]: value });
  }

  const suggested = channelTypes[type ?? (Object.keys(channelTypes) as ChannelType[]).find(key => channelTypes[key].icon === form.iconKey) ?? "link"];
  const config = type ? channelTypes[type] : null;

  return (
    <div className="grid min-w-0 gap-5">
      <ol aria-label="Etapas do link" className="m-0 flex list-none items-center gap-2 p-0 sm:gap-4">
        {([
          { id: "data", label: "Dados" },
          { id: "style", label: "Estilo e prévia" },
        ] as const).map(({ id: itemId, label }, index) => {
          const complete = itemId === "data" && step === "style";
          return (
            <li
              key={itemId}
              aria-current={step === itemId ? "step" : undefined}
              className={`flex min-w-0 items-center gap-2 text-sm font-semibold sm:gap-2.5 ${complete || step === itemId ? "text-primary" : "text-muted"} ${index === 0 ? "flex-1 after:h-px after:flex-1 after:content-['']" : ""} ${complete ? "after:bg-primary/50" : "after:bg-line"}`}
            >
              <span
                aria-hidden="true"
                className={`grid size-7 shrink-0 place-items-center rounded-full text-xs tabular-nums ${step === itemId ? "bg-primary text-white" : "bg-selection text-primary"}`}
              >
                {complete ? <Check size={15} /> : index + 1}
              </span>
              <span className="truncate">{label}</span>
              {complete ? <span className="sr-only">Concluída</span> : null}
            </li>
          );
        })}
      </ol>

      <aside aria-labelledby={id + "-preview"} className="sticky -top-5 z-10 -mx-4 border-b border-line/80 bg-surface/95 px-4 py-3 backdrop-blur-sm md:static md:mx-0 md:rounded-2xl md:border md:bg-canvas md:p-3.5">
        <h3 id={id + "-preview"} className="mb-2 mt-0 text-xs font-semibold uppercase tracking-wide text-muted">Prévia</h3>
        <PublicLinkPreview link={preview} />
      </aside>

      {step === "style" ? (
        <div className="grid min-w-0 gap-5">

          <fieldset className="m-0 min-w-0 border-0 p-0">
            <legend className="mb-2 text-sm font-semibold text-ink">Ícone</legend>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {Object.entries(icons).map(([key, label]) => {
                const OptionIcon = resolveLinkIcon({ ...preview, iconKey: key });
                const selected = form.iconKey === key;
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => change("iconKey", key)}
                    className={`grid min-h-14 place-items-center gap-1 rounded-xl border px-1 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-focus motion-reduce:transition-none ${
                      selected ? "border-primary bg-selection text-primary" : "border-line bg-surface text-ink hover:bg-selection/45"
                    }`}
                  >
                    <OptionIcon size={18} aria-hidden="true" />
                    {label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="m-0 min-w-0 border-0 p-0">
            <legend className="mb-2 text-sm font-semibold text-ink">Cor</legend>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(colors).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  aria-label={label}
                  title={label}
                  aria-pressed={form.colorKey === key}
                  onClick={() => change("colorKey", key)}
                  className="grid size-10 place-items-center rounded-xl transition-colors hover:bg-selection/45 aria-pressed:bg-selection aria-pressed:ring-2 aria-pressed:ring-primary"
                >
                  <span aria-hidden="true" className="size-6 rounded-full" style={{ backgroundColor: resolveLinkColor({ ...preview, colorKey: key }) }} />
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="m-0 min-w-0 border-0 p-0">
            <legend className="mb-2 p-0 text-sm font-semibold text-ink">Modelo do botão</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {LINK_TEMPLATES.map(key => {
                const template = resolveLinkTemplate({ ...preview, variant: key });
                const selected = variant === key;
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => change("variant", key)}
                    className={`grid min-w-0 gap-2 rounded-xl border p-2 text-center text-xs font-semibold transition-colors hover:bg-selection/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none ${
                      selected ? "border-primary bg-selection text-primary" : "border-line bg-surface text-ink"
                    }`}
                  >
                    <span aria-hidden="true" style={template.containerStyle(color)} className={`flex h-9 items-center gap-1.5 px-2 ${template.container}`}>
                      <span className={`grid size-5 shrink-0 place-items-center ${template.iconShape}`} style={{ backgroundColor: template.iconBg(color), color: template.iconColor(color) }}>
                        <Icon size={12} />
                      </span>
                      <span className={`h-1.5 w-7 rounded-full bg-current opacity-60 ${template.title}`} />
                    </span>
                    {LINK_TEMPLATE_LABELS[key]}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <button
            type="button"
            className={`${buttonClasses.ghost.md} justify-self-start min-h-9 px-2 text-xs`}
            onClick={() => onChange({ ...form, iconKey: suggested.icon, colorKey: suggested.color, color: null, variant: "default" })}
          >
            Restaurar aparência sugerida
          </button>
        </div>
      ) : (
        <div className="grid min-w-0 gap-4">
          <label className={labelClassName}>
            Nome do link
            <input required maxLength={200} value={form.title} onChange={event => change("title", event.target.value)} className={fieldClassName} placeholder="Ex.: WhatsApp da secretaria" />
          </label>
          <label className={labelClassName}>
            {config?.field ?? "Destino"}
            <input required maxLength={2048} value={form.url} inputMode={config?.mode} onChange={event => change("url", event.target.value)} aria-invalid={Boolean(validationError)} aria-describedby={validationError ? id + "-error" : undefined} className={fieldClassName} />
          </label>
          {validationError ? <p id={id + "-error"} role="alert" className="m-0 text-sm font-semibold text-danger">{validationError}</p> : null}
          <label className={labelClassName}>
            Descrição <span className="font-normal text-muted">(opcional)</span>
            <input maxLength={LINKS_PAGE_LIMITS.linkDescription} value={form.description ?? ""} onChange={event => change("description", event.target.value)} aria-describedby={id + "-description-help"} className={fieldClassName} placeholder="Texto curto exibido abaixo do título" />
            <span id={id + "-description-help"} className="mt-1 block text-xs font-normal text-muted">Exibida nos modelos que mostram descrições.</span>
          </label>
          <div className="divide-y divide-line/70 border-t border-line/70 pt-1">
            <AdminSwitch label="Mostrar no site" checked={visible} onChange={value => change("isActive", value)} />
            <AdminSwitch label="Destacar na página" hint="Ganha cartão maior nos modelos Destaque e Mosaico." checked={Boolean(form.featured)} onChange={value => change("featured", value)} />
          </div>
          {form.featured ? (
            <label className={labelClassName}>
              Imagem do destaque <span className="font-normal text-muted">(opcional)</span>
              <input type="url" inputMode="url" autoCapitalize="off" spellCheck={false} value={form.imageUrl ?? ""} onChange={event => change("imageUrl", event.target.value)} aria-invalid={Boolean(imageUrlError(form.imageUrl))} aria-describedby={id + "-image-help"} className={fieldClassName} placeholder="https://site.com/imagem.jpg" />
              <span id={id + "-image-help"} role={imageUrlError(form.imageUrl) ? "alert" : undefined} className={`mt-1 block text-xs ${imageUrlError(form.imageUrl) ? "font-semibold text-danger" : "font-normal text-muted"}`}>
                {imageUrlError(form.imageUrl) ?? "Link direto de uma imagem horizontal, exibida no modelo Destaque."}
              </span>
            </label>
          ) : null}
        </div>
      )}
    </div>
  );
}
