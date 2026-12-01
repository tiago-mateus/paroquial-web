import { Link } from "react-router-dom";
import type { ShortcutItem } from "./templates/types";

/** Apresentações dos atalhos internos. Cada modelo escolhe a sua. */
export type ShortcutsVariant = "pills" | "segmented" | "text" | "chips" | "tiles";

type Props = { items: ShortcutItem[]; variant: ShortcutsVariant; className?: string; align?: "start" | "center" };

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/** O nome acessível inclui a dica; a dica visível só aparece onde há espaço. */
function Label({ item, showHint = false }: { item: ShortcutItem; showHint?: boolean }) {
  return <>
    <item.icon aria-hidden="true" size={16} className="shrink-0" />
    <span className="min-w-0">{item.label}{showHint
      // A dica fica visível quando há largura; abaixo disso continua no nome acessível.
      ? <small className="block text-xs font-medium leading-4 text-muted @max-md/links:sr-only"><span className="sr-only">: </span>{item.hint}</small>
      : <span className="sr-only">: {item.hint}</span>}</span>
  </>;
}

const variants: Record<ShortcutsVariant, { list: (align: "start" | "center") => string; item: string; hint?: boolean }> = {
  // Clássico e Destaque: pílulas pequenas.
  pills: {
    list: (align) => `flex flex-wrap gap-2 ${align === "center" ? "justify-center" : "justify-start"}`,
    item: `inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 text-sm font-semibold text-primary hover:bg-selection ${focus}`,
  },
  // Institucional: barra única dividida em três, logo abaixo do banner.
  segmented: {
    list: () => "grid grid-flow-col auto-cols-fr divide-x divide-line overflow-hidden rounded-xl border border-line bg-surface",
    item: `flex min-h-12 items-center justify-center gap-2 px-2 py-1.5 text-sm font-bold text-primary hover:bg-selection ${focus} focus-visible:-outline-offset-2`,
    hint: true,
  },
  // Minimalista: uma linha de texto.
  text: {
    list: () => "flex flex-wrap items-center gap-x-1 gap-y-0",
    item: `inline-flex min-h-11 items-center gap-1 px-1 text-sm font-semibold text-ink underline decoration-line decoration-2 underline-offset-4 hover:decoration-primary ${focus}`,
  },
  // Compacto: três botões iguais.
  chips: {
    list: () => "grid grid-flow-col auto-cols-fr gap-2",
    item: `flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-selection px-2 text-sm font-bold text-primary hover:bg-line ${focus}`,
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
  return <nav aria-label="Mais da paróquia" className={className}>
    <ul className={`m-0 list-none p-0 ${spec.list(align)}`}>
      {items.map((item, index) => <li key={item.id} className={variant === "text" ? "flex items-center gap-1" : "min-w-0"}>
        {variant === "text" && index > 0 ? <span aria-hidden="true" className="text-muted">·</span> : null}
        <Link to={item.href} className={`${spec.item} ${variant === "tiles" || variant === "chips" || variant === "segmented" ? "h-full" : ""}`}><Label item={item} showHint={spec.hint} /></Link>
      </li>)}
    </ul>
  </nav>;
}
