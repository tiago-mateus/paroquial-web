import type { ReactNode } from "react";

type PageStateProps = {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
  compact?: boolean;
  variant?: "card" | "inline";
};

export function PageState({ title, description, icon, action, className, compact = false, variant = "card" }: PageStateProps) {
  return (
    <div
      className={[
        "px-5 text-center",
        compact ? "py-4" : "py-6",
        variant === "card" ? "rounded-2xl bg-surface" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {icon ? (
        <span aria-hidden="true" className="inline-flex size-8 items-center justify-center text-muted">
          {icon}
        </span>
      ) : null}
      <strong className={icon ? "mt-2 block text-base font-semibold text-ink" : "block text-base font-semibold text-ink"}>
        {title}
      </strong>
      {description ? <p className="mx-auto mt-1 max-w-[26rem] text-sm leading-relaxed text-muted">{description}</p> : null}
      {action ? <div className="mt-3 flex justify-center">{action}</div> : null}
    </div>
  );
}

export function LoadingState({ title = "Carregando…", ...props }: Partial<PageStateProps>) {
  return <div role="status"><PageState {...props} title={title} compact /></div>;
}

export function ErrorState({
  title = "Não foi possível carregar",
  description = "Tente novamente mais tarde.",
  ...props
}: Partial<PageStateProps>) {
  return <div role="alert"><PageState {...props} title={title} description={description} compact /></div>;
}

export function EmptyState(props: PageStateProps) {
  return <PageState {...props} />;
}
