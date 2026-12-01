import { CalendarDays, Home, type LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { usePublicChurches } from "../../shared/hooks/usePublicChurches";
import { publicParishPath, type PublicParishPage } from "../../shared/lib/publicParishRoutes";
import { ChurchIcon } from "../churches/ChurchIcon";

const shortcuts: { page: PublicParishPage; title: string; hint: string; icon: LucideIcon }[] = [
  { page: "calendar", title: "Agenda", hint: "Missas e eventos", icon: CalendarDays },
  { page: "churches", title: "Igrejas", hint: "Mapa e como chegar", icon: ChurchIcon },
  { page: "home", title: "Início", hint: "Avisos e liturgia do dia", icon: Home },
];

/**
 * Tells visitors who arrive on the links page (for example from the Instagram bio)
 * that the parish site has more than these links. It is shown to everyone: in-app
 * browsers cannot be detected reliably, and the page works as an entry point anyway.
 */
export function ParishShortcuts({ tenantSlug, className = "" }: { tenantSlug: string; className?: string }) {
  const churches = usePublicChurches(tenantSlug, { retry: false });
  // Hide the map shortcut when it leads to a locked or empty page; avoids a dead end.
  const hideChurches = churches.isError || (churches.isSuccess && churches.data.length === 0);
  const items = shortcuts.filter((item) => !(hideChurches && item.page === "churches"));

  return (
    <nav aria-labelledby="parish-shortcuts-heading" className={className}>
      <h2 id="parish-shortcuts-heading" className="m-0 mb-2 text-sm font-semibold text-muted">Veja também</h2>
      <div className="grid auto-cols-fr grid-flow-col gap-2">
        {items.map(({ page, title, hint, icon: Icon }) => (
          <Link
            key={page}
            to={publicParishPath(page, tenantSlug)}
            className="flex min-h-[4.5rem] min-w-0 flex-col justify-center gap-0.5 rounded-xl border border-line bg-surface px-3 py-2.5 text-ink transition-colors hover:bg-selection focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none"
          >
            <span className="flex items-center gap-1.5 text-sm font-bold"><Icon aria-hidden="true" size={18} className="shrink-0 text-primary" />{title}</span>
            <span className="text-xs leading-4 text-muted">{hint}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
