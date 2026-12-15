import type { ReactNode } from "react";
import { PageState } from "../../shared/components/PageState";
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
  children: (item: Intention) => ReactNode;
}) {
  const feed = useIntentions(slug, admin, filter, tenantId);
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
              ? "Compartilhe a primeira intenção"
              : "Nenhuma intenção aguardando oração"
        }
        description={!admin && filter === "recent" ? "A comunidade está aqui para rezar com você." : undefined}
      />
    );
  return (
    <div className="grid min-w-0 gap-4">
      {items.map((item) => (
        <article key={item.id} className="grid min-w-0 gap-4 rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <header className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <strong className="text-primary [overflow-wrap:anywhere]">{item.name || "Anônimo"}</strong>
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
      ))}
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
