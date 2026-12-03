import { ExternalLink } from "lucide-react";
import type { ReactNode } from "react";
import type { PublicLink } from "../../shared/api/links";
import { EmptyState } from "../../shared/components/PageState";

function EmptyLinks() {
  return <EmptyState icon={<ExternalLink size={20} />} title="Nenhum link disponível no momento." className="col-span-full" description="Os canais oficiais aparecerão aqui quando forem publicados pela paróquia." />;
}

type Props = {
  links: PublicLink[];
  label: string;
  className: string;
  itemClassName?: (link: PublicLink, index: number) => string;
  /** Mostra o estado vazio quando não há links. Desligue se outra lista da página já cobre o caso. */
  empty?: boolean;
  children: (link: PublicLink, index: number) => ReactNode;
};

/** Lista semântica compartilhada por todos os modelos. */
export function LinkList({ links, label, className, itemClassName, empty = true, children }: Props) {
  if (!links.length) return empty ? <div className={className}><EmptyLinks /></div> : null;
  return <ul aria-label={label} className={`m-0 list-none p-0 ${className}`}>
    {links.map((link, index) => <li key={link.id} className={`min-w-0 ${itemClassName?.(link, index) ?? ""}`}>{children(link, index)}</li>)}
  </ul>;
}
