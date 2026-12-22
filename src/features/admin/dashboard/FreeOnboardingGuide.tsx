import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, CalendarDays, Check, ChevronDown, Church, CircleAlert, Clock3, ExternalLink, Globe, LockKeyhole, Mail, MapPin, MessageCircle, Minus, Palette, Phone, Plus, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { createChurch, getTenantChurches, hasValidChurchCoordinates, type PublicChurch } from "../../../shared/api/churches";
import { createInitialMasses } from "../../../shared/api/events";
import { createInitialContact } from "../../../shared/api/links";
import { imageUrlError } from "../../../shared/api/linksPage";
import { getTenant, updateTenant } from "../../../shared/api/tenants";
import { SchedulePickers } from "./SchedulePickers";
import { publicParishRootPath } from "../../../shared/lib/publicParishRoutes";
import { buttonClasses } from "../../../shared/styles/controls";
import { IconButton } from "../../../shared/components/IconButton";
import { defaultTheme, parseTheme, sameTheme, themeTokens } from "../../../shared/theme/palette";
import { saveParishTheme, themeQueryKey, useParishTheme } from "../../../shared/theme/parishTheme";
import { HomeHeader } from "../../home/HomeHeader";
import { EmailVerificationNotice } from "../../subscription/EmailVerificationNotice";
import { ChurchLocationPicker } from "../ChurchLocationPicker";
import { brazilOverview } from "../churchMapViewport";
import { channelDestination, channelTypes } from "../channelTypes";
import { fieldClassName, labelClassName } from "../AdminFormStyles";
import { AdminChoiceGroup } from "../AdminChoiceGroup";
import { ThemeEditor } from "../AdminThemePage";
import type { SetupProps } from "./ActivationGuide";
import { milestone, recordCreation, setupTasks } from "./activation";
import { massSchedule, onboardingSteps, readOnboardingDraft, saveOnboardingDraft, type OnboardingDraft, type OnboardingStep } from "./onboardingDraft";
import { ParishPreview } from "./ParishPreview";
import type { CommercialStatus } from "./useCommercialStatus";

const stepLabels = ["Matriz", "Missas", "Contato", "Estilo", "Publicar"];
const stepIcons = [Church, CalendarDays, MessageCircle, Palette, Globe];
const weekdays = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
const titles: Record<OnboardingStep, string> = {
  church: "Onde seus fiéis celebram?",
  event: "Quando sua comunidade se reúne?",
  contact: "Como os fiéis podem entrar em contato?",
  appearance: "Deixe o site com a identidade da sua paróquia",
  review: "Seu site está quase no ar!",
};
const descriptions: Record<OnboardingStep, string> = {
  church: "Cadastre a Igreja Matriz para que os fiéis encontrem o endereço e a rota até as celebrações.",
  event: "Adicione os horários semanais da Matriz. Eles serão repetidos por até um ano e poderão ser alterados quando precisar.",
  contact: "Escolha um contato oficial que possa ser divulgado publicamente para atender a comunidade.",
  appearance: "Escolha as cores do portal da sua paróquia e, se quiser, uma imagem de capa para a página inicial.",
  review: "Revise as informações e publique seu endereço quando estiver pronto.",
};

const footerClass = "flex flex-col gap-2 border-t border-line bg-canvas/50 px-4 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3 sm:px-6 sm:py-4 xl:px-8";
const primaryAction = `${buttonClasses.primary.lg} w-full disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto`;

type Props = SetupProps & { data: CommercialStatus; publish: () => void; pending: boolean; failed: boolean };

function errorMessage(error: unknown) {
  return error && typeof error === "object" && "message" in error ? String(error.message) : "Não foi possível salvar. Confira os dados e tente novamente.";
}

function ReviewRow({ label, complete, status, action, onAction, disabled = false }: { label: string; complete: boolean; status?: string; action?: string; onAction?: () => void; disabled?: boolean }) {
  return (
    <li className="flex min-w-0 items-center gap-3 px-3 py-2 sm:px-4 sm:py-3">
      <span className={`grid size-8 shrink-0 place-items-center rounded-full ${complete ? "bg-selection text-primary" : "bg-canvas text-muted"}`} aria-hidden="true">
        {complete ? <Check size={16} strokeWidth={2.5} /> : <Minus size={16} />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold leading-5 text-ink">{label}</span>
        <span className="block text-xs leading-5 text-muted">{status ?? (complete ? "Concluído" : "Pendente")}</span>
      </span>
      {action && <button type="button" disabled={disabled} className={`${buttonClasses.ghost.sm} min-h-11 shrink-0 px-2`} onClick={onAction}>{action}</button>}
    </li>
  );
}

export function FreeOnboardingGuide({ slug, name = "Sua paróquia", data, email, onMinimize, publish, pending, failed, ...fallback }: Props) {
  const client = useQueryClient();
  const tasks = setupTasks(slug, data, fallback);
  const initial = !tasks[0].done ? "church" : !tasks[1].done ? "event" : !tasks[2].done ? "contact" : "appearance";
  const [draft, setDraft] = useState(() => readOnboardingDraft(slug, initial));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [editing, setEditing] = useState(false);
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
    if (!firstRender.current) heading.current?.focus();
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
  const task = tasks[index];
  const alreadyDone = index < 3 && task?.done;
  const canContinue = !busyOrPending;
  const selectedTheme = draft.theme ?? portalTheme.data?.theme ?? defaultTheme;
  const validTheme = parseTheme(selectedTheme);
  const previewPage = step === "event" ? "calendar" : step === "church" ? "churches" : "home";

  const backAction = index > 0 && (
    <button type="button" disabled={busyOrPending} className={buttonClasses.ghost.md} onClick={() => move(onboardingSteps[index - 1])}>
      <ArrowLeft size={16} aria-hidden="true" /> Voltar uma etapa
    </button>
  );
  return <div className="mx-auto grid w-full max-w-3xl min-w-0 gap-4 sm:gap-6 xl:max-w-6xl">
    <header className="flex min-w-0 flex-col gap-1 sm:gap-2">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <p className="m-0 inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-selection px-2.5 text-xs font-semibold text-primary sm:text-sm">
          <LockKeyhole size={14} aria-hidden="true" /> Plano Gratuito · Site privado
        </p>
        <button type="button" disabled={busyOrPending} className={`${buttonClasses.ghost.sm} min-h-11 px-2 text-xs sm:px-3 sm:text-sm`} onClick={() => onMinimize?.(true)}>Continuar depois</button>
      </div>
      <div className="min-w-0">
        <h1 className="m-0 break-words font-display text-3xl font-medium leading-tight text-ink sm:text-4xl">Prepare seu site</h1>
        <p className="mb-0 mt-1.5 text-sm leading-6 text-muted">Seu progresso fica salvo neste navegador.</p>
      </div>
    </header>

    <div className="grid min-w-0 items-start gap-4 sm:gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(300px,34%)] xl:gap-8">
      <section className="min-w-0 overflow-hidden rounded-2xl border border-line bg-surface" aria-labelledby="onboarding-step-title">
        <div className="border-b border-line px-4 pb-3 pt-3 sm:px-6 sm:py-4 xl:px-8">
          <p className="m-0 text-sm font-semibold text-primary">Etapa {index + 1} de {onboardingSteps.length}</p>
          <div role="progressbar" aria-label="Etapa do assistente" aria-valuemin={1} aria-valuemax={onboardingSteps.length} aria-valuenow={index + 1} className="mt-2 grid h-1.5 grid-cols-5 gap-1.5" >
            {onboardingSteps.map((item, position) => <span key={item} className={`rounded-full ${position <= index ? "bg-primary" : "bg-line"}`} />)}
          </div>
          <ol aria-label="Etapas da configuração" className="mb-0 mt-2 grid list-none grid-cols-5 gap-1 p-0 sm:mt-3 sm:gap-2">
            {onboardingSteps.map((item, position) => {
              const Icon = stepIcons[position];
              const current = step === item;
              const done = position < 3 ? tasks[position].done : position === 3 ? draft.appearanceReviewed : false;
              return <li key={item} className="min-w-0">
                <button type="button" aria-current={current ? "step" : undefined} disabled={busyOrPending} onClick={() => move(item)}
                  className={`flex min-h-12 w-full flex-col items-center justify-center gap-1 rounded-xl px-0.5 py-1 text-center text-[11px] font-semibold leading-4 transition-colors disabled:opacity-50 sm:min-h-13 sm:text-xs ${current ? "bg-selection text-primary" : "text-muted hover:bg-canvas"}`}>
                  <span className={`grid size-5 place-items-center rounded-full sm:size-6 ${current ? "bg-primary text-white" : done ? "bg-selection text-primary" : "bg-canvas text-muted"}`}>
                    {done && !current ? <Check size={14} aria-hidden="true" /> : <Icon size={14} aria-hidden="true" />}
                  </span>
                  <span>{stepLabels[position]}</span>
                </button>
              </li>;
            })}
          </ol>
        </div>
        <div className="px-4 pb-4 pt-4 sm:px-6 sm:pb-6 sm:pt-6 xl:px-8">
          <h2 id="onboarding-step-title" ref={heading} tabIndex={-1} className="m-0 scroll-mt-20 font-display text-2xl font-medium leading-tight text-ink outline-none sm:text-[1.875rem]">{titles[step]}</h2>
          <p className="mb-0 mt-2 max-w-[60ch] text-sm leading-6 text-muted sm:text-base sm:leading-7">{descriptions[step]}</p>
        </div>

        {step === "review" ? <>
          <div className="grid min-w-0 gap-5 px-4 pb-6 sm:gap-6 sm:px-6 xl:px-8">
            <ul className="m-0 list-none divide-y divide-line overflow-hidden rounded-xl border border-line p-0" aria-label="Checklist de publicação">
              {tasks.map((item, position) => <ReviewRow key={item.id} label={["Igreja Matriz", "Horários de celebrações", "Contato da secretaria"][position]} complete={item.done} action={item.done ? "Revisar" : "Adicionar"} disabled={busyOrPending} onAction={() => move(onboardingSteps[position])} />)}
              <ReviewRow label={draft.appearanceReviewed ? "Aparência revisada" : "Aparência padrão disponível"} complete status={draft.appearanceReviewed ? "Concluído" : "Personalização opcional"} action="Personalizar" disabled={busyOrPending} onAction={() => move("appearance")} />
              <ReviewRow label={verified ? "E-mail confirmado" : "E-mail ainda não confirmado"} complete={verified} />
            </ul>
            {(!tasks[0].done || !tasks[1].done) && <div className="flex items-start gap-3 rounded-xl bg-selection px-4 py-3 text-sm leading-6 text-ink"><CircleAlert size={19} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" /><p className="m-0">Recomendamos cadastrar a Matriz e pelo menos uma missa para que o site já seja útil aos fiéis. Você ainda pode completar as informações depois.</p></div>}
            <a className={`${buttonClasses.secondary.lg} w-full`} href={`${publicParishRootPath(slug)}?previa=painel`} target="_blank" rel="noopener noreferrer"><ExternalLink size={18} aria-hidden="true" /> Visualizar meu site <span className="sr-only">(abre em nova aba)</span></a>
            {!verified && <EmailVerificationNotice slug={slug} email={email}/>}
            {failed && <p role="alert" className="m-0 rounded-xl bg-danger/10 p-3 text-sm text-danger">Não foi possível publicar. Confira os dados e tente novamente.</p>}
          </div>
          <div className={footerClass}>
            <button type="button" disabled={!verified || pending} className={primaryAction} onClick={publish}><Globe size={18} aria-hidden="true"/>{pending ? "Publicando…" : "Publicar site da paróquia"}</button>
            {backAction}
          </div>
        </> : alreadyDone && !editing ? <>
          <div className="grid gap-4 px-4 pb-6 sm:px-6 xl:px-8">
            <div className="flex items-center gap-3 rounded-xl bg-selection p-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-white"><Check size={21} aria-hidden="true" /></span>
              <p className="m-0 text-sm font-semibold leading-5 text-primary">{step === "church" ? "Sua Matriz já está cadastrada." : step === "event" ? "Já existem celebrações na agenda." : "Já existe um canal oficial ativo."}</p>
            </div>
            {step === "event" && <button type="button" className={`${buttonClasses.secondary.md} w-full sm:w-fit`} onClick={() => setEditing(true)}><Plus size={16} aria-hidden="true" /> Adicionar mais horários</button>}
            <Link className={`${buttonClasses.ghost.md} w-fit px-0`} to={task.href.split("?")[0]}><ExternalLink size={16} aria-hidden="true" /> Revisar no painel</Link>
          </div>
          <div className={footerClass}>
            <button type="button" disabled={busyOrPending} onClick={next} className={primaryAction}>Continuar <ArrowRight size={18} aria-hidden="true"/></button>
            {backAction}
          </div>
        </> : <form className="grid" onSubmit={event => void save(event, operation)}>
          <fieldset disabled={busy} className="m-0 grid min-w-0 gap-4 border-0 px-4 pb-4 pt-0 disabled:opacity-70 sm:gap-6 sm:px-6 sm:pb-6 xl:px-8">
            {step === "church" && <>
              <label className={labelClassName}>
                Nome da igreja
                <input required maxLength={120} value={draft.church.nome} onChange={event => update("church", { ...draft.church, nome: event.target.value })} className={fieldClassName}/>
              </label>
              <div className="min-w-0 rounded-xl border border-line bg-canvas/40 p-3 sm:p-4">
                <ChurchLocationPicker registration placeLabel="Matriz" center={brazilOverview} centerZoom={4} location={draft.church} address={draft.church.endereco}
                  initialSearch={[name, parish.data?.cidade, parish.data?.estado].filter(Boolean).join(", ")}
                  onLocationChange={point => setDraft(current => ({ ...current, church: { ...current.church, ...point } }))}
                  onAddressChange={endereco => setDraft(current => ({ ...current, church: { ...current.church, endereco } }))}/>
                <details className="group mt-4 border-t border-line pt-2 text-sm text-muted">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg py-2 font-semibold text-primary [&::-webkit-details-marker]:hidden"><MapPin size={16} aria-hidden="true" /><span className="min-w-0 flex-1">Informar coordenadas manualmente</span><ChevronDown size={17} className="shrink-0 group-open:rotate-180" aria-hidden="true" /></summary>
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    {(["latitude", "longitude"] as const).map(key => <label key={key} className={labelClassName}>{key === "latitude" ? "Latitude" : "Longitude"}<input type="number" min={key === "latitude" ? -90 : -180} max={key === "latitude" ? 90 : 180} step="any" value={draft.church[key] || ""} onChange={event => update("church", { ...draft.church, [key]: Number(event.target.value) })} className={fieldClassName}/></label>)}
                  </div>
                </details>
              </div>
            </>}
            {step === "event" && <>
              <label className={labelClassName}>
                Local das celebrações
                <input required value={matriz?.nome ?? draft.massLocation} onChange={event => update("massLocation", event.target.value)} readOnly={Boolean(matriz)} placeholder="Ex.: Igreja Matriz" className={`${fieldClassName} ${matriz ? "bg-canvas" : ""}`}/>
              </label>
              <div className="grid gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-sm font-semibold text-ink">Horários semanais</span><span className="rounded-md bg-selection px-2 py-1 text-xs font-semibold text-primary tabular-nums">{draft.masses.length} de 6</span></div>
                {draft.masses.map((row, position) => (
                  <div key={position} className="rounded-xl border border-line bg-canvas/40 p-3 sm:p-4">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-sm font-semibold text-ink"><Clock3 size={16} className="text-primary" aria-hidden="true" /> Missa {position + 1}</span>
                      <IconButton icon={Trash2} label={`Remover horário ${position + 1}`} disabled={draft.masses.length === 1} onClick={() => update("masses", draft.masses.filter((_, i) => i !== position))} className="-my-1" />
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
                <button type="button" disabled={draft.masses.length >= 6} className={`${buttonClasses.secondary.md} min-h-12 w-full border-dashed disabled:opacity-50`} onClick={() => update("masses", [...draft.masses, { day: 0, time: "" }])}><Plus size={17} aria-hidden="true" /> Adicionar outro horário</button>
              </div>
              <div className="flex items-start gap-3 rounded-xl bg-canvas p-3 sm:p-4">
                <CalendarDays size={18} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
                <div className="min-w-0"><p className="m-0 text-sm leading-6 text-muted">O plano Gratuito permite até 30 celebrações por mês. Para horários especiais ou outras frequências, use a agenda completa.</p><Link to={`/${slug}/admin/calendario?action=new&inicio=agenda`} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary">Usar agenda completa <ExternalLink size={14} aria-hidden="true" /></Link></div>
              </div>
            </>}
            {step === "contact" && <>
              <AdminChoiceGroup legend="Tipo de contato" variant="cards" columns={3} value={draft.contactType}
                options={[
                  { value: "whatsapp", label: "WhatsApp", icon: MessageCircle },
                  { value: "phone", label: "Telefone", icon: Phone },
                  { value: "email", label: "E-mail", icon: Mail },
                ]}
                onChange={value => { setDraft(current => ({ ...current, contactType: value, contact: "" })); setError(""); }} />
              <label className={labelClassName}>{draft.contactType === "email" ? "E-mail da secretaria" : "Número da secretaria com DDD"}<input required type={draft.contactType === "email" ? "email" : "tel"} autoComplete={draft.contactType === "email" ? "email" : "tel"} value={draft.contact} onChange={event => update("contact", event.target.value)} placeholder={draft.contactType === "email" ? "secretaria@suaparoquia.org.br" : "(85) 90000-0000"} className={fieldClassName}/></label>
            </>}
            {step === "appearance" && <>
              <div className="grid gap-3">
                <h3 className="m-0 text-sm font-semibold text-ink">Cores do site da paróquia</h3>
                {portalTheme.isPending ? <p role="status" className="m-0 text-sm text-muted">Carregando tema…</p> : portalTheme.isError ? <button type="button" className={buttonClasses.secondary.md} onClick={() => void portalTheme.refetch()}>Tentar carregar as cores novamente</button> : <ThemeEditor draft={selectedTheme} savedTheme={portalTheme.data?.theme} change={theme => update("theme", theme)} pending={busy} shared={portalTheme.data?.storage !== "browser"} />}
              </div>
              <div className="grid gap-3 rounded-xl border border-line bg-canvas/30 p-3 sm:p-4">
                <label className={labelClassName}>Foto de capa <span className="font-normal text-muted">(opcional)</span><input type="url" value={draft.photo} onChange={event => update("photo", event.target.value)} placeholder="https://..." className={fieldClassName}/><span className="mt-1.5 block text-xs font-normal leading-5 text-muted">Cole o endereço público de uma foto da igreja, se tiver.</span></label>
                <p className="m-0 text-xs font-semibold text-muted">Prévia da página inicial</p>
                <div inert style={themeTokens(validTheme ?? portalTheme.data?.theme ?? defaultTheme) as CSSProperties} className="overflow-hidden rounded-xl border border-line bg-surface"><HomeHeader preview tenantName={name} cidade={parish.data?.cidade} linksHref="#" agendaHref="#" headerConfig={{ ...parish.data?.homeHeader, imageUrl: !imageUrlError(draft.photo) && draft.photo ? draft.photo : parish.data?.homeHeader?.imageUrl }}/></div>
              </div>
            </>}
          </fieldset>
          {error && <div role="alert" className="mx-4 mb-4 flex items-start gap-2 rounded-xl bg-danger/10 p-3 text-sm font-medium text-danger sm:mx-6 xl:mx-8"><CircleAlert size={18} className="mt-0.5 shrink-0" aria-hidden="true" /><span>{error}</span></div>}
          <div className={footerClass}>
            <button type="submit" disabled={!canContinue || (step === "event" && churches.isLoading) || (step === "appearance" && Boolean(draft.theme) && (!validTheme || !portalTheme.data))} className={primaryAction}>{busy ? "Salvando…" : step === "church" ? "Salvar Matriz e continuar" : step === "event" ? "Salvar horários e continuar" : step === "contact" ? "Salvar contato e continuar" : "Salvar aparência e continuar"}<ArrowRight size={17} aria-hidden="true"/></button>
            <div className="flex flex-wrap items-center justify-center gap-1 sm:justify-start">
              {backAction}
              <button type="button" disabled={!canContinue} className={buttonClasses.ghost.md} onClick={next}>{step === "appearance" ? "Personalizar depois" : "Configurar depois"}</button>
            </div>
          </div>
        </form>}
      </section>
      <ParishPreview key={step} slug={slug} plan={data.plan} revision={revision} initialPage={previewPage} initiallyExpanded={false} wideLayout="xl" />
    </div>
  </div>;
}
