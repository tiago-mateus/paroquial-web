import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HomePrayerCard } from "./HomePrayerCard";

describe("HomePrayerCard", () => {
  let callback: IntersectionObserverCallback;
  let visibility: DocumentVisibilityState;
  let reduced: boolean;
  let onPreference: () => void;
  const disconnect = vi.fn();
  const observe = vi.fn();

  beforeEach(() => {
    vi.useFakeTimers();
    reduced = false;
    visibility = "visible";
    vi.spyOn(document, "visibilityState", "get").mockImplementation(() => visibility);
    vi.spyOn(window, "matchMedia").mockImplementation((query) => ({
      get matches() { return reduced; },
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: (_event: string, listener: EventListenerOrEventListenerObject | null) => {
        onPreference = () => {
          if (typeof listener === "function") listener(new Event("change"));
          else listener?.handleEvent(new Event("change"));
        };
      },
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
    vi.stubGlobal("IntersectionObserver", class {
      constructor(next: IntersectionObserverCallback) { callback = next; }
      observe = observe;
      disconnect = disconnect;
    });
    observe.mockClear();
    disconnect.mockClear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  function show() {
    const result = render(<MemoryRouter><HomePrayerCard href="/comunidade/paroquia" /></MemoryRouter>);
    const card = screen.getByRole("link", { name: /^Intenções de oração/ });
    const icon = card.querySelector(".home-prayer-card__icon");
    return { ...result, card, icon };
  }

  const tick = (ms: number) => act(() => vi.advanceTimersByTime(ms));
  const intersection = (ratio: number) => act(() => callback(
    [{ isIntersecting: ratio > 0, intersectionRatio: ratio } as IntersectionObserverEntry],
    {} as IntersectionObserver,
  ));
  const changeVisibility = (next: DocumentVisibilityState) => act(() => {
    visibility = next;
    document.dispatchEvent(new Event("visibilitychange"));
  });

  it("aguarda quatro segundos visível, respira por dois e limita a três vezes", () => {
    const { card, icon, unmount } = show();
    expect(observe).toHaveBeenCalledWith(card);
    expect(card).toHaveAttribute("href", "/comunidade/paroquia");
    intersection(0.2);
    tick(40_000);
    expect(icon).not.toHaveAttribute("data-breathing");
    intersection(1);
    tick(3_999);
    expect(icon).not.toHaveAttribute("data-breathing");
    tick(1);
    for (let i = 0; i < 3; i++) {
      expect(icon).toHaveAttribute("data-breathing", "true");
      tick(2_000);
      expect(icon).not.toHaveAttribute("data-breathing");
      if (i < 2) {
        tick(24_999);
        expect(icon).not.toHaveAttribute("data-breathing");
        tick(1);
      }
    }
    tick(27_000);
    expect(icon).not.toHaveAttribute("data-breathing");
    unmount();
    expect(disconnect).toHaveBeenCalledOnce();
  });

  it("cancela fora da tela ou em outra aba e espera após o retorno", () => {
    const { icon } = show();
    intersection(1);
    tick(3_000);
    intersection(0);
    tick(15_000);
    expect(icon).not.toHaveAttribute("data-breathing");
    changeVisibility("hidden");
    intersection(1);
    tick(20_000);
    expect(icon).not.toHaveAttribute("data-breathing");
    changeVisibility("visible");
    tick(4_000);
    expect(icon).toHaveAttribute("data-breathing");
    changeVisibility("hidden");
    expect(icon).not.toHaveAttribute("data-breathing");
  });

  it("respeita movimento reduzido e interrompe se a preferência mudar", () => {
    reduced = true;
    const { icon } = show();
    intersection(1);
    tick(45_000);
    expect(icon).not.toHaveAttribute("data-breathing");
    act(() => { reduced = false; onPreference(); });
    tick(4_000);
    expect(icon).toHaveAttribute("data-breathing");
    act(() => { reduced = true; onPreference(); });
    expect(icon).not.toHaveAttribute("data-breathing");
    tick(90_000);
    expect(icon).not.toHaveAttribute("data-breathing");
  });

  it("interrompe ao tocar no card e não reativa na mesma visita", () => {
    const { card, icon } = show();
    intersection(1);
    tick(4_000);
    expect(icon).toHaveAttribute("data-breathing");
    fireEvent.pointerDown(card);
    expect(icon).not.toHaveAttribute("data-breathing");
    expect(disconnect).toHaveBeenCalledOnce();
    tick(100_000);
    expect(icon).not.toHaveAttribute("data-breathing");
  });
});
