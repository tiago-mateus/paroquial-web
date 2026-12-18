import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Trash2 } from "lucide-react";
import { useState } from "react";
import { useParams } from "react-router-dom";
import { toast } from "sonner";
import { publicParishPath } from "../../shared/lib/publicParishRoutes";
import { buttonClasses as buttons } from "../../shared/styles/controls";
import { AdminConfirmDialog } from "../admin/AdminConfirmDialog";
import { AdminNotice } from "../admin/AdminNotice";
import { AdminPage, AdminPageContent, AdminSurface, AdminSurfaceHeader } from "../admin/AdminPage";
import { AdminPageHeader } from "../admin/AdminPageHeader";
import { AdminErrorState, AdminLoadingState } from "../admin/AdminStates";
import { AdminSwitch } from "../admin/AdminSwitch";
import { community, failure, type Summary } from "./community";
import { Feed } from "./Feed";

type ConfirmAction =
  | { kind: "disable" }
  | { kind: "remove"; id: string };

export default function AdminCommunity() {
  const { tenantSlug = "" } = useParams();
  return <Panel key={tenantSlug} slug={tenantSlug} />;
}

function Panel({ slug }: { slug: string }) {
  const client = useQueryClient();
  const [filter, setFilter] = useState("published");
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
      toast.success(successMessage);
    },
  });

  const enabled = Boolean(summary.data?.communityEnabled);

  const header = (
    <AdminPageHeader
      title="Comunidade"
      description="Ative o mural de intenções de oração e acompanhe denúncias da comunidade."
      publicHref={enabled ? publicParishPath("community", slug) : undefined}
      publicLabel="Ver mural público"
      publicShortLabel="Ver mural"
    />
  );

  if (summary.isPending) {
    return (
      <AdminPage header={header}>
        <AdminPageContent width="narrow">
          <AdminLoadingState label="Carregando comunidade…" variant="list" />
        </AdminPageContent>
      </AdminPage>
    );
  }

  if (summary.isError) {
    return (
      <AdminPage header={header}>
        <AdminPageContent width="narrow">
          <AdminErrorState title={failure(summary.error)} onRetry={() => void summary.refetch()} />
        </AdminPageContent>
      </AdminPage>
    );
  }

  const data = summary.data;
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
      successMessage: "Mural de intenções ativado",
    });
  }

  function handleConfirm() {
    if (!confirm) return;
    if (confirm.kind === "disable") {
      update.mutate({
        path: "settings",
        body: { communityEnabled: false },
        successMessage: "Mural de intenções desativado",
      });
      return;
    }
    moderate(confirm.id, "remove");
  }

  return (
    <AdminPage header={header}>
      <AdminPageContent width="narrow">
        <AdminSurface>
          <AdminSurfaceHeader
            title="Mural de intenções"
            description="Visitantes podem publicar pedidos de oração. Três denúncias distintas ocultam a intenção automaticamente até a revisão da secretaria."
          />
          <div className="mt-3">
            <AdminSwitch
              label={enabled ? "Mural ativo no site público" : "Mural desativado"}
              hint={enabled ? "Desative para ocultar o mural dos visitantes sem perder o histórico." : "Ative para permitir que os fiéis publiquem e rezem pelas intenções."}
              checked={enabled}
              disabled={update.isPending}
              onChange={toggleWall}
            />
          </div>
        </AdminSurface>

        {update.isError && !confirm ? (
          <AdminNotice>{failure(update.error)}</AdminNotice>
        ) : null}

        <AdminSurface>
          <AdminSurfaceHeader
            title="Últimos 30 dias"
            description="As denúncias pendentes incluem também as de intenções expiradas."
          />
          <dl className="mb-0 mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {(
              [
                ["Intenções", data.intentions],
                ["Orações", data.prayers],
                ["Sem orações", data.unanswered],
                ["Denúncias pendentes", data.reports],
              ] as const
            ).map(([label, count]) => (
              <div key={label}>
                <dt className="text-sm text-muted">{label}</dt>
                <dd className="m-0 text-2xl font-semibold tabular-nums">{count}</dd>
              </div>
            ))}
          </dl>
        </AdminSurface>

        <div role="group" aria-label="Filtrar intenções" className="flex flex-wrap gap-2">
          {[
            { id: "published", label: "Publicadas", count: undefined },
            { id: "reported", label: "Denunciadas", count: data.reports > 0 ? data.reports : undefined },
            { id: "removed", label: "Removidas", count: undefined },
          ].map(({ id, label, count }) => (
            <button
              key={id}
              type="button"
              className={filter === id ? buttons.primary.md : buttons.secondary.md}
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
            >
              <span>{label}</span>
              {count !== undefined ? (
                <span className={`rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${filter === id ? "bg-white/20 text-white" : "bg-warning/15 text-warning"}`}>
                  {count}
                </span>
              ) : null}
            </button>
          ))}
        </div>

        <Feed slug={slug} admin filter={filter}>
          {(item) => (
            <>
              {!!item.reasons?.length && (
                <span className="text-sm text-warning">
                  {item.state === "hidden" ? "Oculta · " : ""}Denúncias ({item.reasons.length}) ·{" "}
                  {[...new Set(item.reasons)].join(", ")}
                </span>
              )}
              <div className="flex flex-wrap items-center gap-3">
                <span className="mr-auto text-sm tabular-nums text-muted">
                  {item.prayers} {item.prayers === 1 ? "oração" : "orações"}
                </span>
                {filter === "removed" ? (
                  Date.parse(item.createdAt) + 30 * 86400000 > Date.now() ? (
                    <button
                      type="button"
                      className={buttons.secondary.md}
                      disabled={update.isPending}
                      onClick={() => moderate(item.id, "restore")}
                    >
                      Restaurar
                    </button>
                  ) : (
                    <span className="text-sm text-muted">Expirada</span>
                  )
                ) : (
                  <>
                    {filter === "reported" && (
                      <button
                        type="button"
                        className={buttons.secondary.md}
                        disabled={update.isPending}
                        onClick={() => moderate(item.id, "keep")}
                      >
                        Manter
                      </button>
                    )}
                    <button
                      type="button"
                      className={buttons.danger.md}
                      disabled={update.isPending}
                      onClick={() => {
                        update.reset();
                        setConfirm({ kind: "remove", id: item.id });
                      }}
                    >
                      Remover
                    </button>
                  </>
                )}
              </div>
            </>
          )}
        </Feed>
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
