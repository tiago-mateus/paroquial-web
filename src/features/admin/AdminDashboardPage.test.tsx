import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { setupServer } from 'msw/node';
import { http, HttpResponse } from 'msw';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { handlers } from '../../mocks/handlers';
import { AdminDashboardPage } from './AdminDashboardPage';

vi.mock('../events/useNow', () => ({ useNow: () => new Date('2026-11-19T15:00:00Z') }));
const event = { id: 'one', sourceId: 'one', occurrenceId: 'one-today', tenantSlug: 'sao-jose', title: 'Missa da comunidade', start: '2026-11-19T18:00:00', end: '2026-11-19T19:00:00', type: 'missa', repeat: 'none', repeatWeekdays: [], location: 'Matriz' };
const server = setupServer(...handlers);
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterAll(() => server.close());
afterEach(() => server.resetHandlers());

function renderPage(free = false) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  if (free) client.setQueryData(['commercial', 'sao-jose'], {
    plan: 'free', published: true,
    usage: { channels: 1, events: 0, churches: 1, highlights: 0 },
    limits: { channels: 3, events: 30, churches: 1, highlights: 0 },
  });
  return render(<QueryClientProvider client={client}><MemoryRouter initialEntries={['/sao-jose/admin']}><Routes><Route path="/:tenantSlug/admin" element={<AdminDashboardPage />} /></Routes></MemoryRouter></QueryClientProvider>);
}

describe('operational dashboard', () => {
  it('shows the Matriz management link and omits unavailable highlight creation', async () => {
    renderPage(true);
    expect(await screen.findByRole('link', { name: 'Gerenciar Matriz' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Novo destaque' })).not.toBeInTheDocument();
  });

  it('keeps shortcuts available and reveals the operational sections together', async () => {
    let finish = () => {};
    const pending = new Promise<void>(resolve => { finish = resolve; });
    server.use(http.get('*/api/v1/admin/tenants/:tenant/events', async () => {
      await pending;
      return HttpResponse.json([event]);
    }));
    renderPage();
    try {
      expect(screen.getByRole('link', { name: 'Novo evento' })).toBeInTheDocument();
      expect(screen.getByRole('status', { name: 'Carregando início…' })).toBeInTheDocument();
      expect(screen.queryByRole('heading', { name: 'Precisa de atenção' })).not.toBeInTheDocument();
      expect(screen.queryByRole('heading', { name: 'Próximos dias' })).not.toBeInTheDocument();
    } finally { finish(); }

    expect(await within(await screen.findByRole('list', { name: 'Programação de hoje' })).findByText(event.title)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Precisa de atenção' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Próximos dias' })).toBeInTheDocument();
    expect(screen.queryByRole('status', { name: 'Carregando início…' })).not.toBeInTheDocument();
  });

  it('keeps future activities visible alongside today and opens the exact occurrence', async () => {
    server.use(http.get('*/api/v1/admin/tenants/:tenant/events', () => HttpResponse.json([
      event, { ...event, occurrenceId: 'one-tomorrow', title: 'Encontro da PASCOM', start: '2026-11-20T18:00:00', end: '2026-11-20T19:00:00' },
    ])));
    renderPage();
    expect(screen.getByRole('heading', { level: 1, name: /Boa tarde,/ })).toBeInTheDocument();
    expect(await within(await screen.findByRole('list', { name: 'Programação de hoje' })).findByText('Missa da comunidade')).toBeInTheDocument();
    expect(await screen.findByText('Encontro da PASCOM')).toBeInTheDocument();
    const summary = within(screen.getByRole('list', { name: 'Resumo da paróquia' }));
    expect(summary.queryByRole('link', { name: /Atividades hoje|Próximos 7 dias/ })).not.toBeInTheDocument();
    expect(summary.getByRole('link', { name: /Igrejas e capelas/ })).toHaveAttribute('href', '/sao-jose/admin/paroquia/igrejas');
    expect(within(screen.getByRole('list', { name: 'Programação de hoje' })).getByRole('link', { name: /Missa da comunidade/ })).toHaveAttribute('href', '/sao-jose/admin/calendario?date=2026-11-19&event=one-today');
    expect(screen.getByRole('link', { name: 'Novo evento' })).toHaveAttribute('href', '/sao-jose/admin/calendario?date=2026-11-19&action=new');
    expect(await screen.findByRole('heading', { name: 'Comunicação no site' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Novo destaque' })).toHaveAttribute('href', '/sao-jose/admin/site/destaques?action=new');
  });

  it('shows the measured reach and the most clicked links', async () => {
    server.use(http.get('*/api/v1/admin/tenants/:tenant/analytics', ({ request }) => {
      if (new URL(request.url).searchParams.get('periodDays') === '7') {
        return HttpResponse.json({ periodDays: 7, pageViews: 4, linkClicks: 0, viewsByPage: { links: 4 }, topLinks: [] });
      }
      return HttpResponse.json({
        periodDays: 30, pageViews: 32, linkClicks: 5, viewsByPage: { home: 20, links: 12 },
        topLinks: [{ id: 'parish-contact', title: 'WhatsApp da secretaria', clicks: 5 }],
        dailyViews: [{ date: '2026-11-18', views: 0 }, { date: '2026-11-19', views: 32 }],
      });
    }));
    renderPage();
    const analytics = within(await screen.findByRole('region', { name: 'Acessos do site' }));
    const period = analytics.getByRole('combobox', { name: 'Período dos acessos' });
    expect(period).toHaveValue('30');
    expect(await analytics.findByText('32', { selector: 'dd' })).toBeInTheDocument();
    expect(within(analytics.getByRole('list', { name: 'Páginas mais acessadas' })).getByText('12')).toBeInTheDocument();
    expect(analytics.getByRole('list', { name: 'Links mais clicados' })).toHaveTextContent('WhatsApp da secretaria');
    expect(analytics.getByRole('list', { name: 'Páginas mais acessadas' })).toHaveTextContent('37,5%');
    expect(analytics.getByRole('slider')).toHaveAttribute('aria-valuetext', expect.stringContaining('32 visualizações'));
    fireEvent.change(period, { target: { value: '7' } });
    expect(await analytics.findByText('Nenhum clique registrado no período.')).toBeInTheDocument();
    expect(analytics.queryByText('32')).not.toBeInTheDocument();
  });

  it('shows only measured hours in Hoje, even when there were clicks and no views', async () => {
    server.use(http.get('*/api/v1/admin/tenants/:tenant/analytics', ({ request }) => {
      const periodDays = Number(new URL(request.url).searchParams.get('periodDays'));
      return HttpResponse.json({
        periodDays, pageViews: 0, linkClicks: periodDays === 1 ? 5 : 0,
        viewsByPage: {}, topLinks: [],
        ...(periodDays === 1 && { hourly: {
          localDate: '2026-11-19', timeZone: 'America/Fortaleza', currentHour: 10,
          availableFromHour: 9, coverageStartTime: '09:17',
          hours: Array.from({ length: 24 }, (_, hour) => ({ hour, views: 0, clicks: hour === 9 ? 3 : 0 })),
        } }),
      });
    }));
    renderPage();
    const analytics = within(await screen.findByRole('region', { name: 'Acessos do site' }));
    const filter = analytics.getByRole('combobox', { name: 'Período dos acessos' });
    fireEvent.change(filter, { target: { value: '1' } });
    expect(await analytics.findByText(/disponível a partir de 09:17/)).toBeInTheDocument();
    expect(analytics.getByText('5', { selector: 'dd' })).toBeInTheDocument();
    const hourlyChart = analytics.getByRole('slider', { name: 'Hora do gráfico de acessos' });
    expect(hourlyChart).toHaveAttribute('aria-valuetext', '10h–11h, 0 visualizações, 0 cliques, hora em andamento');
    fireEvent.change(hourlyChart, { target: { value: '9' } });
    expect(hourlyChart).toHaveAttribute('aria-valuetext', '09h–10h, 0 visualizações, 3 cliques');
    fireEvent.click(analytics.getByText('Ver dados por hora'));
    const table = within(analytics.getByRole('table', { name: 'Visualizações e cliques por hora' }));
    expect(table.getByRole('row', { name: '09h–10h 0 3' })).toBeInTheDocument();
    expect(table.getByRole('row', { name: '10h–11h 0 0' })).toBeInTheDocument();
    expect(table.getAllByRole('row')).toHaveLength(3);
    fireEvent.change(filter, { target: { value: '90' } });
    expect(await analytics.findByText('Nenhum clique registrado no período.')).toBeInTheDocument();
    expect(analytics.queryByText('Ver dados por hora')).not.toBeInTheDocument();
  });

  it('surfaces a missing location today once and links to its occurrence', async () => {
    server.use(http.get('*/api/v1/admin/tenants/:tenant/events', () => HttpResponse.json([{ ...event, location: '' }])));
    renderPage();
    const urgent = await screen.findByRole('region', { name: 'Atenção à programação de hoje' });
    expect(within(urgent).getByRole('link', { name: /Informar local/ })).toHaveAttribute('href', '/sao-jose/admin/calendario?date=2026-11-19&event=one-today');
    expect(screen.getAllByText('1 atividade hoje sem local')).toHaveLength(1);
  });

  it('keeps communication and known reviews available after an agenda failure', async () => {
    server.use(http.get('*/api/v1/admin/tenants/:tenant/events', () => HttpResponse.json({ message: 'Offline' }, { status: 503 })));
    renderPage();
    expect(await screen.findByText('Verificação parcial')).toBeInTheDocument();
    expect(screen.getByText('Não foi possível atualizar a programação.')).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: /Canais ativos/ })).toBeInTheDocument();
    expect(screen.queryByText('Nenhum compromisso cadastrado nesse período.')).not.toBeInTheDocument();
    expect(screen.queryByText('Nenhuma pendência nas verificações disponíveis')).not.toBeInTheDocument();
  });
});
