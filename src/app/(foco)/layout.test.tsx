import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import FocusLayout from "./layout";

const mocks = vi.hoisted(() => ({ gate: vi.fn() }));

vi.mock("@/components/visual/VisualTweaksGate", () => ({
  VisualTweaksGate: () => mocks.gate(),
}));
vi.mock("@/components/app-shell/ThemeSwitch", () => ({
  ThemeSwitch: () => <div data-testid="theme-switch" />,
}));

function renderLayout() {
  return render(
    <FocusLayout>
      <p>conteúdo da página</p>
    </FocusLayout>,
  );
}

beforeEach(() => {
  mocks.gate.mockReset();
  mocks.gate.mockImplementation(() => <div data-testid="tweaks-gate" />);
});

describe("FocusLayout ((foco))", () => {
  it("a página fica num único <main>, depois do cabeçalho (marca e tema)", () => {
    const { container } = renderLayout();

    const mains = container.querySelectorAll("main");
    expect(mains).toHaveLength(1);
    expect(mains[0]).toContainElement(screen.getByText("conteúdo da página"));
    const header = screen.getByRole("banner");
    expect(header).toContainElement(screen.getByTestId("theme-switch"));
    expect(
      header.compareDocumentPosition(mains[0] as HTMLElement) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("monta o portão do painel de Tweaks, fora do <main> rolável", () => {
    const { container } = renderLayout();

    const gate = screen.getByTestId("tweaks-gate");
    expect(container.querySelector("main")).not.toContainElement(gate);
  });

  it("com o portão ainda sem resolver (a sessão é lida nele), a página aparece: ele está dentro de um <Suspense>", () => {
    mocks.gate.mockImplementation(() => {
      throw new Promise(() => {});
    });

    renderLayout();

    // Sem o <Suspense> em volta do portão, a suspensão subiria até a raiz e a página não sairia.
    expect(screen.getByText("conteúdo da página")).toBeInTheDocument();
    expect(screen.queryByTestId("tweaks-gate")).toBeNull();
  });

  it("portão que devolve null (ambiente que não é o visual): o layout é o de sempre", () => {
    mocks.gate.mockImplementation(() => null);

    renderLayout();

    expect(screen.getByText("conteúdo da página")).toBeInTheDocument();
    expect(screen.queryByTestId("tweaks-gate")).toBeNull();
  });
});
