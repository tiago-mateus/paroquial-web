import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Check, RotateCcw, Trash2 } from "lucide-react";
import { useState } from "react";
import { useParams } from "react-router-dom";
import { toast } from "sonner";
import { AdminConfirmDialog } from "../admin/AdminConfirmDialog";
import { AdminNotice } from "../admin/AdminNotice";
import { AdminPage, AdminPageContent } from "../admin/AdminPage";
import { AdminSectionTabs } from "../admin/AdminSectionTabs";
import { AdminErrorState, AdminLoadingState } from "../admin/AdminStates";
import { AdminSwitch } from "../admin/AdminSwitch";
import { community, failure, type Summary } from "./community";
import { Feed } from "./Feed";

type ConfirmAction =
  | { kind: "disable" }
  | { kind: "remove"; id: string };

type Filter = "published" | "mass" | "private" | "reported" | "removed";

const filters: ReadonlyArray<{ id: Filter; label: string }> = [
  { id: "published", label: "Publicadas" },
  { id: "mass", label: "Para a Missa" },
  { id: "private", label: "Privadas" },
  { id: "reported", label: "Denunciadas" },
  { id: "removed", label: "Removidas" },
];

export default function AdminCommunity() {
  const { tenantSlug = "" } = useParams();
  return <Panel key={tenantSlug} slug={tenantSlug} />;
}

function Panel({ slug }: { slug: string }) {
  const client = useQueryClient();
  const [selectedFilter, setSelectedFilter] = useState<Filter | null>(null);
  const [confirm, setConfirm] = useState<ConfirmAction | null>(null);
  const summary = useQuery({
    queryKey: ["community", slug, "summary"],
    staleTime: 0,
    queryFn: () => community<Summary>(slug, true, "summary"),
    refetchInterval: 60000,
    retry: false,
  });
  const update = useMutation({
    mutationFn: ({ path, body }: { path: string; body: unknown; successMessage: string }) =>
      community(slug, true, path, "PATCH", body),
    onSuccess: async (_, { path, successMessage }) => {
      setConfirm(null);
      if (path === "settings") await client.invalidateQueries({ queryKey: ["tenant", slug] });
      await client.invalidateQueries({ queryKey: ["community", slug] });
      toast.success(successMessage, { duration: 2000 });
    },
  });

  const enabled = Boolean(summary.data?.communityEnabled);
  const pageHeader = <AdminSectionTabs compact />;

  if (summary.isPending) {
    return (
      <AdminPage className="bg-canvas max-w-full overflow-x-clip" header={pageHeader}>
        <h1 className="sr-only">Comunidade</h1>
        <AdminPageContent width="wide" className="max-w-none gap-4 px-3 pt-3 pb-20 sm:px-6 sm:pt-5 md:px-6 lg:pb-8 xl:px-8">
          <div className="mx-auto w-full max-w-4xl">
            <AdminLoadingState label="Carregando comunidade…" variant="list" />
          </div>
        </AdminPageContent>
      </AdminPage>
    );
  }

  if (summary.isError) {
    return (
      <AdminPage className="bg-canvas max-w-full overflow-x-clip" header={pageHeader}>
        <h1 className="sr-only">Comunidade</h1>
        <AdminPageContent width="wide" className="max-w-none gap-4 px-3 pt-3 pb-20 sm:px-6 sm:pt-5 md:px-6 lg:pb-8 xl:px-8">
          <div className="mx-auto w-full max-w-4xl">
            <AdminErrorState title={failure(summary.error)} onRetry={() => void summary.refetch()} />
          </div>
        </AdminPageContent>
      </AdminPage>
    );
  }

  const data = summary.data;
  const activeFilter: Filter = selectedFilter ?? (data.reports > 0 ? "reported" : "published");

  const moderate = (id: string, action: "keep" | "remove" | "restore") => {
    const messages = {
      keep: "Intenção mantida no mural",
      remove: "Intenção removida",
      restore: "Intenção restaurada",
    } as const;
    update.mutate({ path: "intentions/" + id, body: { action }, successMessage: messages[action] });
  };

  function toggleWall(nextEnabled: boolean) {
    if (!nextEnabled) {
      update.reset();
      setConfirm({ kind: "disable" });
      return;
    }
    update.mutate({
      path: "settings",
      body: { communityEnabled: true },
      successMessage: "Mural ativado",
    });
  }

  function handleConfirm() {
    if (!confirm) return;
    if (confirm.kind === "disable") {
      update.mutate({
        path: "settings",
        body: { communityEnabled: false },
        successMessage: "Mural desativado",
      });
      return;
    }
    moderate(confirm.id, "remove");
  }

  return (
    <AdminPage className="bg-canvas max-w-full overflow-x-clip" header={pageHeader}>
      <h1 className="sr-only">Comunidade</h1>
      <AdminPageContent width="wide" className="max-w-none gap-4 px-3 pt-3 pb-20 sm:px-6 sm:pt-5 md:px-6 lg:pb-8 xl:px-8">
        <section aria-label="Gerenciamento da comunidade" className="mx-auto grid w-full max-w-4xl min-w-0 gap-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <strong className="text-sm font-semibold text-ink">Mural de intenções</strong>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                  enabled ? "bg-selection text-primary" : "bg-canvas text-muted"
                }`}
              >
                {enabled ? "Ativo" : "Desativado"}
              </span>
            </div>
            <AdminSwitch
              label={enabled ? "Ocultar do site" : "Ativar no site"}
              checked={enabled}
              disabled={update.isPending}
              onChange={toggleWall}
            />
          </div>

          {update.isError && !confirm ? <AdminNotice>{failure(update.error)}</AdminNotice> : null}

          <dl className="m-0 grid grid-cols-3 divide-x divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {(
              [
                { label: "Intenções", count: data.intentions, tone: "text-ink" },
                { label: "Orações", count: data.prayers, tone: "text-primary" },
                { label: "Denúncias", count: data.reports, tone: data.reports > 0 ? "text-warning" : "text-ink" },
              ] as const
            ).map(({ label, count, tone }) => (
              <div key={label} className="px-3 py-2.5 text-center sm:px-4 sm:py-3">
                <dt className="text-xs font-medium text-muted">{label}</dt>
                <dd className={`m-0 mt-0.5 text-xl font-bold tabular-nums leading-tight sm:text-2xl ${tone}`}>{count}</dd>
              </div>
            ))}
          </dl>

          <div
            role="tablist"
            aria-label="Filtrar intenções"
            className="flex gap-1 overflow-x-auto rounded-2xl border border-line bg-surface p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {filters.map(({ id, label }) => {
              const active = activeFilter === id;
              const badge =
                id === "reported" && data.reports > 0
                  ? data.reports
                  : id === "mass" && (data.mass ?? 0) > 0
                    ? data.mass ?? null
                    : id === "private" && (data.private ?? 0) > 0
                      ? data.private ?? null
                      : null;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedFilter(id)}
                  className={`inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-focus motion-reduce:transition-none ${
                    active ? "bg-selection text-primary" : "text-muted hover:bg-selection/45 hover:text-ink"
                  }`}
                >
                  <span className="whitespace-nowrap">{label}</span>
                  {badge !== null ? (
                    <span className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums leading-none ${
                      id === "reported" ? "bg-warning/15 text-warning" : "bg-canvas text-muted"
                    }`}>
                      {badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          <Feed slug={slug} admin filter={activeFilter}>
            {(item) => (
              <>
                {item.reasons?.length ? (
                  <p className="m-0 text-xs font-semibold text-warning">
                    {item.state === "hidden" ? "Oculta · " : ""}Denúncias ({item.reasons.length}) ·{" "}
                    {[...new Set(item.reasons)].join(", ")}
                  </p>
                ) : null}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-3">
                  <span className="text-xs font-medium tabular-nums text-muted">
                    {item.prayers} {item.prayers === 1 ? "oração" : "orações"}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {activeFilter === "removed" ? (
                      Date.parse(item.createdAt) + 30 * 86400000 > Date.now() ? (
                        <button
                          type="button"
                          disabled={update.isPending}
                          onClick={() => moderate(item.id, "restore")}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-ink transition-colors hover:bg-selection/55 hover:text-primary focus-visible:outline-2 focus-visible:outline-focus disabled:opacity-50 motion-reduce:transition-none"
                        >
                          <RotateCcw size={13} aria-hidden="true" />
                          Restaurar
                        </button>
                      ) : (
                        <span className="text-xs text-muted">Expirada</span>
                      )
                    ) : (
                      <>
                        {activeFilter === "reported" ? (
                          <button
                            type="button"
                            disabled={update.isPending}
                            onClick={() => moderate(item.id, "keep")}
                            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-primary/20 bg-selection px-3 text-xs font-semibold text-primary transition-colors hover:bg-selection/75 focus-visible:outline-2 focus-visible:outline-focus disabled:opacity-50 motion-reduce:transition-none"
                          >
                            <Check size={13} aria-hidden="true" />
                            Manter
                          </button>
                        ) : null}
                        <button
                          type="button"
                          disabled={update.isPending}
                          onClick={() => {
                            update.reset();
                            setConfirm({ kind: "remove", id: item.id });
                          }}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-danger transition-colors hover:border-danger/30 hover:bg-danger/8 focus-visible:outline-2 focus-visible:outline-focus disabled:opacity-50 motion-reduce:transition-none"
                        >
                          <Trash2 size={13} aria-hidden="true" />
                          Remover
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </>
            )}
          </Feed>
        </section>
      </AdminPageContent>

      <AdminConfirmDialog
        open={confirm !== null}
        icon={confirm?.kind === "disable" ? AlertTriangle : Trash2}
        tone="danger"
        title={confirm?.kind === "disable" ? "Desativar mural de intenções?" : "Remover intenção?"}
        description={
          confirm?.kind === "disable"
            ? "O mural deixará de aparecer no site público até ser ativado novamente. As intenções existentes serão preservadas."
            : "Esta intenção deixará de aparecer no mural público. Você poderá restaurá-la em Removidas dentro de 30 dias."
        }
        confirmLabel={confirm?.kind === "disable" ? "Desativar mural" : "Remover intenção"}
        pendingLabel={confirm?.kind === "disable" ? "Desativando…" : "Removendo…"}
        errorMessage={update.error ? failure(update.error) : "Não foi possível concluir a ação. Tente novamente."}
        pending={update.isPending}
        error={update.error}
        onClose={() => setConfirm(null)}
        onConfirm={handleConfirm}
      />
    </AdminPage>
  );
}
