import type { FormField, ParishForm } from "./forms";

export type FormDraft = Omit<ParishForm, "id" | "responsesCount"> & { id?: string };

export function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export const emptyForm = (): FormDraft => ({
  slug: "",
  title: "",
  description: "",
  status: "open",
  maxResponses: null,
  confirmationMessage: "Sua inscrição foi recebida com sucesso.",
  fields: [{ id: "nome", type: "short_text", label: "Nome completo", required: true }],
});

export type FieldIssue = { id: string; message: string };

export const isChoiceField = (field: Pick<FormField, "type">) =>
  field.type === "single_choice" || field.type === "multiple_choice";

export const newFieldId = () => `campo_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** Limpa o rascunho antes de enviar: apara textos, remove opções vazias ou repetidas. */
export function prepareFields(fields: FormField[]): FormField[] {
  return fields.map(field => {
    const description = field.description?.trim();
    const options = isChoiceField(field)
      ? Array.from(new Set((field.options ?? []).map(option => option.trim()).filter(Boolean)))
      : undefined;
    return { ...field, label: field.label.trim(), description: description || undefined, options };
  });
}

export function findFieldIssue(fields: FormField[]): FieldIssue | null {
  for (const field of fields) {
    if (!field.label) return { id: field.id, message: "Escreva o texto da pergunta." };
    if (isChoiceField(field) && !field.options?.length) return { id: field.id, message: "Adicione pelo menos uma opção." };
  }
  return null;
}
