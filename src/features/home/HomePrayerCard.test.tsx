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
    return { ...result, card };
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

  it("balança ao entrar na tela e uma segunda vez após dez segundos", () => {
    const { card, unmount } = show();
    expect(observe).toHaveBeenCalledWith(card);
    expect(card).toHaveAttribute("href", "/comunidade/paroquia");
    intersection(0.2);
    tick(40_000);
    expect(card).not.toHaveAttribute("data-swaying");
    intersection(1);
    tick(0);
    expect(card).toHaveAttribute("data-swaying", "true");
    tick(450);
    expect(card).not.toHaveAttribute("data-swaying");
    tick(9_549);
    expect(card).not.toHaveAttribute("data-swaying");
    tick(1);
    expect(card).toHaveAttribute("data-swaying", "true");
    tick(450);
    expect(card).not.toHaveAttribute("data-swaying");
    tick(9_550);
    expect(card).not.toHaveAttribute("data-swaying");
    intersection(0);
    intersection(1);
    tick(30_000);
    expect(card).not.toHaveAttribute("data-swaying");
    unmount();
    expect(disconnect).toHaveBeenCalledOnce();
  });

  it("cancela fora da tela ou em outra aba e espera após o retorno", () => {
    const { card } = show();
    intersection(1);
    intersection(0);
    tick(15_000);
    expect(card).not.toHaveAttribute("data-swaying");
    changeVisibility("hidden");
    intersection(1);
    tick(20_000);
    expect(card).not.toHaveAttribute("data-swaying");
    changeVisibility("visible");
    tick(0);
    expect(card).toHaveAttribute("data-swaying");
    changeVisibility("hidden");
    expect(card).not.toHaveAttribute("data-swaying");
  });

  it("respeita movimento reduzido e interrompe se a preferência mudar", () => {
    reduced = true;
    const { card } = show();
    intersection(1);
    tick(45_000);
    expect(card).not.toHaveAttribute("data-swaying");
    act(() => { reduced = false; onPreference(); });
    tick(0);
    expect(card).toHaveAttribute("data-swaying");
    act(() => { reduced = true; onPreference(); });
    expect(card).not.toHaveAttribute("data-swaying");
    tick(90_000);
    expect(card).not.toHaveAttribute("data-swaying");
  });

  it("interrompe ao tocar no card e não reativa na mesma visita", () => {
    const { card } = show();
    intersection(1);
    tick(0);
    expect(card).toHaveAttribute("data-swaying");
    fireEvent.pointerDown(card);
    expect(card).not.toHaveAttribute("data-swaying");
    expect(disconnect).toHaveBeenCalledOnce();
    tick(100_000);
    expect(card).not.toHaveAttribute("data-swaying");
  });
});
