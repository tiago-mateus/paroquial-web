import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Check, CircleAlert, Copy, ExternalLink, Eye, EyeOff, LoaderCircle, X } from "lucide-react";
import { Link, Navigate } from "react-router-dom";
import { toast } from "sonner";
import { apiFetch } from "../../shared/api/http";
import { BRAZIL_STATES, useBrazilCities } from "../../shared/api/ibgeLocations";
import { getLiturgyDateKey, getTodayLiturgy } from "../../shared/api/liturgy";
import { SelectField } from "../../shared/components/SelectField";
import { useDocumentTitle } from "../../shared/hooks/useDocumentTitle";
import { trackProductEvent } from "../../shared/lib/productAnalytics";
import { DailyLiturgyCard } from "../home/DailyLiturgyCard";
import { HomeHeader } from "../home/HomeHeader";
import type { LoginSession } from "../auth/auth.api";
import { getCommercialCatalog } from "../marketing/catalog.api";
import { suggestSlug } from "./subscription.api";
import { bigButtonClass, fieldClass, FormField, outlineClass, SubscriptionShell } from "./SubscriptionShell";

type Account = LoginSession & { emailVerified: boolean; emailCodeSent?: boolean };
type SlugStatus =
  | { state: "idle" }
  | { state: "checking"; slug: string }
  | { state: "available"; slug: string }
  | { state: "taken"; slug: string };

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const RESEND_COOLDOWN_SECONDS = 30;

function getPasswordStrength(value: string): { level: 0 | 1 | 2 | 3; label: string; colorClass: string } {
  if (!value) return { level: 0, label: "", colorClass: "" };
  const hasMinLength = value.length >= 10;
  const hasLongLength = value.length >= 14;
  const hasVariety = /[0-9]/.test(value) || /[^a-zA-Z0-9\s]/.test(value);
  const hasUpperAndLower = /[a-z]/.test(value) && /[A-Z]/.test(value);

  if (!hasMinLength) return { level: 1, label: "Curta demais", colorClass: "bg-danger" };
  if (hasLongLength || (hasVariety && hasUpperAndLower)) {
    return { level: 3, label: "Forte", colorClass: "bg-success" };
  }
  if (hasVariety || value.length >= 12) {
    return { level: 2, label: "Boa", colorClass: "bg-accent" };
  }
  return { level: 1, label: "Aceitável", colorClass: "bg-accent" };
}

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
  const [accountName, setAccountName] = useState("");
  const [accountEmail, setAccountEmail] = useState("");
  const [password, setPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [accountTouched, setAccountTouched] = useState<Record<string, boolean>>({});
  const [accountSubmitted, setAccountSubmitted] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const [name, setName] = useState("");
  const [parishState, setParishState] = useState("");
  const [city, setCity] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [slugEditing, setSlugEditing] = useState(false);
  const [slugStatus, setSlugStatus] = useState<SlugStatus>({ state: "idle" });
  const [createdParish, setCreatedParish] = useState<{ name: string; city: string; state: string; slug: string } | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);
  const trackedStartRef = useRef(false);
  const liturgyPreview = useQuery({
    queryKey: ["liturgy", getLiturgyDateKey()],
    queryFn: getTodayLiturgy,
    enabled: Boolean(createdParish),
    retry: false,
  });

  const citiesQuery = useBrazilCities(parishState);
  const stateOptions = useMemo(
    () =>
      BRAZIL_STATES.map((state) => ({
        value: state.uf,
        label: `${state.uf} — ${state.name}`,
        keywords: `${state.uf} ${state.name}`,
      })),
    [],
  );
  const cityOptions = useMemo(
    () => (citiesQuery.data ?? []).map((cityName) => ({ value: cityName, label: cityName })),
    [citiesQuery.data],
  );

  const account = session.data;
  const codeSent = account?.emailCodeSent !== false;
  const parish = account?.adminTenants[0];
  const terms = catalog.data?.freeSignup;
  const activeStep = createdParish ? 3 : !account ? 0 : account.emailVerified ? 2 : 1;
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (trackedStartRef.current || account || session.isPending) return;
    trackedStartRef.current = true;
    trackProductEvent("signup_started", { source: "free_signup" });
  }, [account, session.isPending]);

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

  if (parish && !createdParish) return <Navigate to={`/${parish.slug}/admin`} replace />;
  if (account?.platformAdmin) return <Navigate to="/gestao" replace />;

  const headings = [
    "Sua comunidade, mais conectada.",
    "Confirme seu e-mail",
    "Crie o espaço da sua paróquia",
    "Tudo pronto!",
  ];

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

  const trimmedAccountName = accountName.trim();
  const trimmedAccountEmail = accountEmail.trim();
  const hasMinPassword = password.length >= 10;
  const hasPasswordMax = password.length <= 128;
  const hasPasswordVariety = /[0-9]/.test(password) || /[^a-zA-Z0-9\s]/.test(password);
  const passwordStrength = getPasswordStrength(password);

  const accountErrors = {
    name:
      trimmedAccountName.length < 2
        ? "Informe seu nome (mínimo de 2 caracteres)."
        : "",
    email:
      !EMAIL_PATTERN.test(trimmedAccountEmail)
        ? "Informe um e-mail válido (ex.: nome@paroquia.org.br)."
        : "",
    password: !hasMinPassword
      ? "A senha precisa ter pelo menos 10 caracteres."
      : !hasPasswordMax
        ? "A senha deve ter no máximo 128 caracteres."
        : "",
    terms: !acceptedTerms
      ? "Aceite os Termos de uso e a Política de privacidade para continuar."
      : "",
  };

  function showAccountError(fieldName: keyof typeof accountErrors) {
    return (accountSubmitted || accountTouched[fieldName]) ? accountErrors[fieldName] : "";
  }

  function touchAccountField(fieldName: keyof typeof accountErrors) {
    setAccountTouched((previous) => (previous[fieldName] ? previous : { ...previous, [fieldName]: true }));
  }

  return (
    <SubscriptionShell compact signedIn={Boolean(account)}>
      {!createdParish ? (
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
      ) : null}

      <h1 ref={heading} tabIndex={-1} className="m-0 font-display text-2xl leading-tight text-ink sm:text-3xl">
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
      ) : createdParish ? (
        <div className="mt-2 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="m-0 text-sm leading-6 text-muted">
              O <strong className="font-semibold text-ink">Plano Gratuito</strong> já está ativo.
            </p>
            <span className="inline-flex shrink-0 items-center rounded-full bg-selection px-2.5 py-0.5 text-xs font-semibold text-primary">
              Em preparação
            </span>
          </div>

          <div className="flex items-start justify-between gap-3 rounded-xl border border-line bg-surface px-3.5 py-2.5">
            <p className="m-0 min-w-0 flex-1 break-all text-sm leading-5">
              <span className="text-muted">paroquial.app/</span>
              <strong className="font-semibold text-ink">{createdParish.slug}</strong>
            </p>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(new URL(`/${createdParish.slug}`, window.location.origin).href);
                  setLinkCopied(true);
                  toast.success("Link copiado.");
                  window.setTimeout(() => setLinkCopied(false), 2000);
                } catch {
                  toast.error("Não foi possível copiar o link.");
                }
              }}
              className="inline-flex shrink-0 touch-manipulation items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-primary transition-colors hover:bg-selection focus-visible:outline-2 focus-visible:outline-focus"
            >
              {linkCopied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
              {linkCopied ? "Copiado" : "Copiar"}
            </button>
          </div>

          <div
            aria-label="Prévia do site da paróquia"
            className="overflow-hidden rounded-2xl border border-line bg-canvas shadow-xs"
          >
            <HomeHeader
              preview
              tenantName={createdParish.name}
              cidade={`${createdParish.city} · ${createdParish.state}`}
              linksHref={`/${createdParish.slug}/links`}
              agendaHref={`/${createdParish.slug}/calendario`}
            />
            <div className="p-3.5">
              <DailyLiturgyCard
                reading={liturgyPreview.data}
                status={liturgyPreview.isLoading ? "loading" : liturgyPreview.isError ? "error" : "ready"}
              />
            </div>
          </div>

          <p className="m-0 text-center text-xs leading-5 text-muted">
            Visível só para você até publicar no painel.
          </p>

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <Link to={`/${createdParish.slug}/admin`} className={bigButtonClass}>
              Acessar meu painel
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link
              to={`/${createdParish.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className={outlineClass + " shrink-0"}
            >
              <ExternalLink size={16} aria-hidden="true" />
              Visualizar meu site
            </Link>
          </div>
        </div>
      ) : !account && terms ? (
        <>
          <p className="mb-5 mt-2 text-sm leading-6 text-muted">
            Crie gratuitamente o espaço digital da sua paróquia. Leva menos de 2 minutos.
          </p>
          <form
            key="account"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              setAccountSubmitted(true);
              if (
                accountErrors.name ||
                accountErrors.email ||
                accountErrors.password ||
                accountErrors.terms
              ) {
                return;
              }
              void action(async () => {
                saveAccount(
                  await post<Account>("auth/register", {
                    name: trimmedAccountName,
                    email: trimmedAccountEmail,
                    password,
                    termsVersion: terms.version,
                    privacyVersion: terms.privacyVersion,
                    acceptedTerms: true,
                  }),
                );
                trackProductEvent("account_created", { method: "email" });
                try {
                  await sendCode();
                } catch {
                  setStatus("Conta criada! Clique em Enviar código para confirmar seu e-mail.");
                }
              });
            }}
          >
            <fieldset className="m-0 min-w-0 border-0 p-0" disabled={busy}>
              <FormField
                id="free-name"
                label="Seu nome"
                error={showAccountError("name") || undefined}
              >
                <input
                  id="free-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  placeholder="Ex.: Maria ou Pe. Carlos"
                  required
                  minLength={2}
                  maxLength={120}
                  value={accountName}
                  aria-invalid={Boolean(showAccountError("name")) || undefined}
                  aria-describedby={showAccountError("name") ? "free-name-error" : undefined}
                  onChange={(event) => setAccountName(event.target.value)}
                  onBlur={() => touchAccountField("name")}
                  className={fieldClass}
                />
              </FormField>

              <FormField
                id="free-email"
                label="E-mail"
                error={showAccountError("email") || undefined}
              >
                <input
                  id="free-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="secretaria@suaparoquia.org.br"
                  required
                  maxLength={254}
                  value={accountEmail}
                  aria-invalid={Boolean(showAccountError("email")) || undefined}
                  aria-describedby={showAccountError("email") ? "free-email-error" : undefined}
                  onChange={(event) => setAccountEmail(event.target.value)}
                  onBlur={() => touchAccountField("email")}
                  className={fieldClass}
                />
              </FormField>

              <FormField
                id="free-password"
                label="Senha"
                error={showAccountError("password") || undefined}
              >
                <div className="relative">
                  <input
                    id="free-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    minLength={10}
                    maxLength={128}
                    value={password}
                    aria-invalid={Boolean(showAccountError("password")) || undefined}
                    aria-describedby={
                      showAccountError("password") ? "free-password-rules free-password-error" : "free-password-rules"
                    }
                    onChange={(event) => setPassword(event.target.value)}
                    onBlur={() => touchAccountField("password")}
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

                <div id="free-password-rules" className="mt-2 space-y-2">
                  {password.length === 0 ? (
                    <p className="m-0 text-xs text-muted">
                      Mínimo de 10 caracteres.
                    </p>
                  ) : (
                    <>
                      <div className="flex items-center gap-2">
                        <div className="flex flex-1 gap-1" aria-hidden="true">
                          {[1, 2, 3].map((step) => (
                            <span
                              key={step}
                              className={
                                "h-1.5 flex-1 rounded-full transition-colors " +
                                (step <= passwordStrength.level ? passwordStrength.colorClass : "bg-line")
                              }
                            />
                          ))}
                        </div>
                        <span
                          className={
                            "text-xs font-semibold " +
                            (passwordStrength.level === 3
                              ? "text-success"
                              : !hasMinPassword
                                ? "text-danger"
                                : "text-muted")
                          }
                        >
                          {passwordStrength.label}
                        </span>
                      </div>

                      <ul className="m-0 flex flex-wrap gap-x-4 gap-y-1 p-0 text-xs list-none">
                        <li
                          className={
                            "flex items-center gap-1 " +
                            (hasMinPassword ? "font-semibold text-success" : "text-muted")
                          }
                        >
                          {hasMinPassword ? (
                            <Check size={13} aria-hidden="true" className="shrink-0" />
                          ) : (
                            <span aria-hidden="true" className="inline-block size-3 shrink-0 rounded-full border border-control-border" />
                          )}
                          <span>10+ caracteres</span>
                        </li>
                        <li
                          className={
                            "flex items-center gap-1 " +
                            (hasPasswordVariety ? "font-semibold text-success" : "text-muted")
                          }
                        >
                          {hasPasswordVariety ? (
                            <Check size={13} aria-hidden="true" className="shrink-0" />
                          ) : (
                            <span aria-hidden="true" className="inline-block size-3 shrink-0 rounded-full border border-control-border" />
                          )}
                          <span>Números ou símbolos</span>
                        </li>
                      </ul>
                    </>
                  )}
                </div>
              </FormField>

              <div className="mb-4">
                <label className="flex min-h-11 cursor-pointer items-start gap-2.5 text-sm leading-5 text-ink">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    aria-invalid={Boolean(showAccountError("terms")) || undefined}
                    aria-describedby={showAccountError("terms") ? "free-terms-error" : undefined}
                    onChange={(event) => {
                      setAcceptedTerms(event.target.checked);
                      touchAccountField("terms");
                    }}
                    className="mt-1 size-4 shrink-0 accent-primary"
                  />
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
                {showAccountError("terms") ? (
                  <p id="free-terms-error" className="mb-0 mt-1.5 flex items-start gap-1.5 text-sm font-medium leading-5 text-danger">
                    <CircleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
                    <span>{showAccountError("terms")}</span>
                  </p>
                ) : null}
              </div>

              {error && errorCode !== "INVALID_CODE" ? (
                <p className="mb-3 mt-0 flex items-start gap-1.5 rounded-xl bg-danger/10 px-3.5 py-2.5 text-sm font-medium text-danger" role="alert">
                  <CircleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
                  <span>{error}</span>
                </p>
              ) : null}
              {errorCode === "EMAIL_EXISTS" ? (
                <Link className={outlineClass + " mb-3 w-full"} to="/login">
                  Entrar e continuar cadastro
                </Link>
              ) : null}

              <button className={bigButtonClass} type="submit">
                {busy ? "Criando conta…" : "Criar conta e continuar"}
              </button>
            </fieldset>
          </form>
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
                  trackProductEvent("email_verified");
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
            Última etapa! Você poderá revisar tudo antes de publicar.
          </p>
          <form
            key="parish"
            onSubmit={(event) => {
              event.preventDefault();
              if (!parishState) {
                setError("Selecione o estado (UF) da paróquia.");
                return;
              }
              if (city.trim().length < 2) {
                setError("Informe ou selecione a cidade da paróquia.");
                return;
              }
              const normalizedSlug = trimmedSlug;
              const trimmedParishName = name.trim();
              const trimmedCity = city.trim();
              void action(async () => {
                saveAccount(
                  await post<Account>("freemium/parish", {
                    name: trimmedParishName,
                    city: trimmedCity,
                    state: parishState,
                    slug: normalizedSlug,
                  }),
                );
                trackProductEvent("parish_created", { state: parishState });
                setCreatedParish({
                  name: trimmedParishName,
                  city: trimmedCity,
                  state: parishState,
                  slug: normalizedSlug,
                });
              });
            }}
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

              <div className="grid gap-x-3 sm:grid-cols-[minmax(0,11.5rem)_minmax(0,1fr)]">
                <FormField id="free-state" label="Estado (UF)">
                  <SelectField
                    id="free-state"
                    name="state"
                    value={parishState}
                    onChange={(nextUf) => {
                      setParishState(nextUf);
                      setCity("");
                      if (error) setError("");
                    }}
                    options={stateOptions}
                    placeholder="Selecione…"
                    searchPlaceholder="Buscar estado…"
                    searchable
                    required
                    disabled={busy}
                  />
                </FormField>

                <FormField id="free-city" label="Cidade">
                  {citiesQuery.isError ? (
                    <input
                      id="free-city"
                      name="city"
                      type="text"
                      autoComplete="address-level2"
                      placeholder="Ex.: Itaitinga…"
                      className={fieldClass}
                      required
                      minLength={2}
                      maxLength={100}
                      value={city}
                      onChange={(event) => {
                        setCity(event.target.value);
                        if (error) setError("");
                      }}
                    />
                  ) : (
                    <SelectField
                      id="free-city"
                      name="city"
                      value={city}
                      onChange={(nextCity) => {
                        setCity(nextCity);
                        if (error) setError("");
                      }}
                      options={cityOptions}
                      placeholder={parishState ? "Selecione a cidade…" : "Escolha o estado primeiro"}
                      searchPlaceholder="Buscar cidade…"
                      emptyMessage="Nenhuma cidade encontrada."
                      searchable
                      loading={citiesQuery.isLoading}
                      disabled={busy || !parishState || citiesQuery.isLoading}
                      required
                    />
                  )}
                </FormField>
              </div>

              <FormField
                id="free-slug"
                label="Endereço público"
                hint={slugEditing ? "Use apenas letras minúsculas, números e hífens." : undefined}
              >
                {!slugEditing && !slugUnavailable ? (
                  <div className="rounded-xl border border-line bg-surface px-3.5 py-3">
                    <div className="flex items-start justify-between gap-3">
                      <p className="m-0 min-w-0 flex-1 break-all text-sm leading-5 text-ink">
                        <span className="text-muted">paroquial.app/</span>
                        <strong className="font-semibold text-ink">{trimmedSlug || "sua-paroquia"}</strong>
                      </p>
                      <button
                        type="button"
                        onClick={() => setSlugEditing(true)}
                        className="shrink-0 touch-manipulation rounded-lg px-2 py-1 text-xs font-bold text-primary transition-colors hover:bg-selection focus-visible:outline-2 focus-visible:outline-focus"
                      >
                        Editar
                      </button>
                    </div>
                    <p id="free-slug-status" role="status" className="mb-0 mt-1.5 flex min-h-4 items-center gap-1.5 text-xs font-semibold">
                      {slugStatus.state === "checking" && slugStatus.slug === trimmedSlug ? (
                        <>
                          <LoaderCircle size={13} className="animate-spin text-muted" aria-hidden="true" />
                          <span className="text-muted">Verificando disponibilidade…</span>
                        </>
                      ) : slugStatus.state === "available" && slugStatus.slug === trimmedSlug ? (
                        <>
                          <Check size={13} className="text-success" aria-hidden="true" />
                          <span className="text-success">Endereço disponível</span>
                        </>
                      ) : !trimmedSlug ? (
                        <span className="font-normal text-muted">Gerado automaticamente a partir do nome.</span>
                      ) : null}
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="overflow-hidden rounded-lg border border-control-border bg-canvas/60 focus-within:border-primary focus-within:bg-surface focus-within:ring-2 focus-within:ring-primary/20">
                      <div className="flex items-center justify-between border-b border-line bg-canvas px-3 py-1.5 text-xs font-medium text-muted">
                        <span>paroquial.app/</span>
                        {!slugUnavailable ? (
                          <button
                            type="button"
                            onClick={() => setSlugEditing(false)}
                            className="font-bold text-primary hover:underline"
                          >
                            Concluir
                          </button>
                        ) : null}
                      </div>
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
                        className="h-12 w-full border-0 bg-transparent px-3 text-base text-ink focus:outline-none"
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
                          <span className="text-success">Endereço disponível</span>
                        </>
                      ) : slugUnavailable ? (
                        <>
                          <X size={13} className="text-danger" aria-hidden="true" />
                          <span className="text-danger">Este endereço já está em uso. Escolha outro.</span>
                        </>
                      ) : null}
                    </p>
                  </>
                )}
              </FormField>

              <button type="submit" className={bigButtonClass + " mt-2"} disabled={busy || slugUnavailable}>
                {busy ? "Criando espaço…" : "Criar espaço da paróquia"}
              </button>
            </fieldset>
          </form>
        </>
      )}

      {error && errorCode !== "INVALID_CODE" && activeStep !== 0 ? (
        <p className="mt-4 flex items-start gap-1.5 rounded-xl bg-danger/10 px-3.5 py-2.5 text-sm font-medium text-danger" role="alert">
          <CircleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </p>
      ) : null}
      {status ? (
        <p className="mt-4 text-sm text-muted" role="status">
          {status}
        </p>
      ) : null}
    </SubscriptionShell>
  );
}
