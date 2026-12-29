import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { buttonClasses } from '../../shared/styles/controls';
import { googleClientId, googleSignInEnabled, googleSignIn, startGoogleSignIn } from './auth.api';

type GoogleIdentity = {
  initialize(options: { client_id: string; nonce: string; callback: (response: { credential?: string }) => void; ux_mode: 'popup'; auto_select: boolean; use_fedcm_for_button: boolean }): void;
  renderButton(element: HTMLElement, options: { theme: 'outline'; size: 'large'; text: 'continue_with'; shape: 'rectangular'; width: number; locale: 'pt-BR' }): void;
};
const getGoogle = () => (window as Window & { google?: { accounts?: { id?: GoogleIdentity } } }).google?.accounts?.id;
let loading: Promise<GoogleIdentity> | undefined;
function loadGoogle(): Promise<GoogleIdentity> {
  if (getGoogle()) return Promise.resolve(getGoogle()!);
  if (loading) return loading;
  loading = new Promise<GoogleIdentity>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    const fail = () => { window.clearTimeout(timeout); script.remove(); reject(new Error('Google indisponível')); };
    const timeout = window.setTimeout(fail, 12000);
    script.onload = () => {
      window.clearTimeout(timeout);
      const google = getGoogle();
      if (google) resolve(google);
      else fail();
    };
    script.onerror = fail;
    document.head.append(script);
  }).catch(error => { loading = undefined; throw error; });
  return loading;
}

type Terms = { version: string; privacyVersion: string; url: string; privacyUrl: string };
type Session = Awaited<ReturnType<typeof googleSignIn>>;
type Props = {
  terms?: Terms;
  disabled?: boolean;
  signupUrl?: string;
  onSuccess: (session: Session) => Promise<void> | void;
  onBusyChange?: (busy: boolean) => void;
  onInteraction?: () => void;
  onAttempt?: () => void;
  onFailure?: () => void;
};
type Stage = 'button' | 'consent' | 'link' | 'signup';

export function GoogleSignIn(props: Props) {
  const [stage, setStage] = useState<Stage>('button');
  const [accepted, setAccepted] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const button = useRef<HTMLDivElement>(null);
  const credential = useRef('');
  const challengeRequest = useRef<{ attempt: number; promise: ReturnType<typeof startGoogleSignIn> } | undefined>(undefined);
  const mounted = useRef(false);
  const inFlight = useRef(false);
  const current = useRef(props);
  useEffect(() => { current.current = props; }, [props]);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);

  async function submit(token: string, consent: boolean, secret?: string) {
    if (!token || inFlight.current || current.current.disabled) return;
    inFlight.current = true;
    setBusy(true);
    current.current.onBusyChange?.(true);
    current.current.onAttempt?.();
    setError('');
    const terms = current.current.terms;
    try {
      const session = await googleSignIn(token, {
        ...(consent && terms ? { consent: { acceptedTerms: true, termsVersion: terms.version, privacyVersion: terms.privacyVersion } } : {}),
        ...(secret ? { password: secret } : {}),
      });
      credential.current = '';
      setPassword('');
      await current.current.onSuccess(session);
    } catch (failure) {
      if (!mounted.current) return;
      const code = failure && typeof failure === 'object' && 'code' in failure ? String(failure.code) : '';
      if (code === 'GOOGLE_LINK_REQUIRED') {
        setStage('link');
      } else if (code === 'GOOGLE_SIGNUP_REQUIRED') {
        credential.current = '';
        setStage('signup');
      } else {
        current.current.onFailure?.();
        setError(failure && typeof failure === 'object' && 'message' in failure ? String(failure.message) : 'Não foi possível continuar com Google. Tente novamente.');
        if (code !== 'INVALID_CREDENTIALS') {
          credential.current = '';
          setPassword('');
          setStage('button');
          setReady(false);
        }
      }
    } finally {
      inFlight.current = false;
      current.current.onBusyChange?.(false);
      if (mounted.current) setBusy(false);
    }
  }

  useEffect(() => {
    if (!googleSignInEnabled) return;
    let active = true;
    let observer: ResizeObserver | undefined;
    const target = button.current;
    if (!target) return;
    const initialize = async () => {
      try {
        if (challengeRequest.current?.attempt !== attempt) {
          challengeRequest.current = { attempt, promise: startGoogleSignIn() };
        }
        const [google, challenge] = await Promise.all([loadGoogle(), challengeRequest.current.promise]);
        if (!active) return;
        if (challenge.clientId !== googleClientId) throw new Error('Configuração do Google indisponível');
        google.initialize({
          client_id: challenge.clientId, nonce: challenge.nonce,
          ux_mode: 'popup', auto_select: false, use_fedcm_for_button: true,
          callback: response => {
            if (!active || !response.credential || inFlight.current || current.current.disabled) return;
            credential.current = response.credential;
            current.current.onInteraction?.();
            setError('');
            if (current.current.terms) setStage('consent');
            else void submit(response.credential, false);
          },
        });
        let lastWidth = 0;
        const renderButton = () => {
          const width = Math.min(400, Math.floor((target.getBoundingClientRect().width || target.parentElement?.getBoundingClientRect().width || 0)));
          if (!active || width < 120 || width === lastWidth) return;
          lastWidth = width;
          target.replaceChildren();
          google.renderButton(target, { theme: 'outline', size: 'large', text: 'continue_with', shape: 'rectangular', width, locale: 'pt-BR' });
        };
        renderButton();
        if (typeof ResizeObserver !== 'undefined') {
          observer = new ResizeObserver(renderButton);
          observer.observe(target);
        }
        setReady(true);
      } catch {
        if (active) setError('O Google está indisponível agora. Você pode continuar com e-mail e senha.');
      }
    };
    void initialize();
    return () => { active = false; observer?.disconnect(); target.replaceChildren(); };
    // Inicialização do SDK ocorre uma vez por tentativa; callbacks leem as props atuais.
  }, [attempt]);

  function restart() {
    credential.current = '';
    setPassword('');
    setAccepted(false);
    setError('');
    setReady(false);
    setStage('button');
    setAttempt(value => value + 1);
  }

  if (!googleSignInEnabled) return null;
  return <div className="mb-5 grid gap-3">
    <div hidden={stage !== 'button' || !ready || Boolean(error)}
      className={"min-h-10 w-full min-w-0 overflow-hidden justify-center " + (stage !== "button" || !ready || error ? "hidden" : "flex")}
      inert={props.disabled || busy} ref={button} />
    {stage === 'button' && !ready && !error && <p role="status" className="m-0 text-center text-sm text-muted">Carregando acesso com Google…</p>}
    {stage === 'consent' && props.terms && <div className="grid gap-3 rounded-xl border border-line bg-surface p-4">
      <p className="m-0 text-sm font-semibold">Continue com sua conta Google</p>
      <label className="flex items-start gap-3 text-sm leading-6">
        <input type="checkbox" checked={accepted} onChange={event => setAccepted(event.target.checked)} className="mt-1 size-5 shrink-0 accent-primary" />
        <span>Aceito os <a href={props.terms.url} className="text-primary underline" target="_blank" rel="noopener noreferrer">Termos de uso</a> e a <a href={props.terms.privacyUrl} className="text-primary underline" target="_blank" rel="noopener noreferrer">Política de privacidade</a>.</span>
      </label>
      <button type="button" className={buttonClasses.primary.lg} disabled={!accepted || busy || props.disabled} onClick={() => void submit(credential.current, true)}>Criar conta e continuar</button>
      <button type="button" disabled={busy} onClick={restart} className="min-h-11 text-sm font-semibold text-muted">Cancelar</button>
    </div>}
    {stage === 'link' && <div className="grid gap-3 rounded-xl border border-line bg-surface p-4">
      <p className="m-0 text-sm leading-6 text-ink">Você já tem uma conta no Paroquial. Confirme sua senha atual para vincular esse acesso ao Google.</p>
      <label className="grid gap-1 text-sm font-semibold">Senha do Paroquial
        <input type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} className="min-h-12 w-full rounded-xl border border-control-border bg-surface px-3 text-base" />
      </label>
      <button type="button" className={buttonClasses.primary.lg} disabled={password.length < 8 || password.length > 128 || busy || props.disabled} onClick={() => void submit(credential.current, accepted, password)}>Vincular e entrar</button>
      <Link to="/recuperar-senha" className="min-h-11 text-sm font-semibold text-primary">Esqueci minha senha</Link>
      <button type="button" disabled={busy} onClick={restart} className="min-h-11 text-sm font-semibold text-muted">Cancelar</button>
    </div>}
    {stage === 'signup' && <div className="grid gap-2 rounded-xl border border-line p-4 text-sm">
      <p className="m-0">Ainda não existe uma conta Paroquial vinculada a esse e-mail.</p>
      <Link className={buttonClasses.primary.lg} to={props.signupUrl ?? '/assinar/gratuito'}>Criar conta gratuita</Link>
      <button type="button" onClick={restart} className="min-h-11 font-semibold text-muted">Voltar</button>
    </div>}
    {busy && <p role="status" className="m-0 text-center text-sm text-muted">Verificando seu acesso…</p>}
    {error && <div role="alert" className="text-sm text-danger">
      <p className="m-0">{error}</p>
      {stage === 'button' && <button type="button" onClick={restart} className="min-h-11 font-semibold text-primary underline">Tentar novamente</button>}
    </div>}
    <div className="flex items-center gap-3 text-xs text-muted" aria-hidden="true"><span className="h-px flex-1 bg-line" />ou continue com e-mail<span className="h-px flex-1 bg-line" /></div>
  </div>;
}
