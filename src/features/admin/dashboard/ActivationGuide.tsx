import { useEffect, useState } from "react";
import { ArrowRight, Check, ChevronUp, Globe, LockKeyhole } from "lucide-react";
import { Link } from "react-router-dom";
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

  return <>
    <header className="flex flex-wrap items-start justify-between gap-2">
      <div className="min-w-0">
        <p className="m-0 flex items-center gap-2 text-sm font-semibold text-primary"><LockKeyhole size={15}/>{planLabel} · Em preparação</p>
        <h1 className="mb-2 mt-2 break-words font-display text-3xl font-medium text-balance sm:text-4xl">{name}</h1>
        <p className="m-0 text-sm leading-6 text-muted">{data.plan === "pro"
          ? "Seu plano inclui implantação assistida e uma agenda para todas as comunidades."
          : data.plan === "premium" && data.limits.churches !== null
            ? `Reúna a programação de até ${data.limits.churches} igrejas e capelas em um só link.`
            : "Organize os horários e contatos em um só link. Você decide quando publicar."}</p>
      </div>
      <button type="button" className={buttonClasses.ghost.md} onClick={() => onMinimize?.(true)}><ChevronUp size={17}/>Minimizar primeiros passos</button>
    </header>
    <div className="grid min-w-0 items-start gap-4 lg:gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(300px,36%)] lg:gap-9">
      <ParishPreview slug={slug} plan={data.plan}/>
      <div className="grid min-w-0 gap-5 lg:col-start-1 lg:row-start-1">
        <section className="overflow-hidden rounded-2xl border border-line bg-surface">
          <div className="px-5 pt-5 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="m-0 font-display text-2xl font-medium">Primeiros passos</h2>
              <span className="text-sm font-semibold tabular-nums text-primary">{progress} de 6</span>
            </div>
            <div role="progressbar" aria-valuemin={0} aria-valuenow={progress} aria-valuemax={6} aria-label="Progresso inicial" className="mt-3 h-2 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-primary" style={{ width: (progress / 6) * 100 + "%" }}/></div>
            <p className="my-4 flex items-center gap-2 text-sm text-muted"><Check size={18} className="text-primary"/>Conta criada e paróquia identificada</p>
          </div>
          <ol className="m-0 list-none divide-y divide-line border-y border-line p-0">
            {tasks.map((task, i) => {
              const current = task.id === active?.id;
              return <li key={task.id} className={current ? "bg-selection/60 px-5 py-5 sm:px-6" : "px-5 py-2 sm:px-6"}>
                <div className="flex items-center gap-3">
                  <span aria-hidden="true" className={"grid size-7 shrink-0 place-items-center rounded-full text-sm font-bold " + (current ? "bg-primary text-white" : "bg-canvas text-primary")}>
                    {task.done ? <Check size={16}/> : i + 3}
                  </span>
                  {task.done ? <span className="py-2 text-sm text-muted">{task.label}<span className="sr-only"> concluído</span></span>
                    : current ? <h3 aria-current="step" className="m-0 text-lg font-bold">{task.label}</h3>
                    : <button className="min-h-11 text-left font-semibold hover:underline" type="button" onClick={() => select(task.id)}>{task.label}</button>}
                </div>
                {current && <div className="sm:pl-10">
                  <p className="my-3 text-sm leading-6 text-muted">{task.text}</p>
                  <div className="flex flex-wrap gap-2">
                    <Link className={buttonClasses.primary.md} to={task.href}>
                      {task.id === "church" && isFull ? "Revisar igrejas" : task.label}<ArrowRight size={16}/>
                    </Link>
                    <button type="button" className={buttonClasses.ghost.md} onClick={() => select(available[available.indexOf(task) + 1]?.id ?? "publish")}>Pular por enquanto</button>
                  </div>
                </div>}
              </li>;
            })}
          </ol>
          <div className="p-5 sm:p-6">
            <h3 className="m-0 flex items-center gap-3 text-lg font-bold"><Globe size={20} className="text-primary"/>Publicar site</h3>
            <p className="my-3 text-sm leading-6 text-muted">{verified ? "E-mail confirmado. Revise a prévia antes de publicar." : "Você pode completar os dados da página depois da publicação."}</p>
            {!verified && <EmailVerificationNotice slug={slug} email={props.email}/>}
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" disabled={!verified || pending} className={active ? buttonClasses.secondary.md : buttonClasses.primary.md} onClick={publish}>
                {pending ? "Publicando…" : "Publicar página"}
              </button>
              <Link className={buttonClasses.ghost.md} to={`/${slug}/admin/site/pagina-inicial`}>Personalizar aparência</Link>
            </div>
            {failed && <p role="alert" className="text-sm text-danger">Não foi possível publicar. Confira a conexão e tente novamente.</p>}
          </div>
        </section>
        <PlanDiscovery key={data.plan} slug={slug} data={data} name={name}/>
      </div>
    </div>
  </>;
}