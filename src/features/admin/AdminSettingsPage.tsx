import { useQuery } from "@tanstack/react-query";
import { Building2, Check, CheckCircle2, Copy, ExternalLink, Image, Link2, MessageCircleMore, ShieldCheck } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";
import { getTenantBanners } from "../../shared/api/banners";
import { getTenantChurches } from "../../shared/api/churches";
import { getAdminTenantLinks } from "../../shared/api/links";
import { getTenant } from "../../shared/api/tenants";
import { publicParishPath } from "../../shared/lib/publicParishRoutes";
import { buttonClasses } from "../../shared/styles/controls";
import { AdminPage, AdminPageContent, AdminSurface, AdminSurfaceHeader } from "./AdminPage";
import { AdminPageHeader } from "./AdminPageHeader";
import { AdminTenantAddress } from "./AdminTenantAddress";

export function AdminSettingsPage() {
  const { tenantSlug = "" } = useParams();
  const [copiedPage, setCopiedPage] = useState<string | null>(null);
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
    { label: "Igrejas e capelas", icon: Building2, query: churches, ready: churchesCount > 0, value: churchesCount ? `${churchesCount} ${churchesCount === 1 ? "local cadastrado" : "locais cadastrados"}` : "Sem locais cadastrados", path: "paroquia/igrejas", action: "Gerenciar igrejas e capelas" },
    { label: "Destaques da página inicial", icon: Image, query: banners, ready: highlightsCount > 0, value: highlightsCount ? `${highlightsCount} ${highlightsCount === 1 ? "destaque publicado" : "destaques publicados"}` : "Sem destaques publicados", path: "site/destaques", action: "Gerenciar destaques" },
    { label: "Canais oficiais", icon: Link2, query: links, ready: activeLinks > 0, value: activeLinks ? `${activeLinks} ${activeLinks === 1 ? "canal ativo" : "canais ativos"}` : "Sem canais ativos", path: "site/canais", action: "Gerenciar canais" },
  ];

  async function copyUrl(page: "home" | "links", path: string) {
    const fullUrl = `${window.location.origin}${path}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedPage(page);
      toast.success("Endereço copiado");
      window.setTimeout(() => setCopiedPage((current) => (current === page ? null : current)), 2500);
    } catch {
      toast.error("Não foi possível copiar o endereço.");
    }
  }

  const portalPath = publicParishPath("home", tenantSlug);
  const portalUrl = `${window.location.origin}${portalPath}`;
  const shareMessage = `${tenant.data?.name ? `${tenant.data.name}: h` : "H"}orários, agenda e contatos da paróquia em um só lugar. ${portalUrl}`;

  return (
    <AdminPage
      header={
        <AdminPageHeader
          title="Publicação"
          description="Compartilhe os endereços públicos, acompanhe a prontidão do site e gerencie o identificador da paróquia."
          publicHref={portalPath}
          publicLabel="Ver site público"
          publicShortLabel="Ver site"
        />
      }
    >
      <AdminPageContent width="narrow">
        <AdminSurface labelledBy="public-addresses-title">
          <AdminSurfaceHeader
            id="public-addresses-title"
            title="Endereços públicos"
            description="Compartilhe estes links com os fiéis nas redes sociais, avisos e grupos da paróquia."
          />
          <dl className="m-0 mt-4 divide-y divide-line">
            {([
              { page: "home", label: "Portal da paróquia" },
              { page: "links", label: "Página de canais oficiais" },
            ] as const).map(({ page, label }) => {
              const path = publicParishPath(page, tenantSlug);
              const isCopied = copiedPage === page;
              return (
                <div key={page} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0 flex-1 basis-52">
                    <dt className="text-sm font-semibold text-ink">{label}</dt>
                    <dd className="m-0 mt-0.5">
                      <Link
                        to={path}
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-md text-sm font-medium text-primary underline underline-offset-4 [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-focus"
                      >
                        {path}
                        <ExternalLink size={14} className="shrink-0" aria-hidden="true" />
                      </Link>
                    </dd>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void copyUrl(page, path)}
                      className={buttonClasses.secondary.sm}
                    >
                      {isCopied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
                      {isCopied ? "Copiado" : "Copiar link"}
                    </button>
                    {page === "home" ? (
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(shareMessage)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={buttonClasses.ghost.sm}
                      >
                        <MessageCircleMore size={15} aria-hidden="true" />
                        WhatsApp
                        <span className="sr-only"> (abre em nova aba)</span>
                      </a>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </dl>
        </AdminSurface>

        <AdminSurface labelledBy="publication-status-title">
          <AdminSurfaceHeader
            id="publication-status-title"
            title="Prontidão do site"
            description="Confira as informações disponíveis aos visitantes e acesse a área responsável."
          />
          <ul className="m-0 list-none divide-y divide-line p-0">
            {rows.map(({ label, icon: Icon, query, ready, value, path, action }) => (
              <StatusRow
                key={path}
                icon={<Icon size={18} />}
                label={label}
                value={value}
                href={`${base}/${path}`}
                action={action}
                ready={ready && !query.isFetching && !query.isError}
                checking={query.isFetching}
                failed={query.isError}
                onRetry={() => void query.refetch()}
              />
            ))}
          </ul>
        </AdminSurface>

        <AdminTenantAddress key={tenantSlug} tenantSlug={tenantSlug} />
      </AdminPageContent>
    </AdminPage>
  );
}

function StatusRow({ icon, label, value, href, action, ready, checking, failed, onRetry }: {
  icon: ReactNode; label: string; value: string; href: string; action: string;
  ready: boolean; checking: boolean; failed: boolean; onRetry: () => void;
}) {
  return (
    <li className="flex min-h-16 flex-wrap items-center gap-x-3 gap-y-1 py-2">
      <span aria-hidden="true" className={`grid size-7 shrink-0 place-items-center ${ready ? "text-success" : "text-primary"}`}>
        {ready ? <CheckCircle2 size={18} /> : icon}
      </span>
      <span className="min-w-0 flex-1 basis-40">
        <strong className="block text-sm font-semibold">{label}</strong>
        <small role="status" className={`mt-0.5 block text-sm ${failed && !checking ? "text-danger" : "text-muted"}`}>
          {checking ? "Verificando…" : failed ? "Não foi possível verificar" : value}
        </small>
      </span>
      {failed && !checking ? (
        <button type="button" className={buttonClasses.ghost.md} aria-label={`Tentar novamente: ${label}`} onClick={onRetry}>
          Tentar novamente
        </button>
      ) : null}
      <Link to={href} className={buttonClasses.ghost.md}>{action}</Link>
    </li>
  );
}
