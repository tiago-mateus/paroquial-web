import { recordCreation } from "./dashboard/activation";
import { toast } from "sonner";
import { AdminNotice } from "./AdminNotice";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Building2, Church, HousePlus, MapPin, Pencil, Plus, Scan, Search, UsersRound, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent, type CSSProperties } from "react";
import { flushSync } from "react-dom";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { createChurch, deleteChurch, getTenantChurches, hasValidChurchCoordinates, updateChurch, type PublicChurch, type UpsertChurchRequest } from "../../shared/api/churches";
import { ErrorState } from "../../shared/components/PageState";
import { buttonClasses } from "../../shared/styles/controls";
import { ContextualUpsellCard } from "../subscription/UpsellNotice";
import { AdminChoiceGroup } from "./AdminChoiceGroup";
import { AdminCreateAction } from "./AdminCreateAction";
import { AdminFormDialog } from "./AdminFormDialog";
import { fieldClassName, fieldErrorClassName, labelClassName } from "./AdminFormStyles";
import { formatBrazilianPhone, isValidBrazilianPhone } from "../../shared/lib/phone";
import { AdminPage } from "./AdminPage";
import { AdminSectionTabs } from "./AdminSectionTabs";
import { useCommercialStatus } from "./dashboard/useCommercialStatus";
import { ChurchLocationPicker } from "./ChurchLocationPicker";
import { AdminConfirmDialog } from "./AdminConfirmDialog";
import { normalizeChurchSearch } from "../churches/churches.utils";
import { ChurchCarousel } from "../churches/ChurchCarousel";
import { ChurchMapStylePicker, type ChurchMapStyle } from "../churches/ChurchMapStylePicker";
import { AdminChurchesMap } from "./AdminChurchesMap";
import { ChurchRegistrationForm, type ChurchRegistrationStep } from "./ChurchRegistrationForm";
import { DiscardChangesDialog } from "./UnsavedChanges";
import { churchRegistrationError, churchTypeLabel } from "./churchRegistration.utils";
import { churchViewport } from "./churchMapViewport";

type ChurchEditor = { kind: "create" } | { kind: "edit"; church: PublicChurch };

const emptyChurch: UpsertChurchRequest = { nome: "", endereco: "", latitude: 0, longitude: 0, urlImg: "", telefone: null, tipo: "capela" };
const churchTypeOptions = [
  { value: "matriz", label: "Matriz", icon: Church },
  { value: "capela", label: "Capela", icon: HousePlus },
  { value: "comunidade", label: "Comunidade", icon: UsersRound },
] as const;

export function AdminChurchesPage() {
  const { tenantSlug = "" } = useParams();
  return <ChurchesWorkspace key={tenantSlug} tenantSlug={tenantSlug} />;
}

function ChurchesWorkspace({ tenantSlug }: { tenantSlug: string }) {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [editor, setEditor] = useState<ChurchEditor | null>(null);
  const [form, setForm] = useState<UpsertChurchRequest>(emptyChurch);
  const [duplicateToOpen, setDuplicateToOpen] = useState<PublicChurch | null>(null);
  const [openedFromDuplicate, setOpenedFromDuplicate] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [selectionId, setSelectedId] = useState<string | null>();
  const [overviewKey, setOverviewKey] = useState(0);
  const [mapStyle, setMapStyle] = useState<ChurchMapStyle>("light");
  const [mapStyleOpen, setMapStyleOpen] = useState(false);
  const [carouselHeight, setCarouselHeight] = useState(0);
  const [registrationStep, setRegistrationStep] = useState<ChurchRegistrationStep>("details");
  const nameRef = useRef<HTMLInputElement>(null);
  const createRef = useRef<HTMLButtonElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const mapFrameRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const query = useQuery({ queryKey: ["churches", tenantSlug], queryFn: () => getTenantChurches(tenantSlug), enabled: Boolean(tenantSlug), retry: false });
  const commercial = useCommercialStatus(tenantSlug);
  const churchesCount = query.data?.length ?? 0;
  const isEmpty = query.isSuccess && churchesCount === 0;
  const churchesLimit = commercial.data?.limits.churches ?? null;
  const atChurchLimit = churchesLimit !== null && churchesLimit > 0 && churchesCount >= churchesLimit;
  const showSearch = churchesCount >= 4 || Boolean(search.trim());
  const selectedId = selectionId === undefined ? (query.data?.find(church => church.tipo === "matriz") ?? query.data?.[0])?.id : selectionId ?? undefined;
  const refresh = async () => Promise.all([queryClient.invalidateQueries({ queryKey: ["churches", tenantSlug] }), queryClient.invalidateQueries({ queryKey: ["commercial", tenantSlug] })]);
  const createMutation = useMutation({ mutationFn: (input: UpsertChurchRequest) => createChurch(tenantSlug, input), onSuccess: refresh });
  const updateMutation = useMutation({ mutationFn: ({ id, input }: { id: string; input: UpsertChurchRequest }) => updateChurch(tenantSlug, id, input), onSuccess: refresh });
  const saveError = createMutation.error ?? updateMutation.error;
  const planError = saveError && "code" in saveError && ["PLAN_LIMIT", "MATRIZ_REQUIRED"].includes(String(saveError.code));
  const deleteMutation = useMutation({ mutationFn: (id: string) => deleteChurch(tenantSlug, id), onSuccess: refresh });
  const pending = createMutation.isPending || updateMutation.isPending || deleteMutation.isPending;
  const filtered = useMemo(() => (query.data ?? []).filter((church) => normalizeChurchSearch(`${church.nome} ${church.endereco}`).includes(normalizeChurchSearch(search.trim()))), [query.data, search]);
  const knownChurch = useMemo(() => query.data?.find(hasValidChurchCoordinates), [query.data]);
  const viewport = useMemo(() => churchViewport((query.data ?? []).filter(hasValidChurchCoordinates)), [query.data]);
  const initialForm = editor?.kind === "edit" ? { nome: editor.church.nome, endereco: editor.church.endereco, latitude: editor.church.latitude, longitude: editor.church.longitude, urlImg: editor.church.urlImg, telefone: editor.church.telefone, tipo: editor.church.tipo } : emptyChurch;
  const formDirty = Boolean(editor) && JSON.stringify(form) !== JSON.stringify(initialForm);
  const registrationError = editor?.kind === "create" && registrationStep === "location" ? churchRegistrationError(form) : undefined;
  const locationMissing = !hasValidChurchCoordinates(form);
  const phoneError = editor?.kind === "edit" && form.telefone && !isValidBrazilianPhone(form.telefone)
    ? "Informe um telefone com DDD válido."
    : undefined;

  useEffect(() => {
    const frame = mapFrameRef.current;
    if (!frame) return;
    const resize = () => frame.style.setProperty("--church-map-top", `${frame.getBoundingClientRect().top + window.scrollY}px`);
    resize();
    window.addEventListener("resize", resize);
    const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(resize);
    if (headerRef.current) observer?.observe(headerRef.current);
    const workspace = document.querySelector(".admin-workspace");
    if (workspace) observer?.observe(workspace);
    return () => { window.removeEventListener("resize", resize); observer?.disconnect(); };
  }, []);

  useEffect(() => { if (listOpen) searchRef.current?.focus(); }, [listOpen]);

  useEffect(() => {
    if (params.get("action") !== "new") return;

    setForm(params.get("inicio") === "matriz" ? { ...emptyChurch, tipo: "matriz" } : emptyChurch); setRegistrationStep("details"); setDetailsOpen(false); setEditor({ kind: "create" });
    const next = new URLSearchParams(params); next.delete("action"); setParams(next, { replace: true });
  }, [params, setParams]);
  useEffect(() => {
    const requested = params.get('church');
    if (!requested || !query.isSuccess) return;
    const church = query.data.find(item => item.id === requested);
    if (church) {
      setSelectedId(church.id); setListOpen(false);
      setForm({ nome: church.nome, endereco: church.endereco, latitude: church.latitude, longitude: church.longitude, urlImg: church.urlImg, telefone: church.telefone, tipo: church.tipo });
      setDetailsOpen(true); setEditor({ kind: 'edit', church });
    } else toast.error('Esta igreja não está mais disponível.');
    const next = new URLSearchParams(params); next.delete('church'); setParams(next, { replace: true });
  }, [params, setParams, query.isSuccess, query.data]);
  function resetErrors() { createMutation.reset(); updateMutation.reset(); deleteMutation.reset(); }
  function openCreate() { resetErrors(); setForm(emptyChurch); setRegistrationStep("details"); setDetailsOpen(false); setEditor({ kind: "create" }); }
  function openEdit(church: PublicChurch) { resetErrors(); setSelectedId(church.id); setListOpen(false); setForm({ nome: church.nome, endereco: church.endereco, latitude: church.latitude, longitude: church.longitude, urlImg: church.urlImg, telefone: church.telefone, tipo: church.tipo }); setDetailsOpen(Boolean(church.telefone || church.urlImg)); setEditor({ kind: "edit", church }); }
  function closeEditor() { setEditor(null); setOpenedFromDuplicate(false); }
  const placeLabel = churchTypeLabel(form.tipo);
  const openedFromCreate = editor?.kind === "create" || openedFromDuplicate;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (editor?.kind === "create" && registrationStep === "details") {
      if (!form.nome.trim()) { nameRef.current?.focus(); return; }
      setRegistrationStep("location"); return;
    }
    if (locationMissing || phoneError) return;
    if (!form.nome.trim() || registrationError) return;
    const input = { ...form, nome: form.nome.trim(), endereco: form.endereco.trim(), urlImg: form.urlImg.trim(), telefone: form.telefone?.trim() || null };
    const saved = editor?.kind === "edit" ? await updateMutation.mutateAsync({ id: editor.church.id, input }) : await createMutation.mutateAsync(input);
    if (editor?.kind !== "edit") {
      recordCreation(tenantSlug, commercial.data, "church");
      if (params.get("inicio") === "matriz" && saved.tipo === "matriz") {
        flushSync(closeEditor);
        toast.success("Matriz cadastrada. Agora você pode adicionar uma missa.");
        navigate(`/${tenantSlug}/admin`, { replace: true, state: { preview: "churches" } });
        return;
      }
    }
    setSelectedId(saved.id); setSearch(""); setListOpen(false);
    toast.success(editor?.kind === "edit" ? "Igreja atualizada" : `${placeLabel[0].toUpperCase()}${placeLabel.slice(1)} cadastrada`); closeEditor();
  }
  async function remove() { if (editor?.kind !== "edit") return; await deleteMutation.mutateAsync(editor.church.id); setDeleteOpen(false); setEditor(null); toast.success("Igreja excluída"); }

  return (
    <AdminPage
      header={
        <div
          ref={headerRef}
          style={{ "--admin-create-bottom": !listOpen && !editor && !mapStyleOpen && filtered.length ? `calc(var(--admin-nav-offset) + ${carouselHeight}px + 3rem)` : undefined } as CSSProperties}
        >
          <AdminSectionTabs compact />
          <h1 className="sr-only">Igrejas e capelas</h1>
          {!isEmpty && !atChurchLimit ? (
            <div className="mx-auto flex max-w-316 justify-end px-4 pt-3 md:px-6 xl:px-8 empty:hidden">
              <AdminCreateAction
                buttonRef={createRef}
                label="Nova Igreja"
                accessibleLabel="Cadastrar nova igreja"
                showMobileLabel
                mobileHidden={Boolean(listOpen || editor || mapStyleOpen)}
                onClick={openCreate}
              />
            </div>
          ) : null}
        </div>
      }
    >

      {atChurchLimit ? (
        <div className="mx-auto mt-3 max-w-316 px-4 md:px-6 xl:px-8">
          <ContextualUpsellCard
            compact
            resource="churches"
            slug={tenantSlug}
            currentUsage={churchesCount}
            limit={churchesLimit}
          />
        </div>
      ) : null}

      {isEmpty ? (
        <div className="mx-auto mt-4 max-w-xl px-4 pb-8 md:px-6">
          <div className="rounded-2xl border border-line bg-surface px-6 py-10 text-center">
            <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-selection text-primary">
              <Church size={26} strokeWidth={1.8} aria-hidden="true" />
            </span>
            <h2 className="m-0 mt-4 font-display text-2xl font-medium text-ink">
              Cadastre a primeira igreja
            </h2>
            <p className="mx-auto mb-0 mt-2 max-w-sm text-sm leading-6 text-muted">
              Adicione a Igreja Matriz com endereço e localização para aparecer no mapa público da sua comunidade.
            </p>
            <button
              ref={createRef}
              type="button"
              onClick={() => {
                resetErrors();
                setForm({ ...emptyChurch, tipo: "matriz" });
                setRegistrationStep("details");
                setDetailsOpen(false);
                setEditor({ kind: "create" });
              }}
              className={`${buttonClasses.primary.md} mt-6 w-full sm:w-auto`}
            >
              <Plus size={17} aria-hidden="true" />
              Cadastrar a Matriz
            </button>
          </div>
        </div>
      ) : (
      <div ref={mapFrameRef} className="admin-church-map relative isolate mt-3 min-h-80 overflow-hidden border-y border-line bg-map-background" style={{ height: "calc(100dvh - var(--church-map-top, 12rem) - var(--admin-nav-offset, 4.5rem))" }}>
        <h2 className="sr-only">Mapa das igrejas e capelas</h2>
        <AdminChurchesMap churches={filtered} selectedId={selectedId} overviewKey={overviewKey} carouselHeight={listOpen || editor || mapStyleOpen ? 0 : carouselHeight} mapStyle={mapStyle} onSelect={(church) => { setSelectedId(church.id); setListOpen(false); }} onSelectGroup={() => setListOpen(true)} />
        {!listOpen ? <button type="button" onClick={() => setListOpen(true)} aria-expanded={false} aria-controls="admin-church-search-panel" className="absolute left-3 right-16 top-3 z-20 inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-sm text-muted hover:bg-selection focus-visible:outline-2 focus-visible:outline-focus xl:hidden"><Search size={17} aria-hidden="true" />Buscar igrejas</button> : null}
        <div className={listOpen ? "hidden xl:block" : ""}><ChurchMapStylePicker value={mapStyle} open={mapStyleOpen} onChange={setMapStyle} onOpenChange={setMapStyleOpen} /></div>
        <section id="admin-church-search-panel" aria-labelledby="churches-list-title" className={`absolute left-3 top-3 z-20 max-h-[calc(100%-6rem)] w-[calc(100%-1.5rem)] max-w-80 flex-col overflow-hidden rounded-2xl border border-line bg-surface ${listOpen || query.isError || query.isLoading ? "flex" : "hidden xl:flex"}`}>
        <div className="border-b border-line px-4 pb-3 pt-3">
          <div className={`flex min-h-11 items-center justify-between gap-2 ${showSearch ? "mb-2" : ""}`}><h2 id="churches-list-title" className="m-0 text-base font-bold">Locais cadastrados</h2><button type="button" aria-label="Fechar busca de igrejas" onClick={() => setListOpen(false)} className={`h-11 w-11 place-items-center rounded-lg text-muted hover:bg-selection focus-visible:outline-2 focus-visible:outline-focus ${query.isLoading || query.isError ? "hidden" : "grid xl:hidden"}`}><X size={18} aria-hidden="true" /></button></div>
          {showSearch ? (
            <label className="relative block min-w-0"><span className="sr-only">Buscar igreja ou endereço</span><Search size={17} className="absolute left-3 top-4 text-muted" aria-hidden="true" /><input ref={searchRef} type="search" value={search} onChange={(event) => { setSearch(event.target.value); setSelectedId(null); }} placeholder="Nome ou endereço" className={`${fieldClassName} mt-0 pl-10`} /></label>
          ) : null}
        </div>
        <div className="min-h-0 overflow-y-auto overscroll-contain px-4">
        {query.isLoading ? <ChurchListSkeleton /> : query.isError ? <div className="px-4 py-8"><ErrorState title="Não foi possível carregar os locais" description="Tente novamente em instantes." /><button type="button" onClick={() => void query.refetch()} className="mt-4 min-h-11 rounded-lg bg-primary px-4 text-sm font-semibold text-white">Tentar novamente</button></div> : (
          <div className="divide-y divide-line/60">
            <p role="status" className="m-0 py-3 text-sm text-muted">{filtered.length} {filtered.length === 1 ? "local encontrado" : "locais encontrados"}</p>
            {filtered.map((church) => <ChurchRow key={church.id} church={church} onEdit={() => openEdit(church)} />)}
            {!filtered.length ? <div className="px-5 py-12 text-center"><p className="m-0 text-base font-semibold text-ink">{search.trim() ? "Nenhum local encontrado" : "Nenhum local cadastrado"}</p><p className="mb-0 mt-1 text-sm text-muted">{search.trim() ? "Tente buscar por outro nome ou endereço." : "Adicione uma igreja, capela ou comunidade para aparecer no mapa público."}</p>{search.trim() ? <button type="button" onClick={() => setSearch("")} className="mt-4 min-h-11 rounded-xl border border-line px-4 text-sm font-semibold text-primary">Limpar busca</button> : null}</div> : null}
          </div>
        )}
        </div>
        </section>
        {filtered.length ? <ChurchCarousel churches={filtered} selectedId={filtered.find(church => church.id === selectedId)?.id ?? filtered[0].id} hidden={listOpen || Boolean(editor) || mapStyleOpen || query.isError} detailsLabel="Editar igreja" prioritizeDetails className="admin-church-carousel" onSelect={church => { setSelectedId(church.id); setListOpen(false); }} onDetails={() => openEdit(filtered.find(church => church.id === selectedId) ?? filtered[0])} onOverview={() => { setSelectedId(null); setOverviewKey(key => key + 1); }} onHeightChange={setCarouselHeight} /> : null}
        <div className="admin-church-map-actions absolute right-3 z-20 flex flex-col items-end gap-2" style={{ bottom: !listOpen && filtered.length ? `calc(${carouselHeight}px + var(--admin-carousel-offset) + 0.75rem)` : "2rem" }}>
          <button type="button" aria-label="Ver todas as igrejas no mapa" onClick={() => { setSearch(""); setSelectedId(null); setOverviewKey((key) => key + 1); setListOpen(false); }} className="grid h-11 w-11 place-items-center rounded-xl border border-line bg-surface text-primary hover:bg-selection focus-visible:outline-2 focus-visible:outline-focus"><Scan size={20} aria-hidden="true" /></button>
        </div>
      </div>
      )}
      <AdminFormDialog open={Boolean(editor)} eyebrow="" title={editor?.kind === "edit" ? "Editar igreja" : `Nova ${placeLabel}`} submitLabel={editor?.kind === "edit" ? "Salvar alterações" : registrationStep === "details" ? "Continuar" : `Cadastrar ${placeLabel}`} initialFocusRef={openedFromCreate ? nameRef : undefined} returnFocusRef={openedFromCreate ? createRef : undefined} pending={pending} dirty={formDirty} onBack={editor?.kind === "create" && registrationStep === "location" ? () => setRegistrationStep("details") : undefined} submitDisabled={editor?.kind === "create" ? registrationStep === "details" ? !form.nome.trim() : locationMissing || Boolean(registrationError) : locationMissing || Boolean(phoneError) || !formDirty} submitHint={registrationError ?? phoneError ?? (editor?.kind === "create" && registrationStep === "location" && locationMissing ? "Escolha o local para cadastrar." : undefined)} onClose={closeEditor} onSubmit={(event) => { void submit(event).catch(() => undefined); }} onDelete={editor?.kind === "edit" ? () => { deleteMutation.reset(); setDeleteOpen(true); } : undefined}>
        {saveError && <AdminNotice className="mb-4">{planError ? saveError.message : "Não foi possível salvar. Seus dados foram mantidos. Tente novamente."}</AdminNotice>}
        {editor?.kind === "create" ? <ChurchRegistrationForm step={registrationStep} form={form} setForm={setForm} center={viewport.center} centerZoom={viewport.zoom} searchNear={knownChurch} churches={query.data ?? []} nameRef={nameRef} onOpenExisting={setDuplicateToOpen} onLocationChange={(location) => setForm((current) => ({ ...current, ...location }))} /> : <div className="grid gap-4 sm:grid-cols-2">
          <h3 className="m-0 text-lg font-semibold sm:col-span-2">Identificação</h3>
          <label className={`${labelClassName} sm:col-span-2`}>Nome<input ref={nameRef} required value={form.nome} onChange={(event) => setForm({ ...form, nome: event.target.value })} className={fieldClassName} /></label>
          <AdminChoiceGroup
            className="sm:col-span-2"
            legend="Tipo de local"
            variant="cards"
            value={form.tipo as "matriz" | "capela" | "comunidade"}
            options={churchTypeOptions}
            onChange={(tipo) => setForm({ ...form, tipo })}
          />
          <div className="sm:col-span-2 border-t border-line pt-5"><ChurchLocationPicker location={{ latitude: form.latitude, longitude: form.longitude }} center={viewport.center} centerZoom={viewport.zoom} searchNear={knownChurch} address={form.endereco} onLocationChange={(location) => setForm((current) => ({ ...current, ...location }))} onAddressChange={(endereco) => setForm((current) => ({ ...current, endereco }))} /></div>
          <details className="sm:col-span-2 text-sm text-muted"><summary className="min-h-11 cursor-pointer py-3 font-semibold text-ink">Informar coordenadas manualmente</summary><div className="grid gap-3 pb-2 sm:grid-cols-2"><label className={labelClassName}>Latitude<input type="number" min="-90" max="90" step="any" value={form.latitude || ""} onChange={(event) => setForm({ ...form, latitude: Number(event.target.value) })} className={fieldClassName} /></label><label className={labelClassName}>Longitude<input type="number" min="-180" max="180" step="any" value={form.longitude || ""} onChange={(event) => setForm({ ...form, longitude: Number(event.target.value) })} className={fieldClassName} /></label></div></details>
          <details open={detailsOpen} onToggle={(event) => setDetailsOpen(event.currentTarget.open)} className="sm:col-span-2 border-t border-line pt-2 text-sm text-muted"><summary className="min-h-11 cursor-pointer py-3 font-semibold text-ink">Apresentação e contato <span className="font-normal text-muted">(opcional)</span></summary><div className="grid gap-4 pb-2 sm:grid-cols-2"><label className={labelClassName}>Telefone <span className="font-normal text-muted">(opcional)</span><input type="tel" inputMode="tel" autoComplete="tel" value={form.telefone ?? ""} onChange={(event) => setForm({ ...form, telefone: formatBrazilianPhone(event.target.value) || null })} aria-invalid={Boolean(phoneError)} aria-describedby={phoneError ? "church-phone-error" : undefined} className={fieldClassName} />{phoneError ? <span id="church-phone-error" className={fieldErrorClassName}>{phoneError}</span> : null}</label><label className={labelClassName}>URL da imagem <span className="font-normal text-muted">(opcional)</span><input type="url" value={form.urlImg} onChange={(event) => setForm({ ...form, urlImg: event.target.value })} placeholder="https://..." className={fieldClassName} /></label></div></details>
        </div>}
      </AdminFormDialog>
      {duplicateToOpen ? <DiscardChangesDialog
        description={`Ao abrir “${duplicateToOpen.nome}”, você descarta os dados do novo cadastro.`}
        confirmLabel="Descartar e abrir"
        onStay={() => setDuplicateToOpen(null)}
        onLeave={() => {
          setDuplicateToOpen(null);
          setOpenedFromDuplicate(true);
          openEdit(duplicateToOpen);
          requestAnimationFrame(() => nameRef.current?.focus());
        }}
      /> : null}
      <AdminConfirmDialog open={deleteOpen} title="Excluir igreja?" description={`${form.nome} será removida da gestão e do mapa público.`} pending={deleteMutation.isPending} error={deleteMutation.error} onClose={() => setDeleteOpen(false)} onConfirm={() => { void remove().catch(() => undefined); }} />
    </AdminPage>
  );
}

function ChurchRow({ church, onEdit }: { church: PublicChurch; onEdit: () => void }) {
  const missing = [!hasValidChurchCoordinates(church) ? "localização" : null, !church.endereco?.trim() ? "endereço" : null].filter((value): value is string => Boolean(value));
  const missingText = missing.length > 1 ? `${missing.slice(0, -1).join(", ")} e ${missing.at(-1)}` : missing[0];
  const typeLabel = church.tipo === "matriz" ? "Matriz" : church.tipo === "capela" ? "Capela" : "Comunidade";
  return <button type="button" onClick={onEdit} aria-label={`Editar ${church.nome}`} className="grid w-full grid-cols-[2.75rem_minmax(0,1fr)_1.5rem] items-start gap-3 px-0 py-4 text-left transition hover:bg-selection/35 focus-visible:relative focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary md:grid-cols-[3rem_minmax(0,1fr)_2rem] md:px-0">
    <span className="grid h-11 w-11 place-items-center overflow-hidden rounded-xl bg-selection/40 text-primary md:h-12 md:w-12">{church.urlImg ? <img src={church.urlImg} alt="" className="h-full w-full object-cover" /> : <Building2 size={19} aria-hidden="true" />}</span>
    <span className="min-w-0"><small className="block text-sm font-medium text-muted">{typeLabel}</small><strong className="mt-0.5 block text-base leading-5 text-ink">{church.nome}</strong>
      {church.endereco ? <span className="mt-1.5 flex min-w-0 items-start gap-1 text-sm leading-4 text-muted"><MapPin size={13} className="mt-0.5 shrink-0" aria-hidden="true" /><span className="line-clamp-2 break-words" title={church.endereco}>{church.endereco}</span></span> : null}
      {missingText ? <span className={`mt-2 flex items-start gap-1 text-sm leading-5 ${missing.some((item) => item !== "imagem") ? "text-warning" : "text-muted"}`}><AlertCircle size={13} className="mt-0.5 shrink-0" aria-hidden="true" /><span>{missing.length > 1 ? "Faltam" : "Falta"} {missingText}</span></span> : null}
    </span>
    <span className="grid h-8 w-6 place-items-center text-muted" aria-hidden="true"><Pencil size={16} /></span>
  </button>;
}

function ChurchListSkeleton() { return <div className="animate-pulse divide-y divide-line/60">{[0, 1, 2].map((item) => <div key={item} className="flex gap-3 px-4 py-4"><span className="h-12 w-12 rounded-xl bg-selection/40" /><span className="flex-1"><span className="block h-4 w-1/2 rounded bg-selection" /><span className="mt-2 block h-3 w-2/3 rounded bg-selection" /></span></div>)}</div>; }
