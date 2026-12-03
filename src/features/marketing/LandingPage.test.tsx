import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { LandingPage } from './LandingPage';
import { plans } from './offer';

vi.mock('../../shared/launchMode', () => ({ launchMode: true }));

describe('Página de apresentação', () => {
  it('leva o plano escolhido ao cadastro sem passar pelo atendimento', () => {
    render(<MemoryRouter><LandingPage /></MemoryRouter>);
    for (const plan of plans) {
      for (const link of screen.getAllByRole('link', { name: `Solicitar ${plan.name}` })) {
        expect(link).toHaveAttribute('href', `/assinar?plano=${plan.id}`);
      }
    }
    expect(screen.queryByRole('button', { name: 'Anual' })).not.toBeInTheDocument();
  });

  it('atualiza o cadastro e mantém demonstração como ajuda opcional', () => {
    render(<MemoryRouter><LandingPage /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText('Tenho interesse no plano'), { target: { value: 'pro' } });
    expect(screen.getAllByRole('link', { name: 'Solicitar Pro' })).toHaveLength(2);
    const href = screen.getByRole('link', { name: /Solicitar demonstração pelo WhatsApp/ }).getAttribute('href')!;
    expect(new URL(href).searchParams.get('text')).toBe('Olá! Gostaria de conhecer o Paroquial e entender qual plano atende à nossa paróquia.');
    expect(screen.getByRole('link', { name: 'Abrir agenda de demonstração' })).toHaveAttribute('href', '/calendario/sao-jose?origem=demonstracao');
  });
});
