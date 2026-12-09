import { afterEach, describe, expect, it, vi } from "vitest";
import { get, put } from "@vercel/blob";
import bannerArtwork from "../api/banner-artwork";

vi.mock("@vercel/blob", () => ({ get: vi.fn(), put: vi.fn() }));
vi.mock("../api/launch-session.js", () => ({
  default: { fetch: () => Response.json({ adminTenants: [{ slug: "sao-jose" }] }) },
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

const origin = "https://paroquial.test";
const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
function upload(tenant: string, body: BodyInit, type = "image/png") {
  vi.stubEnv("VITE_FREEMIUM_ENABLED", "false");
  return bannerArtwork.fetch(new Request(origin + "/api/banner-artwork?tenant=" + tenant, {
    method: "POST", headers: { Origin: origin, "Content-Type": type }, body,
  }));
}

describe("banner artwork", () => {
  it("saves an image under its parish and returns an address that serves the image", async () => {
    const uploaded = await upload("sao-jose", png);
    expect(uploaded.status).toBe(201);
    const { url } = await uploaded.json();
    const pathname = "banner-artwork/sao-jose/" + new URL(url).searchParams.get("id");
    expect(put).toHaveBeenCalledWith(pathname, Buffer.from(png), {
      access: "private", contentType: "image/png", addRandomSuffix: false,
    });

    vi.mocked(get).mockResolvedValueOnce({
      statusCode: 200, stream: new Response(png).body!, blob: { contentType: "image/png" },
    } as NonNullable<Awaited<ReturnType<typeof get>>>);
    const image = await bannerArtwork.fetch(new Request(url));
    expect(get).toHaveBeenCalledWith(pathname, { access: "private" });
    expect(image.headers.get("Content-Type")).toBe("image/png");
    expect(new Uint8Array(await image.arrayBuffer())).toEqual(png);
  });

  it("rejects uploads for another parish and rejects mismatched image formats", async () => {
    expect((await upload("outra-paroquia", png)).status).toBe(403);
    expect((await upload("sao-jose", png, "image/jpeg")).status).toBe(415);
    expect(put).not.toHaveBeenCalled();
  });
});
