import { ArrowUpDown } from "lucide-react";
import { buttonClasses } from "../../shared/styles/controls";
import { AdminCreateAction } from "./AdminCreateAction";

type SiteCollectionToolbarProps = {
  status: string;
  createLabel: string;
  ready: boolean;
  busy: boolean;
  modalOpen: boolean;
  canReorder: boolean;
  reordering: boolean;
  orderChanged: boolean;
  onCreate: () => void;
  onReorder: () => void;
  onCancel: () => void;
  onConfirm: () => void;
};

export function SiteCollectionToolbar({
  status, createLabel, ready, busy, modalOpen, canReorder, reordering, orderChanged,
  onCreate, onReorder, onCancel, onConfirm,
}: SiteCollectionToolbarProps) {
  return <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
    <p role="status" className="m-0 text-sm text-muted">{status}</p>
    <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
      {reordering ? <>
        <button type="button" disabled={busy} className={buttonClasses.ghost.md} onClick={onCancel}>Cancelar</button>
        <button type="button" disabled={busy || !orderChanged} className={buttonClasses.primary.md} onClick={onConfirm}>Concluir</button>
      </> : <>
        {canReorder ? <button type="button" disabled={busy} className={buttonClasses.ghost.md} onClick={onReorder}>
          <ArrowUpDown size={17} aria-hidden="true" />Reordenar
        </button> : null}
        <AdminCreateAction showMobileLabel label={createLabel} visible={ready} mobileHidden={modalOpen} disabled={busy} onClick={onCreate} />
      </>}
    </div>
  </div>;
}
