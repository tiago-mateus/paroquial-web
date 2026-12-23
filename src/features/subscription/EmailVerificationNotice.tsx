import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, MailCheck } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { apiFetch } from "../../shared/api/http";
import { trackProductEvent } from "../../shared/lib/productAnalytics";
import { buttonClasses, fieldClasses } from "../../shared/styles/controls";
import type { LoginSession } from "../auth/auth.api";

const RESEND_COOLDOWN_SECONDS = 60;
const post = (path: string, data?: unknown) =>
  apiFetch<void>(`/api/v1/${path}`, { method: "POST", body: data === undefined ? undefined : JSON.stringify(data) });

/** Quiet inline prompt: the e-mail only needs confirming before the site goes public. */
export function EmailVerificationNotice({ slug, email, allowCorrection = true }: { slug?: string; email?: string; allowCorrection?: boolean }) {
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [correcting, setCorrecting] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [password, setPassword] = useState("");
  const [correctedEmail, setCorrectedEmail] = useState<string>();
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
    mutationFn: () => post("freemium/send-verification"),
    onSuccess: () => {
      setOpen(true);
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setMessage("Código enviado. Confira também a caixa de spam.");
    },
    onError: (error: unknown) => {
      if (error && typeof error === "object" && "code" in error && error.code === "RATE_LIMITED") {
        setOpen(true);
        setCooldown(RESEND_COOLDOWN_SECONDS);
        setMessage("Aguarde antes de reenviar. Se já recebeu o código, pode digitá-lo abaixo.");
      } else setMessage("Não foi possível enviar o código agora. Tente novamente em instantes.");
    },
  });
  const verify = useMutation({
    mutationFn: (value: string) => post("freemium/verify", { code: value }),
    onSuccess: async () => {
      trackProductEvent("email_verified");
      await Promise.all([
        slug ? client.invalidateQueries({ queryKey: ["commercial", slug] }) : Promise.resolve(),
        client.invalidateQueries({ queryKey: ["session"] }),
        client.invalidateQueries({ queryKey: ["free-session"] }),
      ]);
    },
    onError: () => setMessage("Código inválido ou expirado. Confira o e-mail ou peça outro código."),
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
      setMessage("E-mail atualizado. Envie o código para o novo endereço.");
    },
    onError: (error: unknown) => setMessage(error && typeof error === "object" && "message" in error ? String(error.message) : "Não foi possível corrigir o e-mail. Tente novamente."),
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^[0-9]{6}$/.test(code)) {
      setMessage("Digite os 6 números do código.");
      return;
    }
    setMessage("");
    verify.mutate(code);
  }

  return (
    <aside id="confirmar-email" aria-label="Confirmação de e-mail" className="grid min-w-0 gap-4 rounded-xl border border-line bg-canvas p-4 text-sm sm:p-5">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-selection text-primary"><MailCheck size={21} aria-hidden="true" /></span>
        <div className="min-w-0">
          <p className="m-0 font-semibold leading-5 text-ink">Confirme seu e-mail</p>
          <p className="mb-0 mt-1 text-sm leading-5 text-muted">{allowCorrection ? "A confirmação libera a publicação do site." : "A confirmação libera o acesso ao painel da paróquia."}</p>
          {displayedEmail && <p className="mb-0 mt-1.5 break-all font-semibold leading-5 text-primary">{displayedEmail}</p>}
        </div>
      </div>
      {!open && !correcting && <button type="button" className={`${buttonClasses.primary.md} w-full disabled:opacity-50`} disabled={send.isPending} onClick={() => (cooldown > 0 ? setOpen(true) : send.mutate())}>
        {send.isPending ? "Enviando…" : "Enviar código de confirmação"} <ArrowRight size={16} aria-hidden="true" />
      </button>}
      {open && !correcting ? (
        <form onSubmit={submit} noValidate className="grid gap-3">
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
              onChange={(event) => { setMessage(""); setCode(event.target.value.replace(/\D/g, "").slice(0, 6)); }}
              className={`${fieldClasses.lg} text-center font-mono text-2xl tracking-[0.35em] tabular-nums`}
            />
          </label>
          <p id="panel-verification-hint" className="m-0 text-xs leading-5 text-muted">Digite os seis dígitos recebidos. Confira também a caixa de spam.</p>
          <div className="flex flex-wrap items-center gap-2">
            <button type="submit" className={`${buttonClasses.primary.md} flex-1`} disabled={verify.isPending}>{verify.isPending ? "Confirmando…" : "Confirmar"}</button>
            <button type="button" className={`${buttonClasses.ghost.md} flex-1`} disabled={send.isPending || cooldown > 0} onClick={() => send.mutate()}>{cooldown > 0 ? `Reenviar em ${cooldown}s` : "Reenviar código"}</button>
          </div>
        </form>
      ) : null}
      {!correcting && (!open || allowCorrection) && <div className={`grid items-center gap-1 border-t border-line pt-2 ${!open && allowCorrection ? "grid-cols-2" : "grid-cols-1"}`}>
        {!open && <button type="button" className={`${buttonClasses.ghost.sm} min-h-11 px-2`} onClick={() => setOpen(true)} disabled={send.isPending}>Já tenho um código</button>}
        {allowCorrection && <button type="button" disabled={send.isPending || verify.isPending} className={`${buttonClasses.ghost.sm} min-h-11 px-2`} onClick={() => { setCorrecting(true); setNewEmail(displayedEmail ?? ""); setMessage(""); }}>Corrigir e-mail</button>}
      </div>}
      {allowCorrection && correcting && (
        <form className="grid gap-4 border-t border-line pt-4" onSubmit={event => { event.preventDefault(); if (!correct.isPending) correct.mutate(); }}>
          <p className="m-0 text-sm text-muted">Confirme sua senha para mudar o endereço de e-mail antes da publicação.</p>
          <label className="grid gap-2 font-semibold">Novo e-mail<input ref={emailInput} type="email" required autoComplete="email" value={newEmail} onChange={event => setNewEmail(event.target.value)} className={fieldClasses.lg}/></label>
          <label className="grid gap-2 font-semibold">Sua senha atual<input type="password" required autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} className={fieldClasses.lg}/></label>
          <div className="grid gap-2 sm:flex">
            <button type="submit" disabled={correct.isPending} className={buttonClasses.primary.md}>{correct.isPending ? "Salvando…" : "Salvar novo e-mail"}</button>
            <button type="button" disabled={correct.isPending} className={buttonClasses.ghost.md} onClick={() => { setCorrecting(false); setPassword(""); setMessage(""); }}>Cancelar</button>
          </div>
        </form>
      )}
      {message ? <p role="status" className="m-0 rounded-lg border border-line bg-surface px-3 py-2.5 text-xs leading-5 text-muted">{message}</p> : null}
    </aside>
  );
}
