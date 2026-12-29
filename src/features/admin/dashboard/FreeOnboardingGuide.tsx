import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, ChevronDown, CircleAlert, ExternalLink, Globe, Mail, MapPin, MessageCircle, Minus, Phone, Plus, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { createChurch, getTenantChurches, hasValidChurchCoordinates, type PublicChurch } from "../../../shared/api/churches";
import { createInitialMasses } from "../../../shared/api/events";
import { createInitialContact } from "../../../shared/api/links";
import { imageUrlError } from "../../../shared/api/linksPage";
import { getTenant, updateTenant } from "../../../shared/api/tenants";
import { SchedulePickers } from "./SchedulePickers";
import { formatBrazilianPhone } from "../../../shared/lib/phone";
import { publicParishRootPath } from "../../../shared/lib/publicParishRoutes";
import { buttonClasses } from "../../../shared/styles/controls";
import { AnimatedCheck } from "../../../shared/components/AnimatedCheck";
import { IconButton } from "../../../shared/components/IconButton";
import { PublicDialog } from "../../../shared/components/PublicDialog";
import { defaultTheme, parseTheme, sameTheme, themeTokens } from "../../../shared/theme/palette";
import { saveParishTheme, themeQueryKey, useParishTheme } from "../../../shared/theme/parishTheme";
import { HomeHeader } from "../../home/HomeHeader";
import { EmailVerificationNotice } from "../../subscription/EmailVerificationNotice";
import { commercialPlans } from "../../marketing/commercialCatalog";
import { ChurchLocationPicker } from "../ChurchLocationPicker";
import { brazilOverview } from "../churchMapViewport";
import { channelDestination, channelTypes } from "../channelTypes";
import { fieldClassName, labelClassName } from "../AdminFormStyles";
import { AdminChoiceGroup } from "../AdminChoiceGroup";
import { ThemeEditor } from "../AdminThemePage";
import type { SetupProps } from "./ActivationGuide";
import { milestone, recordCreation, setupTasks } from "./activation";
import { clearPendingPlan, massSchedule, onboardingSteps, readOnboardingDraft, readPendingPlan, saveOnboardingDraft, type OnboardingDraft, type OnboardingStep } from "./onboardingDraft";
import { ParishPreview } from "./ParishPreview";
import { FreeReadyDialog, PlanActivationDialog } from "./PlanActivationDialog";
import { OnboardingFrame, OnboardingProgress } from "./OnboardingFrame";
import type { CommercialStatus } from "./useCommercialStatus";

const stepLabels = ["Missas", "Contato", "Matriz", "Estilo", "Publicar"];
const savedMessages: Partial<Record<OnboardingStep, string>> = {
  event: "Horários salvos",
  contact: "Contato salvo",
  church: "Matriz cadastrada",
  appearance: "Aparência salva",
};
const weekdays = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
const titles: Record<OnboardingStep, string> = {
  church: "Cadastre a Igreja Matriz",
  event: "Horários das missas",
  contact: "Contato da secretaria",
  appearance: "Aparência do site",
  review: "Seu site está quase no ar!",
};
const descriptions: Record<OnboardingStep, string> = {
  church: "Informe o endereço e a localização para que os fiéis possam chegar à igreja.",
  event: "Cadastre os horários semanais da Matriz. Eles se repetirão por até um ano.",
  contact: "Adicione um canal oficial que possa ser divulgado no site.",
  appearance: "Escolha as cores do site e, se quiser, uma foto de capa.",
  review: "Revise as informações e publique seu endereço quando estiver pronto.",
};

const footerClass = "grid gap-2 border-t border-line pt-4 sm:pt-5";
const primaryAction = `${buttonClasses.primary.lg} group w-full disabled:cursor-not-allowed disabled:opacity-50`;
const arrowForward = "transition-transform group-hover:translate-x-1 group-focus-visible:translate-x-1 group-disabled:translate-x-0 motion-reduce:transition-none";
const arrowBack = "transition-transform group-hover:-translate-x-1 group-focus-visible:-translate-x-1 group-disabled:translate-x-0 motion-reduce:transition-none";

type Props = SetupProps & { data: CommercialStatus; publish: () => void; pending: boolean; failed: boolean };

function errorMessage(error: unknown) {
  return error && typeof error === "object" && "message" in error ? String(error.message) : "Não foi possível salvar. Confira os dados e tente novamente.";
}

function ReviewRow({ label, complete, status, action, onAction, disabled = false, delay = 0 }: { label: string; complete: boolean; status?: string; action?: string; onAction?: () => void; disabled?: boolean; delay?: number }) {
  return (
    <li className="flex min-w-0 animate-motion-field items-center gap-3 py-1 motion-reduce:animate-none" style={delay ? { animationDelay: `${delay}ms` } : undefined}>
      <span className={`grid size-6 shrink-0 place-items-center ${complete ? "text-primary" : "text-muted"}`} aria-hidden="true">
        {complete ? <AnimatedCheck size={16} delay={delay} /> : <Minus size={16} />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold leading-5 text-ink">{label}</span>
        <span className={complete && !status ? "sr-only" : "block text-xs leading-5 text-muted [overflow-wrap:anywhere] line-clamp-2"}>{status ?? (complete ? "Concluído" : "Pendente")}</span>
      </span>
      {action && <button type="button" disabled={disabled} className={`${buttonClasses.ghost.sm} min-h-11 shrink-0 px-2`} onClick={onAction}>{action}</button>}
    </li>
  );
}

export function FreeOnboardingGuide({ slug, name = "Sua paróquia", data, email, onMinimize, publish, pending, failed, ...fallback }: Props) {
  const client = useQueryClient();
  const tasks = setupTasks(slug, data, fallback);
  const taskByStep = { church: tasks[0], event: tasks[1], contact: tasks[2] };
  const initial: OnboardingStep = !taskByStep.event.done ? "event" : !taskByStep.contact.done ? "contact" : !taskByStep.church.done ? "church" : "appearance";
  const [draft, setDraft] = useState(() => readOnboardingDraft(slug, initial));
  const nextMassId = useRef(draft.masses.length);
  const [massIds, setMassIds] = useState<number[]>(() => draft.masses.map((_, idx) => idx));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [editing, setEditing] = useState(false);
  const [pendingPlan, setPendingPlan] = useState(() => readPendingPlan(slug));
  const [planDialogOpen, setPlanDialogOpen] = useState(false);
  const [freeDialogOpen, setFreeDialogOpen] = useState(false);
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);
  const emailDialogShown = useRef(false);
  const planDialogShown = useRef(false);
  const wasVerified = useRef(false);
  const inFlight = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);
  const parish = useQuery({ queryKey: ["tenant", slug], queryFn: () => getTenant(slug), retry: false });
  const portalTheme = useParishTheme(slug);
  const churches = useQuery({ queryKey: ["churches", slug], queryFn: () => getTenantChurches(slug), retry: false });
  const matriz = churches.data?.find(church => church.tipo === "matriz");
  const step = draft.step;
  const index = onboardingSteps.indexOf(step);
  const verified = data.emailVerified === true;
  const busyOrPending = busy || pending;

  useEffect(() => { milestone(slug, "dashboard_first_access", data.plan); }, [slug, data.plan]);
  useEffect(() => { saveOnboardingDraft(slug, draft); }, [slug, draft]);
  useEffect(() => {
    if (step !== "review") return;
    if (!verified) {
      if (!emailDialogShown.current) {
        emailDialogShown.current = true;
        setEmailDialogOpen(true);
      }
      wasVerified.current = false;
      return;
    }
    if (emailDialogOpen) {
      setEmailDialogOpen(false);
      if (!wasVerified.current) {
        toast.success("E-mail confirmado", { icon: <AnimatedCheck size={18} className="text-primary" /> });
      }
    }
    wasVerified.current = true;
    if (pendingPlan && data.plan === "free" && !planDialogShown.current) {
      planDialogShown.current = true;
      setPlanDialogOpen(true);
    }
  }, [step, verified, emailDialogOpen, pendingPlan, data.plan]);
  useEffect(() => {
    if (!firstRender.current) {
      window.scrollTo({ top: 0 });
      heading.current?.focus({ preventScroll: true });
    }
    firstRender.current = false;
  }, [step]);

  function move(next: OnboardingStep) {
    if (inFlight.current || pending) return;
    setError("");
    setEditing(false);
    setDraft(current => ({ ...current, step: next }));
  }

  function update<K extends keyof OnboardingDraft>(key: K, value: OnboardingDraft[K]) {
    setDraft(current => ({ ...current, [key]: value }));
    setError("");
  }

  function next() { move(onboardingSteps[index + 1]); }

  function markTask(feature: "church" | "event" | "channel") {
    recordCreation(slug, data, feature);
  }

  async function save(event: FormEvent<HTMLFormElement>, operation: () => Promise<void>) {
    event.preventDefault();
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    try {
      await operation();
      const saved = savedMessages[step];
      if (saved) toast.success(saved, { icon: <AnimatedCheck size={18} className="text-primary" /> });
      setRevision(value => value + 1);
      setDraft(current => ({ ...current, step: onboardingSteps[index + 1] }));
      setEditing(false);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  async function saveChurch() {
    if (!draft.church.nome.trim() || !draft.church.endereco.trim() || !hasValidChurchCoordinates(draft.church)) {
      throw new Error("Informe o nome, o endereço e confirme o local no mapa.");
    }
    const existing = (await getTenantChurches(slug)).find(item => item.tipo === "matriz");
    const saved = existing ?? await createChurch(slug, { ...draft.church, nome: draft.church.nome.trim(), endereco: draft.church.endereco.trim() });
    client.setQueryData<PublicChurch[]>(["churches", slug], old => [...(old ?? []).filter(item => item.id !== saved.id), saved]);
    if (!existing) markTask("church");
    await client.invalidateQueries({ queryKey: ["commercial", slug] });
    await client.invalidateQueries({ queryKey: ["churches", slug] });
  }

  async function saveMasses() {
    const place = (matriz?.nome ?? draft.massLocation).trim();
    if (!place) throw new Error("Informe o local das celebrações.");
    await createInitialMasses(slug, massSchedule(draft.masses, place));
    markTask("event");
    await Promise.all([
      client.invalidateQueries({ queryKey: ["admin", "events", slug] }),
      client.invalidateQueries({ queryKey: ["events", slug] }),
      client.invalidateQueries({ queryKey: ["commercial", slug] }),
    ]);
  }

  async function saveContact() {
    const raw = draft.contact.trim();
    const digits = raw.replace(/\D/g, "");
    const phone = draft.contactType !== "email";
    if (phone && !/^[\d\s()+.-]+$/.test(raw)) throw new Error("Informe um telefone válido com DDD.");
    const normalized = phone && !raw.startsWith("+") && [10, 11].includes(digits.length) ? `+55${digits}` : raw;
    const url = channelDestination(draft.contactType, normalized);
    if (!url || (phone && !/^[1-9]\d{8,14}$/.test(normalized.replace(/\D/g, ""))) || (!phone && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw))) {
      throw new Error("Informe um contato válido para a secretaria.");
    }
    const type = channelTypes[draft.contactType];
    await createInitialContact(slug, {
      title: draft.contactType === "whatsapp" ? "WhatsApp da secretaria" : `${type.label} da secretaria`,
      url, iconKey: type.icon, colorKey: type.color, order: 0, isActive: true,
    });
    markTask("channel");
    await Promise.all([
      client.invalidateQueries({ queryKey: ["admin", "links", slug] }),
      client.invalidateQueries({ queryKey: ["links", slug] }),
      client.invalidateQueries({ queryKey: ["commercial", slug] }),
    ]);
  }

  async function saveAppearance() {
    if (imageUrlError(draft.photo)) throw new Error(imageUrlError(draft.photo));
    if (draft.theme) {
      const colors = parseTheme(draft.theme);
      if (!colors) throw new Error("Ajuste as cores para manter a página legível.");
      if (!portalTheme.data) throw new Error("Não foi possível carregar o tema da paróquia. Tente novamente.");
      if (!sameTheme(colors, portalTheme.data.theme)) {
        const saved = await saveParishTheme(slug, portalTheme.data.storage, colors);
        client.setQueryData(themeQueryKey(slug), saved);
      }
    }
    if (draft.photo.trim()) {
      const current = await getTenant(slug);
      const saved = await updateTenant(slug, { name: current.name, homeHeader: { ...current.homeHeader, imageUrl: draft.photo.trim() } });
      client.setQueryData(["tenant", slug], saved);
      await client.invalidateQueries({ queryKey: ["tenant", slug] });
    }
    setDraft(current => ({ ...current, appearanceReviewed: true }));
  }

  const operation = step === "church" ? saveChurch : step === "event" ? saveMasses : step === "contact" ? saveContact : saveAppearance;
  const task = step === "church" || step === "event" || step === "contact" ? taskByStep[step] : undefined;
  const alreadyDone = Boolean(task?.done);
  const canContinue = !busyOrPending;
  const selectedTheme = draft.theme ?? portalTheme.data?.theme ?? defaultTheme;
  const validTheme = parseTheme(selectedTheme);
  const previewPage = step === "event" ? "calendar" : step === "church" ? "churches" : "home";
  const massSummary = draft.masses.filter(row => row.time).map(row => `${weekdays[row.day].slice(0, 3)} ${row.time}`).join(" · ") || undefined;
  const contactSummary = draft.contact.trim() ? `${channelTypes[draft.contactType].label} · ${draft.contact.trim()}` : undefined;
  const churchSummary = [matriz?.nome ?? draft.church.nome, matriz?.endereco ?? draft.church.endereco].filter(Boolean).join(" · ") || undefined;
  const readyToPublish = taskByStep.church.done && taskByStep.event.done;
  const eventReady =
    Boolean((matriz?.nome ?? draft.massLocation).trim()) &&
    draft.masses.length > 0 &&
    draft.masses.every(row => /^([01]\d|2[0-3]):[0-5]\d$/.test(row.time));
  const contactReady = draft.contact.trim().length >= 5;
  const churchReady = Boolean(draft.church.nome.trim() && draft.church.endereco.trim() && hasValidChurchCoordinates(draft.church));
  const stepReady = step === "event" ? eventReady : step === "contact" ? contactReady : step === "church" ? churchReady : step === "appearance" ? Boolean(!imageUrlError(draft.photo) && validTheme && portalTheme.data) : false;

  const backAction = index > 0 && (
    <button type="button" disabled={busyOrPending} className={`${buttonClasses.ghost.md} group`} onClick={() => move(onboardingSteps[index - 1])}>
      <ArrowLeft size={16} aria-hidden="true" className={arrowBack} /> Voltar
    </button>
  );
  const progressSteps = onboardingSteps.map((item, position) => ({
    id: item,
    label: stepLabels[position],
    done: item === "church" || item === "event" || item === "contact" ? taskByStep[item].done : item === "appearance" ? draft.appearanceReviewed : false,
  }));
  const planLabel = pendingPlan?.plan === "pro" ? "Pro" : "Essencial";
  const checklistItems = [
    { id: "event", label: "Horários de celebrações", done: taskByStep.event.done },
    { id: "contact", label: "Contato da secretaria", done: taskByStep.contact.done },
    { id: "church", label: "Igreja Matriz", done: taskByStep.church.done },
  ];
  return <>
  {emailDialogOpen && !verified ? <PublicDialog
    open
    onClose={() => setEmailDialogOpen(false)}
    title="Confirme seu e-mail"
    description="Solicite um código de confirmação para o seu e-mail e libere a publicação do site."
    closeLabel="Fazer depois"
  >
    <div className="px-4 pb-5 pt-2 sm:px-5">
      <EmailVerificationNotice slug={slug} email={email} />
      <button type="button" className={`${buttonClasses.ghost.md} mt-3 w-full`} onClick={() => setEmailDialogOpen(false)}>
        Fazer depois
      </button>
    </div>
  </PublicDialog> : null}
  {planDialogOpen && pendingPlan ? <PlanActivationDialog
    slug={slug}
    planLabel={planLabel}
    selection={pendingPlan}
    offers={commercialPlans}
    items={checklistItems}
    publishing={pending}
    onClose={() => setPlanDialogOpen(false)}
    onUseFree={() => { clearPendingPlan(slug); setPendingPlan(null); setPlanDialogOpen(false); }}
    onPublish={() => { setPlanDialogOpen(false); publish(); }}
  /> : null}
  {freeDialogOpen && !pendingPlan ? <FreeReadyDialog
    slug={slug}
    items={checklistItems}
    publishing={pending}
    onClose={() => setFreeDialogOpen(false)}
    onPublish={() => { setFreeDialogOpen(false); publish(); }}
  /> : null}
  <OnboardingFrame title={titles[step]} description={descriptions[step]} headingRef={heading}
    onPause={() => onMinimize?.(true)} pending={busyOrPending}
    progress={<OnboardingProgress steps={progressSteps} current={index} disabled={busyOrPending} onSelect={position => move(onboardingSteps[position])} />}
    preview={<ParishPreview key={step} slug={slug} plan={data.plan} revision={revision} initialPage={previewPage} initiallyExpanded={false} wideLayout="lg" />}>
      <div key={step} className="animate-signup-step motion-reduce:animate-none">
        {step === "review" ? <>
          <div className="grid min-w-0 gap-4 pb-5">
            <ul className="m-0 list-none divide-y divide-line p-0" aria-label="Checklist de publicação">
              <ReviewRow key={taskByStep.event.id} delay={60} label="Horários de celebrações" complete={taskByStep.event.done} status={taskByStep.event.done ? massSummary : undefined} action={taskByStep.event.done ? "Revisar" : "Adicionar"} disabled={busyOrPending} onAction={() => move("event")} />
              <ReviewRow key={taskByStep.contact.id} delay={115} label="Contato da secretaria" complete={taskByStep.contact.done} status={taskByStep.contact.done ? contactSummary : undefined} action={taskByStep.contact.done ? "Revisar" : "Adicionar"} disabled={busyOrPending} onAction={() => move("contact")} />
              <ReviewRow key={taskByStep.church.id} delay={170} label="Igreja Matriz" complete={taskByStep.church.done} status={taskByStep.church.done ? churchSummary : undefined} action={taskByStep.church.done ? "Revisar" : "Adicionar"} disabled={busyOrPending} onAction={() => move("church")} />
              <ReviewRow delay={225} label="Aparência do site" complete={draft.appearanceReviewed} status={draft.appearanceReviewed ? "Cores personalizadas" : "Cores padrão · opcional"} action={draft.appearanceReviewed ? "Revisar" : "Personalizar"} disabled={busyOrPending} onAction={() => move("appearance")} />
              <ReviewRow delay={280} label={verified ? "E-mail confirmado" : "E-mail ainda não confirmado"} complete={verified} />
            </ul>
            {(!tasks[0].done || !tasks[1].done) && <div className="flex animate-motion-field items-start gap-3 rounded-xl bg-selection px-4 py-3 text-sm leading-6 text-ink [animation-delay:320ms] motion-reduce:animate-none"><CircleAlert size={19} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" /><p className="m-0">Recomendamos cadastrar a Matriz e pelo menos uma missa para que o site já seja útil aos fiéis. Você ainda pode completar as informações depois.</p></div>}
            <a className={`${buttonClasses.secondary.lg} w-full transition-transform active:scale-[0.985] motion-reduce:transition-none`} href={`${publicParishRootPath(slug)}?previa=painel`} target="_blank" rel="noopener noreferrer"><ExternalLink size={18} aria-hidden="true" /> Visualizar meu site <span className="sr-only">(abre em nova aba)</span></a>
            {!verified ? (
              <div className="flex animate-motion-card flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-selection/35 px-4 py-3 [animation-delay:220ms] motion-reduce:animate-none">
                <p className="m-0 text-sm text-ink">Confirme seu e-mail para publicar.</p>
                <button type="button" className={`${buttonClasses.secondary.sm} shrink-0`} onClick={() => setEmailDialogOpen(true)}>
                  Confirmar e-mail
                </button>
              </div>
            ) : null}
            {verified && pendingPlan && data.plan === "free" ? (
              <div className="flex animate-motion-card flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-selection/35 px-4 py-3 [animation-delay:220ms] motion-reduce:animate-none">
                <div className="min-w-0">
                  <p className="m-0 text-sm font-semibold text-ink">Plano {planLabel} pendente</p>
                  <p className="m-0 text-xs text-muted">Opcional — você também pode publicar no Gratuito.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setPlanDialogOpen(true)}
                  className={`${buttonClasses.primary.md} shrink-0`}
                >
                  Ativar plano {planLabel}
                </button>
              </div>
            ) : null}
            {!verified && pendingPlan && data.plan === "free" ? (
              <p className="m-0 text-center text-xs text-muted">
                Após confirmar seu e-mail, você poderá ativar o plano <strong className="text-ink">{pendingPlan.plan === "pro" ? "Pro" : "Essencial"}</strong> ou publicar no Gratuito.
              </p>
            ) : null}
            {failed && <p role="alert" className="m-0 animate-motion-shake rounded-xl bg-danger/10 p-3 text-sm text-danger motion-reduce:animate-none">Não foi possível publicar. Confira os dados e tente novamente.</p>}
          </div>
          <div className={footerClass}>
            <button type="button" disabled={!verified || pending} className={`${readyToPublish ? primaryAction : `${buttonClasses.secondary.lg} w-full disabled:cursor-not-allowed disabled:opacity-50`} relative overflow-hidden transition-transform active:scale-[0.985] motion-reduce:transition-none`} onClick={publish}>
              {verified && readyToPublish && !pending ? <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-1/3 animate-motion-sheen bg-gradient-to-r from-transparent via-white/35 to-transparent motion-reduce:hidden" /> : null}
              <Globe size={18} aria-hidden="true" className="relative z-10"/>
              <span className="relative z-10">{pending ? "Publicando…" : pendingPlan && data.plan === "free" ? "Publicar no Gratuito" : !readyToPublish ? "Publicar assim mesmo" : "Publicar site da paróquia"}</span>
            </button>
            {backAction}
          </div>
        </> : alreadyDone && !editing ? <>
          <div className="grid gap-4 pb-5">
            <div className="flex animate-motion-card items-center gap-3 rounded-xl bg-selection p-4 motion-reduce:animate-none">
              <span className="grid size-10 shrink-0 animate-check-pop place-items-center rounded-full bg-primary text-white motion-reduce:animate-none"><AnimatedCheck size={21} strokeWidth={2.5} /></span>
              <p className="m-0 text-sm font-semibold leading-5 text-primary">{step === "church" ? "Sua Matriz já está cadastrada." : step === "event" ? "Já existem celebrações na agenda." : "Já existe um canal oficial ativo."}</p>
            </div>
            {step === "event" && <button type="button" className={`${buttonClasses.secondary.md} w-full animate-motion-field [animation-delay:80ms] motion-reduce:animate-none sm:w-fit`} onClick={() => setEditing(true)}><Plus size={16} aria-hidden="true" /> Adicionar mais horários</button>}
            {task ? <Link className={`${buttonClasses.ghost.md} w-fit animate-motion-field px-0 [animation-delay:120ms] motion-reduce:animate-none`} to={task.href.split("?")[0]}><ExternalLink size={16} aria-hidden="true" /> Revisar no painel</Link> : null}
          </div>
          <div className={footerClass}>
            <button type="button" disabled={busyOrPending} onClick={next} className={`${primaryAction} transition-transform active:scale-[0.985] motion-reduce:transition-none`}>Continuar <ArrowRight size={18} aria-hidden="true" className={arrowForward}/></button>
            {backAction}
          </div>
        </> : <form className="grid" onSubmit={event => void save(event, operation)}>
          <fieldset disabled={busy} className="m-0 grid min-w-0 gap-5 border-0 p-0 pb-5 disabled:opacity-70">
            {step === "church" && <>
              <label className={`${labelClassName} animate-motion-field [animation-delay:80ms] motion-reduce:animate-none`}>
                Nome da igreja
                <input required maxLength={120} value={draft.church.nome} onChange={event => update("church", { ...draft.church, nome: event.target.value })} className={`${fieldClassName} transition-shadow duration-200 focus:shadow-[0_0_0_4px_rgb(23_101_77/0.12)] motion-reduce:transition-none`}/>
              </label>
              <div className="min-w-0 animate-fade-in [animation-delay:130ms] motion-reduce:animate-none">
                <ChurchLocationPicker key={parish.data ? "parish-ready" : "parish-loading"} registration placeLabel="Matriz" center={brazilOverview} centerZoom={4} location={draft.church} address={draft.church.endereco}
                  initialSearch={parish.data ? [parish.data.name, parish.data.cidade, parish.data.estado].filter(Boolean).join(", ") : ""}
                  onLocationChange={point => setDraft(current => ({ ...current, church: { ...current.church, ...point } }))}
                  onAddressChange={endereco => setDraft(current => ({ ...current, church: { ...current.church, endereco } }))}/>
                <details className="group mt-4 border-t border-line pt-2 text-sm text-muted">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg py-2 font-semibold text-primary [&::-webkit-details-marker]:hidden"><MapPin size={16} aria-hidden="true" /><span className="min-w-0 flex-1">Informar coordenadas manualmente</span><ChevronDown size={17} className="shrink-0 transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" /></summary>
                  <div className="origin-top animate-signup-panel grid grid-cols-2 gap-3 pt-2 motion-reduce:animate-none">
                    {(["latitude", "longitude"] as const).map(key => <label key={key} className={labelClassName}>{key === "latitude" ? "Latitude" : "Longitude"}<input type="number" min={key === "latitude" ? -90 : -180} max={key === "latitude" ? 90 : 180} step="any" value={draft.church[key] || ""} onChange={event => update("church", { ...draft.church, [key]: Number(event.target.value) })} className={`${fieldClassName} transition-shadow duration-200 focus:shadow-[0_0_0_4px_rgb(23_101_77/0.12)] motion-reduce:transition-none`}/></label>)}
                  </div>
                </details>
              </div>
            </>}
            {step === "event" && <>
              <label className={`${labelClassName} animate-motion-field [animation-delay:80ms] motion-reduce:animate-none`}>
                Local das celebrações
                <input required value={matriz?.nome ?? draft.massLocation} onChange={event => update("massLocation", event.target.value)} readOnly={Boolean(matriz)} placeholder="Ex.: Igreja Matriz" className={`${fieldClassName} transition-shadow duration-200 focus:shadow-[0_0_0_4px_rgb(23_101_77/0.12)] motion-reduce:transition-none ${matriz ? "bg-canvas" : ""}`}/>
              </label>
              <div className="grid animate-motion-field gap-3 [animation-delay:140ms] motion-reduce:animate-none">
                <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-sm font-semibold text-ink">Horários semanais</span><span className="text-xs font-semibold text-muted tabular-nums">{draft.masses.length} de 6 horários</span></div>
                {draft.masses.map((row, position) => (
                  <div key={massIds[position] ?? position} className="min-w-0 animate-motion-field border-b border-line pb-3 motion-reduce:animate-none">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-muted">Missa {position + 1}</span>
                      <IconButton icon={Trash2} label={`Remover horário ${position + 1}`} disabled={draft.masses.length === 1} onClick={() => { setMassIds(current => current.filter((_, i) => i !== position)); update("masses", draft.masses.filter((_, i) => i !== position)); }} className="-my-1" />
                    </div>
                    <SchedulePickers
                      dayLabel={`Dia da missa ${position + 1}`}
                      timeLabel={`Horário da missa ${position + 1}`}
                      day={row.day}
                      time={row.time}
                      options={weekdays}
                      onDayChange={day => update("masses", draft.masses.map((item, i) => i === position ? { ...item, day } : item))}
                      onTimeChange={time => update("masses", draft.masses.map((item, i) => i === position ? { ...item, time } : item))}
                    />
                  </div>
                ))}
                <button type="button" disabled={draft.masses.length >= 6} className={`${buttonClasses.secondary.md} min-h-12 w-full border-dashed transition-transform active:scale-[0.985] disabled:opacity-50 motion-reduce:transition-none`} onClick={() => { setMassIds(current => [...current, nextMassId.current++]); update("masses", [...draft.masses, { day: 0, time: "" }]); }}><Plus size={17} aria-hidden="true" /> Adicionar outro horário</button>
              </div>
              <Link to={`/${slug}/admin/calendario?action=new&inicio=agenda`} className="inline-flex min-h-11 w-fit items-center gap-1.5 text-sm font-semibold text-primary">Usar agenda completa <ExternalLink size={14} aria-hidden="true" /></Link>
            </>}
            {step === "contact" && <>
              <div className="animate-motion-field [animation-delay:80ms] motion-reduce:animate-none">
                <AdminChoiceGroup legend="Tipo de contato" variant="cards" columns={3} value={draft.contactType}
                  options={[
                    { value: "whatsapp", label: "WhatsApp", icon: MessageCircle },
                    { value: "phone", label: "Telefone", icon: Phone },
                    { value: "email", label: "E-mail", icon: Mail },
                  ]}
                  onChange={value => { setDraft(current => ({ ...current, contactType: value, contact: "" })); setError(""); }} />
              </div>
              <label key={draft.contactType} className={`${labelClassName} animate-motion-field motion-reduce:animate-none`}>{draft.contactType === "email" ? "E-mail da secretaria" : "Número da secretaria com DDD"}<input required type={draft.contactType === "email" ? "email" : "tel"} inputMode={draft.contactType === "email" ? "email" : "tel"} autoComplete={draft.contactType === "email" ? "email" : "tel"} value={draft.contact} onChange={event => update("contact", draft.contactType === "email" ? event.target.value : formatBrazilianPhone(event.target.value))} placeholder={draft.contactType === "email" ? "secretaria@suaparoquia.org.br" : "(85) 90000-0000"} className={`${fieldClassName} transition-shadow duration-200 focus:shadow-[0_0_0_4px_rgb(23_101_77/0.12)] motion-reduce:transition-none`}/></label>
            </>}
            {step === "appearance" && <>
              <div className="grid animate-motion-field gap-3 [animation-delay:80ms] motion-reduce:animate-none">
                <h3 className="m-0 text-sm font-semibold text-ink">Cores do site da paróquia</h3>
                {portalTheme.isPending ? <p role="status" className="m-0 text-sm text-muted">Carregando tema…</p> : portalTheme.isError ? <button type="button" className={buttonClasses.secondary.md} onClick={() => void portalTheme.refetch()}>Tentar carregar as cores novamente</button> : <ThemeEditor draft={selectedTheme} savedTheme={portalTheme.data?.theme} change={theme => update("theme", theme)} pending={busy} shared={portalTheme.data?.storage !== "browser"} />}
              </div>
              <div className="grid animate-motion-field gap-3 [animation-delay:140ms] motion-reduce:animate-none">
                <label className={labelClassName}>Foto de capa <span className="font-normal text-muted">(opcional)</span><input type="url" value={draft.photo} onChange={event => update("photo", event.target.value)} placeholder="https://..." className={`${fieldClassName} transition-shadow duration-200 focus:shadow-[0_0_0_4px_rgb(23_101_77/0.12)] motion-reduce:transition-none`}/><span className="mt-1.5 block text-xs font-normal leading-5 text-muted">Cole o endereço público de uma foto da igreja, se tiver.</span></label>
                <p className="m-0 text-xs font-semibold text-muted">Prévia da página inicial</p>
                <div inert style={themeTokens(validTheme ?? portalTheme.data?.theme ?? defaultTheme) as CSSProperties} className="overflow-hidden rounded-xl border border-line bg-surface transition-colors duration-300 motion-reduce:transition-none"><HomeHeader preview tenantName={name} cidade={parish.data?.cidade} linksHref="#" agendaHref="#" headerConfig={{ ...parish.data?.homeHeader, imageUrl: !imageUrlError(draft.photo) && draft.photo ? draft.photo : parish.data?.homeHeader?.imageUrl }}/></div>
              </div>
            </>}
          </fieldset>
          {error && <div role="alert" className="mb-4 flex animate-motion-shake items-start gap-2 rounded-xl bg-danger/10 p-3 text-sm font-medium text-danger motion-reduce:animate-none"><CircleAlert size={18} className="mt-0.5 shrink-0" aria-hidden="true" /><span>{error}</span></div>}
          <div className={footerClass}>
            <button type="submit" disabled={!canContinue || (step === "event" && churches.isLoading) || (step === "appearance" && Boolean(draft.theme) && (!validTheme || !portalTheme.data))} className={`${primaryAction} relative overflow-hidden transition-transform active:scale-[0.985] motion-reduce:transition-none`}>
              {stepReady && !busy ? <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-1/3 animate-motion-sheen bg-gradient-to-r from-transparent via-white/35 to-transparent motion-reduce:hidden" /> : null}
              <span className="relative z-10">{busy ? "Salvando…" : step === "church" ? "Salvar Matriz e continuar" : step === "event" ? "Salvar horários e continuar" : step === "contact" ? "Salvar contato e continuar" : "Salvar aparência e continuar"}</span>
              <ArrowRight size={17} aria-hidden="true" className={`relative z-10 ${arrowForward}`}/>
            </button>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {backAction}
              <button type="button" disabled={!canContinue} className={buttonClasses.ghost.md} onClick={next}>
                {step === "appearance" ? "Usar cores padrão e revisar" : "Pular esta etapa"}
              </button>
            </div>
          </div>
        </form>}
      </div>
  </OnboardingFrame>
  </>;
}
