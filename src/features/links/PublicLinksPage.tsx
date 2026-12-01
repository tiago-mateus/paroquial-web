import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { useParams } from "react-router-dom";
import { getTenantLinks } from "../../shared/api/links";
import { usePublicChurches } from "../../shared/hooks/usePublicChurches";
import { usePublicTenant } from "../../shared/hooks/usePublicTenant";
import { PublicPageCoverSkeleton } from "../../shared/components/PublicPageCover";
import { SkeletonStatus } from "../../shared/components/PublicSkeleton";
import { ErrorState } from "../../shared/components/PageState";
import { useDocumentTitle } from "../../shared/hooks/useDocumentTitle";
import { LinksPageView } from "./LinksPageView";
import { PublicLinkCardSkeleton } from "./PublicLinkCard";

const mainClass = "min-h-[calc(100dvh-4.5rem)] max-w-none bg-canvas p-0 text-ink";

export function PublicLinksPage() {
  const { tenantSlug = "" } = useParams();
  const tenantQuery = usePublicTenant(tenantSlug);
  const churchesQuery = usePublicChurches(tenantSlug, { enabled: tenantQuery.isSuccess, retry: false });
  const linksQuery = useQuery({ queryKey: ["links", tenantSlug], queryFn: () => getTenantLinks(tenantSlug), enabled: Boolean(tenantSlug) && tenantQuery.isSuccess });
  useDocumentTitle("Links", tenantQuery.data?.name);

  if (tenantQuery.isLoading) return <LinksPageSkeleton />;
  if (tenantQuery.isError || !tenantQuery.data) {
    return <main className={`${mainClass} grid place-items-center p-6`}><ErrorState title="Paróquia não encontrada" description="Confira o endereço acessado ou tente novamente." /></main>;
  }
  if (linksQuery.isLoading) return <LinksPageSkeleton />;
  if (linksQuery.isError) {
    return <main className={`${mainClass} grid place-items-center p-6`}>
      <ErrorState
        title="Não foi possível carregar os links"
        description="Tente novamente em instantes."
        action={<button type="button" onClick={() => linksQuery.refetch()} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-bold text-white hover:bg-primary-hover"><RefreshCw aria-hidden="true" size={16} /> Tentar novamente</button>}
      />
    </main>;
  }

  return <main className={mainClass}>
    <LinksPageView
      tenantSlug={tenantSlug}
      tenant={tenantQuery.data}
      config={tenantQuery.data.linksPage}
      links={linksQuery.data ?? []}
      churches={churchesQuery.isError ? null : churchesQuery.data}
    />
  </main>;
}

function LinksPageSkeleton() {
  return (
    <main className={mainClass}>
      <SkeletonStatus label="Carregando links…">
        <PublicPageCoverSkeleton />
        <div className="mx-auto mt-5 grid max-w-4xl gap-3 px-5 sm:mt-8 sm:px-6 md:grid-cols-2 md:gap-4">
          {[0, 1, 2, 3].map(item => <PublicLinkCardSkeleton key={item} short={item % 2 === 1} />)}
        </div>
      </SkeletonStatus>
    </main>
  );
}
