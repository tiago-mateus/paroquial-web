import { publicParishPath } from "../../shared/lib/publicParishRoutes";
import { useQuery } from "@tanstack/react-query";
import { Building2, CheckCircle2, Image, Link2, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { getTenantBanners } from "../../shared/api/banners";
import { getTenantChurches } from "../../shared/api/churches";
import { getAdminTenantLinks } from "../../shared/api/links";
import { getTenant } from "../../shared/api/tenants";
import { buttonClasses } from "../../shared/styles/controls";
import { AdminPageHeader } from "./AdminPageHeader";
import { AdminPage, AdminPageContent, AdminSurface, AdminSurfaceHeader } from "./AdminPage";

export function AdminSettingsPage() {
  const { tenantSlug = "" } = useParams();
  const tenant = useQuery({ queryKey: ["tenant", tenantSlug], queryFn: () => getTenant(tenantSlug), enabled: Boolean(tenantSlug) });
  const churches = useQuery({ queryKey: ["churches", tenantSlug], queryFn: () => getTenantChurches(tenantSlug), enabled: Boolean(tenantSlug), retry: false });
  const links = useQuery({ queryKey: ["admin", "links", tenantSlug], queryFn: () => getAdminTenantLinks(tenantSlug), enabled: Boolean(tenantSlug), retry: false });
  const banners = useQuery({ queryKey: ["banners", tenantSlug], queryFn: () => getTenantBanners(tenantSlug), enabled: Boolean(tenantSlug), retry: false });
  const activeLinks = links.data?.filter((link) => link.isActive !== false).length ?? 0;
  const highlightsCount = banners.data?.length ?? 0;
  const churchesCount = churches.data?.length ?? 0;
  const hasIdentity = Boolean(tenant.data?.name && (tenant.data.telefone || tenant.data.contato));
  const base = `/${tenantSlug}/admin`;
  const rows = [
    { label: "Identidade da paróquia", icon: ShieldCheck, query: tenant, ready: hasIdentity, value: hasIdentity ? "Nome e contato disponíveis" : "Dados de identificação ou contato incompletos", path: "paroquia/dados", action: "Editar dados e contato" },
    { label: "Destaques da página inicial", icon: Image, query: banners, ready: highlightsCount > 0, value: highlightsCount ? `${highlightsCount} ${highlightsCount === 1 ? "destaque publicado" : "destaques publicados"}` : "Sem destaques publicados", path: "site/destaques", action: "Gerenciar destaques" },
    { label: "Igrejas e capelas", icon: Building2, query: churches, ready: churchesCount > 0, value: churchesCount ? `${churchesCount} ${churchesCount === 1 ? "local cadastrado" : "locais cadastrados"}` : "Sem locais cadastrados", path: "paroquia/igrejas", action: "Gerenciar igrejas e capelas" },
    { label: "Canais oficiais", icon: Link2, query: links, ready: activeLinks > 0, value: activeLinks ? `${activeLinks} ${activeLinks === 1 ? "canal ativo" : "canais ativos"}` : "Sem canais ativos", path: "site/canais", action: "Gerenciar canais" },
  ];

  return <AdminPage header={<AdminPageHeader title="Situação do site" description="Confira as informações disponíveis no site e acesse a área responsável." />}><AdminPageContent>
    <AdminSurface labelledBy="publication-status-title">
      <AdminSurfaceHeader id="publication-status-title" title="Informações disponíveis" />
      <ul className="m-0 list-none divide-y divide-line p-0">
        {rows.map(({ label, icon: Icon, query, ready, value, path, action }) => (
          <StatusRow key={path} icon={<Icon size={18} />} label={label} value={value} href={`${base}/${path}`} action={action}
            ready={ready && !query.isFetching && !query.isError} checking={query.isFetching} failed={query.isError}
            onRetry={() => void query.refetch()} />
        ))}
      </ul>
    </AdminSurface>
    <AdminSurface className="py-5">
      <h2 className="m-0 font-display text-xl">Endereços públicos</h2>
      <dl className="m-0 mt-3 divide-y divide-line">
        {([
          { page: "home", label: "Endereço do portal" },
          { page: "links", label: "Endereço da página de links" },
        ] as const).map(({ page, label }) => {
          const path = publicParishPath(page, tenantSlug);
          return <div key={page} className="py-2">
            <dt className="text-sm font-semibold">{label}</dt>
            <dd className="m-0">
              <Link to={path} className="inline-flex min-h-11 items-center rounded-md text-sm font-medium text-primary underline underline-offset-4 [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-focus">{path}</Link>
            </dd>
          </div>;
        })}
      </dl>
    </AdminSurface>
  </AdminPageContent></AdminPage>;
}

function StatusRow({ icon, label, value, href, action, ready, checking, failed, onRetry }: {
  icon: ReactNode; label: string; value: string; href: string; action: string;
  ready: boolean; checking: boolean; failed: boolean; onRetry: () => void;
}) {
  return <li className="flex min-h-16 flex-wrap items-center gap-x-3 gap-y-1 py-2">
    <span aria-hidden="true" className={`grid size-7 shrink-0 place-items-center ${ready ? "text-success" : "text-primary"}`}>{ready ? <CheckCircle2 size={18} /> : icon}</span>
    <span className="min-w-0 flex-1 basis-40">
      <strong className="block text-sm font-semibold">{label}</strong>
      <small role="status" className={`mt-0.5 block text-sm ${failed && !checking ? "text-danger" : "text-muted"}`}>
        {checking ? "Verificando…" : failed ? "Não foi possível verificar" : value}
      </small>
    </span>
    {failed && !checking ? (
      <button type="button" className={buttonClasses.ghost.md} aria-label={`Tentar novamente: ${label}`} onClick={onRetry}>Tentar novamente</button>
    ) : null}
    <Link to={href} className={buttonClasses.ghost.md}>{action}</Link>
  </li>;
}
