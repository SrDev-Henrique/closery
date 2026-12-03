import { render, screen, within } from "@testing-library/react";
import { Layers } from "lucide-react";
import { describe, expect, it } from "vitest";

import { AdminHubCard } from "./AdminHubCard";

function renderCard(
  props: Partial<Parameters<typeof AdminHubCard>[0]> = {},
  children?: React.ReactNode,
) {
  render(
    <ul>
      <AdminHubCard
        href="/admin/setores"
        title="Setores"
        description="Onde cada pessoa trabalha."
        icon={Layers}
        count={5}
        unit="ativos"
        {...props}
      >
        {children}
      </AdminHubCard>
    </ul>,
  );
}

describe("AdminHubCard", () => {
  it("é um link para o cadastro, com o nome acessível {Título}: {N} {unidade}", () => {
    renderCard();

    const link = screen.getByRole("link", { name: "Setores: 5 ativos" });
    expect(link).toHaveAttribute("href", "/admin/setores");
  });

  it("mostra o número, a unidade, o título e a descrição dentro do link, e a descrição também o descreve", () => {
    renderCard();

    const link = screen.getByRole("link");
    expect(
      within(link).getByRole("heading", { level: 2, name: "Setores" }),
    ).toBeInTheDocument();
    expect(within(link).getByText("5")).toBeInTheDocument();
    expect(within(link).getByText("ativos")).toBeInTheDocument();
    expect(link).toHaveAccessibleDescription("Onde cada pessoa trabalha.");
  });

  it("zero continua sendo número, nunca vazio", () => {
    renderCard({ count: 0 });

    expect(
      screen.getByRole("link", { name: "Setores: 0 ativos" }),
    ).toBeInTheDocument();
  });

  it("o sufixo entra no nome acessível depois da vírgula", () => {
    renderCard({
      title: "Equipe",
      unit: "pessoas ativas",
      count: 6,
      nameSuffix: "2 convites pendentes",
    });

    expect(
      screen.getByRole("link", {
        name: "Equipe: 6 pessoas ativas, 2 convites pendentes",
      }),
    ).toBeInTheDocument();
  });

  it("sem selo de estado, só a descrição descreve o link", () => {
    renderCard();

    expect(screen.getByRole("link")).toHaveAccessibleDescription(
      "Onde cada pessoa trabalha.",
    );
  });

  it("com selo de estado: o selo aparece dentro do link e também o descreve", () => {
    renderCard({ tag: "Precisa de um setor" });

    const link = screen.getByRole("link", { name: "Setores: 5 ativos" });
    expect(within(link).getByText("Precisa de um setor")).toBeInTheDocument();
    expect(link).toHaveAccessibleDescription(
      "Onde cada pessoa trabalha. Precisa de um setor",
    );
  });

  it("cartão invertido (primeiro acesso) continua sendo o mesmo link, com o selo", () => {
    renderCard({ inverted: true, tag: "Comece aqui" });

    const link = screen.getByRole("link", { name: "Setores: 5 ativos" });
    expect(within(link).getByText("Comece aqui")).toBeInTheDocument();
  });

  it("o que vem como filho aparece dentro do link", () => {
    renderCard({}, <span>Lado direito</span>);

    expect(
      within(screen.getByRole("link")).getByText("Lado direito"),
    ).toBeInTheDocument();
  });

  it("é um item de lista (a grade é a <ul> da página)", () => {
    renderCard();

    expect(screen.getByRole("listitem")).toContainElement(
      screen.getByRole("link"),
    );
  });
});
