import { useState } from "react";
import { Church, ExternalLink, LogOut, Search, X } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, Navigate } from "react-router-dom";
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
const statusColors = { published: "bg-success/10 text-success", draft: "bg-selection text-ink", suspended: "bg-danger/10 text-danger" };
const filters = [
  { value: "all", count: "total", label: "Todas" },
  { value: "published", count: "published", label: "Publicadas" },
  { value: "draft", count: "draft", label: "Em preparação" },
  { value: "suspended", count: "suspended", label: "Suspensas" },
] as const;
type PublicationStatus = keyof typeof statusLabels;
type Filter = typeof filters[number]["value"];
type Parish = { id: string; name: string; slug: string; city: string | null; state: string | null; status: PublicationStatus; plan: string | null; ownerEmail: string | null };
type Directory = {
  items: Parish[];
  hasMore: boolean;
  counts: Record<typeof filters[number]["count"], number>;
};
const planLabels: Record<string, string> = { free: "Gratuito", basic: "Básico", premium: "Premium", pro: "Pro" };

export function PlatformParishesPage() {
  useDocumentTitle("Gestão de paróquias", "Paroquial");
  const client = useQueryClient();
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Parish | null>(null);
  const directory = useQuery({
    queryKey: ["platform-parishes", filter, appliedSearch, page],
    queryFn: ({ signal }) => apiFetch<Directory>(`${endpoint}?${new URLSearchParams({ status: filter, search: appliedSearch, page: String(page) })}`, { signal }),
    retry: false,
    gcTime: 0,
  });
  const publication = useMutation({
    mutationFn: (parish: Parish) => apiFetch<void>(`${endpoint}/${parish.id}/publication`, {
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
  const signOut = useMutation({ mutationFn: logout, onSuccess: () => client.clear() });
  const accessError = (directory.error as ApiError | null)?.code;
  if (accessError === "UNAUTHORIZED" || signOut.isSuccess) return <Navigate to="/login?continuar=gestao" replace />;

  function closePublication() {
    if (publication.isPending) return;
    setSelected(null);
    publication.reset();
  }

  return <div className="admin-theme min-h-dvh bg-canvas text-ink">
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex min-h-18 max-w-6xl flex-wrap items-center justify-between gap-x-3 px-4 sm:px-8">
        <Link to="/" aria-label="Paroquial, início" className="inline-flex min-h-11 items-center gap-2 font-display text-2xl font-medium text-primary"><Church size={25} aria-hidden="true" /> paroquial.</Link>
        <button type="button" className={buttonClasses.ghost.md} onClick={() => signOut.mutate()} disabled={signOut.isPending}>
          <LogOut size={17} aria-hidden="true" />{signOut.isPending ? "Saindo…" : "Sair"}
        </button>
      </div>
    </header>
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-8 sm:py-12">
      <h1 className="m-0 font-display text-4xl font-medium tracking-tight sm:text-5xl">Gestão de paróquias</h1>
      {signOut.isError && <p role="alert" className="text-danger">Não foi possível sair. Tente novamente.</p>}
      {accessError === "FORBIDDEN" ? <ErrorState className="mt-8" title="Acesso restrito" description="Entre com uma conta verificada autorizada pela equipe do Paroquial." /> : <>
        <p className="mb-8 mt-3 text-muted">Acompanhe a conversão e gerencie a publicação das páginas.</p>
        {directory.isSuccess && <PlatformAnalytics />}
        <section aria-label="Diretório de paróquias" className="overflow-hidden rounded-2xl border border-line bg-surface">
          <div className="space-y-4 border-b border-line p-4 sm:p-5">
            <form role="search" onSubmit={event => { event.preventDefault(); setAppliedSearch(search.trim()); setPage(1); }} className="flex items-end gap-2">
              <label className="min-w-0 flex-1 sm:max-w-md">
                <span className="mb-2 block text-sm font-semibold">Buscar paróquia</span>
                <input type="search" className={fieldClasses.md} value={search} onChange={event => {
                  const value = event.target.value;
                  setSearch(value);
                  if (!value) { setAppliedSearch(""); setPage(1); }
                }} maxLength={100} placeholder="Nome ou cidade" />
              </label>
              <button type="submit" className={buttonClasses.secondary.md}><Search size={18} aria-hidden="true" /> Buscar</button>
              {appliedSearch ? (
                <button
                  type="button"
                  onClick={() => { setSearch(""); setAppliedSearch(""); setPage(1); }}
                  className={buttonClasses.ghost.md}
                >
                  <X size={16} aria-hidden="true" />Limpar
                </button>
              ) : null}
            </form>
            <div role="group" aria-label="Filtrar por situação" className="flex flex-wrap gap-2">
              {filters.map(item => <button type="button" key={item.value} aria-pressed={filter === item.value}
                className={filter === item.value ? buttonClasses.primary.md : buttonClasses.ghost.md}
                onClick={() => { setFilter(item.value); setPage(1); }}>
                {item.label}{directory.data && <span className="tabular-nums">{directory.data.counts[item.count]}</span>}
              </button>)}
            </div>
          </div>
          {directory.isPending ? <LoadingState title="Carregando paróquias…" />
            : directory.isError ? <ErrorState title="Não foi possível carregar as paróquias" action={<button className={buttonClasses.secondary.md} onClick={() => void directory.refetch()}>Tentar novamente</button>} />
              : directory.data.items.length === 0 ? <EmptyState title="Nenhuma paróquia encontrada" description="Altere a busca ou selecione outra situação." />
                : <ul className="m-0 list-none divide-y divide-line p-0">{directory.data.items.map(parish => <li key={parish.id} className="grid min-w-0 gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_10rem] sm:items-center sm:p-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_17rem]">
                  <div className="min-w-0">
                    <strong className="block break-words text-base">{parish.name}</strong>
                    <p className="mb-0 mt-1 break-words text-sm text-muted">{[parish.city, parish.state].filter(Boolean).join(" · ") || `/${parish.slug}`}</p>
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className={`rounded-md px-2 py-1 font-semibold ${statusColors[parish.status]}`}>{statusLabels[parish.status]}</span>
                      <span className="text-muted">{parish.plan ? planLabels[parish.plan] ?? parish.plan : "Sem plano vinculado"}</span>
                    </div>
                    <p className="mb-0 mt-1 break-all text-sm text-muted">{parish.ownerEmail ?? "Sem conta responsável vinculada"}</p>
                  </div>
                  <div className="flex flex-wrap gap-2 sm:justify-end">
                    {parish.status === "published" && <Link className={buttonClasses.ghost.md} to={publicParishRootPath(parish.slug)} target="_blank" rel="noopener noreferrer" aria-label={`Abrir site de ${parish.name} (nova aba)`}><ExternalLink size={17} aria-hidden="true" />Ver site</Link>}
                    <button type="button" className={buttonClasses.secondary.md}
                      aria-label={`${parish.status === "suspended" ? "Remover suspensão" : "Suspender página"}: ${parish.name}`}
                      onClick={() => { publication.reset(); setSelected(parish); }}>{parish.status === "suspended" ? "Remover suspensão" : "Suspender página"}</button>
                  </div>
                </li>)}</ul>}
          {(page > 1 || directory.data?.hasMore) && <nav aria-label="Paginação de paróquias" className="flex flex-wrap items-center justify-between gap-2 border-t border-line p-4">
            <button type="button" className={buttonClasses.ghost.md} disabled={page === 1} onClick={() => setPage(value => value - 1)}>Anterior</button>
            <span className="text-sm text-muted">Página {page}</span>
            <button type="button" className={buttonClasses.ghost.md} disabled={!directory.data?.hasMore} onClick={() => setPage(value => value + 1)}>Próxima</button>
          </nav>}
        </section>
      </>}
    </main>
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
    <AppToaster />
  </div>;
}
