import { CalendarDays, House, PanelsTopLeft, Settings } from 'lucide-react';

/**
 * Até 4 abas por seção para caberem no celular sem rolagem lateral.
 * "Dados e contato" fica no menu da conta (cabeçalho), pois é ajustado raramente.
 */
export const adminNavigation = [
  { label: 'Início', path: '', icon: House, navigationLabel: '', items: [] },
  { label: 'Agenda', path: 'calendario', icon: CalendarDays, navigationLabel: 'Áreas da agenda', items: [
    { label: 'Agenda', path: 'calendario' },
    { label: 'Horários de confissão', path: 'calendario/confissoes' },
  ] },
  { label: 'Site', path: 'site', icon: PanelsTopLeft, navigationLabel: 'Áreas do site público', items: [
    { label: 'Destaques', path: 'site/destaques' },
    { label: 'Links', path: 'site/canais' },
    { label: 'Comunidade', path: 'site/comunidade' },
    { label: 'Igrejas e capelas', path: 'paroquia/igrejas' },
  ] },
  { label: 'Geral', path: 'site/pagina-inicial', icon: Settings, navigationLabel: 'Áreas gerais', items: [
    { label: 'Aparência', path: 'site/pagina-inicial' },
    { label: 'Formulários', path: 'site/formularios' },
    { label: 'Publicação', path: 'paroquia/publicacao' },
  ] },
];
