import { useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { z } from "zod";
import { apiFetch, apiDownload } from "../../shared/api/http";
import { buttonClasses } from "../../shared/styles/controls";
import { money } from "../marketing/offer";

const path = (slug: string) => `/api/v1/admin/tenants/${encodeURIComponent(slug)}/subscription`;
const pixSchema = z.object({ encodedImage: z.string(), payload: z.string(), expirationDate: z.string() }).nullable();
const boletoSchema = z.object({ identificationField: z.string().min(1), barCode: z.string(), dueDate: z.string().nullable(), amountCents: z.number().int().positive() }).nullable();
const receiptsSchema = z.array(z.object({ id: z.string(), planId: z.string(), amountCents: z.number(), paidAt: z.string(), voided: z.boolean() }));

export function PixPayment({ tenantSlug }: { tenantSlug: string }) {
  const [message, setMessage] = useState("");
  const query = useQuery({ queryKey: ["subscription-pix", tenantSlug], queryFn: () => apiFetch<unknown>(`${path(tenantSlug)}/pix`).then(pixSchema.parse), retry: false });
  if (!query.data) return null;
  const pix = query.data;
  return <section className="my-4 grid gap-3 rounded-xl border border-line p-4" aria-label="Pagamento com Pix">
    <h3 className="m-0 text-base font-semibold">Pague com Pix</h3>
    <p className="m-0 text-sm text-muted">Escaneie o código no aplicativo do seu banco ou copie o código Pix.</p>
    <img alt="QR Code Pix da assinatura" src={`data:image/png;base64,${pix.encodedImage}`} className="mx-auto size-48 rounded-lg bg-white p-2" />
    <textarea aria-label="Código Pix copia e cola" readOnly value={pix.payload} className="w-full rounded-lg border border-control-border bg-surface p-2 text-xs" rows={3} />
    <button type="button" className={buttonClasses.primary.md} onClick={async () => {
      try { await navigator.clipboard.writeText(pix.payload); setMessage("Código copiado."); }
      catch { setMessage("Selecione e copie o código acima."); }
    }}>Copiar código Pix</button>
    <p role="status" className="m-0 text-xs text-muted">{message}</p>
  </section>;
}

export function BoletoPayment({ tenantSlug, fallback }: { tenantSlug: string; fallback?: ReactNode }) {
  const [message, setMessage] = useState("");
  const query = useQuery({
    queryKey: ["subscription-boleto", tenantSlug],
    queryFn: () => apiFetch<unknown>(`${path(tenantSlug)}/boleto`).then(boletoSchema.parse),
    retry: false,
    refetchOnMount: "always",
    refetchInterval: 15000,
  });
  if (query.isPending || (!query.isFetchedAfterMount && query.isFetching)) return <p role="status" className="text-sm text-muted">Consultando boleto…</p>;
  if (query.isError) return <div className="grid gap-2 text-sm text-muted">
    <p role="alert">Não foi possível consultar o boleto.</p>
    <button type="button" className={buttonClasses.secondary.md} onClick={() => void query.refetch()}>Tentar novamente</button>
  </div>;
  if (!query.data) return <>{fallback}</>;
  const boleto = query.data;
  return <section className="my-4 grid gap-3 rounded-xl border border-line p-4" aria-label="Pagamento com boleto">
    <h3 className="m-0 text-base font-semibold">Pague com boleto</h3>
    <dl className="m-0 flex flex-wrap justify-between gap-3 rounded-lg bg-selection/45 p-3 text-sm">
      <div><dt className="text-muted">Valor</dt><dd className="m-0 font-bold tabular-nums">{money(boleto.amountCents / 100)}</dd></div>
      {boleto.dueDate && <div><dt className="text-muted">Vencimento</dt><dd className="m-0 font-semibold">{new Date(boleto.dueDate + "T00:00:00Z").toLocaleDateString("pt-BR", { timeZone: "UTC" })}</dd></div>}
    </dl>
    <p className="m-0 text-sm text-muted">Copie a linha digitável e pague pelo aplicativo do seu banco. O plano será liberado após a confirmação bancária.</p>
    <label className="text-sm font-semibold" htmlFor="boleto-line">Linha digitável</label>
    <textarea id="boleto-line" readOnly value={boleto.identificationField} className="w-full rounded-lg border border-control-border bg-surface p-2 text-sm tabular-nums" rows={2} />
    <button type="button" className={buttonClasses.primary.md} onClick={async () => {
      try { await navigator.clipboard.writeText(boleto.identificationField); setMessage("Linha digitável copiada."); }
      catch { setMessage("Selecione e copie a linha digitável acima."); }
    }}>Copiar linha digitável</button>
    <p role="status" className="m-0 text-xs text-muted">{message}</p>
  </section>;
}

export function ReceiptHistory({ tenantSlug }: { tenantSlug: string }) {
  const [error, setError] = useState("");
  const query = useQuery({ queryKey: ["subscription-receipts", tenantSlug], queryFn: () => apiFetch<unknown>(`${path(tenantSlug)}/receipts`).then(receiptsSchema.parse), retry: false, refetchInterval: 15000 });
  return <section className="mt-5 rounded-xl border border-line bg-surface p-4 sm:p-6">
    <h2 className="m-0 font-display text-xl font-medium">Recibos de pagamento</h2>
    {query.isPending ? <p role="status" className="text-sm text-muted">Carregando recibos…</p> : query.isError ? <p className="text-sm text-muted">Não foi possível consultar os recibos.</p> : !query.data?.length ? <p className="mb-0 text-sm text-muted">Os recibos serão disponibilizados após a confirmação dos pagamentos.</p> : <ul className="mt-3 list-none divide-y divide-line p-0">
      {query.data.map(receipt => <li key={receipt.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
        <div><p className="m-0 text-sm font-semibold">{money(receipt.amountCents / 100)} {receipt.voided ? "· Cancelado" : "· Pago"}</p><p className="m-0 text-xs text-muted">{new Date(receipt.paidAt).toLocaleDateString("pt-BR", { timeZone: "UTC" })}</p></div>
        <button type="button" className={buttonClasses.secondary.md} onClick={async () => {
          try { await apiDownload(`${path(tenantSlug)}/receipts/${receipt.id}`, `recibo-${receipt.id}.pdf`); setError(""); }
          catch { setError("Não foi possível baixar o recibo. Tente novamente."); }
        }}>Baixar PDF</button>
      </li>)}
    </ul>}
    {error && <p role="alert" className="text-sm text-danger">{error}</p>}
  </section>;
}
