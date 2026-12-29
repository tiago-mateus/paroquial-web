import { useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { ChevronDown, ExternalLink, LockKeyhole, Smartphone } from "lucide-react";
import { publicParishPath } from "../../../shared/lib/publicParishRoutes";
import { milestone } from "./activation";

export function ParishPreview({ slug, plan, revision = 0, initialPage = "links", initiallyExpanded = false, wideLayout = "lg" }: { slug: string; plan: string; revision?: number; initialPage?: "links" | "home" | "calendar" | "churches"; initiallyExpanded?: boolean; wideLayout?: "lg" | "xl" }) {
  const { state } = useLocation();
  const [page, setPage] = useState<"links" | "home" | "calendar" | "churches">(
    state?.preview === "calendar" || state?.preview === "churches" ? state.preview : initialPage,
  );
  const [expanded, setExpanded] = useState(initiallyExpanded);
  const mediaQuery = wideLayout === "xl" ? "(min-width: 1280px)" : "(min-width: 1024px)";
  const [wide, setWide] = useState(() => matchMedia(mediaQuery).matches);
  useEffect(() => {
    const media = matchMedia(mediaQuery);
    const resize = () => setWide(media.matches);
    media.addEventListener("change", resize);
    return () => media.removeEventListener("change", resize);
  }, [mediaQuery]);
  const path = publicParishPath(page, slug);
  const wideClasses = wideLayout === "xl" ? "xl:col-start-2 xl:row-start-1 xl:sticky xl:top-6" : "lg:col-start-2 lg:row-start-1 lg:sticky lg:top-6";
  return <aside className={`min-w-0 self-start overflow-hidden rounded-2xl border border-line bg-surface ${wideClasses}`}>
    {wide ? <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
      <span className="flex min-w-0 items-center gap-2"><span className="grid size-9 shrink-0 place-items-center rounded-xl bg-selection text-primary"><Smartphone size={18} aria-hidden="true" /></span><span className="min-w-0"><strong className="block text-sm text-ink">Prévia do site</strong><span className="flex items-center gap-1 text-xs text-muted"><LockKeyhole size={11} aria-hidden="true" /> Privada</span></span></span>
      <a href={path + "?previa=painel"} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-primary hover:bg-selection">Ampliar <ExternalLink size={14} aria-hidden="true" /></a>
    </div> : <button type="button" aria-label={expanded ? "Recolher prévia" : "Visualizar prévia"} aria-expanded={expanded} onClick={() => setExpanded(!expanded)}
      className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left font-semibold text-ink hover:bg-selection/40">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-selection text-primary"><Smartphone size={19} aria-hidden="true" /></span>
      <span className="min-w-0 flex-1"><span className="block text-sm">{expanded ? "Recolher prévia" : "Visualizar prévia"}</span><span className="block text-xs font-normal leading-5 text-muted">Site privado</span></span>
      <ChevronDown size={19} className={`shrink-0 text-primary transition-transform duration-200 motion-reduce:transition-none ${expanded ? "rotate-180" : ""}`} aria-hidden="true" />
    </button>}
    {(wide || expanded) && <div className={`mx-auto grid max-w-[425px] gap-3 p-3 sm:p-4 ${!wide ? "animate-signup-panel motion-reduce:animate-none" : ""}`}>
      {!wide && <a href={path + "?previa=painel"} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center justify-end gap-1.5 text-sm font-semibold text-primary">Ampliar prévia <ExternalLink size={14} aria-hidden="true" /></a>}
      <div role="group" aria-label="Página da prévia" className="grid grid-cols-4 gap-1 rounded-xl border border-line bg-canvas p-1 text-sm">
        {(["links","home","calendar","churches"] as const).map(id => <button type="button" key={id} aria-pressed={page === id} onClick={() => setPage(id)}
          className="min-h-11 rounded-lg px-0.5 text-xs font-semibold text-muted transition-all duration-200 hover:bg-surface aria-pressed:bg-surface aria-pressed:text-primary aria-pressed:shadow-xs motion-reduce:transition-none">{({links: "Canais", home: "Início", calendar: "Agenda", churches: "Igrejas"})[id]}</button>)}
      </div>
      <iframe key={`${path}:${revision}`} title="Prévia privada do site da paróquia" src={path + "?previa=painel"}
        onLoad={() => milestone(slug, "first_site_preview", plan)}
        className="block h-[min(62dvh,600px)] min-h-80 w-full rounded-[1.5rem] border-4 border-ink/80 bg-canvas" />
      <p key={page} className="m-0 animate-fade-in px-1 text-center text-xs leading-5 text-muted motion-reduce:animate-none">{page === "links" ? "Quem receber o link da paróquia verá esta página de canais." : page === "home" ? "No Início, os fiéis encontram os destaques e a agenda." : page === "calendar" ? "Confira as datas e os horários das celebrações." : "Confira os endereços e as rotas para cada igreja."}</p>
    </div>}
  </aside>;
}
