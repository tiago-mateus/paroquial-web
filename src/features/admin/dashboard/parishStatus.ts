import { AlertCircle, Church, ContactRound, Image, MapPin, type LucideIcon } from 'lucide-react';
import type { PublicChurch } from '../../../shared/api/churches';
import type { CalendarEvent } from '../../../shared/api/events';
import type { Tenant } from '../../../shared/api/tenants';
import { getBrazilianWhatsappHref } from '../../../shared/lib/phone';
import { resolveParishCover } from '../../../shared/lib/parishCover';
import { buildAgendaOverview } from './agendaOverview';
import { dashboardEventHref } from './dashboardLinks';

export type StatusItem = {
  id: string; label: string; description: string; action: string; href: string;
  icon: LucideIcon; priority: 'urgent' | 'essential' | 'improvement';
};
export type ParishStatus = { items: StatusItem[] };
type Input = {
  base: string; nowMs: number; tenant?: Tenant; churches?: PublicChurch[]; events?: CalendarEvent[];
};

/** Missing sources never produce an absence warning. Priorities follow operational impact. */
export function buildParishStatus({ base, nowMs, tenant, churches, events }: Input): ParishStatus {
  const items: StatusItem[] = [];
  if (events) {
    const overview = buildAgendaOverview(events, nowMs);
    const missingToday = overview.today.filter(item => item.state !== 'finished' && !item.event.location?.trim());
    const missingFuture = buildAgendaOverview(events.filter(event => !event.location?.trim()), nowMs).upcoming;
    const target = missingToday[0] ?? missingFuture[0];
    if (target) items.push({
      id: 'eventos-sem-local', priority: missingToday.length ? 'urgent' : 'essential', icon: AlertCircle,
      label: missingToday.length ? `${missingToday.length} ${missingToday.length === 1 ? 'atividade hoje sem local' : 'atividades hoje sem local'}` : 'Próximo compromisso sem local',
      description: `${target.event.title} · ${target.dayKey === overview.todayKey ? target.startLabel : 'nos próximos dias'}`,
      action: 'Informar local', href: dashboardEventHref(base, target),
    });
  }
  if (tenant && !getBrazilianWhatsappHref(tenant.telefone)) items.push({
    id: 'contato', priority: 'essential', icon: ContactRound,
    label: tenant.telefone?.trim() ? 'Revise o WhatsApp da secretaria' : 'WhatsApp da secretaria não informado',
    description: 'O atalho de contato na capa está indisponível.', action: 'Ajustar contato', href: `${base}/paroquia/dados?field=telefone`,
  });
  if (churches && churches.length === 0) items.push({
    id: 'igreja', priority: 'essential', icon: Church, label: 'Nenhuma igreja cadastrada',
    description: 'Adicione o primeiro local ao mapa público.', action: 'Cadastrar igreja', href: `${base}/paroquia/igrejas?action=new`,
  });
  if (tenant && !tenant.endereco?.trim()) items.push({
    id: 'endereco', priority: 'essential', icon: MapPin, label: 'Endereço da paróquia não informado',
    description: 'Ajude a comunidade a encontrar a paróquia.', action: 'Informar endereço', href: `${base}/paroquia/dados?field=endereco`,
  });
  // A church photo is also a valid public cover. Wait for that source before reporting absence.
  if (tenant && churches && !resolveParishCover({ headerConfig: tenant.homeHeader, churches })) items.push({
    id: 'capa', priority: 'improvement', icon: Image, label: 'Escolha uma imagem para a capa',
    description: 'Nenhuma foto da capa ou das igrejas está cadastrada.', action: 'Escolher imagem', href: `${base}/site/pagina-inicial`,
  });
  const withoutImage = churches?.filter(church => !church.urlImg?.trim()) ?? [];
  if (withoutImage.length) items.push({
    id: 'igrejas-sem-imagem', priority: 'improvement', icon: Image,
    label: `${withoutImage.length} ${withoutImage.length === 1 ? 'igreja sem foto' : 'igrejas sem foto'}`,
    description: 'Complete a apresentação dos locais no site.', action: 'Adicionar foto',
    href: `${base}/paroquia/igrejas?church=${encodeURIComponent(withoutImage[0].id)}`,
  });
  return { items };
}
