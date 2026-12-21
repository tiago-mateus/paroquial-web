import { useState } from "react";
import { ArrowUpRight, MessageCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { trackProductEvent } from "../../../shared/lib/productAnalytics";
import { buttonClasses } from "../../../shared/styles/controls";
import { assistanceUrl, readDismissed, remember } from "./activation";
import type { CommercialStatus } from "./useCommercialStatus";

export function PlanDiscovery({ slug, name, data }: {slug: string; name: string; data: CommercialStatus}) {
  const { plan, usage, limits } = data;
  const marker = "discovery-" + plan;
  const [hidden, hide] = useState(() => readDismissed(slug, marker));
  const [solo, setSolo] = useState(() => readDismissed(slug, "solo"));
  const contact = plan === "pro" && !solo && assistanceUrl(name);
  const base = "/" + slug + "/admin/";
  const capela = usage.churches === 1 && (limits.churches === null || limits.churches > 1);
  const highlight = usage.highlights === 0 && (limits.highlights === null || limits.highlights > 0);
  if (hidden) return null;
  if (!["premium", "pro"].includes(plan) || (!contact && !capela && !highlight)) return null;
  return <section className="rounded-2xl border border-line bg-surface p-5">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="m-0 font-display text-xl">Explore o {plan === "pro" ? "Pro" : "Essencial"}</h2>
      <button type="button" className="min-h-10 text-sm font-semibold text-muted" onClick={() => { remember(slug, marker); hide(true); }}>Dispensar sugestões</button>
    </div>
    {contact && <div className="mb-3 border-b border-line pb-3">
      <p className="my-2 text-sm leading-6">A implantação assistida está incluída no Pro. Nossa equipe pode ajudar a organizar as comunidades e a programação.</p>
      <div className="flex flex-wrap gap-2">
        <a href={contact} target="_blank" rel="noopener noreferrer" className={buttonClasses.primary.md}
          onClick={() => trackProductEvent("assisted_setup_requested", { plan, channel: "whatsapp" })}>
          <MessageCircle size={16} /> Solicitar implantação assistida
        </a>
        <button type="button" className={buttonClasses.ghost.md} onClick={() => { remember(slug,"solo"); setSolo(true); }}>Prefiro configurar por conta própria</button>
      </div>
    </div>}
    {capela && <p className="mb-1 mt-2 text-sm text-muted">{limits.churches === null ? "Cadastre todas as comunidades, sem limite de igrejas." : `Organize a agenda de até ${limits.churches} igrejas e capelas.`} <Link className="inline-flex min-h-10 items-center font-bold text-primary" to={base + "paroquia/igrejas?action=new"}>Adicionar capela <ArrowUpRight size={15}/></Link></p>}
    {highlight && <p className="m-0 text-sm text-muted">Divulgue festas e campanhas na página inicial{limits.highlights !== null ? ` com até ${limits.highlights} destaques` : ""}. <Link className="inline-flex min-h-10 items-center font-bold text-primary" to={base + "site/destaques?action=new"}>Criar destaque <ArrowUpRight size={15}/></Link></p>}
  </section>;
}