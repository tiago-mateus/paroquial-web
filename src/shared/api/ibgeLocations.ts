import { useQuery } from "@tanstack/react-query";

export interface BrazilStateOption {
  uf: string;
  name: string;
}

export const BRAZIL_STATES: readonly BrazilStateOption[] = [
  { uf: "AC", name: "Acre" },
  { uf: "AL", name: "Alagoas" },
  { uf: "AP", name: "Amapá" },
  { uf: "AM", name: "Amazonas" },
  { uf: "BA", name: "Bahia" },
  { uf: "CE", name: "Ceará" },
  { uf: "DF", name: "Distrito Federal" },
  { uf: "ES", name: "Espírito Santo" },
  { uf: "GO", name: "Goiás" },
  { uf: "MA", name: "Maranhão" },
  { uf: "MT", name: "Mato Grosso" },
  { uf: "MS", name: "Mato Grosso do Sul" },
  { uf: "MG", name: "Minas Gerais" },
  { uf: "PA", name: "Pará" },
  { uf: "PB", name: "Paraíba" },
  { uf: "PR", name: "Paraná" },
  { uf: "PE", name: "Pernambuco" },
  { uf: "PI", name: "Piauí" },
  { uf: "RJ", name: "Rio de Janeiro" },
  { uf: "RN", name: "Rio Grande do Norte" },
  { uf: "RS", name: "Rio Grande do Sul" },
  { uf: "RO", name: "Rondônia" },
  { uf: "RR", name: "Roraima" },
  { uf: "SC", name: "Santa Catarina" },
  { uf: "SP", name: "São Paulo" },
  { uf: "SE", name: "Sergipe" },
  { uf: "TO", name: "Tocantins" },
] as const;

const VALID_UFS = new Set(BRAZIL_STATES.map((state) => state.uf));

interface IbgeMunicipio {
  id: number;
  nome: string;
}

const memoryCache = new Map<string, string[]>();

export async function fetchCitiesByState(uf: string, signal?: AbortSignal): Promise<string[]> {
  const normalized = uf.trim().toUpperCase();
  if (!VALID_UFS.has(normalized)) return [];

  const cached = memoryCache.get(normalized);
  if (cached) return cached;

  const timeout = typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function"
    ? AbortSignal.timeout(8000)
    : undefined;
  const combinedSignal =
    signal && timeout && typeof AbortSignal.any === "function"
      ? AbortSignal.any([signal, timeout])
      : signal ?? timeout;

  const response = await fetch(
    `https://servicodados.ibge.gov.br/api/v1/localidades/estados/${encodeURIComponent(normalized)}/municipios?orderBy=nome`,
    { signal: combinedSignal },
  );
  if (!response.ok) {
    throw new Error("Não foi possível carregar as cidades do estado selecionado.");
  }
  const data = (await response.json()) as IbgeMunicipio[];
  const cities = Array.isArray(data)
    ? [...new Set(data.map((item) => item.nome?.trim()).filter((name): name is string => Boolean(name)))]
    : [];

  if (cities.length > 0) {
    memoryCache.set(normalized, cities);
  }
  return cities;
}

export function useBrazilCities(uf: string) {
  const normalized = uf.trim().toUpperCase();
  return useQuery({
    queryKey: ["ibge-cities", normalized],
    queryFn: ({ signal }) => fetchCitiesByState(normalized, signal),
    enabled: VALID_UFS.has(normalized),
    staleTime: Infinity,
    gcTime: 1000 * 60 * 60,
    retry: 1,
  });
}
