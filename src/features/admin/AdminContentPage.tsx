import { recordCreation } from "./dashboard/activation";
import { toast } from "sonner";
import { AdminNotice } from "./AdminNotice";
import { useAdminDraft } from "./useAdminDraft";
import { updateTenantFields } from "./updateTenantFields";
import { DiscardChangesDialog, UnsavedChanges } from "./UnsavedChanges";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, ArrowUpDown, Check, ExternalLink, Eye, EyeOff, GripVertical, Image, LoaderCircle, Pencil, Search, Sparkles, Type } from "lucide-react";
import { AdminConfirmDialog } from "./AdminConfirmDialog";
import { useDragReorder } from "./useDragReorder";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { bannerArtworkTypes, isBannerArtwork, uploadBannerArtwork } from "../../shared/api/bannerArtwork";
import { createTenantBanner, deleteTenantBanner, getAdminTenantBanners, reorderTenantBanners, updateTenantBanner, type PublicHomeBanner, type UpsertBannerRequest } from "../../shared/api/banners";
import { createTenantLink, deleteTenantLink, getAdminTenantLinks, reorderTenantLinks, updateTenantLink, type PublicLink, type UpsertLinkRequest } from "../../shared/api/links";
import { getTenant, type HomeHeaderConfig } from "../../shared/api/tenants";
import { LinksAppearancePage } from "./LinksAppearancePage";
import { LinksViewTabs } from "./LinksViewTabs";
import { linkRequest } from "./linkRequest";
import { imageUrlError } from "../../shared/api/linksPage";
import { HomeCoverEditor } from "./HomeCoverEditor";
import { BannerCanvas, BannerPreview, BannerVisualEditor } from './BannerVisualEditor';
import { supportedHighlightVisual } from '../home/highlightDesign';
import { AdminChoiceGroup } from './AdminChoiceGroup';
import { buttonClasses, fieldClasses } from '../../shared/styles/controls';
import { DEFAULT_HIGHLIGHT_BACKGROUND, resolveHighlightBackground } from "../home/highlightBackground";
import { PublicLinkPreview } from "../links/PublicLinkCard";
import { normalizeLinkUrl } from "../links/linkPresentation";
import { channelTypes, channelDestination, type ChannelType } from "./channelTypes";
import { ChannelTypeSelector } from "./ChannelTypeSelector";
import { SiteCollectionToolbar } from "./SiteCollectionToolbar";
import { useCommercialStatus } from "./dashboard/useCommercialStatus";
import { freemiumEnabled } from "../../shared/launchMode";
import { AdminChannelFields } from "./AdminChannelFields";
import { AdminCreateAction } from "./AdminCreateAction";
import { AdminFormDialog } from "./AdminFormDialog";
import { fieldClassName, labelClassName } from "./AdminFormStyles";
import { AdminPage, AdminPageContent } from "./AdminPage";
import { AdminSaveBar } from "./AdminSaveBar";
import { AdminSectionTabs } from "./AdminSectionTabs";
import { AdminEmptyState, AdminErrorState, AdminLoadingState } from "./AdminStates";
import { AdminSwitch } from "./AdminSwitch";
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
type HighlightFilter = "all" | "published" | "draft";

const BANNER_FORMATS = [
  { value: "composition", label: "Montar destaque", description: "Texto, cores e foto", icon: Type },
  { value: "artwork", label: "Usar arte pronta", description: "Imagem criada por você", icon: Image },
] as const;

const BANNER_COLOR_OPTIONS = [
  { value: "", label: "Padrão (âmbar)", gradient: DEFAULT_HIGHLIGHT_BACKGROUND },
  { value: "linear-gradient(135deg, #be123c, #7f1d1d)", label: "Vermelho", gradient: "linear-gradient(135deg, #be123c, #7f1d1d)" },
  { value: "linear-gradient(135deg, #0369a1, #164e63)", label: "Azul", gradient: "linear-gradient(135deg, #0369a1, #164e63)" },
  { value: "linear-gradient(135deg, #0f766e, #134e4a)", label: "Verde", gradient: "linear-gradient(135deg, #0f766e, #134e4a)" },
  { value: "linear-gradient(135deg, #6d28d9, #4c1d95)", label: "Roxo", gradient: "linear-gradient(135deg, #6d28d9, #4c1d95)" },
  { value: "linear-gradient(135deg, #475569, #1f2937)", label: "Grafite", gradient: "linear-gradient(135deg, #475569, #1f2937)" },
] as const;


export function AdminHomePage() {
  const { tenantSlug = "" } = useParams();
  return <AppearancePage key={tenantSlug} tenantSlug={tenantSlug} />;
}

function AppearancePage({ tenantSlug }: { tenantSlug: string }) {
  const theme = useParishTheme(tenantSlug);
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ["tenant", tenantSlug], queryFn: () => getTenant(tenantSlug), enabled: Boolean(tenantSlug), retry: false, refetchOnWindowFocus: false });
  const serverHeader = useMemo<HomeHeaderConfig | undefined>(() => query.data ? (query.data.homeHeader ?? {}) : undefined, [query.data]);
  const { value: header, baseline, setValue: setHeader, dirty, commit } = useAdminDraft<HomeHeaderConfig>({}, serverHeader);
  const { value: themeDraft, setValue: setThemeDraft, dirty: themeDirty, commit: commitTheme } = useAdminDraft<ParishTheme>(defaultTheme, theme.data?.theme);
  const parsedTheme = normalizeThemeColors(themeDraft);
  const themeInvalid = !parsedTheme || Object.values(themeErrors(parsedTheme)).some(Boolean);
  const [saved, setSaved] = useState(false);
  const [appliedColors, setAppliedColors] = useState<"browser" | "shared" | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const imageUrlError = getBannerUrlError(header.imageUrl);
  const invalid = (themeDirty && themeInvalid) || (dirty && Boolean(imageUrlError));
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
        ...(JSON.stringify(header) !== JSON.stringify(baseline) ? { homeHeader: { ...header, imageUrl: header.imageUrl?.trim() } } : {}),
      }).catch((cause: unknown) => {
        throw new Error("Não foi possível atualizar a aparência da página inicial. As alterações pendentes foram mantidas.", { cause });
      });
      const message = colors === "browser" ? "Aparência salva. Cores salvas neste navegador." : "Aparência salva";
      return { tenant, message };
    },
    onSuccess: ({ tenant, message }) => {
      commit(tenant.homeHeader ?? {});
      queryClient.setQueryData(["tenant", tenantSlug], tenant);
      setAppliedColors(null);
      setSaved(true);
      toast.success(message, { duration: 2000 });
      void queryClient.invalidateQueries({ queryKey: ["tenant", tenantSlug] });
    },
  });
  const appliedColorsMessage = appliedColors === "browser" ? "As cores foram salvas neste navegador." : "As cores foram aplicadas.";
  const updateHeader = (value: HomeHeaderConfig) => { setHeader(value); setSaved(false); mutation.reset(); };
  return <AdminPage className="bg-canvas max-w-full overflow-x-clip" header={<AdminSectionTabs compact />}>
    <h1 className="sr-only">Aparência do portal</h1>
    <AdminPageContent width="wide" className="admin-save-content max-w-none gap-4 px-3 pt-3 pb-24 sm:px-6 sm:pt-5 md:px-6 lg:pb-12 xl:px-8">
      <UnsavedChanges dirty={dirty || themeDirty} />
      {query.isLoading || theme.isPending ? <AdminLoadingState label="Carregando aparência do portal…" variant="form" /> : theme.isError ? <AdminErrorState title="Não foi possível carregar o tema" onRetry={() => theme.refetch()} /> : query.isError || !query.data ? <AdminErrorState title="Não foi possível carregar a página inicial" onRetry={() => query.refetch()} /> :
        <form noValidate className="mx-auto grid w-full max-w-6xl min-w-0 gap-5" onSubmit={event => {
          event.preventDefault();
          if ((dirty || themeDirty) && !invalid && !mutation.isPending) mutation.mutate();
        }}>
          <HomeCoverEditor
            tenantSlug={tenantSlug}
            tenant={query.data}
            header={header}
            onChange={updateHeader}
            pending={mutation.isPending}
            urlError={imageUrlError}
            colorsInvalid={themeInvalid}
            previewStyle={themeTokens(themeInvalid ? theme.data.theme : themeDraft) as CSSProperties}
            colors={<ThemeEditor draft={themeDraft} savedTheme={theme.data.theme} change={value => {
              setThemeDraft(value);
              setSaved(false);
              mutation.reset();
            }} pending={mutation.isPending} shared={theme.data.storage !== "browser"} />}
          />
          <AdminSaveBar
            dirty={dirty || themeDirty}
            pending={mutation.isPending}
            invalid={invalid && (dirty || themeDirty)}
            saved={saved}
            error={mutation.error}
            successMessage={mutation.data?.message}
            errorMessage={mutation.error && appliedColors ? `${appliedColorsMessage} ${mutation.error.message}` : mutation.error?.message}
            label={mutation.isError ? "Tentar novamente" : "Salvar alterações"}
            onDiscard={() => setConfirmDiscard(true)}
          />
          {confirmDiscard ? <DiscardChangesDialog confirmLabel="Descartar alterações" description="Seu rascunho será substituído pelas configurações salvas." onStay={() => setConfirmDiscard(false)} onLeave={() => {
            if (serverHeader) commit(serverHeader);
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
  return <HighlightsManager key={tenantSlug} tenantSlug={tenantSlug} />;
}

function HighlightsManager({ tenantSlug }: { tenantSlug: string }) {
  const commercial = useCommercialStatus(tenantSlug);
  const limit = commercial.data?.limits.highlights;
  const blocked = limit === 0;
  const [params, setParams] = useSearchParams();
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ["admin", "banners", tenantSlug], queryFn: () => getAdminTenantBanners(tenantSlug), enabled: Boolean(tenantSlug), retry: false });
  const banners = useMemo(() => [...(query.data ?? [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)), [query.data]);
  const publishedCount = banners.filter(banner => banner.isActive !== false).length;
  const atLimit = limit != null && banners.length >= limit;
  const canCreate = (!freemiumEnabled || commercial.isSuccess) && !atLimit;
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<HighlightFilter>("all");
  const normalize = (value: string) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("pt-BR");
  const filtered = banners.filter(banner => (filter === "all" || (filter === "published") === (banner.isActive !== false)) && normalize(`${banner.titulo} ${banner.mensagem ?? ""}`).includes(normalize(search.trim())));
  const titleRef = useRef<HTMLInputElement>(null);
  const [editor, setEditor] = useState<PublicHomeBanner | "new" | null>(null);
  const [createStep, setCreateStep] = useState<"content" | "visual">("content");
  const [form, setForm] = useState<UpsertBannerRequest>(emptyBanner);
  const [initialForm, setInitialForm] = useState<UpsertBannerRequest>(emptyBanner);
  const [orderDraft, setOrderDraft] = useState<PublicHomeBanner[] | null>(null);
  const organizing = orderDraft !== null;
  const orderChanged = Boolean(orderDraft?.some((banner, index) => banner.id !== banners[index]?.id));
  const [deleteItem, setDeleteItem] = useState<PublicHomeBanner | null>(null);
  const adminKey = ["admin", "banners", tenantSlug];
  const refresh = async () => Promise.all([queryClient.invalidateQueries({ queryKey: adminKey }), queryClient.invalidateQueries({ queryKey: ["banners", tenantSlug] }), queryClient.invalidateQueries({ queryKey: ["commercial", tenantSlug] })]);
  const artworkUpload = useMutation({
    mutationFn: (file: File) => uploadBannerArtwork(tenantSlug, file),
    onSuccess: (url) => setForm(current => ({ ...current, bgImg: url })),
  });
  const createMutation = useMutation({ mutationFn: (input: UpsertBannerRequest) => createTenantBanner(tenantSlug, input), onSuccess: refresh });
  const updateMutation = useMutation({ mutationFn: ({ id, input }: { id: string; input: Partial<UpsertBannerRequest> }) => updateTenantBanner(tenantSlug, id, input), onSuccess: refresh });
  const deleteMutation = useMutation({ mutationFn: (id: string) => deleteTenantBanner(tenantSlug, id), onSuccess: refresh });
  const reorderMutation = useMutation({
    mutationFn: (reordered: PublicHomeBanner[]) => reorderTenantBanners(tenantSlug, reordered),
    onMutate: async (reordered) => {
      await queryClient.cancelQueries({ queryKey: adminKey });
      const previous = queryClient.getQueryData<PublicHomeBanner[]>(adminKey);
      queryClient.setQueryData<PublicHomeBanner[]>(adminKey, reordered.map((banner, position) => ({ ...banner, order: position })));
      return { previous };
    },
    onError: (_error, _variables, context) => { if (context?.previous) queryClient.setQueryData(adminKey, context.previous); },
    onSettled: refresh,
  });
  const pending = createMutation.isPending || updateMutation.isPending || deleteMutation.isPending;
  function openEditor(item?: PublicHomeBanner) { artworkUpload.reset(); setOrderDraft(null); setCreateStep("content"); const next = item ? bannerRequest(item, item.order ?? 0) : { ...emptyBanner, order: Math.max(-1, ...banners.map(banner => banner.order ?? 0)) + 1 }; createMutation.reset(); updateMutation.reset(); deleteMutation.reset(); reorderMutation.reset(); setForm(next); setInitialForm(next); setEditor(item ?? "new"); }
  useEffect(() => {
    const highlight = params.get("highlight");
    if (!query.isSuccess || (params.get("action") !== "new" && !highlight)) return;
    if (highlight) {
      const item = banners.find(banner => banner.id === highlight);
      if (item) { const nextForm = bannerRequest(item, item.order ?? 0); setForm(nextForm); setInitialForm(nextForm); setCreateStep("content"); setEditor(item); }
      else toast.error("Este destaque não está mais disponível.");
      const next = new URLSearchParams(params); next.delete("highlight"); setParams(next, { replace: true });
      return;
    }
    if (!canCreate && !atLimit) return;
    if (canCreate) {
      const nextForm = { ...emptyBanner, order: Math.max(-1, ...banners.map(item => item.order ?? 0)) + 1 };
      setForm(nextForm); setInitialForm(nextForm); setCreateStep("content"); setEditor("new");
    }
    const next = new URLSearchParams(params); next.delete("action"); setParams(next, { replace: true });
  }, [params, setParams, query.isSuccess, banners, atLimit, canCreate]);
  const existingPublished = editor !== null && editor !== "new" && editor.isActive !== false;
  const dirty = JSON.stringify(form) !== JSON.stringify(initialForm);
  function advanceCreateStep() {
    if (!form.titulo.trim()) {
      titleRef.current?.focus();
      titleRef.current?.reportValidity();
      return;
    }
    if (getBannerUrlError(form.link)) return;
    setCreateStep("visual");
  }
  async function save(active: boolean) {
    if (editor === null || pending || artworkUpload.isPending || !form.titulo.trim() || getBannerUrlError(form.link) || getBannerUrlError(form.bgImg)) return;
    if (editor === "new" && !canCreate || active && !existingPublished && blocked) return;
    const input = { ...form, titulo: form.titulo.trim(), isActive: existingPublished && active ? undefined : active };
    if (editor === "new") await createMutation.mutateAsync(input);
    else await updateMutation.mutateAsync({ id: editor.id, input });
    setEditor(null);
    setCreateStep("content");
    setSearch("");
    setFilter("all");
    if (active && !existingPublished) recordCreation(tenantSlug, commercial.data, "highlight");
    toast.success(active ? existingPublished ? "Destaque atualizado" : "Destaque publicado" : "Rascunho salvo", { duration: 2000 });
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (createStep === "content") {
      advanceCreateStep();
      return;
    }
    void save(true).catch(() => undefined);
  }
  function saveDraft() {
    if (form.titulo.trim() && !getBannerUrlError(form.link)) void save(false).catch(() => undefined);
    else titleRef.current?.form?.reportValidity();
  }
  function requestDelete(item: PublicHomeBanner) { deleteMutation.reset(); setDeleteItem(item); }
  function toggleVisibility(item: PublicHomeBanner) {
    const published = item.isActive !== false;
    if (!published && blocked) {
      openEditor(item);
      return;
    }
    updateMutation.mutate(
      { id: item.id, input: { isActive: !published } },
      {
        onSuccess: () => toast.success(published ? "Destaque ocultado do site" : "Destaque publicado", { duration: 2000 }),
        onError: () => toast.error(published ? "Não foi possível ocultar o destaque do site. Tente novamente." : "Não foi possível publicar o destaque. Tente novamente."),
      },
    );
  }
  async function confirmDelete() { if (!deleteItem) return; await deleteMutation.mutateAsync(deleteItem.id); setDeleteItem(null); setEditor(null); toast.success("Destaque excluído", { duration: 2000 }); }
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
        toast.success("Ordem dos destaques salva", { duration: 2000 });
      },
    });
  }
  const draftCount = banners.length - publishedCount;
  const showFilters = draftCount > 0 || filter !== "all";
  const showSearch = banners.length >= 4 || Boolean(search.trim());
  const carouselSummary = publishedCount === 0
    ? "Nenhum destaque no ar"
    : `${publishedCount} no carrossel`;
  return <AdminPage className="bg-canvas max-w-full overflow-x-clip" header={<AdminSectionTabs compact />}>
    <h1 className="sr-only">Destaques</h1>
    <AdminPageContent width="wide" className="max-w-none gap-4 px-3 pt-3 pb-20 sm:px-6 sm:pt-5 md:px-6 lg:pb-8 xl:px-8">
      <section aria-label="Lista de destaques" className="mx-auto grid w-full max-w-6xl min-w-0 gap-3.5">
        {query.isSuccess && !organizing ? (
          <div className="flex min-h-10 flex-wrap items-center justify-between gap-2">
            <p className="m-0 text-sm font-medium text-muted tabular-nums" aria-live="polite">
              {banners.length === 0 ? "Carrossel vazio" : carouselSummary}
            </p>
            <div className="flex items-center gap-2">
              {banners.length > 1 ? (
                <button
                  type="button"
                  disabled={busy}
                  className={`${buttonClasses.ghost.md} min-h-10 shrink-0 px-2.5 disabled:opacity-50 sm:px-3`}
                  onClick={() => setOrderDraft(banners)}
                >
                  <ArrowUpDown size={16} aria-hidden="true" />
                  Reordenar
                </button>
              ) : null}
              {canCreate ? (
                <AdminCreateAction
                  label="Novo destaque"
                  showMobileLabel
                  disabled={busy}
                  mobileHidden={editor !== null || deleteItem !== null}
                  onClick={() => openEditor()}
                />
              ) : null}
            </div>
          </div>
        ) : null}
        {query.isSuccess && limit != null && !blocked && <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-surface px-4 py-2.5 text-sm">
          <span><strong className="tabular-nums text-ink">{banners.length} de {limit}</strong> destaques utilizados <span className="text-muted">· Rascunhos também ocupam vagas.</span></span>
          {atLimit && <Link to="/#planos" className="font-semibold text-primary underline underline-offset-4">Ver planos</Link>}
          {atLimit && <p className="m-0 w-full text-sm text-muted">Você atingiu o limite do plano. Exclua um destaque ou altere seu plano para criar outro.</p>}
        </div>}
        {organizing ? <SiteCollectionToolbar
          status={reorderMutation.isPending ? "Salvando ordem…" : `${publishedCount} ${publishedCount === 1 ? "publicado" : "publicados"}${draftCount > 0 ? ` · ${draftCount} ${draftCount === 1 ? "rascunho" : "rascunhos"}` : ""}`}
          createLabel="Novo destaque" ready={query.isSuccess} busy={busy} modalOpen={editor !== null || deleteItem !== null}
          canReorder={query.isSuccess && banners.length > 1} reordering={organizing} orderChanged={orderChanged}
          onReorder={() => setOrderDraft(banners)}
          onCancel={() => { setOrderDraft(null); reorderMutation.reset(); }} onConfirm={saveOrder}
        /> : null}
        {blocked && banners.length > 0 && <p className="m-0 text-sm text-muted">Seu plano permite consultar destaques existentes. A publicação exige outro plano. <Link to="/#planos" className="font-semibold text-primary underline underline-offset-4">Ver planos</Link></p>}
        {commercial.isError && <AdminNotice>Não foi possível consultar o plano. <button type="button" className="min-h-11 font-semibold underline" onClick={() => void commercial.refetch()}>Tentar novamente</button></AdminNotice>}
        {organizing && editor === null ? <UnsavedChanges dirty={orderChanged} /> : null}
        {reorderMutation.isError ? <AdminNotice>Não foi possível salvar a ordem dos destaques. Confira a lista e tente novamente.</AdminNotice> : null}
        {query.isSuccess && banners.length > 0 && !organizing && (showFilters || showSearch) ? (
          <div className="flex min-w-0 flex-col gap-2.5 @3xl/admin:flex-row @3xl/admin:items-center @3xl/admin:justify-between">
            {showFilters ? (
              <div role="group" aria-label="Filtrar por publicação" className="flex min-w-0 flex-wrap items-center gap-1">
                {([
                  { value: "all", label: "Todos", count: banners.length },
                  { value: "published", label: "Publicados", count: publishedCount },
                  { value: "draft", label: "Rascunhos", count: draftCount },
                ] as const).map(({ value, label, count }) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={filter === value}
                    onClick={() => setFilter(value)}
                    className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-focus motion-reduce:transition-none ${filter === value ? "bg-selection text-primary" : "text-muted hover:bg-selection/50 hover:text-ink"}`}
                  >
                    {label}
                    <span className="tabular-nums font-medium">{count}</span>
                  </button>
                ))}
              </div>
            ) : null}
            {showSearch ? (
              <label className="relative block min-w-0 flex-1 @3xl/admin:max-w-sm">
                <span className="sr-only">Buscar destaque</span>
                <Search size={17} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  type="search"
                  value={search}
                  onChange={event => setSearch(event.target.value)}
                  placeholder="Buscar destaque"
                  className={`${fieldClasses.md} h-10 pl-10`}
                />
              </label>
            ) : null}
            <p role="status" className="sr-only">{filtered.length} {filtered.length === 1 ? "destaque encontrado" : "destaques encontrados"}</p>
          </div>
        ) : null}
        {organizing ? <p className="m-0 text-sm text-muted">Arraste ou use as setas para definir a ordem. Apenas os destaques publicados aparecem no carrossel.</p> : null}
        {query.isLoading ? <AdminLoadingState label="Carregando destaques…" variant="list" /> : query.isError ? (
          <AdminErrorState title="Não foi possível carregar os destaques" onRetry={() => query.refetch()} />
        ) : banners.length ? (
          (orderDraft ?? filtered).length ? <BannerList banners={orderDraft ?? filtered} organizing={organizing} disabled={pending} reordering={reorderMutation.isPending} onEdit={openEditor} onToggleVisibility={toggleVisibility} onReorder={reorder} /> : <AdminEmptyState icon={<Search size={21} />} title="Nenhum destaque encontrado" description="Tente outro termo ou estado de publicação." action={<button type="button" className={`${buttonClasses.ghost.md} mt-3`} onClick={() => { setSearch(""); setFilter("all"); }}>Limpar filtros</button>} />
        ) : (
          <AdminEmptyState icon={<Sparkles size={21} />} title={blocked ? "Destaques disponíveis nos planos pagos" : "Nenhum destaque publicado"} description={blocked ? "Conheça os planos para publicar os comunicados da paróquia." : "Crie o primeiro comunicado para exibi-lo no carrossel da página inicial."} action={blocked ? <Link to="/#planos" className={`${buttonClasses.primary.md} mt-4`}>Ver planos</Link> : undefined} />
        )}
      </section>
    </AdminPageContent>
    <AdminFormDialog
      wide={createStep === "visual"}
      open={editor !== null}
      eyebrow={editor === "new" ? "" : existingPublished ? "Publicado no site" : "Rascunho"}
      title={editor === "new" ? "Novo destaque" : "Editar destaque"}
      submitLabel={createStep === "content" ? "Continuar" : existingPublished ? "Salvar alterações" : "Publicar"}
      pending={pending || artworkUpload.isPending}
      dirty={dirty}
      contentKey={createStep}
      initialFocusRef={createStep === "content" ? titleRef : undefined}
      onBack={createStep === "visual" ? () => setCreateStep("content") : undefined}
      submitDisabled={
        createStep === "content"
          ? !form.titulo.trim() || Boolean(getBannerUrlError(form.link))
          : (existingPublished && !dirty) || (!existingPublished && blocked)
      }
      submitHint={createStep === "visual" ? (existingPublished && !dirty ? "Faça uma alteração para habilitar o salvamento." : blocked ? "A publicação exige outro plano." : undefined) : undefined}
      secondarySubmit={!existingPublished && createStep === "visual" ? { label: "Salvar rascunho", disabled: editor !== "new" && !dirty, onClick: saveDraft } : undefined}
      onClose={() => { setEditor(null); setCreateStep("content"); }}
      onSubmit={submit}
      onDelete={editor && editor !== "new" ? () => requestDelete(editor) : undefined}
    >
      <SaveNotice resource="destaque" error={createMutation.error || updateMutation.error} />
      <BannerFields
        guidedStep={createStep}
        titleRef={titleRef}
        form={form}
        onChange={setForm}
        artworkPending={artworkUpload.isPending}
        artworkError={artworkUpload.error?.message}
        onUploadArtwork={artworkUpload.mutate}
        onResetArtwork={artworkUpload.reset}
      />
    </AdminFormDialog>
    <DeleteDialog error={deleteMutation.error} open={Boolean(deleteItem)} title="Excluir destaque?" description={deleteItem ? deleteItem.isActive === false ? `O rascunho “${deleteItem.titulo}” será excluído.` : `“${deleteItem.titulo}” deixará de aparecer na página inicial.` : ""} pending={deleteMutation.isPending} onClose={() => setDeleteItem(null)} onConfirm={() => { void confirmDelete().catch(() => undefined); }} />
  </AdminPage>;
}

/** Canais oficiais tem duas visões: a lista de canais e a aparência da página pública de links. */
export function AdminChannelsPage() {
  const [params] = useSearchParams();
  return params.get("aba") === "aparencia" ? <LinksAppearancePage /> : <ChannelsManager />;
}

function ChannelsManager() {
  const navigate = useNavigate();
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
  const [linkStep, setLinkStep] = useState<"data" | "style">("data");
  const [editor, setEditor] = useState<PublicLink | "new" | null>(null);
  const [form, setForm] = useState<UpsertLinkRequest>(emptyLink);
  const [initialForm, setInitialForm] = useState<UpsertLinkRequest>(emptyLink);
  const [deleteItem, setDeleteItem] = useState<PublicLink | null>(null);
  const [validationError, setValidationError] = useState<string>();
  const refresh = async () => Promise.all([queryClient.invalidateQueries({ queryKey: ["admin", "links", tenantSlug] }), queryClient.invalidateQueries({ queryKey: ["commercial", tenantSlug] }), queryClient.invalidateQueries({ queryKey: ["links", tenantSlug] })]);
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
  function openEditor(item?: PublicLink) { const next = item ? linkRequest(item, item.order) : { ...emptyLink, order: Math.max(-1, ...links.map(link => link.order)) + 1 }; setChannelType(null); setLinkStep("data"); createMutation.reset(); updateMutation.reset(); deleteMutation.reset(); reorderMutation.reset(); setValidationError(undefined); setForm(next); setInitialForm(next); setEditor(item ?? "new"); }
  useEffect(() => {
    if (params.get("action") !== "new" || !query.isSuccess) return;
    const nextForm = { ...emptyLink, order: Math.max(-1, ...links.map(item => item.order)) + 1 }; setForm(nextForm); setInitialForm(nextForm);
    setChannelType(null); setLinkStep("data"); setValidationError(undefined);
    setEditor("new");
    const next = new URLSearchParams(params); next.delete("action"); setParams(next, { replace: true });
  }, [params, setParams, query.isSuccess, links]);
  function advanceLinkStep() {
    const url = channelDestination(channelType, form.url);
    if (!url || !isValidDestination(url)) {
      setValidationError("Informe um destino válido para este link.");
      return;
    }
    if (imageUrlError(form.imageUrl) || !form.title.trim()) return;
    setValidationError(undefined);
    setLinkStep("style");
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (editor === null) return;
    if (linkStep === "data") {
      advanceLinkStep();
      return;
    }
    const url = channelDestination(channelType, form.url);
    if (!url || !isValidDestination(url)) {
      setLinkStep("data");
      setValidationError("Informe um destino válido para este link.");
      return;
    }
    if (imageUrlError(form.imageUrl)) return;
    const input = { ...form, title: form.title.trim(), url, description: form.description?.trim() || null, imageUrl: form.imageUrl?.trim() || null };
    if (!input.title) return;
    setValidationError(undefined);
    if (editor === "new") await createMutation.mutateAsync(input);
    else await updateMutation.mutateAsync({ id: editor.id, input });
    if (editor === "new" && input.isActive !== false) {
      recordCreation(tenantSlug, queryClient.getQueryData(["commercial", tenantSlug]), "channel");
      if (params.get("inicio") === "canal") {
        flushSync(() => { setEditor(null); setLinkStep("data"); });
        toast.success("Canal adicionado. Revise sua página antes de publicar.");
        navigate(`/${tenantSlug}/admin`, { replace: true });
        return;
      }
    }
    setEditor(null);
    setLinkStep("data");
    toast.success(editor === "new" ? "Link criado" : (editor.isActive !== false) !== input.isActive ? input.isActive ? "Link exibido no site" : "Link ocultado do site" : "Link atualizado", { duration: 2000 });
  }
  function toggleVisibility(link: PublicLink) {
    const nextActive = link.isActive === false;
    updateMutation.mutate(
      { id: link.id, input: { ...linkRequest(link, link.order), isActive: nextActive } },
      {
        onSuccess: () => toast.success(nextActive ? "Link exibido no site" : "Link ocultado do site", { duration: 2000 }),
        onError: () => toast.error("Não foi possível atualizar a visibilidade do link."),
      },
    );
  }
  async function confirmDelete() { if (!deleteItem) return; await deleteMutation.mutateAsync(deleteItem.id); setDeleteItem(null); setEditor(null); toast.success("Link excluído", { duration: 2000 }); }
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
      toast.error("A lista mudou. Confira os links e reordene novamente.");
      return;
    }
    let position = 0;
    const byId = new Map(visible.map(link => [link.id, link]));
    const merged = links.map(link => link.isActive === false ? link : byId.get(orderDraft[position++].id) ?? link);
    reorderMutation.mutate(merged, { onSuccess: () => {
      setOrderDraft(null);
      toast.success("Ordem dos links salva", { duration: 2000 });
    } });
  }
  const savedLink = editor && editor !== "new" ? editor : null;
  const destinationHref = savedLink && isValidDestination(savedLink.url) ? normalizeLinkUrl(savedLink.url) : null;
  const webDestination = Boolean(destinationHref && /^https?:/i.test(destinationHref));
  const needsType = editor === "new" && !channelType;
  return <AdminPage className="bg-canvas max-w-full overflow-x-clip" header={<AdminSectionTabs compact />}>
    <h1 className="sr-only">Links</h1>
    <AdminPageContent width="wide" className="max-w-none gap-4 px-3 pt-3 pb-20 sm:px-6 sm:pt-5 md:px-6 lg:pb-8 xl:px-8">
      <section className="mx-auto grid w-full max-w-6xl min-w-0 gap-3.5" aria-label="Gerenciamento de links">
        <div className="flex min-h-10 flex-wrap items-center justify-between gap-2">
          <LinksViewTabs active="channels" />
          {!orderDraft && query.isSuccess ? (
            <div className="flex items-center gap-2">
              {visibleCount > 1 ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setOrderDraft(visibleLinks)}
                  className={`${buttonClasses.ghost.md} min-h-10 shrink-0 px-2.5 disabled:opacity-50 sm:px-3`}
                >
                  <ArrowUpDown size={16} aria-hidden="true" />
                  Reordenar
                </button>
              ) : null}
              <AdminCreateAction
                label="Novo link"
                showMobileLabel
                disabled={busy}
                mobileHidden={editor !== null || deleteItem !== null}
                onClick={() => openEditor()}
              />
            </div>
          ) : null}
        </div>
        {orderDraft ? <SiteCollectionToolbar
          status={reorderMutation.isPending ? "Salvando ordem…" : `${visibleCount} ${visibleCount === 1 ? "link visível" : "links visíveis"}`}
          createLabel="Novo link" ready={query.isSuccess} busy={busy} modalOpen={editor !== null || deleteItem !== null}
          canReorder={visibleCount > 1} reordering orderChanged={orderChanged}
          onReorder={() => setOrderDraft(visibleLinks)}
          onCancel={() => { setOrderDraft(null); reorderMutation.reset(); }} onConfirm={saveOrder}
        /> : null}
        {orderDraft && editor === null ? <UnsavedChanges dirty={orderChanged} /> : null}
        {reorderMutation.isError ? <AdminNotice>Não foi possível salvar toda a ordem. Confira a lista e tente novamente.</AdminNotice> : null}
        {query.isLoading ? <AdminLoadingState label="Carregando links…" variant="list" /> : query.isError ? (
          <AdminErrorState title="Não foi possível carregar os links" onRetry={() => query.refetch()} />
        ) : (
          <div className="min-w-0">
            {!visibleCount ? (
              <AdminEmptyState
                icon={<ExternalLink size={20} />}
                title={links.length ? "Nenhum link visível no site" : "Nenhum link cadastrado"}
                description={links.length ? "Ative a visibilidade de um link ou crie um novo." : "Adicione WhatsApp, Instagram, site ou outros links da paróquia."}
              />
            ) : null}
            {links.length ? (
              <ChannelList
                disabled={busy}
                onEdit={openEditor}
                onToggleVisibility={toggleVisibility}
                links={orderDraft ?? [...visibleLinks, ...hiddenLinks]}
                onReorder={orderDraft ? reorder : undefined}
              />
            ) : null}
          </div>
        )}
      </section>
    </AdminPageContent>
    <AdminFormDialog
      side
      open={editor !== null}
      eyebrow=""
      title={editor === "new" ? channelType ? channelTypes[channelType].title : "Novo link" : "Editar link"}
      submitLabel={needsType ? "Continuar" : linkStep === "data" ? "Continuar" : editor === "new" ? "Criar link" : "Salvar alterações"}
      pending={pending}
      dirty={dirty}
      contentKey={needsType ? "type" : linkStep}
      onBack={!needsType && linkStep === "style" ? () => setLinkStep("data") : undefined}
      submitDisabled={needsType || (linkStep === "data" ? !form.title.trim() || !form.url.trim() || Boolean(imageUrlError(form.imageUrl)) : editor !== "new" && !dirty)}
      onClose={() => { setEditor(null); setLinkStep("data"); }}
      onDelete={savedLink ? () => { deleteMutation.reset(); setDeleteItem(savedLink); } : undefined}
      onSubmit={event => { void submit(event).catch(() => undefined); }}
    >
      <SaveNotice resource="link" error={saveError} />
      {needsType ? (
        <ChannelTypeSelector onSelect={type => {
          const config = channelTypes[type];
          setChannelType(type);
          setLinkStep("data");
          setForm({ ...form, title: config.label, iconKey: config.icon, colorKey: config.color });
        }} />
      ) : (
        <AdminChannelFields
          form={form}
          type={channelType}
          step={linkStep}
          onChange={next => {
            if (next.url !== form.url) setValidationError(undefined);
            setForm(next);
          }}
          validationError={validationError}
        />
      )}
      {savedLink && linkStep === "data" && destinationHref ? (
        <div className="mt-4 border-t border-line/70 pt-2">
          <a
            href={destinationHref}
            target={webDestination ? "_blank" : undefined}
            rel={webDestination ? "noopener noreferrer" : undefined}
            aria-label={webDestination ? "Abrir destino (nova aba)" : undefined}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-primary hover:bg-selection"
          >
            <ExternalLink size={16} aria-hidden="true" />
            Abrir destino
          </a>
        </div>
      ) : null}
    </AdminFormDialog>
    <DeleteDialog error={deleteMutation.error} open={Boolean(deleteItem)} title="Excluir link?" description={deleteItem ? `“${deleteItem.title}” será removido definitivamente da gestão e do site público.` : ""} pending={deleteMutation.isPending} onClose={() => setDeleteItem(null)} onConfirm={() => { void confirmDelete().catch(() => undefined); }} />
  </AdminPage>;
}

const dragHandleClass = "grid h-11 flex-none touch-none place-items-center rounded-lg text-muted hover:bg-selection/35 hover:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus";

function DragHandle({ label, handleProps, onKeyDown, disabled = false }: { label: string; handleProps: { onPointerDown: (e: React.PointerEvent) => void; style: React.CSSProperties }; onKeyDown?: (event: React.KeyboardEvent<HTMLButtonElement>) => void; disabled?: boolean }) {
  return <button type="button" disabled={disabled} aria-label={`Arrastar ${label} para reordenar${onKeyDown ? ". Use as setas para cima ou para baixo." : ""}`} className={`${dragHandleClass} w-11`} onPointerDown={handleProps.onPointerDown} onKeyDown={onKeyDown} style={handleProps.style}><GripVertical size={18} aria-hidden="true" /></button>;
}

function BannerList({ banners, organizing, disabled, reordering, onEdit, onToggleVisibility, onReorder }: {
  banners: PublicHomeBanner[]; organizing: boolean; disabled: boolean; reordering: boolean;
  onEdit: (item: PublicHomeBanner) => void; onToggleVisibility: (item: PublicHomeBanner) => void; onReorder: (from: number, to: number) => void;
}) {
  const { handleProps, draggingIndex, overIndex } = useDragReorder(banners.length, (from, to) => { if (organizing && !disabled && !reordering) onReorder(from, to); });
  let publishedPosition = 0;
  return <div aria-label="Destaques cadastrados" aria-busy={reordering}>
    <div id="highlight-gallery" className="grid gap-4 md:grid-cols-2">
      {banners.map((banner, index) => {
        const published = banner.isActive !== false;
        if (published) publishedPosition += 1;
        const positionText = published ? `${publishedPosition}º no carrossel` : "Não exibido no site";
        return <article
          key={banner.id}
          data-drag-item
          aria-label={banner.titulo}
          className={`group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-colors motion-reduce:transition-none ${
            draggingIndex === index
              ? "bg-selection/50 ring-2 ring-primary/40"
              : overIndex === index && draggingIndex !== null
                ? "bg-selection/30 ring-2 ring-inset ring-focus/50"
                : "hover:border-primary/35"
          }`}
        >
          {organizing ? (
            <div className="p-2.5 pb-0">
              <div inert aria-hidden="true" className="overflow-hidden rounded-xl bg-canvas">
                <BannerCanvas width={480} banner={banner} />
              </div>
            </div>
          ) : (
            <button
              type="button"
              disabled={disabled || reordering}
              aria-label={`Editar destaque ${banner.titulo}`}
              onClick={() => onEdit(banner)}
              className="block w-full min-w-0 p-2.5 pb-0 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus disabled:opacity-60"
            >
              <div inert aria-hidden="true" className="overflow-hidden rounded-xl bg-canvas transition-transform group-hover:scale-[1.005] motion-reduce:transition-none">
                <BannerCanvas width={480} banner={banner} />
              </div>
            </button>
          )}

          <div className="flex min-h-14 flex-wrap items-center justify-between gap-2 px-3 py-2">
            <div className="flex min-w-0 items-center gap-2">
              {organizing ? (
                <DragHandle
                  disabled={disabled || reordering}
                  label={`destaque ${banner.titulo}`}
                  handleProps={handleProps(index)}
                  onKeyDown={event => {
                    if (["ArrowUp", "ArrowDown"].includes(event.key)) {
                      event.preventDefault();
                      onReorder(index, index + (event.key === "ArrowUp" ? -1 : 1));
                    }
                  }}
                />
              ) : null}
              <span className="min-w-0 truncate text-xs font-semibold tabular-nums text-muted">
                {organizing ? `${index + 1}ª posição` : positionText}
              </span>
              {organizing ? (
                <span className={`inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold leading-4 ${published ? "bg-selection text-primary" : "bg-canvas text-muted border border-line"}`}>
                  {published ? <Eye size={12} aria-hidden="true" /> : <EyeOff size={12} aria-hidden="true" />}{published ? "Publicado" : "Rascunho"}
                </span>
              ) : null}
            </div>

            {organizing ? (
              <div className="flex shrink-0 items-center">
                <button
                  type="button"
                  aria-label={`Mover ${banner.titulo} para cima`}
                  disabled={disabled || reordering || index === 0}
                  onClick={() => onReorder(index, index - 1)}
                  className="grid size-10 place-items-center rounded-xl text-muted hover:bg-selection disabled:opacity-40"
                >
                  <ArrowUp size={17} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={`Mover ${banner.titulo} para baixo`}
                  disabled={disabled || reordering || index === banners.length - 1}
                  onClick={() => onReorder(index, index + 1)}
                  className="grid size-10 place-items-center rounded-xl text-muted hover:bg-selection disabled:opacity-40"
                >
                  <ArrowDown size={17} aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  disabled={disabled || reordering}
                  aria-pressed={published}
                  aria-label={published ? `Ocultar ${banner.titulo} do site` : `Publicar ${banner.titulo} no site`}
                  onClick={() => onToggleVisibility(banner)}
                  className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-focus disabled:opacity-50 motion-reduce:transition-none ${
                    published
                      ? "border-primary/20 bg-selection text-primary hover:bg-selection/70"
                      : "border-line bg-canvas text-muted hover:border-primary/30 hover:text-ink"
                  }`}
                >
                  {published ? <Eye size={13} aria-hidden="true" /> : <EyeOff size={13} aria-hidden="true" />}
                  {published ? "Publicado" : "Rascunho"}
                </button>
                <button
                  type="button"
                  disabled={disabled || reordering}
                  aria-label={`Editar ${banner.titulo}`}
                  onClick={() => onEdit(banner)}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-ink transition-colors hover:bg-selection/55 hover:text-primary focus-visible:outline-2 focus-visible:outline-focus disabled:opacity-50 motion-reduce:transition-none"
                >
                  <Pencil size={13} aria-hidden="true" />
                  Editar
                </button>
              </div>
            )}
          </div>
        </article>;
      })}
    </div>
    {reordering ? <p role="status" className="m-0 mt-3 flex items-center gap-2 text-sm text-muted"><LoaderCircle size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />Salvando ordem dos destaques…</p> : null}
  </div>;
}

function ChannelList({ links, disabled, onEdit, onToggleVisibility, onReorder }: {
  links: PublicLink[];
  disabled: boolean;
  onEdit: (item: PublicLink) => void;
  onToggleVisibility: (item: PublicLink) => void;
  onReorder?: (from: number, to: number) => void;
}) {
  const { handleProps, draggingIndex, overIndex } = useDragReorder(links.length, (from, to) => onReorder?.(from, to));
  return <ul
    aria-label="Links cadastrados"
    className={onReorder
      ? "m-0 grid list-none gap-2.5 p-0"
      : "m-0 grid list-none gap-3 p-0 md:grid-cols-2"}
  >
    {links.map((link, index) => {
      const published = link.isActive !== false;
      const dragging = draggingIndex === index;
      const dropTarget = draggingIndex !== null && !dragging && overIndex === index;
      const dropLine = dropTarget ? (index < draggingIndex ? "before:top-0" : "before:bottom-0") : "";
      return <li
        key={link.id}
        data-drag-item
        className={`relative overflow-hidden rounded-2xl border bg-surface transition-colors motion-reduce:transition-none ${
          dragging ? "border-primary bg-selection/40" : published ? "border-line" : "border-dashed border-line/90"
        } ${dropTarget ? "before:absolute before:inset-x-0 before:h-0.5 before:bg-primary" : ""} ${dropLine}`}
      >
        <div className="flex min-w-0 items-center gap-2 p-2.5">
          {onReorder ? (
            <DragHandle
              disabled={disabled || links.length < 2}
              label={`link ${link.title}`}
              handleProps={handleProps(index)}
              onKeyDown={event => {
                if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
                event.preventDefault();
                onReorder(index, index + (event.key === "ArrowUp" ? -1 : 1));
              }}
            />
          ) : null}

          <div className={`min-w-0 flex-1 ${published ? "" : "opacity-65 grayscale-[0.45]"}`}>
            {onReorder ? (
              <PublicLinkPreview link={link} />
            ) : (
              <button
                type="button"
                disabled={disabled}
                onClick={() => onEdit(link)}
                aria-label={`Editar link ${link.title}`}
                className="block w-full rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-60"
              >
                <PublicLinkPreview link={link} />
              </button>
            )}
          </div>

          {onReorder ? (
            <div className="flex shrink-0 flex-col">
              <button
                type="button"
                aria-label={`Mover ${link.title} para cima`}
                disabled={disabled || index === 0}
                onClick={() => onReorder(index, index - 1)}
                className="grid size-9 place-items-center rounded-xl text-muted hover:bg-selection disabled:opacity-40"
              >
                <ArrowUp size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={`Mover ${link.title} para baixo`}
                disabled={disabled || index === links.length - 1}
                onClick={() => onReorder(index, index + 1)}
                className="grid size-9 place-items-center rounded-xl text-muted hover:bg-selection disabled:opacity-40"
              >
                <ArrowDown size={16} aria-hidden="true" />
              </button>
            </div>
          ) : null}
        </div>

        {!onReorder ? (
          <div className="flex items-center justify-between gap-2 border-t border-line/70 px-3 py-2">
            <button
              type="button"
              disabled={disabled}
              aria-pressed={published}
              aria-label={published ? `Ocultar ${link.title} do site` : `Exibir ${link.title} no site`}
              onClick={() => onToggleVisibility(link)}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-focus disabled:opacity-50 motion-reduce:transition-none ${
                published
                  ? "border-primary/20 bg-selection text-primary hover:bg-selection/70"
                  : "border-line bg-canvas text-muted hover:border-primary/30 hover:text-ink"
              }`}
            >
              {published ? <Eye size={13} aria-hidden="true" /> : <EyeOff size={13} aria-hidden="true" />}
              <span>{published ? "Visível" : "Oculto"}</span>
            </button>
            <button
              type="button"
              disabled={disabled}
              aria-label={`Editar ${link.title}`}
              onClick={() => onEdit(link)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-ink transition-colors hover:bg-selection/55 hover:text-primary focus-visible:outline-2 focus-visible:outline-focus disabled:opacity-50 motion-reduce:transition-none"
            >
              <Pencil size={13} aria-hidden="true" />
              <span>Editar</span>
            </button>
          </div>
        ) : null}
      </li>;
    })}
  </ul>;
}

function CharCounter({ value, max }: { value: number; max: number }) {
  const over = value > max;
  return <span className={`text-xs font-medium tabular-nums ${over ? "text-danger" : value > max * 0.85 ? "text-warning" : "text-muted"}`}>{value}/{max}</span>;
}

function BannerFields({ guidedStep, titleRef, form, onChange, artworkPending, artworkError, onUploadArtwork, onResetArtwork }: {
  guidedStep?: "content" | "visual";
  titleRef: React.RefObject<HTMLInputElement | null>;
  form: UpsertBannerRequest;
  onChange: (form: UpsertBannerRequest) => void;
  artworkPending: boolean;
  artworkError?: string;
  onUploadArtwork: (file: File) => void;
  onResetArtwork: () => void;
}) {
  const artwork = isBannerArtwork(form.bgImg);
  const [format, setFormat] = useState<"composition" | "artwork">(artwork ? "artwork" : "composition");
  const visual = supportedHighlightVisual(form.visual);
  const linkError = getBannerUrlError(form.link);
  const imageError = getBannerUrlError(form.bgImg);
  const contentRef = useRef<HTMLHeadingElement>(null);
  const appearanceRef = useRef<HTMLHeadingElement>(null);
  const previewRef = useRef<HTMLHeadingElement>(null);
  const { startColor, endColor } = resolveHighlightBackground(form.bgColor);
  const setGradient = (start: string, end: string) => onChange({ ...form, bgColor: `linear-gradient(135deg, ${start}, ${end})` });
  const titleLength = form.titulo.length;
  const messageLength = (form.mensagem ?? "").length;
  const preview: PublicHomeBanner = { ...form, id: "preview", titulo: form.titulo.trim() || "Título do destaque", bgImg: imageError ? "" : form.bgImg, link: linkError ? "" : form.link };
  const isGuided = guidedStep !== undefined;
  const showContent = !isGuided || guidedStep === "content";
  const showVisual = !isGuided || guidedStep === "visual";

  return <div className="min-w-0">
    {isGuided ? (
      <ol aria-label="Etapas do destaque" className="m-0 mb-5 flex list-none items-center gap-2 p-0 sm:gap-4">
        {([
          { id: "content", label: "Conteúdo" },
          { id: "visual", label: "Visual e prévia" },
        ] as const).map(({ id, label }, index) => {
          const complete = id === "content" && guidedStep === "visual";
          return (
            <li
              key={id}
              aria-current={guidedStep === id ? "step" : undefined}
              className={`flex min-w-0 items-center gap-2 text-sm font-semibold sm:gap-2.5 ${complete || guidedStep === id ? "text-primary" : "text-muted"} ${index === 0 ? "flex-1 after:h-px after:flex-1 after:content-['']" : ""} ${complete ? "after:bg-primary/50" : "after:bg-line"}`}
            >
              <span
                aria-hidden="true"
                className={`grid size-7 shrink-0 place-items-center rounded-full text-xs tabular-nums ${guidedStep === id ? "bg-primary text-white" : "bg-selection text-primary"}`}
              >
                {complete ? <Check size={15} /> : index + 1}
              </span>
              <span className="truncate">{label}</span>
              {complete ? <span className="sr-only">Concluída</span> : null}
            </li>
          );
        })}
      </ol>
    ) : (
      <nav aria-label="Seções do destaque" className="sticky -top-5 z-10 -mx-4 mb-5 flex items-center justify-between gap-1 border-b border-line/80 bg-surface/95 px-4 py-1.5 backdrop-blur-sm md:-top-6 md:-mx-6 md:justify-start md:gap-2 md:px-6">
        {([
          { label: "Conteúdo", ref: contentRef },
          { label: "Aparência", ref: appearanceRef },
          { label: "Ver prévia", ref: previewRef },
        ]).map(({ label, ref }) => <button key={label} type="button" onClick={() => {
          ref.current?.scrollIntoView({ block: "start" });
          ref.current?.focus({ preventScroll: true });
        }} className="min-h-10 rounded-xl px-3 text-sm font-semibold text-primary transition-colors hover:bg-selection focus-visible:outline-2 focus-visible:outline-focus motion-reduce:transition-none">{label}</button>)}
      </nav>
    )}
    <div className={isGuided && guidedStep === "content"
      ? "grid min-w-0 gap-5"
      : "grid min-w-0 gap-6 md:grid-cols-[minmax(0,1fr)_minmax(15rem,0.73fr)] lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-8"
    }>
      <section hidden={!showContent} aria-labelledby="banner-content-title" className="grid min-w-0 gap-4 md:col-start-1">
        <h3 ref={contentRef} id="banner-content-title" tabIndex={-1} className={isGuided ? "sr-only" : "m-0 scroll-mt-20 font-display text-xl font-medium text-ink"}>Conteúdo</h3>
      <label className={labelClassName}>
        <span className="flex items-center justify-between">Título<CharCounter value={titleLength} max={BANNER_TITLE_MAX} /></span>
        <input ref={titleRef} required aria-label="Título" maxLength={BANNER_TITLE_MAX} value={form.titulo} onChange={(event) => onChange({ ...form, titulo: event.target.value })} className={fieldClassName} placeholder="O que deseja anunciar?" />
      </label>
      <label className={labelClassName}>
        <span className="flex items-center justify-between"><span>Mensagem <span className="font-normal text-muted">(opcional)</span></span><CharCounter value={messageLength} max={BANNER_MESSAGE_MAX} /></span>
        <textarea aria-label="Mensagem" maxLength={BANNER_MESSAGE_MAX} value={form.mensagem ?? ""} onChange={(event) => onChange({ ...form, mensagem: event.target.value })} className={`${fieldClassName} min-h-24 resize-y`} placeholder="Conte o essencial para quem verá o destaque" />
      </label>

        <label className={labelClassName}>Para onde o destaque leva <span className="font-normal text-muted">(opcional)</span><input type="text" inputMode="url" autoCapitalize="off" autoCorrect="off" value={form.link ?? ""} onChange={(event) => onChange({ ...form, link: event.target.value })} aria-invalid={Boolean(linkError)} aria-describedby={linkError ? "banner-link-error" : undefined} className={fieldClassName} placeholder="https://site.com/pagina" />{linkError ? <span id="banner-link-error" className="mt-1.5 block text-sm font-semibold text-danger">{linkError}</span> : null}</label>
        <div className={isGuided ? "" : "border-b border-line/70 pb-5"}><AdminChoiceGroup legend="Tipo" value={form.tipo ?? "aviso"} options={BANNER_TYPE_OPTIONS} onChange={tipo => onChange({ ...form, tipo })} />
</div>
      </section>
      {showVisual ? <BannerPreview banner={preview} titleRef={previewRef} stickyMobile={isGuided} /> : null}
      <section hidden={!showVisual} aria-labelledby="banner-appearance-title" className="grid min-w-0 gap-4 md:col-start-1">
        <h3 ref={appearanceRef} id="banner-appearance-title" tabIndex={-1} className={isGuided ? "sr-only" : "m-0 scroll-mt-20 font-display text-xl font-medium text-ink"}>Aparência</h3>
        <AdminChoiceGroup legend="Formato" variant="cards" columns={2} value={artwork ? "artwork" : format} options={BANNER_FORMATS} onChange={value => {
          setFormat(value);
          if (value === "composition" && artwork) { onResetArtwork(); onChange({ ...form, bgImg: "" }); }
        }} />
        {artwork || format === "artwork" ? <div className="grid gap-2.5">
          <label className={labelClassName}>
            {artwork ? "Substituir arte pronta" : "Enviar arte pronta"}
            <input type="file" accept={bannerArtworkTypes.join(",")} disabled={artworkPending} required={!artwork}
              aria-describedby="banner-artwork-help"
              className={`${fieldClassName} text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-selection file:px-3 file:py-1.5 file:font-semibold file:text-primary`}
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = "";
                if (file) onUploadArtwork(file);
              }} />
          </label>
          <p id="banner-artwork-help" className="m-0 text-xs leading-5 text-muted">
            <strong className="font-semibold text-ink">JPG, PNG ou WebP · até 4 MB.</strong> Recomendamos 1200 × 675 px. A arte aparece inteira. Inclua as informações essenciais na mensagem.
          </p>
          {artworkPending ? <p role="status" className="m-0 text-sm text-muted">Enviando arte…</p> : null}
          {artworkError ? <p role="alert" className="m-0 text-sm font-semibold text-danger">{artworkError}</p> : null}
          {artwork ? <div className="flex items-center gap-3 rounded-xl border border-line/80 bg-canvas p-2.5"><img src={form.bgImg ?? undefined} alt="" className="h-14 w-24 rounded-lg bg-surface object-contain" /><span className="text-sm font-semibold text-primary"><Check size={16} className="mr-1 inline" aria-hidden="true" />Arte selecionada</span></div> : null}
          {artwork ? <fieldset className="m-0 border-0 p-0">
            <legend className={labelClassName}>Texto abaixo da arte</legend>
            {([
              ["showTitle", "Exibir título"],
              ["showMessage", "Exibir descrição"],
            ] as const).map(([field, label]) => (
              <AdminSwitch
                key={field}
                label={label}
                checked={visual?.artwork?.[field] !== false}
                onChange={(checked) => onChange({
                  ...form,
                  visual: { ...(visual ?? { version: 1, model: "institutional" }), artwork: { ...visual?.artwork, [field]: checked } },
                })}
              />
            ))}
          </fieldset> : null}
          {artwork ? <button type="button" disabled={artworkPending} className="min-h-11 w-fit rounded-lg px-2 text-sm font-semibold text-primary hover:bg-selection focus-visible:outline-2 focus-visible:outline-focus"
            onClick={() => { onResetArtwork(); onChange({ ...form, bgImg: "" }); setFormat("composition"); }}>Remover arte pronta</button> : null}
        </div> : <>
        <label className={labelClassName}>URL da imagem <span className="font-normal text-muted">(opcional)</span><input type="text" inputMode="url" autoCapitalize="off" autoCorrect="off" value={form.bgImg ?? ""} onChange={(event) => onChange({ ...form, bgImg: event.target.value })} aria-invalid={Boolean(imageError)} aria-describedby={imageError ? "banner-image-error" : "banner-image-help"} className={fieldClassName} placeholder="https://site.com/imagem.jpg" />{imageError ? <span id="banner-image-error" className="mt-1.5 block text-sm font-semibold text-danger">{imageError}</span> : <span id="banner-image-help" className="mt-1.5 block text-xs leading-5 text-muted">Cole o endereço público da imagem, começando com http:// ou https://. O degradê escolhido aparece junto à foto.</span>}</label>
        <BannerVisualEditor simplified={isGuided} visual={visual} image={preview.bgImg}
          onChange={(visual) => onChange({ ...form, visual })} legacyColors={<>
      <fieldset className="m-0 border-0 p-0">
        <legend className={`${labelClassName} mb-1.5 p-0`}>Paletas do degradê</legend>
        <div className="flex flex-wrap gap-2">{BANNER_COLOR_OPTIONS.map((option) => {
          const active = (form.bgColor ?? "") === option.value;
          return <button key={option.label} type="button" aria-pressed={active} onClick={() => onChange({ ...form, bgColor: option.value })} className={`inline-flex min-h-10 items-center gap-2 rounded-xl border px-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none ${active ? "border-primary bg-selection text-primary" : "border-line bg-surface text-ink hover:bg-selection/45"}`}><span aria-hidden="true" className="h-4 w-4 flex-none rounded-full border border-black/10" style={{ background: option.gradient }} />{option.label}{active ? <Check size={14} aria-hidden="true" /> : null}</button>;
        })}</div>
      </fieldset>
      <details className="rounded-xl border border-line/80 bg-canvas/40 px-3.5">
        <summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold text-ink focus-visible:outline-2 focus-visible:outline-focus">Degradê personalizado</summary>
        <div className="grid grid-cols-2 gap-3 pb-3.5">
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
        </>}
      </section>
    </div>
  </div>;
}

const DeleteDialog = AdminConfirmDialog;
function SaveNotice({ error, resource }: { error: Error | null; resource: "link" | "destaque" }) {
  if (!error) return null;
  if ("code" in error && error.code === "PLAN_LIMIT") {
    return <AdminNotice className="mb-4">{error.message} <Link to="/#planos" className="font-semibold underline">Ver opções de plano</Link></AdminNotice>;
  }
  return <AdminNotice className="mb-4">Não foi possível salvar o {resource}. Seus dados foram mantidos. Tente novamente.</AdminNotice>;
}
function bannerRequest(item: PublicHomeBanner, order: number): UpsertBannerRequest { return { tipo: item.tipo, titulo: item.titulo, mensagem: item.mensagem, link: item.link, bgImg: item.bgImg, bgColor: item.bgColor, visual: supportedHighlightVisual(item.visual), isActive: item.isActive !== false, order }; }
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
