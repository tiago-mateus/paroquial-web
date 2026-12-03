import { Link } from "react-router-dom";
import type { ShortcutItem } from "./templates/types";

/** Apresentações dos atalhos internos. Cada modelo escolhe a sua. */
export type ShortcutsVariant = "pills" | "segmented" | "text" | "chips" | "tiles";

type Props = { items: ShortcutItem[]; variant: ShortcutsVariant; className?: string; align?: "start" | "center" };

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/** O nome acessível inclui a dica em todas as apresentações. */
function Label({ item, showHint = false }: { item: ShortcutItem; showHint?: boolean }) {
  return <>
    <item.icon aria-hidden="true" size={16} className="shrink-0" />
    <span className="min-w-0 [overflow-wrap:anywhere]">{item.label}{showHint
      ? <small className="block text-xs font-medium leading-tight text-muted"><span className="sr-only">: </span>{item.hint}</small>
      : <span className="sr-only">: {item.hint}</span>}</span>
  </>;
}

const variants: Record<ShortcutsVariant, { list: (align: "start" | "center") => string; item: string; hint?: boolean }> = {
  // Clássico e Destaque: pílulas pequenas.
  pills: {
    list: (align) => `flex flex-wrap gap-2 ${align === "center" ? "justify-center" : "justify-start"}`,
    item: `inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 text-sm font-semibold text-primary hover:bg-selection ${focus}`,
  },
  // Institucional: barra única dividida em três, com contexto para cada destino.
  segmented: {
    list: () => "grid grid-flow-col auto-cols-fr divide-x divide-line overflow-hidden rounded-xl border border-line bg-selection/55",
    item: `flex min-h-14 flex-col items-center justify-center gap-1 px-1.5 py-2 text-center text-sm font-bold leading-tight text-primary hover:bg-selection @md/links:flex-row @md/links:gap-2 @md/links:text-left ${focus} focus-visible:-outline-offset-2`,
    hint: true,
  },
  // Minimalista: uma linha de texto.
  text: {
    list: () => "flex flex-wrap items-center gap-x-3 gap-y-0",
    item: `inline-flex min-h-11 items-center gap-1 px-1 text-sm font-semibold text-ink underline decoration-line decoration-2 underline-offset-4 hover:decoration-primary ${focus}`,
  },
  // Compacto: três botões iguais.
  chips: {
    list: () => "grid grid-flow-col auto-cols-fr gap-2",
    item: `flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-selection px-2 py-2 text-center text-sm font-bold text-primary hover:bg-line @max-xs/links:flex-col ${focus}`,
  },
  // Mosaico: três blocos com ícone sobre o rótulo.
  tiles: {
    list: () => "grid grid-flow-col auto-cols-fr gap-2",
    item: `flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl bg-selection px-2 py-2 text-center text-[13px] font-bold leading-4 text-primary hover:bg-line ${focus}`,
  },
};

export function Shortcuts({ items, variant, className = "", align = "center" }: Props) {
  if (!items.length) return null;
  const spec = variants[variant];
  return <nav aria-label="Mais da paróquia" className={`border-t border-line pt-4 ${className}`}>
    <h2 className={`m-0 mb-2 font-display text-xl leading-6 ${align === "center" ? "text-center" : "text-left"}`}>Mais da paróquia</h2>
    <ul className={`m-0 list-none p-0 ${spec.list(align)}`}>
      {items.map(item => <li key={item.id} className="min-w-0">
        <Link to={item.href} className={`${spec.item} ${variant === "tiles" || variant === "chips" || variant === "segmented" ? "h-full" : ""}`}><Label item={item} showHint={spec.hint} /></Link>
      </li>)}
    </ul>
  </nav>;
}
