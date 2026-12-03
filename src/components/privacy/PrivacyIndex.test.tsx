import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PrivacyIndex } from "./PrivacyIndex";

const ITEMS = [
  { id: "dados", title: "O que guardamos" },
  { id: "motivo", title: "Para que usamos" },
  { id: "direitos", title: "Seus direitos e contato" },
] as const;

const scrollIntoView = vi.fn();

function mockReducedMotion(reduce: boolean) {
  vi.spyOn(window, "matchMedia").mockImplementation(
    (query: string) =>
      ({
        matches: reduce && query.includes("prefers-reduced-motion"),
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
      }) as unknown as MediaQueryList,
  );
}

// Os destinos moram na página; aqui, um elemento por seção com o `id` que o índice procura.
function setup() {
  return render(
    <>
      <PrivacyIndex items={ITEMS} />
      {ITEMS.map((item) => (
        <section key={item.id} id={`privacidade-${item.id}`}>
          {item.title}
        </section>
      ))}
    </>,
  );
}

beforeEach(() => {
  scrollIntoView.mockReset();
  Element.prototype.scrollIntoView = scrollIntoView;
  window.location.hash = "";
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("PrivacyIndex", () => {
  it("é a navegação 'Nesta página', com um link por seção, na ordem, nomeado pelo título", () => {
    setup();
    const nav = screen.getByRole("navigation", { name: "Nesta página" });
    const links = Array.from(nav.querySelectorAll("a"));
    expect(links.map((link) => link.getAttribute("href"))).toEqual(
      ITEMS.map((item) => `#privacidade-${item.id}`),
    );
    for (const item of ITEMS) {
      expect(
        screen.getByRole("link", { name: item.title }),
      ).toBeInTheDocument();
    }
  });

  it("o clique rola suavemente até a seção, sem mudar o endereço", () => {
    mockReducedMotion(false);
    setup();
    fireEvent.click(screen.getByRole("link", { name: "Para que usamos" }));
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView).toHaveBeenCalledWith({
      behavior: "smooth",
      block: "start",
    });
    expect(scrollIntoView.mock.contexts[0]).toBe(
      document.getElementById("privacidade-motivo"),
    );
    expect(window.location.hash).toBe("");
  });

  it("com movimento reduzido a rolagem é instantânea", () => {
    mockReducedMotion(true);
    setup();
    fireEvent.click(screen.getByRole("link", { name: "O que guardamos" }));
    expect(scrollIntoView).toHaveBeenCalledWith({
      behavior: "auto",
      block: "start",
    });
  });

  it("clique com modificador (abrir em outra aba) segue o link e não rola", () => {
    setup();
    const link = screen.getByRole("link", { name: "Seus direitos e contato" });
    for (const modifier of [
      { ctrlKey: true },
      { metaKey: true },
      { shiftKey: true },
      { altKey: true },
    ]) {
      // `true` = o navegador não foi impedido de seguir o link.
      expect(fireEvent.click(link, modifier)).toBe(true);
    }
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it("sem a seção na página o link segue o âncora do navegador (não impede nada)", () => {
    render(<PrivacyIndex items={ITEMS} />);
    const link = screen.getByRole("link", { name: "O que guardamos" });
    expect(fireEvent.click(link)).toBe(true);
    expect(scrollIntoView).not.toHaveBeenCalled();
  });
});
