import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import type { PublicChurch } from "../../../shared/api/churches";
import type { PublicLink } from "../../../shared/api/links";
import { LINKS_TEMPLATE_IDS, type LinksTemplateId } from "../../../shared/api/linksPage";
import { LinksPageView } from "../LinksPageView";

const tenant = { name: "Paróquia Nossa Senhora das Graças de Itaitinga", cidade: "Itaitinga", estado: "CE", homeHeader: null };
const churches = [{ id: "c1", tipo: "matriz", nome: "Matriz", urlImg: "" }] as unknown as PublicChurch[];
const link = (index: number, extra: Partial<PublicLink> = {}): PublicLink => ({
  id: `l${index}`, title: `Canal ${index}`, url: `https://site${index}.com.br/pagina`, iconKey: "link", colorKey: "blue", variant: "default", order: index, isActive: true, ...extra,
});
const many = Array.from({ length: 24 }, (_, index) => link(index));

function renderView(template: LinksTemplateId, links: PublicLink[], extra: { churches?: PublicChurch[] | null; config?: object } = {}) {
  return render(<MemoryRouter>
    <LinksPageView tenantSlug="itaitinga" tenant={tenant} links={links} churches={extra.churches === undefined ? churches : extra.churches}
      config={{ version: 1, template, ...extra.config }} />
  </MemoryRouter>);
}

describe.each(LINKS_TEMPLATE_IDS)("modelo %s", (template) => {
  it("apresenta o nome da paróquia e os três atalhos internos", () => {
    renderView(template, [link(1), link(2)]);
    expect(screen.getByRole("heading", { level: 1, name: tenant.name })).toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: "Mais da paróquia" });
    expect(within(nav).getByRole("link", { name: /Agenda/ })).toHaveAttribute("href", "/calendario/itaitinga");
    expect(within(nav).getByRole("link", { name: /Igrejas/ })).toHaveAttribute("href", "/igrejas/itaitinga");
    expect(within(nav).getByRole("link", { name: /Início/ })).toHaveAttribute("href", "/inicio/itaitinga");
  });

  it("mostra o estado vazio sem links e mantém os atalhos", () => {
    renderView(template, []);
    expect(screen.getByText("Nenhum link disponível no momento.")).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Mais da paróquia" })).toBeInTheDocument();
  });

  it("funciona com um único link e com muitos links", () => {
    const single = renderView(template, [link(1)]);
    expect(screen.getAllByRole("link", { name: /Canal 1/ })).toHaveLength(1);
    single.unmount();
    renderView(template, many);
    expect(within(screen.getByRole("list", { name: "Links" })).getAllByRole("link")).toHaveLength(24);
  });

  it("quebra títulos extensos sem esconder o texto e abre os links em nova aba", () => {
    const title = "Inscrições abertas para o grande encontro de formação de catequistas e coordenadores de comunidades da paróquia";
    renderView(template, [link(1, { title })]);
    const item = screen.getByRole("link", { name: `${title} (abre em nova aba)` });
    expect(item).toHaveAttribute("target", "_blank");
    expect(item).toHaveAttribute("rel", "noopener noreferrer");
    expect(within(item).getByText(title)).toHaveClass("[overflow-wrap:anywhere]");
    expect(within(item).getByText(title).className).not.toMatch(/line-clamp|truncate/);
    const shortcuts = screen.getByRole("navigation", { name: "Mais da paróquia" });
    expect(item.compareDocumentPosition(shortcuts) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("não exige imagens e esconde o atalho de igrejas quando o mapa está indisponível", () => {
    renderView(template, [link(1)], { churches: null });
    expect(document.querySelectorAll("img")).toHaveLength(0);
    const nav = screen.getByRole("navigation", { name: "Mais da paróquia" });
    expect(within(nav).queryByRole("link", { name: /Igrejas/ })).not.toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: /Agenda/ })).toBeInTheDocument();
  });

  it("respeita a configuração dos atalhos", () => {
    renderView(template, [link(1)], { config: { shortcuts: { enabled: false } } });
    expect(screen.queryByRole("navigation", { name: "Mais da paróquia" })).not.toBeInTheDocument();
  });

  it("na prévia, os links não navegam", () => {
    const spy = vi.fn();
    render(<MemoryRouter><div onClick={(event) => spy(event.defaultPrevented)}>
      <LinksPageView preview tenantSlug="itaitinga" tenant={tenant} links={[link(1)]} config={{ template }} churches={churches} />
    </div></MemoryRouter>);
    fireEvent.click(screen.getByRole("link", { name: /Canal 1/ }));
    expect(spy).toHaveBeenCalledWith(true);
  });
});

describe("composições próprias", () => {
  it("mantém o destaque sem foto acionável e respeita a configuração de ícones", () => {
    renderView("featured", [link(1, { featured: true })], { config: { linkStyle: { showIcons: false } } });
    const item = within(screen.getByRole("list", { name: "Em destaque" })).getByRole("link", { name: /Canal 1/ });
    expect(item).toHaveAttribute("href", "https://site1.com.br/pagina");
    expect(item.querySelector("img")).toBeNull();
    expect(item.querySelectorAll("svg")).toHaveLength(1);
    expect(screen.queryByRole("heading", { name: "Outros canais" })).not.toBeInTheDocument();
  });

  it("mostra a quantidade de locais disponíveis no atalho institucional", () => {
    renderView("institutional", [link(1)], { churches: [...churches, { ...churches[0], id: "c2" }] });
    const item = screen.getByRole("link", { name: /Igrejas.*2 locais no mapa/ });
    expect(item).toHaveAttribute("href", "/igrejas/itaitinga");
  });

  it("Destaque separa os links destacados e usa a imagem do destaque", () => {
    renderView("featured", [link(1, { featured: true, imageUrl: "https://site.com/festa.jpg", description: "Inscrições até sexta" }), link(2), link(3)]);
    const highlighted = screen.getByRole("list", { name: "Em destaque" });
    expect(within(highlighted).getAllByRole("link")).toHaveLength(1);
    expect(highlighted.querySelector("img")).toHaveAttribute("src", "https://site.com/festa.jpg");
    expect(within(highlighted).getByText("Inscrições até sexta")).toBeInTheDocument();
    expect(within(screen.getByRole("list", { name: "Outros links" })).getAllByRole("link")).toHaveLength(2);
  });

  it("Mosaico faz o destacado e o cartão isolado ocuparem a largura toda", () => {
    renderView("mosaic", [link(1), link(2, { featured: true }), link(3)]);
    const items = within(screen.getByRole("list", { name: "Links" })).getAllByRole("listitem");
    expect(items.map((item) => item.className.includes("col-span-2"))).toEqual([true, true, true]);
  });

  it("Institucional mostra a capa quando há foto e Clássico mostra a foto de perfil", () => {
    renderView("institutional", [link(1)], { config: { header: { coverUrl: "https://site.com/capa.jpg" } } });
    expect(document.querySelector("img")).toHaveAttribute("src", "https://site.com/capa.jpg");
  });

  it("Clássico usa a foto de perfil configurada", () => {
    renderView("classic", [link(1)], { config: { header: { avatarUrl: "https://site.com/perfil.jpg" } } });
    expect(document.querySelector("img")).toHaveAttribute("src", "https://site.com/perfil.jpg");
  });

  it("descrições e domínios seguem as opções de exibição", () => {
    renderView("classic", [link(1, { description: "Notícias da semana" })], { config: { linkStyle: { showDescriptions: true, showDomains: true } } });
    const item = screen.getByRole("link", { name: /Canal 1/ });
    expect(within(item).getByText("Notícias da semana")).toBeInTheDocument();
    expect(within(item).getByText("site1.com.br")).toBeInTheDocument();
    expect(item).toHaveAccessibleDescription("Notícias da semana site1.com.br");
  });

  it("omite o domínio repetido de uma plataforma já identificada no rótulo", () => {
    renderView("institutional", [
      link(1, { title: "WhatsApp da secretaria", url: "https://wa.me/5511999999999", description: "Segunda a sexta" }),
      link(2, { title: "Informações", url: "https://youtube.com/@paroquia" }),
    ], { config: { linkStyle: { showDescriptions: true, showDomains: true } } });
    const whatsapp = screen.getByRole("link", { name: /WhatsApp da secretaria/ });
    expect(whatsapp).toHaveAttribute("href", "https://wa.me/5511999999999");
    expect(within(whatsapp).getByText("Segunda a sexta")).toBeInTheDocument();
    expect(within(whatsapp).queryByText("wa.me")).not.toBeInTheDocument();
    expect(within(screen.getByRole("link", { name: /Informações/ })).getByText("youtube.com")).toBeInTheDocument();
  });

  it("o estilo da página muda a aparência dos links sem modelo próprio e preserva os demais", () => {
    renderView("compact", [link(1), link(2, { variant: "filled" })], { config: { linkStyle: { appearance: "filled", background: "#17654d" } } });
    expect(screen.getByRole("link", { name: /Canal 1/ })).toHaveStyle({ backgroundColor: "#17654d", color: "#ffffff" });
    expect(screen.getByRole("link", { name: /Canal 2/ })).not.toHaveStyle({ backgroundColor: "#17654d" });
  });
});
