import { randomUUID } from "node:crypto";
import { get, put } from "@vercel/blob";
import { bannerArtworkMaxBytes, bannerArtworkPath, bannerArtworkTypes } from "../src/shared/api/bannerArtwork.js";
import launchSession from "./launch-session.js";

function error(message: string, status: number) {
  return Response.json({ message }, { status, headers: { "Cache-Control": "no-store" } });
}

async function parishSession(request: Request) {
  const headers = new Headers({ cookie: request.headers.get("cookie") ?? "" });
  if (process.env.VITE_FREEMIUM_ENABLED !== "true") {
    return launchSession.fetch(new Request(request.url, { headers }));
  }
  const origin = new URL(process.env.PAROQUIAL_API_ORIGIN ?? "");
  if (origin.protocol !== "https:") throw new Error("Invalid API origin");
  return fetch(new URL("/api/v1/auth/me", origin), { headers, redirect: "error", signal: AbortSignal.timeout(5000) });
}

function detectType(bytes: Uint8Array) {
  if ([137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => bytes[index] === byte)) return "image/png";
  if ([255, 216, 255].every((byte, index) => bytes[index] === byte)) return "image/jpeg";
  const text = new TextDecoder();
  if (text.decode(bytes.subarray(0, 4)) === "RIFF" && text.decode(bytes.subarray(8, 12)) === "WEBP") return "image/webp";
  return null;
}

export default {
  async fetch(request: Request) {
    const url = new URL(request.url);
    const tenant = url.searchParams.get("tenant") ?? "";
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(tenant) || tenant.length > 64) return error("Paróquia inválida.", 400);
    if (request.method !== "GET" && request.method !== "POST") return error("Método indisponível.", 405);

    try {
      if (request.method === "GET") {
        const id = url.searchParams.get("id") ?? "";
        if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id)) return error("Arte não encontrada.", 404);
        const artwork = await get(`banner-artwork/${tenant}/${id}`, { access: "private" });
        if (!artwork || artwork.statusCode !== 200) return error("Arte não encontrada.", 404);
        return new Response(artwork.stream, { headers: {
          "Content-Type": artwork.blob.contentType,
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "public, max-age=86400, immutable",
        } });
      }

      if (request.headers.get("origin") !== url.origin) return error("Envio não autorizado.", 403);
      const auth = await parishSession(request);
      if (auth.status === 401) return error("Entre novamente para enviar a arte.", 401);
      if (!auth.ok) return error("Não foi possível verificar sua sessão.", 503);
      const session = await auth.json();
      if (!Array.isArray(session.adminTenants) || !session.adminTenants.some((item: { slug: string }) => item.slug === tenant)) {
        return error("Envio não autorizado para esta paróquia.", 403);
      }

      const contentType = request.headers.get("content-type");
      if (!bannerArtworkTypes.some(type => type === contentType)) return error("Escolha uma arte em JPG, PNG ou WebP.", 415);
      if (Number(request.headers.get("content-length")) > bannerArtworkMaxBytes) return error("Escolha um arquivo de até 4 MB.", 413);
      const bytes = new Uint8Array(await request.arrayBuffer());
      if (bytes.length > bannerArtworkMaxBytes) return error("Escolha um arquivo de até 4 MB.", 413);
      const detectedType = detectType(bytes);
      if (!detectedType || detectedType !== contentType) return error("O arquivo não corresponde ao formato de imagem informado.", 415);

      const id = randomUUID();
      await put(`banner-artwork/${tenant}/${id}`, Buffer.from(bytes), { access: "private", contentType: detectedType, addRandomSuffix: false });
      const publicUrl = new URL(bannerArtworkPath, url.origin);
      publicUrl.search = new URLSearchParams({ tenant, id }).toString();
      return Response.json({ url: publicUrl.href }, { status: 201 });
    } catch {
      return error("O armazenamento de artes está indisponível. Tente novamente.", 503);
    }
  },
};
