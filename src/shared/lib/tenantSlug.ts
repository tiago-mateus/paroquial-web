export const reservedTenantSlugs = new Set(["api", "admin", "gestao", "login", "assinar", "assinatura", "termos", "privacidade", "recuperar-senha", "redefinir-senha", "docs", "assets"]);
export function tenantSlugError(value: string) {
  if (!value || value.length > 64 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) return "Use até 64 letras minúsculas, números e hífens, sem espaços ou acentos.";
  if (reservedTenantSlugs.has(value)) return "Este identificador é reservado. Escolha outro.";
}
