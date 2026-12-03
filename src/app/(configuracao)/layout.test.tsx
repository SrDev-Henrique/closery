import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import SetupLayout from "./layout";

const mocks = vi.hoisted(() => ({ gate: vi.fn() }));

vi.mock("@/components/visual/VisualTweaksGate", () => ({
  VisualTweaksGate: () => mocks.gate(),
}));

function renderLayout() {
  return render(
    <SetupLayout>
      <p>conteúdo da página</p>
    </SetupLayout>,
  );
}

beforeEach(() => {
  mocks.gate.mockReset();
  mocks.gate.mockImplementation(() => <div data-testid="tweaks-gate" />);
});

describe("SetupLayout ((configuracao))", () => {
  it("entrega a página sem casco: nenhum <main>, cabeçalho nem barra lateral (a tela tem os dela)", () => {
    const { container } = renderLayout();

    expect(screen.getByText("conteúdo da página")).toBeInTheDocument();
    expect(container.querySelector("main")).toBeNull();
    expect(screen.queryByRole("banner")).toBeNull();
    expect(screen.queryByRole("navigation")).toBeNull();
  });

  it("monta o portão do painel de Tweaks junto da página", () => {
    renderLayout();

    expect(screen.getByTestId("tweaks-gate")).toBeInTheDocument();
  });

  it("com o portão ainda sem resolver (a sessão é lida nele), a página aparece: ele está dentro de um <Suspense>", () => {
    mocks.gate.mockImplementation(() => {
      throw new Promise(() => {});
    });

    renderLayout();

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
