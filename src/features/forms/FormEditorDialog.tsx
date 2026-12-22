import { useId, useState, type Dispatch, type SetStateAction } from "react";
import { fieldClasses } from "../../shared/styles/controls";
import { AdminFormDialog } from "../admin/AdminFormDialog";
import { type FormField, type ParishForm } from "./forms";
import { emptyForm, findFieldIssue, prepareFields, slugify, type FieldIssue, type FormDraft } from "./formDraft";
import { FormQuestionsEditor } from "./FormQuestionsEditor";
import { publicFormPath } from "../../shared/lib/publicParishRoutes";

const FORM_TEMPLATES: ReadonlyArray<{
  key: string;
  label: string;
  title: string;
  description: string;
  fields: FormField[];
}> = [
  {
    key: "catequese",
    label: "Catequese",
    title: "Inscrição para Catequese",
    description: "Preencha os dados para garantir a vaga na turma.",
    fields: [
      { id: "nome", type: "short_text", label: "Nome do catequizando", required: true },
      { id: "responsavel", type: "short_text", label: "Nome do responsável", required: true },
      { id: "whatsapp", type: "phone", label: "WhatsApp para contato", required: true },
      { id: "etapa", type: "single_choice", label: "Etapa", required: true, options: ["Eucaristia", "Crisma", "Adultos"] },
    ],
  },
  {
    key: "retiro",
    label: "Retiro",
    title: "Inscrição para Retiro",
    description: "Confirme sua participação no próximo encontro.",
    fields: [
      { id: "nome", type: "short_text", label: "Nome completo", required: true },
      { id: "whatsapp", type: "phone", label: "WhatsApp", required: true },
      { id: "email", type: "email", label: "E-mail (opcional)", required: false },
      { id: "restricao", type: "long_text", label: "Alguma restrição alimentar ou observação?", required: false },
    ],
  },
  {
    key: "evento",
    label: "Evento",
    title: "Inscrição para Evento",
    description: "Reserve sua participação na atividade da paróquia.",
    fields: [
      { id: "nome", type: "short_text", label: "Nome completo", required: true },
      { id: "whatsapp", type: "phone", label: "WhatsApp", required: true },
      { id: "presenca", type: "boolean", label: "Confirmo minha presença no evento", required: true },
    ],
  },
];

const CUSTOM_KEY = "custom";

type Props = {
  draft: FormDraft;
  setDraft: Dispatch<SetStateAction<FormDraft | null>>;
  tenantSlug: string;
  pending: boolean;
  failed: boolean;
  onClose: () => void;
  onSubmit: (draft: FormDraft) => void;
};

export function FormEditorDialog({ draft, setDraft, tenantSlug, pending, failed, onClose, onSubmit }: Props) {
  const isEdit = Boolean(draft.id);
  const [step, setStep] = useState<"model" | "questions">("model");
  const [templateKey, setTemplateKey] = useState(CUSTOM_KEY);
  const [optionsOpen, setOptionsOpen] = useState(isEdit && Boolean(draft.description || draft.maxResponses));
  const [activeId, setActiveId] = useState<string | null>(null);
  const [issue, setIssue] = useState<FieldIssue | null>(null);
  const modelLabelId = useId();
  const showModel = !isEdit && step === "model";
  const titleMissing = !draft.title.trim();

  const update = (patch: Partial<FormDraft>) => setDraft(current => (current ? { ...current, ...patch } : current));
  const chooseTemplate = (key: string) => {
    const template = FORM_TEMPLATES.find(item => item.key === key);
    setTemplateKey(key);
    setDraft(current => {
      if (!current) return current;
      const typedByUser = Boolean(current.title.trim()) && !FORM_TEMPLATES.some(item => item.title === current.title);
      const title = typedByUser ? current.title : template?.title ?? "";
      return {
        ...current,
        title,
        slug: slugify(title),
        description: template?.description ?? "",
        fields: template ? template.fields.map(field => ({ ...field })) : emptyForm().fields,
      };
    });
  };

  const titleField = (
    <label className="grid gap-1 text-sm font-semibold text-ink">
      Título
      <input
        required
        className={fieldClasses.md}
        value={draft.title}
        onChange={event => {
          const title = event.target.value;
          setDraft(current => (current ? { ...current, title, slug: current.id ? current.slug : slugify(title) } : current));
        }}
        placeholder="Ex.: Inscrição para Catequese"
      />
    </label>
  );

  return (
    <AdminFormDialog
      open
      eyebrow={isEdit ? "Formulário" : `Passo ${showModel ? 1 : 2} de 2 · ${showModel ? "Modelo" : "Perguntas"}`}
      title={isEdit ? "Editar formulário" : "Novo formulário"}
      submitLabel={isEdit ? "Salvar alterações" : showModel ? "Continuar" : "Criar formulário"}
      contentKey={isEdit ? "edit" : step}
      dirty={!titleMissing}
      pending={pending}
      submitDisabled={titleMissing}
      submitHint={showModel ? "Informe o título para continuar." : "Informe o título do formulário."}
      onBack={!isEdit && step === "questions" ? () => setStep("model") : undefined}
      onClose={onClose}
      onSubmit={event => {
        event.preventDefault();
        if (showModel) {
          setActiveId(draft.fields.length === 1 ? draft.fields[0].id : null);
          setStep("questions");
          return;
        }
        const fields = prepareFields(draft.fields);
        const problem = findFieldIssue(fields);
        if (problem) {
          setIssue(problem);
          setActiveId(problem.id);
          return;
        }
        onSubmit({ ...draft, fields, slug: draft.slug.trim() || slugify(draft.title) });
      }}
    >
      {showModel ? (
        <div className="grid gap-5">
          <div className="grid gap-2">
            <span id={modelLabelId} className="text-sm font-semibold text-ink">Como você quer começar?</span>
            <div role="radiogroup" aria-labelledby={modelLabelId} className="grid grid-cols-2 gap-2">
              {[...FORM_TEMPLATES, { key: CUSTOM_KEY, label: "Personalizado", fields: [] as FormField[] }].map(option => {
                const selected = templateKey === option.key;
                return (
                  <button
                    key={option.key}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => chooseTemplate(option.key)}
                    className={`grid min-h-16 content-center gap-0.5 rounded-xl border px-3 py-2 text-left transition-colors motion-reduce:transition-none ${
                      selected ? "border-primary bg-selection text-primary" : "border-line bg-surface text-ink hover:border-muted"
                    }`}
                  >
                    <span className="text-[15px] font-semibold">{option.label}</span>
                    <span className="text-xs text-muted">
                      {option.key === CUSTOM_KEY ? "Monte as perguntas do zero" : `${option.fields.length} perguntas prontas`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          {titleField}
        </div>
      ) : (
        <div className="grid gap-5">
          {isEdit ? (
            <>
              {titleField}
              <label className="grid gap-1 text-sm font-semibold text-ink">
                Status
                <select
                  className={fieldClasses.md}
                  value={draft.status}
                  onChange={event => update({ status: event.target.value as ParishForm["status"] })}
                >
                  <option value="open">Aberto</option>
                  <option value="draft">Rascunho</option>
                  <option value="closed">Encerrado</option>
                </select>
              </label>
            </>
          ) : (
            <p className="m-0 text-sm text-muted">
              Formulário: <strong className="text-ink">{draft.title}</strong>
            </p>
          )}

          <FormQuestionsEditor
            fields={draft.fields}
            onChange={fields => {
              update({ fields });
              if (issue) setIssue(null);
            }}
            activeId={activeId}
            onActivate={setActiveId}
            issue={issue}
          />

          <details
            open={optionsOpen}
            onToggle={event => setOptionsOpen(event.currentTarget.open)}
            className="border-t border-line pt-2 text-sm text-muted"
          >
            <summary className="min-h-11 cursor-pointer py-3 font-semibold text-ink">
              Opções do formulário <span className="font-normal text-muted">(opcional)</span>
            </summary>
            <div className="grid gap-4 pb-2">
              <label className="grid gap-1 text-sm font-semibold text-ink">
                Descrição
                <textarea
                  rows={3}
                  className={fieldClasses.md}
                  value={draft.description ?? ""}
                  onChange={event => update({ description: event.target.value })}
                />
              </label>
              <label className="grid gap-1 text-sm font-semibold text-ink">
                Limite de vagas
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  className={fieldClasses.md}
                  value={draft.maxResponses ?? ""}
                  onChange={event => update({ maxResponses: event.target.value ? Number(event.target.value) : null })}
                  placeholder="Sem limite"
                />
              </label>
              <label className="grid gap-1 text-sm font-semibold text-ink">
                Link curto
                <input
                  className={fieldClasses.md}
                  value={draft.slug}
                  onChange={event => update({ slug: slugify(event.target.value) })}
                  placeholder="catequese-2027"
                />
                <span className="text-xs font-normal text-muted [overflow-wrap:anywhere]">
                  {publicFormPath(tenantSlug, draft.slug || slugify(draft.title) || "…")}
                </span>
              </label>
            </div>
          </details>
        </div>
      )}

      {failed ? (
        <p role="alert" className="m-0 mt-4 text-sm font-semibold text-danger">
          Não foi possível salvar o formulário. Confira os campos.
        </p>
      ) : null}
    </AdminFormDialog>
  );
}
