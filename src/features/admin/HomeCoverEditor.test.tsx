import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { setupServer } from 'msw/node';
import { http, HttpResponse } from 'msw';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { handlers } from '../../mocks/handlers';
import { baseUrl } from '../../mocks/utils';
import { getTenant } from '../../shared/api/tenants';
import { AdminHomePage } from './AdminContentPage';

const server = setupServer(...handlers);
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

async function openEditor(openImage = true) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  render(<QueryClientProvider client={client}><MemoryRouter initialEntries={['/sao-jose/admin/site/pagina-inicial']}><Routes><Route path="/:tenantSlug/admin/site/pagina-inicial" element={<AdminHomePage />} /></Routes></MemoryRouter></QueryClientProvider>);
  const image = await screen.findByRole('button', { name: /Imagem de capa/ });
  if (openImage) fireEvent.click(image);
}

describe('cover editor', () => {
  it('edits the photo inline and retains the selection when returning to the central view', async () => {
    await openEditor();
    const publish = screen.getByRole('button', { name: 'Publicar alterações' });
    expect(publish).toBeDisabled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('slider', { name: 'Escurecer imagem' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Fotos da paróquia' }));
    const photo = await screen.findByRole('button', { name: /Capela Nossa Senhora de Fátima/ });
    fireEvent.click(photo);
    expect(photo).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Voltar para Aparência do portal' }));
    fireEvent.click(screen.getByRole('button', { name: /Imagem de capa/ }));
    expect(screen.getByRole('button', { name: /Capela Nossa Senhora de Fátima/ })).toHaveAttribute('aria-pressed', 'true');
    expect(publish).toBeEnabled();
  });

  it('saves a darkness preset together with the selected photo', async () => {
    await openEditor();
    fireEvent.click(screen.getByRole('button', { name: 'Fotos da paróquia' }));
    const photo = await screen.findByRole('button', { name: /Capela Nossa Senhora de Fátima/ });
    fireEvent.click(photo);
    fireEvent.click(screen.getByRole('button', { name: /Suave/ }));
    expect(screen.getByRole('slider', { name: 'Escurecer imagem' })).toHaveValue('25');
    fireEvent.click(screen.getByRole('button', { name: 'Publicar alterações' }));
    await screen.findByText('Página inicial publicada');
    expect((await getTenant('sao-jose')).homeHeader?.imageOpacity).toBe(0.75);
  });

  it('exposes invalid image links for correction', async () => {
    await openEditor();
    fireEvent.click(screen.getByRole('button', { name: 'Usar link de imagem' }));
    fireEvent.change(screen.getByLabelText('Link da imagem'), { target: { value: 'invalid' } });
    expect(screen.getByLabelText('Link da imagem')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('button', { name: 'Publicar alterações' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Usar imagem automática das igrejas' }));
    expect(screen.queryByLabelText('Link da imagem')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Publicar alterações' })).toBeEnabled();
  });

  it('saves the shared phone and schedules while preserving the cover and parish identity', async () => {
    const before = await getTenant('sao-jose');
    await openEditor(false);
    // Use the actual public preview action rather than the summary row.
    fireEvent.click(screen.getByRole('button', { name: /Secretaria\s*Falar no WhatsApp/ }));
    fireEvent.change(screen.getByLabelText('Telefone ou WhatsApp'), { target: { value: '(11) 98888-7777' } });
    fireEvent.click(screen.getByRole('button', { name: /Confissões\s*Ver horários/ }));
    const days = screen.getAllByLabelText('Dias ou período');
    fireEvent.change(days[0], { target: { value: 'Sábado pela manhã' } });
    fireEvent.click(screen.getByRole('button', { name: 'Publicar alterações' }));
    await screen.findByText('Página inicial publicada');
    const after = await getTenant('sao-jose');
    expect(after.telefone).toBe('(11) 98888-7777');
    expect(after.confessionSchedule?.[0].dayLabel).toBe('Sábado pela manhã');
    expect(after.homeHeader).toEqual(before.homeHeader);
    expect(after.name).toBe(before.name);
    expect(after.homeActions).toEqual(before.homeActions);
  });

  it('blocks invalid phone data and retains it when the panel is reopened', async () => {
    await openEditor(false);
    fireEvent.click(screen.getByRole('button', { name: /Secretaria\s*Falar no WhatsApp/ }));
    fireEvent.change(screen.getByLabelText('Telefone ou WhatsApp'), { target: { value: '123' } });
    expect(screen.getByLabelText('Telefone ou WhatsApp')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('button', { name: 'Publicar alterações' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Voltar para Aparência do portal' }));
    fireEvent.click(screen.getByRole('button', { name: /Botões de ação/ }));
    if (!screen.queryByLabelText('Telefone ou WhatsApp')) fireEvent.click(screen.getByRole('button', { name: /Secretaria.*Editar/ }));
    expect(screen.getByLabelText('Telefone ou WhatsApp')).toHaveValue('(12) 3');
  });

  it('keeps the draft after a save error and allows retrying', async () => {
    await openEditor();
    fireEvent.click(screen.getByRole('button', { name: 'Usar imagem automática das igrejas' }));
    server.use(http.put(`${baseUrl}/api/v1/admin/tenants/:tenantSlug`, () => HttpResponse.json({ message: 'Falha ao salvar' }, { status: 500 })));
    fireEvent.click(screen.getByRole('button', { name: 'Publicar alterações' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('As alterações pendentes foram mantidas');
    expect(screen.getByRole('button', { name: 'Usar imagem automática das igrejas' })).toHaveAttribute('aria-pressed', 'true');
    server.resetHandlers();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    await screen.findByText('Página inicial publicada');
  });
});
