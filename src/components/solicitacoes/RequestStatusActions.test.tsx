import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { fail, ok } from "@/features/admin/result";
import type { RequestStatus } from "@/features/requests/types";
import { stubReducedMotion } from "../../../test/motion";
import { RequestStatusActions } from "./RequestStatusActions";

const mocks = vi.hoisted(() => ({
  moveRequestAction: vi.fn(),
  cancelRequestAction: vi.fn(),
  refresh: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
  scrollTo: vi.fn(),
}));

vi.mock("@/app/(app)/solicitacoes/actions", () => ({
  moveRequestAction: mocks.moveRequestAction,
  cancelRequestAction: mocks.cancelRequestAction,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mocks.refresh }),
}));
vi.mock("sonner", () => ({
  toast: { success: mocks.toastSuccess, error: mocks.toastError },
}));

const ID = "11111111-1111-4111-8111-111111111111";
const INLINE_PLACEHOLDER = "Por que esta solicitação vai ser cancelada?";
const REASON_LABEL = "Motivo do cancelamento";

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

type Props = Parameters<typeof RequestStatusActions>[0];

function setup(
  status: RequestStatus = "requested",
  props: Partial<Props> = {},
  wrap: (node: ReactNode) => ReactNode = (node) => node,
) {
  return render(
    wrap(
      <RequestStatusActions
        requestId={ID}
        status={status}
        description="Rolos para a doca"
        canCancel
        layout="page"
        {...props}
      />,
    ),
  );
}

const names = () =>
  screen.getAllByRole("button").map((button) => button.textContent);
const cancelTrigger = () =>
  screen.getByRole("button", { name: "Cancelar solicitação" });
// O bloco inline fica montado e escondido (`hidden`) enquanto fechado: "fechado" é ausente ou invisível.
function expectInlineBlockClosed() {
  const field = screen.queryByPlaceholderText(INLINE_PLACEHOLDER);
  if (field) expect(field).not.toBeVisible();
}
const reasonField = () =>
  screen.getByLabelText(REASON_LABEL) as HTMLTextAreaElement;

let restoreMedia: (() => void) | null = null;

beforeEach(() => {
  vi.clearAllMocks();
  Object.defineProperty(window, "scrollTo", {
    configurable: true,
    writable: true,
    value: mocks.scrollTo,
  });
});

afterEach(() => {
  restoreMedia?.();
  restoreMedia = null;
});

describe("RequestStatusActions (página)", () => {
  it.each([
    [
      "requested",
      [
        "Mover para Em separação / Trânsito",
        "Mover para Entregue",
        "Cancelar solicitação",
      ],
    ],
    [
      "in_transit",
      ["Mover para Solicitada", "Mover para Entregue", "Cancelar solicitação"],
    ],
    [
      "delivered",
      [
        "Mover para Solicitada",
        "Mover para Em separação / Trânsito",
        "Cancelar solicitação",
      ],
    ],
  ] as const)("%s: um botão por status alvo e o cancelar", (status, expected) => {
    setup(status);

    expect(names()).toEqual(expected);
  });

  it("Cancelada reabre para qualquer status e não oferece cancelar", () => {
    setup("cancelled", { canCancel: false });

    expect(names()).toEqual([
      "Mover para Solicitada",
      "Mover para Em separação / Trânsito",
      "Mover para Entregue",
    ]);
  });

  it("cada botão tem a cor do status de destino", () => {
    setup("requested");

    expect(
      screen.getByRole("button", { name: "Mover para Em separação / Trânsito" })
        .className,
    ).toContain("bg-info");
    expect(
      screen.getByRole("button", { name: "Mover para Entregue" }).className,
    ).toContain("bg-success");
  });

  it("os botões empilham com gap de 8, os de mover têm 52 e o de cancelar vem no mesmo formato, 6 abaixo", () => {
    const { container } = setup("requested");

    expect(container.firstElementChild).toHaveClass(
      "flex",
      "flex-col",
      "gap-2",
    );
    for (const name of [
      "Mover para Em separação / Trânsito",
      "Mover para Entregue",
    ]) {
      expect(screen.getByRole("button", { name })).toHaveClass("min-h-[52px]");
    }
    const cancel = cancelTrigger();
    expect(cancel).toHaveClass("min-h-[52px]", "w-full", "mt-1.5", "bg-danger");
    expect(cancel).not.toHaveClass("h-[52px]");
    expect(cancel.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("sucesso: manda o status visto e o destino, avisa pelo nome e volta ao topo", async () => {
    mocks.moveRequestAction.mockResolvedValue(ok());
    setup("requested");

    await userEvent.click(
      screen.getByRole("button", {
        name: "Mover para Em separação / Trânsito",
      }),
    );

    expect(mocks.moveRequestAction).toHaveBeenCalledExactlyOnceWith({
      id: ID,
      from: "requested",
      to: "in_transit",
    });
    expect(mocks.toastSuccess).toHaveBeenCalledExactlyOnceWith(
      "“Rolos para a doca” movida para Em separação / Trânsito.",
    );
    expect(mocks.refresh).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(mocks.scrollTo).toHaveBeenCalledExactlyOnceWith({
        top: 0,
        behavior: "smooth",
      }),
    );
  });

  it("com movimento reduzido volta ao topo na hora, sem smooth", async () => {
    restoreMedia = stubReducedMotion(true);
    mocks.moveRequestAction.mockResolvedValue(ok());
    setup("requested");

    await userEvent.click(
      screen.getByRole("button", { name: "Mover para Entregue" }),
    );

    await waitFor(() =>
      expect(mocks.scrollTo).toHaveBeenCalledExactlyOnceWith({
        top: 0,
        behavior: "auto",
      }),
    );
  });

  it("falha comum: toast de erro nomeando a solicitação, sem refresh e sem rolar", async () => {
    mocks.moveRequestAction.mockResolvedValue(
      fail("SECTOR_INACTIVE", "Setor inativo."),
    );
    setup("requested");

    await userEvent.click(
      screen.getByRole("button", { name: "Mover para Entregue" }),
    );

    expect(mocks.toastError).toHaveBeenCalledExactlyOnceWith(
      "Não foi possível mover “Rolos para a doca”. Setor inativo.",
    );
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
    expect(mocks.refresh).not.toHaveBeenCalled();
    expect(mocks.scrollTo).not.toHaveBeenCalled();
  });

  it.each([
    "STATUS_CONFLICT",
    "NO_CHANGES",
    "NOT_FOUND",
  ] as const)("%s atualiza a tela depois do toast e não rola", async (code) => {
    mocks.moveRequestAction.mockResolvedValue(fail(code, "Mudou."));
    setup("requested");

    await userEvent.click(
      screen.getByRole("button", { name: "Mover para Entregue" }),
    );

    expect(mocks.toastError).toHaveBeenCalledTimes(1);
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
    expect(mocks.scrollTo).not.toHaveBeenCalled();
  });

  it("exceção vira o erro interno no toast", async () => {
    mocks.moveRequestAction.mockRejectedValue(new Error("rede"));
    setup("requested");

    await userEvent.click(
      screen.getByRole("button", { name: "Mover para Entregue" }),
    );

    expect(mocks.toastError).toHaveBeenCalledExactlyOnceWith(
      "Não foi possível mover “Rolos para a doca”. Não foi possível concluir. Tente de novo.",
    );
    expect(mocks.scrollTo).not.toHaveBeenCalled();
  });

  it("enquanto um movimento está em voo todos os botões ficam desativados", async () => {
    const pending = deferred<ReturnType<typeof ok>>();
    mocks.moveRequestAction.mockReturnValue(pending.promise);
    setup("requested");

    await userEvent.click(
      screen.getByRole("button", { name: "Mover para Entregue" }),
    );

    expect(
      screen.getByRole("button", { name: "Mover para Entregue" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", {
        name: "Mover para Em separação / Trânsito",
      }),
    ).toBeDisabled();
    expect(mocks.moveRequestAction).toHaveBeenCalledTimes(1);

    pending.resolve(ok());
  });

  it("o gatilho de cancelar também fica desativado durante um movimento e volta depois", async () => {
    const pending = deferred<ReturnType<typeof ok>>();
    mocks.moveRequestAction.mockReturnValue(pending.promise);
    setup("requested");
    expect(cancelTrigger()).toBeEnabled();

    await userEvent.click(
      screen.getByRole("button", { name: "Mover para Entregue" }),
    );
    expect(cancelTrigger()).toBeDisabled();

    pending.resolve(ok());
    await waitFor(() => expect(cancelTrigger()).toBeEnabled());
  });

  it("cancelar na página abre o diálogo com o formulário, nunca o bloco inline, e a action recebe o motivo", async () => {
    mocks.cancelRequestAction.mockResolvedValue(ok());
    setup("in_transit");

    await userEvent.click(cancelTrigger());

    const dialog = await screen.findByRole("dialog", {
      name: "Cancelar solicitação",
    });
    expect(dialog).toBeInTheDocument();
    expectInlineBlockClosed();

    await userEvent.type(reasonField(), "Pedido duplicado");
    await userEvent.click(
      screen
        .getAllByRole("button", { name: "Cancelar solicitação" })
        .at(-1) as HTMLElement,
    );

    await waitFor(() =>
      expect(mocks.cancelRequestAction).toHaveBeenCalledExactlyOnceWith({
        id: ID,
        from: "in_transit",
        reason: "Pedido duplicado",
      }),
    );
    expect(mocks.scrollTo).not.toHaveBeenCalled();
  });
});

describe("RequestStatusActions (preview)", () => {
  const sheet = { layout: "sheet" } as const;

  it("mostra os botões de mover e o de cancelar, e o formulário não aparece antes do clique", () => {
    setup("requested", sheet);

    expect(names()).toEqual([
      "Mover para Em separação / Trânsito",
      "Mover para Entregue",
      "Cancelar solicitação",
    ]);
    expectInlineBlockClosed();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("os botões do preview não têm os 52 da página e ocupam a largura toda no celular", () => {
    setup("requested", sheet);

    const move = screen.getByRole("button", { name: "Mover para Entregue" });
    expect(move).not.toHaveClass("min-h-[52px]");
    expect(move).toHaveClass("max-md:w-full");
    expect(cancelTrigger()).toHaveClass("max-md:w-full");
    expect(cancelTrigger().parentElement).toHaveClass(
      "flex",
      "flex-wrap",
      "gap-2",
      "max-md:flex-col",
    );
  });

  it("Cancelada no preview reabre para os três e não oferece cancelar nem monta o formulário", () => {
    const { container } = setup("cancelled", { ...sheet, canCancel: false });

    expect(names()).toEqual([
      "Mover para Solicitada",
      "Mover para Em separação / Trânsito",
      "Mover para Entregue",
    ]);
    expect(container.querySelector("textarea")).toBeNull();
  });

  it("sucesso ao mover no preview avisa e NÃO rola a página", async () => {
    mocks.moveRequestAction.mockResolvedValue(ok());
    setup("requested", sheet);

    await userEvent.click(
      screen.getByRole("button", { name: "Mover para Entregue" }),
    );

    await waitFor(() => expect(mocks.toastSuccess).toHaveBeenCalledTimes(1));
    expect(mocks.scrollTo).not.toHaveBeenCalled();
  });

  it("cancelar troca os botões pelo bloco inline, sem diálogo, e o foco vai para o motivo", async () => {
    setup("requested", sheet);

    await userEvent.click(cancelTrigger());

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByRole("button", { name: /^Mover para/ })).toBeNull();
    expect(screen.getByPlaceholderText(INLINE_PLACEHOLDER)).toBeVisible();
    expect(reasonField()).toHaveFocus();
  });

  it("sem texto o cancelar do bloco fica desativado e a action não roda", async () => {
    setup("requested", sheet);
    await userEvent.click(cancelTrigger());

    const confirm = screen.getByRole("button", {
      name: "Cancelar solicitação",
    });
    expect(confirm).toBeDisabled();
    await userEvent.click(confirm);

    expect(mocks.cancelRequestAction).not.toHaveBeenCalled();
  });

  it("Voltar fecha o bloco, devolve os botões e o foco ao 'Cancelar solicitação'", async () => {
    setup("requested", sheet);
    await userEvent.click(cancelTrigger());

    await userEvent.click(screen.getByRole("button", { name: "Voltar" }));

    expect(names()).toEqual([
      "Mover para Em separação / Trânsito",
      "Mover para Entregue",
      "Cancelar solicitação",
    ]);
    expect(cancelTrigger()).toHaveFocus();
    expect(mocks.cancelRequestAction).not.toHaveBeenCalled();
  });

  it("sucesso: manda id, status visto e motivo, avisa, fecha o bloco e o texto não volta", async () => {
    mocks.cancelRequestAction.mockResolvedValue(ok());
    setup("requested", sheet);
    await userEvent.click(cancelTrigger());

    await userEvent.type(reasonField(), "Pedido duplicado");
    await userEvent.click(
      screen.getByRole("button", { name: "Cancelar solicitação" }),
    );

    expect(mocks.cancelRequestAction).toHaveBeenCalledExactlyOnceWith({
      id: ID,
      from: "requested",
      reason: "Pedido duplicado",
    });
    expect(mocks.toastSuccess).toHaveBeenCalledExactlyOnceWith(
      "Solicitação cancelada.",
    );
    await waitFor(() => expectInlineBlockClosed());
    await userEvent.click(cancelTrigger());
    expect(reasonField()).toHaveValue("");
  });

  it("falha do servidor mantém o bloco aberto com o texto digitado", async () => {
    mocks.cancelRequestAction.mockResolvedValue(
      fail("INTERNAL", "Não foi possível concluir. Tente de novo."),
    );
    setup("requested", sheet);
    await userEvent.click(cancelTrigger());

    await userEvent.type(reasonField(), "texto");
    await userEvent.click(
      screen.getByRole("button", { name: "Cancelar solicitação" }),
    );

    await waitFor(() => expect(mocks.cancelRequestAction).toHaveBeenCalled());
    expect(screen.getByPlaceholderText(INLINE_PLACEHOLDER)).toBeVisible();
    expect(reasonField()).toHaveValue("texto");
    expect(screen.queryByRole("button", { name: /^Mover para/ })).toBeNull();
  });

  it("limite: 500 pontos de código passam inteiros para a action; 501 não chegam a ela", async () => {
    mocks.cancelRequestAction.mockResolvedValue(ok());
    setup("requested", sheet);
    await userEvent.click(cancelTrigger());

    fireEvent.change(reasonField(), { target: { value: "😀".repeat(501) } });
    await userEvent.click(
      screen.getByRole("button", { name: "Cancelar solicitação" }),
    );
    expect(
      screen.getByText("O motivo pode ter no máximo 500 caracteres."),
    ).toBeInTheDocument();
    expect(mocks.cancelRequestAction).not.toHaveBeenCalled();

    fireEvent.change(reasonField(), { target: { value: "😀".repeat(500) } });
    await userEvent.click(
      screen.getByRole("button", { name: "Cancelar solicitação" }),
    );
    await waitFor(() =>
      expect(mocks.cancelRequestAction).toHaveBeenCalledExactlyOnceWith({
        id: ID,
        from: "requested",
        reason: "😀".repeat(500),
      }),
    );
  });

  it("enquanto um movimento está em voo o cancelar também fica desativado", async () => {
    const pending = deferred<ReturnType<typeof ok>>();
    mocks.moveRequestAction.mockReturnValue(pending.promise);
    setup("requested", sheet);

    await userEvent.click(
      screen.getByRole("button", { name: "Mover para Entregue" }),
    );

    expect(cancelTrigger()).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Mover para Entregue" }),
    ).toBeDisabled();

    pending.resolve(ok());
    await waitFor(() => expect(cancelTrigger()).toBeEnabled());
  });
});

describe("RequestStatusActions (preview): o primeiro Esc fecha só o bloco (SF-E24)", () => {
  const sheet = { layout: "sheet" } as const;
  const reachedDocument = vi.fn();

  beforeEach(() => {
    reachedDocument.mockClear();
    document.addEventListener("keydown", reachedDocument);
  });

  afterEach(() => {
    document.removeEventListener("keydown", reachedDocument);
  });

  it("o primeiro Esc fecha o bloco, guarda o texto e não chega ao painel; o segundo chega", async () => {
    setup("requested", sheet);
    await userEvent.click(cancelTrigger());
    await userEvent.type(reasonField(), "Pedido duplicado");
    reachedDocument.mockClear();

    await userEvent.keyboard("{Escape}");

    await waitFor(() => expectInlineBlockClosed());
    expect(names()).toContain("Mover para Entregue");
    expect(cancelTrigger()).toHaveFocus();
    expect(reachedDocument).not.toHaveBeenCalled();

    await userEvent.click(cancelTrigger());
    expect(reasonField()).toHaveValue("Pedido duplicado");
    reachedDocument.mockClear();

    await userEvent.keyboard("{Escape}");
    await waitFor(() => expectInlineBlockClosed());
    reachedDocument.mockClear();

    await userEvent.keyboard("{Escape}");

    expect(reachedDocument).toHaveBeenCalledTimes(1);
    expect(names()).toContain("Cancelar solicitação");
  });

  it("com o envio em voo o Esc não fecha o bloco nem sobe, o Voltar fica desativado e a falha aparece no bloco visível", async () => {
    const pendingCancel = deferred<ReturnType<typeof fail>>();
    mocks.cancelRequestAction.mockReturnValue(pendingCancel.promise);
    setup("requested", sheet);
    await userEvent.click(cancelTrigger());
    await userEvent.type(reasonField(), "Pedido duplicado");
    await userEvent.click(
      screen.getByRole("button", { name: "Cancelar solicitação" }),
    );
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Voltar" })).toBeDisabled(),
    );
    reachedDocument.mockClear();

    await userEvent.keyboard("{Escape}");

    expect(screen.getByPlaceholderText(INLINE_PLACEHOLDER)).toBeVisible();
    expect(reasonField()).toHaveValue("Pedido duplicado");
    expect(reachedDocument).not.toHaveBeenCalled();

    pendingCancel.resolve(
      fail("INTERNAL", "Não foi possível concluir. Tente de novo."),
    );
    expect(
      await screen.findByText("Não foi possível concluir. Tente de novo."),
    ).toBeVisible();
    expect(screen.getByPlaceholderText(INLINE_PLACEHOLDER)).toBeVisible();
    expect(screen.getByRole("button", { name: "Voltar" })).toBeEnabled();
  });

  it("com o bloco fechado o Esc passa direto (nada é engolido)", async () => {
    setup("requested", sheet);
    cancelTrigger().focus();

    await userEvent.keyboard("{Escape}");

    expect(reachedDocument).toHaveBeenCalledTimes(1);
  });

  it("o Esc que vem de OUTRO diálogo (o 'Apagar comentário?' aninhado) não fecha o bloco", async () => {
    setup("requested", sheet, (node) => (
      <>
        <div role="dialog" aria-label="Painel">
          {node}
        </div>
        <div role="dialog" aria-label="Apagar comentário?">
          <button type="button">Voltar do apagar</button>
        </div>
      </>
    ));
    await userEvent.click(cancelTrigger());
    await userEvent.type(reasonField(), "texto");
    await userEvent.click(
      screen.getByRole("button", { name: "Voltar do apagar" }),
    );
    reachedDocument.mockClear();

    await userEvent.keyboard("{Escape}");

    expect(screen.getByPlaceholderText(INLINE_PLACEHOLDER)).toBeVisible();
    expect(reasonField()).toHaveValue("texto");
    expect(reachedDocument).toHaveBeenCalledTimes(1);
  });

  it("o Esc com o foco fora do bloco mas dentro do mesmo painel também fecha só o bloco", async () => {
    setup("requested", sheet, (node) => (
      <div role="dialog" aria-label="Painel">
        <button type="button">Fechar o painel</button>
        {node}
      </div>
    ));
    await userEvent.click(cancelTrigger());
    await userEvent.click(
      screen.getByRole("button", { name: "Fechar o painel" }),
    );
    reachedDocument.mockClear();

    await userEvent.keyboard("{Escape}");

    await waitFor(() => expectInlineBlockClosed());
    expect(reachedDocument).not.toHaveBeenCalled();
  });
});
