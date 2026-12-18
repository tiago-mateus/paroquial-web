import { useEffect, useRef, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Eye, EyeOff, LoaderCircle, X } from "lucide-react";
import { Link, Navigate } from "react-router-dom";
import { apiFetch } from "../../shared/api/http";
import { useDocumentTitle } from "../../shared/hooks/useDocumentTitle";
import type { LoginSession } from "../auth/auth.api";
import { getCommercialCatalog } from "../marketing/catalog.api";
import { ufOptions, suggestSlug } from "./subscription.api";
import { bigButtonClass, fieldClass, FormField, outlineClass, SubscriptionShell } from "./SubscriptionShell";

type Account = LoginSession & { emailVerified: boolean; emailCodeSent?: boolean };
type SlugStatus =
  | { state: "idle" }
  | { state: "checking"; slug: string }
  | { state: "available"; slug: string }
  | { state: "taken"; slug: string };

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const RESEND_COOLDOWN_SECONDS = 30;

const post = <T,>(path: string, data?: unknown) =>
  apiFetch<T>(`/api/v1/${path}`, { method: "POST", body: data === undefined ? undefined : JSON.stringify(data) });
const code = (error: unknown) => (typeof error === "object" && error !== null && "code" in error ? error.code : "");
const message = (error: unknown) =>
  typeof error === "object" && error !== null && "message" in error
    ? String(error.message)
    : "Não foi possível continuar. Tente novamente.";

function sanitizeSlugInput(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-/, "")
    .slice(0, 64);
}

export function FreeSignupPage() {
  useDocumentTitle("Começar gratuitamente", "Paroquial");
  const client = useQueryClient();
  const session = useQuery({
    queryKey: ["free-session"],
    retry: false,
    queryFn: async () => {
      try {
        return await apiFetch<Account>("/api/v1/auth/me");
      } catch (error) {
        if (code(error) === "UNAUTHORIZED") return null;
        throw error;
      }
    },
  });
  const catalog = useQuery({
    queryKey: ["free-catalog"],
    queryFn: ({ signal }) => getCommercialCatalog(signal),
    retry: false,
  });

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [errorCode, setErrorCode] = useState<unknown>();
  const [status, setStatus] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [slugStatus, setSlugStatus] = useState<SlugStatus>({ state: "idle" });

  const account = session.data;
  const codeSent = account?.emailCodeSent !== false;
  const parish = account?.adminTenants[0];
  const terms = catalog.data?.freeSignup;
  const activeStep = !account ? 0 : account.emailVerified ? 2 : 1;
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (activeStep > 0) heading.current?.focus();
  }, [activeStep]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((seconds) => (seconds <= 1 ? 0 : seconds - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const trimmedSlug = slug.replace(/-+$/, "");

  useEffect(() => {
    if (activeStep !== 2) return;
    if (trimmedSlug.length < 3 || !SLUG_PATTERN.test(trimmedSlug)) {
      setSlugStatus({ state: "idle" });
      return;
    }
    const controller = new AbortController();
    setSlugStatus({ state: "checking", slug: trimmedSlug });
    const timer = window.setTimeout(async () => {
      try {
        const result = await apiFetch<{ available: boolean }>(
          `/api/v1/freemium/addresses/${encodeURIComponent(trimmedSlug)}`,
          { signal: controller.signal },
        );
        if (!controller.signal.aborted) {
          setSlugStatus({ state: result.available ? "available" : "taken", slug: trimmedSlug });
        }
      } catch {
        if (!controller.signal.aborted) setSlugStatus({ state: "idle" });
      }
    }, 400);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [activeStep, trimmedSlug]);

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
    try {
      await run();
    } catch (failure) {
      setError(message(failure));
      setErrorCode(code(failure));
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>, run: (data: Record<string, FormDataEntryValue>) => Promise<void>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    void action(() => run(data));
  }

  async function sendCode() {
    await post("freemium/send-verification");
    client.setQueryData<Account | null>(["free-session"], (previous) =>
      previous ? { ...previous, emailCodeSent: true } : previous,
    );
    setVerificationCode("");
    setResendCooldown(RESEND_COOLDOWN_SECONDS);
    setStatus("Código enviado. Confira também a caixa de spam.");
  }

  const slugUnavailable =
    (slugStatus.state === "taken" && slugStatus.slug === trimmedSlug) || errorCode === "SLUG_TAKEN";

  return (
    <SubscriptionShell compact signedIn={Boolean(account)}>
      <ol aria-label="Etapas do cadastro" className="mb-6 mt-0 flex items-center gap-2 p-0 text-sm">
        {["Conta", "E-mail", "Paróquia"].map((label, index) => {
          const done = index < activeStep;
          const current = index === activeStep;
          return (
            <li
              key={label}
              className="flex list-none items-center gap-2"
              aria-current={current ? "step" : undefined}
            >
              <span
                className={
                  "inline-flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-extrabold tabular-nums " +
                  (done
                    ? "bg-primary text-white"
                    : current
                      ? "bg-selection text-primary ring-2 ring-primary/30"
                      : "bg-canvas text-muted ring-1 ring-line")
                }
              >
                {done ? <Check size={13} aria-hidden="true" /> : index + 1}
              </span>
              <span className={current ? "font-bold text-ink" : done ? "font-semibold text-primary" : "text-muted"}>
                {label}
              </span>
              {index < 2 ? <span aria-hidden="true" className="mx-1 h-px w-4 bg-line sm:w-6" /> : null}
            </li>
          );
        })}
      </ol>

      <h1 ref={heading} tabIndex={-1} className="m-0 font-display text-3xl text-ink">
        {headings[activeStep]}
      </h1>

      {session.isPending || (!account && catalog.isPending) ? (
        <p role="status" className="mt-3 text-muted">
          Verificando disponibilidade…
        </p>
      ) : session.isError ? (
        <div role="alert" className="mt-3">
          <p className="text-danger">Não foi possível verificar sua sessão.</p>
          <button type="button" className={outlineClass} onClick={() => void session.refetch()}>
            Tentar novamente
          </button>
        </div>
      ) : !account && !terms ? (
        <p role="status" className="mt-3 text-muted">
          Cadastro indisponível no momento.{" "}
          <Link className="font-semibold text-primary underline" to="/#planos">
            Voltar aos planos
          </Link>
        </p>
      ) : !account && terms ? (
        <>
          <p className="mb-5 mt-2 text-sm leading-6 text-muted">
            Plano Gratuito permanente e sem cartão. Leva menos de 2 minutos.
          </p>
          <form
            key="account"
            onSubmit={(event) =>
              submit(event, async (data) => {
                saveAccount(
                  await post<Account>("auth/register", {
                    ...data,
                    termsVersion: terms.version,
                    privacyVersion: terms.privacyVersion,
                    acceptedTerms: true,
                  }),
                );
                try {
                  await sendCode();
                } catch {
                  setStatus("Conta criada! Clique em Enviar código para confirmar seu e-mail.");
                }
              })
            }
          >
            <fieldset className="m-0 min-w-0 border-0 p-0" disabled={busy}>
              {field("name", "Nome do responsável", "text", "name", 120, 2, "Ex.: Maria ou Pe. Carlos…")}
              {field("email", "E-mail", "email", "email", 254, undefined, "secretaria@suaparoquia.org.br…")}

              <FormField id="free-password" label="Senha" hint="Use pelo menos 10 caracteres.">
                <div className="relative">
                  <input
                    id="free-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    minLength={10}
                    maxLength={128}
                    aria-describedby="free-password-hint"
                    className={fieldClass + " pr-12"}
                  />
                  <button
                    type="button"
                    aria-controls="free-password"
                    aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                    onClick={() => setShowPassword((value) => !value)}
                    className="absolute right-1.5 top-1/2 inline-flex size-10 -translate-y-1/2 touch-manipulation items-center justify-center rounded-lg text-muted transition-colors hover:bg-selection hover:text-primary focus-visible:outline-2 focus-visible:outline-focus"
                  >
                    {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                  </button>
                </div>
              </FormField>

              <label className="mb-5 flex min-h-11 cursor-pointer items-start gap-2.5 text-sm leading-5 text-ink">
                <input type="checkbox" required className="mt-1 size-4 shrink-0 accent-primary" />
                <span>
                  Aceito os{" "}
                  <a href={terms.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline">
                    Termos de uso
                  </a>{" "}
                  e a{" "}
                  <a
                    href={terms.privacyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-primary underline"
                  >
                    Política de privacidade
                  </a>
                  .
                </span>
              </label>

              <button className={bigButtonClass} type="submit">
                {busy ? "Criando conta…" : "Criar conta e continuar"}
              </button>
            </fieldset>
          </form>

          <p className="mb-0 mt-5 text-center text-sm text-muted">
            Já tem uma conta?{" "}
            <Link to="/login" className="font-bold text-primary hover:underline">
              Entrar
            </Link>
          </p>
        </>
      ) : account && !account.emailVerified ? (
        <>
          <p className="mb-5 mt-2 break-words text-sm leading-6 text-muted">
            {codeSent ? (
              <>
                Digite o código de 6 dígitos enviado para <strong className="text-ink">{account.user.email}</strong>.
              </>
            ) : (
              <>
                Solicite um código para confirmar o acesso a <strong className="text-ink">{account.user.email}</strong>.
              </>
            )}
          </p>

          {!codeSent ? (
            <button type="button" className={bigButtonClass} disabled={busy} onClick={() => void action(sendCode)}>
              {busy ? "Enviando…" : "Enviar código"}
            </button>
          ) : (
            <form
              key="verification"
              onSubmit={(event) =>
                submit(event, async (data) => {
                  await post("freemium/verify", data);
                  await session.refetch();
                })
              }
            >
              <fieldset className="m-0 min-w-0 border-0 p-0" disabled={busy}>
                <FormField
                  id="free-code"
                  label="Código de confirmação"
                  hint="Vale por 30 minutos. Confira também a caixa de spam."
                  error={errorCode === "INVALID_CODE" ? error : undefined}
                >
                  <input
                    id="free-code"
                    name="code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    autoCapitalize="none"
                    spellCheck={false}
                    required
                    maxLength={43}
                    placeholder="000000"
                    pattern={String.raw`(?:[0-9]{6}|[\w\-]{43})`}
                    aria-describedby={errorCode === "INVALID_CODE" ? "free-code-hint free-code-error" : "free-code-hint"}
                    aria-invalid={errorCode === "INVALID_CODE"}
                    value={verificationCode}
                    onChange={(event) => {
                      const value = event.target.value.trim();
                      const digits = value.replace(/[\s-]/g, "");
                      setVerificationCode(/^[0-9]{6}$/.test(digits) ? digits : value);
                      if (errorCode === "INVALID_CODE") {
                        setError("");
                        setErrorCode(undefined);
                      }
                    }}
                    className={fieldClass + " font-mono text-lg tracking-widest tabular-nums"}
                  />
                </FormField>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <button type="submit" className={bigButtonClass}>
                    {busy ? "Confirmando…" : "Confirmar e-mail"}
                  </button>
                  <button
                    type="button"
                    className={outlineClass + " shrink-0"}
                    disabled={busy || resendCooldown > 0}
                    onClick={() => void action(sendCode)}
                  >
                    {resendCooldown > 0 ? `Reenviar em ${resendCooldown}s` : "Reenviar código"}
                  </button>
                </div>
              </fieldset>
            </form>
          )}
        </>
      ) : (
        <>
          <p className="mb-5 mt-2 text-sm leading-6 text-muted">
            Última etapa! Seu painel será aberto em seguida — você escolhe quando publicar.
          </p>
          <form
            key="parish"
            onSubmit={(event) =>
              submit(event, async (data) => {
                const normalizedSlug = trimmedSlug;
                saveAccount(
                  await post<Account>("freemium/parish", {
                    ...data,
                    slug: normalizedSlug,
                  }),
                );
              })
            }
          >
            <fieldset className="m-0 min-w-0 border-0 p-0" disabled={busy}>
              <FormField id="free-parish" label="Nome da paróquia">
                <input
                  id="free-parish"
                  name="name"
                  autoComplete="organization"
                  placeholder="Ex.: Paróquia Santo Antônio…"
                  className={fieldClass}
                  required
                  minLength={3}
                  maxLength={120}
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    if (!slugEdited) setSlug(suggestSlug(event.target.value).slice(0, 64).replace(/-$/, ""));
                  }}
                />
              </FormField>

              <div className="grid grid-cols-[minmax(0,1fr)_6.25rem] gap-3">
                {field("city", "Cidade", "text", "address-level2", 100, 2, "Ex.: Itaitinga…")}
                <FormField id="free-state" label="UF">
                  <select
                    id="free-state"
                    name="state"
                    autoComplete="address-level1"
                    className={fieldClass + " bg-surface"}
                    required
                    defaultValue=""
                  >
                    <option value="" disabled>
                      UF
                    </option>
                    {ufOptions.map((uf) => (
                      <option key={uf} value={uf}>
                        {uf}
                      </option>
                    ))}
                  </select>
                </FormField>
              </div>

              <FormField
                id="free-slug"
                label="Endereço público"
                hint="Gerado automaticamente. Você pode personalizar."
              >
                <div className="flex min-h-12 items-center overflow-hidden rounded-lg border border-control-border bg-canvas/60 focus-within:border-primary focus-within:bg-surface focus-within:ring-2 focus-within:ring-primary/20">
                  <span className="shrink-0 select-none border-r border-line bg-canvas px-3 text-sm font-medium text-muted">
                    paroquial.app/
                  </span>
                  <input
                    id="free-slug"
                    name="slug"
                    value={slug}
                    spellCheck={false}
                    autoCapitalize="none"
                    autoComplete="off"
                    placeholder="minha-paroquia"
                    onChange={(event) => {
                      setSlugEdited(true);
                      setSlug(sanitizeSlugInput(event.target.value));
                    }}
                    required
                    minLength={3}
                    maxLength={64}
                    aria-invalid={slugUnavailable}
                    aria-describedby="free-slug-hint free-slug-status"
                    className="h-12 min-w-0 flex-1 border-0 bg-transparent px-3 text-base text-ink focus:outline-none"
                  />
                </div>
                <p id="free-slug-status" role="status" className="mb-0 mt-1.5 flex min-h-5 items-center gap-1.5 text-xs font-semibold">
                  {slugStatus.state === "checking" && slugStatus.slug === trimmedSlug ? (
                    <>
                      <LoaderCircle size={13} className="animate-spin text-muted" aria-hidden="true" />
                      <span className="text-muted">Verificando disponibilidade…</span>
                    </>
                  ) : slugStatus.state === "available" && slugStatus.slug === trimmedSlug ? (
                    <>
                      <Check size={13} className="text-success" aria-hidden="true" />
                      <span className="text-success">Endereço disponível!</span>
                    </>
                  ) : slugUnavailable ? (
                    <>
                      <X size={13} className="text-danger" aria-hidden="true" />
                      <span className="text-danger">Este endereço já está em uso. Escolha outro.</span>
                    </>
                  ) : null}
                </p>
              </FormField>

              <button type="submit" className={bigButtonClass + " mt-2"} disabled={busy || slugUnavailable}>
                {busy ? "Criando paróquia…" : "Criar paróquia e abrir painel"}
              </button>
            </fieldset>
          </form>
        </>
      )}

      {error && errorCode !== "INVALID_CODE" ? (
        <p className="mt-4 text-sm font-medium text-danger" role="alert">
          {error}
        </p>
      ) : null}
      {errorCode === "EMAIL_EXISTS" ? (
        <Link className={outlineClass + " mt-2 w-full"} to="/login">
          Entrar e continuar cadastro
        </Link>
      ) : null}
      {status ? (
        <p className="mt-4 text-sm text-muted" role="status">
          {status}
        </p>
      ) : null}
    </SubscriptionShell>
  );
}

function field(
  name: string,
  label: string,
  type: string,
  autoComplete: string,
  maxLength: number,
  minLength?: number,
  placeholder?: string,
) {
  const id = "free-" + name;
  return (
    <FormField id={id} label={label}>
      <input
        id={id}
        name={name}
        type={type}
        autoComplete={autoComplete}
        placeholder={placeholder}
        className={fieldClass}
        required
        maxLength={maxLength}
        minLength={minLength}
      />
    </FormField>
  );
}
