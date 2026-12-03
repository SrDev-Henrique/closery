import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { InviteUnavailable } from "./InviteUnavailable";

describe("InviteUnavailable", () => {
  it.each([
    ["expired", "Este convite expirou."],
    ["used", "Este convite já foi usado."],
    ["cancelled", "Este convite foi cancelado."],
    ["not_found", "Convite não encontrado."],
  ] as const)("%s mostra título, motivo e a dica", (reason, message) => {
    render(<InviteUnavailable reason={reason} />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Convite indisponível" }),
    ).toBeInTheDocument();
    expect(screen.getByText(message)).toBeInTheDocument();
    expect(
      screen.getByText("Peça um novo convite a quem te convidou."),
    ).toBeInTheDocument();
  });

  it("o motivo vem antes da orientação, na mesma frase", () => {
    render(<InviteUnavailable reason="expired" />);
    const sentence = screen.getByText("Este convite expirou.");
    expect(sentence).toHaveTextContent(
      "Este convite expirou. Peça um novo convite a quem te convidou.",
    );
  });

  it("não oferece formulário nem botão de cadastro", () => {
    render(<InviteUnavailable reason="expired" />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("E-mail")).not.toBeInTheDocument();
  });

  it.each([
    "expired",
    "used",
    "cancelled",
    "not_found",
  ] as const)("%s oferece o link Entrar para quem já tem conta", (reason) => {
    render(<InviteUnavailable reason={reason} />);
    expect(screen.getByText("Já tem conta?")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Entrar" })).toHaveAttribute(
      "href",
      "/entrar",
    );
  });

  it("a ordem de leitura é título, motivo, pergunta e a saída", () => {
    render(<InviteUnavailable reason="used" />);
    const order = [
      screen.getByRole("heading", { name: "Convite indisponível" }),
      screen.getByText("Este convite já foi usado."),
      screen.getByText("Já tem conta?"),
      screen.getByRole("link", { name: "Entrar" }),
    ];
    for (const [index, element] of order.entries()) {
      const next = order[index + 1];
      if (!next) break;
      expect(
        element.compareDocumentPosition(next) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    }
  });
});
