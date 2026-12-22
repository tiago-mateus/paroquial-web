import { apiFetch } from "../../shared/api/http";

export type FormFieldType =
  | "short_text"
  | "long_text"
  | "email"
  | "phone"
  | "single_choice"
  | "multiple_choice"
  | "boolean";

export type FormField = {
  id: string;
  type: FormFieldType;
  label: string;
  description?: string;
  required: boolean;
  options?: string[];
};

export type ParishForm = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  status: "draft" | "open" | "closed";
  maxResponses: number | null;
  confirmationMessage: string | null;
  fields: FormField[];
  responsesCount: number;
  parishName?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type FormResponseRow = {
  id: string;
  answers: Record<string, unknown>;
  submittedAt: string;
};

export const FORM_FIELD_LABELS: Record<FormFieldType, string> = {
  short_text: "Resposta curta",
  long_text: "Parágrafo",
  email: "E-mail",
  phone: "Telefone / WhatsApp",
  single_choice: "Escolha única",
  multiple_choice: "Caixas de seleção",
  boolean: "Confirmação (marcar)",
};

export function listAdminForms(slug: string) {
  return apiFetch<ParishForm[]>(`/api/v1/admin/tenants/${encodeURIComponent(slug)}/forms`);
}

export function createAdminForm(slug: string, body: Omit<ParishForm, "id" | "responsesCount">) {
  return apiFetch<ParishForm>(`/api/v1/admin/tenants/${encodeURIComponent(slug)}/forms`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function updateAdminForm(slug: string, formId: string, body: Omit<ParishForm, "id" | "responsesCount">) {
  return apiFetch<ParishForm>(`/api/v1/admin/tenants/${encodeURIComponent(slug)}/forms/${encodeURIComponent(formId)}`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

export function deleteAdminForm(slug: string, formId: string) {
  return apiFetch<{ ok: true }>(`/api/v1/admin/tenants/${encodeURIComponent(slug)}/forms/${encodeURIComponent(formId)}`, {
    method: "DELETE",
  });
}

export function listFormResponses(slug: string, formId: string) {
  return apiFetch<{ form: { id: string; title: string; fields: FormField[] }; responses: FormResponseRow[] }>(
    `/api/v1/admin/tenants/${encodeURIComponent(slug)}/forms/${encodeURIComponent(formId)}/responses`,
  );
}

export function getPublicForm(slug: string, formSlug: string) {
  return apiFetch<ParishForm>(
    `/api/v1/tenants/${encodeURIComponent(slug)}/forms/${encodeURIComponent(formSlug)}`,
  );
}

export function submitPublicForm(slug: string, formSlug: string, answers: Record<string, unknown>) {
  return apiFetch<{ id: string; confirmationMessage: string }>(
    `/api/v1/tenants/${encodeURIComponent(slug)}/forms/${encodeURIComponent(formSlug)}/responses`,
    {
      method: "POST",
      body: JSON.stringify({ answers }),
    },
  );
}

export function formCsvUrl(slug: string, formId: string) {
  return `/api/v1/admin/tenants/${encodeURIComponent(slug)}/forms/${encodeURIComponent(formId)}/responses.csv`;
}
