export type CepAddress = {
  cep: string;
  street: string;
  neighborhood: string;
  city: string;
  state: string;
  formatted: string;
};

export function formatCep(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 8);
  return digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits;
}

export async function lookupCep(raw: string, signal?: AbortSignal): Promise<CepAddress | null> {
  const digits = raw.replace(/\D/g, "");
  if (digits.length !== 8) return null;
  const response = await fetch(`https://viacep.com.br/ws/${digits}/json/`, { signal });
  if (!response.ok) throw new Error("Não foi possível consultar o CEP.");
  const data = (await response.json()) as {
    erro?: boolean;
    logradouro?: string;
    bairro?: string;
    localidade?: string;
    uf?: string;
  };
  if (data.erro) return null;
  const street = data.logradouro?.trim() ?? "";
  const neighborhood = data.bairro?.trim() ?? "";
  const city = data.localidade?.trim() ?? "";
  const state = data.uf?.trim() ?? "";
  const cityState = [city, state].filter(Boolean).join(" - ");
  const formatted = [street, neighborhood, cityState].filter(Boolean).join(", ");
  return { cep: digits, street, neighborhood, city, state, formatted };
}
