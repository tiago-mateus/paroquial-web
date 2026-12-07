import { useEffect, useRef, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, Navigate } from "react-router-dom";
import { apiFetch } from "../../shared/api/http";
import { useDocumentTitle } from "../../shared/hooks/useDocumentTitle";
import type { LoginSession } from "../auth/auth.api";
import { getCommercialCatalog } from "../marketing/catalog.api";
import { ufOptions, suggestSlug } from "./subscription.api";
import { bigButtonClass, fieldClass, FormField, outlineClass, SubscriptionShell } from "./SubscriptionShell";

type Account = LoginSession & { emailVerified: boolean; emailCodeSent?: boolean };
const post = <T,>(path: string, data?: unknown) =>
  apiFetch<T>(`/api/v1/${path}`, { method: "POST", body: data === undefined ? undefined : JSON.stringify(data) });
const code = (error: unknown) => typeof error === "object" && error !== null && "code" in error ? error.code : "";
const message = (error: unknown) => typeof error === "object" && error !== null && "message" in error
  ? String(error.message) : "Não foi possível continuar. Tente novamente.";

export function FreeSignupPage() {
  useDocumentTitle("Começar gratuitamente", "Paroquial");
  const client = useQueryClient();
  const session = useQuery({ queryKey: ["free-session"], retry: false, queryFn: async () => {
    try { return await apiFetch<Account>("/api/v1/auth/me"); }
    catch (error) { if (code(error) === "UNAUTHORIZED") return null; throw error; }
  } });
  const catalog = useQuery({ queryKey: ["free-catalog"], queryFn: ({ signal }) => getCommercialCatalog(signal), retry: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [errorCode, setErrorCode] = useState<unknown>();
  const [status, setStatus] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [available, setAvailable] = useState<{ slug: string; result: boolean }>();
  const account = session.data;
  const codeSent = account?.emailCodeSent !== false;
  const parish = account?.adminTenants[0];
  const terms = catalog.data?.freeSignup;
  const activeStep = !account ? 0 : account.emailVerified ? 2 : 1;
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (activeStep > 0) heading.current?.focus();
  }, [activeStep]);

  if (parish) return <Navigate to={`/${parish.slug}/admin`} replace />;
  if (account?.platformAdmin) return <Navigate to="/gestao" replace />;
  const headings = ["Crie sua conta gratuita", "Confirme seu e-mail", "Cadastre sua paróquia"];
  function saveAccount(next: Account) {
    client.setQueryData(["free-session"], next);
    client.setQueryData(["session"], next);
  }

  async function action(run: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    setErrorCode(undefined);
    setStatus("");
    try { await run(); }
    catch (failure) {
      setError(message(failure));
      setErrorCode(code(failure));
    }
    finally { setBusy(false); }
  }

  function submit(event: FormEvent<HTMLFormElement>, run: (data: Record<string, FormDataEntryValue>) => Promise<void>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    void action(() => run(data));
  }

  async function sendCode() {
    await post("freemium/send-verification");
    client.setQueryData<Account | null>(["free-session"], previous => previous ? { ...previous, emailCodeSent: true } : previous);
    setVerificationCode("");
    setStatus("Código enviado. Confira também a caixa de spam.");
  }

  return <SubscriptionShell compact signedIn={Boolean(account)}>
    <ol aria-label="Etapas do cadastro" className="mb-5 mt-0 flex flex-wrap gap-x-4 gap-y-2 p-0 text-sm">
      {["Conta", "E-mail", "Paróquia"].map((label, index) => <li className="list-none" key={label} aria-current={index === activeStep ? "step" : undefined}>
        <span className={index === activeStep ? "font-bold text-primary" : "text-muted"}>{index + 1}. {label}</span>
      </li>)}
    </ol>
    <h1 ref={heading} tabIndex={-1} className="m-0 font-display text-3xl">{headings[activeStep]}</h1>
    {session.isPending || (!account && catalog.isPending) ? <p role="status">Verificando disponibilidade…</p>
      : session.isError ? <p role="alert">Não foi possível verificar sua sessão. <button type="button" className={outlineClass} onClick={() => void session.refetch()}>Tentar novamente</button></p>
      : !account && !terms ? <p role="status">Cadastro indisponível no momento. <Link className="text-primary underline" to="/#planos">Voltar aos planos</Link></p>
      : !account && terms ? <>
        <p className="text-muted">Confirme seu e-mail e informe os dados básicos da paróquia para abrir o painel. O plano Gratuito é permanente e dispensa cartão.</p>
        <form key="account" onSubmit={event => submit(event, async data => {
          saveAccount(await post<Account>("auth/register", {
            ...data, termsVersion: terms.version, privacyVersion: terms.privacyVersion, acceptedTerms: true,
          }));
          await sendCode();
        })}>
          <fieldset className="m-0 min-w-0 border-0 p-0" disabled={busy}>
            {field("name", "Nome do responsável", "text", "name", 120, 2)}
            {field("email", "E-mail", "email", "email", 254)}
            <FormField id="free-password" label="Senha" hint="Use pelo menos 10 caracteres.">
              <input id="free-password" name="password" type={showPassword ? "text" : "password"} autoComplete="new-password" required minLength={10} maxLength={128} aria-describedby="free-password-hint" className={fieldClass} />
              <button type="button" className={outlineClass + " mt-2"} aria-controls="free-password" onClick={() => setShowPassword(value => !value)}>{showPassword ? "Ocultar senha" : "Mostrar senha"}</button>
            </FormField>
            <div className="mb-5 flex flex-wrap items-center gap-x-2">
              <label className="inline-flex min-h-11 items-center gap-2"><input type="checkbox" required />Aceito os termos do cadastro.</label>
              <a href={terms.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline">Ler os termos (nova aba)</a>
              <a href={terms.privacyUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline">Política de privacidade (nova aba)</a>
            </div>
            <button className={bigButtonClass} type="submit">{busy ? "Criando conta…" : "Criar conta"}</button>
          </fieldset>
        </form>
      </> : account && !account.emailVerified ? <>
        <p className="break-words text-muted">{codeSent ? <>Digite ou cole o código enviado para <strong>{account.user.email}</strong>. Se ele não chegou ou expirou, solicite outro.</> : <>Solicite um código para confirmar o acesso a <strong>{account.user.email}</strong>.</>}</p>
        {!codeSent ? <button type="button" className={bigButtonClass} disabled={busy} onClick={() => void action(sendCode)}>{busy ? "Enviando…" : "Enviar código"}</button> : <form key="verification" onSubmit={event => submit(event, async data => {
          await post("freemium/verify", data);
          await session.refetch();
        })}>
          <fieldset className="m-0 min-w-0 border-0 p-0" disabled={busy}>
            <FormField id="free-code" label="Código de confirmação" hint="Os novos códigos têm seis dígitos e valem por 30 minutos."
              error={errorCode === "INVALID_CODE" ? error : undefined}>
              <input
                id="free-code" name="code" type="text" inputMode="numeric" autoComplete="one-time-code"
                autoCapitalize="none" spellCheck={false} required maxLength={43} pattern={String.raw`(?:[0-9]{6}|[\w\-]{43})`}
                aria-describedby={errorCode === "INVALID_CODE" ? "free-code-hint free-code-error" : "free-code-hint"}
                aria-invalid={errorCode === "INVALID_CODE"} value={verificationCode}
                onChange={event => {
                  const value = event.target.value.trim();
                  const digits = value.replace(/[\s-]/g, "");
                  setVerificationCode(/^[0-9]{6}$/.test(digits) ? digits : value);
                  if (errorCode === "INVALID_CODE") {
                    setError("");
                    setErrorCode(undefined);
                  }
                }}
                className={fieldClass + " font-mono tracking-widest"}
              />
            </FormField>
            <div className="flex flex-wrap gap-3">
              <button type="submit" className={bigButtonClass}>Confirmar e-mail</button>
              <button type="button" className={outlineClass} onClick={() => void action(sendCode)}>Reenviar código</button>
            </div>
          </fieldset>
        </form>}
      </> : account && <>
        <p className="text-muted">Seu painel será liberado após esta etapa. Você decide quando publicar a página.</p>
        <form key="parish" onSubmit={event => submit(event, async data => {
          saveAccount(await post<Account>("freemium/parish", data));
        })}>
          <fieldset className="m-0 min-w-0 border-0 p-0" disabled={busy}>
            <FormField id="free-parish" label="Nome da paróquia">
              <input id="free-parish" name="name" autoComplete="organization" className={fieldClass} required minLength={3} maxLength={120} value={name} onChange={event => {
                setName(event.target.value);
                if (!slugEdited) setSlug(suggestSlug(event.target.value).slice(0, 64).replace(/-$/, ""));
                setAvailable(undefined);
              }} />
            </FormField>
            {field("city", "Cidade", "text", "address-level2", 100, 2)}
            <FormField id="free-state" label="Estado">
              <select id="free-state" name="state" autoComplete="address-level1" className={fieldClass} required defaultValue="">
                <option value="" disabled>Selecione</option>
                {ufOptions.map(uf => <option key={uf} value={uf}>{uf}</option>)}
              </select>
            </FormField>
            <FormField id="free-slug" label="Endereço público" hint={<span className="break-all">paroquial.app/{slug || "minha-paroquia"} · Use letras minúsculas, números e hífens.</span>}>
              <input id="free-slug" name="slug" value={slug} onChange={event => {
                setSlugEdited(true);
                setSlug(event.target.value);
                setAvailable(undefined);
              }} required minLength={3} maxLength={64} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" aria-invalid={(available?.slug === slug && !available.result) || errorCode === "SLUG_TAKEN"} aria-describedby="free-slug-hint" className={fieldClass} />
            </FormField>
            <button type="button" className={outlineClass} disabled={!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length < 3} onClick={() => void action(async () => {
              const result = await apiFetch<{ available: boolean }>(`/api/v1/freemium/addresses/${encodeURIComponent(slug)}`);
              setAvailable({ slug, result: result.available });
            })}>Verificar endereço</button>
            {available?.slug === slug && <p role="status">{available.result ? "Endereço disponível." : "Endereço indisponível. Escolha outro."}</p>}
            <button type="submit" className={bigButtonClass + " mt-4"} disabled={available?.slug === slug && !available.result}>{busy ? "Aguarde…" : "Criar paróquia e abrir painel"}</button>
          </fieldset>
        </form>
      </>}
    {error && errorCode !== "INVALID_CODE" && <p className="mt-4 text-danger" role="alert">{error}</p>}
    {errorCode === "EMAIL_EXISTS" && <Link className={outlineClass} to="/login">Entrar e continuar cadastro</Link>}
    {status && <p className="mt-4 text-muted" role="status">{status}</p>}
  </SubscriptionShell>;
}

function field(name: string, label: string, type: string, autoComplete: string, maxLength: number, minLength?: number) {
  const id = "free-" + name;
  return <FormField id={id} label={label}>
    <input id={id} name={name} type={type} autoComplete={autoComplete} className={fieldClass} required maxLength={maxLength} minLength={minLength} />
  </FormField>;
}
