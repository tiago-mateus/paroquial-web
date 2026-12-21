import { useMutation, useQueryClient } from "@tanstack/react-query";
import { MailCheck } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { apiFetch } from "../../shared/api/http";
import { trackProductEvent } from "../../shared/lib/productAnalytics";
import { buttonClasses } from "../../shared/styles/controls";

const RESEND_COOLDOWN_SECONDS = 60;
const post = (path: string, data?: unknown) =>
  apiFetch<void>(`/api/v1/${path}`, { method: "POST", body: data === undefined ? undefined : JSON.stringify(data) });

/** Quiet inline prompt: the e-mail only needs confirming before the site goes public. */
export function EmailVerificationNotice({ slug, email }: { slug: string; email?: string }) {
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [cooldown, setCooldown] = useState(0);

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
    onError: () => setMessage("Não foi possível enviar o código agora. Tente novamente em instantes."),
  });
  const verify = useMutation({
    mutationFn: (value: string) => post("freemium/verify", { code: value }),
    onSuccess: async () => {
      trackProductEvent("email_verified");
      await Promise.all([
        client.invalidateQueries({ queryKey: ["commercial", slug] }),
        client.invalidateQueries({ queryKey: ["session"] }),
      ]);
    },
    onError: () => setMessage("Código inválido ou expirado. Confira o e-mail ou peça outro código."),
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
    <aside id="confirmar-email" aria-label="Confirmação de e-mail" className="rounded-xl border border-line bg-canvas px-3.5 py-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="m-0 flex min-w-0 items-center gap-2 leading-5">
          <MailCheck size={16} aria-hidden="true" className="shrink-0 text-primary" />
          <span>
            Confirme seu e-mail para publicar{email ? <> (<strong className="font-semibold break-all">{email}</strong>)</> : null}.
          </span>
        </p>
        {!open ? (
          <button type="button" className={buttonClasses.secondary.sm} disabled={send.isPending} onClick={() => (cooldown > 0 ? setOpen(true) : send.mutate())}>
            {send.isPending ? "Enviando…" : "Confirmar e-mail"}
          </button>
        ) : null}
      </div>
      {open ? (
        <form onSubmit={submit} noValidate className="mt-3 flex flex-wrap items-start gap-2">
          <label className="sr-only" htmlFor="panel-verification-code">Código de confirmação</label>
          <input
            id="panel-verification-code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="000000"
            value={code}
            disabled={verify.isPending}
            onChange={(event) => { setMessage(""); setCode(event.target.value.replace(/\D/g, "").slice(0, 6)); }}
            className="h-11 w-36 rounded-lg border border-control-border bg-surface px-3 text-center font-mono text-lg tracking-widest tabular-nums focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
          <button type="submit" className={buttonClasses.primary.md} disabled={verify.isPending}>
            {verify.isPending ? "Confirmando…" : "Confirmar"}
          </button>
          <button type="button" className={buttonClasses.ghost.sm} disabled={send.isPending || cooldown > 0} onClick={() => send.mutate()}>
            {cooldown > 0 ? `Reenviar em ${cooldown}s` : "Reenviar código"}
          </button>
        </form>
      ) : null}
      {message ? <p role="status" className="mb-0 mt-2 text-xs leading-5 text-muted">{message}</p> : null}
    </aside>
  );
}
