import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { NoAvatarNotice } from "./NoAvatarNotice";

describe("NoAvatarNotice", () => {
  it("é uma nota com texto, o ícone é decorativo", () => {
    render(<NoAvatarNotice />);

    const note = screen.getByRole("note");
    expect(note.textContent?.trim()).not.toBe("");
    expect(note.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("é informação, não erro: não interrompe o leitor de tela", () => {
    render(<NoAvatarNotice />);

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("não tem botão: o caminho para criar o avatar é o do cartão do perfil", () => {
    render(<NoAvatarNotice />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
