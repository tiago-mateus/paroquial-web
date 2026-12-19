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

async function openEditor() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  render(<QueryClientProvider client={client}><MemoryRouter initialEntries={['/sao-jose/admin/site/pagina-inicial']}><Routes><Route path="/:tenantSlug/admin/site/pagina-inicial" element={<AdminHomePage />} /></Routes></MemoryRouter></QueryClientProvider>);
  await screen.findByRole('heading', { name: 'Imagem de capa' });
}

describe('cover editor', () => {
  it('shows theme colors and cover image on a single screen without nested tabs', async () => {
    await openEditor();
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Salvar alterações' })).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Cor do tema' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ampliar prévia' })).toBeInTheDocument();
    const photo = await screen.findByRole('button', { name: /Capela Nossa Senhora de Fátima/ });
    fireEvent.click(photo);
    expect(photo).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Salvar alterações' })).toBeEnabled();
  });

  it('saves a darkness preset together with the selected photo', async () => {
    await openEditor();
    const photo = await screen.findByRole('button', { name: /Capela Nossa Senhora de Fátima/ });
    fireEvent.click(photo);
    const softPreset = screen.getByRole('button', { name: /Suave/ });
    fireEvent.click(softPreset);
    expect(softPreset).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    await screen.findByText('Aparência salva');
    expect((await getTenant('sao-jose')).homeHeader?.imageOpacity).toBe(0.75);
  });

  it('exposes invalid image links for correction', async () => {
    await openEditor();
    fireEvent.click(screen.getByRole('button', { name: 'Colar link' }));
    fireEvent.change(screen.getByLabelText('Link da imagem'), { target: { value: 'invalid' } });
    expect(screen.getByLabelText('Link da imagem')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('button', { name: 'Salvar alterações' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Usar imagem automática das igrejas' }));
    expect(screen.queryByLabelText('Link da imagem')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Salvar alterações' })).toBeEnabled();
  });

  it('keeps the draft after a save error and allows retrying', async () => {
    await openEditor();
    fireEvent.click(screen.getByRole('button', { name: 'Usar imagem automática das igrejas' }));
    server.use(http.put(`${baseUrl}/api/v1/admin/tenants/:tenantSlug`, () => HttpResponse.json({ message: 'Falha ao salvar' }, { status: 500 })));
    fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('As alterações pendentes foram mantidas');
    expect(screen.getByRole('button', { name: 'Usar imagem automática das igrejas' })).toHaveAttribute('aria-pressed', 'true');
    server.resetHandlers();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    await screen.findByText('Aparência salva');
  });
});
