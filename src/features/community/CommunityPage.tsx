import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, BookOpen, Check, ChevronDown, MoreHorizontal, Plus, UserRound } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { publicParishPath } from "../../shared/lib/publicParishRoutes";
import { PageState } from "../../shared/components/PageState";
import { usePublicTenant } from "../../shared/hooks/usePublicTenant";
import { IconButton } from "../../shared/components/IconButton";
import { PrayingHandsIcon } from "../../shared/components/PrayingHandsIcon";
import { SkeletonShape, SkeletonStatus } from "../../shared/components/PublicSkeleton";
import { buttonClasses as buttons, fieldClasses } from "../../shared/styles/controls";
import { AdminFormDialog } from "../admin/AdminFormDialog";
import { useNow } from "../events/useNow";
import { community, failure, type Intention } from "./community";
import { Feed, IntentionListSkeleton } from "./Feed";
import { intentionTimeLabel } from "./intentionTime";

export default function CommunityPage() {
  const { tenantSlug = "" } = useParams();
  const tenant = usePublicTenant(tenantSlug);
  return (
    <main className="mx-auto grid min-w-0 max-w-2xl gap-5 px-4 pb-8 pt-5 sm:gap-6 sm:px-6 sm:pt-8">
      <meta name="robots" content="noindex,nofollow" />
      <title>{`Intenções de oração · ${tenant.data?.name ?? "Paroquial"}`}</title>
      {tenant.isPending ? (
        <SkeletonStatus label="Carregando comunidade…">
          <div className="grid gap-3">
            <SkeletonShape className="h-9 w-56 max-w-full rounded-lg" />
            <SkeletonShape className="h-4 w-48 max-w-full rounded" />
            <SkeletonShape className="h-14 w-full rounded-xl" />
            <SkeletonShape className="mb-3 h-11 w-full rounded-xl sm:w-40" />
            <IntentionListSkeleton />
          </div>
        </SkeletonStatus>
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
  const [filter, setFilter] = useState<"recent" | "unanswered">("recent");
  const now = useNow();
  const [open, setOpen] = useState(false);
  const [lastPrivate, setLastPrivate] = useState(false);
  const publish = useMutation({
    mutationFn: (body: { isPublic?: boolean } & Record<string, unknown>) =>
      community(slug, false, "intentions", "POST", body, tenantId),
    onSuccess: (_, variables) => {
      setLastPrivate(variables.isPublic === false);
      setOpen(false);
      setFilter("recent");
      return client.resetQueries({ queryKey: ["community", slug, false] });
    },
  });
  return (
    <>
      <header className="grid min-w-0 gap-3">
        <div>
          <Link
            to={publicParishPath("home", slug)}
            className="mb-2 inline-flex min-h-10 touch-manipulation items-center gap-1.5 rounded-lg pr-2 text-sm font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Voltar para Início
          </Link>
          <h1 className="m-0 font-display text-[2rem] font-medium leading-tight tracking-tight text-ink sm:text-[2.5rem]">Intenções de oração</h1>
          <p className="m-0 mt-1 text-sm leading-6 text-muted sm:text-base">Uma comunidade que reza unida.</p>
        </div>
        <figure className="m-0 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 rounded-xl bg-selection px-3.5 py-3 text-ink sm:px-4">
          <BookOpen size={19} strokeWidth={1.75} aria-hidden="true" className="shrink-0 text-primary" />
          <blockquote className="m-0 text-[15px] font-medium italic leading-6">“Orai uns pelos outros.”</blockquote>
          <figcaption className="ml-auto shrink-0 text-xs font-semibold text-ink">Tg 5,16</figcaption>
        </figure>
        <button
          type="button"
          className={buttons.primary.md + " w-full focus-visible:outline-2 focus-visible:outline-focus sm:w-auto sm:justify-self-start"}
          onClick={() => {
            publish.reset();
            setOpen(true);
          }}
        >
          <Plus size={18} aria-hidden="true" />
          Pedir oração
        </button>
      </header>
      {publish.isSuccess && (
        <p role="status" className="m-0 text-success">
          {lastPrivate
            ? "Sua intenção foi enviada para a secretaria (privada, não exibida no mural público)."
            : "Sua intenção foi compartilhada. Que nossa comunidade esteja unida em oração por você."}
        </p>
      )}
      <section className="grid min-w-0 gap-3" aria-labelledby="community-intentions-title">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 sm:gap-3">
          <h2 id="community-intentions-title" className="m-0 text-[15px] font-bold leading-tight text-ink sm:text-lg">Intenções da comunidade</h2>
          <div className={"relative " + (filter === "recent" ? "w-28" : "w-44")}>
            <select
              aria-label="Filtrar intenções"
              value={filter}
              onChange={(event) => setFilter(event.target.value === "unanswered" ? "unanswered" : "recent")}
              className={fieldClasses.sm + " min-h-11! appearance-none pr-7! text-[13px]! font-semibold"}
            >
              <option value="recent">Recentes</option>
              <option value="unanswered">Aguardando orações</option>
            </select>
            <ChevronDown size={15} aria-hidden="true" className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-muted" />
          </div>
        </div>
        <Feed slug={slug} tenantId={tenantId} filter={filter}>
          {(item) => <IntentionCard key={item.id} slug={slug} tenantId={tenantId} item={item} now={now} />}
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
  send: (body: { isPublic?: boolean } & Record<string, unknown>) => void;
}) {
  const [content, setContent] = useState("");
  const [name, setName] = useState("");
  const [forMass, setForMass] = useState(false);
  const [isPublic, setIsPublic] = useState(true);
  const [massDate, setMassDate] = useState("");
  const [massTime, setMassTime] = useState("");
  const [consent, setConsent] = useState(false);
  return (
    <AdminFormDialog
      open
      eyebrow=""
      title="Pedir oração"
      submitLabel={forMass && !isPublic ? "Enviar para a Missa" : "Publicar intenção"}
      dirty={!!(content || name || forMass || !isPublic || massDate || massTime || consent)}
      pending={pending}
      onClose={onClose}
      submitDisabled={!content.trim() || !consent}
      onSubmit={(event) => {
        event.preventDefault();
        send({
          content: content.trim(),
          name: name.trim() || undefined,
          consent,
          forMass,
          isPublic: forMass ? isPublic : true,
          massDate: forMass && massDate ? massDate : null,
          massTime: forMass && massTime ? massTime : null,
        });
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
        <div className="grid gap-3 rounded-xl border border-line bg-canvas/50 p-3.5">
          <label className="flex items-start gap-3 text-sm font-semibold text-ink">
            <input
              type="checkbox"
              className="mt-0.5 size-5 shrink-0 accent-primary"
              checked={forMass}
              onChange={(e) => setForMass(e.target.checked)}
            />
            <span>Também incluir como intenção para a Missa</span>
          </label>
          {forMass && (
            <div className="grid gap-3 pl-8">
              <div className="grid grid-cols-2 gap-2.5">
                <label className="text-xs font-semibold text-muted">
                  Data da Missa (opcional)
                  <input
                    type="date"
                    className={fieldClasses.sm + " mt-1"}
                    value={massDate}
                    onChange={(e) => setMassDate(e.target.value)}
                  />
                </label>
                <label className="text-xs font-semibold text-muted">
                  Horário (opcional)
                  <input
                    type="time"
                    className={fieldClasses.sm + " mt-1"}
                    value={massTime}
                    onChange={(e) => setMassTime(e.target.value)}
                  />
                </label>
              </div>
              <label className="flex items-start gap-2.5 text-sm text-ink">
                <input
                  type="checkbox"
                  className="mt-0.5 size-4 shrink-0 accent-primary"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                />
                <span>
                  Exibir no mural para a comunidade rezar
                  {!isPublic ? (
                    <span className="block text-xs text-muted">
                      Privada: visível apenas para a secretaria.
                    </span>
                  ) : null}
                </span>
              </label>
            </div>
          )}
        </div>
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
          {forMass && !isPublic
            ? "Entendo que minha intenção será enviada à secretaria da paróquia para a Missa."
            : "Entendo que minha intenção e o nome informado ficarão públicos por até 30 dias."}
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

function IntentionCard({ slug, item, tenantId, now }: { slug: string; item: Intention; tenantId: string; now: Date }) {
  const client = useQueryClient();
  const [dialog, setDialog] = useState<"report" | "delete" | null>(null);
  const [reason, setReason] = useState("");
  const [optionsOpen, setOptionsOpen] = useState(false);
  const optionsRef = useRef<HTMLDivElement>(null);
  const optionsButton = useRef<HTMLButtonElement>(null);
  const optionsId = useId();

  useEffect(() => {
    if (!optionsOpen) return;
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !optionsRef.current?.contains(event.target)) setOptionsOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [optionsOpen]);

  const openDialog = (action: "report" | "delete") => {
    setOptionsOpen(false);
    setReason("");
    mutation.reset();
    setDialog(action);
  };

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
    <article className="grid min-w-0 gap-2.5 rounded-2xl border border-line bg-surface px-3.5 py-3 sm:gap-3 sm:px-4">
      <header className="flex min-w-0 items-center gap-2.5">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-canvas text-muted" aria-hidden="true">
          <UserRound size={17} strokeWidth={1.75} />
        </span>
        <div className="grid min-w-0 flex-1 gap-0.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <strong className="text-sm font-bold leading-5 text-ink [overflow-wrap:anywhere]">{item.name || "Anônimo"}</strong>
            {item.forMass ? (
              <span className="rounded-full bg-selection px-2 py-0.5 text-[11px] font-semibold text-primary">
                Intenção de Missa
              </span>
            ) : null}
          </div>
          <time dateTime={item.createdAt} className="text-xs leading-4 text-muted">{intentionTimeLabel(item.createdAt, now)}</time>
        </div>
        <div
          ref={optionsRef}
          className="relative"
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setOptionsOpen(false);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape" && optionsOpen) {
              event.preventDefault();
              setOptionsOpen(false);
              optionsButton.current?.focus();
            }
          }}
        >
          <IconButton
            ref={optionsButton}
            icon={MoreHorizontal}
            label="Mais opções da intenção"
            aria-expanded={optionsOpen}
            aria-controls={optionsOpen ? optionsId : undefined}
            onClick={() => setOptionsOpen((value) => !value)}
          />
          {optionsOpen && (
            <div id={optionsId} className="absolute right-0 top-full z-10 grid w-44 rounded-xl border border-line bg-surface p-1 shadow-sm">
              <button
                type="button"
                className={buttons.ghost.md + " justify-start focus-visible:outline-2 focus-visible:outline-focus disabled:text-muted"}
                disabled={item.reported || mutation.isPending}
                onClick={() => openDialog("report")}
              >
                {item.reported ? "Denúncia enviada" : "Denunciar"}
              </button>
              {item.mine && (
                <button
                  type="button"
                  className={buttons.ghost.md + " justify-start text-danger focus-visible:outline-2 focus-visible:outline-focus"}
                  disabled={mutation.isPending}
                  onClick={() => openDialog("delete")}
                >
                  Excluir intenção
                </button>
              )}
            </div>
          )}
        </div>
      </header>
      <p className="m-0 whitespace-pre-wrap text-base leading-relaxed text-ink [overflow-wrap:anywhere]">{item.content}</p>
      <footer className="flex min-w-0 items-center justify-between gap-2 border-t border-line pt-2">
        <span aria-live="polite" className="min-w-0 text-[13px] leading-5 text-muted [overflow-wrap:anywhere]">
          {count === 0 ? "Seja o primeiro a rezar" : count === 1 ? "1 pessoa rezou" : `${count} pessoas rezaram`}
        </span>
        <button
          type="button"
          className={"inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
            (prayed ? "border-line bg-surface text-muted disabled:opacity-100" : "border-transparent bg-selection text-primary enabled:hover:border-primary")}
          disabled={prayed || mutation.isPending}
          onClick={() => mutation.mutate("pray")}
        >
          {prayed ? <Check size={17} aria-hidden="true" /> : <PrayingHandsIcon />}
          {prayed ? "Já rezei" : "Rezar"}
        </button>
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
          eyebrow=""
          returnFocusRef={optionsButton}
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
    </article>
  );
}
