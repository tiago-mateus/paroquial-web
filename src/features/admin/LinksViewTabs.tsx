import { Link } from "react-router-dom";

/** Alterna entre a lista de canais e a aparência da página pública de links. */
export function LinksViewTabs({ active }: { active: "channels" | "appearance" }) {
  const tab = (selected: boolean) => `inline-flex min-h-11 items-center rounded-lg px-3.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-focus motion-reduce:transition-none ${selected ? "bg-primary text-white" : "text-primary hover:bg-selection"}`;
  return <nav aria-label="Visões dos canais oficiais" className="mb-4 flex gap-1">
    <Link to={{ search: "" }} aria-current={active === "channels" ? "page" : undefined} className={tab(active === "channels")}>Canais</Link>
    <Link to={{ search: "?aba=aparencia" }} aria-current={active === "appearance" ? "page" : undefined} className={tab(active === "appearance")}>Aparência dos links</Link>
  </nav>;
}
