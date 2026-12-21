import { toast } from "sonner";
import { useAdminDraft } from "./useAdminDraft";
import { updateTenantFields } from "./updateTenantFields";
import { AdminSaveBar } from "./AdminSaveBar";
import { DiscardChangesDialog, UnsavedChanges } from "./UnsavedChanges";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { getTenantChurches } from "../../shared/api/churches";
import { BRAZIL_STATES } from "../../shared/api/ibgeLocations";
import { getTenant, type Tenant, type UpdateTenantRequest } from "../../shared/api/tenants";
import { formatBrazilianPhone, isValidBrazilianPhone } from "../../shared/lib/phone";
import { fieldClassName, fieldErrorClassName, labelClassName } from "./AdminFormStyles";
import { AdminFormSection, AdminPage, AdminPageContent, AdminSurface } from "./AdminPage";
import { AdminSectionTabs } from "./AdminSectionTabs";
import { AdminErrorState, AdminLoadingState } from "./AdminStates";

const emptyForm: UpdateTenantRequest = {
  name: "",
  contato: "",
  telefone: "",
  endereco: "",
  cidade: "",
  estado: "",
  homeHeader: { imageUrl: "", imageOpacity: 0.5 },
  homeActions: {
    secretaria: { label: "Secretaria", subtitle: "Falar no WhatsApp" },
    confissoes: { label: "Confissões", subtitle: "Ver horários" },
  },
  confessionSchedule: [],
};

export function AdminParishPage() {
  const { tenantSlug = "" } = useParams();
  const [params] = useSearchParams();
  const field = params.get("field");
  const formRef = useRef<HTMLFormElement>(null);
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["tenant", tenantSlug],
    queryFn: () => getTenant(tenantSlug),
    enabled: Boolean(tenantSlug),
    refetchOnWindowFocus: false,
  });
  const churchesQuery = useQuery({
    queryKey: ["churches", tenantSlug],
    queryFn: () => getTenantChurches(tenantSlug),
    enabled: Boolean(tenantSlug),
    retry: false,
  });
  const hasMatriz = Boolean(churchesQuery.data?.some((church) => church.tipo === "matriz"));

  useEffect(() => {
    if (!query.isSuccess || (field !== "telefone" && field !== "endereco")) return;
    const input = formRef.current?.querySelector<HTMLInputElement>(`[name="${field}"]`);
    input?.scrollIntoView?.({ block: "center" });
    input?.focus({ preventScroll: true });
  }, [field, query.isSuccess]);

  const serverForm = useMemo(() => (query.data ? parishForm(query.data) : undefined), [query.data]);
  const { value: form, setValue: setForm, dirty, commit } = useAdminDraft(emptyForm, serverForm);
  const [saved, setSaved] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const mutation = useMutation({
    mutationFn: (input: UpdateTenantRequest) =>
      updateTenantFields(tenantSlug, {
        name: input.name,
        contato: input.contato,
        telefone: input.telefone,
        endereco: input.endereco,
        cidade: input.cidade,
        estado: input.estado,
      }),
    onSuccess: async (tenant) => {
      commit(parishForm(tenant));
      await queryClient.invalidateQueries({ queryKey: ["tenant", tenantSlug] });
      setSaved(true);
      toast.success("Dados da paróquia atualizados");
    },
  });

  const nameError = !form.name.trim() ? "Informe o nome da paróquia." : undefined;
  const phoneError =
    form.telefone && !isValidBrazilianPhone(form.telefone) ? "Informe um telefone com DDD válido." : undefined;
  const emailError =
    form.contato?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contato.trim())
      ? "Informe um e-mail válido."
      : undefined;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!phoneError && !nameError && !emailError && dirty && !mutation.isPending) mutation.mutate(form);
  };

  const header = (
    <>
      <AdminSectionTabs compact />
      <h1 className="sr-only">Dados e contato</h1>
    </>
  );

  if (query.isLoading) {
    return (
      <AdminPage header={header}>
        <AdminPageContent width="narrow">
          <AdminLoadingState label="Carregando dados da paróquia…" variant="form" />
        </AdminPageContent>
      </AdminPage>
    );
  }

  if (query.isError) {
    return (
      <AdminPage header={header}>
        <AdminPageContent width="narrow">
          <AdminErrorState title="Não foi possível carregar a paróquia" onRetry={() => void query.refetch()} />
        </AdminPageContent>
      </AdminPage>
    );
  }

  const currentUf = (form.estado ?? "").trim().toUpperCase();
  const hasCustomUf = Boolean(currentUf) && !BRAZIL_STATES.some((state) => state.uf === currentUf);

  return (
    <AdminPage header={header}>
      <UnsavedChanges dirty={dirty} />
      <AdminPageContent className="admin-save-content">
        <form ref={formRef} noValidate onChange={() => setSaved(false)} onSubmit={submit}>
          <fieldset disabled={mutation.isPending} className="m-0 min-w-0 border-0 p-0">
            <AdminSurface className="divide-y divide-line/60">
              <AdminFormSection title="Contato" description="Usado no botão Secretaria do site público">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className={labelClassName}>
                    Telefone ou WhatsApp <span className="font-normal text-muted">(opcional)</span>
                    <input
                      name="telefone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="(00) 00000-0000"
                      value={form.telefone ?? ""}
                      onChange={(event) => setForm({ ...form, telefone: formatBrazilianPhone(event.target.value) })}
                      aria-invalid={Boolean(phoneError)}
                      aria-describedby={phoneError ? "parish-phone-error" : undefined}
                      className={fieldClassName}
                    />
                    {phoneError ? <span id="parish-phone-error" className={fieldErrorClassName}>{phoneError}</span> : null}
                  </label>
                  <label className={labelClassName}>
                    E-mail <span className="font-normal text-muted">(opcional)</span>
                    <input
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      placeholder="secretaria@suaparoquia.org.br"
                      value={form.contato ?? ""}
                      onChange={(event) => setForm({ ...form, contato: event.target.value })}
                      aria-invalid={Boolean(emailError)}
                      aria-describedby={emailError ? "parish-email-error" : undefined}
                      className={fieldClassName}
                    />
                    {emailError ? <span id="parish-email-error" className={fieldErrorClassName}>{emailError}</span> : null}
                  </label>
                </div>
              </AdminFormSection>
              <AdminFormSection title="Identificação" description="Nome e localização exibidos aos fiéis">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className={`${labelClassName} sm:col-span-2`}>
                    Nome oficial
                    <input
                      required
                      value={form.name}
                      onChange={(event) => setForm({ ...form, name: event.target.value })}
                      aria-invalid={Boolean(nameError)}
                      aria-describedby={nameError ? "parish-name-error" : undefined}
                      className={fieldClassName}
                    />
                    {nameError ? <span id="parish-name-error" className={fieldErrorClassName}>{nameError}</span> : null}
                  </label>
                  <label className={labelClassName}>
                    Cidade <span className="font-normal text-muted">(opcional)</span>
                    <input
                      value={form.cidade ?? ""}
                      onChange={(event) => setForm({ ...form, cidade: event.target.value })}
                      className={fieldClassName}
                    />
                  </label>
                  <label className={labelClassName}>
                    Estado (UF) <span className="font-normal text-muted">(opcional)</span>
                    <select
                      value={currentUf}
                      onChange={(event) => setForm({ ...form, estado: event.target.value })}
                      className={fieldClassName}
                    >
                      <option value="">Selecionar estado</option>
                      {hasCustomUf ? <option value={currentUf}>{currentUf}</option> : null}
                      {BRAZIL_STATES.map((state) => (
                        <option key={state.uf} value={state.uf}>
                          {state.uf} — {state.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  {hasMatriz ? (
                    <details className="sm:col-span-2 text-sm text-muted">
                      <summary className="min-h-11 cursor-pointer py-2 font-semibold text-ink">
                        Detalhes opcionais <span className="font-normal text-muted">(endereço da secretaria)</span>
                      </summary>
                      <label className={`${labelClassName} pb-1 pt-2`}>
                        Endereço <span className="font-normal text-muted">(opcional)</span>
                        <input
                          name="endereco"
                          value={form.endereco ?? ""}
                          onChange={(event) => setForm({ ...form, endereco: event.target.value })}
                          className={fieldClassName}
                        />
                      </label>
                    </details>
                  ) : (
                    <label className={`${labelClassName} sm:col-span-2`}>
                      Endereço <span className="font-normal text-muted">(opcional)</span>
                      <input
                        name="endereco"
                        value={form.endereco ?? ""}
                        onChange={(event) => setForm({ ...form, endereco: event.target.value })}
                        className={fieldClassName}
                      />
                    </label>
                  )}
                </div>
              </AdminFormSection>
              <AdminSaveBar
                dirty={dirty}
                pending={mutation.isPending}
                invalid={Boolean(phoneError || nameError || emailError)}
                saved={saved}
                error={mutation.error}
                onDiscard={() => setConfirmDiscard(true)}
              />
            </AdminSurface>
          </fieldset>
        </form>
        {confirmDiscard ? (
          <DiscardChangesDialog
            confirmLabel="Descartar alterações"
            description="Seu rascunho será substituído pelos dados salvos."
            onStay={() => setConfirmDiscard(false)}
            onLeave={() => {
              if (serverForm) commit(serverForm);
              setSaved(false);
              mutation.reset();
              setConfirmDiscard(false);
            }}
          />
        ) : null}
      </AdminPageContent>
    </AdminPage>
  );
}

function parishForm(tenant: Tenant): UpdateTenantRequest {
  return {
    name: tenant.name,
    contato: tenant.contato ?? "",
    telefone: tenant.telefone ?? "",
    endereco: tenant.endereco ?? "",
    cidade: tenant.cidade ?? "",
    estado: tenant.estado ?? "",
    homeHeader: tenant.homeHeader ?? emptyForm.homeHeader,
    homeActions: tenant.homeActions ?? emptyForm.homeActions,
    confessionSchedule: tenant.confessionSchedule ?? [],
  };
}
