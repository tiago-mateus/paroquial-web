import { useState } from "react";
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Church,
  Clock,
  Copy,
  ExternalLink,
  Info,
  LogOut,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { apiFetch, type ApiError } from "../../shared/api/http";
import { EmptyState, ErrorState, LoadingState } from "../../shared/components/PageState";
import { AppToaster } from "../../shared/components/AppToaster";
import { useDocumentTitle } from "../../shared/hooks/useDocumentTitle";
import { publicParishRootPath } from "../../shared/lib/publicParishRoutes";
import { buttonClasses, fieldClasses } from "../../shared/styles/controls";
import { AdminConfirmDialog } from "../admin/AdminConfirmDialog";
import { logout } from "../auth/auth.api";
import { PlatformAnalytics } from "./PlatformAnalytics";

const endpoint = "/api/v1/platform/parishes";
const statusLabels = { published: "Publicada", draft: "Em preparação", suspended: "Suspensa" } as const;
const statusColors = {
  published: "bg-success/10 text-success",
  draft: "bg-selection text-ink",
  suspended: "bg-danger/10 text-danger",
};
const filters = [
  { value: "all", count: "total", label: "Todas", icon: Church },
  { value: "published", count: "published", label: "Publicadas", icon: CheckCircle2 },
  { value: "draft", count: "draft", label: "Em preparação", icon: Clock },
  { value: "suspended", count: "suspended", label: "Suspensas", icon: AlertCircle },
] as const;
const planFilters = [
  { value: "all", label: "Todos os planos" },
  { value: "free", label: "Gratuito" },
  { value: "basic", label: "Básico" },
  { value: "premium", label: "Premium" },
  { value: "pro", label: "Pro" },
  { value: "none", label: "Sem plano" },
] as const;

type PublicationStatus = keyof typeof statusLabels;
type Filter = typeof filters[number]["value"];
type PlanFilter = typeof planFilters[number]["value"];
type Parish = {
  id: string;
  name: string;
  slug: string;
  city: string | null;
  state: string | null;
  status: PublicationStatus;
  plan: string | null;
  ownerEmail: string | null;
  createdAt?: string | null;
  publishedAt?: string | null;
};
type Directory = {
  items: Parish[];
  hasMore: boolean;
  counts: Record<typeof filters[number]["count"], number>;
};
const planLabels: Record<string, string> = { free: "Gratuito", basic: "Básico", premium: "Premium", pro: "Pro" };

const dateFormat = new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" });
function formatDate(iso?: string | null) {
  if (!iso) return "—";
  const parsed = new Date(iso);
  return Number.isNaN(parsed.getTime()) ? "—" : dateFormat.format(parsed);
}
function daysSince(iso?: string | null) {
  if (!iso) return 0;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return 0;
  return Math.max(0, Math.floor((Date.now() - parsed.getTime()) / 86_400_000));
}
function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "P";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

export function PlatformParishesPage() {
  useDocumentTitle("Gestão de paróquias", "Paroquial");
  const client = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("aba") === "analytics" ? "analytics" : "parishes";
  const [filter, setFilter] = useState<Filter>("all");
  const [planFilter, setPlanFilter] = useState<PlanFilter>("all");
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Parish | null>(null);
  const [details, setDetails] = useState<Parish | null>(null);
  const [toDelete, setToDelete] = useState<Parish | null>(null);

  const directory = useQuery({
    queryKey: ["platform-parishes", filter, planFilter, appliedSearch, page],
    queryFn: ({ signal }) =>
      apiFetch<Directory>(
        `${endpoint}?${new URLSearchParams({ status: filter, plan: planFilter, search: appliedSearch, page: String(page) })}`,
        { signal },
      ),
    retry: false,
    gcTime: 0,
  });

  const publication = useMutation({
    mutationFn: (parish: Parish) =>
      apiFetch<void>(`${endpoint}/${parish.id}/publication`, {
        method: "PUT",
        body: JSON.stringify({ suspended: parish.status !== "suspended" }),
      }),
    onSuccess: async (_, parish) => {
      setSelected(null);
      setPage(1);
      await client.invalidateQueries({ queryKey: ["platform-parishes"] });
      toast.success(parish.status === "suspended" ? "Suspensão removida" : "Página suspensa");
    },
  });

  const removeParish = useMutation({
    mutationFn: (parish: Parish) => apiFetch<void>(`${endpoint}/${parish.id}`, { method: "DELETE" }),
    onSuccess: async () => {
      setToDelete(null);
      setPage(1);
      await client.invalidateQueries({ queryKey: ["platform-parishes"] });
      toast.success("Conta e paróquia excluídas");
    },
  });

  const signOut = useMutation({ mutationFn: logout, onSuccess: () => client.clear() });
  const accessError = (directory.error as ApiError | null)?.code;
  if (accessError === "UNAUTHORIZED" || signOut.isSuccess) return <Navigate to="/login?continuar=gestao" replace />;

  function switchTab(tab: "parishes" | "analytics") {
    const next = new URLSearchParams(searchParams);
    if (tab === "analytics") next.set("aba", "analytics");
    else next.delete("aba");
    setSearchParams(next, { replace: true });
  }

  function closePublication() {
    if (publication.isPending) return;
    setSelected(null);
    publication.reset();
  }

  function closeDelete() {
    if (removeParish.isPending) return;
    setToDelete(null);
    removeParish.reset();
  }

  const hasActiveFilters = Boolean(appliedSearch || planFilter !== "all" || filter !== "all");

  return (
    <div className="admin-theme min-h-dvh overflow-x-clip bg-canvas text-ink">
      <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto flex min-h-14 max-w-6xl items-center justify-between gap-2 px-4 sm:min-h-16 sm:gap-3 sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              to="/"
              aria-label="Paroquial, início"
              className="inline-flex min-h-10 shrink-0 items-center gap-2 font-display text-lg font-medium text-primary sm:text-xl"
            >
              <Church size={21} aria-hidden="true" /> paroquial.
            </Link>
            <span className="hidden rounded-full bg-selection px-2.5 py-0.5 text-xs font-semibold text-muted sm:inline-flex">
              Gestão
            </span>
          </div>
          <button
            type="button"
            className={buttonClasses.ghost.sm}
            onClick={() => signOut.mutate()}
            disabled={signOut.isPending}
          >
            <LogOut size={16} aria-hidden="true" />
            <span>{signOut.isPending ? "Saindo…" : "Sair"}</span>
          </button>
        </div>
      </header>

      <main className="mx-auto w-full min-w-0 max-w-6xl space-y-5 px-4 py-5 sm:space-y-6 sm:px-8 sm:py-8">
        <section className="relative overflow-hidden rounded-2xl bg-ink p-5 text-white sm:p-7">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-primary/35 blur-3xl"
          />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <p className="m-0 text-[11px] font-semibold uppercase tracking-[0.08em] text-white/65">
                Painel da plataforma
              </p>
              <h1 className="m-0 mt-1.5 font-display text-2xl font-medium tracking-[-0.02em] text-white sm:text-4xl">
                Gestão de paróquias
              </h1>
              <p className="mb-0 mt-1.5 max-w-xl text-sm leading-relaxed text-white/75">
                Acompanhe a saúde das contas, identifique paróquias paradas e analise o funil de conversão.
              </p>
            </div>

            {accessError !== "FORBIDDEN" && (
              <div
                role="tablist"
                aria-label="Seções da gestão"
                className="inline-flex w-full rounded-xl bg-white/10 p-1 backdrop-blur sm:w-auto"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "parishes"}
                  onClick={() => switchTab("parishes")}
                  className={`inline-flex min-h-10 flex-1 touch-manipulation items-center justify-center gap-2 rounded-lg px-3.5 text-sm font-semibold transition-colors sm:flex-none ${
                    activeTab === "parishes"
                      ? "bg-white text-ink shadow-sm"
                      : "text-white/80 hover:text-white"
                  }`}
                >
                  <Church size={15} aria-hidden="true" />
                  Paróquias
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "analytics"}
                  onClick={() => switchTab("analytics")}
                  className={`inline-flex min-h-10 flex-1 touch-manipulation items-center justify-center gap-2 rounded-lg px-3.5 text-sm font-semibold transition-colors sm:flex-none ${
                    activeTab === "analytics"
                      ? "bg-white text-ink shadow-sm"
                      : "text-white/80 hover:text-white"
                  }`}
                >
                  <BarChart3 size={15} aria-hidden="true" />
                  Analytics
                </button>
              </div>
            )}
          </div>
        </section>

        {signOut.isError && <p role="alert" className="text-danger">Não foi possível sair. Tente novamente.</p>}

        {accessError === "FORBIDDEN" ? (
          <ErrorState
            className="mt-4"
            title="Acesso restrito"
            description="Entre com uma conta verificada autorizada pela equipe do Paroquial."
          />
        ) : (
          <>
            {directory.data && (
              <section aria-label="Resumo rápido de paróquias" className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
                {filters.map(item => {
                  const Icon = item.icon;
                  const active = activeTab === "parishes" && filter === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => {
                        setFilter(item.value);
                        setPage(1);
                        if (activeTab !== "parishes") switchTab("parishes");
                      }}
                      className={`group flex min-w-0 flex-col items-start rounded-2xl border p-3.5 text-left transition-all sm:p-4 ${
                        active
                          ? "border-primary bg-primary/[0.04] ring-1 ring-primary/20"
                          : "border-line bg-surface hover:border-primary/40"
                      }`}
                    >
                      <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${active ? "text-primary" : "text-muted"}`}>
                        <Icon size={14} aria-hidden="true" />
                        {item.label}
                      </span>
                      <span className="mt-2 text-2xl font-bold tabular-nums text-ink sm:text-3xl">
                        {directory.data.counts[item.count]}
                      </span>
                    </button>
                  );
                })}
              </section>
            )}

            {activeTab === "analytics" ? (
              <PlatformAnalytics />
            ) : (
              <section aria-label="Diretório de paróquias" className="min-w-0 overflow-hidden rounded-2xl border border-line bg-surface">
                <div className="space-y-3 border-b border-line bg-canvas/40 p-4 sm:p-5">
                  <form
                    role="search"
                    onSubmit={event => { event.preventDefault(); setAppliedSearch(search.trim()); setPage(1); }}
                    className="grid gap-2.5 sm:grid-cols-[minmax(0,1fr)_12rem_auto] sm:items-end"
                  >
                    <label className="min-w-0">
                      <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted">
                        Buscar
                      </span>
                      <div className="relative">
                        <Search
                          size={16}
                          aria-hidden="true"
                          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                        />
                        <input
                          type="search"
                          className={`${fieldClasses.md} pl-9`}
                          value={search}
                          onChange={event => {
                            const value = event.target.value;
                            setSearch(value);
                            if (!value) { setAppliedSearch(""); setPage(1); }
                          }}
                          maxLength={100}
                          placeholder="Nome, cidade ou e-mail"
                        />
                      </div>
                    </label>
                    <label className="min-w-0">
                      <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted">
                        Plano
                      </span>
                      <select
                        className={fieldClasses.md}
                        value={planFilter}
                        onChange={event => { setPlanFilter(event.target.value as PlanFilter); setPage(1); }}
                      >
                        {planFilters.map(item => (
                          <option key={item.value} value={item.value}>{item.label}</option>
                        ))}
                      </select>
                    </label>
                    <div className="flex gap-2">
                      <button type="submit" className={`${buttonClasses.primary.md} flex-1 sm:flex-none`}>
                        Filtrar
                      </button>
                      {hasActiveFilters && (
                        <button
                          type="button"
                          onClick={() => {
                            setSearch("");
                            setAppliedSearch("");
                            setPlanFilter("all");
                            setFilter("all");
                            setPage(1);
                          }}
                          className={buttonClasses.ghost.md}
                        >
                          <X size={16} aria-hidden="true" />Limpar
                        </button>
                      )}
                    </div>
                  </form>
                </div>

                {directory.isPending ? (
                  <LoadingState title="Carregando paróquias…" />
                ) : directory.isError ? (
                  <ErrorState
                    title="Não foi possível carregar as paróquias"
                    action={<button className={buttonClasses.secondary.md} onClick={() => void directory.refetch()}>Tentar novamente</button>}
                  />
                ) : directory.data.items.length === 0 ? (
                  <EmptyState title="Nenhuma paróquia encontrada" description="Altere a busca, o plano ou selecione outra situação." />
                ) : (
                  <ul className="m-0 list-none divide-y divide-line p-0">
                    {directory.data.items.map(parish => {
                      const stuckDays = parish.status === "draft" ? daysSince(parish.createdAt) : 0;
                      return (
                        <li
                          key={parish.id}
                          className="grid min-w-0 gap-3 p-4 transition-colors hover:bg-canvas/50 sm:p-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_auto] lg:items-center lg:gap-5"
                        >
                          <div className="flex min-w-0 items-start gap-3">
                            <span
                              aria-hidden="true"
                              className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-xs font-bold text-primary"
                            >
                              {initials(parish.name)}
                            </span>
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => setDetails(parish)}
                                className="block max-w-full cursor-pointer break-words border-0 bg-transparent p-0 text-left text-base font-bold text-ink hover:text-primary hover:underline"
                              >
                                {parish.name}
                              </button>
                              <p className="mb-0 mt-0.5 break-words text-sm text-muted">
                                {[parish.city, parish.state].filter(Boolean).join(" · ") || `/${parish.slug}`}
                              </p>
                            </div>
                          </div>

                          <div className="min-w-0 pl-0 sm:pl-[3.25rem] lg:pl-0">
                            <div className="flex flex-wrap items-center gap-1.5 text-xs">
                              <span className={`rounded-full px-2.5 py-0.5 font-semibold ${statusColors[parish.status]}`}>
                                {statusLabels[parish.status]}
                              </span>
                              <span className="rounded-full bg-canvas px-2.5 py-0.5 font-medium text-muted">
                                {parish.plan ? planLabels[parish.plan] ?? parish.plan : "Sem plano"}
                              </span>
                              {stuckDays >= 3 && (
                                <span className="rounded-full bg-warning/15 px-2.5 py-0.5 font-semibold tabular-nums text-warning">
                                  Parada há {stuckDays}d
                                </span>
                              )}
                            </div>
                            <p className="mb-0 mt-1.5 break-all text-xs text-muted sm:text-sm">
                              {parish.ownerEmail ?? "Sem conta responsável vinculada"}
                            </p>
                          </div>

                          <div className="flex flex-nowrap items-center gap-1.5 lg:justify-end">
                            <button
                              type="button"
                              className={`${buttonClasses.ghost.sm} min-w-0 flex-1 px-2.5 sm:flex-none sm:px-3`}
                              aria-label={`Ver detalhes de ${parish.name}`}
                              onClick={() => setDetails(parish)}
                            >
                              <Info size={15} aria-hidden="true" className="shrink-0" />
                              <span className="truncate">Detalhes</span>
                            </button>
                            {parish.status === "published" && (
                              <Link
                                className={`${buttonClasses.ghost.sm} min-w-0 shrink-0 px-2.5 sm:px-3`}
                                to={publicParishRootPath(parish.slug)}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Abrir site de ${parish.name} (nova aba)`}
                              >
                                <ExternalLink size={15} aria-hidden="true" className="shrink-0" />
                                <span className="hidden sm:inline">Site</span>
                              </Link>
                            )}
                            <button
                              type="button"
                              className={`${buttonClasses.secondary.sm} shrink-0 px-3`}
                              aria-label={`${parish.status === "suspended" ? "Remover suspensão" : "Suspender página"}: ${parish.name}`}
                              onClick={() => { publication.reset(); setSelected(parish); }}
                            >
                              {parish.status === "suspended" ? "Reativar" : "Suspender"}
                            </button>
                            <button
                              type="button"
                              className={`${buttonClasses.ghost.sm} shrink-0 px-2 text-danger hover:bg-danger/10`}
                              aria-label={`Excluir conta e paróquia: ${parish.name}`}
                              title="Excluir conta e paróquia"
                              onClick={() => { removeParish.reset(); setToDelete(parish); }}
                            >
                              <Trash2 size={15} aria-hidden="true" />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}

                {(page > 1 || directory.data?.hasMore) && (
                  <nav aria-label="Paginação de paróquias" className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-canvas/40 p-3 sm:p-4">
                    <button type="button" className={buttonClasses.ghost.sm} disabled={page === 1} onClick={() => setPage(value => value - 1)}>
                      Anterior
                    </button>
                    <span className="text-xs font-medium tabular-nums text-muted sm:text-sm">Página {page}</span>
                    <button type="button" className={buttonClasses.ghost.sm} disabled={!directory.data?.hasMore} onClick={() => setPage(value => value + 1)}>
                      Próxima
                    </button>
                  </nav>
                )}
              </section>
            )}
          </>
        )}
      </main>

      {details && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="parish-detail-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
          onClick={() => setDetails(null)}
        >
          <div
            className="w-full max-w-lg rounded-t-2xl border border-line bg-surface p-5 shadow-xl sm:rounded-2xl sm:p-6"
            onClick={event => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3">
                <span
                  aria-hidden="true"
                  className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-sm font-bold text-primary"
                >
                  {initials(details.name)}
                </span>
                <div className="min-w-0">
                  <h2 id="parish-detail-title" className="m-0 break-words font-display text-2xl font-medium text-ink">
                    {details.name}
                  </h2>
                  <p className="mb-0 mt-0.5 break-words text-sm text-muted">
                    {[details.city, details.state].filter(Boolean).join(" · ") || "Localização não informada"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Fechar detalhes"
                className={buttonClasses.ghost.sm}
                onClick={() => setDetails(null)}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <dl className="mt-5 grid grid-cols-1 gap-2.5 text-sm sm:grid-cols-2">
              <div className="rounded-xl bg-canvas p-3">
                <dt className="text-xs text-muted">Situação</dt>
                <dd className="m-0 mt-1 flex flex-wrap items-center gap-1.5 font-semibold">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs ${statusColors[details.status]}`}>
                    {statusLabels[details.status]}
                  </span>
                </dd>
              </div>
              <div className="rounded-xl bg-canvas p-3">
                <dt className="text-xs text-muted">Plano</dt>
                <dd className="m-0 mt-1 font-semibold text-ink">
                  {details.plan ? planLabels[details.plan] ?? details.plan : "Sem plano vinculado"}
                </dd>
              </div>
              <div className="rounded-xl bg-canvas p-3">
                <dt className="text-xs text-muted">Criada em</dt>
                <dd className="m-0 mt-1 font-semibold tabular-nums text-ink">{formatDate(details.createdAt)}</dd>
              </div>
              <div className="rounded-xl bg-canvas p-3">
                <dt className="text-xs text-muted">Publicada em</dt>
                <dd className="m-0 mt-1 font-semibold tabular-nums text-ink">
                  {details.publishedAt
                    ? formatDate(details.publishedAt)
                    : details.status === "draft" && daysSince(details.createdAt) >= 1
                      ? `Em preparação (${daysSince(details.createdAt)}d)`
                      : "Não publicada"}
                </dd>
              </div>
              <div className="rounded-xl bg-canvas p-3 sm:col-span-2">
                <dt className="text-xs text-muted">Endereço público</dt>
                <dd className="m-0 mt-1 break-all font-mono text-xs text-ink">/{details.slug}</dd>
              </div>
              <div className="rounded-xl bg-canvas p-3 sm:col-span-2">
                <dt className="text-xs text-muted">Conta responsável</dt>
                <dd className="m-0 mt-1 flex items-center justify-between gap-2">
                  <span className="min-w-0 break-all font-semibold text-ink">
                    {details.ownerEmail ?? "Sem conta responsável vinculada"}
                  </span>
                  {details.ownerEmail && (
                    <button
                      type="button"
                      className={buttonClasses.ghost.sm}
                      aria-label="Copiar e-mail"
                      onClick={() => {
                        void navigator.clipboard.writeText(details.ownerEmail ?? "");
                        toast.success("E-mail copiado");
                      }}
                    >
                      <Copy size={14} aria-hidden="true" />
                    </button>
                  )}
                </dd>
              </div>
            </dl>

            <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
              {details.status === "published" && (
                <Link
                  className={`${buttonClasses.secondary.sm} flex-1 sm:flex-none`}
                  to={publicParishRootPath(details.slug)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink size={16} aria-hidden="true" />Ver site
                </Link>
              )}
              <button
                type="button"
                className={`${buttonClasses.secondary.sm} flex-1 sm:flex-none`}
                onClick={() => {
                  const target = details;
                  setDetails(null);
                  publication.reset();
                  setSelected(target);
                }}
              >
                {details.status === "suspended" ? "Reativar" : "Suspender"}
              </button>
              <button
                type="button"
                className={`${buttonClasses.ghost.sm} text-danger hover:bg-danger/10`}
                onClick={() => {
                  const target = details;
                  setDetails(null);
                  removeParish.reset();
                  setToDelete(target);
                }}
              >
                <Trash2 size={16} aria-hidden="true" />Excluir
              </button>
            </div>
          </div>
        </div>
      )}

      <AdminConfirmDialog
        open={Boolean(selected)}
        tone={selected?.status === "suspended" ? "primary" : "danger"}
        title={selected?.status === "suspended" ? "Remover suspensão?" : "Suspender página?"}
        description={
          selected
            ? selected.status === "suspended"
              ? `${selected.name} voltará à situação de publicação anterior.`
              : `A página de ${selected.name} ficará indisponível aos visitantes. O conteúdo será preservado.`
            : ""
        }
        confirmLabel={selected?.status === "suspended" ? "Remover suspensão" : "Suspender página"}
        pendingLabel="Salvando…"
        errorMessage="Não foi possível atualizar a publicação. Tente novamente."
        pending={publication.isPending}
        error={publication.error}
        onClose={closePublication}
        onConfirm={() => { if (selected) publication.mutate(selected); }}
      />
      <AdminConfirmDialog
        open={Boolean(toDelete)}
        tone="danger"
        title="Excluir conta e paróquia?"
        description={
          toDelete
            ? `Esta ação é permanente. ${toDelete.name}${toDelete.ownerEmail ? ` e a conta ${toDelete.ownerEmail}` : ""}, junto com todo o conteúdo cadastrado, serão excluídos.`
            : ""
        }
        confirmLabel="Excluir definitivamente"
        pendingLabel="Excluindo…"
        errorMessage="Não foi possível excluir a conta. Tente novamente."
        pending={removeParish.isPending}
        error={removeParish.error}
        onClose={closeDelete}
        onConfirm={() => { if (toDelete) removeParish.mutate(toDelete); }}
      />
      <AppToaster />
    </div>
  );
}
