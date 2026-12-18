import { Link } from "react-router-dom";

/** Alterna entre a lista de canais e a aparência da página pública de canais. */
export function LinksViewTabs({ active }: { active: "channels" | "appearance" }) {
  const tab = (selected: boolean) =>
    `inline-flex min-h-10 items-center justify-center rounded-lg px-3.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-focus motion-reduce:transition-none ${
      selected ? "bg-primary text-white" : "text-muted hover:bg-selection/60 hover:text-primary"
    }`;
  return (
    <nav
      aria-label="Visões dos canais oficiais"
      className="mb-4 inline-flex max-w-full flex-wrap gap-1 rounded-xl border border-line bg-surface p-1"
    >
      <Link to={{ search: "" }} aria-current={active === "channels" ? "page" : undefined} className={tab(active === "channels")}>
        Lista de canais
      </Link>
      <Link to={{ search: "?aba=aparencia" }} aria-current={active === "appearance" ? "page" : undefined} className={tab(active === "appearance")}>
        Aparência da página
      </Link>
    </nav>
  );
}
