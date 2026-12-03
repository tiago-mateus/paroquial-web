import { describe, expect, it } from "vitest";
import { contrastRatio, readableTextColor } from "../../../shared/lib/color";
import { linksPageError, LINKS_TEMPLATE_IDS } from "../../../shared/api/linksPage";
import { resolveLinkSurface } from "../linkSurface";
import { linksTemplateList, linksTemplates } from "./registry";
import { mosaicSpans } from "./mosaicSpans";
import { resolveLinksPage } from "./resolve";

describe("resolveLinksPage", () => {
  it("mantém o modelo Institucional quando não há configuração gravada", () => {
    expect(resolveLinksPage(undefined, "Paróquia").template).toBe("institutional");
    expect(resolveLinksPage(null, "Paróquia").template).toBe("institutional");
  });

  it("usa o Clássico em configurações novas e quando o modelo é desconhecido", () => {
    expect(resolveLinksPage({ version: 1 }, "Paróquia").template).toBe("classic");
    expect(resolveLinksPage({ template: "futuro" as never }, "Paróquia").template).toBe("classic");
  });

  it("registra os seis modelos com identificadores estáveis", () => {
    expect([...LINKS_TEMPLATE_IDS]).toEqual(["classic", "institutional", "minimal", "compact", "featured", "mosaic"]);
    expect(linksTemplateList.map((template) => template.id)).toEqual([...LINKS_TEMPLATE_IDS]);
  });

  it("aplica os padrões de cada modelo e preserva o que a paróquia configurou", () => {
    expect(resolveLinksPage({ template: "classic" }, "P").style).toMatchObject({ radius: "full", align: "center", showDomains: false });
    expect(resolveLinksPage({ template: "institutional" }, "P").style).toMatchObject({ showDomains: false, showDescriptions: true });
    expect(resolveLinksPage({ template: "minimal" }, "P").style.appearance).toBe("minimal");
    expect(resolveLinksPage({ template: "compact", linkStyle: { radius: "sm", showDomains: true } }, "P").style).toMatchObject({ radius: "sm", showDomains: true });
  });

  it("guarda ajustes de outro modelo sem aplicá-los onde não são suportados", () => {
    const config = { header: { coverUrl: "https://site.com/capa.jpg", avatarUrl: "https://site.com/foto.jpg", description: "Texto" }, linkStyle: { background: "#112233", showDomains: true } };
    const classic = resolveLinksPage({ ...config, template: "classic" }, "P");
    expect(classic.header).toMatchObject({ coverUrl: null, avatarUrl: "https://site.com/foto.jpg", description: "Texto" });
    const mosaic = resolveLinksPage({ ...config, template: "mosaic" }, "P");
    expect(mosaic.style.showDomains).toBe(false);
    const institutional = resolveLinksPage({ ...config, template: "institutional" }, "P");
    expect(institutional.header).toMatchObject({ coverUrl: "https://site.com/capa.jpg", avatarUrl: null });
    expect(institutional.style.background).toBe("#112233");
  });

  it("descarta valores inválidos e usa o nome da paróquia quando o título está vazio", () => {
    const page = resolveLinksPage({ template: "classic", header: { title: "  ", avatarUrl: "javascript:alert(1)" }, linkStyle: { background: "azul", radius: "gigante" as never } }, "Paróquia São José");
    expect(page.header).toMatchObject({ title: "Paróquia São José", avatarUrl: null });
    expect(page.style).toMatchObject({ background: null, radius: "full" });
  });

  it("todo modelo declara as capacidades que o painel usa", () => {
    for (const template of linksTemplateList) {
      expect(template.name).toBeTruthy();
      expect(template.summary).toBeTruthy();
      expect(typeof template.capabilities.appearance).toBe("boolean");
    }
    expect(linksTemplates.mosaic.capabilities.featured).toBe(true);
    expect(linksTemplates.classic.capabilities.featured).toBe(false);
    expect(linksTemplates.institutional.capabilities.cover).toBe(true);
  });
});

describe("resolveLinkSurface", () => {
  const link = { id: "1", title: "Canal", url: "https://x.com", colorKey: "blue", order: 0 };
  const style = resolveLinksPage({ template: "classic" }, "P").style;

  it("respeita o modelo de botão próprio do link", () => {
    expect(resolveLinkSurface({ ...link, variant: "filled" }, { ...style, appearance: "outline" }).kind).toBe("own");
    expect(resolveLinkSurface({ ...link, variant: "pill" }, style, { tall: true }).style.borderRadius).toBe(28);
  });

  it("aplica o estilo da página quando o link usa o modelo padrão ou quando a paróquia pede", () => {
    expect(resolveLinkSurface({ ...link, variant: "default" }, { ...style, appearance: "outline" }).kind).toBe("outline");
    expect(resolveLinkSurface({ ...link, variant: "filled" }, { ...style, appearance: "outline", overrideLinks: true }).kind).toBe("outline");
  });

  it("escolhe um texto legível sobre o fundo preenchido, automático ou personalizado", () => {
    const auto = resolveLinkSurface(link, { ...style, appearance: "filled" });
    expect(contrastRatio(auto.style.backgroundColor as string, auto.style.color as string)).toBeGreaterThanOrEqual(4.5);
    const custom = resolveLinkSurface(link, { ...style, appearance: "filled", background: "#f1ca67" });
    expect(custom.style.color).toBe("#10231d");
    expect(contrastRatio("#f1ca67", custom.style.color as string)).toBeGreaterThanOrEqual(4.5);
  });

  it("preserva cores personalizadas legíveis e usa uma cor de leitura quando necessário", () => {
    const filled = { ...style, appearance: "filled" as const, background: "#777777" };
    const lowContrast = resolveLinkSurface(link, { ...filled, text: "#888888", icon: "#888888" });
    expect(contrastRatio("#777777", lowContrast.style.color as string)).toBeGreaterThanOrEqual(4.5);
    expect(lowContrast.iconStyle.color).toBe(lowContrast.style.color);
    expect(resolveLinkSurface(link, { ...filled, background: "#ffffff", text: "#264d78" }).style.color).toBe("#264d78");
  });
});

describe("cores e contraste", () => {
  it("calcula a razão de contraste WCAG", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 0);
    expect(contrastRatio("#777777", "#ffffff")).toBeLessThan(4.5);
    expect(readableTextColor("#17654d")).toBe("#ffffff");
    expect(readableTextColor("#f7f7ef")).toBe("#10231d");
  });
});

describe("mosaicSpans", () => {
  const ids = (count: number, featured: number[] = []) => Array.from({ length: count }, (_, index) => ({ featured: featured.includes(index) }));

  it("fecha a grade sem buracos com qualquer quantidade de links", () => {
    expect(mosaicSpans(ids(0))).toEqual([]);
    expect(mosaicSpans(ids(1))).toEqual([true]);
    expect(mosaicSpans(ids(2))).toEqual([false, false]);
    expect(mosaicSpans(ids(3))).toEqual([false, false, true]);
    expect(mosaicSpans(ids(5))).toEqual([false, false, false, false, true]);
  });

  it("destacados ocupam a largura toda e não deixam vizinho sozinho", () => {
    expect(mosaicSpans(ids(3, [1]))).toEqual([true, true, true]);
    expect(mosaicSpans(ids(4, [0]))).toEqual([true, false, false, true]);
    expect(mosaicSpans(ids(4, [2]))).toEqual([false, false, true, true]);
  });
});

describe("linksPageError", () => {
  it("aceita configurações válidas e ausentes", () => {
    expect(linksPageError(undefined)).toBeUndefined();
    expect(linksPageError({ version: 1, template: "mosaic", linkStyle: { background: "#17654d", radius: "lg" }, header: { avatarUrl: "https://x.com/a.jpg" } })).toBeUndefined();
  });

  it("rejeita modelo desconhecido, cor inválida, imagem não http e formatos errados", () => {
    expect(linksPageError({ template: "outro" })).toBeTruthy();
    expect(linksPageError({ linkStyle: { text: "vermelho" } })).toBeTruthy();
    expect(linksPageError({ header: { coverUrl: "ftp://x.com/a.jpg" } })).toBeTruthy();
    expect(linksPageError({ linkStyle: { radius: "enorme" } })).toBeTruthy();
    expect(linksPageError({ header: "texto" })).toBeTruthy();
    expect(linksPageError([])).toBeTruthy();
  });
});
