import { ChevronRight, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { buttonClasses } from '../../../shared/styles/controls';
import type { useDashboardData } from './useDashboardData';

type Data = ReturnType<typeof useDashboardData>;

export function DashboardCommunication({ base, banners, links }: { base: string; banners: Data['banners']; links: Data['links'] }) {
  const ordered = [...(banners.data ?? [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const active = links.data?.filter(link => link.isActive !== false).length;
  return <section aria-labelledby="communication-title" className="min-w-0 border-t border-line pt-5">
    <h2 id="communication-title" className="m-0 font-display text-xl font-medium">Comunicação no site</h2>
    <p className="mb-3 mt-1 text-sm leading-5 text-muted">Mantenha a comunidade informada.</p>
    <div>
      {banners.isLoading ? <p role="status" className="text-sm text-muted">Carregando destaques…</p> : banners.isError ? <div role="alert" className="text-sm text-muted">Destaques indisponíveis.<button type="button" onClick={() => void banners.refetch()} className={`${buttonClasses.ghost.md} -ml-3`}>Tentar novamente</button></div> : <>
        <p className="mb-2 mt-0 text-sm font-semibold">{ordered.length ? `${ordered.length} ${ordered.length === 1 ? 'destaque cadastrado' : 'destaques cadastrados'}` : 'Nenhum destaque cadastrado'}</p>
        {ordered.length ? <ul className="m-0 list-none p-0">{ordered.slice(0, 2).map(banner => <li key={banner.id}><Link to={`${base}/site/destaques?highlight=${encodeURIComponent(banner.id)}`} className="-mx-2 flex min-h-11 items-center justify-between gap-3 rounded-lg px-2 py-2 text-sm hover:bg-selection/40"><span className="min-w-0 break-words">{banner.titulo}</span><ChevronRight size={16} aria-hidden="true" className="shrink-0 text-muted" /></Link></li>)}</ul> : <p className="mt-1 text-sm leading-5 text-muted">Crie um aviso para a página inicial.</p>}
        {ordered.length > 2 ? <Link to={`${base}/site/destaques`} className={`${buttonClasses.ghost.md} -ml-3`}>Ver todos os destaques<ChevronRight size={16} aria-hidden="true" /></Link> : null}
      </>}
      <Link to={`${base}/site/destaques?action=new`} className={`${buttonClasses.secondary.md} mt-3`}><Plus size={17} aria-hidden="true" />Novo destaque</Link>
    </div>
    <div className="mt-5 border-t border-line pt-2">
      {links.isLoading ? <p role="status" className="text-sm text-muted">Carregando canais…</p> : links.isError ? <div role="alert" className="text-sm text-muted">Canais indisponíveis.<button type="button" onClick={() => void links.refetch()} className={`${buttonClasses.ghost.md} -ml-3`}>Tentar novamente</button></div> : <Link to={`${base}/site/canais`} className="-mx-2 flex min-h-11 items-center justify-between gap-3 rounded-lg px-2 py-2 text-sm text-muted hover:bg-selection/40"><span>{active} {active === 1 ? 'canal ativo' : 'canais ativos'}</span><span className="font-semibold text-primary">Gerenciar</span></Link>}
    </div>
  </section>;
}
