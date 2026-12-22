import type { ReactNode } from "react";
import { PageState } from "../../shared/components/PageState";
import { SkeletonShape, SkeletonStatus } from "../../shared/components/PublicSkeleton";
import { buttonClasses } from "../../shared/styles/controls";
import { failure, type Intention, useIntentions } from "./community";

export function Feed({
  slug,
  tenantId,
  admin = false,
  filter,
  children,
}: {
  slug: string;
  tenantId?: string;
  admin?: boolean;
  filter: string;
  /** Renders the full public card, or only the actions in the admin card. */
  children: (item: Intention) => ReactNode;
}) {
  const feed = useIntentions(slug, admin, filter, tenantId);
  if (feed.isPending && !admin) return <IntentionListSkeleton />;
  if (feed.isPending)
    return (
      <div role="status" aria-label="Carregando intenções" className="grid gap-4">
        {[1, 2].map((n) => (
          <div key={n} className="h-44 rounded-2xl bg-surface motion-safe:animate-pulse" />
        ))}
      </div>
    );
  if (feed.isError && !feed.isFetchNextPageError)
    return (
      <PageState
        title={failure(feed.error)}
        action={
          <button className={buttonClasses.secondary.md} onClick={() => void feed.refetch()}>
            Tentar novamente
          </button>
        }
      />
    );
  const items = feed.data?.pages.flatMap((page) => page.items) ?? [];
  if (!items.length)
    return (
      <PageState
        title={
          admin
            ? "Nenhuma intenção nesta lista"
            : filter === "recent"
              ? "Ainda não há intenções"
              : "Nenhuma intenção aguardando oração"
        }
        description={!admin && filter === "recent" ? "A comunidade está aqui para rezar com você." : undefined}
      />
    );
  return (
    <div className={`grid min-w-0 ${admin ? "gap-4" : "gap-3"}`}>
      {items.map((item) => admin ? (
        <article key={item.id} className="grid min-w-0 gap-4 rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <header className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <strong className="text-primary [overflow-wrap:anywhere]">{item.name || "Anônimo"}</strong>
            {item.forMass ? (
              <span className="rounded-full bg-selection px-2 py-0.5 text-[11px] font-semibold text-primary">
                Missa{item.massDate ? ` · ${item.massDate.split("-").reverse().join("/")}` : ""}{item.massTime ? ` ${item.massTime}` : ""}
              </span>
            ) : null}
            {item.isPublic === false ? (
              <span className="rounded-full bg-canvas px-2 py-0.5 text-[11px] font-semibold text-muted ring-1 ring-line">
                Privada (só secretaria)
              </span>
            ) : null}
            <time dateTime={item.createdAt} className="text-sm text-muted">
              {new Date(item.createdAt).toLocaleString("pt-BR", {
                day: "numeric",
                month: "short",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </time>
          </header>
          <p className="m-0 whitespace-pre-wrap text-base leading-7 [overflow-wrap:anywhere]">{item.content}</p>
          {children(item)}
        </article>
      ) : children(item))}
      {feed.isFetchNextPageError && <p role="alert">{failure(feed.error)}</p>}
      {feed.hasNextPage && (
        <button
          className={buttonClasses.secondary.md}
          disabled={feed.isFetching}
          onClick={() => void feed.fetchNextPage()}
        >
          Carregar mais intenções
        </button>
      )}
    </div>
  );
}

export function IntentionListSkeleton() {
  return (
    <SkeletonStatus label="Carregando intenções">
      <div className="grid min-w-0 gap-3">
        {[1, 2].map((index) => (
          <div key={index} className="grid gap-3 rounded-2xl border border-line bg-surface px-3.5 py-3 sm:px-4">
            <div className="flex items-center gap-2.5">
              <SkeletonShape className="size-9 shrink-0 rounded-full" />
              <div className="grid gap-1.5">
                <SkeletonShape className="h-3 w-24 rounded-md" />
                <SkeletonShape className="h-2.5 w-16 rounded" />
              </div>
            </div>
            <SkeletonShape className="h-4 w-3/4 rounded" />
            <div className="flex min-h-11 items-center justify-between gap-2 border-t border-line pt-2">
              <SkeletonShape className="h-3 w-28 rounded" />
              <SkeletonShape className="h-9 w-20 rounded-xl" />
            </div>
          </div>
        ))}
      </div>
    </SkeletonStatus>
  );
}
