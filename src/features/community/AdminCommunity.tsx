import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { PageState } from "../../shared/components/PageState";
import { publicParishPath } from "../../shared/lib/publicParishRoutes";
import { buttonClasses as buttons } from "../../shared/styles/controls";
import { AdminSectionTabs } from "../admin/AdminSectionTabs";
import { AdminPage, AdminPageContent, AdminSurface, AdminSurfaceHeader } from "../admin/AdminPage";
import { community, failure, type Summary } from "./community";
import { Feed } from "./Feed";

export default function AdminCommunity() {
  const { tenantSlug = "" } = useParams();
  return (
    <AdminPage header={<AdminSectionTabs compact />}>
      <AdminPageContent width="narrow">
        <Panel key={tenantSlug} slug={tenantSlug} />
      </AdminPageContent>
    </AdminPage>
  );
}

function Panel({ slug }: { slug: string }) {
  const client = useQueryClient();
  const [filter, setFilter] = useState("published");
  const summary = useQuery({
    queryKey: ["community", slug, "summary"],
    staleTime: 0,
    queryFn: () => community<Summary>(slug, true, "summary"),
    refetchInterval: 60000,
    retry: false,
  });
  const update = useMutation({
    mutationFn: ({ path, body }: { path: string; body: unknown }) => community(slug, true, path, "PATCH", body),
    onSuccess: async (_, { path }) => {
      if (path === "settings") await client.invalidateQueries({ queryKey: ["tenant", slug] });
      await client.invalidateQueries({ queryKey: ["community", slug] });
    },
  });
  if (summary.isPending) return <p role="status">Carregando comunidade…</p>;
  if (summary.isError)
    return (
      <PageState
        title={failure(summary.error)}
        action={
          <button className={buttons.secondary.md} onClick={() => void summary.refetch()}>
            Tentar novamente
          </button>
        }
      />
    );
  const data = summary.data;
  const enabled = data.communityEnabled;
  const moderate = (id: string, action: string) => update.mutate({ path: "intentions/" + id, body: { action } });
  return (
    <>
      <h1 className="m-0 font-display text-3xl">Comunidade</h1>
      <AdminSurface>
        <AdminSurfaceHeader
          title="Mural de intenções"
          description="Qualquer visitante pode publicar imediatamente. A secretaria acompanha as denúncias. Três denúncias distintas ocultam a intenção até a revisão."
        />
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            className={enabled ? buttons.secondary.md : buttons.primary.md}
            disabled={update.isPending}
            onClick={() => update.mutate({ path: "settings", body: { communityEnabled: !enabled } })}
          >
            {enabled ? "Desativar mural" : "Ativar mural"}
          </button>
          {enabled && (
            <Link className={buttons.ghost.md} to={publicParishPath("community", slug)}>
              Ver mural
            </Link>
          )}
        </div>
      </AdminSurface>
      {update.isError && (
        <p role="alert" className="text-danger">
          {failure(update.error)}
        </p>
      )}
      <AdminSurface>
        <AdminSurfaceHeader
          title="Últimos 30 dias"
          description="As denúncias pendentes incluem também as de intenções expiradas."
        />
        <dl className="mb-0 grid grid-cols-2 gap-4 sm:grid-cols-4">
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
              <dd className="m-0 text-2xl font-semibold">{count}</dd>
            </div>
          ))}
        </dl>
      </AdminSurface>
      <div className="flex flex-wrap gap-2">
        {[
          ["published", "Publicadas"],
          ["reported", "Denunciadas"],
          ["removed", "Removidas"],
        ].map(([id, label]) => (
          <button
            key={id}
            className={filter === id ? buttons.primary.md : buttons.secondary.md}
            aria-pressed={filter === id}
            onClick={() => setFilter(id)}
          >
            {label}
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
              <span className="mr-auto text-sm text-muted">
                {item.prayers} {item.prayers === 1 ? "oração" : "orações"}
              </span>
              {filter === "removed" ? (
                Date.parse(item.createdAt) + 30 * 86400000 > Date.now() ? (
                  <button
                    className={buttons.secondary.md}
                    disabled={update.isPending}
                    onClick={() => moderate(item.id, "restore")}
                  >
                    Restaurar
                  </button>
                ) : (
                  "Expirada"
                )
              ) : (
                <>
                  {filter === "reported" && (
                    <button
                      className={buttons.secondary.md}
                      disabled={update.isPending}
                      onClick={() => moderate(item.id, "keep")}
                    >
                      Manter
                    </button>
                  )}
                  <button
                    className={buttons.danger.md}
                    disabled={update.isPending}
                    onClick={() => moderate(item.id, "remove")}
                  >
                    Remover
                  </button>
                </>
              )}
            </div>
          </>
        )}
      </Feed>
    </>
  );
}
