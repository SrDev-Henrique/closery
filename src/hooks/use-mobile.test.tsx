import { act } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { isMobileViewport, useIsMobile } from "@/hooks/use-mobile";

/** Troca o `window.matchMedia` por uma consulta controlável (`matches` e o evento `change`). */
function stubViewport(initialMobile: boolean) {
  const original = window.matchMedia;
  const queries: string[] = [];
  const listeners = new Set<() => void>();
  let mobile = initialMobile;
  window.matchMedia = (query: string): MediaQueryList => {
    queries.push(query);
    return {
      get matches() {
        return mobile;
      },
      media: query,
      onchange: null,
      addEventListener: (_type: string, listener: () => void) => {
        listeners.add(listener);
      },
      removeEventListener: (_type: string, listener: () => void) => {
        listeners.delete(listener);
      },
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    } as unknown as MediaQueryList;
  };
  return {
    queries,
    setMobile(next: boolean) {
      mobile = next;
      for (const listener of listeners) listener();
    },
    restore() {
      window.matchMedia = original;
    },
  };
}

function Probe() {
  return <output>{String(useIsMobile())}</output>;
}

describe("useIsMobile", () => {
  let viewport: ReturnType<typeof stubViewport> | undefined;

  afterEach(() => {
    viewport?.restore();
    viewport = undefined;
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("no servidor vale false, mesmo com a janela de celular", () => {
    viewport = stubViewport(true);
    expect(renderToString(<Probe />)).toContain(">false<");
  });

  it("hidrata o HTML do servidor sem erro e depois mostra o valor real", async () => {
    viewport = stubViewport(true);
    const html = renderToString(<Probe />);
    const container = document.createElement("div");
    container.innerHTML = html;
    document.body.append(container);

    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    const recoverable = vi.fn();
    await act(async () => {
      hydrateRoot(container, <Probe />, { onRecoverableError: recoverable });
    });

    expect(recoverable).not.toHaveBeenCalled();
    expect(consoleError).not.toHaveBeenCalled();
    expect(container.querySelector("output")?.textContent).toBe("true");
  });

  it("acompanha a troca de largura (o change da consulta)", async () => {
    viewport = stubViewport(false);
    const container = document.createElement("div");
    document.body.append(container);
    const { createRoot } = await import("react-dom/client");
    await act(async () => {
      createRoot(container).render(<Probe />);
    });
    expect(container.querySelector("output")?.textContent).toBe("false");

    await act(async () => viewport?.setMobile(true));
    expect(container.querySelector("output")?.textContent).toBe("true");

    await act(async () => viewport?.setMobile(false));
    expect(container.querySelector("output")?.textContent).toBe("false");
  });
});

describe("isMobileViewport", () => {
  it("devolve o matches da consulta de 859px", () => {
    const viewport = stubViewport(true);
    try {
      expect(isMobileViewport()).toBe(true);
      expect(viewport.queries.at(-1)).toBe("(max-width: 859px)");
      viewport.setMobile(false);
      expect(isMobileViewport()).toBe(false);
    } finally {
      viewport.restore();
    }
  });
});
