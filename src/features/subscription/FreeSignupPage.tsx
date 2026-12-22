import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Check, CircleAlert, Eye, EyeOff, LoaderCircle, X } from "lucide-react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { SignupJourney, SignupPayment } from "./SignupJourney";
import { commercialPlans, type CommercialCycle, type CommercialPlan } from "../marketing/commercialCatalog";
import { apiFetch } from "../../shared/api/http";
import { BRAZIL_STATES, useBrazilCities } from "../../shared/api/ibgeLocations";
import { getLiturgyDateKey, getTodayLiturgy } from "../../shared/api/liturgy";
import { SelectField } from "../../shared/components/SelectField";
import { useDocumentTitle } from "../../shared/hooks/useDocumentTitle";
import { getProductVisitorId, trackProductEvent } from "../../shared/lib/productAnalytics";
import { DailyLiturgyCard } from "../home/DailyLiturgyCard";
import { HomeHeader } from "../home/HomeHeader";
import type { LoginSession } from "../auth/auth.api";
import { getCommercialCatalog } from "../marketing/catalog.api";
import { suggestSlug } from "./subscription.api";
import { bigButtonClass, fieldClass, FormField, outlineClass } from "./SubscriptionShell";
import { accountDraftKey, clearSignupDraft, parishDraftKey, readAccountDraft, readParishDraft, saveAccountDraft, saveParishDraft } from "./signupDraft";
import { EmailVerificationNotice } from "./EmailVerificationNotice";
import { SignupPlanDialog } from "./SignupPlanDialog";

type Account = LoginSession & { emailVerified: boolean; emailCodeSent?: boolean; linkedParishVerificationRequired?: boolean };
type SlugStatus =
  | { state: "idle" }
  | { state: "checking"; slug: string }
  | { state: "available"; slug: string }
  | { state: "taken"; slug: string };

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function getPasswordStrength(value: string): { level: 0 | 1 | 2 | 3; label: string; colorClass: string } {
  if (!value) return { level: 0, label: "", colorClass: "" };
  const hasMinLength = value.length >= 8;
  const hasLongLength = value.length >= 12;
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
  apiFetch<T>(`/api/v1/${path}`, { method: "POST", body: data === undefined ? undefined : JSON.stringify(data), ...(path === "auth/register" ? { headers: { "X-Product-Visitor": getProductVisitorId() ?? "" } } : {}) });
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
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedPlanParam = searchParams.get("plano");
  const requestedPlan = requestedPlanParam === "premium" || requestedPlanParam === "pro" ? requestedPlanParam : null;
  const requestedCycleParam = searchParams.get("ciclo");
  const requestedCycle = requestedCycleParam === "monthly" || requestedCycleParam === "annual" ? requestedCycleParam : "annual";
  const client = useQueryClient();
  useDocumentTitle(requestedPlan ? "Contratar plano" : "Começar gratuitamente", "Paroquial");
  const login = "/login?continuar=cadastro" + (requestedPlan ? "&plano=" + requestedPlan + "&ciclo=" + requestedCycle : "");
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
  const [showPassword, setShowPassword] = useState(false);
  const [showPlanDialog, setShowPlanDialog] = useState(() => {
    const draft = readAccountDraft();
    return !requestedPlan && !draft?.name && !draft?.email;
  });
  const [accountName, setAccountName] = useState(() => readAccountDraft()?.name ?? "");
  const [accountEmail, setAccountEmail] = useState(() => readAccountDraft()?.email ?? "");
  const [password, setPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [accountTouched, setAccountTouched] = useState<Record<string, boolean>>({});
  const [accountSubmitted, setAccountSubmitted] = useState(false);
  const [name, setName] = useState("");
  const [parishState, setParishState] = useState("");
  const [city, setCity] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [slugEditing, setSlugEditing] = useState(false);
  const [slugStatus, setSlugStatus] = useState<SlugStatus>({ state: "idle" });
  const [newParish, setCreatedParish] = useState<{ name: string; city: string; state: string; slug: string } | null>(null);
  const account = session.data;
  const accountId = account?.user.id;
  const restoredAccount = useRef<string | undefined>(undefined);
  const [draftAccountId, setDraftAccountId] = useState<string>();
  const actionInFlight = useRef(false);
  const parish = account?.adminTenants.length === 1 ? account.adminTenants[0] : undefined;
  const createdParish = parish && (newParish?.slug === parish.slug || requestedPlan)
    ? { name: parish.name, slug: parish.slug, city: newParish?.city ?? "", state: newParish?.state ?? "" }
    : null;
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


  const terms = catalog.data?.freeSignup;
  // E-mail confirmation no longer blocks onboarding: it happens in the admin panel, right before publishing.
  const activeStep = createdParish ? (requestedPlan ? 2 : 3) : !account ? 0 : 1;
  const steps = requestedPlan ? ["Conta", "Paróquia", "Pagamento"] : ["Conta", "Paróquia"];
  const offers = commercialPlans.map(plan => ({ ...plan, ...catalog.data?.plans[plan.id] }));
  const selection = { plan: requestedPlan ?? "free", cycle: requestedPlan ? requestedCycle : null };
  const heading = useRef<HTMLHeadingElement>(null);

  function changePlan(plan: CommercialPlan["id"], cycle: CommercialCycle) {
    setShowPlanDialog(false);
    setSearchParams(plan === "free" ? {} : { plano: plan, ciclo: cycle }, { replace: true });
    trackProductEvent("plan_selected", { plan, cycle: plan === "free" ? null : cycle });
  }

  useEffect(() => {
    if (session.isSuccess && !account) saveAccountDraft({ name: accountName, email: accountEmail, step: 0 });
  }, [account, accountEmail, accountName, session.isSuccess]);

  useEffect(() => {
    if (!accountId || restoredAccount.current === accountId) return;
    restoredAccount.current = accountId;
    const draft = readParishDraft(accountId);
    setName(draft?.values.name ?? "");
    setParishState(draft?.values.state ?? "");
    setCity(draft?.values.city ?? "");
    setSlug(draft?.values.slug ?? "");
    setSlugEdited(draft?.slugEdited ?? false);
    setDraftAccountId(accountId);
  }, [accountId]);

  useEffect(() => {
    if (accountId && draftAccountId === accountId && activeStep === 1) {
      saveParishDraft(accountId, { values: { name, state: parishState, city, slug }, step: 0, slugEdited });
    }
  }, [accountId, draftAccountId, activeStep, name, parishState, city, slug, slugEdited]);

  useEffect(() => {
    if (trackedStartRef.current || account || !session.isSuccess) return;
    trackedStartRef.current = true;
    trackProductEvent("signup_started", { source: requestedPlan ? "paid_signup" : "free_signup", plan: requestedPlan ?? "free", cycle: requestedPlan ? requestedCycle : null });
  }, [account, session.isSuccess, requestedCycle, requestedPlan]);

  useEffect(() => {
    if (activeStep > 0) heading.current?.focus();
  }, [activeStep]);

  const trimmedSlug = slug.replace(/-+$/, "");

  useEffect(() => {
    if (activeStep !== 1) return;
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

  if (account && account.adminTenants.length > 1) {
    return <main className="mx-auto max-w-lg px-5 py-12">
      <h1 className="font-display text-3xl">Escolha a paróquia</h1>
      {account.adminTenants.map(tenant => (
        <Link key={tenant.id} className={outlineClass + " mb-3 w-full"}
          to={`/${tenant.slug}/admin` + (requestedPlan ? `/assinatura?plano=${requestedPlan}&ciclo=${requestedCycle}` : "")}>
          {tenant.name}
        </Link>
      ))}
    </main>;
  }
  if (parish && !createdParish) return <Navigate to={`/${parish.slug}/admin`} replace />;
  if (account?.platformAdmin && !parish) return <Navigate to="/gestao" replace />;
  if (account?.linkedParishVerificationRequired || (account?.platformAdminEligible && !account.emailVerified)) return <SignupJourney preview={false} offers={offers} cycle={requestedCycle} changePlan={() => undefined} name="" city="">
    <h1 className="font-display text-3xl">Confirme seu e-mail</h1>
    <p className="text-sm leading-6 text-muted">{account.platformAdminEligible ? "Confirme o e-mail autorizado para acessar a gestão central." : "Sua conta já está vinculada a uma paróquia. Confirme o e-mail para acessar o painel."}</p>
    <EmailVerificationNotice email={account.user.email} allowCorrection={false}/>
  </SignupJourney>;

  const headings = [
    requestedPlan ? "Crie sua conta" : "Crie o site da sua paróquia",
    "Vamos identificar sua paróquia",
    createdParish?.name ?? "Assinatura da paróquia",
    "Seu site foi criado!",
  ];

  function saveAccount(next: Account) {
    client.setQueryData(["free-session"], next);
    client.setQueryData(["session"], next);
  }

  async function action(run: () => Promise<void>) {
    if (actionInFlight.current) return;
    actionInFlight.current = true;
    setBusy(true);
    setError("");
    setErrorCode(undefined);
    try {
      await run();
    } catch (failure) {
      setError(message(failure));
      setErrorCode(code(failure));
    } finally {
      actionInFlight.current = false;
      setBusy(false);
    }
  }

  const slugUnavailable =
    (slugStatus.state === "taken" && slugStatus.slug === trimmedSlug) || errorCode === "SLUG_TAKEN";
  const addressSuffix = suggestSlug(city || parishState).slice(0, 24).replace(/-+$/, "");
  const suggestedBase = suggestSlug(name).slice(0, Math.max(3, 63 - addressSuffix.length)).replace(/-+$/, "");
  const suggestedAddress = sanitizeSlugInput([suggestedBase, addressSuffix].filter(Boolean).join("-")).replace(/-+$/, "");

  function changeSlug(value: string) {
    if (value === slug) return;
    setSlug(value);
    setSlugStatus({ state: "idle" });
    if (errorCode === "SLUG_TAKEN") {
      setErrorCode(undefined);
      setError("");
    }
  }

  const trimmedAccountName = accountName.trim();
  const trimmedAccountEmail = accountEmail.trim();
  const hasMinPassword = password.length >= 8;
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
      ? "A senha precisa ter pelo menos 8 caracteres."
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

  const welcome = createdParish && (
    <div className="mt-4 space-y-5">
      <h2 className="m-0 font-display text-2xl break-words">Boas-vindas, {createdParish.name}!</h2>
      <p className="m-0 text-sm leading-6 text-muted">O espaço digital da sua comunidade foi criado. Vamos adicionar as primeiras informações para que os fiéis possam utilizá-lo.</p>
      <div aria-label="Prévia do site da paróquia" inert className="overflow-hidden rounded-2xl border border-line bg-surface">
        <HomeHeader preview tenantName={createdParish.name} cidade={[createdParish.city, createdParish.state].filter(Boolean).join(" · ")} linksHref="#" agendaHref="#" />
        <div className="p-4"><DailyLiturgyCard reading={liturgyPreview.data} status={liturgyPreview.isLoading ? "loading" : liturgyPreview.isError ? "error" : "ready"} /></div>
      </div>
      <p className="break-all text-sm font-semibold text-primary">paroquial.app/{createdParish.slug}</p>
      <p className="text-sm leading-6 text-muted">Comece pela Matriz e adicione a primeira missa. Você pode retomar os primeiros passos no painel.{!account?.emailVerified && " Confirme o e-mail antes de publicar."}</p>
      <div className="grid gap-3">
        <Link className={bigButtonClass} to={`/${createdParish.slug}/admin?inicio=onboarding`}>Preparar meu site para publicação <ArrowRight size={18} /></Link>
        <Link className={outlineClass} to={`/${createdParish.slug}/admin`}>Ir para o painel</Link>
      </div>
    </div>
  );

  return (
    <SignupJourney
      login={account ? undefined : login}
      changePlan={changePlan}
      offers={offers}
      plan={activeStep < 2 && catalog.data ? offers.find(plan => plan.id === (requestedPlan ?? "free")) : undefined}
      cycle={requestedCycle}
      name={createdParish?.name || name.trim()}
      city={[city, parishState].filter(Boolean).join(" · ")}
      preview={activeStep === 1}
    >
      {showPlanDialog && session.isSuccess && !account && !requestedPlan && terms && (
        <SignupPlanDialog offers={offers} onClose={() => setShowPlanDialog(false)} onSelect={plan => changePlan(plan, "monthly")} />
      )}
      {activeStep < 3 ? (
        <ol aria-label="Etapas do cadastro" className="mb-6 mt-0 flex flex-wrap items-center gap-1 p-0 text-xs sm:gap-2 sm:text-sm">
          {steps.map((label, index) => {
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
                {index < steps.length - 1 ? <span aria-hidden="true" className="mx-1 h-px w-2 bg-line sm:w-6" /> : null}
              </li>
            );
          })}
        </ol>
      ) : null}

      <h1 ref={heading} tabIndex={-1} className="m-0 break-words font-display text-2xl leading-tight text-ink outline-none sm:text-3xl">
        {headings[activeStep]}
      </h1>

      {session.isPending || ((!account || requestedPlan) && catalog.isPending) ? (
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
      ) : requestedPlan && !catalog.data ? (
        <button className={outlineClass} type="button" onClick={() => void catalog.refetch()}>Recarregar preços</button>
      ) : !account && !terms ? (
        <div className="mt-3 grid gap-3">
          <p role="status" className="m-0 text-muted">Cadastro indisponível no momento. Seus dados preenchidos ficam salvos neste navegador.</p>
          <button type="button" className={outlineClass} onClick={() => void catalog.refetch()}>Tentar novamente</button>
          <Link className="font-semibold text-primary underline" to="/#planos">Voltar aos planos</Link>
        </div>
      ) : createdParish && requestedPlan ? (
        <SignupPayment
          key={createdParish.slug}
          slug={createdParish.slug}
          offers={offers}
          onContinue={() => {
            setCreatedParish(createdParish);
            setSearchParams({}, { replace: true });
          }}
          welcome={welcome}
        />
      ) : createdParish ? welcome : !account && terms ? (
        <>
          <p className="mb-5 mt-2 text-sm leading-6 text-muted">
            {requestedPlan
              ? "O cadastro é gratuito. Você revisa o plano e o valor antes de gerar a fatura."
              : "Comece com a Matriz. Em poucos passos, sua comunidade terá um endereço oficial para consultar horários e avisos."}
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
                setPassword("");
                clearSignupDraft(accountDraftKey);
                trackProductEvent("account_created", { method: "email", ...selection });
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
                    minLength={8}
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
                      Mínimo de 8 caracteres.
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
                          <span>8+ caracteres</span>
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
                <Link className={outlineClass + " mb-3 w-full"} to={login}>
                  Entrar e continuar cadastro
                </Link>
              ) : null}

              <button className={bigButtonClass} type="submit">
                {busy ? "Criando conta…" : "Criar minha conta e continuar"}
              </button>
              {!requestedPlan && <p className="mb-0 mt-3 text-center text-xs leading-5 text-muted">Gratuito para a Matriz · Sem cartão de crédito · Você decide quando publicar</p>}
            </fieldset>
          </form>
        </>
      ) : (
        <>
          <p className="mb-5 mt-2 text-sm leading-6 text-muted">
            O site começa privado. Você poderá revisar tudo e confirmar o e-mail antes de publicar.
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
              if (normalizedSlug.length < 3 || !SLUG_PATTERN.test(normalizedSlug)) {
                setSlugEditing(true);
                setError("Escolha um endereço com pelo menos três caracteres.");
                return;
              }
              const trimmedParishName = name.trim();
              const trimmedCity = city.trim();
              void action(async () => {
                const next = await post<Account>("freemium/parish", {
                  name: trimmedParishName,
                  city: trimmedCity,
                  state: parishState,
                  slug: normalizedSlug,
                });
                const saved = next.adminTenants[0];
                if (!saved) throw new Error("Não foi possível localizar a paróquia criada. Atualize a página.");
                setCreatedParish({
                  name: saved.name,
                  city: trimmedCity,
                  state: parishState,
                  slug: saved.slug,
                });
                saveAccount(next);
                if (accountId) clearSignupDraft(parishDraftKey(accountId));
                trackProductEvent("parish_created", selection);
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
                    if (!slugEdited) changeSlug(suggestSlug(event.target.value).slice(0, 64).replace(/-$/, ""));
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
                          changeSlug(sanitizeSlugInput(event.target.value));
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
                {slugUnavailable && suggestedAddress.length >= 3 && suggestedAddress !== trimmedSlug && (
                  <button type="button" className="mt-2 min-h-11 w-full rounded-xl border border-line px-3 text-left text-sm font-semibold text-primary break-all" onClick={() => { setSlugEdited(true); changeSlug(suggestedAddress); }}>
                    Tentar {suggestedAddress}
                  </button>
                )}
              </FormField>

              <button type="submit" className={bigButtonClass + " mt-2"} disabled={busy || slugUnavailable}>
                {busy ? "Criando espaço…" : requestedPlan ? "Criar paróquia e revisar assinatura" : "Criar meu site gratuito"}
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
    </SignupJourney>
  );
}
