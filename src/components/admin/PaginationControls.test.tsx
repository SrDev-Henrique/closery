import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { wait } from "../../../test/motion";
import { PaginationArrow, PaginationPageLink } from "./PaginationControls";

const mocks = vi.hoisted(() => ({ push: vi.fn(), start: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push }),
}));
vi.mock("@/components/app-shell/TransitionScope", () => ({
  useScopedTransition: () => [
    false,
    (callback: () => void) => {
      mocks.start();
      callback();
    },
  ],
}));

const TOOLTIP = '[data-slot="tooltip-content"]';

/** Troca o matchMedia: `phone` casa com consultas de largura máxima; `reduce` com prefers-reduced-motion. */
function stubMedia({ phone = false, reduce = false } = {}): () => void {
  const original = window.matchMedia;
  window.matchMedia = ((query: string): MediaQueryList => ({
    matches:
      (phone && /max-width/.test(query)) ||
      (reduce && /prefers-reduced-motion/.test(query)),
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia;
  return () => {
    window.matchMedia = original;
  };
}

/** Escuta o clique DEPOIS do React: guarda se alguém chamou preventDefault e impede a navegação do jsdom. */
function watchClicks() {
  let prevented = false;
  const listener = (event: MouseEvent) => {
    prevented = event.defaultPrevented;
    event.preventDefault();
  };
  document.addEventListener("click", listener);
  return {
    prevented: () => prevented,
    stop: () => document.removeEventListener("click", listener),
  };
}

function hover(element: HTMLElement) {
  fireEvent.pointerEnter(element, { pointerType: "mouse" });
  fireEvent.mouseEnter(element);
  fireEvent.pointerMove(element, { pointerType: "mouse" });
  fireEvent.mouseMove(element);
}

describe("PaginationControls", () => {
  let restore: () => void;
  let scrollTo: ReturnType<typeof vi.spyOn>;
  let clicks: ReturnType<typeof watchClicks>;

  beforeEach(() => {
    mocks.push.mockReset();
    mocks.start.mockReset();
    restore = stubMedia();
    scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    clicks = watchClicks();
  });

  afterEach(() => {
    clicks.stop();
    scrollTo.mockRestore();
    restore();
  });

  describe("PaginationPageLink", () => {
    it("clique primário: navega sem rolar pelo Next, escurece pelo escopo e rola a janela suave ao topo", async () => {
      const user = userEvent.setup();
      render(
        <PaginationPageLink
          href="/passagens?pagina=2"
          page={2}
          current={false}
        />,
      );

      await user.click(screen.getByRole("link", { name: "Página 2" }));

      expect(clicks.prevented()).toBe(true);
      expect(mocks.start).toHaveBeenCalledTimes(1);
      expect(mocks.push).toHaveBeenCalledWith("/passagens?pagina=2", {
        scroll: false,
      });
      expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
    });

    it("com movimento reduzido rola na hora, e a preferência é lida no clique (mudou depois da montagem)", async () => {
      const user = userEvent.setup();
      render(
        <PaginationPageLink
          href="/passagens?pagina=3"
          page={3}
          current={false}
        />,
      );

      restore();
      restore = stubMedia({ reduce: true });
      await user.click(screen.getByRole("link", { name: "Página 3" }));

      expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "auto" });
    });

    it.each([
      ["Ctrl", { ctrlKey: true }],
      ["Cmd", { metaKey: true }],
      ["Shift", { shiftKey: true }],
      ["Alt", { altKey: true }],
      ["botão do meio", { button: 1 }],
    ])("%s: segue o navegador (nenhum preventDefault, push nem rolagem)", (_name, init) => {
      render(
        <PaginationPageLink
          href="/passagens?pagina=2"
          page={2}
          current={false}
        />,
      );

      fireEvent.click(screen.getByRole("link", { name: "Página 2" }), init);

      expect(clicks.prevented()).toBe(false);
      expect(mocks.push).not.toHaveBeenCalled();
      expect(mocks.start).not.toHaveBeenCalled();
      expect(scrollTo).not.toHaveBeenCalled();
    });

    it("a página atual tem aria-current e o clique nela não navega nem rola", async () => {
      const user = userEvent.setup();
      render(
        <PaginationPageLink href="/passagens?pagina=2" page={2} current />,
      );

      const link = screen.getByRole("link", { name: "Página 2" });
      expect(link).toHaveAttribute("aria-current", "page");
      expect(link).toHaveClass("bg-primary", "text-primary-foreground");
      await user.click(link);

      expect(mocks.push).not.toHaveBeenCalled();
      expect(scrollTo).not.toHaveBeenCalled();
    });

    it("40×40 mínimo, Satoshi 700 14px tabular-nums e foco por anel", () => {
      render(<PaginationPageLink href="/passagens" page={1} current={false} />);
      const link = screen.getByRole("link", { name: "Página 1" });
      expect(link).toHaveClass(
        "h-10",
        "min-w-10",
        "font-heading",
        "text-sm",
        "font-bold",
        "tabular-nums",
        "focus-visible:ring-3",
      );
      expect(link).toHaveAttribute("href", "/passagens");
    });

    it("Enter no link navega como o clique", async () => {
      const user = userEvent.setup();
      render(
        <PaginationPageLink
          href="/passagens?pagina=4"
          page={4}
          current={false}
        />,
      );
      screen.getByRole("link", { name: "Página 4" }).focus();
      await user.keyboard("{Enter}");
      expect(mocks.push).toHaveBeenCalledWith("/passagens?pagina=4", {
        scroll: false,
      });
    });
  });

  describe("PaginationArrow", () => {
    function arrows(props: { previous: string | null; next: string | null }) {
      return render(
        <TooltipProvider>
          <PaginationArrow
            direction="previous"
            href={props.previous}
            label="Anterior"
          />
          <PaginationArrow direction="next" href={props.next} label="Próxima" />
        </TooltipProvider>,
      );
    }

    it("com destino é um link com o nome da ação, e o clique navega e rola ao topo", async () => {
      const user = userEvent.setup();
      arrows({ previous: "/passagens", next: "/passagens?pagina=3" });

      const next = screen.getByRole("link", { name: "Próxima" });
      expect(next).toHaveAttribute("href", "/passagens?pagina=3");
      await user.click(next);

      expect(mocks.push).toHaveBeenCalledWith("/passagens?pagina=3", {
        scroll: false,
      });
      expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
      expect(screen.getByRole("link", { name: "Anterior" })).toHaveAttribute(
        "href",
        "/passagens",
      );
    });

    it("sem destino é um botão aria-disabled, focável, sem disabled e a .35; clique e teclado não fazem nada", async () => {
      const user = userEvent.setup();
      arrows({ previous: null, next: "/passagens?pagina=2" });

      const previous = screen.getByRole("button", { name: "Anterior" });
      expect(previous).toHaveAttribute("aria-disabled", "true");
      expect(previous).not.toBeDisabled();
      expect(previous).not.toHaveAttribute("href");
      expect(previous).toHaveClass("opacity-35");
      expect(previous).not.toHaveClass("pointer-events-none");
      expect(previous.className).not.toMatch(/disabled:opacity-50/);

      await user.click(previous);
      previous.focus();
      expect(previous).toHaveFocus();
      await user.keyboard("{Enter}");
      await user.keyboard(" ");
      expect(mocks.push).not.toHaveBeenCalled();
      expect(scrollTo).not.toHaveBeenCalled();
    });

    it("a seta com destino não tem opacity-35 nem aria-disabled", () => {
      arrows({ previous: "/passagens", next: "/passagens?pagina=3" });
      for (const name of ["Anterior", "Próxima"]) {
        const arrow = screen.getByRole("link", { name });
        expect(arrow).not.toHaveClass("opacity-35");
        expect(arrow).not.toHaveAttribute("aria-disabled");
      }
    });

    it("desktop: texto visível, 40px, Satoshi 700 14px, padding assimétrico e ícone de 16px", () => {
      arrows({ previous: "/passagens", next: "/passagens?pagina=3" });
      const previous = screen.getByRole("link", { name: "Anterior" });
      const next = screen.getByRole("link", { name: "Próxima" });
      for (const arrow of [previous, next]) {
        expect(arrow).toHaveClass(
          "h-10",
          "gap-1.5",
          "rounded-full",
          "font-heading",
          "text-sm",
          "font-bold",
        );
        expect(arrow.querySelector("svg")).toHaveClass("size-4");
        expect(arrow.querySelector("svg")).toHaveAttribute(
          "aria-hidden",
          "true",
        );
      }
      expect(previous).toHaveClass("pr-3.5", "pl-2.5");
      expect(next).toHaveClass("pr-2.5", "pl-3.5");
    });

    it("celular: alvo de 44×44 só com ícone (o texto vira sr-only) e o aria-label fica", () => {
      arrows({ previous: null, next: "/passagens?pagina=2" });
      for (const name of ["Anterior", "Próxima"]) {
        const arrow = screen.getByRole(
          name === "Anterior" ? "button" : "link",
          {
            name,
          },
        );
        expect(arrow).toHaveClass("max-md:size-11", "max-md:px-0");
        expect(arrow).toHaveAttribute("aria-label", name);
        expect(arrow.querySelector("span")).toHaveClass("max-md:sr-only");
      }
    });

    it("abaixo de 860 o tooltip abre por hover, na seta ativa e na desabilitada", async () => {
      restore();
      restore = stubMedia({ phone: true });
      arrows({ previous: null, next: "/passagens?pagina=2" });

      hover(screen.getByRole("link", { name: "Próxima" }));
      await waitFor(() =>
        expect(document.querySelector(TOOLTIP)?.textContent).toBe("Próxima"),
      );

      hover(screen.getByRole("button", { name: "Anterior" }));
      await waitFor(() =>
        expect(document.querySelector(TOOLTIP)?.textContent).toBe("Anterior"),
      );
    });

    it("a partir de 860 o tooltip nunca abre (o texto já está visível)", async () => {
      arrows({ previous: null, next: "/passagens?pagina=2" });

      hover(screen.getByRole("link", { name: "Próxima" }));
      hover(screen.getByRole("button", { name: "Anterior" }));
      await wait(60);

      expect(document.querySelector(TOOLTIP)).toBeNull();
    });
  });
});
