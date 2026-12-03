import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { fail, INTERNAL_ERROR_MESSAGE, ok } from "@/features/admin/result";
import { CommentComposer } from "./CommentComposer";

const mocks = vi.hoisted(() => ({
  addCommentAction: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("@/app/(app)/solicitacoes/actions", () => ({
  addCommentAction: mocks.addCommentAction,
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

function setup(layout: "page" | "sheet" = "page") {
  render(<CommentComposer requestId={ID} layout={layout} />);
}

const field = () => screen.getByLabelText("Novo comentário");
const send = () => screen.getByRole("button", { name: /Comentar|Comentando/ });
const form = () => {
  const element = field().closest("form");
  if (!element) throw new Error("sem formulário");
  return element;
};

describe("CommentComposer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe.each(["page", "sheet"] as const)("nas duas peles (%s)", (layout) => {
    it("campo com 16px, limite de 2.000, placeholder e botão Comentar", () => {
      setup(layout);

      expect(field()).toHaveAttribute("maxlength", "2000");
      expect(field().className).toContain("text-base");
      expect(field()).toHaveAttribute(
        "placeholder",
        "Escreva para a equipe do setor",
      );
      expect(send()).toHaveTextContent("Comentar");
    });

    it("sem texto o Comentar fica desabilitado; com texto habilita; apagar desabilita de novo", async () => {
      setup(layout);
      expect(send()).toBeDisabled();

      await userEvent.type(field(), "Oi");
      expect(send()).toBeEnabled();

      await userEvent.clear(field());
      expect(send()).toBeDisabled();
    });

    it("só espaços e quebras de linha: continua desabilitado e a action não é chamada", async () => {
      setup(layout);

      await userEvent.type(field(), "   {Enter}  ");
      expect(send()).toBeDisabled();
      await userEvent.click(send());

      expect(mocks.addCommentAction).not.toHaveBeenCalled();
    });

    it("o envio forçado do formulário vazio ainda mostra o erro do schema e não chama a action", () => {
      setup(layout);

      fireEvent.submit(form());

      expect(screen.getByText("Escreva o comentário.")).toBeInTheDocument();
      expect(mocks.addCommentAction).not.toHaveBeenCalled();
    });

    it("2.001 pontos de código: erro no campo e a action não é chamada", async () => {
      setup(layout);

      fireEvent.change(field(), { target: { value: "😀".repeat(2001) } });
      await userEvent.click(send());

      expect(
        screen.getByText("O comentário pode ter no máximo 2.000 caracteres."),
      ).toBeInTheDocument();
      expect(mocks.addCommentAction).not.toHaveBeenCalled();
    });

    it("2.000 pontos de código passam", async () => {
      mocks.addCommentAction.mockResolvedValue(
        ok({ id: "c1", createdAt: new Date() }),
      );
      setup(layout);

      fireEvent.change(field(), { target: { value: "😀".repeat(2000) } });
      await userEvent.click(send());

      expect(mocks.addCommentAction).toHaveBeenCalledTimes(1);
    });

    it("sucesso: manda o texto, avisa e limpa o campo", async () => {
      mocks.addCommentAction.mockResolvedValue(
        ok({ id: "c1", createdAt: new Date() }),
      );
      setup(layout);

      await userEvent.type(field(), "Separado e na doca");
      await userEvent.click(send());

      expect(mocks.addCommentAction).toHaveBeenCalledExactlyOnceWith({
        requestId: ID,
        body: "Separado e na doca",
      });
      expect(mocks.toastSuccess).toHaveBeenCalledExactlyOnceWith(
        "Comentário adicionado.",
      );
      expect(field()).toHaveValue("");
      expect(send()).toBeDisabled();
    });

    it("falha do servidor: o texto fica e a mensagem aparece no campo", async () => {
      mocks.addCommentAction.mockResolvedValue(
        fail(
          "SECTOR_INACTIVE",
          "Este setor está inativo. Peça a um administrador para reativá-lo.",
        ),
      );
      setup(layout);

      await userEvent.type(field(), "Texto importante");
      await userEvent.click(send());

      expect(field()).toHaveValue("Texto importante");
      expect(
        screen.getByText(
          "Este setor está inativo. Peça a um administrador para reativá-lo.",
        ),
      ).toBeInTheDocument();
      expect(send()).toBeEnabled();
      expect(mocks.toastError).not.toHaveBeenCalled();
    });

    it("permissão negada: a mensagem fica no campo e o texto não se perde", async () => {
      mocks.addCommentAction.mockResolvedValue(
        fail("FORBIDDEN", "Você não pode comentar nesta solicitação."),
      );
      setup(layout);

      await userEvent.type(field(), "Quero registrar isto");
      await userEvent.click(send());

      expect(
        screen.getByText("Você não pode comentar nesta solicitação."),
      ).toBeInTheDocument();
      expect(field()).toHaveValue("Quero registrar isto");
    });

    it("depois do envio, com sucesso ou com erro, o foco volta ao campo", async () => {
      setup(layout);
      mocks.addCommentAction.mockResolvedValueOnce(
        ok({ id: "c1", createdAt: new Date() }),
      );
      await userEvent.type(field(), "Primeiro");
      await userEvent.click(send());
      await waitFor(() => expect(field()).toHaveFocus());

      mocks.addCommentAction.mockRejectedValueOnce(new Error("rede"));
      await userEvent.type(field(), "Segundo");
      await userEvent.click(send());
      await waitFor(() => expect(field()).toHaveFocus());
    });

    it("a action que lança (rede): a mensagem de erro fica no campo e o texto não se perde", async () => {
      mocks.addCommentAction.mockRejectedValue(new Error("rede"));
      setup(layout);

      await userEvent.type(field(), "Não perca isto");
      await userEvent.click(send());

      expect(screen.getByText(INTERNAL_ERROR_MESSAGE)).toBeInTheDocument();
      expect(field()).toHaveValue("Não perca isto");
      expect(mocks.toastError).not.toHaveBeenCalled();
    });

    it("erro do campo vindo do servidor aparece no campo", async () => {
      mocks.addCommentAction.mockResolvedValue(
        fail("INVALID_INPUT", "Escreva o comentário.", {
          body: "Escreva o comentário.",
        }),
      );
      setup(layout);

      await userEvent.type(field(), "x");
      await userEvent.click(send());

      expect(screen.getByText("Escreva o comentário.")).toBeInTheDocument();
    });

    it("pendente: botão Comentando… desativado, sem envio duplo", async () => {
      const pending = deferred<ReturnType<typeof ok>>();
      mocks.addCommentAction.mockReturnValue(pending.promise);
      setup(layout);

      await userEvent.type(field(), "Oi");
      await userEvent.click(send());

      expect(send()).toHaveTextContent("Comentando…");
      expect(send()).toBeDisabled();
      fireEvent.submit(form());
      expect(mocks.addCommentAction).toHaveBeenCalledTimes(1);

      pending.resolve(ok());
    });
  });

  describe("pele da página", () => {
    it("bloco com o contorno de 1,5px, textarea accent de 96 e botão de 46", () => {
      setup("page");

      expect(form()).toHaveClass(
        "rounded-3xl",
        "p-4",
        "shadow-[inset_0_0_0_1.5px_var(--border)]",
      );
      expect(field()).toHaveAttribute("data-tone", "accent");
      expect(field()).toHaveClass("min-h-24", "rounded-[16px]");
      expect(send()).toHaveClass("h-[46px]", "px-[22px]", "text-[15px]");
    });

    it("o contador {n}/2000 descreve o campo", () => {
      setup("page");

      const counter = screen.getByText("0/2000");
      expect(counter.id).not.toBe("");
      expect(field().getAttribute("aria-describedby")).toBe(counter.id);
      expect(counter).not.toHaveAttribute("aria-live");
    });

    it("o contador conta pontos de código: três emoji contam três", () => {
      setup("page");

      fireEvent.change(field(), { target: { value: "😀😀😀" } });

      expect(screen.getByText("3/2000")).toBeInTheDocument();
    });

    it("o contador acompanha o texto e volta a zero depois do sucesso", async () => {
      mocks.addCommentAction.mockResolvedValue(
        ok({ id: "c1", createdAt: new Date() }),
      );
      setup("page");

      await userEvent.type(field(), "abcde");
      expect(screen.getByText("5/2000")).toBeInTheDocument();
      await userEvent.click(send());

      expect(await screen.findByText("0/2000")).toBeInTheDocument();
    });

    it("com erro, o campo descreve o contador e a mensagem", async () => {
      mocks.addCommentAction.mockResolvedValue(
        fail("FORBIDDEN", "Você não pode comentar nesta solicitação."),
      );
      setup("page");

      await userEvent.type(field(), "x");
      await userEvent.click(send());

      const ids = field().getAttribute("aria-describedby")?.split(" ") ?? [];
      expect(ids).toHaveLength(2);
      expect(
        screen.getByText("Você não pode comentar nesta solicitação.").id,
      ).toBe(ids[1]);
    });
  });

  describe("pele do preview", () => {
    it("bloco accent sem contorno, textarea card de 84, sem contador, botão de 44 abaixo", () => {
      setup("sheet");

      expect(form()).toHaveClass("rounded-3xl", "bg-accent", "p-3.5");
      expect(form()).not.toHaveClass(
        "shadow-[inset_0_0_0_1.5px_var(--border)]",
      );
      expect(field()).toHaveAttribute("data-tone", "card");
      expect(field()).toHaveClass("min-h-[84px]", "rounded-[16px]");
      expect(send()).toHaveClass("self-start", "px-5");
      expect(screen.queryByText(/\/2000/)).toBeNull();
      expect(field()).not.toHaveAttribute("aria-describedby");
    });

    it("com erro, o campo descreve só a mensagem", async () => {
      mocks.addCommentAction.mockResolvedValue(
        fail("FORBIDDEN", "Você não pode comentar nesta solicitação."),
      );
      setup("sheet");

      await userEvent.type(field(), "x");
      await userEvent.click(send());

      expect(field().getAttribute("aria-describedby")).toBe(
        screen.getByText("Você não pode comentar nesta solicitação.").id,
      );
    });
  });
});
