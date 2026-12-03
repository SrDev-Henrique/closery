import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { InviteSentence } from "./InviteSentence";

function sentence(
  details: Parameters<typeof InviteSentence>[0]["details"],
): HTMLElement {
  const { container } = render(
    <p>
      <InviteSentence details={details} />
    </p>,
  );
  return container.querySelector("p") as HTMLElement;
}

describe("InviteSentence", () => {
  it("operador: a frase corrida traz o setor entre o convidante e o papel", () => {
    const text = sentence({
      role: "operator",
      sectorName: "Carga",
      sectorColor: "peach",
      inviterName: "Ana Teste",
    });
    expect(text).toHaveTextContent(
      "Ana Teste te convidou para o setor Carga como Operador.",
    );
  });

  it("a bolinha do setor é decorativa e não entra no texto lido", () => {
    const text = sentence({
      role: "operator",
      sectorName: "Carga",
      sectorColor: "sky",
      inviterName: "Ana Teste",
    });
    const dot = text.querySelector('[aria-hidden="true"]');
    expect(dot).not.toBeNull();
    expect(dot).toBeEmptyDOMElement();
  });

  it("sem convidante, a frase começa por 'Você foi convidado'", () => {
    const text = sentence({
      role: "operator",
      sectorName: "Carga",
      sectorColor: "green",
      inviterName: null,
    });
    expect(text).toHaveTextContent(
      "Você foi convidado para o setor Carga como Operador.",
    );
  });

  it("administrador não tem chip de setor", () => {
    const text = sentence({
      role: "admin",
      sectorName: null,
      sectorColor: null,
      inviterName: "Ana Teste",
    });
    expect(text).toHaveTextContent("Ana Teste te convidou como Administrador.");
    expect(text.querySelector("span")).toBeNull();
  });

  it("setor sem cor ainda aparece pelo nome, sem a bolinha", () => {
    const text = sentence({
      role: "operator",
      sectorName: "Carga",
      sectorColor: null,
      inviterName: "Ana Teste",
    });
    expect(text).toHaveTextContent("para o setor Carga como Operador.");
    expect(text.querySelector('[aria-hidden="true"]')).toBeNull();
  });
});
