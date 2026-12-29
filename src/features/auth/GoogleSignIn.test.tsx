import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { StrictMode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GoogleSignIn } from './GoogleSignIn';
import { googleSignIn, startGoogleSignIn } from './auth.api';

vi.mock('./auth.api', () => ({
  googleClientId: 'test.apps.googleusercontent.com',
  googleSignInEnabled: true,
  googleSignIn: vi.fn(),
  startGoogleSignIn: vi.fn(),
}));

const session = { user: { id: 'one', email: 'test@gmail.com', name: 'Test' }, adminTenants: [], emailVerified: true, onboardingRequired: true };
const terms = { url: 'https://example.test/terms', privacyUrl: 'https://example.test/privacy', version: 'v1', privacyVersion: 'p1' };
let callback: (response: { credential: string }) => void;
let initialize: ReturnType<typeof vi.fn>;
function setup(props: Partial<Parameters<typeof GoogleSignIn>[0]> = {}) {
  const success = vi.fn();
  render(<StrictMode><MemoryRouter><GoogleSignIn onSuccess={success} {...props} /></MemoryRouter></StrictMode>);
  return success;
}
async function selectGoogle() {
  await waitFor(() => expect(initialize).toHaveBeenCalled());
  await act(async () => callback({ credential: 'synthetic-credential' }));
}
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(startGoogleSignIn).mockResolvedValue({ clientId: 'test.apps.googleusercontent.com', nonce: 'n'.repeat(43) });
  vi.mocked(googleSignIn).mockResolvedValue(session);
  initialize = vi.fn((options: { callback: typeof callback }) => { callback = options.callback; });
  vi.stubGlobal('google', { accounts: { id: { initialize, renderButton: vi.fn() } } });
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ width: 320 } as DOMRect);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
describe('Google Sign-In', () => {
  it('preserva o desafio em StrictMode e entra usando a sessão do backend', async () => {
    const success = setup();
    await selectGoogle();
    expect(startGoogleSignIn).toHaveBeenCalledTimes(1);
    expect(googleSignIn).toHaveBeenCalledWith('synthetic-credential', {});
    expect(success).toHaveBeenCalledWith(session);
  });
  it('exige aceite explícito dos termos antes de criar uma conta', async () => {
    const success = setup({ terms });
    await selectGoogle();
    const proceed = screen.getByRole('button', { name: 'Criar conta e continuar' });
    expect(proceed).toBeDisabled();
    expect(googleSignIn).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(proceed);
    await waitFor(() => expect(success).toHaveBeenCalledWith(session));
    expect(googleSignIn).toHaveBeenCalledWith('synthetic-credential', { consent: { acceptedTerms: true, termsVersion: 'v1', privacyVersion: 'p1' } });
  });
  it('pede senha existente antes do vínculo', async () => {
    vi.mocked(googleSignIn).mockRejectedValueOnce({ code: 'GOOGLE_LINK_REQUIRED' });
    const success = setup();
    await selectGoogle();
    const passwordField = await screen.findByLabelText('Senha do Paroquial');
    expect(screen.getByRole('button', { name: 'Vincular e entrar' })).toBeDisabled();
    fireEvent.change(passwordField, { target: { value: 'senha-segura' } });
    fireEvent.click(screen.getByRole('button', { name: 'Vincular e entrar' }));
    await waitFor(() => expect(success).toHaveBeenCalledWith(session));
    expect(googleSignIn).toHaveBeenLastCalledWith('synthetic-credential', { password: 'senha-segura' });
  });
  it('não cria conta sem aceite no login e encaminha para cadastro', async () => {
    vi.mocked(googleSignIn).mockRejectedValueOnce({ code: 'GOOGLE_SIGNUP_REQUIRED' });
    setup({ signupUrl: '/assinar/gratuito?plano=pro&ciclo=monthly' });
    await selectGoogle();
    expect(await screen.findByRole('link', { name: 'Criar conta gratuita' })).toHaveAttribute('href', '/assinar/gratuito?plano=pro&ciclo=monthly');
  });
  it('mantém alternativa por e-mail se o Google estiver indisponível', async () => {
    vi.mocked(startGoogleSignIn).mockRejectedValueOnce(new Error('indisponível'));
    setup();
    expect(await screen.findByRole('alert')).toHaveTextContent('O Google está indisponível');
    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeInTheDocument();
  });
});
