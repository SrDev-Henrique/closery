import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ErrorHomeLink, ErrorState } from "@/components/app-shell/ErrorState";

describe("ErrorState", () => {
  it("o h1 tem só o título: o código é desenho e fica fora da árvore de acessibilidade", () => {
    render(<ErrorState code="Ops" title="Algo deu errado" action={null} />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Algo deu errado" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Ops")).toHaveAttribute("aria-hidden", "true");
  });

  it("mostra a ação que recebeu, depois do título", () => {
    render(
      <ErrorState
        code="404"
        title="Página não encontrada"
        action={<button type="button">Sair daqui</button>}
      />,
    );

    const heading = screen.getByRole("heading", { level: 1 });
    const action = screen.getByRole("button", { name: "Sair daqui" });
    expect(
      heading.compareDocumentPosition(action) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("dentro do shell (padrão) não cria landmark: o SidebarInset já é o main", () => {
    render(<ErrorState code="Ops" title="Algo deu errado" action={null} />);

    expect(screen.queryByRole("main")).not.toBeInTheDocument();
  });

  it("fora do app é o main da página, com o título e a ação dentro", () => {
    render(
      <ErrorState
        placement="public"
        code="Ops"
        title="Algo deu errado"
        action={<button type="button">Tentar</button>}
      />,
    );

    const main = screen.getByRole("main");
    expect(
      within(main).getByRole("heading", { level: 1, name: "Algo deu errado" }),
    ).toBeInTheDocument();
    expect(
      within(main).getByRole("button", { name: "Tentar" }),
    ).toBeInTheDocument();
  });
});

describe("ErrorHomeLink", () => {
  it("é um link para / (nunca um botão)", () => {
    render(<ErrorHomeLink />);

    expect(
      screen.getByRole("link", { name: "Voltar ao início" }),
    ).toHaveAttribute("href", "/");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
