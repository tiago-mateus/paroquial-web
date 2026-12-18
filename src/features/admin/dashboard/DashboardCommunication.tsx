import { ChevronRight, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { buttonClasses } from '../../../shared/styles/controls';
import { AdminSurface } from '../AdminPage';
import { DEFAULT_HIGHLIGHT_BACKGROUND } from '../../home/highlightBackground';
import type { useDashboardData } from './useDashboardData';

type Data = ReturnType<typeof useDashboardData>;

export function DashboardCommunication({ base, banners }: { base: string; banners: Data['banners'] }) {
  const ordered = [...(banners.data ?? [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  return (
    <AdminSurface labelledBy="communication-title">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="communication-title" className="m-0 font-display text-xl font-medium">Comunicação no site</h2>
          <p className="mb-0 mt-1 text-sm text-muted">
            {ordered.length
              ? `${ordered.length} ${ordered.length === 1 ? 'destaque publicado' : 'destaques publicados'}`
              : 'Nenhum destaque cadastrado'}
          </p>
        </div>
        <Link to={`${base}/site/destaques`} className={`${buttonClasses.ghost.sm} -mr-2 shrink-0`}>
          Gerenciar
        </Link>
      </div>

      <div className="mt-3 border-t border-line/70 pt-2">
        {banners.isLoading ? (
          <p role="status" className="m-0 py-2 text-sm text-muted">Carregando destaques…</p>
        ) : banners.isError ? (
          <div role="alert" className="py-2 text-sm text-muted">
            Destaques indisponíveis.
            <button type="button" onClick={() => void banners.refetch()} className={`${buttonClasses.ghost.md} -ml-3 mt-1 block`}>
              Tentar novamente
            </button>
          </div>
        ) : ordered.length ? (
          <ul className="m-0 list-none divide-y divide-line/60 p-0">
            {ordered.slice(0, 2).map(banner => (
              <li key={banner.id}>
                <Link
                  to={`${base}/site/destaques?highlight=${encodeURIComponent(banner.id)}`}
                  className="-mx-2 flex min-h-16 items-center gap-3 rounded-xl px-2 py-2.5 text-sm transition-colors hover:bg-selection/40 motion-reduce:transition-none"
                >
                  <span
                    aria-hidden="true"
                    className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-lg border border-line text-white"
                    style={{ background: banner.bgColor || DEFAULT_HIGHLIGHT_BACKGROUND }}
                  >
                    {banner.bgImg ? (
                      <img src={banner.bgImg} alt="" width={48} height={48} loading="lazy" className="h-full w-full object-cover" />
                    ) : (
                      <Sparkles size={16} />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <strong className="block truncate font-semibold text-ink">{banner.titulo}</strong>
                    {banner.mensagem ? (
                      <span className="mt-0.5 block truncate text-xs text-muted">{banner.mensagem}</span>
                    ) : null}
                  </span>
                  <span className="shrink-0 rounded-full bg-selection px-2 py-0.5 text-xs font-semibold text-primary">
                    Publicado
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="m-0 py-2 text-sm leading-5 text-muted">Crie um aviso para aparecer no carrossel da página inicial.</p>
        )}
        {ordered.length > 2 ? (
          <div className="mt-1 border-t border-line/70 pt-1">
            <Link to={`${base}/site/destaques`} className={`${buttonClasses.ghost.sm} -ml-2`}>
              Ver todos os destaques
              <ChevronRight size={15} aria-hidden="true" />
            </Link>
          </div>
        ) : null}
      </div>
    </AdminSurface>
  );
}
