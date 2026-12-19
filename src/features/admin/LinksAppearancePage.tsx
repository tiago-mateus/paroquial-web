import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useId, useMemo, useState, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";
import { getAdminTenantLinks, updateTenantLink, type PublicLink } from "../../shared/api/links";
import {
  imageUrlError, safeImageUrl, LEGACY_LINKS_TEMPLATE, LINK_RADII, LINKS_PAGE_LIMITS,
  type LinkAppearance, type LinkRadius, type LinksPageConfig, type LinksPageHeaderConfig, type LinksPageShortcutsConfig, type LinksPageStyleConfig,
} from "../../shared/api/linksPage";
import type { PublicChurch } from "../../shared/api/churches";
import { getTenant, type Tenant } from "../../shared/api/tenants";
import { usePublicChurches } from "../../shared/hooks/usePublicChurches";
import { contrastRatio } from "../../shared/lib/color";
import { buttonClasses } from "../../shared/styles/controls";
import { resolveLinkVariant } from "../links/linkPresentation";
import { LinkItem } from "../links/LinkItem";
import { publicLinksOf } from "../links/publicLinks";
import { linksTemplates } from "../links/templates/registry";
import type { ResolvedLinkStyle } from "../links/templates/types";
import { resolveLinksPage } from "../links/templates/resolve";
import { fieldClassName, labelClassName } from "./AdminFormStyles";
import { AdminChoiceGroup } from "./AdminChoiceGroup";
import { AdminFormSection, AdminPage, AdminPageContent } from "./AdminPage";
import { AdminSaveBar } from "./AdminSaveBar";
import { AdminSectionTabs } from "./AdminSectionTabs";
import { AdminErrorState, AdminLoadingState } from "./AdminStates";
import { AdminSwitch } from "./AdminSwitch";
import { linkRequest } from "./linkRequest";
import { LinksPreview } from "./LinksPreview";
import { LinksViewTabs } from "./LinksViewTabs";
import { TemplatePicker } from "./TemplatePicker";
import { DiscardChangesDialog, UnsavedChanges } from "./UnsavedChanges";
import { updateTenantFields } from "./updateTenantFields";
import { useAdminDraft } from "./useAdminDraft";

/** Alterações de destaque feitas no rascunho; só viram gravação ao publicar. */
type LinkEdits = Record<string, { featured: boolean; imageUrl: string }>;
type Draft = { config: LinksPageConfig; edits: LinkEdits };

const appearanceOptions: { value: LinkAppearance; label: string }[] = [
  { value: "default", label: "Padrão" }, { value: "filled", label: "Preenchido" }, { value: "outline", label: "Contornado" }, { value: "minimal", label: "Minimalista" },
];
const radiusLabels: Record<LinkRadius, string> = { none: "Reto", sm: "Suave", md: "Médio", lg: "Arredondado", full: "Pílula" };
const radiusOptions = LINK_RADII.map((value) => ({ value, label: radiusLabels[value] }));

export function LinksAppearancePage() {
  const { tenantSlug = "" } = useParams();
  return <Loader key={tenantSlug} tenantSlug={tenantSlug} />;
}

function Loader({ tenantSlug }: { tenantSlug: string }) {
  const tenantQuery = useQuery({ queryKey: ["tenant", tenantSlug], queryFn: () => getTenant(tenantSlug), enabled: Boolean(tenantSlug), retry: false, refetchOnWindowFocus: false });
  const linksQuery = useQuery({ queryKey: ["admin", "links", tenantSlug], queryFn: () => getAdminTenantLinks(tenantSlug), enabled: Boolean(tenantSlug), retry: false });
  const churchesQuery = usePublicChurches(tenantSlug, { retry: false });

  if (tenantQuery.isLoading || linksQuery.isLoading) return <Shell tenantSlug={tenantSlug}><AdminLoadingState label="Carregando aparência…" variant="form" /></Shell>;
  if (tenantQuery.isError || linksQuery.isError || !tenantQuery.data || !linksQuery.data) {
    return <Shell tenantSlug={tenantSlug}><AdminErrorState title="Não foi possível carregar a aparência" description="Tente novamente em instantes." onRetry={() => { void tenantQuery.refetch(); void linksQuery.refetch(); }} /></Shell>;
  }
  return <Editor tenantSlug={tenantSlug} tenant={tenantQuery.data} serverLinks={linksQuery.data} churches={churchesQuery.isError ? null : churchesQuery.data} />;
}

function Editor({ tenantSlug, tenant, serverLinks, churches }: { tenantSlug: string; tenant: Tenant; serverLinks: PublicLink[]; churches: PublicChurch[] | null | undefined }) {
  const queryClient = useQueryClient();
  const links = useMemo(() => [...serverLinks].sort((a, b) => a.order - b.order), [serverLinks]);
  // Sem configuração gravada a paróquia usa o modelo Institucional; o rascunho já parte dele.
  const serverDraft = useMemo<Draft>(() => ({ config: tenant.linksPage ?? { template: LEGACY_LINKS_TEMPLATE }, edits: {} }), [tenant.linksPage]);
  const { value: draft, setValue: setDraft, dirty, commit } = useAdminDraft<Draft>(serverDraft, serverDraft);
  const [saved, setSaved] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [sectionTab, setSectionTab] = useState<"model" | "content" | "shortcuts">("model");

  const page = resolveLinksPage(draft.config, tenant.name);
  const published = resolveLinksPage(tenant.linksPage, tenant.name);
  const template = linksTemplates[page.template];
  const can = template.capabilities;
  const header = draft.config.header ?? {};
  const style = draft.config.linkStyle ?? {};
  const shortcuts = draft.config.shortcuts ?? {};

  const originalOf = (link: PublicLink) => ({ featured: Boolean(link.featured), imageUrl: link.imageUrl ?? "" });
  const effective = (link: PublicLink) => draft.edits[link.id] ?? originalOf(link);
  const draftLinks = links.map((link) => ({ ...link, featured: effective(link).featured, imageUrl: effective(link).imageUrl.trim() || null }));

  const errors = {
    avatar: can.avatar ? imageUrlError(header.avatarUrl) : undefined,
    cover: can.cover ? imageUrlError(header.coverUrl) : undefined,
    linkImages: Object.entries(draft.edits).some(([id, edit]) => edit.featured && links.some((link) => link.id === id) && imageUrlError(edit.imageUrl)),
  };
  const invalid = dirty && Boolean(errors.avatar || errors.cover || errors.linkImages);

  const mutation = useMutation({
    mutationFn: async () => {
      const next: LinksPageConfig = { ...draft.config, version: 1, template: page.template };
      const updated = await updateTenantFields(tenantSlug, { linksPage: next });
      const results = await Promise.allSettled(Object.entries(draft.edits).map(([id, edit]) => {
        const link = links.find((item) => item.id === id);
        return link ? updateTenantLink(tenantSlug, id, { ...linkRequest(link, link.order), featured: edit.featured, imageUrl: edit.imageUrl.trim() || null }) : Promise.resolve(undefined);
      }));
      const failed = results.find((result) => result.status === "rejected");
      if (failed) throw failed.reason;
      const updatedLinks = results.flatMap((result) => result.status === "fulfilled" && result.value ? [result.value] : []);
      return { updated, updatedLinks };
    },
    onSuccess: async ({ updated, updatedLinks }) => {
      commit({ config: updated.linksPage ?? { template: LEGACY_LINKS_TEMPLATE }, edits: {} });
      queryClient.setQueryData(["tenant", tenantSlug], updated);
      if (updatedLinks.length) {
        const byId = new Map(updatedLinks.map((link) => [link.id, link]));
        queryClient.setQueryData<PublicLink[]>(["admin", "links", tenantSlug], (current) => current?.map((link) => byId.get(link.id) ?? link));
      }
      setSaved(true);
      toast.success("Aparência publicada");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["tenant", tenantSlug] }),
        queryClient.invalidateQueries({ queryKey: ["admin", "links", tenantSlug] }),
        queryClient.invalidateQueries({ queryKey: ["links", tenantSlug] }),
      ]);
    },
  });

  const change = (next: Draft) => { setDraft(next); setSaved(false); mutation.reset(); };
  const updateConfig = (patch: Partial<LinksPageConfig>) => change({ ...draft, config: { ...draft.config, ...patch } });
  const setHeader = (patch: LinksPageHeaderConfig) => updateConfig({ header: { ...header, ...patch } });
  const setStyle = (patch: LinksPageStyleConfig) => updateConfig({ linkStyle: { ...style, ...patch } });
  const setShortcuts = (patch: LinksPageShortcutsConfig) => updateConfig({ shortcuts: { ...shortcuts, ...patch } });
  function setEdit(link: PublicLink, patch: Partial<{ featured: boolean; imageUrl: string }>) {
    const next = { ...effective(link), ...patch };
    const edits = { ...draft.edits };
    const original = originalOf(link);
    if (next.featured === original.featured && next.imageUrl === original.imageUrl) delete edits[link.id]; else edits[link.id] = next;
    change({ ...draft, edits });
  }

  const visibleLinks = publicLinksOf(links);
  const customLinks = links.filter((link) => link.isActive !== false && resolveLinkVariant(link.variant) !== "default").length;
  const background = style.background ?? (page.style.appearance === "outline" || page.style.appearance === "default" ? "#ffffff" : null);
  const contrastIssues = !can.colors ? [] : [
    style.text && background && contrastRatio(style.text, background) < 4.5 ? `Texto: contraste ${contrastRatio(style.text, background).toFixed(1).replace(".", ",")}:1, abaixo de 4,5:1.` : null,
    style.icon && background && contrastRatio(style.icon, background) < 3 ? `Ícone: contraste ${contrastRatio(style.icon, background).toFixed(1).replace(".", ",")}:1, abaixo de 3:1.` : null,
  ].filter((issue): issue is string => Boolean(issue));

  return <Shell tenantSlug={tenantSlug} dirty={dirty}>
    <form noValidate className="grid w-full min-w-0 gap-5" onSubmit={(event) => { event.preventDefault(); if (dirty && !invalid && !mutation.isPending) mutation.mutate(); }}>
      <div className="grid min-w-0 items-start gap-5 @3xl/admin:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] @3xl/admin:gap-8">
        <div className="min-w-0 @3xl/admin:col-start-2 @3xl/admin:row-start-1 @3xl/admin:sticky @3xl/admin:top-6">
          <LinksPreview
            tenantSlug={tenantSlug}
            tenant={tenant}
            dirty={dirty}
            churches={churches}
            draft={{ config: draft.config, links: draftLinks }}
            published={{ config: tenant.linksPage, links }}
          />
        </div>

        <fieldset disabled={mutation.isPending} className="m-0 grid min-w-0 gap-4 border-0 p-0 @3xl/admin:col-start-1 @3xl/admin:row-start-1">
          <div role="tablist" aria-label="Seções da aparência" className="grid grid-cols-3 gap-1 rounded-2xl border border-line bg-surface p-1">
            {([
              { id: "model", label: "Modelo" },
              { id: "content", label: "Conteúdo" },
              { id: "shortcuts", label: "Atalhos" },
            ] as const).map(({ id, label }) => {
              const active = sectionTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSectionTab(id)}
                  className={`inline-flex min-h-10 items-center justify-center rounded-xl px-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-focus motion-reduce:transition-none ${
                    active ? "bg-selection text-primary" : "text-muted hover:bg-selection/45 hover:text-ink"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="divide-y divide-line rounded-2xl border border-line bg-surface px-4 sm:px-5">
            {sectionTab === "model" ? (
              <>
                <AdminFormSection title="Modelo da página" description="Os ajustes ficam guardados ao trocar de modelo." className="py-5">
                  <TemplatePicker value={page.template} published={published.template} disabled={mutation.isPending} onChange={(id) => updateConfig({ template: id })} />
                  <p className="m-0 mt-3 text-xs text-muted">Atalhos internos: {template.shortcutsStyle.toLowerCase()}.</p>
                </AdminFormSection>

                <AdminFormSection title="Estilo dos links" description="Vale para os links sem modelo de botão próprio." className="py-5">
                  <div className="grid gap-5">
                    {can.appearance ? <AdminChoiceGroup legend="Estilo" value={page.style.appearance} options={appearanceOptions} onChange={(value) => setStyle({ appearance: value })} /> : null}
                    {can.radius ? <AdminChoiceGroup legend="Arredondamento" value={page.style.radius} options={radiusOptions} onChange={(value) => setStyle({ radius: value })} /> : null}
                    {can.align ? <AdminChoiceGroup legend="Alinhamento do texto" value={page.style.align} options={[{ value: "start", label: "À esquerda" }, { value: "center", label: "Centralizado" }]} onChange={(value) => setStyle({ align: value })} /> : null}
                    {can.colors ? <div className="grid gap-1">
                      <ColorField label="Cor de fundo" value={style.background ?? null} onChange={(value) => setStyle({ background: value })} />
                      <ColorField label="Cor do texto" value={style.text ?? null} onChange={(value) => setStyle({ text: value })} />
                      <ColorField label="Cor dos ícones" value={style.icon ?? null} onChange={(value) => setStyle({ icon: value })} />
                      <p className="m-0 text-xs text-muted">Automática usa a cor de cada link e escolhe um texto legível.</p>
                      {contrastIssues.map((issue) => <p key={issue} role="status" className="m-0 text-xs font-semibold text-warning">{issue}</p>)}
                    </div> : null}
                    <div className="grid">
                      {can.icons ? <AdminSwitch label="Mostrar ícones" checked={page.style.showIcons} onChange={(value) => setStyle({ showIcons: value })} /> : null}
                      {can.descriptions ? <AdminSwitch label="Mostrar descrições" hint="Aparecem nos links que têm descrição." checked={page.style.showDescriptions} onChange={(value) => setStyle({ showDescriptions: value })} /> : null}
                      {can.domains ? <AdminSwitch label="Mostrar domínios" hint="Exibe o site de destino, como instagram.com." checked={page.style.showDomains} onChange={(value) => setStyle({ showDomains: value })} /> : null}
                      {customLinks ? <AdminSwitch label="Aplicar também aos links com modelo próprio" hint={`${customLinks} ${customLinks === 1 ? "link tem" : "links têm"} um modelo próprio.`} checked={page.style.overrideLinks} onChange={(value) => setStyle({ overrideLinks: value })} /> : null}
                    </div>
                  </div>
                </AdminFormSection>
              </>
            ) : sectionTab === "content" ? (
              <>
                <AdminFormSection title="Cabeçalho" description="Mostramos só o que o modelo selecionado usa." className="py-5">
                  <div className="grid gap-4">
                    <label className={labelClassName}>Nome exibido
                      <input maxLength={LINKS_PAGE_LIMITS.title} value={header.title ?? ""} onChange={(event) => setHeader({ title: event.target.value })} placeholder={tenant.name} className={fieldClassName} />
                      <span className="mt-1.5 block text-xs font-normal text-muted">Em branco, usa o nome da paróquia.</span>
                    </label>
                    {can.description ? <label className={labelClassName}>Descrição <span className="font-normal text-muted">(opcional)</span>
                      <textarea maxLength={LINKS_PAGE_LIMITS.description} value={header.description ?? ""} onChange={(event) => setHeader({ description: event.target.value })} className={`${fieldClassName} min-h-20 resize-y`} placeholder="Ex.: Missas, confissões e avisos da comunidade" />
                    </label> : null}
                    {can.avatar ? <UrlField label="Foto de perfil" value={header.avatarUrl ?? ""} error={errors.avatar} help="Link direto de uma imagem quadrada. Sem foto, mostramos o ícone da igreja." onChange={(value) => setHeader({ avatarUrl: value })} /> : null}
                    {can.cover ? <UrlField label="Imagem de capa" value={header.coverUrl ?? ""} error={errors.cover} help="Em branco, usa a capa da página inicial ou a foto da matriz." onChange={(value) => setHeader({ coverUrl: value })} /> : null}
                    {can.location ? <AdminSwitch label="Mostrar cidade e estado" checked={page.header.showLocation} onChange={(value) => setHeader({ showLocation: value })} /> : null}
                  </div>
                </AdminFormSection>

                <AdminFormSection title="Links em destaque" description="Dê mais espaço a inscrições, avisos ou outros links importantes." className="py-5">
                  {errors.linkImages && !can.featuredImage ? <p role="status" className="m-0 mb-3 text-sm text-danger">Selecione o modelo Destaque para corrigir o endereço da imagem antes de publicar.</p> : null}
                  {can.featured ? <>
                    <ul aria-label="Links para destacar" className="m-0 list-none divide-y divide-line p-0">
                      {visibleLinks.map((link) => {
                        const edit = effective(link);
                        return <li key={link.id} className="py-1">
                          <AdminSwitch label={<><span className="sr-only">Destacar</span>{" "}{link.title}</>} checked={edit.featured}
                            onChange={(featured) => setEdit(link, !featured && imageUrlError(edit.imageUrl) ? { featured, imageUrl: originalOf(link).imageUrl } : { featured })} />
                          {edit.featured ? <HighlightPreview link={link} tenantSlug={tenantSlug} style={page.style}
                            withImage={can.featuredImage} imageInput={edit.imageUrl} onImageChange={(value) => setEdit(link, { imageUrl: value })} /> : null}
                        </li>;
                      })}
                    </ul>
                    {!visibleLinks.length ? <p className="m-0 text-sm text-muted">Adicione links para poder destacá-los.</p> : null}
                    <p className="m-0 mt-3 text-xs text-muted">A ordem segue a lista de links. <Link to={{ search: "" }} className="font-semibold text-primary underline underline-offset-2">Reordenar links</Link></p>
                  </> : <p className="m-0 text-sm text-muted">O modelo {template.name} não destaca links. Escolha Destaque ou Mosaico para usar este recurso.</p>}
                </AdminFormSection>
              </>
            ) : (
              <AdminFormSection title="Atalhos internos" description="Atalhos para as áreas do Paroquial, apresentados conforme o modelo." className="py-5">
                <div className="grid">
                  <AdminSwitch label="Mostrar atalhos" checked={page.shortcuts.enabled} onChange={(value) => setShortcuts({ enabled: value })} />
                  {page.shortcuts.enabled ? <div className="grid pl-8">
                    <AdminSwitch label="Agenda" hint="Horários de missas e eventos." checked={page.shortcuts.agenda} onChange={(value) => setShortcuts({ agenda: value })} />
                    <AdminSwitch label="Igrejas" hint={churches === null || (churches && !churches.length) ? "Oculto no site enquanto o mapa estiver indisponível ou sem igrejas." : "Comunidades, localização e mapa."} checked={page.shortcuts.churches} onChange={(value) => setShortcuts({ churches: value })} />
                    <AdminSwitch label="Comunidade" hint="Visível apenas com o mural de intenções ativo." checked={!!page.shortcuts.community} onChange={(community) => setShortcuts({ community })} />
                    <AdminSwitch label="Início" hint="Avisos, informações e liturgia do dia." checked={page.shortcuts.portal} onChange={(value) => setShortcuts({ portal: value })} />
                  </div> : null}
                </div>
              </AdminFormSection>
            )}
          </div>
        </fieldset>
      </div>
      {dirty || mutation.isPending || mutation.error || saved ? (
        <AdminSaveBar dirty={dirty} pending={mutation.isPending} invalid={invalid} saved={saved} error={mutation.error} label="Publicar alterações" onDiscard={() => setConfirmDiscard(true)} />
      ) : null}
      {confirmDiscard ? <DiscardChangesDialog confirmLabel="Descartar alterações" description="Seu rascunho será substituído pela versão publicada." onStay={() => setConfirmDiscard(false)} onLeave={() => {
        commit(serverDraft);
        setSaved(false);
        mutation.reset();
        setConfirmDiscard(false);
      }} /> : null}
    </form>
  </Shell>;
}

function HighlightPreview({ link, tenantSlug, style, withImage, imageInput, onImageChange }: {
  link: PublicLink;
  tenantSlug: string;
  style: ResolvedLinkStyle;
  withImage: boolean;
  imageInput: string;
  onImageChange: (value: string) => void;
}) {
  const error = withImage ? imageUrlError(imageInput) : undefined;
  const image = withImage ? safeImageUrl(imageInput) : null;
  return <fieldset className="m-0 mb-3 ml-8 grid min-w-0 gap-3 rounded-xl border border-line bg-surface px-3 py-3 sm:px-4">
    <legend className="sr-only">{`Prévia do destaque de ${link.title}`}</legend>
    {withImage ? <UrlField label="Imagem do destaque (opcional)" value={imageInput} error={error}
      help="Use um link direto para uma imagem horizontal. O recorte é central, na proporção 16:7. Mantenha o assunto no centro."
      onChange={onImageChange} /> : null}
    <HighlightCard key={image} link={{ ...link, imageUrl: image }} tenantSlug={tenantSlug} style={style} withImage={withImage} invalidImage={Boolean(error)} />
  </fieldset>;
}

function HighlightCard({ link, tenantSlug, style, withImage, invalidImage }: {
  link: PublicLink;
  tenantSlug: string;
  style: ResolvedLinkStyle;
  withImage: boolean;
  invalidImage: boolean;
}) {
  const [imageStatus, setImageStatus] = useState<"loaded" | "unavailable">();
  const message = invalidImage ? "A prévia usa a apresentação sem imagem até o endereço ser corrigido."
    : !link.imageUrl ? "Sem imagem. Confira a apresentação em texto."
    : imageStatus === "loaded" ? "Imagem carregada. Confira o recorte abaixo."
    : imageStatus === "unavailable" ? "Não foi possível carregar a imagem. Confira o endereço ou remova a imagem."
    : "Carregando imagem…";
  return <>
    {withImage ? <p role="status" className={`m-0 text-sm ${imageStatus === "unavailable" ? "text-danger" : "text-muted"}`}>{message}</p>
      : <p className="m-0 text-sm text-muted">Este destaque usa um cartão em largura total no Mosaico.</p>}
    <div inert aria-hidden="true" className="max-w-md">
      <LinkItem link={link} tenantSlug={tenantSlug} style={style} shape={withImage ? "promo" : "tile"}
        wide={!withImage} preview onPreviewImageStatus={setImageStatus} />
    </div>
  </>;
}


function Shell({ children, dirty = false }: { tenantSlug: string; children: ReactNode; dirty?: boolean }) {
  return <AdminPage className="bg-canvas max-w-full overflow-x-clip" header={<AdminSectionTabs compact />}>
    <h1 className="sr-only">Aparência dos links</h1>
    <AdminPageContent width="wide" className="admin-save-content max-w-none gap-4 px-3 pt-3 pb-24 sm:px-6 sm:pt-5 md:px-6 lg:pb-12 xl:px-8">
      <UnsavedChanges dirty={dirty} />
      <div className="mx-auto grid w-full max-w-6xl min-w-0 gap-4">
        <div className="flex items-center">
          <LinksViewTabs active="appearance" />
        </div>
        {children}
      </div>
    </AdminPageContent>
  </AdminPage>;
}

function ColorField({ label, value, onChange }: { label: string; value: string | null; onChange: (value: string | null) => void }) {
  return <div className="flex min-h-11 items-center gap-3">
    <input type="color" aria-label={label} value={value ?? "#17654d"} onChange={(event) => onChange(event.target.value)} className="size-11 shrink-0 cursor-pointer rounded-lg border border-control-border bg-surface p-1" />
    <span className="min-w-0 flex-1 text-sm"><span className="block font-semibold">{label}</span><span className="block text-muted">{value ?? "Automática"}</span></span>
    {value ? <button type="button" onClick={() => onChange(null)} className={buttonClasses.ghost.sm}>Limpar<span className="sr-only"> {label.toLowerCase()}</span></button> : null}
  </div>;
}

function UrlField({ label, value, error, help, onChange }: { label: string; value: string; error?: string; help: string; onChange: (value: string) => void }) {
  const id = useId();
  return <div>
    <label htmlFor={id} className={labelClassName}>{label}</label>
    <input id={id} type="url" inputMode="url" autoComplete="off" autoCapitalize="off" spellCheck={false} value={value} onChange={(event) => onChange(event.target.value)} aria-invalid={Boolean(error)} aria-describedby={`${id}-help`} className={fieldClassName} placeholder="https://site.com/imagem.jpg" />
    <p id={`${id}-help`} role={error ? "alert" : undefined} className={`mb-0 mt-1.5 text-sm ${error ? "font-semibold text-danger" : "text-muted"}`}>{error ?? help}</p>
  </div>;
}
