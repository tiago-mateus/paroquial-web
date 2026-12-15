import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, Heart, MoreHorizontal, Plus } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { PageState } from "../../shared/components/PageState";
import { usePublicTenant } from "../../shared/hooks/usePublicTenant";
import { publicParishPath } from "../../shared/lib/publicParishRoutes";
import { buttonClasses as buttons, fieldClasses } from "../../shared/styles/controls";
import { AdminFormDialog } from "../admin/AdminFormDialog";
import { community, failure, type Intention } from "./community";
import { Feed } from "./Feed";

export default function CommunityPage() {
  const { tenantSlug = "" } = useParams();
  const tenant = usePublicTenant(tenantSlug);
  return (
    <main className="mx-auto grid max-w-2xl gap-4 px-5 pb-10 pt-3 sm:gap-6 sm:px-6">
      <meta name="robots" content="noindex,nofollow" />
      <title>{`Comunidade · ${tenant.data?.name ?? "Paroquial"}`}</title>
      <Link
        className="inline-flex min-h-11 items-center gap-2 justify-self-start text-sm font-semibold text-primary"
        to={publicParishPath("home", tenantSlug)}
      >
        <ChevronLeft size={18} aria-hidden="true" />
        {tenant.data?.name || "Início"}
      </Link>
      {tenant.isPending ? (
        <p role="status">Carregando comunidade…</p>
      ) : tenant.isError ? (
        <PageState
          title="Não foi possível carregar a paróquia"
          action={
            <button className={buttons.secondary.md} onClick={() => void tenant.refetch()}>
              Tentar novamente
            </button>
          }
        />
      ) : tenant.data.communityEnabled ? (
        <Wall key={tenant.data.id} tenantId={tenant.data.id} slug={tenant.data.slug} />
      ) : (
        <PageState title="Mural indisponível" description="Esta paróquia está com o mural desativado." />
      )}
    </main>
  );
}

function Wall({ slug, tenantId }: { slug: string; tenantId: string }) {
  const client = useQueryClient();
  const [filter, setFilter] = useState("recent");
  const [open, setOpen] = useState(false);
  const publish = useMutation({
    mutationFn: (body: unknown) => community(slug, false, "intentions", "POST", body, tenantId),
    onSuccess: () => {
      setOpen(false);
      setFilter("recent");
      return client.resetQueries({ queryKey: ["community", slug, false] });
    },
  });
  return (
    <>
      <header className="grid min-w-0 justify-items-start gap-2">
        <h1 className="m-0 font-display text-3xl font-semibold leading-tight sm:text-4xl">Intenções de oração</h1>
        <p className="m-0 max-w-prose text-sm leading-6 text-muted sm:text-base">Compartilhe uma intenção ou reze pelas intenções da paróquia.</p>
        <button
          type="button"
          className={buttons.primary.md + " mt-1"}
          onClick={() => {
            publish.reset();
            setOpen(true);
          }}
        >
          <Plus size={18} aria-hidden="true" />
          Compartilhar intenção
        </button>
      </header>
      {publish.isSuccess && (
        <p role="status" className="m-0 text-success">
          Sua intenção foi compartilhada. Que nossa comunidade esteja unida em oração por você.
        </p>
      )}
      <section className="grid min-w-0 gap-3" aria-label="Mural de intenções">
        <div className="flex flex-wrap items-center gap-1 border-b border-line pb-1" role="group" aria-label="Filtrar intenções">
          {[
            ["recent", "Recentes"],
            ["unanswered", "Sem orações"],
          ].map(([id, label]) => (
            <button
              key={id}
              aria-pressed={filter === id}
              type="button"
              className={buttons.ghost.md + (filter === id ? " bg-selection" : " text-muted")}
              onClick={() => setFilter(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <Feed slug={slug} tenantId={tenantId} filter={filter}>
          {(item) => <Actions slug={slug} tenantId={tenantId} item={item} />}
        </Feed>
      </section>
      {open && (
        <Compose
          pending={publish.isPending}
          error={publish.error}
          onClose={() => setOpen(false)}
          send={publish.mutate}
        />
      )}
    </>
  );
}

function Compose({
  pending,
  error,
  onClose,
  send,
}: {
  pending: boolean;
  error: unknown;
  onClose: () => void;
  send: (body: unknown) => void;
}) {
  const [content, setContent] = useState("");
  const [name, setName] = useState("");
  const [consent, setConsent] = useState(false);
  return (
    <AdminFormDialog
      open
      eyebrow="Comunidade"
      title="Compartilhar intenção"
      submitLabel="Publicar intenção"
      dirty={!!(content || name || consent)}
      pending={pending}
      onClose={onClose}
      submitDisabled={!content.trim() || !consent}
      onSubmit={(event) => {
        event.preventDefault();
        send({ content: content.trim(), name: name.trim() || undefined, consent });
      }}
    >
      <div className="grid gap-5">
        <label>
          Sua intenção
          <textarea
            className={fieldClasses.lg + " mt-2"}
            rows={5}
            required
            maxLength={500}
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
          <span className="block text-right text-sm text-muted">{content.length}/500</span>
        </label>
        <label>
          Primeiro nome (opcional)
          <input
            className={fieldClasses.lg + " mt-2"}
            maxLength={40}
            placeholder="Anônimo"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <p className="m-0 text-sm leading-6 text-muted">
          Evite dados sensíveis, contatos, links e informações de terceiros. Você poderá excluir a intenção neste
          navegador enquanto mantiver os dados do site.{" "}
          <a className="text-primary underline" href="/privacidade" target="_blank" rel="noreferrer">
            Privacidade
          </a>
        </p>
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            className="mt-1 size-5 shrink-0 accent-primary"
            required
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
          />
          Entendo que minha intenção e o nome informado ficarão públicos por até 30 dias.
        </label>
        {!!error && (
          <p role="alert" className="text-danger">
            {failure(error)}
          </p>
        )}
      </div>
    </AdminFormDialog>
  );
}

function Actions({ slug, item, tenantId }: { slug: string; item: Intention; tenantId: string }) {
  const client = useQueryClient();
  const [dialog, setDialog] = useState<"report" | "delete" | null>(null);
  const [reason, setReason] = useState("");
  const mutation = useMutation({
    mutationFn: (action: "pray" | "report" | "delete") =>
      community(
        slug,
        false,
        "intentions/" + item.id + (action === "delete" ? "" : "/" + action),
        action === "delete" ? "DELETE" : "POST",
        action === "report" ? { reason } : undefined,
        tenantId,
      ),
    onSuccess: () => {
      setDialog(null);
      return client.invalidateQueries({ queryKey: ["community", slug] });
    },
  });
  const optimistic = mutation.isPending && mutation.variables === "pray" && !item.prayed;
  const count = item.prayers + Number(optimistic);
  const prayed = item.prayed || optimistic;
  const deleting = dialog === "delete";
  return (
    <>
      <footer className="flex flex-wrap items-center gap-1 border-t border-line pt-1">
        <span aria-live="polite" className="mr-auto text-sm text-muted">
          {count ? count + (count === 1 ? " oração" : " orações") : "Seja o primeiro a rezar"}
        </span>
        <button
          type="button"
          className={buttons.ghost.md + " px-3 disabled:text-primary"}
          aria-label={prayed ? undefined : "Rezei por esta intenção"}
          disabled={prayed || mutation.isPending}
          onClick={() => mutation.mutate("pray")}
        >
          <Heart
            size={17}
            aria-hidden="true"
            fill={prayed ? "currentColor" : "none"}
            className={optimistic ? "motion-safe:animate-pulse" : ""}
          />
          {prayed ? "Já rezei" : "Rezei"}
        </button>
        <details className="relative">
          <summary
            aria-label="Mais opções"
            className="flex size-11 cursor-pointer list-none items-center justify-center rounded-lg hover:bg-selection"
          >
            <MoreHorizontal aria-hidden="true" />
          </summary>
          <div className="absolute bottom-full right-0 z-10 grid w-48 rounded-xl border border-line bg-surface p-1 shadow-lg">
            <button
              className={buttons.ghost.md}
              disabled={item.reported || mutation.isPending}
              onClick={(e) => {
                e.currentTarget.closest("details")?.removeAttribute("open");
                mutation.reset();
                setDialog("report");
              }}
            >
              {item.reported ? "Denúncia enviada" : "Denunciar"}
            </button>
            {item.mine && (
              <button
                className={buttons.ghost.md + " text-danger"}
                disabled={mutation.isPending}
                onClick={(e) => {
                  e.currentTarget.closest("details")?.removeAttribute("open");
                  mutation.reset();
                  setDialog("delete");
                }}
              >
                Excluir intenção
              </button>
            )}
          </div>
        </details>
      </footer>
      {mutation.isSuccess && mutation.variables === "report" && (
        <span role="status">Denúncia enviada à secretaria.</span>
      )}
      {mutation.isError && !dialog && (
        <span role="alert" className="text-danger">
          {failure(mutation.error)}
        </span>
      )}
      {dialog && (
        <AdminFormDialog
          open
          eyebrow="Comunidade"
          title={deleting ? "Excluir intenção?" : "Denunciar intenção"}
          pending={mutation.isPending}
          submitLabel={deleting ? "Excluir" : "Enviar denúncia"}
          submitDisabled={!deleting && !reason}
          onClose={() => {
            mutation.reset();
            setDialog(null);
          }}
          onSubmit={(event) => {
            event.preventDefault();
            mutation.mutate(dialog);
          }}
        >
          {deleting ? (
            <p>A intenção e seus registros de oração serão apagados definitivamente.</p>
          ) : (
            <label>
              Motivo da denúncia
              <select
                className={fieldClasses.lg}
                value={reason}
                required
                onChange={(e) => setReason(e.target.value)}
              >
                <option value="">Escolha um motivo</option>
                <option value="Ofensa">Conteúdo ofensivo ou inadequado</option>
                <option>Dados pessoais</option>
                <option value="Spam">Spam ou propaganda</option>
                <option value="Outro">Outro motivo</option>
              </select>
            </label>
          )}
          {mutation.isError && (
            <p role="alert" className="text-danger">
              {failure(mutation.error)}
            </p>
          )}
        </AdminFormDialog>
      )}
    </>
  );
}
