import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Church, Eye, EyeOff, LoaderCircle } from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { login, type LoginSession } from './auth.api';
import { useQueryClient } from '@tanstack/react-query';
import { freemiumEnabled, launchMode, localAdminAccess } from '../../shared/launchMode';
import { buttonClasses } from '../../shared/styles/controls';
import { useCommercialCatalog } from '../marketing/catalog.api';
import { readAccountDraft } from '../subscription/signupDraft';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const client = useQueryClient();
  const [params] = useSearchParams();
  const plan = params.get('plano');
  const resumeSignup = freemiumEnabled && params.get('continuar') === 'cadastro';
  const choice = resumeSignup && (plan === 'premium' || plan === 'pro')
    ? '?plano=' + plan + '&ciclo=' + (params.get('ciclo') === 'monthly' ? 'monthly' : 'annual') : '';
  const platformLogin = params.get('continuar') === 'gestao';
  const { freeSignup } = useCommercialCatalog();
  const stateEmail = typeof (location.state as { email?: unknown } | null)?.email === 'string'
    ? (location.state as { email: string }).email
    : '';
  const [email, setEmail] = useState(() => stateEmail || (resumeSignup ? readAccountDraft()?.email ?? '' : ''));
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [fields, setFields] = useState<{ email?: string; password?: string }>({});
  const [session, setSession] = useState<LoginSession>();
  const inFlight = useRef(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const chooserRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const previous = document.title;
    document.title = 'Entrar — Paroquial';
    if (resumeSignup && email) passwordRef.current?.focus();
    return () => { document.title = previous; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => { if (session) chooserRef.current?.focus(); }, [session]);

  if (localAdminAccess && !platformLogin) {
    const tenant = params.get('tenant') ?? '';
    const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(tenant) ? tenant : 'sao-jose';
    return <Navigate to={`/${slug}/admin`} replace />;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    const invalid: typeof fields = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) invalid.email = 'Informe um e-mail válido.';
    if (!password) invalid.password = 'Informe sua senha.';
    setFields(invalid);
    setError('');
    if (invalid.email || invalid.password) {
      (invalid.email ? emailRef : passwordRef).current?.focus();
      return;
    }
    inFlight.current = true;
    setPending(true);
    try {
      const result = platformLogin
        ? await login(email.trim(), password, { platformOnly: true })
        : await login(email.trim(), password);
      setPassword('');
      client.setQueryData(['session'], result);
      await client.invalidateQueries({ queryKey: ['onboarding'] });
      if (platformLogin) {
        if (!result.emailVerified) {
          navigate('/assinar/gratuito', { replace: true });
          return;
        }
        navigate('/gestao', { replace: true });
        return;
      }
      if (resumeSignup && result.emailVerified !== undefined && result.onboardingRequired) {
        client.setQueryData(['free-session'], result);
        navigate('/assinar/gratuito' + choice, { replace: true });
        return;
      }
      if (result.platformAdmin && !params.has('tenant') && !params.has('continuar')) {
        navigate('/gestao', { replace: true });
        return;
      }
      if (result.onboardingRequired || (!launchMode && result.emailVerified === undefined && params.get('continuar') === 'assinatura')) {
        navigate(result.emailVerified !== undefined && result.onboardingRequired ? '/assinar/gratuito' : '/assinar', { replace: true });
        return;
      }
      const requestedTenant = result.adminTenants.find(tenant => tenant.slug === params.get('tenant'));
      const tenant = requestedTenant || (result.adminTenants.length === 1 ? result.adminTenants[0] : undefined);
      if (tenant) navigate(`/${tenant.slug}/admin`, { replace: true });
      else setSession(result);
    } catch (failure) {
      const code = failure && typeof failure === 'object' && 'code' in failure ? String(failure.code).toLowerCase() : '';
      setError(/unauthorized|invalid_credentials|authentication_failed/.test(code)
        ? platformLogin ? 'E-mail ou senha incorretos. Use uma conta Paroquial criada com seu próprio e-mail.' : 'E-mail ou senha incorretos. Confira os dados e tente novamente.'
        : 'Não foi possível entrar agora. Tente novamente em instantes.');
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  }

  const focusGlowClass = 'transition-shadow duration-200 focus:shadow-[0_0_0_4px_rgb(23_101_77/0.12)] motion-reduce:transition-none';

  return <div className="admin-theme flex min-h-dvh flex-col bg-canvas text-ink">
    <header className="mx-auto w-full max-w-6xl px-4 md:px-6 flex min-h-20 items-center justify-between gap-3"><Link className="inline-flex min-h-11 shrink-0 items-center gap-2 font-display text-3xl font-medium tracking-tight text-primary" to="/" aria-label="Paroquial, página inicial"><Church size={27} aria-hidden="true" />paroquial<span>.</span></Link><Link className="inline-flex min-h-11 items-center gap-2 text-sm text-muted hover:text-primary hover:underline underline-offset-4 max-sm:text-[13px]" to="/"><ArrowLeft size={17} aria-hidden="true" />Voltar ao site</Link></header>
    <main className="mx-auto my-6 grid w-full max-w-md flex-1 items-start gap-0 px-4 py-0 md:my-8 md:max-w-5xl md:grid-cols-2 md:items-center md:gap-10 md:px-6 xl:gap-16">
      <aside className="hidden animate-motion-card self-stretch rounded-2xl bg-primary px-9 py-12 text-white motion-reduce:animate-none md:flex md:min-h-[36rem] md:flex-col md:justify-center [&_h2]:mb-6 [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-5xl [&_h2]:font-medium [&_h2]:leading-tight [&_h2]:tracking-tight [&_p]:m-0 [&_p]:max-w-[33ch] [&_p]:text-base [&_p]:leading-7 [&_p]:text-white/85"><Church size={42} strokeWidth={1.25} className="text-accent" aria-hidden="true" /><h2>Cuidar dos detalhes.<br /><span className="text-accent">Aproximar pessoas.</span></h2><p>Um espaço para manter a programação e as informações da sua paróquia, onde você estiver.</p><div className="mt-12 border-t border-white/25 pt-6 text-base leading-7 text-white/85">A comunidade encontra.<br />A secretaria organiza.</div></aside>
      <section className="min-w-0 py-6 [&_h1]:m-0 [&_h1]:mb-4 [&_h1]:font-display [&_h1]:text-4xl [&_h1]:font-medium [&_h1]:leading-tight" aria-labelledby={session ? 'choose-parish' : 'login-title'}>
        {session ? <div key="choose-parish" className="animate-signup-step motion-reduce:animate-none">
          <h1 id="choose-parish" ref={chooserRef} tabIndex={-1} className="animate-motion-title outline-none motion-reduce:animate-none">{session.adminTenants.length ? 'Escolha sua paróquia' : 'Acesso sem paróquia'}</h1>
          <p className="mb-8 mt-0 animate-motion-field text-base leading-7 text-muted [animation-delay:70ms] motion-reduce:animate-none">{session.adminTenants.length ? 'Selecione o espaço que você deseja administrar.' : 'Sua conta não tem uma paróquia administrativa vinculada. Solicite acesso ao responsável pela sua paróquia.'}</p>
          <div className="mb-6 grid animate-motion-card divide-y divide-line overflow-hidden rounded-xl border border-line bg-white [animation-delay:130ms] motion-reduce:animate-none [&_a]:flex [&_a]:min-h-16 [&_a]:items-center [&_a]:gap-3 [&_a]:p-4 [&_a]:transition-colors [&_a:hover]:bg-selection [&_span]:min-w-0 [&_span]:flex-1 [&_span]:font-semibold [&_span]:leading-6 [&_span]:[overflow-wrap:anywhere] [&_svg]:shrink-0 [&_svg]:text-primary">{session.adminTenants.map(tenant => <Link key={tenant.id} to={`/${tenant.slug}/admin` + (choice ? "/assinatura" + choice : "")} replace><Church size={21} aria-hidden="true" /><span>{tenant.name}</span><ArrowRight size={18} aria-hidden="true" /></Link>)}</div>
          <Link className="inline-flex min-h-11 items-center text-sm font-semibold text-primary hover:underline underline-offset-4" to="/">Voltar à página inicial</Link>
        </div> : <>
          <h1 id="login-title" className="animate-motion-title motion-reduce:animate-none">{platformLogin ? "Gestão de paróquias" : "Bem-vindo de volta."}</h1>
          <p className="mb-8 mt-0 animate-motion-field text-base leading-7 text-muted [animation-delay:70ms] motion-reduce:animate-none">{platformLogin ? "Entre com a conta da equipe do Paroquial." : "Entre para cuidar da sua paróquia."}</p>
          <form onSubmit={submit} noValidate aria-busy={pending}>
            <div className="mb-6 animate-motion-field [animation-delay:130ms] motion-reduce:animate-none [&>label]:mb-2 [&>label]:block [&>label]:text-sm [&>label]:font-semibold [&_input]:block [&_input]:min-h-12 [&_input]:w-full [&_input]:min-w-0 [&_input]:rounded-xl [&_input]:border [&_input]:border-control-border [&_input]:bg-surface [&_input]:px-4 [&_input]:py-2.5 [&_input]:text-base [&_input]:text-ink [&_input]:placeholder:text-muted [&_input[aria-invalid=true]]:border-[var(--admin-danger)] [&_input:disabled]:bg-canvas"><label htmlFor="login-email">E-mail</label><input ref={emailRef} id="login-email" name="email" type="email" autoComplete="username" inputMode="email" autoCapitalize="none" spellCheck={false} required disabled={pending} value={email} onChange={event => { setEmail(event.target.value); setFields(previous => ({ ...previous, email: undefined })); }} placeholder="seu@email.com" aria-invalid={!!fields.email} aria-describedby={fields.email ? 'login-email-error' : undefined} className={focusGlowClass} />{fields.email && <p id="login-email-error" className="mb-0 mt-2 animate-motion-field text-sm leading-6 text-[var(--admin-danger)] motion-reduce:animate-none">{fields.email}</p>}</div>
            <div className="mb-6 animate-motion-field [animation-delay:190ms] motion-reduce:animate-none [&>label]:mb-2 [&>label]:block [&>label]:text-sm [&>label]:font-semibold [&_input]:block [&_input]:min-h-12 [&_input]:w-full [&_input]:min-w-0 [&_input]:rounded-xl [&_input]:border [&_input]:border-control-border [&_input]:bg-surface [&_input]:px-4 [&_input]:py-2.5 [&_input]:text-base [&_input]:text-ink [&_input]:placeholder:text-muted [&_input[aria-invalid=true]]:border-[var(--admin-danger)] [&_input:disabled]:bg-canvas"><label htmlFor="login-password">Senha</label><div className="relative [&_input]:pr-14 [&_button]:absolute [&_button]:right-1 [&_button]:top-1 [&_button]:grid [&_button]:size-11 [&_button]:place-items-center [&_button]:rounded-md [&_button]:text-muted [&_button:hover]:bg-selection"><input ref={passwordRef} id="login-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" required disabled={pending} value={password} onChange={event => { setPassword(event.target.value); setFields(previous => ({ ...previous, password: undefined })); }} aria-invalid={!!fields.password} aria-describedby={fields.password ? 'login-password-error' : undefined} className={focusGlowClass} /><button type="button" disabled={pending} aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'} aria-pressed={showPassword} aria-controls="login-password" onClick={() => { setShowPassword(value => !value); passwordRef.current?.focus(); }}>{showPassword ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}</button></div>{fields.password && <p id="login-password-error" className="mb-0 mt-2 animate-motion-field text-sm leading-6 text-[var(--admin-danger)] motion-reduce:animate-none">{fields.password}</p>}</div>
            {error && <p className="mb-5 animate-motion-shake rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm leading-6 text-danger motion-reduce:animate-none" role="alert">{error}</p>}
            <div className="animate-motion-field [animation-delay:240ms] motion-reduce:animate-none">
              <button className={`${buttonClasses.primary.lg} group w-full gap-3 transition-transform active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-65 motion-reduce:transition-none`} type="submit" disabled={pending}>{pending ? <><LoaderCircle className="animate-spin motion-reduce:animate-none" size={20} aria-hidden="true" />Entrando…</> : <>Entrar<ArrowRight size={19} aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-0.5 group-disabled:translate-x-0 motion-reduce:transition-none" /></>}</button>
            </div>
            <span className="sr-only" role="status">{pending ? 'Verificando seu acesso.' : ''}</span>
          </form>
          <div className="mt-5 flex animate-motion-field flex-wrap justify-between gap-2 text-sm font-semibold text-primary [animation-delay:290ms] motion-reduce:animate-none">
            {(!launchMode || freemiumEnabled) && <Link to="/recuperar-senha" className="inline-flex min-h-11 items-center">Esqueci minha senha</Link>}
            <Link to={freeSignup ? "/assinar/gratuito" + choice : "/assinar"} className="inline-flex min-h-11 items-center">
              {freeSignup ? "Criar conta gratuita" : launchMode ? "Solicitar assinatura" : "Criar conta e assinar"}
            </Link>
          </div>
        </>}
      </section>
    </main>
    <footer className="px-4 py-6 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] text-center text-sm leading-6 text-muted">Paroquial · Informação que aproxima a comunidade.</footer>
  </div>;
}
