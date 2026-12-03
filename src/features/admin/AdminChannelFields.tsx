import { ChevronRight, Palette } from "lucide-react";
import { useId } from "react";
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

export function AdminChannelFields({ form, type, appearance, setAppearance, onChange, validationError }: {
  form: UpsertLinkRequest;
  type: ChannelType | null;
  appearance: boolean;
  setAppearance: (value: boolean) => void;
  onChange: (form: UpsertLinkRequest) => void;
  validationError?: string;
}) {
  const id = useId();
  const preview: PublicLink = {
    ...form,
    id: "preview",
    title: form.title.trim() || "Nome do canal",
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

  const channelPreview = (
    <aside aria-labelledby={id + "-preview"}>
      <h3 id={id + "-preview"} className="mb-2 mt-0 text-sm font-semibold">Prévia do canal</h3>
      <PublicLinkPreview link={preview} />
    </aside>
  );

  return <div className="grid min-w-0 gap-4">
    {appearance ? <>
      {channelPreview}
      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className="mb-2 text-sm font-semibold">Ícone</legend>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {Object.entries(icons).map(([key, label]) => {
            const OptionIcon = resolveLinkIcon({ ...preview, iconKey: key });
            return <button key={key} type="button" aria-pressed={form.iconKey === key} onClick={() => change("iconKey", key)} className="grid min-h-14 place-items-center gap-1 rounded-lg px-1 py-2 text-xs hover:bg-selection/50 aria-pressed:bg-selection"><OptionIcon size={18} aria-hidden="true" />{label}</button>;
          })}
        </div>
      </fieldset>
      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className="mb-2 text-sm font-semibold">Cor</legend>
        <div className="flex flex-wrap gap-1">
          {Object.entries(colors).map(([key, label]) => <button key={key} type="button" aria-label={label} title={label} aria-pressed={form.colorKey === key} onClick={() => change("colorKey", key)} className="grid size-11 place-items-center rounded-lg hover:bg-selection/50 aria-pressed:ring-2 aria-pressed:ring-primary">
            <span aria-hidden="true" className="size-6 rounded-full" style={{ backgroundColor: resolveLinkColor({ ...preview, colorKey: key }) }} />
          </button>)}
        </div>
      </fieldset>
          <fieldset className="m-0 min-w-0 border-0 p-0">
            <legend className="mb-2 p-0 text-sm font-semibold">Modelo do botão</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {LINK_TEMPLATES.map(key => {
                const template = resolveLinkTemplate({ ...preview, variant: key });
                const selected = variant === key;
                return (
                  <button key={key} type="button" aria-pressed={selected} onClick={() => change("variant", key)} className={`grid min-w-0 gap-2 rounded-lg border p-2 text-center text-sm font-semibold hover:bg-selection/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${selected ? "border-primary bg-selection" : "border-line"}`}>
                    <span aria-hidden="true" style={template.containerStyle(color)} className={`flex h-9 items-center gap-1.5 px-2 ${template.container}`}>
                      <span className={`grid size-5 shrink-0 place-items-center ${template.iconShape}`} style={{ backgroundColor: template.iconBg(color), color: template.iconColor(color) }}><Icon size={12} /></span>
                      <span className={`h-1.5 w-7 rounded-full bg-current opacity-60 ${template.title}`} />
                    </span>
                    {LINK_TEMPLATE_LABELS[key]}
                  </button>
                );
              })}
            </div>
          </fieldset>
      <button type="button" className={buttonClasses.ghost.md + " justify-self-start"} onClick={() => onChange({ ...form, iconKey: suggested.icon, colorKey: suggested.color, color: null, variant: "default" })}>Restaurar aparência sugerida</button>
      <button type="button" className={buttonClasses.secondary.md + " justify-self-start"} onClick={() => setAppearance(false)}>Voltar aos dados do canal</button>
    </> : <>
      <label className={labelClassName}>Nome do canal
        <input required maxLength={200} value={form.title} onChange={event => change("title", event.target.value)} className={fieldClassName} />
      </label>
      <label className={labelClassName}>{config?.field ?? "Destino"}
        <input required maxLength={2048} value={form.url} inputMode={config?.mode} onChange={event => change("url", event.target.value)} aria-invalid={Boolean(validationError)} aria-describedby={validationError ? id + "-error" : undefined} className={fieldClassName} />
      </label>
      {validationError ? <p id={id + "-error"} role="alert" className="m-0 text-sm text-danger">{validationError}</p> : null}
      <label className={labelClassName}>Descrição <span className="font-normal text-muted">(opcional)</span>
        <input maxLength={LINKS_PAGE_LIMITS.linkDescription} value={form.description ?? ""} onChange={event => change("description", event.target.value)} aria-describedby={id + "-description-help"} className={fieldClassName} />
        <span id={id + "-description-help"} className="mt-1.5 block text-sm font-normal text-muted">Texto curto exibido nos modelos que mostram descrições.</span>
      </label>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-semibold">
        <input role="switch" type="checkbox" checked={visible} onChange={event => change("isActive", event.target.checked)} className="size-5 accent-primary" />Mostrar no site
      </label>
      <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm font-semibold">
        <input role="switch" type="checkbox" checked={Boolean(form.featured)} onChange={event => change("featured", event.target.checked)} className="mt-0.5 size-5 accent-primary" />
        <span>Destacar na página<span className="block font-normal text-muted">Ganha cartão maior nos modelos Destaque e Mosaico.</span></span>
      </label>
      {form.featured ? <label className={labelClassName}>Imagem do destaque <span className="font-normal text-muted">(opcional)</span>
        <input type="url" inputMode="url" autoCapitalize="off" spellCheck={false} value={form.imageUrl ?? ""} onChange={event => change("imageUrl", event.target.value)} aria-invalid={Boolean(imageUrlError(form.imageUrl))} aria-describedby={id + "-image-help"} className={fieldClassName} placeholder="https://site.com/imagem.jpg" />
        <span id={id + "-image-help"} role={imageUrlError(form.imageUrl) ? "alert" : undefined} className={`mt-1.5 block text-sm ${imageUrlError(form.imageUrl) ? "font-semibold text-danger" : "font-normal text-muted"}`}>{imageUrlError(form.imageUrl) ?? "Link direto de uma imagem horizontal, exibida no modelo Destaque."}</span>
      </label> : null}
      <button type="button" onClick={() => setAppearance(true)} className="flex min-h-14 w-full items-center gap-3 border-y border-line px-2 text-left text-sm hover:bg-selection/50">
        <Palette size={18} aria-hidden="true" /><span className="flex-1"><strong className="block">Aparência</strong><span className="text-muted">{colors[form.colorKey as keyof typeof colors] ?? "Cor atual"} · {LINK_TEMPLATE_LABELS[variant]}</span></span><ChevronRight size={18} aria-hidden="true" />
      </button>
      {channelPreview}
    </>}
  </div>;
}
