import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";

import { PublicHeader } from "@/components/app-shell/PublicHeader";
import { TooltipProvider } from "@/components/ui/tooltip";
import { THEME_INIT_SCRIPT } from "@/lib/theme";

function setup() {
  return render(
    <TooltipProvider>
      <PublicHeader />
    </TooltipProvider>,
  );
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = "";
  new Function(THEME_INIT_SCRIPT)();
});

describe("PublicHeader", () => {
  it("é o cabeçalho da página (banner) e traz a marca", () => {
    setup();
    const banner = screen.getByRole("banner");
    expect(within(banner).getByText("Closery")).toBeInTheDocument();
  });

  it("a marca vem antes do switch de tema, na ordem de leitura e de foco", () => {
    setup();
    const banner = screen.getByRole("banner");
    const brand = within(banner).getByText("Closery");
    const themeSwitch = within(banner).getByRole("switch", {
      name: "Tema escuro",
    });
    expect(
      brand.compareDocumentPosition(themeSwitch) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("com `action`, o controle extra fica no cabeçalho, depois da marca e antes do switch de tema", () => {
    render(
      <TooltipProvider>
        <PublicHeader action={<a href="/entrar">Voltar</a>} />
      </TooltipProvider>,
    );
    const banner = screen.getByRole("banner");
    const brand = within(banner).getByText("Closery");
    const action = within(banner).getByRole("link", { name: "Voltar" });
    const themeSwitch = within(banner).getByRole("switch", {
      name: "Tema escuro",
    });
    expect(
      brand.compareDocumentPosition(action) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      action.compareDocumentPosition(themeSwitch) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("sem `action` o cabeçalho só tem a marca e o switch de tema", () => {
    setup();
    const banner = screen.getByRole("banner");
    expect(within(banner).queryByRole("link")).not.toBeInTheDocument();
    expect(within(banner).getAllByRole("switch")).toHaveLength(1);
  });

  it("o switch de tema do cabeçalho troca o tema do documento", async () => {
    setup();
    const themeSwitch = screen.getByRole("switch", { name: "Tema escuro" });
    expect(themeSwitch).toBeChecked();

    await userEvent.click(themeSwitch);

    expect(themeSwitch).not.toBeChecked();
    expect(document.documentElement).not.toHaveClass("dark");
  });
});
