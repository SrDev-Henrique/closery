import { fireEvent, render, screen } from "@testing-library/react";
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

function setup() {
  const onDone = vi.fn();
  const onCancel = vi.fn();
  const onPendingChange = vi.fn();
  render(
    <CancelReasonForm
      requestId={ID}
      from="in_transit"
      onDone={onDone}
      onCancel={onCancel}
      onPendingChange={onPendingChange}
    />,
  );
  return { onDone, onCancel, onPendingChange };
}

const reasonField = () => screen.getByLabelText("Motivo do cancelamento");
const confirm = () =>
  screen.getByRole("button", { name: /Cancelar solicitação|Cancelando/ });
const back = () => screen.getByRole("button", { name: "Voltar" });

describe("CancelReasonForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("nasce com o campo vazio, limitado a 500, e a dica 'Obrigatório.'", () => {
    setup();

    expect(reasonField()).toHaveValue("");
    expect(reasonField()).toHaveAttribute("maxlength", "500");
    expect(reasonField().className).toContain("text-base");
    expect(screen.getByText("Obrigatório.")).toBeInTheDocument();
    expect(back()).toBeEnabled();
    expect(confirm()).toBeEnabled();
  });

  it("sem motivo: erro no campo, a action e o onDone não são chamados", async () => {
    const { onDone } = setup();

    await userEvent.click(confirm());

    expect(
      screen.getByText("Informe o motivo do cancelamento."),
    ).toBeInTheDocument();
    expect(reasonField()).toHaveAttribute("aria-invalid", "true");
    expect(mocks.cancelRequestAction).not.toHaveBeenCalled();
    expect(onDone).not.toHaveBeenCalled();
  });

  it("só espaços também é motivo vazio", async () => {
    setup();

    await userEvent.type(reasonField(), "   ");
    await userEvent.click(confirm());

    expect(
      screen.getByText("Informe o motivo do cancelamento."),
    ).toBeInTheDocument();
    expect(mocks.cancelRequestAction).not.toHaveBeenCalled();
  });

  it("500 pontos de código passam; 501 dão erro sem chamar a action", async () => {
    mocks.cancelRequestAction.mockResolvedValue(
      ok({ id: ID, status: "cancelled", statusChangedAt: new Date() }),
    );
    const { onDone } = setup();

    fireEvent.change(reasonField(), { target: { value: "😀".repeat(501) } });
    await userEvent.click(confirm());
    expect(
      screen.getByText("O motivo pode ter no máximo 500 caracteres."),
    ).toBeInTheDocument();
    expect(mocks.cancelRequestAction).not.toHaveBeenCalled();

    fireEvent.change(reasonField(), { target: { value: "😀".repeat(500) } });
    await userEvent.click(confirm());
    expect(mocks.cancelRequestAction).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
  });

  it("sucesso: manda id, status visto e motivo, avisa e chama onDone uma vez", async () => {
    mocks.cancelRequestAction.mockResolvedValue(
      ok({ id: ID, status: "cancelled", statusChangedAt: new Date() }),
    );
    const { onDone } = setup();

    await userEvent.type(reasonField(), "Pedido duplicado");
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
    expect(mocks.refresh).not.toHaveBeenCalled();
  });

  it("erro do campo vindo do servidor fica no campo, com o texto mantido e sem onDone", async () => {
    mocks.cancelRequestAction.mockResolvedValue(
      fail("INVALID_INPUT", "Informe o motivo do cancelamento.", {
        reason: "Informe o motivo do cancelamento.",
      }),
    );
    const { onDone } = setup();

    await userEvent.type(reasonField(), "texto");
    await userEvent.click(confirm());

    expect(
      await screen.findByText("Informe o motivo do cancelamento."),
    ).toBeInTheDocument();
    expect(reasonField()).toHaveValue("texto");
    expect(onDone).not.toHaveBeenCalled();
  });

  it.each([
    [
      "SECTOR_INACTIVE",
      "Este setor está inativo. Peça a um administrador para reativá-lo.",
    ],
    ["INTERNAL", "Não foi possível concluir. Tente de novo."],
  ] as const)("%s fica no pé do formulário, com o texto mantido", async (code, message) => {
    mocks.cancelRequestAction.mockResolvedValue(fail(code, message));
    const { onDone } = setup();

    await userEvent.type(reasonField(), "texto");
    await userEvent.click(confirm());

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(reasonField()).toHaveValue("texto");
    expect(onDone).not.toHaveBeenCalled();
    expect(mocks.toastError).not.toHaveBeenCalled();
    expect(mocks.refresh).not.toHaveBeenCalled();
  });

  it.each([
    "STATUS_CONFLICT",
    "NO_CHANGES",
    "NOT_FOUND",
  ] as const)("%s: toast, onDone e refresh da tela", async (code) => {
    mocks.cancelRequestAction.mockResolvedValue(
      fail(code, "Esta solicitação mudou para Entregue por Bruno Teste."),
    );
    const { onDone } = setup();

    await userEvent.type(reasonField(), "texto");
    await userEvent.click(confirm());

    await vi.waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    expect(mocks.toastError).toHaveBeenCalledExactlyOnceWith(
      "Esta solicitação mudou para Entregue por Bruno Teste.",
    );
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
  });

  it("pendente: 'Cancelando…' e 'Voltar' desativados, um envio só, e avisa quem escuta", async () => {
    const pending = deferred<ReturnType<typeof ok>>();
    mocks.cancelRequestAction.mockReturnValue(pending.promise);
    const { onPendingChange } = setup();

    await userEvent.type(reasonField(), "texto");
    await userEvent.click(confirm());

    expect(confirm()).toHaveTextContent("Cancelando…");
    expect(confirm()).toBeDisabled();
    expect(back()).toBeDisabled();
    expect(reasonField()).toBeDisabled();
    expect(mocks.cancelRequestAction).toHaveBeenCalledTimes(1);
    expect(onPendingChange).toHaveBeenLastCalledWith(true);

    pending.resolve(ok());
    await vi.waitFor(() =>
      expect(onPendingChange).toHaveBeenLastCalledWith(false),
    );
  });

  it("Voltar chama onCancel e não chama a action", async () => {
    const { onCancel, onDone } = setup();
    await userEvent.type(reasonField(), "texto");

    await userEvent.click(back());

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onDone).not.toHaveBeenCalled();
    expect(mocks.cancelRequestAction).not.toHaveBeenCalled();
  });
});
