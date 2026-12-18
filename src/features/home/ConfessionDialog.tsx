import { CalendarDays, Clock } from "lucide-react";
import { useState } from "react";
import type { ConfessionScheduleItem } from "../../shared/api/tenants";
import { PublicDialog } from "../../shared/components/PublicDialog";
import { EmptyState } from "../../shared/components/PageState";

type HeaderAction = { label: string; subtitle: string; href?: string };

export function ConfessionAction({ action, schedule, preview = false, appearance = "cover", onPreviewEdit }: {
  action: HeaderAction;
  schedule?: ConfessionScheduleItem[] | null;
  preview?: boolean;
  appearance?: "cover" | "light";
  onPreviewEdit?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const items = (schedule ?? []).map((item) => ({
    dayLabel: item.dayLabel?.trim() ?? "", startTime: item.startTime?.trim() ?? "", endTime: item.endTime?.trim() ?? "",
  })).filter((item) => item.dayLabel && item.startTime && item.endTime);

  return <>
    <button type="button" onClick={() => preview && onPreviewEdit ? onPreviewEdit() : setOpen(true)} className={`flex min-w-0 touch-manipulation items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:-outline-offset-4 ${appearance === "light" ? "border-transparent bg-surface text-ink hover:bg-selection focus-visible:outline-focus" : "border-white/20 bg-black/10 text-white backdrop-blur-[10px] hover:bg-white/10 focus-visible:outline-surface"} ${preview ? "min-h-12" : "min-h-11 sm:min-h-[54px] sm:justify-start sm:px-4"}`}>
      <span className={`inline-flex shrink-0 items-center justify-center ${appearance === "light" ? "text-primary" : "text-white"}`}><Clock size={17} aria-hidden="true" /></span>
      <span className="min-w-0"><span className="block truncate text-sm font-bold leading-5">{action.label}</span><small className={`sr-only sm:not-sr-only sm:block sm:truncate sm:text-xs sm:font-medium sm:leading-4 ${appearance === "light" ? "text-muted" : "text-white"}`}>{action.subtitle}</small></span>
    </button>
    <PublicDialog
      open={open}
      onClose={() => setOpen(false)}
      title="Horários de confissões"
      description="Dias e horários de atendimento dos padres."
      variant="center"
    >
      <div className="px-5 py-4">
        {items.length ? (
          <ul className="m-0 list-none divide-y divide-line overflow-hidden rounded-2xl border border-line bg-canvas/55 p-0">
            {items.map((item, index) => (
              <li
                key={`${item.dayLabel}-${item.startTime}-${index}`}
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3.5"
              >
                <span className="min-w-0 font-bold text-ink">{item.dayLabel}</span>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-selection px-3 py-1 text-sm font-bold tabular-nums text-primary">
                  <Clock size={13} aria-hidden="true" />
                  <span>
                    {item.startTime} às {item.endTime}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={<CalendarDays size={24} />}
            title="Nenhum horário publicado"
            description="Entre em contato com a secretaria para consultar a disponibilidade de confissões."
            variant="inline"
          />
        )}
      </div>
    </PublicDialog>
  </>;
}
