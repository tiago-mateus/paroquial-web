import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, CalendarDays, ChevronRight, Church, CircleAlert, Copy, Eye, EyeOff, Link2, ListChecks, LoaderCircle, LockKeyhole, LogOut, X } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { SignupJourney } from "./SignupJourney";
import { savePendingPlan } from "../admin/dashboard/onboardingDraft";
import { commercialPlans, type CommercialCycle, type CommercialPlan } from "../marketing/commercialCatalog";
import { apiFetch } from "../../shared/api/http";
import { BRAZIL_STATES, useBrazilCities } from "../../shared/api/ibgeLocations";
import { publicParishRootPath } from "../../shared/lib/publicParishRoutes";
import { AnimatedCheck } from "../../shared/components/AnimatedCheck";
import { MotionReveal } from "../../shared/components/MotionReveal";
import { SelectField } from "../../shared/components/SelectField";
import { useDocumentTitle } from "../../shared/hooks/useDocumentTitle";
import { getProductVisitorId, trackProductEvent } from "../../shared/lib/productAnalytics";
import { logout, type LoginSession } from "../auth/auth.api";
import { getCommercialCatalog } from "../marketing/catalog.api";
import { suggestSlug } from "./subscription.api";
import { bigButtonClass, Failure, fieldClass, FormField, outlineClass } from "./SubscriptionShell";
import { accountDraftKey, clearSignupDraft, parishDraftKey, readAccountDraft, readParishDraft, saveAccountDraft, saveParishDraft } from "./signupDraft";
import { EmailVerificationNotice } from "./EmailVerificationNotice";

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

function SlugStatusMessage({
  status,
  trimmedSlug,
  unavailable,
  editing,
}: {
  status: SlugStatus;
  trimmedSlug: string;
  unavailable: boolean;
  editing: boolean;
}) {
  return (
    <p
      id="free-slug-status"
      role="status"
      className="mb-0 mt-1.5 flex min-h-5 animate-fade-in items-center gap-1.5 text-xs font-semibold motion-reduce:animate-none"
    >
      {status.state === "checking" && status.slug === trimmedSlug ? (
        <>
          <LoaderCircle size={13} className="animate-spin text-muted" aria-hidden="true" />
          <span className="text-muted">Verificando disponibilidade…</span>
        </>
      ) : status.state === "available" && status.slug === trimmedSlug ? (
        <>
          <AnimatedCheck size={13} className="text-success" />
          <span className="text-success">Endereço disponível</span>
        </>
      ) : unavailable ? (
        <>
          <X size={13} className="text-danger" aria-hidden="true" />
          <span className="text-danger">Este endereço já está em uso. Escolha outro.</span>
        </>
      ) : !editing && !trimmedSlug ? (
        <span className="font-normal text-muted">Gerado automaticamente a partir do nome.</span>
      ) : null}
    </p>
  );
}

const post = <T,>(path: string, data?: unknown) => {
  const visitor = getProductVisitorId();
  const attachVisitor = path === "auth/register" || path === "freemium/parish";
  return apiFetch<T>(`/api/v1/${path}`, {
    method: "POST",
    body: data === undefined ? undefined : JSON.stringify(data),
    ...(attachVisitor && visitor ? { headers: { "X-Product-Visitor": visitor } } : {}),
  });
};
const code = (error: unknown) => (typeof error === "object" && error !== null && "code" in error ? error.code : "");
function errorCategoryFrom(error: unknown): string {
  const errCode = String(code(error) ?? "");
  if (errCode === "EMAIL_EXISTS") return "email_exists";
  if (errCode === "SLUG_TAKEN") return "slug_taken";
  if (errCode === "RATE_LIMITED") return "rate_limited";
  if (errCode === "TERMS_CHANGED") return "terms_changed";
  if (errCode === "SIGNUP_UNAVAILABLE" || errCode === "MAIL_UNAVAILABLE") return "unavailable";
  if (error instanceof TypeError) return "network";
  return errCode ? "server" : "unknown";
}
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

function ParishSitePreview({ name, slug, onDismiss, trigger }: {
  name: string;
  slug: string;
  onDismiss: () => void;
  trigger: React.RefObject<HTMLButtonElement | null>;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current!;
    const opener = trigger.current;
    const overflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
      opener?.focus({ preventScroll: true });
    };
  }, [trigger]);

  return createPortal(
    <dialog
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Prévia do site de ${name}`}
      onCancel={event => { event.preventDefault(); onDismiss(); }}
      onClick={event => { if (event.target === event.currentTarget) onDismiss(); }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden border-0 bg-transparent p-1 backdrop:animate-fade-in backdrop:bg-ink/60 backdrop:backdrop-blur-xs sm:p-1.5"
    >
      <div className="public-home-theme relative h-full w-full animate-motion-modal overflow-hidden rounded-xl border border-line bg-canvas shadow-sm sm:rounded-2xl motion-reduce:animate-none">
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Fechar prévia"
          className="absolute right-1 top-1 z-20 sm:right-3 sm:top-3 grid size-11 place-items-center rounded-full border border-line/80 bg-surface/95 text-ink shadow-md backdrop-blur-xs transition-colors hover:bg-white hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none"
        >
          <X size={20} aria-hidden="true" />
        </button>
        <iframe
          data-parish-preview
          onLoad={event => {
            // O teclado fica no documento da prévia após navegar dentro do iframe.
            const frameDocument = event.currentTarget.contentDocument;
            frameDocument?.defaultView?.addEventListener("keydown", key => {
              if (key.key !== "Escape" || key.defaultPrevented || frameDocument.querySelector(":modal")) return;
              key.preventDefault();
              onDismiss();
            });
          }}
          title={`Site de ${name}`}
          src={publicParishRootPath(slug) + "?previa=painel"}
          className="block size-full border-0"
        />
      </div>
    </dialog>,
    document.querySelector(".landing-theme") ?? document.body,
  );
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
  const [accountName, setAccountName] = useState(() => readAccountDraft()?.name ?? "");
  const [accountEmail, setAccountEmail] = useState(() => readAccountDraft()?.email ?? "");
  const [password, setPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [accountTouched, setAccountTouched] = useState<Record<string, boolean>>({});
  const [accountSubmitted, setAccountSubmitted] = useState(false);
  const [parishSubmitted, setParishSubmitted] = useState(false);
  const [parishTouched, setParishTouched] = useState<Record<string, boolean>>({});
  const [welcomeMailState, setWelcomeMailState] = useState<"idle" | "sending" | "accepted" | "failed" | "rate_limited">("idle");
  const [copiedSlug, setCopiedSlug] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const previewTrigger = useRef<HTMLButtonElement>(null);
  const [name, setName] = useState("");
  const [parishState, setParishState] = useState("");
  const [city, setCity] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [slugEditing, setSlugEditing] = useState(false);
  const [slugStatus, setSlugStatus] = useState<SlugStatus>({ state: "idle" });
  const [stepOverride, setStepOverride] = useState<0 | 1 | null>(null);
  const [newParish, setCreatedParish] = useState<{ name: string; city: string; state: string; slug: string } | null>(null);
  const account = session.data;
  const accountId = account?.user.id;
  const restoredAccount = useRef<string | undefined>(undefined);
  const [draftAccountId, setDraftAccountId] = useState<string>();
  const actionInFlight = useRef(false);
  const parish = account?.adminTenants.length === 1 ? account.adminTenants[0] : undefined;
  const createdParish = parish && newParish?.slug === parish.slug
    ? { name: parish.name, slug: parish.slug, city: newParish?.city ?? "", state: newParish?.state ?? "" }
    : null;
  const trackedViewRef = useRef(false);
  const trackedFormStartRef = useRef(false);
  const [cityManualMode, setCityManualMode] = useState(false);
  const citiesQuery = useBrazilCities(parishState);
  useEffect(() => {
    setCityManualMode(false);
    if (!parishState || !citiesQuery.isLoading) return;
    const timer = window.setTimeout(() => setCityManualMode(true), 4000);
    return () => window.clearTimeout(timer);
  }, [parishState, citiesQuery.isLoading]);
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
  // Payment now happens at the end of onboarding, after e-mail confirmation.
  const naturalStep = createdParish ? 2 : !account ? 0 : 1;
  const activeStep = stepOverride !== null && stepOverride < naturalStep ? stepOverride : naturalStep;
  const steps = ["Conta", "Paróquia"];
  const offers = commercialPlans.map(plan => ({ ...plan, ...catalog.data?.plans[plan.id] }));
  const selection = { plan: requestedPlan ?? "free", cycle: requestedPlan ? requestedCycle : null };
  const heading = useRef<HTMLHeadingElement>(null);

  function markSignupFormStarted() {
    if (trackedFormStartRef.current || account) return;
    trackedFormStartRef.current = true;
    trackProductEvent("signup_started", { trigger: "interaction", ...selection }, { onceKey: "account_form" });
  }

  function changePlan(plan: CommercialPlan["id"], cycle: CommercialCycle) {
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
    if (trackedViewRef.current || account || !session.isSuccess) return;
    trackedViewRef.current = true;
    const plan = requestedPlan ?? "free";
    const cycle = requestedPlan ? requestedCycle : null;
    trackProductEvent("signup_page_viewed", { plan, cycle }, { onceKey: plan });
  }, [account, session.isSuccess, requestedCycle, requestedPlan]);

  useEffect(() => {
    if (activeStep > 0) {
      heading.current?.focus({ preventScroll: true });
      document.documentElement.scrollTop = 0;
    }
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
  if ((parish && !createdParish) || (account?.platformAdmin && !parish)) {
    const isPlatformOnly = Boolean(account?.platformAdmin && !parish);
    const destination = isPlatformOnly ? "/gestao" : `/${parish!.slug}/admin`;
    const destinationLabel = isPlatformOnly ? "Ir para a Gestão" : `Abrir painel de ${parish!.name}`;
    return (
      <SignupJourney preview={false} offers={offers} cycle={requestedCycle} changePlan={() => undefined} name="" city="">
        <h1 className="animate-motion-title font-display text-3xl motion-reduce:animate-none">Você já está conectado</h1>
        <p className="mt-2 animate-motion-field text-sm leading-6 text-muted [animation-delay:60ms] motion-reduce:animate-none">
          Sua sessão atual está ativa com <strong className="text-ink">{account?.user.email}</strong>.
          Para criar um novo site com outra conta, saia primeiro.
        </p>
        <div className="mt-6 grid animate-motion-field gap-3 [animation-delay:120ms] motion-reduce:animate-none">
          <Link className={bigButtonClass} to={destination}>
            {destinationLabel}
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
          <button
            type="button"
            className={outlineClass + " w-full"}
            onClick={async () => {
              await logout();
              client.clear();
              clearSignupDraft(accountDraftKey);
              if (account?.user.id) clearSignupDraft(parishDraftKey(account.user.id));
              window.location.reload();
            }}
          >
            <LogOut size={16} aria-hidden="true" />
            Sair e criar nova conta
          </button>
        </div>
      </SignupJourney>
    );
  }
  if (account?.linkedParishVerificationRequired || (account?.platformAdminEligible && !account.emailVerified)) return <SignupJourney preview={false} offers={offers} cycle={requestedCycle} changePlan={() => undefined} name="" city="">
    <h1 className="animate-motion-title font-display text-3xl motion-reduce:animate-none">Confirme seu e-mail</h1>
    <p className="animate-motion-field text-sm leading-6 text-muted [animation-delay:60ms] motion-reduce:animate-none">{account.platformAdminEligible ? "Confirme o e-mail autorizado para acessar a gestão central." : "Sua conta já está vinculada a uma paróquia. Confirme o e-mail para acessar o painel."}</p>
    <div className="mt-4 animate-motion-field [animation-delay:120ms] motion-reduce:animate-none">
      <EmailVerificationNotice email={account.user.email} allowCorrection={false} initialCodeSent={Boolean(account.emailCodeSent)}/>
    </div>
  </SignupJourney>;

  const headings = [
    "Crie sua conta",
    "Qual é a sua paróquia?",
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
      trackProductEvent("signup_api_failed", { errorCategory: errorCategoryFrom(failure), ...selection });
    } finally {
      actionInFlight.current = false;
      setBusy(false);
    }
  }

  const slugUnavailable =
    (slugStatus.state === "taken" && slugStatus.slug === trimmedSlug) || errorCode === "SLUG_TAKEN";
  const addressSuffix = suggestSlug(city || parishState).slice(0, 24).replace(/-+$/, "") || "matriz";
  const suggestedBase = suggestSlug(name).slice(0, Math.max(3, 63 - addressSuffix.length)).replace(/-+$/, "");
  const suggestedAddress = sanitizeSlugInput([suggestedBase, addressSuffix].filter(Boolean).join("-")).replace(/-+$/, "");

  const parishFieldErrors = {
    name: name.trim().length < 3 ? "Informe o nome da paróquia (mínimo de 3 caracteres)." : "",
    state: !parishState ? "Selecione o estado (UF)." : "",
    city: parishState && city.trim().length < 2 ? "Informe ou selecione a cidade." : "",
    slug: trimmedSlug.length < 3 || !SLUG_PATTERN.test(trimmedSlug) ? "Escolha um endereço com pelo menos 3 caracteres." : "",
  };
  function showParishError(field: keyof typeof parishFieldErrors) {
    return (parishSubmitted || parishTouched[field]) ? parishFieldErrors[field] : "";
  }
  function touchParishField(field: keyof typeof parishFieldErrors) {
    setParishTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  }

  const parishNameReady = name.trim().length >= 3;
  const parishStateReady = Boolean(parishState);
  const parishCityReady = parishStateReady && city.trim().length >= 2;
  const showParishState = parishNameReady || parishStateReady || Boolean(city) || parishSubmitted || Boolean(error);
  const showParishCity = parishStateReady || Boolean(city) || citiesQuery.isError || cityManualMode || parishSubmitted || Boolean(error);
  const showParishAddress = parishNameReady || slugEdited || slugEditing || slugUnavailable;
  const showParishSubmit = showParishState || parishSubmitted || Boolean(error);
  const parishFormReady = parishNameReady && parishCityReady && !slugUnavailable && !parishFieldErrors.slug;
  const parishProgressCount = (parishNameReady ? 1 : 0) + (parishStateReady ? 1 : 0) + (parishCityReady ? 1 : 0);

  async function requestWelcomeCode() {
    if (welcomeMailState === "sending" || welcomeMailState === "accepted") return;
    setWelcomeMailState("sending");
    try {
      const visitor = getProductVisitorId();
      await apiFetch<void>("/api/v1/freemium/send-verification", {
        method: "POST",
        ...(visitor ? { headers: { "X-Product-Visitor": visitor } } : {}),
      });
      setWelcomeMailState("accepted");
    } catch (failure) {
      setWelcomeMailState(code(failure) === "RATE_LIMITED" ? "rate_limited" : "failed");
    }
  }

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
  const accountNameReady = !accountErrors.name;
  const accountEmailReady = !accountErrors.email;
  const accountPasswordReady = !accountErrors.password;
  const accountFormReady = accountNameReady && accountEmailReady && accountPasswordReady && acceptedTerms;
  const accountProgressCount =
    (accountNameReady ? 1 : 0) +
    (accountEmailReady ? 1 : 0) +
    (accountPasswordReady ? 1 : 0) +
    (acceptedTerms ? 1 : 0);
  const accountProgressLabel = accountFormReady
    ? "Tudo pronto!"
    : !accountNameReady
      ? "Comece pelo seu nome"
      : !accountEmailReady
        ? "Informe seu e-mail"
        : !accountPasswordReady
          ? "Crie uma senha"
          : "Aceite os termos";

  function showAccountError(fieldName: keyof typeof accountErrors) {
    return (accountSubmitted || accountTouched[fieldName]) ? accountErrors[fieldName] : "";
  }

  function touchAccountField(fieldName: keyof typeof accountErrors) {
    setAccountTouched((previous) => (previous[fieldName] ? previous : { ...previous, [fieldName]: true }));
  }

  const secondaryWelcomeActions = createdParish ? [
    {
      title: "Criar os links da Bio",
      description: "WhatsApp, Instagram e canais oficiais",
      to: `/${createdParish.slug}/admin/site/canais?action=new&inicio=canal`,
      icon: Link2,
    },
    {
      title: "Adicionar horários de missas",
      description: "Celebrações semanais e confissões",
      to: `/${createdParish.slug}/admin/calendario?action=new&inicio=agenda`,
      icon: CalendarDays,
    },
    {
      title: "Seguir o passo a passo guiado",
      description: "Configure tudo na ordem em poucos minutos",
      to: `/${createdParish.slug}/admin?inicio=onboarding`,
      icon: ListChecks,
    },
  ] : [];

  function copyParishAddress() {
    if (!createdParish || !navigator.clipboard?.writeText) return;
    void navigator.clipboard.writeText(`https://paroquial.app/${createdParish.slug}`).then(() => {
      setCopiedSlug(true);
      window.setTimeout(() => setCopiedSlug(false), 2000);
    }).catch(() => undefined);
  }

  const welcome = createdParish && (
    <div className="mt-1 grid min-w-0 gap-7">
      <header className="grid min-w-0 gap-4">
        <div className="flex animate-motion-field items-center gap-2.5 text-sm font-semibold text-primary motion-reduce:animate-none">
          <span className="relative grid size-7 shrink-0 animate-check-pop place-items-center rounded-full bg-selection text-primary motion-reduce:animate-none">
            <span aria-hidden="true" className="pointer-events-none absolute inset-0 animate-motion-burst rounded-full border-2 border-primary/50 motion-reduce:hidden" />
            <AnimatedCheck size={15} strokeWidth={2.75} delay={80} />
          </span>
          <span>Site criado com sucesso</span>
        </div>

        <h1
          ref={heading}
          tabIndex={-1}
          className="m-0 animate-motion-title break-words font-display text-[1.85rem] font-medium leading-[1.12] tracking-tight text-ink outline-none [animation-delay:70ms] sm:text-[2.1rem] motion-reduce:animate-none"
        >
          {createdParish.name}
        </h1>

        <div className="grid min-w-0 animate-motion-pill gap-2.5 rounded-xl bg-selection/55 p-3.5 [animation-delay:140ms] motion-reduce:animate-none">
          <div className="min-w-0">
            <p className="m-0 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-primary">
              <LockKeyhole size={11} aria-hidden="true" /> Site privado
            </p>
            <p className="m-0 mt-0.5 wrap-anywhere text-[13px] font-bold leading-5 text-ink sm:text-sm">
              paroquial.app/{createdParish.slug}
            </p>
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <button
              type="button"
              ref={previewTrigger}
              aria-haspopup="dialog"
              onClick={() => setPreviewOpen(true)}
              className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg bg-surface px-3 text-xs font-bold text-primary transition-all hover:bg-white active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-focus motion-reduce:transition-none sm:flex-initial"
            >
              <Eye size={14} aria-hidden="true" />
              <span>Ver prévia</span>
            </button>
            <button
              type="button"
              onClick={copyParishAddress}
              aria-label="Copiar endereço do site"
              className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg bg-surface px-3 text-xs font-bold text-primary transition-all hover:bg-white active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-focus motion-reduce:transition-none sm:flex-initial"
            >
              {copiedSlug ? <AnimatedCheck size={14} /> : <Copy size={14} aria-hidden="true" />}
              <span>{copiedSlug ? "Copiado" : "Copiar"}</span>
            </button>
          </div>
        </div>
      </header>

      <section aria-labelledby="welcome-start-heading" className="grid min-w-0 gap-3">
        <h2 id="welcome-start-heading" className="m-0 animate-motion-field font-display text-lg font-medium tracking-tight text-ink [animation-delay:210ms] sm:text-xl motion-reduce:animate-none">
          Quer começar por onde?
        </h2>

        <Link
          to={`/${createdParish.slug}/admin/paroquia/igrejas?action=new&inicio=matriz`}
          className="group relative flex animate-motion-field items-center gap-4 overflow-hidden rounded-xl bg-primary px-4 py-4 text-left text-white transition-all [animation-delay:260ms] hover:bg-primary-hover active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:animate-none motion-reduce:transition-none"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-1/3 animate-motion-sheen bg-gradient-to-r from-transparent via-white/30 to-transparent [animation-delay:650ms] motion-reduce:hidden"
          />
          <span className="relative z-10 grid size-11 shrink-0 place-items-center rounded-xl bg-white/15 text-white">
            <Church size={22} aria-hidden="true" />
          </span>
          <span className="relative z-10 min-w-0 flex-1">
            <strong className="block text-[15px] font-bold leading-5 text-white">Cadastrar a Matriz</strong>
            <span className="mt-0.5 block text-xs leading-4 text-white/85">Endereço e localização no mapa para os fiéis</span>
          </span>
          <ArrowRight
            size={18}
            aria-hidden="true"
            className="relative z-10 shrink-0 text-white/90 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
          />
        </Link>

        <ul className="m-0 list-none divide-y divide-line border-b border-line p-0">
          {secondaryWelcomeActions.map(({ title, description, to, icon: Icon }, idx) => (
            <li
              key={to}
              className="animate-motion-field motion-reduce:animate-none"
              style={{ animationDelay: `${320 + idx * 50}ms` }}
            >
              <Link
                to={to}
                className="group -mx-2 flex min-h-15 items-center gap-3.5 rounded-xl px-2 py-2.5 text-left transition-colors hover:bg-selection/40 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-focus motion-reduce:transition-none"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-selection/80 text-primary">
                  <Icon size={18} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <strong className="block text-sm font-bold leading-5 text-ink">{title}</strong>
                  <span className="block text-xs leading-4 text-muted">{description}</span>
                </span>
                <ChevronRight
                  size={17}
                  aria-hidden="true"
                  className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-primary motion-reduce:transition-none"
                />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <footer className="grid animate-fade-in gap-2 [animation-delay:470ms] motion-reduce:animate-none">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            className="inline-flex min-h-11 items-center rounded-xl px-2 text-sm font-semibold text-primary transition-colors hover:bg-selection/55 focus-visible:outline-2 focus-visible:outline-focus"
            to={`/${createdParish.slug}/admin`}
          >
            Ir para o painel
          </Link>
          {!account?.emailVerified && !account?.emailCodeSent && welcomeMailState !== "accepted" ? (
            <button
              type="button"
              disabled={welcomeMailState === "sending"}
              onClick={() => void requestWelcomeCode()}
              className="inline-flex min-h-11 items-center rounded-xl px-2 text-xs font-semibold text-muted transition-colors hover:bg-selection/55 hover:text-primary focus-visible:outline-2 focus-visible:outline-focus disabled:opacity-60"
            >
              {welcomeMailState === "sending"
                ? "Solicitando código…"
                : welcomeMailState === "failed"
                  ? "Falha no envio — tentar novamente"
                  : welcomeMailState === "rate_limited"
                    ? "Código já solicitado"
                    : "Enviar código de e-mail agora"}
            </button>
          ) : !account?.emailVerified && (welcomeMailState === "accepted" || account?.emailCodeSent) ? (
            <span role="status" className="text-xs font-medium text-primary">
              Código solicitado — confira seu e-mail
            </span>
          ) : null}
        </div>

      </footer>

      {previewOpen && (
        <ParishSitePreview
          name={createdParish.name}
          slug={createdParish.slug}
          onDismiss={() => setPreviewOpen(false)}
          trigger={previewTrigger}
        />
      )}
    </div>
  );

  const topBar = activeStep < steps.length && (
    <ol aria-label="Etapas do cadastro" className="m-0 mb-5 flex list-none items-center gap-3 p-0 text-sm font-bold sm:mb-6">
      {steps.map((label, index) => {
        const isDone = index < activeStep;
        const isCurrent = index === activeStep;
        return (
          <li
            key={label}
            aria-current={isCurrent ? "step" : undefined}
            className={`flex items-center gap-2 ${index === 1 ? "min-w-0 grow" : "shrink-0"} ${isDone || isCurrent ? "text-primary" : "text-muted"}`}
          >
            {index === 1 ? (
              <span aria-hidden="true" className="relative mr-1 h-0.5 min-w-6 grow overflow-hidden rounded-full bg-line">
                {activeStep >= 1 ? (
                  <span className="absolute inset-0 origin-left rounded-full bg-primary animate-motion-connector motion-reduce:animate-none" />
                ) : null}
              </span>
            ) : null}
            <span
              aria-hidden="true"
              className={`grid size-7 shrink-0 place-items-center rounded-full text-xs transition-colors duration-300 motion-reduce:transition-none ${
                isDone
                  ? "bg-primary text-white animate-check-pop motion-reduce:animate-none"
                  : isCurrent
                    ? "bg-primary text-white animate-motion-halo motion-reduce:animate-none"
                    : "border border-control-border"
              }`}
            >
              {isDone ? <AnimatedCheck size={16} strokeWidth={2.5} /> : index + 1}
            </span>
            <span className="truncate">{label}</span>
            <span className="sr-only"> {isDone ? " (concluída)" : `Etapa ${index + 1} de ${steps.length}`}</span>
          </li>
        );
      })}
    </ol>
  );

  return (
    <SignupJourney
      topBar={topBar}
      login={account ? undefined : login}
      changePlan={changePlan}
      offers={offers}
      plan={activeStep < 2 && catalog.data ? offers.find(plan => plan.id === (requestedPlan ?? "free")) : undefined}
      cycle={requestedCycle}
      name={createdParish?.name || name.trim()}
      city={[city, parishState].filter(Boolean).join(" · ")}
      preview={activeStep === 1}
      inlinePlan={activeStep < 2 && !createdParish && session.isSuccess && Boolean(catalog.data) && (activeStep === 1 || (!account && Boolean(terms)))}
    >
      {(planSummary) => <>
      <div key={activeStep} className="animate-signup-step motion-reduce:animate-none">
      {(activeStep !== 2 || session.isPending || session.isError || catalog.isPending || !catalog.data) && (
        <h1
          ref={heading}
          tabIndex={-1}
          className="m-0 animate-motion-title break-words font-display text-[2rem] leading-tight text-ink outline-none sm:text-[2.375rem] motion-reduce:animate-none"
        >
          {headings[activeStep]}
        </h1>
      )}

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
      ) : stepOverride === 0 && account ? (
        <div className="mt-4 grid animate-motion-field gap-4 motion-reduce:animate-none">
          <dl className="m-0 divide-y divide-line rounded-xl border border-line bg-surface px-4">
            <div className="py-3">
              <dt className="text-xs text-muted">Responsável</dt>
              <dd className="m-0 mt-0.5 font-semibold text-ink">{account.user.name}</dd>
            </div>
            <div className="py-3">
              <dt className="text-xs text-muted">E-mail</dt>
              <dd className="m-0 mt-0.5 break-all font-semibold text-ink">{account.user.email}</dd>
            </div>
          </dl>
          <p className="m-0 text-xs text-muted">Sua conta já foi criada e está conectada.</p>
          <button
            type="button"
            className={bigButtonClass}
            onClick={() => setStepOverride(createdParish ? 1 : null)}
          >
            Continuar para Paróquia <ArrowRight size={18} aria-hidden="true" />
          </button>
        </div>
      ) : stepOverride === 1 && createdParish ? (
        <div className="mt-4 grid animate-motion-field gap-4 motion-reduce:animate-none">
          <dl className="m-0 divide-y divide-line rounded-xl border border-line bg-surface px-4">
            <div className="py-3">
              <dt className="text-xs text-muted">Paróquia</dt>
              <dd className="m-0 mt-0.5 font-semibold text-ink">{createdParish.name}</dd>
            </div>
            <div className="py-3">
              <dt className="text-xs text-muted">Endereço público</dt>
              <dd className="m-0 mt-0.5 break-all font-semibold text-primary">paroquial.app/{createdParish.slug}</dd>
            </div>
          </dl>
          <button type="button" className={bigButtonClass} onClick={() => setStepOverride(null)}>
            Continuar <ArrowRight size={18} aria-hidden="true" />
          </button>
        </div>
      ) : createdParish ? welcome : !account && terms ? (
        <>
          <p className="mb-4 mt-1.5 animate-motion-field text-sm leading-5 text-muted [animation-delay:60ms] motion-reduce:animate-none">
            {requestedPlan
              ? "Você só paga ao ativar o plano após confirmar seu e-mail."
              : "Use seu e-mail para acessar o painel da paróquia."}
          </p>
          <div className="animate-motion-field [animation-delay:110ms] motion-reduce:animate-none">
            {planSummary}
          </div>
          <div aria-live="polite" className="mb-4 -mt-1 flex animate-motion-field items-center justify-between gap-3 px-0.5 [animation-delay:135ms] motion-reduce:animate-none">
            <div className="flex flex-1 items-center gap-1.5" aria-hidden="true">
              {[1, 2, 3, 4].map((segment) => (
                <span key={segment} className="relative h-1 flex-1 overflow-hidden rounded-full bg-line">
                  <span
                    className={`block h-full origin-left rounded-full bg-primary transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                      accountProgressCount >= segment ? "scale-x-100" : "scale-x-0"
                    }`}
                  />
                </span>
              ))}
            </div>
            <span
              key={accountFormReady ? "ready" : accountProgressCount}
              className={`shrink-0 animate-fade-in text-[11px] font-semibold motion-reduce:animate-none ${
                accountFormReady ? "text-primary" : "text-muted"
              }`}
            >
              {accountProgressLabel}
            </span>
          </div>
          <form
            key="account"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              markSignupFormStarted();
              trackProductEvent("signup_submit_attempted", { step: "account", ...selection });
              setAccountSubmitted(true);
              const invalidField = (["name", "email", "password", "terms"] as const).find(field => accountErrors[field]);
              if (invalidField) {
                trackProductEvent("signup_validation_failed", { errorCategory: `validation_${invalidField}`, ...selection });
                document.getElementById(`free-${invalidField}`)?.focus();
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
              });
            }}
          >
            <fieldset className="m-0 min-w-0 border-0 p-0" disabled={busy}>
              <div className="animate-motion-field [animation-delay:150ms] motion-reduce:animate-none">
                <FormField
                  id="free-name"
                  label="Seu nome"
                  error={showAccountError("name") || undefined}
                >
                  <div className="relative">
                    <input
                      id="free-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      placeholder="Ex.: Maria Silva"
                      required
                      minLength={2}
                      maxLength={120}
                      value={accountName}
                      aria-invalid={Boolean(showAccountError("name")) || undefined}
                      aria-describedby={showAccountError("name") ? "free-name-error" : undefined}
                      onChange={(event) => { markSignupFormStarted(); setAccountName(event.target.value); }}
                      onBlur={() => touchAccountField("name")}
                      className={`${fieldClass} pr-10 transition-shadow duration-200 focus:shadow-[0_0_0_4px_rgb(23_101_77/0.12)] motion-reduce:transition-none`}
                    />
                    {accountNameReady ? (
                      <span aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 animate-check-pop text-success motion-reduce:animate-none">
                        <AnimatedCheck size={16} />
                      </span>
                    ) : null}
                  </div>
                </FormField>
              </div>

              <div className="animate-motion-field [animation-delay:200ms] motion-reduce:animate-none">
                <FormField
                  id="free-email"
                  label="E-mail"
                  error={showAccountError("email") || undefined}
                >
                  <div className="relative">
                    <input
                      id="free-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      placeholder="nome@exemplo.com"
                      required
                      maxLength={254}
                      value={accountEmail}
                      aria-invalid={Boolean(showAccountError("email")) || undefined}
                      aria-describedby={showAccountError("email") ? "free-email-error" : undefined}
                      onChange={(event) => {
                        markSignupFormStarted();
                        setAccountEmail(event.target.value);
                        if (errorCode === "EMAIL_EXISTS") {
                          setError("");
                          setErrorCode(undefined);
                        }
                      }}
                      onBlur={() => touchAccountField("email")}
                      className={`${fieldClass} pr-10 transition-shadow duration-200 focus:shadow-[0_0_0_4px_rgb(23_101_77/0.12)] motion-reduce:transition-none`}
                    />
                    {accountEmailReady && errorCode !== "EMAIL_EXISTS" ? (
                      <span aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 animate-check-pop text-success motion-reduce:animate-none">
                        <AnimatedCheck size={16} />
                      </span>
                    ) : null}
                  </div>
                </FormField>
              </div>

              <div className="animate-motion-field [animation-delay:250ms] motion-reduce:animate-none">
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
                      placeholder="Pelo menos 8 caracteres"
                      autoComplete="new-password"
                      required
                      minLength={8}
                      maxLength={128}
                      value={password}
                      aria-invalid={Boolean(showAccountError("password")) || undefined}
                      aria-describedby={
                        showAccountError("password") ? "free-password-rules free-password-error" : "free-password-rules"
                      }
                      onChange={(event) => { markSignupFormStarted(); setPassword(event.target.value); }}
                      onBlur={() => touchAccountField("password")}
                      className={`${fieldClass} pr-12 transition-shadow duration-200 focus:shadow-[0_0_0_4px_rgb(23_101_77/0.12)] motion-reduce:transition-none`}
                    />
                    <button
                      type="button"
                      aria-controls="free-password"
                      aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                      aria-pressed={showPassword}
                      onClick={() => setShowPassword((value) => !value)}
                      className="absolute right-1 top-1/2 inline-flex size-11 -translate-y-1/2 touch-manipulation items-center justify-center rounded-lg text-muted transition-colors hover:bg-selection hover:text-primary focus-visible:outline-2 focus-visible:outline-focus motion-reduce:transition-none"
                    >
                      {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                    </button>
                  </div>

                  <div id="free-password-rules">
                    <span className="sr-only">Pelo menos 8 caracteres.</span>
                    <MotionReveal open={password.length > 0}>
                      <div className="flex items-center gap-2 pt-2">
                        <div className="flex flex-1 gap-1" aria-hidden="true">
                          {[1, 2, 3].map((step) => (
                            <span
                              key={step}
                              className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-line"
                            >
                              <span
                                className={`block h-full origin-left rounded-full transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                                  step <= passwordStrength.level ? `scale-x-100 ${passwordStrength.colorClass}` : "scale-x-0 bg-line"
                                }`}
                              />
                            </span>
                          ))}
                        </div>
                        <span
                          key={passwordStrength.label}
                          className={
                            "animate-fade-in text-xs font-semibold motion-reduce:animate-none " +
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
                    </MotionReveal>
                  </div>
                </FormField>
              </div>

              <div className="mb-4 animate-motion-field [animation-delay:300ms] motion-reduce:animate-none">
                <label className="flex min-h-11 cursor-pointer items-start gap-3 py-1.5 text-sm leading-6 text-ink">
                  <input
                    id="free-terms"
                    type="checkbox"
                    checked={acceptedTerms}
                    aria-invalid={Boolean(showAccountError("terms")) || undefined}
                    aria-describedby={showAccountError("terms") ? "free-terms-error" : undefined}
                    onChange={(event) => {
                      markSignupFormStarted();
                      setAcceptedTerms(event.target.checked);
                      touchAccountField("terms");
                    }}
                    className="mt-0.5 size-5 shrink-0 accent-primary"
                  />
                  <span>
                    Aceito os{" "}
                    <a href={terms.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline">
                      Termos de uso
                      <span className="sr-only"> (abre em nova aba)</span>
                    </a>{" "}
                    e a{" "}
                    <a
                      href={terms.privacyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-primary underline"
                    >
                      Política de privacidade
                      <span className="sr-only"> (abre em nova aba)</span>
                    </a>
                    .
                  </span>
                </label>
                {showAccountError("terms") ? (
                  <p id="free-terms-error" className="mb-0 mt-1.5 flex animate-motion-field items-start gap-1.5 text-sm font-medium leading-5 text-danger motion-reduce:animate-none">
                    <CircleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
                    <span>{showAccountError("terms")}</span>
                  </p>
                ) : null}
              </div>

              {error && errorCode !== "INVALID_CODE" ? <Failure message={error} /> : null}
              {errorCode === "EMAIL_EXISTS" ? (
                <Link className={`${outlineClass} mb-3 w-full animate-motion-pill motion-reduce:animate-none`} to={login} state={{ email: trimmedAccountEmail }}>
                  Entrar e continuar cadastro
                </Link>
              ) : null}

              <div className="animate-motion-field [animation-delay:350ms] motion-reduce:animate-none">
                <button
                  className={`${bigButtonClass} group relative overflow-hidden transition-all duration-300 active:scale-[0.985] motion-reduce:transition-none ${
                    accountFormReady ? "shadow-[0_14px_30px_-12px_rgb(23_101_77/0.55)]" : "shadow-xs hover:shadow-sm"
                  }`}
                  type="submit"
                >
                  {accountFormReady && !busy ? (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-0 w-1/3 animate-motion-sheen bg-gradient-to-r from-transparent via-white/35 to-transparent motion-reduce:hidden"
                    />
                  ) : null}
                  <span className="relative z-10">{busy ? "Criando conta…" : "Criar conta e continuar"}</span>
                  {!busy ? <ArrowRight size={17} aria-hidden="true" className="relative z-10 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none" /> : null}
                </button>
                <Link to="/#planos" className="mt-2 inline-flex min-h-11 w-full items-center justify-center text-sm font-semibold text-muted hover:text-primary hover:underline">
                  Voltar aos planos
                </Link>
              </div>
            </fieldset>
          </form>
        </>
      ) : (
        <>
          <p className="mb-4 mt-1.5 text-sm leading-5 text-muted animate-motion-field [animation-delay:70ms] motion-reduce:animate-none">
            Informe o nome e a localização para gerar o endereço do site.
          </p>
          <div className="animate-motion-field [animation-delay:120ms] motion-reduce:animate-none">
            {planSummary}
          </div>
          <form
            key="parish"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              setParishSubmitted(true);
              if (parishFieldErrors.name) {
                trackProductEvent("signup_validation_failed", { errorCategory: "validation_parish", ...selection });
                document.getElementById("free-parish")?.focus();
                return;
              }
              if (parishFieldErrors.state) {
                trackProductEvent("signup_validation_failed", { errorCategory: "validation_state", ...selection });
                document.getElementById("free-state")?.focus();
                return;
              }
              if (parishFieldErrors.city) {
                trackProductEvent("signup_validation_failed", { errorCategory: "validation_city", ...selection });
                document.getElementById("free-city")?.focus();
                return;
              }
              const normalizedSlug = trimmedSlug;
              if (parishFieldErrors.slug) {
                trackProductEvent("signup_validation_failed", { errorCategory: "validation_slug", ...selection });
                setSlugEditing(true);
                requestAnimationFrame(() => document.getElementById("free-slug")?.focus());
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
                if (requestedPlan) savePendingPlan(saved.slug, { plan: requestedPlan, cycle: requestedCycle });
                saveAccount(next);
                if (accountId) clearSignupDraft(parishDraftKey(accountId));
              });
            }}
          >
            <fieldset className="m-0 min-w-0 border-0 p-0" disabled={busy}>
              <div className="animate-motion-field [animation-delay:180ms] motion-reduce:animate-none">
                <FormField id="free-parish" label="Nome da paróquia" error={showParishError("name") || undefined}>
                  <div className="relative">
                    <input
                      id="free-parish"
                      name="name"
                      autoComplete="organization"
                      placeholder="Ex.: Paróquia Santo Antônio…"
                      className={`${fieldClass} pr-10 transition-shadow duration-200 focus:shadow-[0_0_0_4px_rgb(23_101_77/0.12)] motion-reduce:transition-none`}
                      required
                      minLength={3}
                      maxLength={120}
                      value={name}
                      aria-invalid={Boolean(showParishError("name")) || undefined}
                      aria-describedby={showParishError("name") ? "free-parish-error" : "free-parish-progress"}
                      onBlur={() => touchParishField("name")}
                      onChange={(event) => {
                        if (error) setError("");
                        setName(event.target.value);
                        if (!slugEdited) changeSlug(suggestSlug(event.target.value).slice(0, 64).replace(/-$/, ""));
                      }}
                    />
                    {parishNameReady ? (
                      <span aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 animate-check-pop text-success motion-reduce:animate-none">
                        <AnimatedCheck size={16} />
                      </span>
                    ) : null}
                  </div>
                </FormField>

                <div id="free-parish-progress" aria-live="polite" className="mb-3 -mt-2 flex items-center justify-between gap-3 px-0.5">
                  <div className="flex flex-1 items-center gap-1.5" aria-hidden="true">
                    {[1, 2, 3].map((step) => (
                      <span
                        key={step}
                        className="relative h-1 flex-1 overflow-hidden rounded-full bg-line"
                      >
                        <span
                          className={`block h-full origin-left rounded-full bg-primary transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                            parishProgressCount >= step ? "scale-x-100" : "scale-x-0"
                          }`}
                        />
                      </span>
                    ))}
                  </div>
                  <span
                    key={parishFormReady ? "ready" : parishProgressCount}
                    className={`shrink-0 animate-fade-in text-[11px] font-semibold motion-reduce:animate-none ${
                      parishFormReady ? "text-primary" : "text-muted"
                    }`}
                  >
                    {parishFormReady
                      ? "Tudo pronto!"
                      : parishProgressCount === 0
                        ? "Comece pelo nome"
                        : parishProgressCount === 1
                          ? "Agora o estado"
                          : "Escolha a cidade"}
                  </span>
                </div>
              </div>

              <MotionReveal open={showParishState} allowOverflow>
                <div className={`grid min-w-0 gap-x-3 pt-1 min-[480px]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] ${showParishState ? "animate-motion-field motion-reduce:animate-none" : ""}`}>
                  <FormField id="free-state" label="Estado (UF)" error={showParishError("state") || undefined}>
                    <SelectField
                      id="free-state"
                      name="state"
                      value={parishState}
                      onChange={(nextUf) => {
                        setParishState(nextUf);
                        setCity("");
                        touchParishField("state");
                        if (error) setError("");
                      }}
                      invalid={Boolean(showParishError("state"))}
                      ariaDescribedBy={showParishError("state") ? "free-state-error" : undefined}
                      options={stateOptions}
                      placeholder="Selecione…"
                      searchPlaceholder="Buscar estado…"
                      searchable
                      required={showParishState}
                      disabled={busy || !showParishState}
                    />
                  </FormField>

                  <MotionReveal open={showParishCity} allowOverflow>
                    <FormField
                      id="free-city"
                      label="Cidade"
                      error={showParishError("city") || undefined}
                      hint={
                        citiesQuery.isError || cityManualMode
                          ? "Digite o nome da cidade ou volte para a lista."
                          : undefined
                      }
                    >
                      {citiesQuery.isError || cityManualMode ? (
                        <div className="grid gap-1.5">
                          <input
                            id="free-city"
                            name="city"
                            type="text"
                            autoComplete="address-level2"
                            placeholder="Ex.: Itaitinga…"
                            className={`${fieldClass} transition-shadow duration-200 focus:shadow-[0_0_0_4px_rgb(23_101_77/0.12)] motion-reduce:transition-none`}
                            required={showParishCity}
                            minLength={2}
                            maxLength={100}
                            value={city}
                            aria-invalid={Boolean(showParishError("city")) || undefined}
                            aria-describedby={showParishError("city") ? "free-city-error" : undefined}
                            onBlur={() => touchParishField("city")}
                            onChange={(event) => {
                              setCity(event.target.value);
                              if (error) setError("");
                            }}
                          />
                          {citiesQuery.isError || (cityManualMode && (citiesQuery.data?.length ?? 0) > 0) ? (
                            <button
                              type="button"
                              onClick={() => {
                                setCityManualMode(false);
                                if (citiesQuery.isError) void citiesQuery.refetch();
                              }}
                              className="min-h-9 w-fit text-xs font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-focus"
                            >
                              {citiesQuery.isError ? "Tentar carregar lista novamente" : "Escolher da lista de cidades"}
                            </button>
                          ) : null}
                        </div>
                      ) : (
                        <SelectField
                          id="free-city"
                          name="city"
                          value={city}
                          onChange={(nextCity) => {
                            setCity(nextCity);
                            touchParishField("city");
                            if (error) setError("");
                          }}
                          invalid={Boolean(showParishError("city"))}
                          ariaDescribedBy={showParishError("city") ? "free-city-error" : undefined}
                          options={cityOptions}
                          placeholder={parishState ? "Selecione a cidade…" : "Escolha o estado primeiro"}
                          searchPlaceholder="Buscar cidade…"
                          emptyMessage="Nenhuma cidade encontrada."
                          searchable
                          loading={citiesQuery.isLoading}
                          disabled={busy || !parishState || citiesQuery.isLoading}
                          required={showParishCity}
                        />
                      )}
                    </FormField>
                  </MotionReveal>
                </div>
              </MotionReveal>

              <MotionReveal open={showParishAddress}>
                {showParishAddress ? (
                  <div className="pt-1 animate-motion-pill motion-reduce:animate-none">
                    <FormField
                      id="free-slug"
                      error={slugEditing ? showParishError("slug") || undefined : undefined}
                      label="Endereço público"
                      hint={slugEditing ? "Use apenas letras minúsculas, números e hífens." : undefined}
                    >
                      {!slugEditing && !slugUnavailable ? (
                        <div className="rounded-xl border border-primary/15 bg-selection/45 px-3.5 py-1 transition-colors duration-300">
                          <div className="flex items-center justify-between gap-2">
                            <p className="m-0 min-w-0 flex-1 wrap-anywhere text-sm leading-5 text-ink">
                              <span className="text-muted">paroquial.app/</span><wbr />
                              <strong className="font-semibold text-ink">{trimmedSlug || "sua-paroquia"}</strong>
                            </p>
                            <button
                              type="button"
                              onClick={() => setSlugEditing(true)}
                              className="inline-flex min-h-11 shrink-0 touch-manipulation items-center rounded-xl px-3 text-xs font-bold text-primary transition-colors hover:bg-selection focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none"
                            >
                              Editar
                            </button>
                          </div>
                          <SlugStatusMessage status={slugStatus} trimmedSlug={trimmedSlug} unavailable={false} editing={false} />
                        </div>
                      ) : (
                        <>
                          <div className="overflow-hidden rounded-xl border border-control-border bg-canvas/60 focus-within:border-primary focus-within:bg-surface focus-within:ring-2 focus-within:ring-primary/20">
                            <div className="flex min-h-11 items-center justify-between border-b border-line bg-canvas pl-3.5 pr-1 text-xs font-medium text-muted">
                              <span>paroquial.app/</span>
                              {!slugUnavailable ? (
                                <button
                                  type="button"
                                  onClick={() => setSlugEditing(false)}
                                  className="inline-flex min-h-11 items-center rounded-lg px-3 font-bold text-primary transition-colors hover:bg-selection focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none"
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
                              required={showParishAddress}
                              minLength={3}
                              maxLength={64}
                              aria-invalid={slugUnavailable || Boolean(showParishError("slug"))}
                              aria-describedby={showParishError("slug") ? "free-slug-error free-slug-status" : "free-slug-hint free-slug-status"}
                              className="min-h-12 w-full border-0 bg-transparent px-3.5 text-base text-ink focus:outline-none"
                            />
                          </div>
                          <SlugStatusMessage status={slugStatus} trimmedSlug={trimmedSlug} unavailable={slugUnavailable} editing />
                        </>
                      )}
                      {slugUnavailable && suggestedAddress.length >= 3 && suggestedAddress !== trimmedSlug && (
                        <button type="button" className="mt-2 min-h-11 w-full animate-motion-field rounded-xl border border-line px-3 text-left text-sm font-semibold text-primary break-all motion-reduce:animate-none" onClick={() => { setSlugEdited(true); changeSlug(suggestedAddress); }}>
                          Tentar {suggestedAddress}
                        </button>
                      )}
                    </FormField>
                  </div>
                ) : null}
              </MotionReveal>

              <MotionReveal open={showParishSubmit}>
                <div className={`pt-1 ${showParishSubmit ? "animate-motion-field motion-reduce:animate-none" : ""}`}>
                  <p className="mb-4 mt-1 flex items-start gap-2 text-sm leading-5 text-muted">
                    <LockKeyhole size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-primary" />
                    <span>Seu site fica privado até você decidir publicá-lo.</span>
                  </p>
                  {error && errorCode !== "INVALID_CODE" ? <Failure message={error} /> : null}
                  <button
                    type="submit"
                    className={`${bigButtonClass} group relative mt-2 overflow-hidden transition-all duration-300 active:scale-[0.985] motion-reduce:transition-none ${
                      parishFormReady ? "shadow-[0_14px_30px_-12px_rgb(23_101_77/0.55)]" : ""
                    }`}
                    disabled={busy || slugUnavailable}
                  >
                    {parishFormReady && !busy ? (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 left-0 w-1/3 animate-motion-sheen bg-gradient-to-r from-transparent via-white/35 to-transparent motion-reduce:hidden"
                      />
                    ) : null}
                    <span className="relative z-10">{busy ? "Criando espaço…" : requestedPlan ? "Criar paróquia e começar" : "Criar meu site gratuito"}</span>
                    {!busy ? (
                      <ArrowRight
                        size={18}
                        aria-hidden="true"
                        className="relative z-10 transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none"
                      />
                    ) : null}
                  </button>
                </div>
              </MotionReveal>
            </fieldset>
          </form>
        </>
      )}

      {error && errorCode !== "INVALID_CODE" && activeStep !== 0 && (activeStep !== 1 || createdParish) ? <Failure message={error} /> : null}
      </div>
      </>}
    </SignupJourney>
  );
}
