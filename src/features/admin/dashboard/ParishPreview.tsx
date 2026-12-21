import { useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { ExternalLink, Smartphone } from "lucide-react";
import { publicParishPath } from "../../../shared/lib/publicParishRoutes";
import { milestone } from "./activation";

export function ParishPreview({ slug, plan }: { slug: string; plan: string }) {
  const { state } = useLocation();
  const [page, setPage] = useState<"links" | "home" | "calendar" | "churches">(
    state?.preview === "calendar" || state?.preview === "churches" ? state.preview : "links",
  );
  const [expanded, setExpanded] = useState(false);
  const [wide, setWide] = useState(() => matchMedia("(min-width: 1024px)").matches);
  useEffect(() => {
    const media = matchMedia("(min-width: 1024px)");
    const resize = () => setWide(media.matches);
    media.addEventListener("change", resize);
    return () => media.removeEventListener("change", resize);
  }, []);
  const path = publicParishPath(page, slug);
  return <aside className="min-w-0 self-start lg:col-start-2 lg:row-start-1 lg:sticky lg:top-6">
    <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}
      className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-line bg-surface font-semibold text-primary lg:hidden">
      <Smartphone size={17} />{expanded ? "Recolher prévia" : "Visualizar prévia"}
    </button>
    {(wide || expanded) && <div className="mx-auto mt-3 max-w-[390px] lg:mt-0">
      <div className="mb-3 flex items-center justify-between gap-2">
        <strong className="text-sm">Prévia privada</strong>
        <a href={path + "?previa=painel"} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-primary">Ampliar <ExternalLink size={14} /></a>
      </div>
      <div role="group" aria-label="Página da prévia" className="mb-3 grid grid-cols-4 rounded-xl border border-line bg-surface p-1 text-sm">
        {(["links","home","calendar","churches"] as const).map(id => <button type="button" key={id} aria-pressed={page === id} onClick={() => setPage(id)}
          className="min-h-10 rounded-lg px-0.5 text-xs font-semibold aria-pressed:bg-selection aria-pressed:text-primary">{({links: "Canais", home: "Início", calendar: "Agenda", churches: "Igrejas"})[id]}</button>)}
      </div>
      <iframe key={path} title="Prévia privada do site da paróquia" src={path + "?previa=painel"}
        onLoad={() => milestone(slug, "first_site_preview", plan)}
        className="block h-[min(62dvh,620px)] min-h-80 w-full rounded-[1.75rem] border-[6px] border-ink bg-surface shadow-lg" />
      <p className="mt-3 text-center text-xs leading-5 text-muted">{page === "links" ? "Quem receber o link da paróquia verá esta página de canais." : page === "home" ? "No Início, os fiéis encontram os destaques e a agenda." : page === "calendar" ? "Confira as datas e os horários das celebrações." : "Confira os endereços e as rotas para cada igreja."}</p>
    </div>}
  </aside>;
}