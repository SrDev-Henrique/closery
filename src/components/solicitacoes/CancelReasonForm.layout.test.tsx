import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { fail, ok } from "@/features/admin/result";
import { CancelReasonForm } from "./CancelReasonForm";

const mocks = vi.hoisted(() => ({
  cancelRequestAction: vi.fn(),
  refresh: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("@/app/(app)/solicitacoes/actions", () => ({
  cancelRequestAction: mocks.cancelRequestAction,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mocks.refresh }),
}));
vi.mock("sonner", () => ({
  toast: { success: mocks.toastSuccess, error: mocks.toastError },
}));

const ID = "11111111-1111-4111-8111-111111111111";

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

function setup(layout?: "dialog" | "inline") {
  const onDone = vi.fn();
  const onCancel = vi.fn();
  const onPendingChange = vi.fn();
  const view = render(
    <CancelReasonForm
      requestId={ID}
      from="in_transit"
      layout={layout}
      onDone={onDone}
      onCancel={onCancel}
      onPendingChange={onPendingChange}
    />,
  );
  return { ...view, onDone, onCancel, onPendingChange };
}

const field = () => screen.getByLabelText("Motivo do cancelamento");
const confirm = () =>
  screen.getByRole("button", { name: /Cancelar solicitação|Cancelando/ });
const back = () => screen.getByRole("button", { name: "Voltar" });

describe("CancelReasonForm — pele dialog (a página)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("é a pele padrão: rótulo mono, textarea surface accent de 96, Obrigatório. e 0/500", () => {
    setup();

    const label = screen.getByText("Motivo do cancelamento");
    expect(label.tagName).toBe("LABEL");
    expect(label).toHaveClass(
      "font-mono",
      "text-[11px]",
      "font-medium",
      "tracking-[0.06em]",
      "uppercase",
      "text-muted-foreground",
    );
    expect(field()).toHaveAttribute("data-variant", "surface");
    expect(field()).toHaveAttribute("data-tone", "accent");
    expect(field()).toHaveClass("min-h-24", "rounded-[16px]", "text-base");
    expect(field()).toHaveAttribute("maxlength", "500");
    expect(screen.getByText("Obrigatório.")).toHaveClass(
      "text-[13px]",
      "text-muted-foreground",
    );
    expect(screen.getByText("0/500")).toHaveClass(
      "font-mono",
      "text-[12px]",
      "tabular-nums",
    );
    expect(field()).toHaveAttribute(
      "aria-describedby",
      expect.stringContaining(screen.getByText("0/500").id),
    );
  });

  it("os botões: Voltar (accent) e Cancelar solicitação (danger-solid), os dois pill-dialog", () => {
    setup("dialog");

    expect(back()).toHaveClass("bg-accent", "h-12", "px-5");
    expect(confirm()).toHaveClass("bg-danger-foreground", "h-12", "px-5");
    expect(confirm()).toBeEnabled();
  });

  it("o contador acompanha o que se digita e conta pontos de código (3 emoji contam 3)", async () => {
    setup("dialog");

    await userEvent.type(field(), "Pedido");
    expect(screen.getByText("6/500")).toBeInTheDocument();

    fireEvent.change(field(), { target: { value: "😀😀😀" } });
    expect(screen.getByText("3/500")).toBeInTheDocument();
  });

  it("sem motivo: a mensagem do schema ocupa o lugar do Obrigatório., o contador fica e o campo ganha o contorno de erro", async () => {
    setup("dialog");

    await userEvent.click(confirm());

    expect(screen.queryByText("Obrigatório.")).toBeNull();
    const message = screen.getByText("Informe o motivo do cancelamento.");
    expect(message).toHaveAttribute("role", "alert");
    expect(message).toHaveClass("text-[13px]", "text-danger-foreground");
    expect(screen.getByText("0/500")).toBeInTheDocument();
    expect(message.parentElement).toContainElement(screen.getByText("0/500"));
    expect(field()).toHaveAttribute("aria-invalid", "true");
    expect(field()).toHaveClass(
      "aria-invalid:inset-ring-2",
      "aria-invalid:inset-ring-danger-foreground",
    );
    expect(mocks.cancelRequestAction).not.toHaveBeenCalled();
  });

  it("só espaços é vazio; 501 pontos de código dá o erro de tamanho e mostra 501/500", async () => {
    setup("dialog");

    await userEvent.type(field(), "   ");
    await userEvent.click(confirm());
    expect(
      screen.getByText("Informe o motivo do cancelamento."),
    ).toBeInTheDocument();

    fireEvent.change(field(), { target: { value: "😀".repeat(501) } });
    expect(screen.getByText("501/500")).toBeInTheDocument();
    await userEvent.click(confirm());
    expect(
      screen.getByText("O motivo pode ter no máximo 500 caracteres."),
    ).toBeInTheDocument();
    expect(screen.queryByText("Obrigatório.")).toBeNull();
    expect(mocks.cancelRequestAction).not.toHaveBeenCalled();
  });

  it("500 pontos de código exatos passam e vão para a action", async () => {
    mocks.cancelRequestAction.mockResolvedValue(
      ok({ id: ID, status: "cancelled", statusChangedAt: new Date() }),
    );
    const { onDone } = setup("dialog");

    fireEvent.change(field(), { target: { value: "x".repeat(500) } });
    await userEvent.click(confirm());

    expect(mocks.cancelRequestAction).toHaveBeenCalledExactlyOnceWith({
      id: ID,
      from: "in_transit",
      reason: "x".repeat(500),
    });
    expect(mocks.toastSuccess).toHaveBeenCalledExactlyOnceWith(
      "Solicitação cancelada.",
    );
    await vi.waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
  });

  it("erro do campo vindo do servidor também substitui o Obrigatório. e mantém o texto", async () => {
    mocks.cancelRequestAction.mockResolvedValue(
      fail("INVALID_INPUT", "Motivo recusado pelo servidor.", {
        reason: "Motivo recusado pelo servidor.",
      }),
    );
    const { onDone } = setup("dialog");

    await userEvent.type(field(), "texto");
    await userEvent.click(confirm());

    expect(
      await screen.findByText("Motivo recusado pelo servidor."),
    ).toBeInTheDocument();
    expect(screen.queryByText("Obrigatório.")).toBeNull();
    expect(field()).toHaveValue("texto");
    expect(onDone).not.toHaveBeenCalled();
  });

  it("falha geral fica no pé do formulário, com o texto, e não fecha", async () => {
    mocks.cancelRequestAction.mockResolvedValue(
      fail("INTERNAL", "Não foi possível concluir. Tente de novo."),
    );
    const { onDone } = setup("dialog");

    await userEvent.type(field(), "texto");
    await userEvent.click(confirm());

    expect(
      await screen.findByText("Não foi possível concluir. Tente de novo."),
    ).toBeInTheDocument();
    expect(field()).toHaveValue("texto");
    expect(screen.getByText("Obrigatório.")).toBeInTheDocument();
    expect(onDone).not.toHaveBeenCalled();
    expect(mocks.toastError).not.toHaveBeenCalled();
  });

  it("pendente: Cancelando…, os dois botões e o campo desativados, e o aviso de pendente sobe", async () => {
    const pending = deferred<ReturnType<typeof ok>>();
    mocks.cancelRequestAction.mockReturnValue(pending.promise);
    const { onPendingChange } = setup("dialog");

    await userEvent.type(field(), "texto");
    await userEvent.click(confirm());

    expect(confirm()).toHaveTextContent("Cancelando…");
    expect(confirm()).toBeDisabled();
    expect(back()).toBeDisabled();
    expect(field()).toBeDisabled();
    expect(onPendingChange).toHaveBeenLastCalledWith(true);

    pending.resolve(ok());
    await vi.waitFor(() =>
      expect(onPendingChange).toHaveBeenLastCalledWith(false),
    );
  });

  it("Voltar chama onCancel e não chama a action", async () => {
    const { onCancel } = setup("dialog");

    await userEvent.type(field(), "texto");
    await userEvent.click(back());

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(mocks.cancelRequestAction).not.toHaveBeenCalled();
  });
});

describe("CancelReasonForm — pele inline (o preview)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("é um bloco danger de raio 24 com o rótulo em Satoshi 700 15, o textarea on-danger de 84 e o placeholder", () => {
    const { container } = setup("inline");

    const block = container.querySelector("form");
    expect(block).toHaveClass(
      "bg-danger",
      "rounded-[24px]",
      "p-[18px]",
      "gap-3",
    );
    const label = screen.getByText("Motivo do cancelamento");
    expect(label).toHaveClass("font-heading", "text-[15px]", "font-bold");
    expect(label).not.toHaveClass("uppercase");
    // O campo sobre o bloco danger (C5 da F): no escuro `--card` e `--danger` têm a mesma luminância
    // (1,01:1), então o tom on-danger desenha a fronteira com uma borda no escuro.
    expect(field()).toHaveAttribute("data-tone", "on-danger");
    expect(field()).toHaveClass("min-h-[84px]", "rounded-[16px]");
    expect(field()).toHaveAttribute(
      "placeholder",
      "Por que esta solicitação vai ser cancelada?",
    );
    expect(field()).toHaveAttribute("maxlength", "500");
  });

  it("não tem Obrigatório. nem contador", () => {
    setup("inline");

    expect(screen.queryByText("Obrigatório.")).toBeNull();
    expect(screen.queryByText(/\/500$/)).toBeNull();
  });

  it("nenhuma das duas peles rouba o foco ao montar (quem abre o bloco inline leva o foco ao campo: a Task 13, que o mantém montado e escondido)", () => {
    setup("inline");

    expect(field()).not.toHaveFocus();
  });

  it("a pele dialog também não rouba o foco", () => {
    setup("dialog");

    expect(field()).not.toHaveFocus();
  });

  it("os botões: Cancelar solicitação (danger-solid) vem antes de Voltar (surface), os dois pill-sm", () => {
    setup("inline");

    const buttons = screen.getAllByRole("button");
    expect(buttons.map((button) => button.textContent)).toEqual([
      "Cancelar solicitação",
      "Voltar",
    ]);
    expect(confirm()).toHaveClass("bg-danger-foreground", "h-11");
    expect(back()).toHaveClass("bg-card", "h-11");
    expect(confirm().parentElement).toHaveClass("flex-wrap", "gap-2");
  });

  it("sem texto, ou só com espaços, o confirmar fica desativado; com texto, ativo", async () => {
    setup("inline");
    expect(confirm()).toBeDisabled();

    await userEvent.type(field(), "   ");
    expect(confirm()).toBeDisabled();

    await userEvent.type(field(), "Pedido duplicado");
    expect(confirm()).toBeEnabled();

    await userEvent.clear(field());
    expect(confirm()).toBeDisabled();
  });

  it("enviar o formulário vazio (Enter, sem passar pelo botão) mostra o erro do schema abaixo do campo e não chama a action", () => {
    const { container } = setup("inline");

    fireEvent.submit(container.querySelector("form") as HTMLFormElement);

    const message = screen.getByText("Informe o motivo do cancelamento.");
    expect(message).toHaveAttribute("role", "alert");
    expect(message).toHaveClass("text-danger-foreground");
    expect(
      field().compareDocumentPosition(message) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(mocks.cancelRequestAction).not.toHaveBeenCalled();
  });

  it("501 pontos de código: erro de tamanho, sem contador", async () => {
    setup("inline");

    fireEvent.change(field(), { target: { value: "😀".repeat(501) } });
    await userEvent.click(confirm());

    expect(
      screen.getByText("O motivo pode ter no máximo 500 caracteres."),
    ).toBeInTheDocument();
    expect(screen.queryByText("501/500")).toBeNull();
    expect(mocks.cancelRequestAction).not.toHaveBeenCalled();
  });

  it("sucesso: manda id, status visto e motivo, avisa e chama onDone", async () => {
    mocks.cancelRequestAction.mockResolvedValue(
      ok({ id: ID, status: "cancelled", statusChangedAt: new Date() }),
    );
    const { onDone } = setup("inline");

    await userEvent.type(field(), "Pedido duplicado");
    await userEvent.click(confirm());

    expect(mocks.cancelRequestAction).toHaveBeenCalledExactlyOnceWith({
      id: ID,
      from: "in_transit",
      reason: "Pedido duplicado",
    });
    expect(mocks.toastSuccess).toHaveBeenCalledExactlyOnceWith(
      "Solicitação cancelada.",
    );
    await vi.waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
  });

  it("erro do servidor no campo fica embaixo do textarea, com o texto digitado mantido", async () => {
    mocks.cancelRequestAction.mockResolvedValue(
      fail("INVALID_INPUT", "Motivo recusado pelo servidor.", {
        reason: "Motivo recusado pelo servidor.",
      }),
    );
    const { onDone } = setup("inline");

    await userEvent.type(field(), "texto");
    await userEvent.click(confirm());

    expect(
      await screen.findByText("Motivo recusado pelo servidor."),
    ).toBeInTheDocument();
    expect(field()).toHaveValue("texto");
    expect(onDone).not.toHaveBeenCalled();
  });

  it("falha geral fica no bloco, aberto, com o texto", async () => {
    mocks.cancelRequestAction.mockResolvedValue(
      fail(
        "SECTOR_INACTIVE",
        "Este setor está inativo. Peça a um administrador para reativá-lo.",
      ),
    );
    const { onDone } = setup("inline");

    await userEvent.type(field(), "texto");
    await userEvent.click(confirm());

    expect(
      await screen.findByText(
        "Este setor está inativo. Peça a um administrador para reativá-lo.",
      ),
    ).toBeInTheDocument();
    expect(field()).toHaveValue("texto");
    expect(onDone).not.toHaveBeenCalled();
    expect(mocks.refresh).not.toHaveBeenCalled();
  });

  it.each([
    "STATUS_CONFLICT",
    "NO_CHANGES",
    "NOT_FOUND",
  ] as const)("%s: toast com a mensagem, onDone e a tela é atualizada", async (code) => {
    mocks.cancelRequestAction.mockResolvedValue(
      fail(code, "Esta solicitação mudou para Entregue por Bruno Teste."),
    );
    const { onDone } = setup("inline");

    await userEvent.type(field(), "texto");
    await userEvent.click(confirm());

    expect(mocks.toastError).toHaveBeenCalledExactlyOnceWith(
      "Esta solicitação mudou para Entregue por Bruno Teste.",
    );
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
  });

  it("pendente: Cancelando…, campo e os dois botões desativados", async () => {
    const pending = deferred<ReturnType<typeof ok>>();
    mocks.cancelRequestAction.mockReturnValue(pending.promise);
    setup("inline");

    await userEvent.type(field(), "texto");
    await userEvent.click(confirm());

    expect(confirm()).toHaveTextContent("Cancelando…");
    expect(confirm()).toBeDisabled();
    expect(back()).toBeDisabled();
    expect(field()).toBeDisabled();
    expect(mocks.cancelRequestAction).toHaveBeenCalledTimes(1);

    pending.resolve(ok());
  });

  it("Voltar chama onCancel sem chamar a action", async () => {
    const { onCancel } = setup("inline");

    await userEvent.type(field(), "texto");
    await userEvent.click(back());

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(mocks.cancelRequestAction).not.toHaveBeenCalled();
  });

  it("o bloco não declara cor crua nem hex", () => {
    const { container } = setup("inline");

    expect(container.innerHTML).not.toMatch(
      /#[0-9a-f]{3,8}\b|\b(?:bg|text|border|ring)-(?:red|blue|green|yellow|pink|purple|gray|slate|zinc|neutral|stone|amber|orange|white|black)\b/i,
    );
    expect(within(container).getAllByRole("button")).toHaveLength(2);
  });
});
