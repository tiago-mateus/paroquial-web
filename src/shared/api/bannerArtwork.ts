export const bannerArtworkPath = "/api/banner-artwork";
export const bannerArtworkMaxBytes = 4 * 1024 * 1024;
export const bannerArtworkTypes = ["image/jpeg", "image/png", "image/webp"] as const;

export function isBannerArtwork(url?: string | null) {
  if (!url || !URL.canParse(url)) return false;
  const parsed = new URL(url);
  return parsed.pathname === bannerArtworkPath && parsed.searchParams.has("id");
}

export async function uploadBannerArtwork(tenant: string, file: File) {
  if (!bannerArtworkTypes.some(type => type === file.type)) {
    throw new Error("Escolha uma arte em JPG, PNG ou WebP.");
  }
  if (file.size === 0 || file.size > bannerArtworkMaxBytes) {
    throw new Error("Escolha um arquivo de até 4 MB.");
  }

  const response = await fetch(bannerArtworkPath + "?" + new URLSearchParams({ tenant }), {
    method: "POST",
    headers: { "Content-Type": file.type },
    body: file,
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || typeof result?.url !== "string" || !isBannerArtwork(result.url)) {
    throw new Error(result?.message ?? "Não foi possível enviar a arte. Tente novamente.");
  }
  return result.url as string;
}
