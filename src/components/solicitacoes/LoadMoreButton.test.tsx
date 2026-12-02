import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { parseRequestFilters } from "@/features/requests/requestFilters";
import {
  createNavigationHold,
  NavigationHolder,
  RequestsScopeFor,
} from "../../../test/requestsScope";
import { LoadMoreButton } from "./LoadMoreButton";
import { useRequestsScope } from "./RequestsScope";

const mocks = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace }),
}));

describe("LoadMoreButton", () => {
  beforeEach(() => {
    mocks.replace.mockReset();
  });

  it("mostra o botão e quantas linhas já aparecem", () => {
    render(
      <LoadMoreButton
        href="/solicitacoes?mais_solicitada=40"
        shown={20}
        total={45}
      />,
    );

    expect(screen.getByRole("button", { name: "Carregar mais" })).toBeEnabled();
    expect(screen.getByText("20 de 45")).toBeInTheDocument();
  });

  it("clicar troca a URL sem rolar a página", async () => {
    render(
      <LoadMoreButton
        href="/solicitacoes?mais_solicitada=40"
        shown={20}
        total={45}
      />,
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Carregar mais" }),
    );

    expect(mocks.replace).toHaveBeenCalledExactlyOnceWith(
      "/solicitacoes?mais_solicitada=40",
      { scroll: false },
    );
  });

  it("o contador fica numa região aria-live", () => {
    render(
      <LoadMoreButton
        href="/solicitacoes?mais_entregue=40"
        shown={1}
        total={1}
      />,
    );

    const counter = screen.getByText("1 de 1");
    expect(counter).toHaveAttribute("aria-live", "polite");
    expect(counter.className).toContain("tabular-nums");
  });
});

describe("LoadMoreButton dentro do RequestsScope", () => {
  beforeEach(() => {
    mocks.replace.mockReset();
  });

  function Probe() {
    const { isPending, apply } = useRequestsScope();
    return (
      <div>
        <span data-testid="pendente">{String(isPending)}</span>
        <button type="button" onClick={() => apply({ status: "open" })}>
          só abertas
        </button>
      </div>
    );
  }

  function renderInScope() {
    const hold = createNavigationHold();
    mocks.replace.mockImplementation(() => hold.arm());
    render(
      <>
        <NavigationHolder hold={hold} />
        <RequestsScopeFor filters={parseRequestFilters({}, "2026-11-23")}>
          <Probe />
          <LoadMoreButton
            href="/solicitacoes?mais_solicitada=40"
            shown={20}
            total={45}
          />
          <LoadMoreButton
            href="/solicitacoes?mais_entregue=40"
            shown={20}
            total={30}
          />
        </RequestsScopeFor>
      </>,
    );
    return hold;
  }

  it("o clique usa a transição do escopo: a tela fica pendente, só o botão clicado diz Carregando… e o outro fica desabilitado", async () => {
    const user = userEvent.setup();
    const hold = renderInScope();

    await user.click(
      screen.getAllByRole("button", { name: "Carregar mais" })[0],
    );

    expect(screen.getByTestId("pendente")).toHaveTextContent("true");
    expect(mocks.replace).toHaveBeenCalledExactlyOnceWith(
      "/solicitacoes?mais_solicitada=40",
      { scroll: false },
    );
    const clicked = screen.getByRole("button", { name: "Carregando…" });
    expect(clicked).toBeDisabled();
    const other = screen.getByRole("button", { name: "Carregar mais" });
    expect(other).toBeDisabled();

    await act(async () => hold.release());
    await waitFor(() =>
      expect(screen.getByTestId("pendente")).toHaveTextContent("false"),
    );
    expect(screen.queryByRole("button", { name: "Carregando…" })).toBeNull();
    for (const button of screen.getAllByRole("button", {
      name: "Carregar mais",
    })) {
      expect(button).toBeEnabled();
    }
  });

  it("um filtro pendente no escopo desabilita os dois botões sem trocar o rótulo de nenhum", async () => {
    const user = userEvent.setup();
    const hold = renderInScope();

    await user.click(screen.getByRole("button", { name: "só abertas" }));

    expect(screen.getByTestId("pendente")).toHaveTextContent("true");
    const buttons = screen.getAllByRole("button", { name: "Carregar mais" });
    expect(buttons).toHaveLength(2);
    for (const button of buttons) expect(button).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Carregando…" })).toBeNull();

    await act(async () => hold.release());
  });
});

describe("LoadMoreButton: variantes", () => {
  beforeEach(() => {
    mocks.replace.mockReset();
  });

  it("na coluna do Quadro: botão de 44 no fundo do cartão, sem borda, e contador mono", () => {
    render(
      <LoadMoreButton
        href="/solicitacoes?mais_solicitada=40"
        shown={20}
        total={45}
        variant="column"
      />,
    );

    const button = screen.getByRole("button", { name: "Carregar mais" });
    expect(button).toHaveClass("h-11", "bg-card", "border-0", "font-bold");
    expect(button.className).not.toContain("border-input");
    const counter = screen.getByText("20 de 45");
    expect(counter).toHaveClass("font-mono", "tabular-nums");
    expect(counter).toHaveAttribute("aria-live", "polite");
  });

  it("na lista (o padrão) continua o botão de contorno de hoje", () => {
    render(
      <LoadMoreButton
        href="/solicitacoes?mais_solicitada=40"
        shown={20}
        total={45}
      />,
    );

    const button = screen.getByRole("button", { name: "Carregar mais" });
    expect(button).toHaveClass("border-input");
    expect(button.className).not.toContain("bg-card");
    expect(screen.getByText("20 de 45")).toHaveClass("text-xs");
  });

  it("na coluna clicar também troca a URL sem rolar a página", async () => {
    render(
      <LoadMoreButton
        href="/solicitacoes?mais_entregue=40"
        shown={20}
        total={45}
        variant="column"
      />,
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Carregar mais" }),
    );

    expect(mocks.replace).toHaveBeenCalledExactlyOnceWith(
      "/solicitacoes?mais_entregue=40",
      { scroll: false },
    );
  });
});
