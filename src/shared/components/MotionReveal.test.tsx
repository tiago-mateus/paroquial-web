import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MotionReveal } from "./MotionReveal";

describe("MotionReveal", () => {
  it("mantém conteúdo fechado inacessível e com overflow-hidden", () => {
    const { container } = render(
      <MotionReveal open={false} allowOverflow>
        <button type="button">Ação interna</button>
      </MotionReveal>,
    );
    const outer = container.firstElementChild as HTMLElement;
    const inner = outer.firstElementChild as HTMLElement;
    expect(outer).toHaveAttribute("aria-hidden", "true");
    expect(outer).toHaveAttribute("inert");
    expect(inner.className).toContain("overflow-hidden");
  });

  it("libera overflow-visible após transição e volta para overflow-hidden ao fechar", () => {
    const { container, rerender } = render(
      <MotionReveal open={false} allowOverflow>
        <input aria-label="Campo revelado" />
      </MotionReveal>,
    );
    const outer = container.firstElementChild as HTMLElement;
    const inner = outer.firstElementChild as HTMLElement;

    rerender(
      <MotionReveal open allowOverflow>
        <input aria-label="Campo revelado" />
      </MotionReveal>,
    );
    expect(outer).not.toHaveAttribute("inert");
    expect(outer).not.toHaveAttribute("aria-hidden");
    expect(outer.className).toContain("relative");
    expect(outer.className).toContain("z-10");
    expect(outer.className).toContain("focus-within:z-20");
    expect(outer.className).toContain("has-[[aria-expanded=true]]:z-30");
    expect(inner.className).toContain("overflow-hidden");

    const event = new Event("transitionend", { bubbles: true });
    Object.defineProperty(event, "propertyName", { value: "grid-template-rows" });
    fireEvent(outer, event);
    expect(inner.className).toContain("overflow-visible");

    rerender(
      <MotionReveal open={false} allowOverflow>
        <input aria-label="Campo revelado" />
      </MotionReveal>,
    );
    expect(inner.className).toContain("overflow-hidden");
    expect(outer).toHaveAttribute("inert");
  });

  it("libera overflow-visible imediatamente em foco ou clique dentro do conteúdo", () => {
    const { container, rerender } = render(
      <MotionReveal open={false} allowOverflow>
        <button type="button">Abrir lista</button>
      </MotionReveal>,
    );
    const inner = container.firstElementChild!.firstElementChild as HTMLElement;

    rerender(
      <MotionReveal open allowOverflow>
        <button type="button">Abrir lista</button>
      </MotionReveal>,
    );
    expect(inner.className).toContain("overflow-hidden");

    fireEvent.focus(screen.getByRole("button", { name: "Abrir lista" }));
    expect(inner.className).toContain("overflow-visible");

    rerender(
      <MotionReveal open={false} allowOverflow>
        <button type="button">Abrir lista</button>
      </MotionReveal>,
    );
    rerender(
      <MotionReveal open allowOverflow>
        <button type="button">Abrir lista</button>
      </MotionReveal>,
    );
    expect(inner.className).toContain("overflow-hidden");

    fireEvent.pointerDown(screen.getByRole("button", { name: "Abrir lista" }));
    expect(inner.className).toContain("overflow-visible");
  });
});
