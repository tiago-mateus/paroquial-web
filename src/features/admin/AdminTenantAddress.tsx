import { publicParishPath } from "../../shared/lib/publicParishRoutes";
import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { renameTenant } from "../../shared/api/tenants";
import { tenantSlugError } from "../../shared/lib/tenantSlug";
import type { LoginSession } from "../auth/auth.api";
import { AdminSurface, AdminSurfaceHeader } from "./AdminPage";
import { fieldClassName, labelClassName } from "./AdminFormStyles";
import { buttonClasses } from "../../shared/styles/controls";

export function AdminTenantAddress({ tenantSlug, disabled = false }: { tenantSlug: string; disabled?: boolean }) {
  const [slug, setSlug] = useState(tenantSlug);
  const [review, setReview] = useState(false);
  const navigate = useNavigate();
  const client = useQueryClient();
  const invalid = tenantSlugError(slug);
  const changed = slug !== tenantSlug;
  const mutation = useMutation({
    mutationFn: () => renameTenant(tenantSlug, slug),
    onSuccess: tenant => {
      // Preserve browser-stored themes too; the shared theme moves in the database transaction.
      try {
        const theme = localStorage.getItem("paroquial-theme:" + tenantSlug);
        if (theme) { localStorage.setItem("paroquial-theme:" + tenant.slug, theme); localStorage.removeItem("paroquial-theme:" + tenantSlug); }
      } catch { /* The shared theme remains available if browser storage is blocked. */ }
      client.setQueryData(["tenant", tenant.slug], tenant);
      client.setQueryData<LoginSession>(["session"], current => current ? { ...current, adminTenants: current.adminTenants.map(item => item.slug === tenantSlug ? { ...item, slug: tenant.slug } : item) } : current);
      void client.invalidateQueries({ queryKey: ["session"], refetchType: "none" });
      client.removeQueries({ predicate: query => query.queryKey.includes(tenantSlug) });
      toast.success("Endereço da paróquia atualizado");
      navigate(`/${tenant.slug}/admin/paroquia/dados`, { replace: true });
    },
  });
  function submit(event: FormEvent) {
    event.preventDefault();
    if (invalid || !changed || disabled || mutation.isPending) return;
    if (!review) { setReview(true); return; }
    mutation.mutate();
  }
  const error = mutation.error && typeof mutation.error === "object" && "code" in mutation.error && mutation.error.code === "SLUG_TAKEN"
    ? "Este identificador já está em uso. Escolha outro." : mutation.isError ? "Não foi possível alterar o endereço. Seus dados foram mantidos. Tente novamente." : undefined;
  return <AdminSurface labelledBy="tenant-address-title" className="w-full max-w-3xl">
    <AdminSurfaceHeader id="tenant-address-title" title="Endereço do site" description="Altere o identificador usado no endereço público da paróquia." />
    <form onSubmit={submit} className="mt-5 grid gap-4" noValidate>
      <fieldset disabled={disabled || mutation.isPending} className="m-0 min-w-0 border-0 p-0">
        <label className={labelClassName} htmlFor="tenant-address">Identificador da paróquia</label>
        <input id="tenant-address" value={slug} maxLength={64} autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="off" onChange={event => { setSlug(event.target.value); setReview(false); mutation.reset(); }} aria-invalid={Boolean((changed && invalid) || error)} aria-describedby="tenant-address-help tenant-address-preview tenant-address-error" className={fieldClassName} />
        <p id="tenant-address-help" className="mb-0 mt-2 text-sm leading-6 text-muted">Exemplo: sao-jose. Use letras minúsculas, números e hífens.</p>
        <p id="tenant-address-preview" className="mb-0 mt-2 break-all text-sm text-muted">Novo endereço: <strong className="text-ink">{publicParishPath("home", slug || "identificador")}</strong></p>
        <p id="tenant-address-error" role={(changed && invalid) || error ? "alert" : undefined} className="mb-0 mt-2 text-sm text-danger">{changed && invalid ? invalid : error}</p>
        {disabled ? <p className="mb-0 mt-2 text-sm text-muted">Salve os dados acima antes de alterar o endereço.</p> : null}
        {review ? <div className="mt-4 rounded-xl border border-line bg-canvas p-4"><h3 className="m-0 text-base font-semibold">Confirmar novo endereço?</h3><p className="mb-0 mt-2 break-words text-sm leading-6 text-muted">De <span className="break-all">{publicParishPath("home", tenantSlug)}</span> para <strong className="break-all text-ink">{publicParishPath("home", slug)}</strong>. Seus dados serão preservados e você será levado ao novo painel. Atualize os links que divulga à comunidade.</p></div> : null}
        <div className="mt-4 flex flex-wrap gap-2">
          {review ? <button type="button" onClick={() => { setReview(false); mutation.reset(); }} className={buttonClasses.secondary.md}>Voltar</button> : null}
          <button type="submit" disabled={!changed || Boolean(invalid) || disabled || mutation.isPending} className={buttonClasses.primary.md}>{mutation.isPending ? "Alterando…" : review ? "Confirmar novo endereço" : "Revisar alteração"}</button>
        </div>
      </fieldset>
    </form>
  </AdminSurface>;
}
