import { ArrowLeft, type LucideIcon } from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { AdminCreateAction, type AdminCreateActionProps } from './AdminCreateAction';
import { AdminSectionTabs } from './AdminSectionTabs';

/** Ação do cabeçalho: botão (`onClick`) ou link de navegação (`href`). */
export type AdminHeaderAction = AdminCreateActionProps & { icon: LucideIcon; active?: boolean; kind?: 'create' };
type AdminPageHeaderProps = {
  title: string; description?: string; descriptionClassName?: string; publicHref?: string; publicLabel?: string;
  primaryAction?: AdminHeaderAction; mobileActions?: AdminHeaderAction[];
  /** Ação de apoio com menor peso visual que a principal. */
  secondaryAction?: AdminHeaderAction;
  showBack?: boolean; quietSecondaryActions?: boolean;
  compactActions?: boolean;
  density?: 'default' | 'compact';
};
const parentLabels: Record<string,string> = {site:'Site público',paroquia:'Paróquia',calendario:'Agenda'};
const controlClassName = 'inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-xl px-3 text-[15px] font-semibold transition-colors motion-reduce:transition-none';

/** Mantém o título acessível e exibe apenas a navegação e as ações. */
export function AdminPageHeader({title,primaryAction,secondaryAction,mobileActions=[],showBack=false,compactActions=false}: AdminPageHeaderProps) {
  const createAction = primaryAction?.kind === 'create' ? primaryAction : undefined;
  const {tenantSlug=''} = useParams();
  const {pathname} = useLocation();
  const base = `/${tenantSlug}/admin`;
  const segments = pathname.slice(base.length).split('/').filter(Boolean);
  const parent = segments.length>1 ? segments[0] : undefined;
  return <>
    <h1 className="sr-only">{title}</h1>
    <AdminSectionTabs compact />
    <div data-admin-page-header className="mx-auto flex max-w-316 flex-wrap items-center justify-end gap-2 px-4 md:px-6 xl:px-8">
      {showBack && parent && parentLabels[parent] ? <Link to={`${base}/${parent}`} aria-label={`Voltar para ${parentLabels[parent]}`} className={`${controlClassName} px-0 text-muted hover:bg-selection/50`}><ArrowLeft size={20} aria-hidden="true" /></Link> : null}
      {createAction ? <AdminCreateAction {...createAction} /> : null}
      {(primaryAction && !createAction) || secondaryAction ? <div className={`flex flex-wrap items-center gap-2 self-center ${secondaryAction ? 'w-full lg:order-none lg:w-auto' : compactActions ? 'w-auto' : 'w-full sm:w-auto'}`}>
        {secondaryAction ? <HeaderActionControl action={secondaryAction} className={`${controlClassName} text-muted hover:bg-selection hover:text-primary`} /> : null}
        {primaryAction && !createAction ? <HeaderActionControl action={primaryAction} className={`${controlClassName} bg-primary text-white hover:bg-primary-hover ${secondaryAction ? 'flex-1 sm:flex-none' : 'shrink-0'}`} /> : null}
      </div> : null}
      {mobileActions.map(({label,icon:Icon,onClick,active}) => <button key={label} type="button" onClick={onClick} aria-label={label} className={`${controlClassName} md:hidden ${active ? 'bg-selection text-primary' : 'text-muted hover:bg-selection'}`}><Icon size={18} aria-hidden="true" />{label==='Buscar e filtrar eventos'?'Filtros':label}</button>)}
    </div>
  </>;
}

function HeaderActionControl({ action, className }: { action: AdminHeaderAction; className: string }) {
  const content = <><action.icon size={18} aria-hidden="true" />{action.label}</>;
  return action.href
    ? <Link to={action.href} className={className}>{content}</Link>
    : <button ref={action.buttonRef} type="button" onClick={action.onClick} className={className}>{content}</button>;
}
