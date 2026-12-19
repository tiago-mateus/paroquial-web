import { Link } from "react-router-dom";

/** Alterna entre a lista de links e a aparência da página pública de links. */
export function LinksViewTabs({ active }: { active: "channels" | "appearance" }) {
  const tab = (selected: boolean) =>
    `inline-flex min-h-10 items-center justify-center rounded-xl px-3.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-focus motion-reduce:transition-none ${
      selected ? "bg-selection text-primary" : "text-muted hover:bg-selection/45 hover:text-ink"
    }`;
  return (
    <nav
      aria-label="Visões de links"
      className="inline-grid max-w-full grid-cols-2 gap-1 rounded-2xl border border-line bg-surface p-1"
    >
      <Link to={{ search: "" }} aria-current={active === "channels" ? "page" : undefined} className={tab(active === "channels")}>
        Meus links
      </Link>
      <Link to={{ search: "?aba=aparencia" }} aria-current={active === "appearance" ? "page" : undefined} className={tab(active === "appearance")}>
        Aparência da página
      </Link>
    </nav>
  );
}
