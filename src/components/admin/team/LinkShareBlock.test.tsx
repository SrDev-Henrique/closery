import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LinkShareBlock } from "./LinkShareBlock";

const mocks = vi.hoisted(() => ({
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
  writeText: vi.fn(),
  share: vi.fn(),
}));

vi.mock("sonner", () => ({
  toast: { success: mocks.toastSuccess, error: mocks.toastError },
}));

const LINK = "https://closery.example.test/convite/token-de-teste";

function defineNavigator(name: "clipboard" | "share", value: unknown) {
  Object.defineProperty(navigator, name, { configurable: true, value });
}

function setup(
  props: Partial<Parameters<typeof LinkShareBlock>[0]> = {},
  children?: ReactNode,
) {
  render(
    <LinkShareBlock
      url={LINK}
      fieldLabel="Link do convite"
      note="Válido até o fim do mundo."
      shareTitle="Convite para o Closery"
      shareText="Você foi convidado para o Closery."
      {...props}
    >
      {children}
    </LinkShareBlock>,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.writeText.mockResolvedValue(undefined);
  mocks.share.mockResolvedValue(undefined);
  defineNavigator("clipboard", { writeText: mocks.writeText });
});

afterEach(() => {
  Reflect.deleteProperty(navigator, "clipboard");
  Reflect.deleteProperty(navigator, "share");
});

describe("LinkShareBlock", () => {
  it("mostra o link somente leitura com o nome dado e a nota", () => {
    setup();

    const field = screen.getByLabelText("Link do convite");
    expect(field).toHaveValue(LINK);
    expect(field).toHaveAttribute("readonly");
    expect(screen.getByText("Válido até o fim do mundo.")).toBeInTheDocument();
  });

  it("o nome acessível do campo é o que a tela pede", () => {
    setup({ fieldLabel: "Link para copiar" });

    expect(screen.getByLabelText("Link para copiar")).toHaveValue(LINK);
  });

  it("o campo seleciona o link inteiro ao receber o foco", () => {
    setup();
    const field = screen.getByLabelText<HTMLInputElement>("Link do convite");

    field.focus();

    expect(field.selectionStart).toBe(0);
    expect(field.selectionEnd).toBe(LINK.length);
  });

  it("o botão de ícone do campo copia o link e tem nome próprio, sem repetir o 'Copiar link'", async () => {
    setup();

    fireEvent.click(screen.getByRole("button", { name: "Copiar o link" }));

    await waitFor(() => expect(mocks.writeText).toHaveBeenCalledWith(LINK));
    expect(mocks.toastSuccess).toHaveBeenCalledWith("Link copiado.");
    expect(screen.getAllByRole("button", { name: "Copiar link" })).toHaveLength(
      1,
    );
  });

  it("'Copiar link' copia o link e avisa", async () => {
    setup();

    fireEvent.click(screen.getByRole("button", { name: "Copiar link" }));

    await waitFor(() =>
      expect(mocks.toastSuccess).toHaveBeenCalledWith("Link copiado."),
    );
    expect(mocks.writeText).toHaveBeenCalledWith(LINK);
    expect(mocks.toastError).not.toHaveBeenCalled();
  });

  it("copiar recusado pelo navegador avisa como copiar à mão", async () => {
    mocks.writeText.mockRejectedValue(
      new DOMException("negado", "NotAllowedError"),
    );
    setup();

    fireEvent.click(screen.getByRole("button", { name: "Copiar link" }));

    await waitFor(() =>
      expect(mocks.toastError).toHaveBeenCalledWith(
        "Não foi possível copiar. Selecione o link e copie.",
      ),
    );
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
  });

  it("sem navigator.clipboard (contexto inseguro) também avisa, sem quebrar", async () => {
    Reflect.deleteProperty(navigator, "clipboard");
    setup();

    fireEvent.click(screen.getByRole("button", { name: "Copiar link" }));

    await waitFor(() =>
      expect(mocks.toastError).toHaveBeenCalledWith(
        "Não foi possível copiar. Selecione o link e copie.",
      ),
    );
  });

  it("sem navigator.share não mostra Compartilhar", () => {
    setup();

    expect(
      screen.queryByRole("button", { name: "Compartilhar" }),
    ).not.toBeInTheDocument();
  });

  it("com navigator.share mostra Compartilhar e envia título, texto e link", async () => {
    defineNavigator("share", mocks.share);
    setup();

    fireEvent.click(
      await screen.findByRole("button", { name: "Compartilhar" }),
    );

    await waitFor(() =>
      expect(mocks.share).toHaveBeenCalledWith({
        title: "Convite para o Closery",
        text: "Você foi convidado para o Closery.",
        url: LINK,
      }),
    );
    expect(mocks.toastError).not.toHaveBeenCalled();
    expect(mocks.writeText).not.toHaveBeenCalled();
  });

  it("fechar a folha de compartilhamento (AbortError) é silencioso", async () => {
    mocks.share.mockRejectedValue(new DOMException("fechou", "AbortError"));
    defineNavigator("share", mocks.share);
    setup();

    fireEvent.click(
      await screen.findByRole("button", { name: "Compartilhar" }),
    );

    await waitFor(() => expect(mocks.share).toHaveBeenCalledTimes(1));
    await Promise.resolve();
    expect(mocks.toastError).not.toHaveBeenCalled();
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
    expect(mocks.writeText).not.toHaveBeenCalled();
  });

  it("falha real ao compartilhar cai para copiar o link", async () => {
    mocks.share.mockRejectedValue(
      new DOMException("sem app", "NotAllowedError"),
    );
    defineNavigator("share", mocks.share);
    setup();

    fireEvent.click(
      await screen.findByRole("button", { name: "Compartilhar" }),
    );

    await waitFor(() => expect(mocks.writeText).toHaveBeenCalledWith(LINK));
    expect(mocks.toastSuccess).toHaveBeenCalledWith("Link copiado.");
  });

  it("o foco vai ao 'Copiar link' só quando pedido", () => {
    const { unmount } = render(
      <LinkShareBlock
        url={LINK}
        fieldLabel="Link do convite"
        note="Nota."
        shareTitle="t"
        shareText="x"
      />,
    );
    expect(
      screen.getByRole("button", { name: "Copiar link" }),
    ).not.toHaveFocus();
    unmount();

    setup({ autoFocusCopy: true });
    expect(screen.getByRole("button", { name: "Copiar link" })).toHaveFocus();
  });

  it("mostra o que vier em children depois dos botões", () => {
    setup({}, <button type="button">Gerar outro convite</button>);

    expect(
      screen.getByRole("button", { name: "Gerar outro convite" }),
    ).toBeInTheDocument();
  });
});
