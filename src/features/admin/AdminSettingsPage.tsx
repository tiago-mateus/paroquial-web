import { publicParishPath } from "../../shared/lib/publicParishRoutes";
import { useQuery } from "@tanstack/react-query";
import { Building2, CheckCircle2, ChevronRight, Image, Link2, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { getTenantBanners } from "../../shared/api/banners";
import { getTenantChurches } from "../../shared/api/churches";
import { getAdminTenantLinks } from "../../shared/api/links";
import { getTenant } from "../../shared/api/tenants";
import { AdminPageHeader } from "./AdminPageHeader";
import { AdminPage, AdminPageContent, AdminSurface, AdminSurfaceHeader } from "./AdminPage";

export function AdminSettingsPage() {
  const { tenantSlug = "" } = useParams();
  const tenant = useQuery({ queryKey: ["tenant", tenantSlug], queryFn: () => getTenant(tenantSlug), enabled: Boolean(tenantSlug) });
  const churches = useQuery({ queryKey: ["churches", tenantSlug], queryFn: () => getTenantChurches(tenantSlug), enabled: Boolean(tenantSlug), retry: false });
  const links = useQuery({ queryKey: ["admin", "links", tenantSlug], queryFn: () => getAdminTenantLinks(tenantSlug), enabled: Boolean(tenantSlug), retry: false });
  const banners = useQuery({ queryKey: ["banners", tenantSlug], queryFn: () => getTenantBanners(tenantSlug), enabled: Boolean(tenantSlug), retry: false });
  const activeLinks = links.data?.filter((link) => link.isActive !== false).length ?? 0;

  return <AdminPage header={<AdminPageHeader title="Situação do site" description="Confira as informações disponíveis no site e acesse a área responsável." />}><AdminPageContent><AdminSurface labelledBy="publication-status-title"><AdminSurfaceHeader id="publication-status-title" title="Informações disponíveis" description="Dados que alimentam as telas públicas" /><StatusRow icon={<ShieldCheck size={18} />} label="Identidade da paróquia" value={tenant.isLoading ? "Verificando" : tenant.isError ? "Indisponível" : tenant.data?.name ?? "Indisponível"} href={`/${tenantSlug}/admin/paroquia/dados`} ready={!tenant.isLoading && !tenant.isError && Boolean(tenant.data?.name && (tenant.data.telefone || tenant.data.contato))} /><StatusRow icon={<Image size={18} />} label="Destaques da página inicial" value={banners.isLoading ? "Verificando" : banners.isError ? "Indisponível" : `${banners.data?.length ?? 0} publicados`} href={`/${tenantSlug}/admin/site/destaques`} ready={!banners.isLoading && !banners.isError && Boolean(banners.data?.length)} /><StatusRow icon={<Building2 size={18} />} label="Igrejas e capelas" value={churches.isLoading ? "Verificando" : churches.isError ? "Indisponível" : `${churches.data?.length ?? 0} locais`} href={`/${tenantSlug}/admin/paroquia/igrejas`} ready={!churches.isLoading && !churches.isError && Boolean(churches.data?.length)} /><StatusRow icon={<Link2 size={18} />} label="Canais oficiais" value={links.isLoading ? "Verificando" : links.isError ? "Indisponível" : `${activeLinks} ativos`} href={`/${tenantSlug}/admin/site/canais`} ready={!links.isLoading && !links.isError && activeLinks > 0} /></AdminSurface>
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

function StatusRow({ icon, label, value, href, ready }: { icon: ReactNode; label: string; value: string; href: string; ready: boolean }) {
  return <Link to={href} className="flex min-h-16 items-center gap-3 border-b border-line px-1 py-3 last:border-b-0 hover:bg-selection/35 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus">
    <span aria-hidden="true" className={`grid size-7 shrink-0 place-items-center ${ready ? "text-success" : "text-primary"}`}>{ready ? <CheckCircle2 size={18} /> : icon}</span>
    <span className="min-w-0 flex-1">
      <strong className="block text-sm font-semibold">{label}</strong>
      <small className="mt-0.5 block text-sm text-muted [overflow-wrap:anywhere]">{value}</small>
    </span>
    <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-muted" />
  </Link>;
}
