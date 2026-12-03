import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { fail, INTERNAL_ERROR_MESSAGE, ok } from "@/features/admin/result";
import { DeleteCommentButton } from "./DeleteCommentButton";

const mocks = vi.hoisted(() => ({
  deleteCommentAction: vi.fn(),
  toastSuccess: vi.fn(),
}));

vi.mock("@/app/(app)/solicitacoes/actions", () => ({
  deleteCommentAction: mocks.deleteCommentAction,
}));
vi.mock("sonner", () => ({ toast: { success: mocks.toastSuccess } }));

const ID = "11111111-1111-4111-8111-111111111111";
const AT = new Date("2026-11-20T12:00:00Z");

function setup(layout: "page" | "sheet" = "page") {
  render(<DeleteCommentButton commentId={ID} createdAt={AT} layout={layout} />);
}

const trigger = () =>
  screen.getByRole("button", {
    name: "Apagar comentário de 20/11/2026 às 09:00",
  });

describe("DeleteCommentButton", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("o botão diz Apagar e o nome acessível cita a data do comentário", () => {
    setup();

    expect(trigger()).toHaveTextContent("Apagar");
  });

  it("página: 32 de altura (44 no celular), 13,5 e a tinta apagada", () => {
    setup("page");

    expect(trigger()).toHaveClass(
      "h-8",
      "max-md:h-11",
      "px-3",
      "text-[13.5px]",
      "font-semibold",
      "text-muted-foreground",
    );
    expect(trigger()).not.toHaveClass("h-7");
  });

  it("preview: 28 de altura (44 no celular), 13 e só a tinta muda no hover", () => {
    setup("sheet");

    expect(trigger()).toHaveClass(
      "h-7",
      "max-md:h-11",
      "px-2.5",
      "text-[13px]",
      "font-semibold",
      "text-muted-foreground",
      "hover:bg-transparent",
      "hover:text-danger-foreground",
    );
    expect(trigger()).not.toHaveClass("h-8");
  });

  it("pede confirmação antes de chamar a action", async () => {
    setup();

    await userEvent.click(trigger());

    expect(
      await screen.findByRole("dialog", { name: "Apagar comentário?" }),
    ).toHaveTextContent("Ele some da solicitação para todos.");
    expect(mocks.deleteCommentAction).not.toHaveBeenCalled();
  });

  it("o botão que confirma é o sólido de perigo, não o destrutivo suave do admin", async () => {
    setup();
    await userEvent.click(trigger());

    const confirm = await screen.findByRole("button", {
      name: "Apagar comentário",
    });

    expect(confirm).toHaveClass("bg-danger-foreground");
    expect(confirm).not.toHaveClass("bg-destructive/10");
  });

  it("Voltar não chama a action", async () => {
    setup();
    await userEvent.click(trigger());

    await userEvent.click(
      await screen.findByRole("button", { name: "Voltar" }),
    );

    expect(mocks.deleteCommentAction).not.toHaveBeenCalled();
  });

  it("Esc fecha só o diálogo e não apaga", async () => {
    setup();
    await userEvent.click(trigger());
    await screen.findByRole("dialog", { name: "Apagar comentário?" });

    await userEvent.keyboard("{Escape}");

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(mocks.deleteCommentAction).not.toHaveBeenCalled();
    expect(trigger()).toBeInTheDocument();
  });

  it("confirmar apaga e avisa", async () => {
    mocks.deleteCommentAction.mockResolvedValue(ok());
    setup();
    await userEvent.click(trigger());

    await userEvent.click(
      await screen.findByRole("button", { name: "Apagar comentário" }),
    );

    expect(mocks.deleteCommentAction).toHaveBeenCalledExactlyOnceWith({
      id: ID,
    });
    expect(mocks.toastSuccess).toHaveBeenCalledExactlyOnceWith(
      "Comentário apagado.",
    );
  });

  it("falha do servidor fica no diálogo, sem toast de sucesso", async () => {
    mocks.deleteCommentAction.mockResolvedValue(
      fail("FORBIDDEN", "Só quem escreveu o comentário pode apagá-lo."),
    );
    setup();
    await userEvent.click(trigger());

    await userEvent.click(
      await screen.findByRole("button", { name: "Apagar comentário" }),
    );

    expect(
      await screen.findByText("Só quem escreveu o comentário pode apagá-lo."),
    ).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
  });

  it("a action que lança (rede) vira a mensagem de erro no diálogo", async () => {
    mocks.deleteCommentAction.mockRejectedValue(new Error("rede"));
    setup();
    await userEvent.click(trigger());

    await userEvent.click(
      await screen.findByRole("button", { name: "Apagar comentário" }),
    );

    expect(await screen.findByText(INTERNAL_ERROR_MESSAGE)).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
  });
});
