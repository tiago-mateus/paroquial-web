import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, CircleAlert, LoaderCircle, MailCheck } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { apiFetch } from "../../shared/api/http";
import { getProductVisitorId } from "../../shared/lib/productAnalytics";
import { buttonClasses, fieldClasses } from "../../shared/styles/controls";
import type { LoginSession } from "../auth/auth.api";

type VerificationState = "not_requested" | "sending" | "accepted" | "failed" | "expired" | "rate_limited";

const RESEND_COOLDOWN_SECONDS = 60;
const post = (path: string, data?: unknown) => {
  const visitor = getProductVisitorId();
  return apiFetch<void>(`/api/v1/${path}`, {
    method: "POST",
    body: data === undefined ? undefined : JSON.stringify(data),
    ...(visitor ? { headers: { "X-Product-Visitor": visitor } } : {}),
  });
};

const statusLabel: Record<VerificationState, string> = {
  not_requested: "Código ainda não solicitado",
  sending: "Solicitando envio…",
  accepted: "Envio aceito pelo provedor",
  failed: "Falha ao enviar",
  expired: "Código inválido ou expirado",
  rate_limited: "Aguarde para reenviar",
};

/** Quiet inline prompt: the e-mail only needs confirming before the site goes public. */
export function EmailVerificationNotice({
  slug,
  email,
  allowCorrection = true,
  initialCodeSent = false,
}: {
  slug?: string;
  email?: string;
  allowCorrection?: boolean;
  initialCodeSent?: boolean;
}) {
  const client = useQueryClient();
  const [open, setOpen] = useState(initialCodeSent);
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<VerificationState>(initialCodeSent ? "accepted" : "not_requested");
  const [message, setMessage] = useState(
    initialCodeSent ? "Um código foi solicitado anteriormente. Se não chegou, aguarde e peça outro envio." : "",
  );
  const [cooldown, setCooldown] = useState(0);
  const [correcting, setCorrecting] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [password, setPassword] = useState("");
  const [correctedEmail, setCorrectedEmail] = useState<string>();
  const [errorCount, setErrorCount] = useState(0);
  const displayedEmail = correctedEmail ?? email;
  const codeInput = useRef<HTMLInputElement>(null);
  const emailInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (correcting) emailInput.current?.focus();
    else if (open) codeInput.current?.focus();
  }, [open, correcting]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((seconds) => seconds - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const send = useMutation({
    mutationFn: () => {
      setStatus("sending");
      setMessage("");
      return post("freemium/send-verification");
    },
    onSuccess: () => {
      setOpen(true);
      setStatus("accepted");
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setMessage("Envio aceito pelo nosso servidor de e-mail. A chegada na caixa de entrada pode levar alguns instantes; confira também o spam.");
    },
    onError: (error: unknown) => {
      if (error && typeof error === "object" && "code" in error && error.code === "RATE_LIMITED") {
        setOpen(true);
        setStatus("rate_limited");
        setCooldown(RESEND_COOLDOWN_SECONDS);
        setMessage("Aguarde antes de solicitar outro código. Se já recebeu um código válido, você pode digitá-lo abaixo.");
      } else {
        setStatus("failed");
        setErrorCount((count) => count + 1);
        setMessage("Não foi possível enviar o código agora. Tente novamente em instantes.");
      }
    },
  });
  const verify = useMutation({
    mutationFn: (value: string) => post("freemium/verify", { code: value }),
    onSuccess: async () => {
      await Promise.all([
        slug ? client.invalidateQueries({ queryKey: ["commercial", slug] }) : Promise.resolve(),
        client.invalidateQueries({ queryKey: ["session"] }),
        client.invalidateQueries({ queryKey: ["free-session"] }),
      ]);
    },
    onError: () => {
      setStatus("expired");
      setErrorCount((count) => count + 1);
      setMessage("Código inválido ou expirado. Confira os 6 dígitos ou solicite outro código.");
    },
  });

  const correct = useMutation({
    mutationFn: () => apiFetch<LoginSession>("/api/v1/freemium/correct-email", {
      method: "POST", body: JSON.stringify({ email: newEmail.trim(), password }),
    }),
    onSuccess: session => {
      client.setQueryData(["session"], session);
      client.setQueryData(["free-session"], session);
      setCorrectedEmail(session.user.email);
      setNewEmail(""); setPassword(""); setCorrecting(false);
      setOpen(false); setCode(""); setCooldown(0);
      setStatus("not_requested");
      setMessage("E-mail atualizado. Solicite um novo código para este endereço.");
    },
    onError: (error: unknown) => {
      setErrorCount((count) => count + 1);
      setMessage(error && typeof error === "object" && "message" in error ? String(error.message) : "Não foi possível corrigir o e-mail. Tente novamente.");
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^[0-9]{6}$/.test(code)) {
      setErrorCount((count) => count + 1);
      setMessage("Digite os 6 números do código.");
      codeInput.current?.focus();
      return;
    }
    setMessage("");
    verify.mutate(code);
  }

  const badgeTone =
    status === "failed" || status === "expired"
      ? "bg-danger/10 text-danger"
      : status === "accepted"
        ? "bg-selection text-primary"
        : status === "rate_limited"
          ? "bg-accent/25 text-accent-ink"
          : "bg-surface text-muted border border-line";

  return (
    <aside id="confirmar-email" aria-label="Confirmação de e-mail" className="grid min-w-0 animate-motion-field gap-4 rounded-xl border border-line bg-canvas p-4 text-sm sm:p-5 motion-reduce:animate-none">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-selection text-primary"><MailCheck size={21} aria-hidden="true" /></span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="m-0 font-semibold leading-5 text-ink">Confirme seu e-mail</p>
            <span key={status} className={`inline-flex animate-motion-pill items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold motion-reduce:animate-none ${badgeTone}`}>
              {status === "sending" ? <LoaderCircle size={11} className="animate-spin" aria-hidden="true" /> : null}
              {status === "failed" || status === "expired" ? <CircleAlert size={11} aria-hidden="true" /> : null}
              {statusLabel[status]}
            </span>
          </div>
          <p className="mb-0 mt-1 text-sm leading-5 text-muted">{allowCorrection ? "A confirmação libera a publicação do site." : "A confirmação libera o acesso ao painel da paróquia."}</p>
          {displayedEmail && <p className="mb-0 mt-1.5 break-all font-semibold leading-5 text-primary">{displayedEmail}</p>}
        </div>
      </div>
      {!open && !correcting && <button type="button" className={`${buttonClasses.primary.md} w-full disabled:opacity-50`} disabled={send.isPending} onClick={() => (cooldown > 0 ? setOpen(true) : send.mutate())}>
        {send.isPending ? "Solicitando envio…" : status === "failed" ? "Tentar enviar novamente" : "Enviar código de confirmação"} <ArrowRight size={16} aria-hidden="true" />
      </button>}
      {open && !correcting ? (
        <form onSubmit={submit} noValidate className="grid animate-motion-field gap-3 motion-reduce:animate-none">
          <label className="grid gap-2 font-semibold" htmlFor="panel-verification-code">Código de confirmação
            <input
              id="panel-verification-code"
              ref={codeInput}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="000000"
              value={code}
              disabled={verify.isPending}
              aria-describedby="panel-verification-hint"
              onChange={(event) => {
                setMessage("");
                if (status === "expired") setStatus("accepted");
                setCode(event.target.value.replace(/\D/g, "").slice(0, 6));
              }}
              className={`${fieldClasses.lg} text-center font-mono text-2xl tracking-[0.35em] tabular-nums transition-shadow duration-200 focus:shadow-[0_0_0_4px_rgb(23_101_77/0.12)] motion-reduce:transition-none ${errorCount > 0 && status === "expired" ? "animate-motion-shake motion-reduce:animate-none" : ""}`}
            />
          </label>
          <p id="panel-verification-hint" className="m-0 text-xs leading-5 text-muted">Digite os seis dígitos do e-mail. Confira também a caixa de spam.</p>
          <div className="flex flex-wrap items-center gap-2">
            <button type="submit" className={`${buttonClasses.primary.md} relative flex-1 overflow-hidden`} disabled={verify.isPending}>
              {code.length === 6 && !verify.isPending ? (
                <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-1/3 animate-motion-sheen bg-gradient-to-r from-transparent via-white/35 to-transparent motion-reduce:hidden" />
              ) : null}
              <span className="relative z-10">{verify.isPending ? "Confirmando…" : "Confirmar"}</span>
            </button>
            <button type="button" className={`${buttonClasses.ghost.md} flex-1`} disabled={send.isPending || cooldown > 0} onClick={() => send.mutate()}>{cooldown > 0 ? `Reenviar em ${cooldown}s` : "Reenviar código"}</button>
          </div>
        </form>
      ) : null}
      {!correcting && (!open || allowCorrection) && <div className={`grid items-center gap-1 border-t border-line pt-2 ${!open && allowCorrection ? "grid-cols-2" : "grid-cols-1"}`}>
        {!open && <button type="button" className={`${buttonClasses.ghost.sm} min-h-11 px-2`} onClick={() => setOpen(true)} disabled={send.isPending}>Já tenho um código</button>}
        {allowCorrection && <button type="button" disabled={send.isPending || verify.isPending} className={`${buttonClasses.ghost.sm} min-h-11 px-2`} onClick={() => { setCorrecting(true); setNewEmail(displayedEmail ?? ""); setMessage(""); }}>Corrigir e-mail</button>}
      </div>}
      {allowCorrection && correcting && (
        <form className="grid animate-motion-field gap-4 border-t border-line pt-4 motion-reduce:animate-none" onSubmit={event => { event.preventDefault(); if (!correct.isPending) correct.mutate(); }}>
          <p className="m-0 text-sm text-muted">Confirme sua senha para mudar o endereço de e-mail antes da publicação.</p>
          <label className="grid gap-2 font-semibold">Novo e-mail<input ref={emailInput} type="email" required autoComplete="email" value={newEmail} onChange={event => setNewEmail(event.target.value)} className={fieldClasses.lg}/></label>
          <label className="grid gap-2 font-semibold">Sua senha atual<input type="password" required autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} className={fieldClasses.lg}/></label>
          <div className="grid gap-2 sm:flex">
            <button type="submit" disabled={correct.isPending} className={buttonClasses.primary.md}>{correct.isPending ? "Salvando…" : "Salvar novo e-mail"}</button>
            <button type="button" disabled={correct.isPending} className={buttonClasses.ghost.md} onClick={() => { setCorrecting(false); setPassword(""); setMessage(""); }}>Cancelar</button>
          </div>
        </form>
      )}
      {message ? <p key={`${errorCount}:${message}`} role="status" className={`m-0 rounded-lg border border-line bg-surface px-3 py-2.5 text-xs leading-5 text-muted ${status === "failed" || status === "expired" ? "animate-motion-shake border-danger/30 text-danger motion-reduce:animate-none" : "animate-fade-in motion-reduce:animate-none"}`}>{message}</p> : null}
    </aside>
  );
}
