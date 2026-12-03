import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import AuthLayout from "./layout";

function setup() {
  return render(
    <TooltipProvider>
      <AuthLayout>
        <p>conteúdo da página</p>
      </AuthLayout>
    </TooltipProvider>,
  );
}

describe("AuthLayout", () => {
  it("tem o cabeçalho público e UM só <main>, com o conteúdo da página dentro", () => {
    setup();
    expect(screen.getByRole("banner")).toBeInTheDocument();
    const mains = screen.getAllByRole("main");
    expect(mains).toHaveLength(1);
    expect(
      within(mains[0] as HTMLElement).getByText("conteúdo da página"),
    ).toBeInTheDocument();
  });

  it("o cabeçalho vem antes do <main> e não o contém", () => {
    setup();
    const banner = screen.getByRole("banner");
    const main = screen.getByRole("main");
    expect(
      banner.compareDocumentPosition(main) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(main).not.toContainElement(banner);
  });

  it("a página aninhada não ganha um segundo <main>", () => {
    render(
      <TooltipProvider>
        <AuthLayout>
          <section aria-label="Entrar" />
        </AuthLayout>
      </TooltipProvider>,
    );
    expect(screen.getAllByRole("main")).toHaveLength(1);
    expect(
      within(screen.getByRole("main")).getByRole("region", { name: "Entrar" }),
    ).toBeInTheDocument();
  });
});
