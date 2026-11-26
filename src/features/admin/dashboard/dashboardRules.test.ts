import { describe, expect, it } from 'vitest';
import type { CalendarEvent } from '../../../shared/api/events';
import type { PublicChurch } from '../../../shared/api/churches';
import type { Tenant } from '../../../shared/api/tenants';
import { parseWallClock } from '../../../shared/lib/parishTime';
import { buildAgendaOverview } from './agendaOverview';
import { buildParishStatus } from './parishStatus';

const nowMs = parseWallClock('2026-11-19T12:00:00')!;
const base = '/test/admin';
const tenant: Tenant = { id: 'test', slug: 'test', name: 'Paróquia', telefone: '(11) 99999-9999', endereco: 'Rua da Matriz', homeHeader: {} };
const church = { id: 'church', nome: 'Matriz', tipo: 'matriz', urlImg: 'https://example.test/matriz.jpg' } as PublicChurch;
const event = (patch: Partial<CalendarEvent> = {}): CalendarEvent => ({ id: 'event', sourceId: 'event', occurrenceId: 'occurrence', tenantSlug: 'test', title: 'Missa', start: '2026-11-19T18:00:00', end: '2026-11-19T19:00:00', location: 'Matriz', type: 'missa', repeat: 'none', repeatWeekdays: [], ...patch });

describe('dashboard rules', () => {
  it('retains future dates while there are activities today', () => {
    const overview = buildAgendaOverview([event(), event({ occurrenceId: 'future', start: '2026-11-20T18:00:00', end: '2026-11-20T19:00:00' })], nowMs);
    expect(overview.hasPendingToday).toBe(true);
    expect(overview.upcoming).toHaveLength(1);
  });
  it('treats an all-day activity and an overnight activity as still active', () => {
    const overview = buildAgendaOverview([event({ start: '2026-11-19T00:00:00', end: '2026-11-20T00:00:00' }), event({ occurrenceId: 'overnight', start: '2026-11-18T23:00:00', end: '2026-11-19T13:00:00' })], nowMs);
    expect(overview.today.map(item => item.state)).toEqual(['now', 'allDay']);
    expect(overview.hasPendingToday).toBe(true);
  });
  it('recognizes a church photo as a valid cover', () => {
    expect(buildParishStatus({ base, nowMs, tenant, churches: [church], events: [] }).items).toEqual([]);
  });
  it('does not infer missing information from sources that have not loaded', () => {
    expect(buildParishStatus({ base, nowMs }).items).toEqual([]);
    expect(buildParishStatus({ base, nowMs, tenant }).items.some(item => item.id === 'capa')).toBe(false);
  });
  it('prioritizes missing locations today and ignores finished activities', () => {
    const status = buildParishStatus({ base, nowMs, tenant: { ...tenant, telefone: '' }, churches: [{ ...church, urlImg: '' }], events: [event({ occurrenceId: 'finished', start: '2026-11-19T08:00:00', end: '2026-11-19T09:00:00', location: '' }), event({ location: '' })] });
    expect(status.items[0]).toMatchObject({ id: 'eventos-sem-local', priority: 'urgent', label: '1 atividade hoje sem local' });
    expect(status.items[1].id).toBe('contato');
    expect(status.items.at(-1)?.priority).toBe('improvement');
  });
  it('does not let an email mask an unavailable WhatsApp shortcut', () => {
    const status = buildParishStatus({ base, nowMs, tenant: { ...tenant, telefone: '', contato: 'secretaria@example.test' }, churches: [church] });
    expect(status.items[0].id).toBe('contato');
  });
  it('does not flag an empty agenda as a registration problem', () => {
    expect(buildParishStatus({ base, nowMs, tenant, churches: [church], events: [] }).items).toEqual([]);
  });
});
