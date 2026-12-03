import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Component, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { RequestSheet } from "@/components/solicitacoes/RequestSheet";
import { SheetTitle } from "@/components/ui/sheet";
import InterceptedRequestError from "./error";

const mocks = vi.hoisted(() => ({ back: vi.fn(), shouldThrow: true }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ back: mocks.back }),
  useParams: () => ({ id: "00000000-0000-4000-8000-000000000000" }),
}));

const TITLE = "Não foi possível abrir a solicitação.";

beforeEach(() => {
  mocks.back.mockReset();
  mocks.shouldThrow = true;
});

afterEach(() => {
  vi.restoreAllMocks();
});

// O que o Next faz: um boundary ACIMA da page; a page renderiza o RequestSheet e o filho lança.
class Boundary extends Component<
  { children: ReactNode },
  { failed: boolean; error: unknown }
> {
  state = { failed: false, error: null as unknown };

  static getDerivedStateFromError(error: unknown) {
    return { failed: true, error };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <InterceptedRequestError
        error={this.state.error}
        retry={() => this.setState({ failed: false, error: null })}
      />
    );
  }
}

function Content() {
  if (mocks.shouldThrow) throw new Error("falha interna com segredo hunter2");
  return <SheetTitle>Solicitação para Doca 3</SheetTitle>;
}

describe("error.tsx do detalhe interceptado", () => {
  it("mostra a mensagem DENTRO do painel (role=dialog com nome), não solta no shell", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <InterceptedRequestError error={new Error("falha")} retry={vi.fn()} />,
    );

    const dialog = screen.getByRole("dialog", { name: TITLE });
    expect(
      within(dialog).getByRole("heading", { name: TITLE }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "Tentar de novo" }),
    ).toBeInTheDocument();
  });

  it("o Fechar está no erro e volta no histórico uma vez só (Fechar e Escape juntos)", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <InterceptedRequestError error={new Error("falha")} retry={vi.fn()} />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Fechar" }));
    await userEvent.keyboard("{Escape}");

    expect(mocks.back).toHaveBeenCalledTimes(1);
  });

  it("'Tentar de novo' chama o retry uma vez e não fecha o painel", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const retry = vi.fn();
    render(
      <InterceptedRequestError error={new Error("falha")} retry={retry} />,
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Tentar de novo" }),
    );

    expect(retry).toHaveBeenCalledTimes(1);
    expect(mocks.back).not.toHaveBeenCalled();
  });

  it("não vaza a mensagem do erro na tela e registra só o resumo, como o (app)/error", () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    render(
      <InterceptedRequestError
        error={new Error("senha do banco: hunter2")}
        retry={vi.fn()}
      />,
    );

    expect(screen.queryByText(/hunter2/)).not.toBeInTheDocument();
    expect(consoleError).toHaveBeenCalledTimes(1);
    const logged = String(consoleError.mock.calls[0]?.[0]);
    expect(logged).toContain("error-boundary");
    expect(logged).not.toContain("hunter2");
  });

  it("aceita erro que não é Error (o tipo da prop é unknown)", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(<InterceptedRequestError error="texto solto" retry={vi.fn()} />);

    expect(screen.getByRole("dialog", { name: TITLE })).toBeInTheDocument();
  });

  it("um filho que lança dentro do RequestSheet cai neste erro, com o painel e o Fechar; o retry traz o conteúdo de volta", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <Boundary>
        <RequestSheet>
          <Content />
        </RequestSheet>
      </Boundary>,
    );

    const dialog = screen.getByRole("dialog", { name: TITLE });
    expect(screen.queryByText(/hunter2/)).not.toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "Fechar" }),
    ).toBeInTheDocument();

    mocks.shouldThrow = false;
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Tentar de novo" }),
    );

    expect(
      await screen.findByRole("dialog", { name: "Solicitação para Doca 3" }),
    ).toBeInTheDocument();
    expect(screen.queryByText(TITLE)).not.toBeInTheDocument();
  });
});
