import { toast } from "sonner";
import { AdminNotice } from "./AdminNotice";
import { useAdminDraft } from "./useAdminDraft";
import { updateTenantFields } from "./updateTenantFields";
import { DiscardChangesDialog, UnsavedChanges } from "./UnsavedChanges";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ExternalLink, Eye, EyeOff, GripVertical, LoaderCircle, Pencil, RefreshCw, Sparkles, Trash2 } from "lucide-react";
import { AdminConfirmDialog } from "./AdminConfirmDialog";
import { AdminActionMenu } from "./AdminActionMenu";
import { ArrowUp, ArrowDown } from "lucide-react";
import { useDragReorder } from "./useDragReorder";
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { bannerArtworkTypes, isBannerArtwork, uploadBannerArtwork } from "../../shared/api/bannerArtwork";
import { createTenantBanner, deleteTenantBanner, getTenantBanners, reorderTenantBanners, updateTenantBanner, type PublicHomeBanner, type UpsertBannerRequest } from "../../shared/api/banners";
import { createTenantLink, deleteTenantLink, getAdminTenantLinks, reorderTenantLinks, updateTenantLink, type PublicLink, type UpsertLinkRequest } from "../../shared/api/links";
import { getTenant, type HomeHeaderConfig } from "../../shared/api/tenants";
import { AdminSectionTabs } from "./AdminSectionTabs";
import { LinksAppearancePage } from "./LinksAppearancePage";
import { LinksViewTabs } from "./LinksViewTabs";
import { linkRequest } from "./linkRequest";
import { imageUrlError } from "../../shared/api/linksPage";
import { HomeCoverEditor } from "./HomeCoverEditor";
import { BannerPreview, BannerVisualEditor } from './BannerVisualEditor';
import { supportedHighlightVisual } from '../home/highlightDesign';
import { HighlightContent } from "../home/HighlightContent";
import { DEFAULT_HIGHLIGHT_BACKGROUND, resolveHighlightBackground } from "../home/highlightBackground";
import { getLinkDestination, normalizeLinkUrl, resolveLinkColor, resolveLinkIcon } from "../links/linkPresentation";
import { PublicLinkPreview, PublicLinkCardSkeleton } from "../links/PublicLinkCard";
import { channelTypes, channelDestination, type ChannelType } from "./channelTypes";
import { ChannelTypeSelector } from "./ChannelTypeSelector";
import { SiteCollectionToolbar } from "./SiteCollectionToolbar";
import { useCommercialStatus } from "./dashboard/useCommercialStatus";
import { freemiumEnabled } from "../../shared/launchMode";
import { AdminChannelFields } from "./AdminChannelFields";
import { AdminFormDialog } from "./AdminFormDialog";
import { fieldClassName, labelClassName } from "./AdminFormStyles";
import { AdminPage, AdminPageContent } from "./AdminPage";
import { AdminPageHeader } from "./AdminPageHeader";
import { AdminSaveBar } from "./AdminSaveBar";
import { isValidBrazilianPhone } from "../../shared/lib/phone";
import { validateConfessionSchedule } from "./confessionSchedule";
import type { Tenant } from "../../shared/api/tenants";
import { saveParishTheme, themeQueryKey, useParishTheme } from "../../shared/theme/parishTheme";

import { defaultTheme, normalizeThemeColors, themeErrors, themeTokens, type ParishTheme } from "../../shared/theme/palette";
import { ThemeEditor } from "./AdminThemePage";
import type { CSSProperties } from "react";

const emptyBanner: UpsertBannerRequest = { tipo: "aviso", titulo: "", mensagem: "", link: "", bgImg: "", bgColor: "", visual: { version: 1, model: "institutional" }, order: 0 };
const emptyLink: UpsertLinkRequest = { title: "", url: "", iconKey: "link", colorKey: "slate", variant: "default", order: 0, isActive: true };

const BANNER_TYPE_OPTIONS = [
  { value: "aviso", label: "Aviso" },
  { value: "campanha", label: "Campanha" },
  { value: "convite", label: "Convite" },
  { value: "comunicado", label: "Comunicado" },
] as const;

const BANNER_TITLE_MAX = 60;
const BANNER_MESSAGE_MAX = 140;

const BANNER_COLOR_OPTIONS = [
  { value: "", label: "Padrão (âmbar)", gradient: DEFAULT_HIGHLIGHT_BACKGROUND },
  { value: "linear-gradient(135deg, #be123c, #7f1d1d)", label: "Vermelho", gradient: "linear-gradient(135deg, #be123c, #7f1d1d)" },
  { value: "linear-gradient(135deg, #0369a1, #164e63)", label: "Azul", gradient: "linear-gradient(135deg, #0369a1, #164e63)" },
  { value: "linear-gradient(135deg, #0f766e, #134e4a)", label: "Verde", gradient: "linear-gradient(135deg, #0f766e, #134e4a)" },
  { value: "linear-gradient(135deg, #6d28d9, #4c1d95)", label: "Roxo", gradient: "linear-gradient(135deg, #6d28d9, #4c1d95)" },
  { value: "linear-gradient(135deg, #475569, #1f2937)", label: "Grafite", gradient: "linear-gradient(135deg, #475569, #1f2937)" },
] as const;


type CoverDraft = { homeHeader: HomeHeaderConfig; telefone: Tenant['telefone']; confessionSchedule: NonNullable<Tenant['confessionSchedule']> };
const coverDraft = (tenant: Tenant): CoverDraft => ({ homeHeader: tenant.homeHeader ?? {}, telefone: tenant.telefone ?? '', confessionSchedule: tenant.confessionSchedule ?? [] });

export function AdminHomePage() {
  const { tenantSlug = "" } = useParams();
  return <AppearancePage key={tenantSlug} tenantSlug={tenantSlug} />;
}

function AppearancePage({ tenantSlug }: { tenantSlug: string }) {
  const theme = useParishTheme(tenantSlug);
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ["tenant", tenantSlug], queryFn: () => getTenant(tenantSlug), enabled: Boolean(tenantSlug), retry: false, refetchOnWindowFocus: false });
  const serverDraft = useMemo(() => query.data ? coverDraft(query.data) : undefined, [query.data]);
  const { value: draft, baseline, setValue: setDraft, dirty, commit } = useAdminDraft<CoverDraft>({ homeHeader: {}, telefone: '', confessionSchedule: [] }, serverDraft);
  const { value: themeDraft, setValue: setThemeDraft, dirty: themeDirty, commit: commitTheme } = useAdminDraft<ParishTheme>(defaultTheme, theme.data?.theme);
  const parsedTheme = normalizeThemeColors(themeDraft);
  const themeInvalid = !parsedTheme || Object.values(themeErrors(parsedTheme)).some(Boolean);
  const header = draft.homeHeader;
  const [saved, setSaved] = useState(false);
  const [appliedColors, setAppliedColors] = useState<"browser" | "shared" | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const imageUrlError = getBannerUrlError(header.imageUrl);
  const invalid = (themeDirty && themeInvalid) || (dirty && (Boolean(imageUrlError) || !isValidBrazilianPhone(draft.telefone) || Boolean(Object.keys(validateConfessionSchedule(draft.confessionSchedule)).length)));
  const phoneChanged = draft.telefone !== baseline.telefone;
  const scheduleChanged = JSON.stringify(draft.confessionSchedule) !== JSON.stringify(baseline.confessionSchedule);
  const pendingFields = [phoneChanged ? "telefone da Secretaria" : "", scheduleChanged ? "horários de confissão" : ""].filter(Boolean);
  const mutation = useMutation({
    mutationFn: async () => {
      let colors = appliedColors;
      if (themeDirty && theme.data && parsedTheme) {
        const result = await saveParishTheme(tenantSlug, theme.data.storage, parsedTheme).catch((cause: unknown) => {
          throw new Error("Não foi possível aplicar as cores. Suas alterações foram mantidas.", { cause });
        });
        commitTheme(result.theme);
        queryClient.setQueryData(themeQueryKey(tenantSlug), result);
        colors = result.storage === "browser" ? "browser" : "shared";
        setAppliedColors(colors);
      }
      if (!dirty && query.data) {
        const message = colors === "browser" ? "Cores salvas neste navegador" : "Cores publicadas";
        return { tenant: query.data, message };
      }
      const tenant = await updateTenantFields(tenantSlug, {
        ...(JSON.stringify(header) !== JSON.stringify(baseline.homeHeader) ? { homeHeader: { ...header, imageUrl: header.imageUrl?.trim() } } : {}),
        ...(phoneChanged ? { telefone: draft.telefone } : {}),
        ...(scheduleChanged ? { confessionSchedule: draft.confessionSchedule } : {}),
      }).catch((cause: unknown) => {
        throw new Error("Não foi possível atualizar os dados da página inicial. As alterações pendentes foram mantidas.", { cause });
      });
      const message = colors === "browser" ? "Página inicial publicada. Cores salvas neste navegador." : "Página inicial publicada";
      return { tenant, message };
    },
    onSuccess: ({ tenant }) => {
      commit(coverDraft(tenant));
      queryClient.setQueryData(["tenant", tenantSlug], tenant);
      setAppliedColors(null);
      setSaved(true);
      void queryClient.invalidateQueries({ queryKey: ["tenant", tenantSlug] });
    },
  });
  const appliedColorsMessage = appliedColors === "browser" ? "As cores foram salvas neste navegador." : "As cores foram aplicadas.";
  const updateHeader = (value: HomeHeaderConfig) => { setDraft({ ...draft, homeHeader: value }); setSaved(false); mutation.reset(); };
  return <AdminPage header={<AdminPageHeader title="Aparência do portal" description="Personalize a página inicial e as cores da paróquia." />}>
    <AdminPageContent width="wide" className="admin-save-content">
      <UnsavedChanges dirty={dirty || themeDirty} />
      {query.isLoading || theme.isPending ? <HomeSkeleton /> : theme.isError ? <QueryError title="Não foi possível carregar o tema" onRetry={() => theme.refetch()} /> : query.isError || !query.data ? <QueryError title="Não foi possível carregar a página inicial" onRetry={() => query.refetch()} /> :
        <form noValidate className="grid w-full min-w-0 gap-5" onSubmit={event => {
          event.preventDefault();
          if ((dirty || themeDirty) && !invalid && !mutation.isPending) mutation.mutate();
        }}>
          <AdminSaveBar placement="inline" dirty={dirty || themeDirty} pending={mutation.isPending} invalid={invalid && (dirty || themeDirty)} saved={saved}
            error={mutation.error}
            successMessage={mutation.data?.message}
            errorMessage={mutation.error && appliedColors ? `${appliedColorsMessage} ${mutation.error.message}` : mutation.error?.message}
            pendingDetails={pendingFields.length ? `Inclui ${pendingFields.join(" e ")}.` : undefined}
            label={mutation.isError ? "Tentar novamente" : "Publicar alterações"} onDiscard={() => setConfirmDiscard(true)} />
          <HomeCoverEditor
            tenantSlug={tenantSlug}
            tenant={{ ...query.data, telefone: draft.telefone, confessionSchedule: draft.confessionSchedule }}
            header={header}
            onChange={updateHeader}
            onTenantChange={changes => {
              setDraft({ ...draft, ...changes, confessionSchedule: changes.confessionSchedule ?? draft.confessionSchedule });
              setSaved(false);
              mutation.reset();
            }}
            pending={mutation.isPending}
            urlError={imageUrlError}
            colorsInvalid={themeInvalid}
            previewStyle={themeTokens(themeInvalid ? theme.data.theme : themeDraft) as CSSProperties}
            colors={<ThemeEditor draft={themeDraft} change={value => {
              setThemeDraft(value);
              setSaved(false);
              mutation.reset();
            }} pending={mutation.isPending} shared={theme.data.storage !== "browser"} />}
          />
          {confirmDiscard ? <DiscardChangesDialog confirmLabel="Descartar alterações" description="Seu rascunho será substituído pelas configurações salvas." onStay={() => setConfirmDiscard(false)} onLeave={() => {
            if (serverDraft) commit(serverDraft);
            if (theme.data) commitTheme(theme.data.theme);
            setAppliedColors(null);
            setSaved(false);
            mutation.reset();
            setConfirmDiscard(false);
          }} /> : null}
        </form>}
    </AdminPageContent>
  </AdminPage>;
}

export function AdminHighlightsPage() {
  const { tenantSlug = "" } = useParams();
  const commercial = useCommercialStatus(tenantSlug);
  const blocked = commercial.data?.limits.highlights === 0;
  const canCreate = (!freemiumEnabled || commercial.isSuccess) && !blocked;
  const [params, setParams] = useSearchParams();
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ["banners", tenantSlug], queryFn: () => getTenantBanners(tenantSlug), enabled: Boolean(tenantSlug), retry: false });
  const banners = useMemo(() => [...(query.data ?? [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)), [query.data]);
  const [editor, setEditor] = useState<PublicHomeBanner | "new" | null>(null);
  const [form, setForm] = useState<UpsertBannerRequest>(emptyBanner);
  const [initialForm, setInitialForm] = useState<UpsertBannerRequest>(emptyBanner);
  const [orderDraft, setOrderDraft] = useState<PublicHomeBanner[] | null>(null);
  const organizing = orderDraft !== null;
  const orderChanged = Boolean(orderDraft?.some((banner, index) => banner.id !== banners[index]?.id));
  const [deleteItem, setDeleteItem] = useState<PublicHomeBanner | null>(null);
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["banners", tenantSlug] });
  const artworkUpload = useMutation({
    mutationFn: (file: File) => uploadBannerArtwork(tenantSlug, file),
    onSuccess: (url) => setForm(current => ({ ...current, bgImg: url })),
  });
  const createMutation = useMutation({ mutationFn: (input: UpsertBannerRequest) => createTenantBanner(tenantSlug, input), onSuccess: refresh });
  const updateMutation = useMutation({ mutationFn: ({ id, input }: { id: string; input: UpsertBannerRequest }) => updateTenantBanner(tenantSlug, id, input), onSuccess: refresh });
  const deleteMutation = useMutation({ mutationFn: (id: string) => deleteTenantBanner(tenantSlug, id), onSuccess: refresh });
  const reorderMutation = useMutation({
    mutationFn: (reordered: PublicHomeBanner[]) => reorderTenantBanners(tenantSlug, reordered),
    onMutate: async (reordered) => {
      await queryClient.cancelQueries({ queryKey: ["banners", tenantSlug] });
      const previous = queryClient.getQueryData<PublicHomeBanner[]>(["banners", tenantSlug]);
      queryClient.setQueryData<PublicHomeBanner[]>(["banners", tenantSlug], reordered.map((banner, position) => ({ ...banner, order: position })));
      return { previous };
    },
    onError: (_error, _variables, context) => { if (context?.previous) queryClient.setQueryData(["banners", tenantSlug], context.previous); },
    onSettled: refresh,
  });
  const pending = createMutation.isPending || updateMutation.isPending || deleteMutation.isPending;
  function openEditor(item?: PublicHomeBanner) { artworkUpload.reset(); setOrderDraft(null); const next = item ? bannerRequest(item, item.order ?? 0) : { ...emptyBanner, order: Math.max(-1, ...banners.map(banner => banner.order ?? 0)) + 1 }; createMutation.reset(); updateMutation.reset(); deleteMutation.reset(); reorderMutation.reset(); setForm(next); setInitialForm(next); setEditor(item ?? "new"); }
  useEffect(() => {
    const highlight = params.get("highlight");
    if (!query.isSuccess || (params.get("action") !== "new" && !highlight)) return;
    if (highlight) {
      const item = banners.find(banner => banner.id === highlight);
      if (item) { const nextForm = bannerRequest(item, item.order ?? 0); setForm(nextForm); setInitialForm(nextForm); setEditor(item); }
      else toast.error("Este destaque não está mais disponível.");
      const next = new URLSearchParams(params); next.delete("highlight"); setParams(next, { replace: true });
      return;
    }
    if (!canCreate && !blocked) return;
    if (canCreate) {
      const nextForm = { ...emptyBanner, order: Math.max(-1, ...banners.map(item => item.order ?? 0)) + 1 };
      setForm(nextForm); setInitialForm(nextForm); setEditor("new");
    }
    const next = new URLSearchParams(params); next.delete("action"); setParams(next, { replace: true });
  }, [params, setParams, query.isSuccess, banners, blocked, canCreate]);
  async function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); if (editor === null || artworkUpload.isPending || getBannerUrlError(form.link) || getBannerUrlError(form.bgImg)) return; if (editor === "new") await createMutation.mutateAsync(form); else await updateMutation.mutateAsync({ id: editor.id, input: form }); setEditor(null); toast.success(editor === "new" ? "Destaque publicado" : "Destaque atualizado"); }
  async function confirmDelete() { if (!deleteItem) return; await deleteMutation.mutateAsync(deleteItem.id); setDeleteItem(null); setEditor(null); toast.success("Destaque excluído"); }
  const busy = pending || reorderMutation.isPending;
  function reorder(from: number, to: number) {
    if (!orderDraft || busy || from === to || to < 0 || to >= orderDraft.length) return;
    setOrderDraft(moveInArray(orderDraft, from, to));
  }
  function saveOrder() {
    if (!orderDraft || !orderChanged || busy) return;
    const byId = new Map(banners.map(banner => [banner.id, banner]));
    const reordered = orderDraft.map(banner => byId.get(banner.id));
    if (banners.length !== reordered.length || reordered.some(banner => !banner)) {
      setOrderDraft(null);
      toast.error("A lista mudou. Confira os destaques e reordene novamente.");
      return;
    }
    reorderMutation.mutate(reordered.filter(banner => banner !== undefined), {
      onSuccess: () => {
        setOrderDraft(null);
        toast.success("Ordem dos destaques salva");
      },
    });
  }
  return <AdminPage header={<AdminSectionTabs compact />}>
    <AdminPageContent width="wide">
      <section aria-labelledby="highlights-title">
        <h1 id="highlights-title" className="sr-only">Destaques</h1>
        <SiteCollectionToolbar
          status={reorderMutation.isPending ? "Salvando ordem…" : query.isLoading ? "Carregando destaques…" : query.isError ? "Destaques" : `${banners.length} ${banners.length === 1 ? "destaque" : "destaques"}`}
          createLabel="Novo destaque" ready={query.isSuccess} busy={busy} modalOpen={editor !== null || deleteItem !== null}
          canReorder={query.isSuccess && banners.length > 1} reordering={organizing} orderChanged={orderChanged}
          onCreate={canCreate ? () => openEditor() : undefined} onReorder={() => setOrderDraft(banners)}
          onCancel={() => { setOrderDraft(null); reorderMutation.reset(); }} onConfirm={saveOrder}
        />
        {blocked && <p className="mb-4 text-sm text-muted">Seu plano permite consultar destaques existentes. A publicação exige outro plano. <Link to="/#planos" className="font-semibold text-primary underline">Ver planos</Link></p>}
        {commercial.isError && <AdminNotice className="mb-3">Não foi possível consultar o plano. <button type="button" className="min-h-11 font-semibold underline" onClick={() => void commercial.refetch()}>Tentar novamente</button></AdminNotice>}
        {organizing && editor === null ? <UnsavedChanges dirty={orderChanged} /> : null}
        {reorderMutation.isError ? <AdminNotice className="mb-3">Não foi possível salvar a ordem dos destaques. Confira a lista e tente novamente.</AdminNotice> : null}
        {query.isLoading ? <HighlightCardsSkeleton /> : query.isError ? (
          <QueryError title="Não foi possível carregar os destaques" onRetry={() => query.refetch()} compact />
        ) : banners.length ? (
          <BannerList banners={orderDraft ?? banners} organizing={organizing} disabled={pending} reordering={reorderMutation.isPending} onEdit={openEditor} onReorder={reorder} />
        ) : blocked ? null : (
          <EmptyResource icon={<Sparkles size={21} />} title="Nenhum destaque publicado" description="Publique o primeiro comunicado para exibi-lo no carrossel da página inicial." />
        )}
        {organizing ? <p className="m-0 mt-4 text-sm text-muted">No site, o Evangelho do dia aparece antes dos destaques e é atualizado automaticamente.</p> : null}
      </section>
    </AdminPageContent>
    <AdminFormDialog wide open={editor !== null} eyebrow="Página inicial" title={editor === "new" ? "Novo destaque" : "Editar destaque"} submitLabel={editor === "new" ? "Publicar" : "Salvar alterações"} pending={pending || artworkUpload.isPending} dirty={JSON.stringify(form) !== JSON.stringify(initialForm)} submitDisabled={editor !== "new" && JSON.stringify(form) === JSON.stringify(initialForm)} submitHint={editor !== "new" && JSON.stringify(form) === JSON.stringify(initialForm) ? "Faça uma alteração para habilitar o salvamento." : undefined} onClose={() => setEditor(null)} onSubmit={(event) => { void submit(event).catch(() => undefined); }} onDelete={editor && editor !== "new" ? () => setDeleteItem(editor) : undefined}><SaveNotice resource="destaque" error={createMutation.error || updateMutation.error} /><BannerFields form={form} onChange={setForm}
      artworkPending={artworkUpload.isPending} artworkError={artworkUpload.error?.message}
      onUploadArtwork={artworkUpload.mutate} onResetArtwork={artworkUpload.reset} /></AdminFormDialog>
    <DeleteDialog error={deleteMutation.error} open={Boolean(deleteItem)} title="Excluir destaque?" description={deleteItem ? `“${deleteItem.titulo}” deixará de aparecer na página inicial.` : ""} pending={deleteMutation.isPending} onClose={() => setDeleteItem(null)} onConfirm={() => { void confirmDelete().catch(() => undefined); }} />
  </AdminPage>;
}

/** Canais oficiais tem duas visões: a lista de canais e a aparência da página pública de links. */
export function AdminChannelsPage() {
  const [params] = useSearchParams();
  return params.get("aba") === "aparencia" ? <LinksAppearancePage /> : <ChannelsManager />;
}

function ChannelsManager() {
  const { tenantSlug = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ["admin", "links", tenantSlug], queryFn: () => getAdminTenantLinks(tenantSlug), enabled: Boolean(tenantSlug), retry: false });
  const links = useMemo(() => [...(query.data ?? [])].sort((a, b) => a.order - b.order), [query.data]);
  const visibleLinks = links.filter(item => item.isActive !== false);
  const visibleCount = visibleLinks.length;
  const hiddenLinks = links.filter(item => item.isActive === false);
  const [orderDraft, setOrderDraft] = useState<PublicLink[] | null>(null);
  const orderChanged = Boolean(orderDraft?.some((link, index) => link.id !== visibleLinks[index]?.id));
  const [channelType, setChannelType] = useState<ChannelType | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [appearance, setAppearance] = useState(false);
  const [editor, setEditor] = useState<PublicLink | "new" | null>(null);
  const [form, setForm] = useState<UpsertLinkRequest>(emptyLink);
  const [initialForm, setInitialForm] = useState<UpsertLinkRequest>(emptyLink);
  const [deleteItem, setDeleteItem] = useState<PublicLink | null>(null);
  const [validationError, setValidationError] = useState<string>();
  const refresh = async () => Promise.all([queryClient.invalidateQueries({ queryKey: ["admin", "links", tenantSlug] }), queryClient.invalidateQueries({ queryKey: ["links", tenantSlug] })]);
  const createMutation = useMutation({ mutationFn: (input: UpsertLinkRequest) => createTenantLink(tenantSlug, input), onSuccess: refresh });
  const updateMutation = useMutation({ mutationFn: ({ id, input }: { id: string; input: UpsertLinkRequest }) => updateTenantLink(tenantSlug, id, input), onSuccess: refresh });
  const deleteMutation = useMutation({ mutationFn: (id: string) => deleteTenantLink(tenantSlug, id), onSuccess: refresh });
  const reorderMutation = useMutation({
    mutationFn: (reordered: PublicLink[]) => reorderTenantLinks(tenantSlug, reordered),
    onMutate: async (reordered) => {
      await Promise.all([queryClient.cancelQueries({ queryKey: ["admin", "links", tenantSlug] }), queryClient.cancelQueries({ queryKey: ["links", tenantSlug] })]);
      const previous = queryClient.getQueryData<PublicLink[]>(["admin", "links", tenantSlug]);
      queryClient.setQueryData<PublicLink[]>(["admin", "links", tenantSlug], reordered.map((link, position) => ({ ...link, order: position })));
      return { previous };
    },
    onError: (_error, _variables, context) => { if (context?.previous) queryClient.setQueryData(["admin", "links", tenantSlug], context.previous); },
    onSettled: refresh,
  });
  const pending = createMutation.isPending || updateMutation.isPending || deleteMutation.isPending;
  const saveError = createMutation.error || updateMutation.error;
  function openEditor(item?: PublicLink) { const next = item ? linkRequest(item, item.order) : { ...emptyLink, order: Math.max(-1, ...links.map(link => link.order)) + 1 }; setChannelType(null); setAppearance(false); createMutation.reset(); updateMutation.reset(); deleteMutation.reset(); reorderMutation.reset(); setValidationError(undefined); setForm(next); setInitialForm(next); setEditor(item ?? "new"); }
  useEffect(() => {
    if (params.get("action") !== "new" || !query.isSuccess) return;
    const nextForm = { ...emptyLink, order: Math.max(-1, ...links.map(item => item.order)) + 1 }; setForm(nextForm); setInitialForm(nextForm);
    setChannelType(null); setAppearance(false); setValidationError(undefined);
    setEditor("new");
    const next = new URLSearchParams(params); next.delete("action"); setParams(next, { replace: true });
  }, [params, setParams, query.isSuccess, links]);
  async function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); if (editor === null) return; const url = channelDestination(channelType, form.url); if (!url || !isValidDestination(url)) { setValidationError("Informe um destino válido para este canal."); return; } if (imageUrlError(form.imageUrl)) return; const input = { ...form, title: form.title.trim(), url, description: form.description?.trim() || null, imageUrl: form.imageUrl?.trim() || null }; if (!input.title) return; setValidationError(undefined); if (editor === "new") await createMutation.mutateAsync(input); else await updateMutation.mutateAsync({ id: editor.id, input }); setEditor(null); toast.success(editor === "new" ? "Canal criado" : (editor.isActive !== false) !== input.isActive ? input.isActive ? "Canal exibido no site" : "Canal ocultado do site" : "Canal atualizado"); }
  async function confirmDelete() { if (!deleteItem) return; await deleteMutation.mutateAsync(deleteItem.id); setDeleteItem(null); setEditor(null); toast.success("Canal excluído"); }
  const busy = pending || reorderMutation.isPending;
  const dirty = JSON.stringify(form) !== JSON.stringify(initialForm);
  function reorder(from: number, to: number) {
    if (busy || !orderDraft || from === to || to < 0 || to >= orderDraft.length) return;
    setOrderDraft(moveInArray(orderDraft, from, to));
  }

  function saveOrder() {
    if (!orderDraft || busy) return;
    const visible = links.filter(link => link.isActive !== false);
    const draftIds = new Set(orderDraft.map(link => link.id));
    if (visible.length !== draftIds.size || visible.some(link => !draftIds.has(link.id))) {
      setOrderDraft(null);
      toast.error("A lista mudou. Confira os canais e reordene novamente.");
      return;
    }
    let position = 0;
    const byId = new Map(visible.map(link => [link.id, link]));
    const merged = links.map(link => link.isActive === false ? link : byId.get(orderDraft[position++].id) ?? link);
    reorderMutation.mutate(merged, { onSuccess: () => {
      setOrderDraft(null);
      toast.success("Ordem dos canais salva");
    } });
  }
  const savedLink = editor && editor !== "new" ? editor : null;
  const destinationHref = savedLink && isValidDestination(savedLink.url) ? normalizeLinkUrl(savedLink.url) : null;
  const webDestination = Boolean(destinationHref && /^https?:/i.test(destinationHref));
  return <AdminPage header={<AdminSectionTabs compact />}>
    <AdminPageContent width="wide">
      <section className="w-full min-w-0 max-w-2xl lg:max-w-5xl" aria-labelledby="channels-title">
        <LinksViewTabs active="channels" />
        <SiteCollectionToolbar
          heading={<h1 id="channels-title" className="sr-only lg:not-sr-only lg:m-0 lg:mb-1 lg:font-display lg:text-3xl lg:font-medium">Canais oficiais</h1>}
          status={reorderMutation.isPending ? "Salvando ordem…" : query.isLoading ? "Carregando canais…" : query.isError ? "Canais" : visibleCount + (visibleCount === 1 ? " canal visível" : " canais visíveis")}
          createLabel="Novo link" ready={query.isSuccess} busy={busy} modalOpen={editor !== null || deleteItem !== null}
          canReorder={visibleCount > 1} reordering={orderDraft !== null} orderChanged={orderChanged}
          onCreate={() => openEditor()} onReorder={() => setOrderDraft(visibleLinks)}
          onCancel={() => { setOrderDraft(null); reorderMutation.reset(); }} onConfirm={saveOrder}
        />
        {orderDraft && editor === null ? <UnsavedChanges dirty={orderChanged} /> : null}
        {reorderMutation.isError ? <AdminNotice className="mb-3">Não foi possível salvar toda a ordem. Confira a lista e tente novamente.</AdminNotice> : null}
        {query.isLoading ? <div role="status" aria-label="Carregando canais" className="grid gap-3">{[0, 1, 2].map(index => <PublicLinkCardSkeleton key={index} />)}</div> : query.isError ? (
          <QueryError title="Não foi possível carregar os canais" onRetry={() => query.refetch()} />
        ) : <div className="min-w-0 xl:grid xl:grid-cols-[minmax(0,1fr)_minmax(17rem,23rem)] xl:items-start xl:gap-8">
          <div className="min-w-0">
            {!visibleCount ? <p className="my-4 text-sm text-muted">{links.length ? "Nenhum canal visível no site." : "Adicione o primeiro canal da paróquia."}</p> : null}
            {links.length && !orderDraft ? <p className="mb-3 mt-0 text-sm text-muted sm:hidden">Toque em um canal para editar.</p> : null}
            {links.length ? <ChannelList disabled={busy} onEdit={openEditor} links={orderDraft ?? [...visibleLinks, ...hiddenLinks]} onReorder={orderDraft ? reorder : undefined} /> : null}
          </div>
          <button type="button" aria-expanded={showPreview} aria-controls="channels-public-preview"
            onClick={() => setShowPreview(open => !open)}
            className="mt-3 hidden min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-primary hover:bg-selection focus-visible:outline-2 focus-visible:outline-focus lg:inline-flex xl:hidden">
            <Eye size={17} aria-hidden="true" />{showPreview ? "Ocultar prévia" : "Ver prévia"}
          </button>
          <aside id="channels-public-preview" aria-labelledby="channels-preview-title"
            className={`hidden min-w-0 border-line pt-4 xl:block xl:border-l xl:pl-6 xl:pt-0 ${showPreview ? "lg:block" : ""}`}>
            <h2 id="channels-preview-title" className="m-0 text-base font-semibold">Prévia no site</h2>
            <p className="mb-3 mt-1 text-sm text-muted">Apenas os canais visíveis aparecem aqui.</p>
            {visibleCount ? <ul className="m-0 grid max-w-sm list-none gap-2 p-0">
              {(orderDraft ?? visibleLinks).map(link => <li key={link.id}><PublicLinkPreview link={link} /></li>)}
            </ul> : <p className="m-0 text-sm text-muted">Nenhum canal para exibir.</p>}
          </aside>
        </div>}
      </section>
    </AdminPageContent>
    <AdminFormDialog side open={editor !== null} eyebrow="" title={appearance ? "Aparência do canal" : editor === "new" ? channelType ? channelTypes[channelType].title : "Adicionar canal" : "Editar canal"}
      submitLabel={appearance ? "Concluir aparência" : editor === "new" ? "Criar canal" : "Salvar alterações"} pending={pending} dirty={dirty}
      submitDisabled={(editor === "new" && !channelType) || (!appearance && editor !== "new" && !dirty) || Boolean(imageUrlError(form.imageUrl))} onClose={() => { setEditor(null); setAppearance(false); }}
      onSubmit={event => { if (appearance) { event.preventDefault(); setAppearance(false); } else void submit(event).catch(() => undefined); }}>
      <SaveNotice resource="canal" error={saveError} />
      {editor === "new" && !channelType ? <ChannelTypeSelector onSelect={type => {
        const config = channelTypes[type];
        setChannelType(type);
        setForm({ ...form, title: config.label, iconKey: config.icon, colorKey: config.color });
      }} /> : <AdminChannelFields form={form} type={channelType} appearance={appearance} setAppearance={setAppearance} onChange={next => {
        if (next.url !== form.url) setValidationError(undefined);
        setForm(next);
      }} validationError={validationError} />}
      {savedLink && !appearance ? <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2">
        {destinationHref ? (
          <a href={destinationHref} target={webDestination ? "_blank" : undefined} rel={webDestination ? "noopener noreferrer" : undefined}
            aria-label={webDestination ? "Abrir destino (nova aba)" : undefined}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-primary hover:bg-selection">
            <ExternalLink size={16} aria-hidden="true" />Abrir destino
          </a>
        ) : null}
        <button type="button" onClick={() => { deleteMutation.reset(); setDeleteItem(savedLink); }}
          className="ml-auto inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-danger hover:bg-danger/10">
          <Trash2 size={16} aria-hidden="true" />Excluir canal
        </button>
      </div> : null}
    </AdminFormDialog>
    <DeleteDialog error={deleteMutation.error} open={Boolean(deleteItem)} title="Excluir canal?" description={deleteItem ? `“${deleteItem.title}” será removido definitivamente da gestão e do site público.` : ""} pending={deleteMutation.isPending} onClose={() => setDeleteItem(null)} onConfirm={() => { void confirmDelete().catch(() => undefined); }} />
  </AdminPage>;
}

const dragHandleClass = "grid h-11 flex-none touch-none place-items-center rounded-lg text-muted hover:bg-selection/35 hover:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus";

function DragHandle({ label, handleProps, onKeyDown, disabled = false }: { label: string; handleProps: { onPointerDown: (e: React.PointerEvent) => void; style: React.CSSProperties }; onKeyDown?: (event: React.KeyboardEvent<HTMLButtonElement>) => void; disabled?: boolean }) {
  return <button type="button" disabled={disabled} aria-label={`Arrastar ${label} para reordenar${onKeyDown ? ". Use as setas para cima ou para baixo." : ""}`} className={`${dragHandleClass} w-11`} onPointerDown={handleProps.onPointerDown} onKeyDown={onKeyDown} style={handleProps.style}><GripVertical size={18} aria-hidden="true" /></button>;
}

function BannerList({ banners, organizing, disabled, reordering, onEdit, onReorder }: { banners: PublicHomeBanner[]; organizing: boolean; disabled: boolean; reordering: boolean; onEdit: (item: PublicHomeBanner) => void; onReorder: (from: number, to: number) => void }) {
  const { handleProps, draggingIndex, overIndex } = useDragReorder(banners.length, (from, to) => { if (organizing && !disabled && !reordering) onReorder(from, to); }, "grid");
  return <>
    <div id="highlight-gallery" className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3" aria-label="Destaques publicados" aria-busy={reordering}>
      {banners.map((banner, index) => (
        <article key={banner.id} data-drag-item aria-label={banner.titulo} className={`flex w-full min-w-0 max-w-sm flex-col overflow-hidden rounded-2xl border bg-surface transition-colors motion-reduce:transition-none ${draggingIndex === index ? "border-primary bg-selection/40" : overIndex === index && draggingIndex !== null ? "border-primary ring-2 ring-focus/20" : "border-line"}`}>
          {organizing ? <header className="flex min-h-14 items-center gap-2 border-b border-line/60 bg-selection/30 px-2 py-1">
            <DragHandle disabled={disabled || reordering} label={`destaque ${banner.titulo}`} handleProps={handleProps(index)} onKeyDown={(event) => { if (event.key === "ArrowUp" && index > 0) { event.preventDefault(); onReorder(index, index - 1); } else if (event.key === "ArrowDown" && index < banners.length - 1) { event.preventDefault(); onReorder(index, index + 1); } }} />
            <span className="min-w-0 flex-1 text-sm font-semibold leading-5 text-ink">{index + 1}º destaque</span>
            <AdminActionMenu quiet label={banner.titulo} disabled={disabled || reordering} actions={[
              { label: 'Mover para cima', icon: ArrowUp, disabled: index === 0, onClick: () => onReorder(index, index - 1) },
              { label: 'Mover para baixo', icon: ArrowDown, disabled: index === banners.length - 1, onClick: () => onReorder(index, index + 1) },
            ]} />
          </header> : null}
          <div className="flex min-w-0 flex-1 flex-col"><HighlightContent banner={banner} variant="gallery" /></div>
          {!organizing ? <footer className="px-4 pb-3 pt-1">
            <button type="button" onClick={() => onEdit(banner)} disabled={disabled || reordering} aria-label={`Editar destaque ${banner.titulo}`} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold text-primary transition-colors hover:bg-selection motion-reduce:transition-none"><Pencil size={16} aria-hidden="true" />Editar</button>
          </footer> : null}
        </article>
      ))}
    </div>
    {reordering ? <p role="status" className="m-0 mt-3 flex items-center gap-2 text-sm text-muted"><LoaderCircle size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />Salvando ordem dos destaques…</p> : null}
  </>;
}

function HighlightCardsSkeleton() {
  return <div role="status" aria-label="Carregando destaques" className="grid gap-6 pt-4 sm:grid-cols-2 xl:grid-cols-3">{[0, 1].map(item => <div key={item} className="overflow-hidden rounded-2xl border border-line p-5" aria-hidden="true"><div className="animate-pulse motion-reduce:animate-none"><span className="block h-5 w-2/3 rounded bg-selection" /><span className="mt-4 block h-4 w-full rounded bg-selection" /><span className="mt-2 block h-4 w-4/5 rounded bg-selection" /></div><div className="mt-5 h-11 w-24 rounded-xl bg-selection/40" /></div>)}<span className="sr-only">Carregando destaques…</span></div>;
}

function ChannelList({ links, disabled, onEdit, onReorder }: {
  links: PublicLink[];
  disabled: boolean;
  onEdit: (item: PublicLink) => void;
  onReorder?: (from: number, to: number) => void;
}) {
  const { handleProps, draggingIndex, overIndex } = useDragReorder(links.length, (from, to) => onReorder?.(from, to));
  return <ul aria-label="Canais oficiais" className="m-0 list-none space-y-3 p-0 lg:space-y-0 lg:divide-y lg:divide-line lg:rounded-xl lg:border lg:border-line lg:bg-surface">
    {links.map((link, index) => {
      const hidden = link.isActive === false;
      const dragging = draggingIndex === index;
      const dropTarget = draggingIndex !== null && !dragging && overIndex === index;
      const dropLine = dropTarget ? (index < draggingIndex ? "before:top-0" : "before:bottom-0") : "";
      const href = normalizeLinkUrl(link.url);
      const opensNewTab = Boolean(href && /^https?:/i.test(href));
      const Icon = resolveLinkIcon(link);
      const color = resolveLinkColor(link);
      const destination = getLinkDestination(link.url);
      const summary = <span className="hidden min-h-14 min-w-0 items-center gap-3 px-3 py-2 lg:flex">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg" style={{ backgroundColor: `${color}18`, color }}>
          <Icon size={18} aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1 text-left">
          <span className="block truncate text-sm font-semibold text-ink" title={link.title}>{link.title}</span>
          {destination ? <span className="block truncate text-xs text-muted" title={destination}>{destination}</span> : null}
          {hidden ? <span className="flex items-center gap-1 text-xs text-muted"><EyeOff size={12} aria-hidden="true" />Oculto <span className="sr-only">no site</span></span> : null}
        </span>
        {!onReorder ? <Pencil size={16} aria-hidden="true" className="shrink-0 text-primary" /> : null}
      </span>;
      return <li key={link.id} data-drag-item className={`relative grid min-w-0 items-center gap-2 ${onReorder ? "grid-cols-[2.75rem_minmax(0,1fr)_2.75rem]" : "grid-cols-1"} ${dragging ? "bg-selection" : ""} ${dropTarget ? "bg-selection/30 before:absolute before:inset-x-0 before:h-0.5 before:bg-primary" : ""} ${dropLine}`}>
        {onReorder ? <DragHandle disabled={disabled || links.length < 2} label={`canal ${link.title}`} handleProps={handleProps(index)} onKeyDown={event => {
          if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
          event.preventDefault();
          onReorder(index, index + (event.key === "ArrowUp" ? -1 : 1));
        }} /> : null}
        <div className="flex min-w-0 items-center">
          <div className="min-w-0 flex-1">
            {hidden ? <span className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-muted lg:hidden"><EyeOff size={14} aria-hidden="true" />Oculto no site</span> : null}
            {onReorder ? <>
              <div className="lg:hidden"><PublicLinkPreview link={link} /></div>
              {summary}
            </> : <button type="button" disabled={disabled} onClick={() => onEdit(link)} aria-label={`Editar canal ${link.title}`}
              className="block w-full min-w-0 rounded-lg focus-visible:outline-2 focus-visible:outline-focus lg:hover:bg-selection/40 lg:disabled:opacity-60">
              <span className={`block lg:hidden ${hidden ? "opacity-90 grayscale" : ""}`}><PublicLinkPreview link={link} editing /></span>
              {summary}
            </button>}
          </div>
          {!onReorder && href ? <a href={href} target={opensNewTab ? "_blank" : undefined} rel={opensNewTab ? "noopener noreferrer" : undefined}
            aria-label={`Abrir destino de ${link.title}${opensNewTab ? " em nova aba" : ""}`} title="Abrir destino"
            className="mr-2 hidden size-10 shrink-0 place-items-center rounded-lg text-muted hover:bg-selection hover:text-primary focus-visible:outline-2 focus-visible:outline-focus lg:grid">
            <ExternalLink size={16} aria-hidden="true" />
          </a> : null}
        </div>
        {onReorder ? <div className="grid lg:[&>button]:h-7">
          <button type="button" aria-label={`Mover ${link.title} para cima`} disabled={disabled || index === 0}
            onClick={() => onReorder(index, index - 1)} className="grid size-11 place-items-center rounded-lg text-muted hover:bg-selection disabled:opacity-40">
            <ArrowUp size={17} aria-hidden="true" />
          </button>
          <button type="button" aria-label={`Mover ${link.title} para baixo`} disabled={disabled || index === links.length - 1}
            onClick={() => onReorder(index, index + 1)} className="grid size-11 place-items-center rounded-lg text-muted hover:bg-selection disabled:opacity-40">
            <ArrowDown size={17} aria-hidden="true" />
          </button>
        </div> : null}
      </li>;
    })}
  </ul>;
}

function CharCounter({ value, max }: { value: number; max: number }) {
  const over = value > max;
  return <span className={`text-sm font-semibold tabular-nums ${over ? "text-danger" : value > max * 0.85 ? "text-warning" : "text-muted"}`}>{value}/{max}</span>;
}

function BannerFields({ form, onChange, artworkPending, artworkError, onUploadArtwork, onResetArtwork }: {
  form: UpsertBannerRequest;
  onChange: (form: UpsertBannerRequest) => void;
  artworkPending: boolean;
  artworkError?: string;
  onUploadArtwork: (file: File) => void;
  onResetArtwork: () => void;
}) {
  const artwork = isBannerArtwork(form.bgImg);
  const visual = supportedHighlightVisual(form.visual);
  const linkError = getBannerUrlError(form.link);
  const imageError = getBannerUrlError(form.bgImg);
  const previewRef = useRef<HTMLHeadingElement>(null);
  const { startColor, endColor } = resolveHighlightBackground(form.bgColor);
  const setGradient = (start: string, end: string) => onChange({ ...form, bgColor: `linear-gradient(135deg, ${start}, ${end})` });
  const titleLength = form.titulo.length;
  const messageLength = (form.mensagem ?? "").length;
  const preview: PublicHomeBanner = { ...form, id: "preview", titulo: form.titulo.trim() || "Título do destaque", bgImg: imageError ? "" : form.bgImg, link: linkError ? "" : form.link };
  return <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-8">
    <div className="min-w-0 space-y-6">
      <section aria-labelledby="banner-content-title" className="grid gap-4">
        <div className="flex items-center justify-between gap-3">
          <h3 id="banner-content-title" className="m-0 text-base font-semibold">Conteúdo</h3>
          <button type="button" onClick={() => previewRef.current?.scrollIntoView({ block: "start" })} className="inline-flex min-h-11 flex-none items-center gap-2 rounded-xl px-3 text-sm font-semibold text-primary transition-colors hover:bg-selection focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary lg:hidden"><Eye size={17} aria-hidden="true" />Ver prévia</button>
        </div>
      <label className={labelClassName}>
        <span className="flex items-center justify-between">Título<CharCounter value={titleLength} max={BANNER_TITLE_MAX} /></span>
        <input required aria-label="Título" maxLength={BANNER_TITLE_MAX} value={form.titulo} onChange={(event) => onChange({ ...form, titulo: event.target.value })} className={fieldClassName} placeholder="O que deseja anunciar?" />
      </label>
      <label className={labelClassName}>
        <span className="flex items-center justify-between"><span>Mensagem <span className="font-normal text-muted">(opcional)</span></span><CharCounter value={messageLength} max={BANNER_MESSAGE_MAX} /></span>
        <textarea aria-label="Mensagem" maxLength={BANNER_MESSAGE_MAX} value={form.mensagem ?? ""} onChange={(event) => onChange({ ...form, mensagem: event.target.value })} className={`${fieldClassName} min-h-24 resize-y`} placeholder="Conte o essencial para quem verá o destaque" />
      </label>

        <label className={labelClassName}>Para onde o destaque leva <span className="font-normal text-muted">(opcional)</span><input type="text" inputMode="url" autoCapitalize="off" autoCorrect="off" value={form.link ?? ""} onChange={(event) => onChange({ ...form, link: event.target.value })} aria-invalid={Boolean(linkError)} aria-describedby={linkError ? "banner-link-error" : undefined} className={fieldClassName} placeholder="https://site.com/pagina" />{linkError ? <span id="banner-link-error" className="mt-1.5 block text-sm font-semibold text-danger">{linkError}</span> : null}</label>
        <details className="border-b border-line pb-3"><summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold">Opções da publicação</summary><div className="pt-2">      <fieldset className="m-0 border-0 p-0">
        <legend className={`${labelClassName} mb-1.5 p-0`}>Tipo</legend>
        <div className="flex flex-wrap gap-2">{BANNER_TYPE_OPTIONS.map((option) => {
          const active = (form.tipo ?? "aviso") === option.value;
          return <button key={option.value} type="button" aria-pressed={active} onClick={() => onChange({ ...form, tipo: option.value })} className={`inline-flex min-h-11 items-center rounded-xl border px-3.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus ${active ? "border-line bg-primary text-white" : "border-line bg-surface text-ink hover:bg-selection/35"}`}>{option.label}</button>;
        })}</div>
      </fieldset>
</div></details>
      </section>
      <section aria-labelledby="banner-appearance-title" className="grid gap-4">
        <h3 id="banner-appearance-title" className="m-0 text-base font-semibold">Aparência</h3>
        <div className="grid gap-2 rounded-xl border border-line p-3">
          <label className={labelClassName}>
            {artwork ? "Substituir arte pronta" : "Enviar arte pronta"}
            <input type="file" accept={bannerArtworkTypes.join(",")} disabled={artworkPending}
              aria-describedby="banner-artwork-help"
              className={`${fieldClassName} file:mr-3 file:rounded-lg file:border-0 file:bg-selection file:px-3 file:py-1.5 file:font-semibold file:text-primary`}
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = "";
                if (file) onUploadArtwork(file);
              }} />
          </label>
          <p id="banner-artwork-help" className="m-0 text-sm text-muted">
            Recomendamos <strong className="font-semibold text-ink">1200 × 675 px (16:9)</strong>. Outras proporções são aceitas e a arte aparece inteira.
            Arquivos JPG, PNG ou WebP de até 4 MB. Inclua na mensagem as informações essenciais da imagem.
          </p>
          {artworkPending ? <p role="status" className="m-0 text-sm text-muted">Enviando arte…</p> : null}
          {artworkError ? <p role="alert" className="m-0 text-sm font-semibold text-danger">{artworkError}</p> : null}
          {artwork ? <fieldset className="m-0 border-0 p-0">
            <legend className={labelClassName}>Texto abaixo da arte</legend>
            {([
              ["showTitle", "Exibir título"],
              ["showMessage", "Exibir descrição"],
            ] as const).map(([field, label]) => (
              <label key={field} className="flex min-h-11 items-center gap-2 text-sm text-ink">
                <input type="checkbox" className="size-4 accent-primary" checked={visual?.artwork?.[field] !== false}
                  onChange={(event) => onChange({
                    ...form,
                    visual: { ...(visual ?? { version: 1, model: "institutional" }), artwork: { ...visual?.artwork, [field]: event.target.checked } },
                  })} />
                {label}
              </label>
            ))}
          </fieldset> : null}
          {artwork ? <button type="button" disabled={artworkPending} className="min-h-11 w-fit rounded-lg px-2 text-sm font-semibold text-primary hover:bg-selection focus-visible:outline-2 focus-visible:outline-focus"
            onClick={() => { onResetArtwork(); onChange({ ...form, bgImg: "" }); }}>Remover arte pronta</button> : null}
        </div>
        {!artwork ? <>
        <label className={labelClassName}>URL da imagem <span className="font-normal text-muted">(opcional)</span><input type="text" inputMode="url" autoCapitalize="off" autoCorrect="off" value={form.bgImg ?? ""} onChange={(event) => onChange({ ...form, bgImg: event.target.value })} aria-invalid={Boolean(imageError)} aria-describedby={imageError ? "banner-image-error" : "banner-image-help"} className={fieldClassName} placeholder="https://site.com/imagem.jpg" />{imageError ? <span id="banner-image-error" className="mt-1.5 block text-sm font-semibold text-danger">{imageError}</span> : <span id="banner-image-help" className="mt-1.5 block text-sm leading-5 text-muted">Cole o endereço público da imagem, começando com http:// ou https://. O degradê escolhido aparece junto à foto.</span>}</label>
        <BannerVisualEditor visual={visual} image={preview.bgImg}
          onChange={(visual) => onChange({ ...form, visual })} legacyColors={<>
      <fieldset className="m-0 border-0 p-0">
        <legend className={`${labelClassName} mb-1.5 p-0`}>Paletas do degradê</legend>
        <div className="flex flex-wrap gap-2">{BANNER_COLOR_OPTIONS.map((option) => {
          const active = (form.bgColor ?? "") === option.value;
          return <button key={option.label} type="button" aria-pressed={active} onClick={() => onChange({ ...form, bgColor: option.value })} className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${active ? "border-primary bg-selection/40 text-primary" : "border-line bg-surface text-ink hover:bg-selection/30"}`}><span aria-hidden="true" className="h-5 w-5 flex-none rounded-full border border-black/10" style={{ background: option.gradient }} />{option.label}{active ? <Check size={15} aria-hidden="true" /> : null}</button>;
        })}</div>
      </fieldset>
      <details className="rounded-xl border border-line px-3">
        <summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-focus">Degradê personalizado</summary>
        <div className="grid grid-cols-2 gap-3 pb-3">
          <label className={labelClassName}>Cor inicial
            <input type="color" value={startColor} onChange={(event) => setGradient(event.target.value, endColor)}
              className="mt-1 block h-11 w-full cursor-pointer rounded-lg border border-control-border bg-surface p-1 focus-visible:outline-2 focus-visible:outline-focus" />
          </label>
          <label className={labelClassName}>Cor final
            <input type="color" value={endColor} onChange={(event) => setGradient(startColor, event.target.value)}
              className="mt-1 block h-11 w-full cursor-pointer rounded-lg border border-control-border bg-surface p-1 focus-visible:outline-2 focus-visible:outline-focus" />
          </label>
        </div>
      </details>
        </>} />
        </> : null}
      </section>
    </div>
    <BannerPreview banner={preview} titleRef={previewRef} />
  </div>;
}

const DeleteDialog = AdminConfirmDialog;
function QueryError({ title, onRetry, compact = false }: { title: string; onRetry: () => void; compact?: boolean }) { return <div className={`${compact ? "border-t border-line" : "border-y border-line bg-surface md:rounded-2xl md:border"} px-4 py-10 text-center`}><p className="m-0 text-sm font-bold text-ink">{title}</p><p className="m-0 mt-1 text-sm text-muted">Tente novamente em instantes.</p><button type="button" onClick={onRetry} className="mt-4 inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white"><RefreshCw size={14} /> Tentar novamente</button></div>; }
function EmptyResource({ icon, title, description }: { icon: ReactNode; title: string; description: string }) { return <div className="border-t border-line px-5 py-10 text-center"><span className="mx-auto grid h-11 w-11 place-items-center rounded-xl bg-selection/40 text-muted">{icon}</span><p className="m-0 mt-3 text-sm font-bold">{title}</p><p className="mx-auto mb-0 mt-1 max-w-md text-sm leading-5 text-muted">{description}</p></div>; }
function HomeSkeleton() { return <div className="h-[38rem] animate-pulse rounded-2xl border border-line bg-surface" />; }
function SaveNotice({ error, resource }: { error: Error | null; resource: "canal" | "destaque" }) {
  if (!error) return null;
  if ("code" in error && error.code === "PLAN_LIMIT") {
    return <AdminNotice className="mb-4">{error.message} <Link to="/#planos" className="font-semibold underline">Ver opções de plano</Link></AdminNotice>;
  }
  return <AdminNotice className="mb-4">Não foi possível salvar o {resource}. Seus dados foram mantidos. Tente novamente.</AdminNotice>;
}
function bannerRequest(item: PublicHomeBanner, order: number): UpsertBannerRequest { return { tipo: item.tipo, titulo: item.titulo, mensagem: item.mensagem, link: item.link, bgImg: item.bgImg, bgColor: item.bgColor, visual: supportedHighlightVisual(item.visual), order }; }
function getBannerUrlError(value?: string | null) { if (!value?.trim()) return undefined; try { return ["http:", "https:"].includes(new URL(value.trim()).protocol) ? undefined : "Use um endereço que comece com https:// ou http://."; } catch { return "Use um endereço completo, começando com https:// ou http://."; } }
function isValidDestination(value: string) {
  const normalized = normalizeLinkUrl(value);
  if (!normalized || /[\s\\\p{Cc}]/u.test(normalized)) return false;
  if (/^mailto:/i.test(normalized)) return /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(normalized.slice(7).split("?")[0]);
  if (/^tel:/i.test(normalized)) return /^\+?\d{7,15}$/.test(normalized.slice(4).replace(/[ ().-]/g, ""));
  try {
    const url = new URL(normalized);
    return (url.protocol === "http:" || url.protocol === "https:") && Boolean(url.hostname) && !url.username && !url.password;
  } catch { return false; }
}
function moveInArray<T>(list: T[], from: number, to: number): T[] { const next = [...list]; const [moved] = next.splice(from, 1); next.splice(to, 0, moved); return next; }
