import { useEffect, useState } from "react";
import { ArrowRight, Check, ChevronDown, Globe, LockKeyhole } from "lucide-react";
import { Link } from "react-router-dom";
import { AnimatedCheck } from "../../../shared/components/AnimatedCheck";
import { buttonClasses } from "../../../shared/styles/controls";
import { EmailVerificationNotice } from "../../subscription/EmailVerificationNotice";
import { milestone, setupTasks } from "./activation";
import { ParishPreview } from "./ParishPreview";
import { PlanDiscovery } from "./PlanDiscovery";
import type { CommercialStatus } from "./useCommercialStatus";

export type SetupProps = {
  slug: string; data?: CommercialStatus | null; name?: string; email?: string;
  hasChurch?: boolean; hasChannel?: boolean; hasEvent?: boolean;
  minimized?: boolean; onMinimize?: (value: boolean) => void;
  celebrate?: boolean; onCelebrate?: (value: boolean) => void;
};

export function ActivationGuide(props: SetupProps & {
  data: CommercialStatus; planLabel: string; publish: () => void; pending: boolean; failed: boolean;
}) {
  const { slug, name = "Sua paróquia", data, planLabel, onMinimize, pending, failed, publish } = props;
  const tasks = setupTasks(slug, data, props);
  const [selected, select] = useState<string>();
  const available = tasks.filter(item => !item.done);
  const active = available.find(item => item.id === selected) ?? (selected === "publish" ? undefined : available[0]);
  const progress = 2 + tasks.length - available.length;
  const verified = data.emailVerified === true;
  const isFull = data.limits.churches !== null && data.usage.churches >= data.limits.churches;
  useEffect(() => {
    milestone(slug, "dashboard_first_access", data.plan);
  }, [slug, data.plan]);

  return <div className="mx-auto grid w-full max-w-3xl min-w-0 animate-signup-step gap-4 sm:gap-6 xl:max-w-6xl motion-reduce:animate-none">
    <header className="grid min-w-0 gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="m-0 flex items-center gap-1.5 text-xs font-semibold text-primary sm:text-sm"><LockKeyhole size={14} aria-hidden="true"/>{planLabel} · Site privado</p>
        <button type="button" className={`${buttonClasses.ghost.sm} min-h-11 text-xs sm:text-sm`} onClick={() => onMinimize?.(true)}>Continuar depois</button>
      </div>
      <div className="min-w-0">
        <h1 className="mb-2 mt-0 animate-motion-title break-words font-display text-[1.75rem] font-medium leading-tight sm:text-3xl motion-reduce:animate-none">Prepare seu site</h1>
        <p className="m-0 animate-motion-field text-sm leading-6 text-muted [animation-delay:70ms] motion-reduce:animate-none">{data.plan === "pro"
          ? "Seu plano inclui implantação assistida e uma agenda para todas as comunidades."
          : data.plan === "premium" && data.limits.churches !== null
            ? `Reúna a programação de até ${data.limits.churches} igrejas e capelas em um só link.`
            : "Organize os horários e contatos em um só link. Você decide quando publicar."}</p>
      </div>
    </header>
    <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(300px,34%)] xl:gap-8">
      <div className="grid min-w-0 gap-5 xl:col-start-1 xl:row-start-1">
        <section className="min-w-0 sm:rounded-2xl sm:border sm:border-line sm:bg-surface">
          <div className="pt-3 sm:px-6 sm:pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="m-0 font-display text-2xl font-medium">Primeiros passos</h2>
              <span className="text-xs font-semibold tabular-nums text-muted">{progress} de 6 concluídos</span>
            </div>
            <div role="progressbar" aria-valuemin={0} aria-valuenow={progress} aria-valuemax={6} aria-label="Progresso inicial" className="mt-3 h-2 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-primary transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none" style={{ width: (progress / 6) * 100 + "%" }}/></div>
            <p className="my-4 flex items-center gap-2 text-sm text-muted"><Check size={18} className="text-primary"/>Conta criada e paróquia identificada</p>
          </div>
          <ol className="m-0 list-none divide-y divide-line border-y border-line p-0">
            {tasks.map((task, i) => {
              const current = task.id === active?.id;
              return <li key={task.id} className={`transition-colors duration-200 motion-reduce:transition-none ${current ? "bg-selection/45 px-3 py-4 sm:px-6" : "px-3 py-2 sm:px-6"}`}>
                <div className="flex items-center gap-3">
                  <span aria-hidden="true" className={"grid size-7 shrink-0 place-items-center rounded-full text-sm font-bold transition-colors duration-300 motion-reduce:transition-none " + (task.done ? "animate-check-pop bg-primary text-white motion-reduce:animate-none" : current ? "animate-motion-halo bg-primary text-white motion-reduce:animate-none" : "bg-canvas text-primary")}>
                    {task.done ? <AnimatedCheck size={16} /> : i + 3}
                  </span>
                  {task.done ? <span className="py-2 text-sm text-muted">{task.label}<span className="sr-only"> concluído</span></span>
                    : current ? <h3 aria-current="step" className="m-0 text-lg font-bold">{task.label}</h3>
                    : <button className="min-h-11 text-left font-semibold hover:underline" type="button" onClick={() => select(task.id)}>{task.label}</button>}
                </div>
                {current && <div className="animate-motion-field sm:pl-10 motion-reduce:animate-none">
                  <p className="my-3 text-sm leading-6 text-muted">{task.text}</p>
                  <div className="grid gap-1 sm:flex sm:flex-wrap sm:gap-2">
                    <Link className={`${buttonClasses.primary.lg} group`} to={task.href}>
                      {task.id === "church" && isFull ? "Revisar igrejas" : task.label}<ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
                    </Link>
                    <button type="button" className={buttonClasses.ghost.md} onClick={() => select(available[available.indexOf(task) + 1]?.id ?? "publish")}>Pular por enquanto</button>
                  </div>
                </div>}
              </li>;
            })}
          </ol>
          <div className="py-5 sm:p-6">
            <h3 className="m-0 flex items-center gap-3 text-lg font-bold"><Globe size={20} className="text-primary"/>Publicar site</h3>
            <p className="my-3 text-sm leading-6 text-muted">{verified ? "E-mail confirmado. Revise a prévia antes de publicar." : "Você pode completar os dados da página depois da publicação."}</p>
            {!verified && (active ? <details className="group rounded-xl border border-line bg-surface">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-3 text-sm font-semibold text-primary [&::-webkit-details-marker]:hidden">Confirmar e-mail para publicar <ChevronDown size={16} className="shrink-0 transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" /></summary>
              <div className="animate-signup-panel px-2 pb-2 motion-reduce:animate-none"><EmailVerificationNotice slug={slug} email={props.email}/></div>
            </details> : <EmailVerificationNotice slug={slug} email={props.email}/>)}
            <div className="mt-4 grid gap-2 sm:flex sm:flex-wrap">
              <button type="button" disabled={!verified || pending} className={`${active ? buttonClasses.secondary.lg : buttonClasses.primary.lg} relative overflow-hidden disabled:cursor-not-allowed disabled:opacity-50`} onClick={publish}>
                {verified && !active && !pending ? (
                  <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-1/3 animate-motion-sheen bg-gradient-to-r from-transparent via-white/35 to-transparent motion-reduce:hidden" />
                ) : null}
                <span className="relative z-10">{pending ? "Publicando…" : "Publicar página"}</span>
              </button>
              <Link className={buttonClasses.ghost.md} to={`/${slug}/admin/site/pagina-inicial`}>Personalizar aparência</Link>
            </div>
            {failed && <p role="alert" className="animate-motion-shake text-sm text-danger motion-reduce:animate-none">Não foi possível publicar. Confira a conexão e tente novamente.</p>}
          </div>
        </section>
      </div>
      <ParishPreview slug={slug} plan={data.plan} wideLayout="xl" initialPage="home"/>
      <div className="xl:col-start-1"><PlanDiscovery key={data.plan} slug={slug} data={data} name={name}/></div>
    </div>
  </div>;
}
