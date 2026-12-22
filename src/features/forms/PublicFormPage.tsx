import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { PageState } from "../../shared/components/PageState";
import { publicParishPath } from "../../shared/lib/publicParishRoutes";
import { buttonClasses, fieldClasses } from "../../shared/styles/controls";
import { getPublicForm, submitPublicForm, type FormField } from "./forms";

export default function PublicFormPage() {
  const { tenantSlug = "", formSlug = "" } = useParams();
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [confirmation, setConfirmation] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["public-form", tenantSlug, formSlug],
    queryFn: () => getPublicForm(tenantSlug, formSlug),
    enabled: Boolean(tenantSlug && formSlug),
    retry: false,
  });

  const submit = useMutation({
    mutationFn: () => submitPublicForm(tenantSlug, formSlug, answers),
    onSuccess: (result) => {
      setFieldErrors({});
      setConfirmation(result.confirmationMessage);
    },
    onError: (error) => {
      if (error && typeof error === "object" && "fields" in error && error.fields && typeof error.fields === "object") {
        const next: Record<string, string> = {};
        for (const [key, value] of Object.entries(error.fields as Record<string, unknown>)) {
          next[key] = Array.isArray(value) ? String(value[0] ?? "") : String(value ?? "");
        }
        setFieldErrors(next);
      }
    },
  });

  if (query.isPending) {
    return (
      <main className="mx-auto grid max-w-2xl gap-4 px-4 py-8">
        <div className="h-8 w-48 rounded-lg bg-surface motion-safe:animate-pulse" />
        <div className="h-44 rounded-2xl bg-surface motion-safe:animate-pulse" />
      </main>
    );
  }

  if (query.isError || !query.data) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-8">
        <PageState
          title="Formulário não encontrado"
          description="Confira o link recebido ou volte à página inicial da paróquia."
          action={
            <Link to={publicParishPath("home", tenantSlug)} className={buttonClasses.secondary.md}>
              Voltar para Início
            </Link>
          }
        />
      </main>
    );
  }

  const form = query.data;
  const full = form.maxResponses !== null && form.responsesCount >= form.maxResponses;

  if (confirmation) {
    return (
      <main className="mx-auto grid max-w-xl gap-5 px-4 py-12 text-center">
        <CheckCircle2 size={44} className="mx-auto text-success" aria-hidden="true" />
        <h1 className="m-0 font-display text-3xl font-medium text-ink">Inscrição confirmada</h1>
        <p className="m-0 text-base leading-7 text-muted">{confirmation}</p>
        <Link to={publicParishPath("home", tenantSlug)} className={`${buttonClasses.primary.md} mx-auto`}>
          Voltar para a paróquia
        </Link>
      </main>
    );
  }

  const setField = (id: string, value: unknown) => {
    setAnswers(current => ({ ...current, [id]: value }));
    if (fieldErrors[id]) {
      setFieldErrors(current => {
        const next = { ...current };
        delete next[id];
        return next;
      });
    }
  };

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    submit.mutate();
  }

  return (
    <main className="mx-auto grid min-w-0 max-w-2xl gap-5 px-4 py-6 sm:px-6 sm:py-10">
      <title>{`${form.title} · ${form.parishName ?? "Paroquial"}`}</title>
      <header className="grid gap-2">
        <Link
          to={publicParishPath("home", tenantSlug)}
          className="inline-flex min-h-10 w-fit items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          {form.parishName ?? "Voltar para Início"}
        </Link>
        <h1 className="m-0 font-display text-3xl font-medium leading-tight text-ink sm:text-4xl">{form.title}</h1>
        {form.description ? <p className="m-0 text-base leading-7 text-muted">{form.description}</p> : null}
      </header>

      {form.status !== "open" ? (
        <PageState
          title="Inscrições encerradas"
          description="Este formulário não está aceitando respostas no momento."
        />
      ) : full ? (
        <PageState
          title="Vagas preenchidas"
          description="Todas as vagas disponíveis para este formulário já foram preenchidas."
        />
      ) : (
        <form onSubmit={handleSubmit} className="grid gap-5 rounded-2xl border border-line bg-surface p-5 sm:p-6">
          {form.fields.map((field: FormField) => {
            const error = fieldErrors[field.id];
            const value = answers[field.id];
            return (
              <div key={field.id} className="grid gap-1.5">
                {field.type === "boolean" ? (
                  <label className="flex items-start gap-3 text-sm font-semibold text-ink">
                    <input
                      type="checkbox"
                      className="mt-0.5 size-5 shrink-0 accent-primary"
                      checked={Boolean(value)}
                      onChange={event => setField(field.id, event.target.checked)}
                    />
                    <span>
                      {field.label}
                      {field.required ? <span className="text-danger"> *</span> : null}
                      {field.description ? <span className="block text-xs font-normal text-muted">{field.description}</span> : null}
                    </span>
                  </label>
                ) : (
                  <>
                    <label htmlFor={`field-${field.id}`} className="text-sm font-semibold text-ink">
                      {field.label}
                      {field.required ? <span className="text-danger"> *</span> : null}
                    </label>
                    {field.description ? <p className="m-0 text-xs text-muted">{field.description}</p> : null}

                    {field.type === "long_text" ? (
                      <textarea
                        id={`field-${field.id}`}
                        rows={4}
                        className={fieldClasses.lg}
                        required={field.required}
                        value={typeof value === "string" ? value : ""}
                        onChange={event => setField(field.id, event.target.value)}
                      />
                    ) : field.type === "single_choice" ? (
                      <div className="grid gap-2 pt-1">
                        {(field.options ?? []).map(option => (
                          <label key={option} className="flex min-h-10 items-center gap-2.5 rounded-xl border border-line px-3 text-sm text-ink">
                            <input
                              type="radio"
                              name={field.id}
                              className="size-4 accent-primary"
                              checked={value === option}
                              onChange={() => setField(field.id, option)}
                            />
                            <span>{option}</span>
                          </label>
                        ))}
                      </div>
                    ) : field.type === "multiple_choice" ? (
                      <div className="grid gap-2 pt-1">
                        {(field.options ?? []).map(option => {
                          const list = Array.isArray(value) ? value : [];
                          const checked = list.includes(option);
                          return (
                            <label key={option} className="flex min-h-10 items-center gap-2.5 rounded-xl border border-line px-3 text-sm text-ink">
                              <input
                                type="checkbox"
                                className="size-4 accent-primary"
                                checked={checked}
                                onChange={event => {
                                  const next = event.target.checked
                                    ? [...list, option]
                                    : list.filter(item => item !== option);
                                  setField(field.id, next);
                                }}
                              />
                              <span>{option}</span>
                            </label>
                          );
                        })}
                      </div>
                    ) : (
                      <input
                        id={`field-${field.id}`}
                        type={field.type === "email" ? "email" : field.type === "phone" ? "tel" : "text"}
                        className={fieldClasses.lg}
                        required={field.required}
                        value={typeof value === "string" ? value : ""}
                        onChange={event => setField(field.id, event.target.value)}
                      />
                    )}
                  </>
                )}
                {error ? <p role="alert" className="m-0 text-xs font-semibold text-danger">{error}</p> : null}
              </div>
            );
          })}

          {submit.isError && Object.keys(fieldErrors).length === 0 ? (
            <p role="alert" className="m-0 text-sm font-semibold text-danger">
              Não foi possível enviar sua resposta. Tente novamente.
            </p>
          ) : null}

          <button type="submit" disabled={submit.isPending} className={`${buttonClasses.primary.lg} w-full`}>
            {submit.isPending ? "Enviando…" : "Enviar inscrição"}
          </button>
        </form>
      )}
    </main>
  );
}
