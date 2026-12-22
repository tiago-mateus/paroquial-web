import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ClipboardList, Copy, Download, ExternalLink, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";
import { buttonClasses } from "../../shared/styles/controls";
import { AdminConfirmDialog } from "../admin/AdminConfirmDialog";
import { AdminCreateAction } from "../admin/AdminCreateAction";
import { AdminPage, AdminPageContent } from "../admin/AdminPage";
import { AdminSectionTabs } from "../admin/AdminSectionTabs";
import { AdminErrorState, AdminLoadingState } from "../admin/AdminStates";
import { useCommercialStatus } from "../admin/dashboard/useCommercialStatus";
import {
  createAdminForm,
  deleteAdminForm,
  formCsvUrl,
  listAdminForms,
  listFormResponses,
  updateAdminForm,
  type ParishForm,
} from "./forms";
import { publicFormPath } from "../../shared/lib/publicParishRoutes";
import { emptyForm, type FormDraft } from "./formDraft";
import { FormEditorDialog } from "./FormEditorDialog";

export default function AdminFormsPage() {
  const { tenantSlug = "" } = useParams();
  const client = useQueryClient();
  const commercial = useCommercialStatus(tenantSlug);
  const blocked = commercial.data?.plan === "free";

  const [editing, setEditing] = useState<FormDraft | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ParishForm | null>(null);
  const [viewingResponsesId, setViewingResponsesId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const formsQuery = useQuery({
    queryKey: ["admin", "forms", tenantSlug],
    queryFn: () => listAdminForms(tenantSlug),
    enabled: Boolean(tenantSlug),
    retry: false,
  });

  const responsesQuery = useQuery({
    queryKey: ["admin", "forms", tenantSlug, viewingResponsesId, "responses"],
    queryFn: () => listFormResponses(tenantSlug, viewingResponsesId!),
    enabled: Boolean(tenantSlug && viewingResponsesId),
    retry: false,
  });

  const saveMutation = useMutation({
    mutationFn: (draft: FormDraft) => {
      const payload = {
        slug: draft.slug,
        title: draft.title,
        description: draft.description,
        status: draft.status,
        maxResponses: draft.maxResponses,
        confirmationMessage: draft.confirmationMessage,
        fields: draft.fields,
      };
      return draft.id ? updateAdminForm(tenantSlug, draft.id, payload) : createAdminForm(tenantSlug, payload);
    },
    onSuccess: async () => {
      setEditing(null);
      await client.invalidateQueries({ queryKey: ["admin", "forms", tenantSlug] });
      toast.success("Formulário salvo");
    },
  });

  const removeMutation = useMutation({
    mutationFn: (id: string) => deleteAdminForm(tenantSlug, id),
    onSuccess: async () => {
      setDeleteTarget(null);
      await client.invalidateQueries({ queryKey: ["admin", "forms", tenantSlug] });
      toast.success("Formulário removido");
    },
  });

  const copyLink = async (form: ParishForm) => {
    const url = `${window.location.origin}${publicFormPath(tenantSlug, form.slug)}`;
    await navigator.clipboard.writeText(url);
    setCopiedId(form.id);
    toast.success("Link copiado");
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <AdminPage className="bg-canvas max-w-full overflow-x-clip" header={<AdminSectionTabs compact />}>
      <h1 className="sr-only">Formulários</h1>
      <AdminPageContent width="wide" className="max-w-none gap-4 px-3 pt-3 pb-20 sm:px-6 sm:pt-5 lg:pb-8 xl:px-8">
        <div className="mx-auto grid w-full max-w-4xl gap-4">
          {blocked ? (
            <div className="grid gap-3 rounded-2xl border border-primary/25 bg-selection/40 p-5 sm:flex sm:items-center sm:justify-between">
              <div className="min-w-0">
                <strong className="block font-display text-lg font-medium text-ink">
                  Formulários de inscrição · Plano Essencial
                </strong>
                <p className="m-0 mt-1 text-sm text-muted">
                  Crie formulários estilo Google Forms para catequese, retiros e eventos com exportação CSV.
                </p>
              </div>
              <Link to={`/${tenantSlug}/admin/assinatura`} className={`${buttonClasses.primary.md} shrink-0`}>
                Conhecer o Essencial
              </Link>
            </div>
          ) : (
            <div className="flex justify-end empty:hidden">
              <AdminCreateAction
                label="Novo Formulário"
                showMobileLabel
                onClick={() => {
                  setViewingResponsesId(null);
                  setEditing(emptyForm());
                }}
              />
            </div>
          )}

          {editing ? (
            <FormEditorDialog
              key={editing.id ?? "new"}
              draft={editing}
              setDraft={setEditing}
              tenantSlug={tenantSlug}
              pending={saveMutation.isPending}
              failed={saveMutation.isError}
              onClose={() => {
                saveMutation.reset();
                setEditing(null);
              }}
              onSubmit={draft => saveMutation.mutate(draft)}
            />
          ) : null}

          {deleteTarget ? (
            <AdminConfirmDialog
              open
              title="Excluir formulário?"
              description={`“${deleteTarget.title}” e todas as respostas enviadas serão removidos.`}
              confirmLabel="Excluir formulário"
              pending={removeMutation.isPending}
              onClose={() => setDeleteTarget(null)}
              onConfirm={() => removeMutation.mutate(deleteTarget.id)}
            />
          ) : null}

          {viewingResponsesId ? (
            <div className="grid gap-3 rounded-2xl border border-line bg-surface p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="m-0 font-display text-xl font-medium text-ink">
                  {responsesQuery.data?.form.title ?? "Respostas"}
                </h3>
                <div className="flex items-center gap-2">
                  <a href={formCsvUrl(tenantSlug, viewingResponsesId)} className={buttonClasses.secondary.sm}>
                    <Download size={14} aria-hidden="true" /> Exportar CSV
                  </a>
                  <button type="button" className={buttonClasses.ghost.sm} onClick={() => setViewingResponsesId(null)}>
                    Fechar
                  </button>
                </div>
              </div>
              {responsesQuery.isPending ? (
                <AdminLoadingState label="Carregando respostas…" variant="list" />
              ) : !responsesQuery.data?.responses.length ? (
                <p className="m-0 text-sm text-muted">Nenhuma resposta enviada ainda.</p>
              ) : (
                <div className="grid gap-2">
                  {responsesQuery.data.responses.map(row => (
                    <div key={row.id} className="grid gap-1 rounded-xl border border-line bg-canvas/40 p-3 text-sm">
                      <span className="text-xs text-muted">
                        {new Date(row.submittedAt).toLocaleString("pt-BR")}
                      </span>
                      {responsesQuery.data.form.fields.map(field => {
                        const raw = row.answers[field.id];
                        const formatted = Array.isArray(raw) ? raw.join(", ") : typeof raw === "boolean" ? (raw ? "Sim" : "Não") : String(raw ?? "—");
                        return (
                          <div key={field.id} className="flex flex-wrap gap-1.5">
                            <strong className="text-ink">{field.label}:</strong>
                            <span className="text-muted">{formatted}</span>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}

          {formsQuery.isPending ? (
            <AdminLoadingState label="Carregando formulários…" variant="list" />
          ) : formsQuery.isError ? (
            <AdminErrorState title="Não foi possível carregar os formulários" onRetry={() => void formsQuery.refetch()} />
          ) : !formsQuery.data.length ? (
            <div className="grid place-items-center gap-2 rounded-2xl border border-line bg-surface p-8 text-center">
              <ClipboardList size={28} className="text-muted" aria-hidden="true" />
              <p className="m-0 font-semibold text-ink">Nenhum formulário criado</p>
              <p className="m-0 text-sm text-muted">Crie seu primeiro formulário de inscrição para compartilhar com a comunidade.</p>
            </div>
          ) : (
            <div className="grid gap-3">
              {formsQuery.data.map(form => (
                <article key={form.id} className="grid gap-3 rounded-2xl border border-line bg-surface p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="font-display text-lg font-medium text-ink">{form.title}</strong>
                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          form.status === "open" ? "bg-selection text-primary" : "bg-canvas text-muted"
                        }`}>
                          {form.status === "open" ? "Aberto" : form.status === "closed" ? "Encerrado" : "Rascunho"}
                        </span>
                      </div>
                      <p className="m-0 mt-0.5 text-xs text-muted tabular-nums">
                        {form.responsesCount} {form.responsesCount === 1 ? "resposta" : "respostas"}
                        {form.maxResponses ? ` de ${form.maxResponses}` : ""} · {publicFormPath(tenantSlug, form.slug)}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className={buttonClasses.secondary.sm} onClick={() => setViewingResponsesId(form.id)}>
                      Ver respostas
                    </button>
                    <button type="button" className={buttonClasses.secondary.sm} onClick={() => setEditing(form)}>
                      Editar
                    </button>
                    <button type="button" className={buttonClasses.ghost.sm} onClick={() => void copyLink(form)}>
                      {copiedId === form.id ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                      Copiar link
                    </button>
                    <a
                      href={publicFormPath(tenantSlug, form.slug)}
                      target="_blank"
                      rel="noreferrer"
                      className={buttonClasses.ghost.sm}
                    >
                      <ExternalLink size={14} aria-hidden="true" />
                      Abrir
                    </a>
                    <button
                      type="button"
                      className={`${buttonClasses.ghost.sm} text-danger`}
                      onClick={() => setDeleteTarget(form)}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                      Excluir
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </AdminPageContent>
    </AdminPage>
  );
}
