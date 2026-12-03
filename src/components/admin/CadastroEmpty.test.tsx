import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CadastroEmpty } from "./CadastroEmpty";

describe("CadastroEmpty", () => {
  it("mostra o título como cabeçalho, o texto e a ação", () => {
    render(
      <CadastroEmpty
        title="Nenhum destino ainda."
        description="Crie o primeiro destino."
        action={<button type="button">Criar o primeiro destino</button>}
      />,
    );

    expect(
      screen.getByRole("heading", { level: 2, name: "Nenhum destino ainda." }),
    ).toBeInTheDocument();
    expect(screen.getByText("Crie o primeiro destino.")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Criar o primeiro destino" }),
    ).toBeInTheDocument();
  });

  it("sem ação, mostra só o título e o texto", () => {
    render(<CadastroEmpty title="Vazio" description="Nada por aqui." />);

    expect(screen.getByRole("heading", { name: "Vazio" })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
