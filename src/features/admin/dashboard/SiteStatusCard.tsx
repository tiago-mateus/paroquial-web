import { CheckCircle2, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { buttonClasses } from '../../../shared/styles/controls';
import { AdminSurface } from '../AdminPage';
import type { ParishStatus, StatusItem } from './parishStatus';

export function AttentionItem({ item }: { item: StatusItem }) {
  const Icon = item.icon;
  return (
    <Link to={item.href} className="group -mx-2 flex min-h-14 items-center gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-selection/40 motion-reduce:transition-none">
      <span
        aria-hidden="true"
        className={`grid size-9 shrink-0 place-items-center rounded-xl ${
          item.priority === 'urgent' ? 'bg-accent/45 text-accent-ink' : 'bg-selection/70 text-primary'
        }`}
      >
        <Icon size={17} />
      </span>
      <span className="min-w-0 flex-1">
        <strong className="block text-sm font-semibold leading-5 text-ink [overflow-wrap:anywhere]">{item.label}</strong>
        <span className="mt-0.5 block text-xs leading-5 text-muted">{item.description}</span>
      </span>
      <span className="shrink-0 text-sm font-semibold text-primary group-hover:underline">{item.action}</span>
    </Link>
  );
}

export function SiteStatusCard({ status, loading, errors, onRetry, base, prioritized = false }: {
  status: ParishStatus;
  loading: boolean;
  errors: string[];
  onRetry: () => void;
  base: string;
  prioritized?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const items = expanded ? status.items : status.items.slice(0, 3);

  return (
    <AdminSurface labelledBy="site-status-title" className="self-start">
      <div className="flex items-center justify-between gap-3">
        <h2 id="site-status-title" className="m-0 font-display text-xl font-medium">Precisa de atenção</h2>
        {!loading && status.items.length > 0 ? (
          <span className="inline-flex min-h-6 min-w-6 items-center justify-center rounded-md bg-accent px-2 text-xs font-bold tabular-nums text-accent-ink">
            {status.items.length}
          </span>
        ) : null}
      </div>
      <p className="mb-0 mt-1 text-sm text-muted">
        {loading
          ? 'Verificando informações…'
          : errors.length
            ? 'Verificação parcial'
            : status.items.length
              ? `${status.items.length} ${status.items.length === 1 ? 'ponto para revisar' : 'pontos para revisar'}`
              : prioritized
                ? 'Nenhum outro ponto para revisar'
                : 'Nenhuma pendência nas verificações disponíveis'}
      </p>
      {errors.length ? (
        <div role="alert" className="mt-3 text-sm leading-5 text-muted">
          Não foi possível atualizar: {errors.join(', ')}.
          <button type="button" onClick={onRetry} className={`${buttonClasses.ghost.md} -ml-3 mt-1 block`}>
            Tentar novamente
          </button>
        </div>
      ) : null}
      {items.length ? (
        <ul aria-label="Itens para revisar" className="mb-0 mt-3 list-none divide-y divide-line/70 border-t border-line/70 p-0">
          {items.map(item => (
            <li key={item.id}>
              <AttentionItem item={item} />
            </li>
          ))}
        </ul>
      ) : !loading && !errors.length ? (
        <p className="mb-0 mt-4 flex items-start gap-2 text-sm leading-6 text-muted">
          <CheckCircle2 size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-success" />
          Os dados de contato, locais e capa verificados estão preenchidos.
        </p>
      ) : null}
      {status.items.length > 3 ? (
        <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)} className={`${buttonClasses.ghost.sm} -ml-2 mt-1`}>
          {expanded ? 'Mostrar menos' : `Ver todos os ${status.items.length} pontos`}
        </button>
      ) : null}
      <div className="mt-3 border-t border-line/70 pt-2">
        <Link to={`${base}/paroquia/publicacao`} className={`${buttonClasses.ghost.sm} -ml-2`}>
          Conferir publicação do site
          <ChevronRight size={15} aria-hidden="true" />
        </Link>
      </div>
    </AdminSurface>
  );
}
