import { ChevronDown, LockKeyhole } from "lucide-react";
import { useRef, type ReactNode, type Ref } from "react";
import { AnimatedCheck } from "../../../shared/components/AnimatedCheck";
import { buttonClasses } from "../../../shared/styles/controls";

export function OnboardingProgress({ steps, current, disabled, onSelect }: {
  steps: readonly { id: string; label: string; done: boolean }[];
  current: number;
  disabled?: boolean;
  onSelect: (index: number) => void;
}) {
  const menu = useRef<HTMLDetailsElement>(null);
  return <div className="grid gap-2">
    <div className="flex items-center justify-between gap-3">
      <span className="text-xs font-semibold text-muted">Etapa {current + 1} de {steps.length}</span>
      <details ref={menu} className="group relative">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1 rounded-lg px-2 text-xs font-semibold text-primary focus-visible:outline-2 focus-visible:outline-focus [&::-webkit-details-marker]:hidden">
          Ver etapas <ChevronDown size={14} aria-hidden="true" className="group-open:rotate-180" />
        </summary>
        <ol aria-label="Etapas da configuração" className="absolute right-0 z-20 m-0 grid min-w-44 max-w-[calc(100vw-3rem)] list-none gap-1 rounded-xl border border-line bg-surface p-2 shadow-md">
          {steps.map(({ id, label, done }, index) => <li key={id}>
            <button type="button" disabled={disabled} aria-current={index === current ? "step" : undefined} onClick={() => { onSelect(index); if (menu.current) menu.current.open = false; }} className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-3 text-left text-sm font-medium hover:bg-selection focus-visible:outline-2 focus-visible:outline-focus ${index === current ? "bg-selection text-primary" : "text-ink"}`}>
              {label}{done ? <><AnimatedCheck size={15} className="text-primary" /><span className="sr-only"> (concluído)</span></> : null}
            </button>
          </li>)}
        </ol>
      </details>
    </div>
    <div role="progressbar" aria-label="Etapa da configuração" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={current + 1} className="flex gap-1.5">
      {steps.map((step, index) => <span key={step.id} aria-hidden="true" className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
        <span className={`block h-full origin-left rounded-full bg-primary transition-transform duration-500 ease-out motion-reduce:transition-none ${index === current || step.done ? "scale-x-100" : "scale-x-0"}`} />
      </span>)}
    </div>
  </div>;
}

export function OnboardingFrame({ title, description, headingRef, progress, preview, children, onPause, pending }: {
  title: string;
  description: string;
  headingRef?: Ref<HTMLHeadingElement>;
  progress: ReactNode;
  preview: ReactNode;
  children: ReactNode;
  onPause?: () => void;
  pending?: boolean;
}) {
  return <div data-onboarding-focus className="mx-auto grid w-full max-w-xl min-w-0 gap-5 rounded-3xl bg-[radial-gradient(ellipse_80%_45%_at_50%_0%,var(--color-selection)_0%,transparent_72%)] px-1 pb-6 pt-2 sm:px-2 lg:max-w-5xl lg:grid-cols-[minmax(0,1fr)_minmax(280px,36%)] lg:items-start lg:gap-8 lg:rounded-none lg:bg-none lg:px-0 lg:pt-6">
    <section aria-labelledby="onboarding-step-title" className="min-w-0 rounded-2xl border border-line bg-surface p-5 shadow-[0_8px_30px_-16px_rgba(22,59,49,0.16)] sm:p-6 lg:p-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-1">
        <p className="m-0 inline-flex items-center gap-1.5 text-xs font-semibold text-primary"><LockKeyhole size={14} aria-hidden="true" /> Site privado</p>
        <button type="button" disabled={pending} className={`${buttonClasses.ghost.sm} min-h-11 px-2 text-xs font-semibold text-muted`} onClick={onPause}>Continuar depois</button>
      </div>
      {progress}
      <div className="mb-6 mt-6">
        <h1 id="onboarding-step-title" ref={headingRef} tabIndex={-1} className="m-0 scroll-mt-20 font-display text-[1.75rem] font-medium leading-tight text-ink outline-none sm:text-[1.875rem]">{title}</h1>
        <p className="mb-0 mt-2 text-sm leading-6 text-muted">{description}</p>
      </div>
      {children}
    </section>
    {preview}
  </div>;
}
